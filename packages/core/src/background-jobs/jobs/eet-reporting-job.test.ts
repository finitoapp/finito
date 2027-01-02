import { sqliteFalse, sqliteTrue, testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { z } from "zod"
import type { ConnectivityDep } from "../../deps.ts"
import { createQuery } from "../../evolu/schema.ts"
import { createQerkoApiDep } from "../../integrations/qerko/qerko-client.ts"
import { createQerkoConnectionStatusDep } from "../../integrations/qerko/qerko-connection-status.ts"
import type { QerkoWirePayment } from "../../integrations/qerko/qerko-rpc.ts"
import { createQerkoSocketDep } from "../../integrations/qerko/qerko-socket.ts"
import { createYadioApiDep } from "../../integrations/yadio/yadio-client.ts"
import {
  createAccount,
  saveFiatBankAccount,
  saveQerkoPaymentAccount,
} from "../../modules/account/account-actions.ts"
import {
  createIbanAccountId,
  createQerkoPaymentAccountId,
} from "../../modules/account/account-utils.ts"
import {
  computeAccountTransactionRows,
  upsertAccountTransactionRows,
} from "../../modules/account-transaction/account-transaction-actions.ts"
import {
  addManualAmountToBill,
  createBill,
} from "../../modules/bill/bill-actions.ts"
import { loadBillStatusSnapshot } from "../../modules/bill/bill-guards.ts"
import type { BillId } from "../../modules/bill/bill-types.ts"
import type { DeviceId } from "../../modules/device/device-types.ts"
import {
  createEetSale,
  disableEet,
  enableEet,
  retryEetSale,
  saveEetTipOwner,
  selectEetEnvironment,
} from "../../modules/eet/eet-actions.ts"
import {
  eetCreationTriggerQuery,
  eetReversalsByPaymentIdQuery,
  eetReversalsToDeliverQuery,
  eetSalesByPaymentIdQuery,
  eetSalesToDeliverQuery,
} from "../../modules/eet/eet-queries.ts"
import {
  answerDocument,
  configureEet,
  confirmTransferByHand,
  correctToCash,
  createEetTestContext,
  createTestPayment,
  type EetTestContext,
  settleByCard,
  settleByTransfer,
  settleInCash,
  settleWithLightning,
} from "../../modules/eet/eet-test-fixtures.ts"
import {
  type EetSaleId,
  EetSequenceNumberSchema,
} from "../../modules/eet/eet-types.ts"
import {
  formatEetDateTime,
  isPaymentReportedTwice,
  toEetCashRegisterId,
} from "../../modules/eet/eet-utils.ts"
import { switchDocumentsOff } from "../../modules/legal-entity/legal-entity-actions.ts"
import { saveMethodPolicy } from "../../modules/method-policy/method-policy-actions.ts"
import {
  confirmPaymentPaidDespiteCancellation,
  markPaymentPaidIban,
} from "../../modules/payment/payment-actions.ts"
import { preparePaymentMethod } from "../../modules/payment/payment-preparation-actions.ts"
import {
  settleQerkoPayment,
  startQerkoPayment,
} from "../../modules/payment/payment-qerko-payment-actions.ts"
import {
  paymentClaimsQuery,
  paymentDetailQuery,
} from "../../modules/payment/payment-queries.ts"
import { derivePaymentStatus } from "../../modules/payment/payment-status-utils.ts"
import type { PaymentId } from "../../modules/payment/payment-types.ts"
import { saveQerkoPlugin } from "../../modules/qerko-plugin/qerko-plugin-actions.ts"
import { upsertReconciliationClaimRows } from "../../modules/reconciliation-claim/reconciliation-claim-actions.ts"
import { createAutomaticReconciliationClaim } from "../../modules/reconciliation-claim/reconciliation-claim-utils.ts"
import {
  refundPayment,
  refundWholePayment,
} from "../../modules/refund/refund-actions.ts"
import {
  createRowId,
  runMutationWithCompletion,
} from "../../modules/shared/evolu-utils.ts"
import {
  NumberingCodeIndex,
  NumberingPeriod,
} from "../../modules/shared/numbering.ts"
import {
  DateStringSchema,
  IbanSchema,
  Integer,
  NonEmptyString255,
  NonEmptyStringSchema,
  NonNegativeInteger,
  PositiveInteger,
  TimestampMs,
} from "../../modules/shared/schema.ts"
import {
  cancelSurplusDocument,
  giveBuyer,
  issueDueTaxDocuments,
} from "../../modules/tax-document/tax-document-actions.ts"
import { issuedDocumentId } from "../../modules/tax-document/tax-document-number-utils.ts"
import {
  paymentDocumentFactsQuery,
  paymentReservationsQuery,
  paymentReservedNumberQuery,
  refundReservationsQuery,
  taxDocumentsByPaymentIdQuery,
  taxDocumentTriggerQuery,
} from "../../modules/tax-document/tax-document-queries.ts"
import { createSeenDueDocumentsDep } from "../../modules/tax-document/tax-document-seen-due.ts"
import type { TaxDocumentId } from "../../modules/tax-document/tax-document-types.ts"
import {
  cancellableDocumentIds,
  createTaxDocumentInputId,
  readSaleDocumentContent,
  TaxDocumentInputJson,
} from "../../modules/tax-document/tax-document-utils.ts"
import { createTaxRate } from "../../modules/tax-rate/tax-rate-actions.ts"
import { TaxRatePercentage } from "../../modules/tax-rate/tax-rate-types.ts"
import { createFakeSparkWallet } from "../../spark/spark-wallet-test-fixtures.ts"
import {
  createTestDeviceAccountDep,
  testJobStoreDeps,
} from "../../testing/background-jobs.ts"
import type { AppBackgroundJobContext } from "../background-job-types.ts"
import {
  createEetReportingJob,
  getEetRetryDelayMs,
} from "./eet-reporting-job.ts"
import { createTaxDocumentIssuingJob } from "./tax-document-issuing-job.ts"

const allEetSalesQuery = createQuery((db) =>
  db.selectFrom("eetSale").select(["paymentId", "deviceId"])
)

const createConnectivity = (): ConnectivityDep & {
  readonly goOnline: () => void
} => {
  const listeners = new Set<() => void>()
  return {
    connectivity: {
      onOnline: (listener) => {
        listeners.add(listener)
        return () => {
          listeners.delete(listener)
        }
      },
    },
    goOnline: () => {
      for (const listener of listeners) listener()
    },
  }
}

const startJob = async (
  context: EetTestContext,
  {
    deviceId = context.deviceId,
    connectivity = createConnectivity(),
    retryBaseDelayMs = 10,
    priorityPeriodMs,
    creationRecheckMs,
    evolu = context.deps.evolu,
  }: {
    readonly deviceId?: DeviceId
    readonly connectivity?: ConnectivityDep
    readonly retryBaseDelayMs?: number
    readonly priorityPeriodMs?: number
    readonly creationRecheckMs?: number
    readonly evolu?: EetTestContext["deps"]["evolu"]
  } = {}
) => {
  const errors: unknown[] = []
  const device = await createTestDeviceAccountDep()
  const jobDeps: AppBackgroundJobContext = {
    ...testJobStoreDeps(),
    ...context.deps,
    ...device.deviceAccount,
    ...createQerkoApiDep({ posId: "test" }),
    ...createQerkoSocketDep(),
    ...createQerkoConnectionStatusDep(),
    ...connectivity,
    evolu,
    deviceId,
    onError: (error) => {
      errors.push(error)
    },
  }
  const run = testCreateRun(jobDeps)
  // The device reserves the numbers of the documents it owns, which its
  // sales are reported under (eet/0022).
  // Over the context's own Evolu, so a test that watches what the EET job
  // subscribes to sees the EET job alone.
  const issuingRun = testCreateRun({
    ...jobDeps,
    evolu: context.deps.evolu,
  })
  const issuing = await issuingRun.ok(createTaxDocumentIssuingJob())
  const job = await run.ok(
    createEetReportingJob({
      retryBaseDelayMs,
      priorityPeriodMs,
      creationRecheckMs,
    })
  )

  return {
    errors,
    [Symbol.asyncDispose]: async () => {
      await job[Symbol.asyncDispose]()
      await issuing[Symbol.asyncDispose]()
      await issuingRun[Symbol.asyncDispose]()
      await run[Symbol.asyncDispose]()
      await device[Symbol.asyncDispose]()
    },
  }
}

/**
 * One pass of the issuing job on `deviceId`, whose EET job never runs: it
 * reserves and issues the documents it owns (tax-document/0031).
 */
const issueOnce = async (
  context: EetTestContext,
  deviceId: DeviceId = context.deviceId
): Promise<void> => {
  await using device = await createTestDeviceAccountDep()
  await using run = testCreateRun({
    ...testJobStoreDeps(),
    ...context.deps,
    ...device.deviceAccount,
    deviceId,
  })
  await run.ok(issueDueTaxDocuments())
}

const saleOf = async (context: EetTestContext, paymentId: PaymentId) =>
  (
    await context.deps.evolu.loadQuery(eetSalesByPaymentIdQuery(paymentId))
  ).filter(({ extraFrom }) => extraFrom === null)

const settleLater = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds))

/**
 * A bill, with one line worth `goodsTotal` when given — a payment needs goods
 * to charge (payment/0012).
 */
const createTestBill = async (
  context: EetTestContext,
  goodsTotal?: number
): Promise<BillId> => {
  await using run = testCreateRun(context.deps)
  const billId = await run.ok(
    createBill({
      deviceId: context.deviceId,
      displayNumber: PositiveInteger(1),
      label: null,
      tableId: null,
      currency: "CZK",
    })
  )
  if (goodsTotal !== undefined) {
    await run.orThrow(
      addManualAmountToBill({
        billId,
        deviceId: context.deviceId,
        totalAmount: NonNegativeInteger(goodsTotal),
        name: NonEmptyString255("Lunch"),
        currency: "CZK",
      })
    )
  }
  return billId
}

describe("getEetRetryDelayMs", () => {
  test("starts at 30 seconds, doubles, and stops at 15 minutes", () => {
    expect(
      [1, 2, 3, 4, 5, 6, 7].map((attempt) => getEetRetryDelayMs(attempt))
    ).toEqual([30_000, 60_000, 120_000, 240_000, 480_000, 900_000, 900_000])
  })
})

describe("eet reporting job: sale records", () => {
  test("reports a cash payment on a bill", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    const billId = await createTestBill(context, 25_000)
    const paymentId = await createTestPayment(context, { billId })

    await settleInCash(context, paymentId)

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([
        {
          billId,
          method: "cashRegister",
          pok: expect.stringMatching(/-ff$/u),
        },
      ])
    expect(job.errors).toEqual([])
  })

  test("reports a bank payment on the device that confirmed it by hand", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    const tabletDeviceId = createRowId<"Device">()
    await using phone = await startJob(context)
    await using tablet = await startJob(context, { deviceId: tabletDeviceId })
    await using run = testCreateRun(context.deps)
    const ibanAccountId = await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Bank account"),
        iban: {
          iban: IbanSchema.decode("CZ6508000000192000145399"),
          currency: "CZK",
        },
      })
    )
    const paymentId = await createTestPayment(context)

    await run.orThrow(
      markPaymentPaidIban({
        paymentId,
        accountId: ibanAccountId,
        deviceId: tabletDeviceId,
      })
    )

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([
        { deviceId: tabletDeviceId, method: "iban", pok: expect.any(String) },
      ])
    expect(context.responder.requests).toMatchObject([
      { data: { id_pokl: toEetCashRegisterId(tabletDeviceId) } },
    ])
    expect([...phone.errors, ...tablet.errors]).toEqual([])
  })

  test("reports an automatically matched payment on the device that created it", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    const tabletDeviceId = createRowId<"Device">()
    await using phone = await startJob(context)
    await using tablet = await startJob(context, { deviceId: tabletDeviceId })
    const paymentId = await createTestPayment(context, {
      deviceId: tabletDeviceId,
    })

    await settleByTransfer(context, paymentId)

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([
        {
          deviceId: tabletDeviceId,
          cashRegisterId: toEetCashRegisterId(tabletDeviceId),
          method: "iban",
          pok: expect.any(String),
        },
      ])
    expect(context.responder.requests).toMatchObject([
      { data: { id_pokl: toEetCashRegisterId(tabletDeviceId) } },
    ])
    expect([...phone.errors, ...tablet.errors]).toEqual([])
  })

  test("reports a keypad Lightning payment without a bill", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)

    await settleWithLightning(context, paymentId)

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([{ billId: null, method: "spark" }])
    expect(job.errors).toEqual([])
  })

  test("reports each payment of a bill paid in two payments", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    const billId = await createTestBill(context, 25_000)
    const first = await createTestPayment(context, { billId, amount: 10_000 })
    const second = await createTestPayment(context, { billId, amount: 15_000 })

    await settleInCash(context, first)
    await settleInCash(context, second)

    await expect
      .poll(() => context.deps.evolu.loadQuery(allEetSalesQuery))
      .toHaveLength(2)
    expect(await saleOf(context, first)).toMatchObject([{ amount: 10_000 }])
    expect(await saleOf(context, second)).toMatchObject([{ amount: 15_000 }])
    expect(job.errors).toEqual([])
  })

  test("never reports a payment settled before EET was enabled", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context, { enabled: false })
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId)
    context.clock.advance(1_000)
    await using run = testCreateRun(context.deps)

    await run.orThrow(enableEet())
    await settleLater(100)

    expect(await context.deps.evolu.loadQuery(allEetSalesQuery)).toEqual([])
    expect(context.responder.requests).toEqual([])
    expect(job.errors).toEqual([])
  })

  test("never reports a payment settled while EET was disabled", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    await using run = testCreateRun(context.deps)
    await run.ok(disableEet())
    context.clock.advance(1_000)
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId)
    context.clock.advance(1_000)

    await run.orThrow(enableEet())
    await settleLater(100)

    expect(await context.deps.evolu.loadQuery(allEetSalesQuery)).toEqual([])
    expect(job.errors).toEqual([])
  })

  test("never reports a payment with no device", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context, { priorityPeriodMs: 100 })
    const paymentId = await createTestPayment(context, { deviceId: null })

    await settleByTransfer(context, paymentId)
    context.clock.advance(1_000)
    await settleLater(300)

    await expect(saleOf(context, paymentId)).resolves.toEqual([])
    expect(context.responder.requests).toEqual([])
    expect(job.errors).toEqual([])
  })

  test("reports a canceled payment that still received money", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId)
    // Canceled after the money was recorded, as a merge from another device
    // lands: on one device a hand confirmation refuses a canceled payment
    // (payment/0004).
    await runMutationWithCompletion((options) =>
      context.deps.evolu.update(
        "payment",
        {
          id: paymentId,
          canceledAt: TimestampMs(context.clock.date.now().getTime()),
        },
        options
      )
    )
    // It counts as paid, and its document number is reserved, once staff
    // confirms the money (tax-document/0001, 0031).
    await using run = testCreateRun(context.deps)
    await run.orThrow(confirmPaymentPaidDespiteCancellation(paymentId))

    await expect.poll(() => saleOf(context, paymentId)).toHaveLength(1)
    expect(job.errors).toEqual([])
  })

  test("never reports a euro payment, which gets no document", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    await using run = testCreateRun(context.deps)
    const euroCashRegister = await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Euro cash register"),
        cashRegister: { currency: "EUR" },
      })
    )
    const paymentId = await createTestPayment(context, { currency: "EUR" })

    await settleInCash(context, paymentId, { accountId: euroCashRegister })
    await settleLater(100)

    await expect(saleOf(context, paymentId)).resolves.toEqual([])
    expect(context.responder.requests).toEqual([])
    expect(job.errors).toEqual([])
  })

  test("leaves a production sale made before reporting starts unsent", async () => {
    await using context = await createEetTestContext({
      documents: {},
      now: new Date("2026-12-31T23:59:00+01:00"),
      productionUrl: "https://eet.invalid/production",
    })
    await configureEet(context, {
      environment: "production",
      productionFrom: null,
    })
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)

    await settleInCash(context, paymentId)

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([
        {
          environment: "production",
          unsupportedReason: "beforeProductionStart",
          lastAttemptAt: null,
        },
      ])
    await settleLater(100)
    expect(context.responder.requests).toEqual([])
    expect(job.errors).toEqual([])
  })

  test("reports a production sale from the day the merchant chose", async () => {
    await using context = await createEetTestContext({
      documents: {},
      now: new Date("2026-12-20T10:00:00+01:00"),
      productionUrl: "https://eet.invalid/production",
    })
    await configureEet(context, {
      environment: "production",
      productionFrom: DateStringSchema.decode("2026-12-20"),
    })
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)

    await settleInCash(context, paymentId)

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([{ environment: "production", unsupportedReason: null }])
    await expect.poll(() => context.responder.requests).toHaveLength(1)
    expect(job.errors).toEqual([])
  })

  test("creates one record when two devices see the same payment", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using originating = await startJob(context)
    await using other = await startJob(context, {
      deviceId: createRowId<"Device">(),
    })
    const paymentId = await createTestPayment(context)

    await settleInCash(context, paymentId)

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([{ pok: expect.any(String) }])
    expect(await context.deps.evolu.loadQuery(allEetSalesQuery)).toEqual([
      { paymentId, deviceId: context.deviceId },
    ])
    expect(context.responder.requests).toHaveLength(1)
    expect([...originating.errors, ...other.errors]).toEqual([])
  })

  test("makes no request while EET is disabled and nothing is pending", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)

    await settleInCash(context, paymentId)
    await settleLater(100)

    expect(context.responder.requests).toEqual([])
    expect(await context.deps.evolu.loadQuery(allEetSalesQuery)).toEqual([])
    expect(job.errors).toEqual([])
  })
})

describe("eet reporting job: what wakes it", () => {
  test("subscribes to the creation trigger and the deliveries, never to the queries that read every claim", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    const subscribed: unknown[] = []
    const { evolu } = context.deps
    await using job = await startJob(context, {
      evolu: {
        ...evolu,
        subscribeQuery: (query) => {
          subscribed.push(query)
          return evolu.subscribeQuery(query)
        },
      },
    })
    const paymentId = await createTestPayment(context)

    await settleInCash(context, paymentId)

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([{ pok: expect.any(String) }])
    expect(new Set(subscribed)).toEqual(
      new Set([
        eetCreationTriggerQuery,
        eetSalesToDeliverQuery,
        eetReversalsToDeliverQuery,
      ])
    )
    expect(job.errors).toEqual([])
  })

  test("finds a sale due at its periodic check when no subscription tells it", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    const { evolu } = context.deps
    await using job = await startJob(context, {
      creationRecheckMs: 50,
      evolu: {
        ...evolu,
        subscribeQuery: () => () => () => {},
      },
    })
    const paymentId = await createTestPayment(context)

    await settleInCash(context, paymentId)

    await expect.poll(() => saleOf(context, paymentId)).toHaveLength(1)
    expect(job.errors).toEqual([])
  })
})

describe("eet reporting job: delivery", () => {
  const reportOnePayment = async (context: EetTestContext) => {
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId)
    return paymentId
  }

  test("stores the POK and every warning of a confirmation", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    context.responder.answerNext({
      type: "confirm",
      warnings: [{ code: 5, message: "dat_trzby is too old" }],
    })
    await using job = await startJob(context)

    const paymentId = await reportOnePayment(context)

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([
        {
          pok: expect.stringMatching(/-ff$/u),
          warningsJson: JSON.stringify([
            { code: 5, message: "dat_trzby is too old" },
          ]),
        },
      ])
    expect(context.responder.requests).toHaveLength(1)
    expect(job.errors).toEqual([])
  })

  test.each([-1, 8])(
    "retries EET error %i until a POK arrives",
    async (code) => {
      await using context = await createEetTestContext({ documents: {} })
      await configureEet(context)
      context.responder.answerNext({ type: "error", code, message: "Later" })
      await using job = await startJob(context)

      const paymentId = await reportOnePayment(context)

      await expect
        .poll(() => saleOf(context, paymentId))
        .toMatchObject([{ pok: expect.any(String), hadUnansweredAttempt: 0 }])
      const [first, second] = context.responder.requests
      expect(second?.data).toEqual(first?.data)
      expect(second?.header.uuid_zpravy).not.toBe(first?.header.uuid_zpravy)
      expect(second?.header.prvni_zaslani).toBe("false")
      expect(job.errors).toEqual([])
    }
  )

  test("retries a timed-out delivery and remembers it went unanswered", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    context.responder.answerNext({ type: "timeout" })
    await using job = await startJob(context)

    const paymentId = await reportOnePayment(context)

    await expect
      .poll(() => saleOf(context, paymentId), { timeout: 3_000 })
      .toMatchObject([
        { pok: expect.any(String), hadUnansweredAttempt: sqliteTrue },
      ])
    expect(context.responder.requests).toHaveLength(2)
    expect(job.errors).toEqual([])
  })

  test.each([
    {
      answer: { type: "error", code: 4, message: "Neplatny podpis" },
      errorType: "EetErrorCode",
    },
    {
      answer: { type: "tamperedConfirmation" },
      errorType: "EetSignatureError",
    },
  ] as const)(
    "rejects $errorType without retrying",
    async ({ answer, errorType }) => {
      await using context = await createEetTestContext({ documents: {} })
      await configureEet(context)
      context.responder.answerNext(answer)
      await using job = await startJob(context)

      const paymentId = await reportOnePayment(context)

      await expect
        .poll(() => saleOf(context, paymentId))
        .toMatchObject([
          {
            lastAttemptResult: "rejected",
            lastErrorType: errorType,
            pok: null,
          },
        ])
      await settleLater(100)
      expect(context.responder.requests).toHaveLength(1)
      expect(job.errors).toEqual([])
    }
  )

  test("keeps retrying past the 48-hour deadline", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    const paymentId = await reportOnePayment(context)
    context.clock.advance(49 * 60 * 60 * 1000)
    context.responder.answerNext({ type: "networkFailure" })

    await using job = await startJob(context)

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([{ pok: expect.any(String) }])
    expect(context.responder.requests).toHaveLength(2)
    expect(job.errors).toEqual([])
  })

  test("keeps retrying a temporary error with no attempt limit", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    context.responder.answerNext(
      ...Array.from(
        { length: 12 },
        () => ({ type: "error", code: -1, message: "Later" }) as const
      )
    )
    await using job = await startJob(context, { retryBaseDelayMs: 0 })

    const paymentId = await reportOnePayment(context)

    await expect
      .poll(() => saleOf(context, paymentId), { timeout: 5_000 })
      .toMatchObject([{ pok: expect.any(String) }])
    expect(context.responder.requests).toHaveLength(13)
    expect(job.errors).toEqual([])
  })

  test("retries at once when the device comes back online", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    context.responder.answerNext({ type: "networkFailure" })
    const connectivity = createConnectivity()
    await using job = await startJob(context, {
      connectivity,
      retryBaseDelayMs: 60_000,
    })

    const paymentId = await reportOnePayment(context)
    await expect.poll(() => context.responder.requests).toHaveLength(1)
    connectivity.goOnline()

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([{ pok: expect.any(String) }])
    expect(job.errors).toEqual([])
  })

  test("retries at once when the device comes back online during an attempt", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    context.responder.answerNext({ type: "timeout" })
    const connectivity = createConnectivity()
    await using job = await startJob(context, {
      connectivity,
      retryBaseDelayMs: 60_000,
    })

    const paymentId = await reportOnePayment(context)
    await expect.poll(() => context.responder.requests).toHaveLength(1)
    const [inFlight] = await saleOf(context, paymentId)
    connectivity.goOnline()

    expect(inFlight).toMatchObject({
      attemptStartedAt: expect.any(Number),
      lastAttemptAt: null,
    })
    await expect
      .poll(() => saleOf(context, paymentId), { timeout: 3_000 })
      .toMatchObject([{ pok: expect.any(String) }])
    expect(context.responder.requests).toHaveLength(2)
    expect(job.errors).toEqual([])
  })

  test("never sends a confirmed sale again", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    const connectivity = createConnectivity()
    await using job = await startJob(context, { connectivity })

    const paymentId = await reportOnePayment(context)
    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([{ pok: expect.any(String) }])
    connectivity.goOnline()
    await settleLater(100)

    expect(context.responder.requests).toHaveLength(1)
    expect(job.errors).toEqual([])
  })

  test("keeps sandbox sales in the sandbox after switching to production", async () => {
    await using context = await createEetTestContext({
      documents: {},
      productionUrl: "https://eet.invalid/production",
    })
    await configureEet(context, { environment: "playground" })
    context.responder.answerNext({ type: "error", code: 8, message: "Later" })
    await using job = await startJob(context, { retryBaseDelayMs: 250 })
    const sandboxPayment = await reportOnePayment(context)
    await expect.poll(() => context.responder.requests).toHaveLength(1)
    await using run = testCreateRun(context.deps)

    await run.orThrow(selectEetEnvironment("production"))
    const productionPayment = await reportOnePayment(context)

    await expect
      .poll(() => saleOf(context, sandboxPayment))
      .toMatchObject([{ environment: "playground", pok: expect.any(String) }])
    await expect
      .poll(() => saleOf(context, productionPayment))
      .toMatchObject([{ environment: "production", pok: expect.any(String) }])
    const urlOf = async (paymentId: PaymentId) => {
      const [sale] = await saleOf(context, paymentId)
      return context.responder.requests
        .filter(({ data }) => data.porad_cis === sale?.sequenceNumber)
        .map(({ url }) => new URL(url).hostname)
    }
    expect(new Set(await urlOf(sandboxPayment))).toEqual(
      new Set(["pg.trzbyeet.gov.cz"])
    )
    expect(await urlOf(productionPayment)).toEqual(["eet.invalid"])
    expect(job.errors).toEqual([])
  })

  test("leaves a payment paid and its bill closed when EET rejects the sale", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    context.responder.answerNext({ type: "error", code: 4, message: "Refused" })
    await using job = await startJob(context)
    await using run = testCreateRun(context.deps)
    const billId = await createTestBill(context)
    await run.orThrow(
      addManualAmountToBill({
        billId,
        deviceId: context.deviceId,
        totalAmount: NonNegativeInteger(25_000),
        name: NonEmptyString255("Lunch"),
        currency: "CZK",
      })
    )
    const paymentId = await createTestPayment(context, { billId })

    await settleInCash(context, paymentId)

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([{ lastAttemptResult: "rejected" }])
    const [payment] = await context.deps.evolu.loadQuery(
      paymentDetailQuery(paymentId)
    )
    if (payment === undefined) throw new Error("Expected a payment.")
    const claims = await context.deps.evolu.loadQuery(
      paymentClaimsQuery(paymentId)
    )
    expect(
      derivePaymentStatus({
        canceledAt: payment.canceledAt,
        confirmedPaidAt: payment.confirmedPaidAt,
        expiresAt: payment.expiresAt,
        hasActiveClaim: claims.length > 0,
        now: context.clock.date.now(),
      })
    ).toBe("paid")
    await expect(
      run.orThrow(loadBillStatusSnapshot(billId))
    ).resolves.toMatchObject({
      status: "closed",
      coverage: "paid",
    })
    expect(job.errors).toEqual([])
  })
})

const refundInCash = async (
  context: EetTestContext,
  {
    paymentId,
    amount,
    deviceId = context.deviceId,
  }: {
    readonly paymentId: PaymentId
    readonly amount: number
    readonly deviceId?: DeviceId | null
  }
) => {
  await using run = testCreateRun(context.deps)
  return await run.orThrow(
    refundPayment({
      paymentId,
      method: "cashRegister",
      deviceId,
      amount: NonNegativeInteger(amount),
    })
  )
}

const reversalsOf = (context: EetTestContext, paymentId: PaymentId) =>
  context.deps.evolu.loadQuery(eetReversalsByPaymentIdQuery(paymentId))

describe("eet reporting job: reversals", () => {
  test("reverses a cash refund of a confirmed sale", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId, { receivedAmount: 25_000 })
    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([{ pok: expect.stringMatching(/-ff$/u) }])

    await refundInCash(context, { paymentId, amount: 5_000 })

    await expect
      .poll(() => reversalsOf(context, paymentId))
      .toMatchObject([{ amount: 5_000, pok: expect.stringMatching(/-ff$/u) }])
    expect(context.responder.requests.at(-1)?.data.celk_trzba).toBe("-50.00")
    expect(job.errors).toEqual([])
  })

  test("reverses the whole crowns a cash refund of a transfer handed out", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context, {
      amount: 6_330,
      tipAmount: 580,
    })
    await settleByTransfer(context, paymentId, {
      amount: 6_330,
      deviceId: context.deviceId,
    })
    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([{ pok: expect.stringMatching(/-ff$/u) }])

    await using run = testCreateRun(context.deps)
    await run.orThrow(
      refundWholePayment({
        paymentId,
        method: "cashRegister",
        deviceId: context.deviceId,
      })
    )

    await expect
      .poll(async () =>
        (await reversalsOf(context, paymentId))
          .filter(({ pok }) => pok !== null)
          .map(({ amount }) => amount)
          .sort((a, b) => b - a)
      )
      .toEqual([5_720, 580])
    expect(job.errors).toEqual([])
  })

  test("sends a reversal only once its sale is confirmed", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    context.responder.answerNext({
      type: "error",
      code: 4,
      message: "Neplatny podpis SOAP zpravy",
    })
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId, { receivedAmount: 25_000 })
    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([{ lastAttemptResult: "rejected" }])

    await refundInCash(context, { paymentId, amount: 25_000 })
    await expect
      .poll(() => reversalsOf(context, paymentId))
      .toMatchObject([{ amount: 25_000, pok: null, lastAttemptAt: null }])
    await settleLater(100)
    expect(context.responder.requests).toHaveLength(1)

    const [sale] = await saleOf(context, paymentId)
    if (sale === undefined) throw new Error("Expected a sale.")
    await using run = testCreateRun(context.deps)
    await run.orThrow(retryEetSale({ id: sale.id, deviceId: context.deviceId }))

    await expect
      .poll(() => reversalsOf(context, paymentId))
      .toMatchObject([{ pok: expect.stringMatching(/-ff$/u) }])
    expect(
      context.responder.requests.map(({ data }) => data.celk_trzba)
    ).toEqual(["250.00", "250.00", "-250.00"])
    expect(job.errors).toEqual([])
  })

  test("reverses a refund recorded before its sale was created", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId)
    await refundInCash(context, { paymentId, amount: 5_000 })
    await expect(saleOf(context, paymentId)).resolves.toEqual([])

    await using job = await startJob(context)

    await expect
      .poll(() => reversalsOf(context, paymentId))
      .toMatchObject([{ amount: 5_000, pok: expect.stringMatching(/-ff$/u) }])
    expect(
      context.responder.requests.map(({ data }) => data.celk_trzba)
    ).toEqual(["250.00", "-50.00"])
    expect(job.errors).toEqual([])
  })

  test("reverses nothing for a payment settled before EET was enabled", async () => {
    await using context = await createEetTestContext({ documents: {} })
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId)
    context.clock.advance(1_000)
    await configureEet(context)
    await using job = await startJob(context)

    await refundInCash(context, { paymentId, amount: 5_000 })
    await settleLater(100)

    await expect(reversalsOf(context, paymentId)).resolves.toEqual([])
    expect(context.responder.requests).toEqual([])
    expect(job.errors).toEqual([])
  })

  test("reverses nothing for a refund with no device", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context, { priorityPeriodMs: 100 })
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId)
    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([{ pok: expect.any(String) }])

    await refundInCash(context, { paymentId, amount: 5_000, deviceId: null })
    context.clock.advance(1_000)
    await settleLater(300)

    await expect(reversalsOf(context, paymentId)).resolves.toEqual([])
    expect(context.responder.requests).toHaveLength(1)
    expect(job.errors).toEqual([])
  })

  test("leaves a refund to the device that recorded it", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId)
    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([{ pok: expect.stringMatching(/-ff$/u) }])

    await refundInCash(context, {
      paymentId,
      amount: 5_000,
      deviceId: createRowId<"Device">(),
    })
    await settleLater(100)

    await expect(reversalsOf(context, paymentId)).resolves.toEqual([])
    expect(job.errors).toEqual([])
  })
})

describe("eet reporting job: takeover", () => {
  test("reports a payment on the device that settled it in cash", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    const tabletDeviceId = createRowId<"Device">()
    await using phone = await startJob(context)
    await using tablet = await startJob(context, { deviceId: tabletDeviceId })
    const paymentId = await createTestPayment(context)

    await settleInCash(context, paymentId, { deviceId: tabletDeviceId })

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([{ deviceId: tabletDeviceId, pok: expect.any(String) }])
    expect(context.responder.requests).toMatchObject([
      {
        header: { prvni_zaslani: "true" },
        data: { id_pokl: toEetCashRegisterId(tabletDeviceId) },
      },
    ])
    expect([...phone.errors, ...tablet.errors]).toEqual([])
  })

  test("takes over a pending sale once its device's priority is over", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    context.responder.answerNext({ type: "networkFailure" })
    const paymentId = await createTestPayment(context)
    {
      await using recording = await startJob(context, {
        retryBaseDelayMs: 60_000,
      })
      await settleInCash(context, paymentId)
      await expect.poll(() => context.responder.requests).toHaveLength(1)
      expect(recording.errors).toEqual([])
    }
    await using other = await startJob(context, {
      deviceId: createRowId<"Device">(),
      priorityPeriodMs: 100,
    })

    await settleLater(300)
    expect(context.responder.requests).toHaveLength(1)
    context.clock.advance(1_000)

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([{ pok: expect.any(String) }])
    const [first, second] = context.responder.requests
    expect(second?.data).toEqual(first?.data)
    expect(first?.header.prvni_zaslani).toBe("true")
    expect(second?.header.prvni_zaslani).toBe("false")
    expect(other.errors).toEqual([])
  })

  test("creates a sale its recording device never created", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using other = await startJob(context, {
      deviceId: createRowId<"Device">(),
      priorityPeriodMs: 100,
    })
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId)
    // The recording device reserved and issued the document, then never
    // created the sale; the takeover reserves nothing and sends its number.
    await issueOnce(context)

    await settleLater(300)
    await expect(saleOf(context, paymentId)).resolves.toEqual([])
    context.clock.advance(1_000)

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([
        {
          deviceId: context.deviceId,
          cashRegisterId: toEetCashRegisterId(context.deviceId),
          sequenceNumber: "2026-A-000001",
          pok: expect.any(String),
        },
      ])
    expect(context.responder.requests).toMatchObject([
      {
        header: { prvni_zaslani: "false" },
        data: {
          id_pokl: toEetCashRegisterId(context.deviceId),
          porad_cis: "2026-A-000001",
        },
      },
    ])
    expect(other.errors).toEqual([])
  })

  test("counts the recording device's priority from staff's answer when it came later", async () => {
    await using context = await createEetTestContext({
      documents: { policy: "ask" },
    })
    await configureEet(context)
    await using other = await startJob(context, {
      deviceId: createRowId<"Device">(),
      priorityPeriodMs: 100,
    })
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId)
    context.clock.advance(1_000)

    await answerDocument(context, paymentId, { issue: "yes" })
    await settleLater(300)
    await expect(saleOf(context, paymentId)).resolves.toEqual([])
    context.clock.advance(1_000)

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([{ deviceId: context.deviceId, pok: expect.any(String) }])
    expect(other.errors).toEqual([])
  })

  test("takes over a reversal only after its sale's confirmation and the priority", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    const paymentId = await createTestPayment(context)
    {
      await using recording = await startJob(context)
      await settleInCash(context, paymentId)
      await expect
        .poll(() => saleOf(context, paymentId))
        .toMatchObject([{ pok: expect.any(String) }])
      expect(recording.errors).toEqual([])
    }
    await refundInCash(context, { paymentId, amount: 5_000 })
    // The refund's device issued its corrective document and stopped.
    await issueOnce(context)
    await using other = await startJob(context, {
      deviceId: createRowId<"Device">(),
      priorityPeriodMs: 100,
    })

    await settleLater(300)
    await expect(reversalsOf(context, paymentId)).resolves.toEqual([])
    context.clock.advance(1_000)

    await expect
      .poll(() => reversalsOf(context, paymentId))
      .toMatchObject([
        {
          deviceId: context.deviceId,
          cashRegisterId: toEetCashRegisterId(context.deviceId),
          pok: expect.any(String),
        },
      ])
    expect(context.responder.requests.at(-1)).toMatchObject({
      header: { prvni_zaslani: "false" },
      data: { celk_trzba: "-50.00", porad_cis: "2026-A-000002" },
    })
    expect(other.errors).toEqual([])
  })
})

const testIban = IbanSchema.decode("CZ6508000000192000145399")

const documentsOf = (context: EetTestContext, paymentId: PaymentId) =>
  context.deps.evolu.loadQuery(taxDocumentsByPaymentIdQuery(paymentId))

/** The bank's sync finding the transfer that pays `paymentId`. */
const claimListedTransfer = async (
  context: EetTestContext,
  paymentId: PaymentId
): Promise<void> => {
  const { evolu, evoluOwner, date } = context.deps
  const transaction = computeAccountTransactionRows(
    {
      accountId: createIbanAccountId({ iban: testIban, currency: "CZK" }),
      amount: Integer(25_000),
      currency: "CZK",
      occurredAt: TimestampMs(date.now().getTime()),
      note: null,
      internalTransferGroupId: null,
      source: { deviceId: null, source: "auto" },
      iban: {
        variableSymbol: null,
        constantSymbol: null,
        specificSymbol: null,
        bankReference: NonEmptyString255("E-1"),
      },
    },
    date.now()
  )
  await runMutationWithCompletion((completion) => {
    const options = { ...completion, owner: evoluOwner }
    upsertAccountTransactionRows(evolu, transaction, options)
    upsertReconciliationClaimRows(
      evolu,
      createAutomaticReconciliationClaim(paymentId, transaction.id, date.now()),
      null,
      options
    )
  })
}

/** What one device wrote about its payments reaching another one. */
const syncPayments = async (
  from: EetTestContext,
  to: EetTestContext
): Promise<void> => {
  const rows = await Promise.all(
    (
      [
        "payment",
        "accountTransaction",
        "accountTransactionIban",
        "reconciliationClaim",
        "taxDocument",
        "taxDocumentReservation",
        "eetSale",
        "eetSaleConfirmation",
      ] as const
    ).map(async (table) => ({
      table,
      rows: await from.deps.evolu.loadQuery(
        createQuery((db) => db.selectFrom(table).selectAll())
      ),
    }))
  )
  await runMutationWithCompletion((completion) => {
    for (const { table, rows: written } of rows) {
      for (const {
        createdAt: _createdAt,
        updatedAt: _updatedAt,
        ownerId: _ownerId,
        ...row
      } of written) {
        to.deps.evolu.upsert(table, row as never, {
          ...completion,
          owner: to.deps.evoluOwner,
        })
      }
    }
  })
}

const salesOf = (context: EetTestContext, paymentId: PaymentId) =>
  context.deps.evolu.loadQuery(eetSalesByPaymentIdQuery(paymentId))

/**
 * Offers the payment through Qerko and settles it as Qerko reports a paid
 * Qerko payment: `goods` offered, `tipBrutto` the customer's tip, `charged`
 * what the parts add up to.
 */
const settleThroughQerko = async (
  context: EetTestContext,
  paymentId: PaymentId,
  {
    goods,
    tipBrutto,
    charged,
  }: {
    readonly goods: string
    readonly tipBrutto: string
    readonly charged: string
  }
): Promise<void> => {
  await using run = testCreateRun({
    ...context.deps,
    ...createQerkoApiDep({ posId: "test" }),
    // `preparePaymentMethod` declares the Spark and rate deps of its other
    // branches; the Qerko branch never reaches them.
    sparkWallet: { create: async () => createFakeSparkWallet({}) },
    ...createYadioApiDep(),
  })
  await run.ok(
    saveQerkoPlugin({
      role: "standard",
      environment: "sandbox",
      apiKey: NonEmptyStringSchema.decode("secret"),
      apiKeyName: NonEmptyString255("Payky"),
      legalEntityName: NonEmptyString255("Cafe"),
      identificationNumber: NonEmptyString255("12345678"),
      country: "CZ",
      restaurantId: NonEmptyString255("restaurant-1"),
    })
  )
  await run.ok(saveQerkoPaymentAccount({ enabled: true, currency: "CZK" }))
  await run.orThrow(
    preparePaymentMethod({
      paymentId,
      qerkoPayment: { accountId: createQerkoPaymentAccountId("CZK") },
    })
  )
  const qerkoPayment = (state: string): QerkoWirePayment => ({
    id: "qerko-1",
    idBill: paymentId,
    currency: "CZK",
    state,
    items: [{ name: "Platba", price: goods, quantity: "1" }],
    parts: [
      { provider: { id: "qerko", name: "Card", type: "CARD" }, total: charged },
    ],
    discount: null,
    tipBrutto,
    tipNetto: tipBrutto,
  })
  await run.orThrow(startQerkoPayment(qerkoPayment("STARTED")))
  await run.orThrow(
    settleQerkoPayment({
      qerkoPaymentId: "qerko-1",
      state: "PAID",
      payment: qerkoPayment("PAID"),
      deviceId: context.deviceId,
    })
  )
}

const settleTwice = async (context: EetTestContext, paymentId: PaymentId) => {
  await settleInCash(context, paymentId)
  context.clock.advance(1_000)
  await settleByTransfer(context, paymentId, { deviceId: context.deviceId })
}

/**
 * An extra money sale of `amount` from `deviceId`, as versions before
 * eet/0020 recorded it beside the payment's sale.
 */
const recordEarlierExtraSale = async (
  context: EetTestContext,
  paymentId: PaymentId,
  {
    amount = 25_000,
    deviceId = context.deviceId,
  }: { readonly amount?: number; readonly deviceId?: DeviceId } = {}
): Promise<EetSaleId> => {
  const [sale] = await saleOf(context, paymentId)
  if (sale === undefined) throw new Error("Expected the payment's sale.")
  const id = createRowId<"EetSale">()
  await runMutationWithCompletion((options) =>
    context.deps.evolu.upsert(
      "eetSale",
      {
        id,
        paymentId,
        billId: sale.billId,
        accountTransactionId: null,
        deviceId,
        method: "iban",
        amount: NonNegativeInteger(amount),
        reportedTipAmount: NonNegativeInteger(0),
        currency: sale.currency,
        environment: sale.environment,
        eic: sale.eic,
        establishmentId: sale.establishmentId,
        cashRegisterId: toEetCashRegisterId(deviceId),
        sequenceNumber: EetSequenceNumberSchema.decode(id),
        saleAt: formatEetDateTime(context.clock.date.now()),
        unsupportedReason: null,
        hadUnansweredAttempt: sqliteFalse,
        attemptStartedAt: null,
        lastAttemptAt: null,
        lastAttemptResult: null,
        lastErrorType: null,
        lastErrorCode: null,
        lastErrorMessage: null,
        lastGlobalTransactionId: null,
        extraFrom: NonNegativeInteger(0),
        isDeleted: sqliteFalse,
      },
      { ...options, owner: context.deps.evoluOwner }
    )
  )
  return id
}

describe("eet reporting job: extra money", () => {
  test("reports a payment settled twice as its sale alone", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)

    await settleTwice(context, paymentId)

    await expect
      .poll(() => salesOf(context, paymentId))
      .toMatchObject([
        {
          extraFrom: null,
          amount: 25_000,
          method: "cashRegister",
          pok: expect.any(String),
        },
      ])
    await settleLater(100)
    await expect(salesOf(context, paymentId)).resolves.toHaveLength(1)
    expect(
      context.responder.requests.map(({ data }) => data.celk_trzba)
    ).toEqual(["250.00"])
    expect(job.errors).toEqual([])
  })

  test("reports one transfer above the payment as the payment's amount", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)

    await settleByTransfer(context, paymentId, {
      amount: 100_000,
      deviceId: context.deviceId,
    })

    await expect
      .poll(() => salesOf(context, paymentId))
      .toMatchObject([
        { extraFrom: null, amount: 25_000, pok: expect.any(String) },
      ])
    await settleLater(100)
    await expect(salesOf(context, paymentId)).resolves.toHaveLength(1)
    expect(job.errors).toEqual([])
  })

  test("reports only what a short first settlement brought", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)

    await settleByTransfer(context, paymentId, {
      amount: 15_000,
      deviceId: context.deviceId,
    })
    await expect
      .poll(() => salesOf(context, paymentId))
      .toMatchObject([
        { extraFrom: null, amount: 15_000, pok: expect.any(String) },
      ])
    context.clock.advance(1_000)
    await settleByTransfer(context, paymentId, {
      amount: 10_000,
      deviceId: context.deviceId,
    })

    await settleLater(100)
    await expect(salesOf(context, paymentId)).resolves.toHaveLength(1)
    expect(
      context.responder.requests.map(({ data }) => data.celk_trzba)
    ).toEqual(["150.00"])
    expect(job.errors).toEqual([])
  })

  test("reports a payment the customer tipped in Qerko without the tip or extra money while tips belong to employees", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    {
      await using run = testCreateRun(context.deps)
      await run.ok(saveEetTipOwner("employees"))
    }
    await using job = await startJob(context)
    // 100 of goods and a 10 tip from Payky's tip screen; the customer tips 15
    // in Qerko instead (qerko/0015).
    const paymentId = await createTestPayment(context, {
      amount: 11_000,
      tipAmount: 1_000,
    })

    await settleThroughQerko(context, paymentId, {
      goods: "100",
      tipBrutto: "15",
      charged: "115",
    })

    await expect
      .poll(() => salesOf(context, paymentId))
      .toMatchObject([
        {
          extraFrom: null,
          amount: 10_000,
          reportedTipAmount: 0,
          pok: expect.any(String),
        },
      ])
    expect(
      context.responder.requests.map(({ data }) => data.celk_trzba)
    ).toEqual(["100.00"])
    expect(job.errors).toEqual([])
  })

  test.each([
    { tipOwner: "business", reported: "800.00" },
    { tipOwner: "employees", reported: "750.00" },
  ] as const)(
    "reports $reported of an 800.00 transfer for 750.00 while tips belong to $tipOwner",
    async ({ tipOwner, reported }) => {
      await using context = await createEetTestContext({ documents: {} })
      await configureEet(context)
      {
        await using run = testCreateRun(context.deps)
        await run.ok(saveEetTipOwner(tipOwner))
      }
      await using job = await startJob(context)
      const paymentId = await createTestPayment(context, { amount: 75_000 })

      await confirmTransferByHand(context, paymentId, 80_000)

      await expect
        .poll(() => salesOf(context, paymentId))
        .toMatchObject([{ extraFrom: null, pok: expect.any(String) }])
      expect(
        context.responder.requests.map(({ data }) => data.celk_trzba)
      ).toEqual([reported])
      expect(job.errors).toEqual([])
    }
  )

  test("reports a payment two devices settled while cut off from sync as one sale each", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    const tablet = createRowId<"Device">()
    const paymentId = await createTestPayment(context)
    {
      await using phone = await startJob(context)
      await settleInCash(context, paymentId)
      await expect
        .poll(() => saleOf(context, paymentId))
        .toMatchObject([{ pok: expect.any(String) }])
      expect(phone.errors).toEqual([])
    }
    context.clock.advance(1_000)
    const transferId = await settleByTransfer(context, paymentId, {
      deviceId: tablet,
    })
    {
      await using run = testCreateRun(context.deps)
      await run.ok(
        createEetSale({
          payment: {
            id: paymentId,
            billId: null,
            amount: NonNegativeInteger(25_000),
            tipAmount: NonNegativeInteger(0),
            cashReceivedAmount: null,
            currency: "CZK",
            method: "iban",
            firstClaimedAt: TimestampMs(context.clock.date.now().getTime()),
            firstClaimTransactionId: transferId,
            firstSettlementValue: NonNegativeInteger(25_000),
          },
          deviceId: tablet,
          documentNumber: "2026-B-000001",
        })
      )
    }
    await using job = await startJob(context, { deviceId: tablet })

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([{ pok: expect.any(String) }, { pok: expect.any(String) }])
    await settleLater(100)
    await expect(salesOf(context, paymentId)).resolves.toHaveLength(2)
    expect(context.responder.requests.map(({ data }) => data.id_pokl)).toEqual([
      toEetCashRegisterId(context.deviceId),
      toEetCashRegisterId(tablet),
    ])
    expect(job.errors).toEqual([])
  })

  test("delivers an extra sale an earlier version recorded, from its own device", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    const tabletDeviceId = createRowId<"Device">()
    await using phone = await startJob(context)
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId)
    await expect
      .poll(() => salesOf(context, paymentId))
      .toMatchObject([{ pok: expect.any(String) }])
    await using tablet = await startJob(context, { deviceId: tabletDeviceId })

    await recordEarlierExtraSale(context, paymentId, {
      deviceId: tabletDeviceId,
    })

    await expect
      .poll(() => salesOf(context, paymentId))
      .toMatchObject([
        { extraFrom: null, deviceId: context.deviceId },
        { extraFrom: 0, deviceId: tabletDeviceId, pok: expect.any(String) },
      ])
    expect(context.responder.requests.map(({ data }) => data.id_pokl)).toEqual([
      toEetCashRegisterId(context.deviceId),
      toEetCashRegisterId(tabletDeviceId),
    ])
    expect([...phone.errors, ...tablet.errors]).toEqual([])
  })
})

describe("eet reporting job: reversals of extra money", () => {
  /** A payment settled twice, its sale and an earlier version's extra sale reported. */
  const reportExtraSale = async (context: EetTestContext) => {
    const paymentId = await createTestPayment(context)
    await settleTwice(context, paymentId)
    await expect
      .poll(() => salesOf(context, paymentId))
      .toMatchObject([{ pok: expect.any(String) }])
    const extraSaleId = await recordEarlierExtraSale(context, paymentId)
    return { paymentId, extraSaleId }
  }

  test("returning the duplicate leaves the real sale reported", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    const { paymentId } = await reportExtraSale(context)
    await expect
      .poll(() => salesOf(context, paymentId))
      .toMatchObject([{ pok: expect.any(String) }, { pok: expect.any(String) }])

    await refundInCash(context, { paymentId, amount: 25_000 })

    await expect
      .poll(() => reversalsOf(context, paymentId))
      .toMatchObject([{ amount: 25_000, pok: expect.any(String) }])
    expect(
      context.responder.requests.map(({ data }) => data.celk_trzba)
    ).toEqual(["250.00", "250.00", "-250.00"])
    expect(job.errors).toEqual([])
  })

  test("returning everything reverses the sale and the extra money", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    const { paymentId } = await reportExtraSale(context)
    await expect
      .poll(() => salesOf(context, paymentId))
      .toMatchObject([{ pok: expect.any(String) }, { pok: expect.any(String) }])

    await refundInCash(context, { paymentId, amount: 50_000 })

    await expect
      .poll(() => reversalsOf(context, paymentId))
      .toMatchObject([{ amount: 50_000, pok: expect.any(String) }])
    expect(job.errors).toEqual([])
  })

  test("reverses a refund of unreported extra money only up to what was reported", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)
    await settleByTransfer(context, paymentId, {
      amount: 15_000,
      deviceId: context.deviceId,
    })
    await expect
      .poll(() => salesOf(context, paymentId))
      .toMatchObject([{ pok: expect.any(String) }])
    context.clock.advance(1_000)
    await settleByTransfer(context, paymentId, {
      amount: 10_000,
      deviceId: context.deviceId,
    })

    await refundInCash(context, { paymentId, amount: 25_000 })

    await expect
      .poll(() => reversalsOf(context, paymentId))
      .toMatchObject([{ amount: 15_000, pok: expect.any(String) }])
    expect(
      context.responder.requests.map(({ data }) => data.celk_trzba)
    ).toEqual(["150.00", "-150.00"])
    expect(job.errors).toEqual([])
  })

  test("returning the second payment of a payment settled twice reverses nothing, and returning the rest reverses the sale", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)
    await settleTwice(context, paymentId)
    await expect
      .poll(() => salesOf(context, paymentId))
      .toMatchObject([{ amount: 25_000, pok: expect.any(String) }])

    await refundInCash(context, { paymentId, amount: 25_000 })
    await settleLater(100)
    await expect(reversalsOf(context, paymentId)).resolves.toEqual([])

    context.clock.advance(1_000)
    await refundInCash(context, { paymentId, amount: 25_000 })
    await expect
      .poll(() => reversalsOf(context, paymentId))
      .toMatchObject([{ amount: 25_000, pok: expect.any(String) }])
    expect(
      context.responder.requests.map(({ data }) => data.celk_trzba)
    ).toEqual(["250.00", "-250.00"])
    expect(job.errors).toEqual([])
  })

  test("refunding the excess of a transfer two cut off devices each documented and reported reverses one sale and corrects no document", async () => {
    await using till = await createEetTestContext({ documents: {} })
    await using phone = await createEetTestContext({ documents: {} })
    for (const device of [till, phone]) {
      await configureEet(device)
      await using run = testCreateRun(device.deps)
      await run.ok(
        saveFiatBankAccount({ enabled: true, currency: "CZK", iban: testIban })
      )
    }
    const paymentId = await createTestPayment(till)
    await syncPayments(till, phone)

    // The till's sync finds the transfer, staff confirm it on the phone.
    await claimListedTransfer(till, paymentId)
    await confirmTransferByHand(phone, paymentId)
    for (const device of [till, phone]) {
      await using _job = await startJob(device)
      await expect
        .poll(() => saleOf(device, paymentId))
        .toMatchObject([{ pok: expect.any(String) }])
      await expect.poll(() => documentsOf(device, paymentId)).toHaveLength(1)
    }
    await syncPayments(phone, till)
    const sales = await salesOf(till, paymentId)
    expect(sales).toHaveLength(2)
    expect(isPaymentReportedTwice(sales)).toBe(true)
    await expect(documentsOf(till, paymentId)).resolves.toHaveLength(2)

    await using run = testCreateRun(till.deps)
    await run.orThrow(
      refundPayment({
        paymentId,
        method: "outside",
        deviceId: till.deviceId,
        amount: NonNegativeInteger(25_000),
      })
    )
    await using job = await startJob(till)
    await expect
      .poll(() => reversalsOf(till, paymentId))
      .toMatchObject([{ amount: 25_000, pok: expect.any(String) }])
    await expect(documentsOf(till, paymentId)).resolves.toHaveLength(2)
    expect(job.errors).toEqual([])
  }, 15_000)

  test("sends the reversal only once the extra sale is confirmed", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)
    await settleTwice(context, paymentId)
    await expect
      .poll(() => salesOf(context, paymentId))
      .toMatchObject([{ pok: expect.any(String) }])
    context.responder.answerNext({
      type: "error",
      code: 4,
      message: "Neplatny podpis SOAP zpravy",
    })
    const extraSaleId = await recordEarlierExtraSale(context, paymentId)
    await expect
      .poll(() => salesOf(context, paymentId))
      .toMatchObject([{}, { lastAttemptResult: "rejected" }])

    await refundInCash(context, { paymentId, amount: 25_000 })
    await expect
      .poll(() => reversalsOf(context, paymentId))
      .toMatchObject([{ amount: 25_000, saleConfirmedAt: null }])
    await settleLater(100)
    expect(context.responder.requests).toHaveLength(2)

    await using run = testCreateRun(context.deps)
    await run.orThrow(
      retryEetSale({ id: extraSaleId, deviceId: context.deviceId })
    )

    await expect
      .poll(() => reversalsOf(context, paymentId))
      .toMatchObject([{ pok: expect.any(String) }])
    expect(job.errors).toEqual([])
  })

  test("refunding the second payment of an overpaid bill reverses only its sale", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    const billId = await createTestBill(context, 25_000)
    const first = await createTestPayment(context, { billId })
    const second = await createTestPayment(context, { billId })
    await settleInCash(context, first)
    await settleByTransfer(context, second, { deviceId: context.deviceId })
    await expect
      .poll(async () => [
        ...(await saleOf(context, first)),
        ...(await saleOf(context, second)),
      ])
      .toMatchObject([{ pok: expect.any(String) }, { pok: expect.any(String) }])

    await refundInCash(context, { paymentId: second, amount: 25_000 })

    await expect
      .poll(() => reversalsOf(context, second))
      .toMatchObject([{ amount: 25_000, pok: expect.any(String) }])
    await expect(reversalsOf(context, first)).resolves.toEqual([])
    expect(job.errors).toEqual([])
  })
})

describe("eet reporting job: documents", () => {
  test("reports no payment whose document is undecided or declined", async () => {
    await using context = await createEetTestContext({
      documents: { policy: "ask" },
    })
    await configureEet(context)
    await using job = await startJob(context)
    const undecided = await createTestPayment(context)
    const declined = await createTestPayment(context)

    await settleInCash(context, undecided)
    await settleInCash(context, declined)
    await answerDocument(context, declined, { issue: "no", eet: "yes" })
    await settleLater(100)

    expect(await context.deps.evolu.loadQuery(allEetSalesQuery)).toEqual([])
    expect(context.responder.requests).toEqual([])
    expect(job.errors).toEqual([])
  })

  test("reports no payment of a group that never gets a document", async () => {
    await using context = await createEetTestContext({
      documents: { policy: "never" },
    })
    await configureEet(context)
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)

    await settleInCash(context, paymentId)
    await settleLater(100)

    await expect(saleOf(context, paymentId)).resolves.toEqual([])
    expect(job.errors).toEqual([])
  })

  test("reports no payment of a group whose EET policy is never", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context, { eetPolicy: "never" })
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)

    await settleInCash(context, paymentId)
    await settleLater(100)

    await expect(saleOf(context, paymentId)).resolves.toEqual([])
    expect(context.responder.requests).toEqual([])
    expect(job.errors).toEqual([])
  })

  test("a card corrected to cash sends nothing more and keeps its document (payment/0044)", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)
    await settleByCard(context, paymentId)
    await expect
      .poll(() => salesOf(context, paymentId))
      .toMatchObject([{ pok: expect.any(String) }])
    const documents = await documentsOf(context, paymentId)
    expect(documents).toHaveLength(1)

    await correctToCash(context, paymentId)
    await settleLater(100)

    await expect(salesOf(context, paymentId)).resolves.toHaveLength(1)
    await expect(documentsOf(context, paymentId)).resolves.toEqual(documents)
    expect(job.errors).toEqual([])
  })

  test.each([
    { name: "card", group: "card", settle: settleByCard },
    { name: "bank transfer", group: "transfer", settle: confirmTransferByHand },
  ] as const)(
    "a $name EET never reports stays out of it once corrected to cash, which it does report, until staff report it (payment/0044)",
    async ({ group, settle }) => {
      await using context = await createEetTestContext({ documents: {} })
      await configureEet(context)
      {
        await using run = testCreateRun(context.deps)
        await run.ok(
          saveMethodPolicy({ subject: "eet", group, policy: "never" })
        )
      }
      context.clock.advance(1_000)
      await using job = await startJob(context)
      const paymentId = await createTestPayment(context)
      await settle(context, paymentId)
      await correctToCash(context, paymentId)
      await settleLater(100)
      await expect(salesOf(context, paymentId)).resolves.toEqual([])

      await answerDocument(context, paymentId, { issue: "yes", eet: "yes" })

      await expect
        .poll(() => salesOf(context, paymentId))
        .toMatchObject([
          { extraFrom: null, amount: 25_000, pok: expect.any(String) },
        ])
      expect(job.errors).toEqual([])
    }
  )

  test("waits for staff's EET answer while EET's policy asks, and reports on a yes", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context, { eetPolicy: "ask" })
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId)
    await settleLater(100)
    await expect(saleOf(context, paymentId)).resolves.toEqual([])

    await answerDocument(context, paymentId, { issue: "yes", eet: "yes" })

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([{ pok: expect.any(String) }])
    expect(job.errors).toEqual([])
  })

  test("takes staff's EET answer for a payment whose document was already issued by itself: a yes reports it, a no does not", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context, { eetPolicy: "ask" })
    await using job = await startJob(context)
    const reported = await createTestPayment(context)
    await settleInCash(context, reported)
    const skipped = await createTestPayment(context)
    await settleInCash(context, skipped)
    {
      await using run = testCreateRun({
        ...context.deps,
        ...createSeenDueDocumentsDep(),
        deviceId: context.deviceId,
      })
      await run.ok(issueDueTaxDocuments())
    }
    await expect(documentsOf(context, reported)).resolves.toHaveLength(1)
    await expect(documentsOf(context, skipped)).resolves.toHaveLength(1)
    await settleLater(100)
    await expect(saleOf(context, reported)).resolves.toEqual([])

    await answerDocument(context, reported, { issue: "yes", eet: "yes" })
    await answerDocument(context, skipped, { issue: "yes", eet: "no" })

    await expect
      .poll(() => saleOf(context, reported))
      .toMatchObject([{ pok: expect.any(String) }])
    await expect(saleOf(context, skipped)).resolves.toEqual([])
    expect(job.errors).toEqual([])
  })

  test("reports a payment answered yes while its document still waits for a rate", async () => {
    await using context = await createEetTestContext({
      documents: { policy: "ask", vatPayer: true },
    })
    await configureEet(context, { eetPolicy: null })
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId)

    await answerDocument(context, paymentId, { issue: "yes", eet: "yes" })

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([{ pok: expect.any(String) }])
    await expect(documentsOf(context, paymentId)).resolves.toEqual([])
    expect(job.errors).toEqual([])
  })

  test("reports a payment by the policies in force at its settlement, whatever is saved before its sale is created", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId)
    {
      await using run = testCreateRun({
        ...context.deps,
        ...createSeenDueDocumentsDep(),
        deviceId: context.deviceId,
      })
      await run.ok(issueDueTaxDocuments())
      context.clock.advance(1_000)
      await run.ok(
        saveMethodPolicy({ subject: "document", group: "all", policy: "never" })
      )
      await run.ok(
        saveMethodPolicy({ subject: "eet", group: "all", policy: "ask" })
      )
    }
    await expect(documentsOf(context, paymentId)).resolves.toHaveLength(1)

    await using job = await startJob(context)

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([{ pok: expect.any(String) }])
    expect(job.errors).toEqual([])
  })

  test("keeps a payment whose short first settlement EET reported to its document when the rest arrives, by any method, after documents turned to never", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    const { evolu } = context.deps
    const restByTransfer = await createTestPayment(context)
    const restInCash = await createTestPayment(context)
    for (const paymentId of [restByTransfer, restInCash]) {
      await settleByTransfer(context, paymentId, {
        amount: 15_000,
        deviceId: context.deviceId,
      })
    }
    const before = await evolu.loadQuery(taxDocumentTriggerQuery)
    await using job = await startJob(context)
    for (const paymentId of [restByTransfer, restInCash]) {
      await expect
        .poll(() => salesOf(context, paymentId))
        .toMatchObject([
          { extraFrom: null, amount: 15_000, pok: expect.any(String) },
        ])
    }
    expect(await evolu.loadQuery(taxDocumentTriggerQuery)).not.toEqual(before)
    context.clock.advance(1_000)
    {
      await using run = testCreateRun(context.deps)
      await run.ok(
        saveMethodPolicy({ subject: "document", group: "all", policy: "never" })
      )
    }
    context.clock.advance(1_000)

    await settleByTransfer(context, restByTransfer, {
      amount: 10_000,
      deviceId: context.deviceId,
    })
    await settleInCash(context, restInCash)
    {
      await using run = testCreateRun({
        ...context.deps,
        ...createSeenDueDocumentsDep(),
        deviceId: context.deviceId,
      })
      await run.ok(issueDueTaxDocuments())
    }

    for (const paymentId of [restByTransfer, restInCash]) {
      const [payment] = await evolu.loadQuery(
        paymentDocumentFactsQuery(paymentId)
      )
      expect(payment?.claims.map((claim) => claim.kind)).toEqual([
        "iban",
        paymentId === restByTransfer ? "iban" : "cashRegister",
      ])
      await expect(documentsOf(context, paymentId)).resolves.toHaveLength(1)
      await expect(salesOf(context, paymentId)).resolves.toMatchObject([
        { extraFrom: null, amount: 15_000 },
      ])
    }
    expect(job.errors).toEqual([])
  })

  test("reports a payment that holds a document though a later answer from another device said no", async () => {
    await using context = await createEetTestContext({
      documents: { policy: "ask" },
    })
    await configureEet(context)
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId)
    await answerDocument(context, paymentId, { issue: "yes" })
    await expect(documentsOf(context, paymentId)).resolves.toHaveLength(1)
    // Another device answered no before the document reached it, and its
    // write is the later one.
    const { evolu, evoluOwner } = context.deps
    await runMutationWithCompletion((options) => {
      evolu.upsert(
        "taxDocumentInput",
        {
          id: createTaxDocumentInputId(paymentId),
          paymentId,
          contentJson: z.encode(TaxDocumentInputJson, {
            deviceId: createRowId<"Device">(),
            givenAt: TimestampMs(context.clock.date.now().getTime()),
            lineRates: [],
            issue: "no",
          }),
        },
        { ...options, owner: evoluOwner }
      )
    })

    await using job = await startJob(context)

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([{ pok: expect.any(String) }])
    expect(job.errors).toEqual([])
  })

  test("reports nothing while documents are off", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    {
      await using run = testCreateRun(context.deps)
      await run.ok(switchDocumentsOff())
    }
    const paymentId = await createTestPayment(context)

    await settleInCash(context, paymentId)
    await settleLater(100)

    await expect(saleOf(context, paymentId)).resolves.toEqual([])
    expect(context.responder.requests).toEqual([])
    expect(job.errors).toEqual([])
  })

  test("reports a payment declined first and issued later with its settlement's date", async () => {
    await using context = await createEetTestContext({
      documents: { policy: "ask" },
    })
    await configureEet(context)
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)
    const settledAt = context.clock.date.now()
    await settleInCash(context, paymentId)
    await answerDocument(context, paymentId, { issue: "no" })
    context.clock.advance(60 * 60 * 1000)
    await settleLater(100)
    await expect(saleOf(context, paymentId)).resolves.toEqual([])

    await answerDocument(context, paymentId, { issue: "yes" })

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([
        { saleAt: formatEetDateTime(settledAt), pok: expect.any(String) },
      ])
    expect(job.errors).toEqual([])
  })
})

describe("eet reporting job: the document's number", () => {
  test("sends the number reserved for the payment's document as the sale's pořadové číslo, never the payment's id", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)

    await settleInCash(context, paymentId)

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([
        { sequenceNumber: "2026-A-000001", pok: expect.any(String) },
      ])
    expect(context.responder.requests).toMatchObject([
      { data: { porad_cis: "2026-A-000001" } },
    ])
    expect((await documentsOf(context, paymentId)).map(({ id }) => id)).toEqual(
      (
        await context.deps.evolu.loadQuery(paymentReservationsQuery(paymentId))
      ).map(({ documentId }) => documentId)
    )
    expect(job.errors).toEqual([])
  })

  test("waits while no device reserved the document's number, also past the takeover, and reports the number its owner reserves", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    const tabletDeviceId = createRowId<"Device">()
    await using phone = await startJob(context, { priorityPeriodMs: 100 })
    const paymentId = await createTestPayment(context, {
      deviceId: tabletDeviceId,
    })
    await settleInCash(context, paymentId, { deviceId: tabletDeviceId })
    context.clock.advance(60 * 60 * 1000)

    await settleLater(300)
    await expect(saleOf(context, paymentId)).resolves.toEqual([])

    await issueOnce(context, tabletDeviceId)

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([
        {
          deviceId: tabletDeviceId,
          sequenceNumber: "2026-A-000001",
          pok: expect.any(String),
        },
      ])
    expect(phone.errors).toEqual([])
  })

  test("a staff yes after the settlement reserves the number with the answer, and the sale goes out while the document waits for its buyer", async () => {
    await using context = await createEetTestContext({
      documents: { policy: "ask", vatPayer: true },
    })
    await configureEet(context)
    const phoneDeviceId = createRowId<"Device">()
    await using till = await startJob(context)
    const paymentId = await createTestPayment(context, { amount: 1_200_000 })
    await settleInCash(context, paymentId)
    await settleLater(300)
    await expect(saleOf(context, paymentId)).resolves.toEqual([])

    await answerDocument(context, paymentId, { issue: "yes" }, phoneDeviceId)

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([
        { sequenceNumber: "2026-B-000001", pok: expect.any(String) },
      ])
    expect(
      await context.deps.evolu.loadQuery(paymentReservationsQuery(paymentId))
    ).toMatchObject([
      { deviceId: phoneDeviceId, number: "2026-B-000001", documentId: null },
    ])
    await expect(documentsOf(context, paymentId)).resolves.toEqual([])
    expect(till.errors).toEqual([])
  })

  test("reports no sale for a payment whose short first settlement covered only its tip, which gets no document", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context, {
      amount: 25_000,
      tipAmount: 5_000,
    })

    await settleByTransfer(context, paymentId, {
      amount: 3_000,
      deviceId: context.deviceId,
    })
    await settleLater(300)

    await expect(saleOf(context, paymentId)).resolves.toEqual([])
    await expect(
      context.deps.evolu.loadQuery(paymentReservationsQuery(paymentId))
    ).resolves.toEqual([])
    expect(job.errors).toEqual([])
  })

  test("reverses a refund under its corrective document's number", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId)
    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([{ pok: expect.any(String) }])

    await refundInCash(context, { paymentId, amount: 5_000 })

    await expect
      .poll(() => reversalsOf(context, paymentId))
      .toMatchObject([
        { sequenceNumber: "2026-A-000002", pok: expect.any(String) },
      ])
    expect(context.responder.requests.at(-1)).toMatchObject({
      data: { porad_cis: "2026-A-000002", celk_trzba: "-50.00" },
    })
    expect(job.errors).toEqual([])
  })

  /** Removes the reservations, as for documents issued before them. */
  const issuedBeforeReservations = async (
    context: EetTestContext,
    reservations: ReadonlyArray<{ readonly id: TaxDocumentId }>
  ) => {
    const { evolu, evoluOwner } = context.deps
    await runMutationWithCompletion((options) => {
      for (const { id } of reservations) {
        evolu.update(
          "taxDocumentReservation",
          { id, isDeleted: sqliteTrue },
          { ...options, owner: evoluOwner }
        )
      }
    })
  }

  test("reports a payment documented before reservations under its issued document's number", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId)
    await issueOnce(context)
    await issuedBeforeReservations(
      context,
      await context.deps.evolu.loadQuery(paymentReservationsQuery(paymentId))
    )
    await expect(
      context.deps.evolu.loadQuery(paymentReservationsQuery(paymentId))
    ).resolves.toEqual([])

    await using job = await startJob(context)

    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([
        { sequenceNumber: "2026-A-000001", pok: expect.any(String) },
      ])
    expect(job.errors).toEqual([])
  })

  test("reverses a refund corrected before reservations under its issued corrective document's number", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId)
    await issueOnce(context)
    const refundId = await refundInCash(context, { paymentId, amount: 5_000 })
    await issueOnce(context)
    await issuedBeforeReservations(context, [
      ...(await context.deps.evolu.loadQuery(
        paymentReservationsQuery(paymentId)
      )),
      ...(await context.deps.evolu.loadQuery(
        refundReservationsQuery(refundId)
      )),
    ])

    await using job = await startJob(context)

    await expect
      .poll(() => reversalsOf(context, paymentId))
      .toMatchObject([
        { sequenceNumber: "2026-A-000002", pok: expect.any(String) },
      ])
    expect(job.errors).toEqual([])
  })

  test("a refund of a payment whose reserved document is not issued yet waits for that document and then for its corrective document", async () => {
    await using context = await createEetTestContext({
      documents: { vatPayer: true },
    })
    await configureEet(context)
    await using taxRateRun = testCreateRun(context.deps)
    const standard = await taxRateRun.ok(
      createTaxRate({
        name: NonEmptyString255("Základní"),
        rate: TaxRatePercentage(2100),
        isDefault: true,
      })
    )
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context, {
      amount: 1_240_000,
      generalItem: { name: "Alkoholické nápoje", taxRateId: standard },
    })
    await settleInCash(context, paymentId)
    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([
        { sequenceNumber: "2026-A-000001", pok: expect.any(String) },
      ])
    await expect(documentsOf(context, paymentId)).resolves.toEqual([])

    const refundId = await refundInCash(context, { paymentId, amount: 5_000 })
    await settleLater(300)
    await expect(reversalsOf(context, paymentId)).resolves.toEqual([])

    await using device = await createTestDeviceAccountDep()
    await using buyerRun = testCreateRun({
      ...testJobStoreDeps(),
      ...context.deps,
      ...device.deviceAccount,
      deviceId: context.deviceId,
    })
    await buyerRun.orThrow(
      giveBuyer({
        paymentId,
        buyer: {
          name: "Firma a.s.",
          address: "Dlouhá 1, 110 00 Praha 1",
          vatNumber: "CZ12345678",
        },
      })
    )

    await expect
      .poll(() => reversalsOf(context, paymentId))
      .toMatchObject([
        { sequenceNumber: "2026-A-000002", pok: expect.any(String) },
      ])
    const [correction] = await context.deps.evolu.loadQuery(
      refundReservationsQuery(refundId)
    )
    expect(correction).toMatchObject({
      number: "2026-A-000002",
      documentId:
        correction === undefined
          ? null
          : issuedDocumentId({
              deviceId: context.deviceId,
              reservationId: correction.id,
            }),
    })
    expect(job.errors).toEqual([])
  }, 15_000)

  test("reverses a refund of money above the goods, which no corrective document corrects, under the refund's id", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)
    await settleByTransfer(context, paymentId, {
      amount: 30_000,
      deviceId: context.deviceId,
    })
    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([{ pok: expect.any(String) }])
    // Only money above the goods that a sale reported is reversed
    // (eet/0024): here an earlier version's extra money sale.
    await recordEarlierExtraSale(context, paymentId, { amount: 5_000 })
    await expect
      .poll(() => salesOf(context, paymentId))
      .toMatchObject([{ pok: expect.any(String) }, { pok: expect.any(String) }])

    const refundId = await refundInCash(context, { paymentId, amount: 5_000 })

    await expect
      .poll(() => reversalsOf(context, paymentId))
      .toMatchObject([{ sequenceNumber: refundId, pok: expect.any(String) }])
    expect(job.errors).toEqual([])
  })
})

describe("eet reporting job: one number for the sale and its documents", () => {
  /** A run on the till outside its jobs, as staff's press. */
  const onTheTill = async (context: EetTestContext) => {
    const device = await createTestDeviceAccountDep()
    const run = testCreateRun({
      ...testJobStoreDeps(),
      ...context.deps,
      ...device.deviceAccount,
      deviceId: context.deviceId,
    })
    return {
      run,
      [Symbol.asyncDispose]: async () => {
        await run[Symbol.asyncDispose]()
        await device[Symbol.asyncDispose]()
      },
    }
  }

  test("a sale keeps the number it went out under when an earlier reservation arrives, and the document that waited for its buyer is issued under that number", async () => {
    await using context = await createEetTestContext({
      documents: { vatPayer: true },
    })
    await configureEet(context)
    await using taxRateRun = testCreateRun(context.deps)
    const standard = await taxRateRun.ok(
      createTaxRate({
        name: NonEmptyString255("Základní"),
        rate: TaxRatePercentage(2100),
        isDefault: true,
      })
    )
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context, {
      amount: 1_240_000,
      generalItem: { name: "Alkoholické nápoje", taxRateId: standard },
    })
    await settleInCash(context, paymentId)
    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([
        { sequenceNumber: "2026-A-000001", pok: expect.any(String) },
      ])

    // A phone, cut off from the till, reserved for the payment earlier; its
    // reservation arrives only now.
    await runMutationWithCompletion((options) => {
      context.deps.evolu.upsert(
        "taxDocumentReservation",
        {
          id: createRowId<"TaxDocument">(),
          paymentId,
          deviceId: createRowId<"Device">(),
          codeIndex: NumberingCodeIndex(2),
          period: NumberingPeriod("2026"),
          serial: PositiveInteger(1),
          number: NonEmptyString255("2026-B-000001"),
          reservedAt: TimestampMs(
            context.clock.date.now().getTime() - 60 * 1000
          ),
        },
        { ...options, owner: context.deps.evoluOwner }
      )
    })
    await settleLater(300)
    await expect(
      context.deps.evolu.loadQuery(paymentReservedNumberQuery(paymentId))
    ).resolves.toEqual([{ number: "2026-A-000001" }])

    await using till = await onTheTill(context)
    await till.run.orThrow(
      giveBuyer({
        paymentId,
        buyer: {
          name: "Firma a.s.",
          address: "Dlouhá 1, 110 00 Praha 1",
          vatNumber: "CZ12345678",
        },
      })
    )

    const [document] = await documentsOf(context, paymentId)
    expect(readSaleDocumentContent(document?.contentJson ?? "")?.number).toBe(
      "2026-A-000001"
    )
    await settleLater(300)
    expect(await saleOf(context, paymentId)).toMatchObject([
      { sequenceNumber: "2026-A-000001" },
    ])
    expect(
      context.responder.requests.map((request) => request.data.porad_cis)
    ).toEqual(["2026-A-000001"])
    expect(job.errors).toEqual([])
  }, 15_000)

  test("cancelling a document issued a second time under the sale's number sends EET nothing: no reversal, no other sale", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    await using job = await startJob(context)
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId)
    await expect
      .poll(() => saleOf(context, paymentId))
      .toMatchObject([
        { sequenceNumber: "2026-A-000001", pok: expect.any(String) },
      ])
    await expect.poll(() => documentsOf(context, paymentId)).toHaveLength(1)
    const [[reservation], [issued]] = await Promise.all([
      context.deps.evolu.loadQuery(paymentReservationsQuery(paymentId)),
      documentsOf(context, paymentId),
    ])
    if (reservation === undefined || issued === undefined) {
      throw new Error("No document was issued.")
    }

    // A phone, cut off from the till, issued the same document under the
    // same reservation (tax-document/0032).
    await settleLater(5)
    const phone = createRowId<"Device">()
    const copy = issuedDocumentId({
      deviceId: phone,
      reservationId: reservation.id,
    })
    await runMutationWithCompletion((options) => {
      context.deps.evolu.upsert(
        "taxDocument",
        {
          id: copy,
          paymentId,
          deviceId: phone,
          year: issued.year,
          serial: issued.serial,
          codeIndex: reservation.codeIndex,
          period: reservation.period,
          contentJson: issued.contentJson,
        },
        { ...options, owner: context.deps.evoluOwner }
      )
    })
    expect([
      ...cancellableDocumentIds(await documentsOf(context, paymentId)),
    ]).toEqual([copy])

    await using till = await onTheTill(context)
    await till.run.orThrow(cancelSurplusDocument(copy))
    await settleLater(300)

    expect(await documentsOf(context, paymentId)).toHaveLength(3)
    await expect(reversalsOf(context, paymentId)).resolves.toEqual([])
    expect(await saleOf(context, paymentId)).toHaveLength(1)
    expect(context.responder.requests).toHaveLength(1)
    expect(job.errors).toEqual([])
  }, 15_000)
})
