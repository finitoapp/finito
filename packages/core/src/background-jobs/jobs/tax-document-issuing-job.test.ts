import { err, type Task, testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { z } from "zod"
import { deriveDeviceAccountId } from "../../evolu/device-account.ts"
import { createQuery } from "../../evolu/schema.ts"
import {
  createAresApiDep,
  lookUpAresIdentity,
} from "../../integrations/ares/ares-client.ts"
import { createFakeAres } from "../../integrations/ares/fake-ares.ts"
import { createQerkoApiDep } from "../../integrations/qerko/qerko-client.ts"
import { createQerkoConnectionStatusDep } from "../../integrations/qerko/qerko-connection-status.ts"
import type { QerkoWirePayment } from "../../integrations/qerko/qerko-rpc.ts"
import { createQerkoSocketDep } from "../../integrations/qerko/qerko-socket.ts"
import { createYadioApiDep } from "../../integrations/yadio/yadio-client.ts"
import {
  saveCardSwitchioAccount,
  saveQerkoPaymentAccount,
  setCardSwitchioManualConfirm,
} from "../../modules/account/account-actions.ts"
import { createQerkoPaymentAccountId } from "../../modules/account/account-utils.ts"
import {
  setDocumentFooter,
  updateSettings,
} from "../../modules/app-settings/app-settings-actions.ts"
import { DocumentFooter } from "../../modules/app-settings/app-settings-types.ts"
import {
  addCatalogItemToBill,
  addManualAmountToBill,
  addTipToBill,
  createBill,
} from "../../modules/bill/bill-actions.ts"
import type { BillId } from "../../modules/bill/bill-types.ts"
import { appendBillLines } from "../../modules/bill-line/bill-line-actions.ts"
import {
  createCatalogItem,
  updateCatalogItem,
} from "../../modules/catalog-item/catalog-item-actions.ts"
import { catalogItemByIdQuery } from "../../modules/catalog-item/catalog-item-queries.ts"
import type { DeviceId } from "../../modules/device/device-types.ts"
import {
  createEetTestContext,
  createTestPayment,
  type EetTestContext,
  settleByTransfer,
  settleInCash,
} from "../../modules/eet/eet-test-fixtures.ts"
import { createOrReuseItemSnapshot } from "../../modules/item/item-actions.ts"
import { itemsByBillIdQuery } from "../../modules/item/item-queries.ts"
import { createStandaloneItemSnapshot } from "../../modules/item/item-utils.ts"
import {
  saveBusinessIdentity,
  setLegalEntity,
  switchDocumentsOff,
} from "../../modules/legal-entity/legal-entity-actions.ts"
import { Ico } from "../../modules/legal-entity/legal-entity-types.ts"
import { legalEntityId } from "../../modules/legal-entity/legal-entity-utils.ts"
import { saveMethodPolicy } from "../../modules/method-policy/method-policy-actions.ts"
import {
  cancelPayment,
  confirmPaymentPaidDespiteCancellation,
  markPaymentPaidCard,
} from "../../modules/payment/payment-actions.ts"
import { preparePaymentMethod } from "../../modules/payment/payment-preparation-actions.ts"
import {
  settleQerkoPayment,
  startQerkoPayment,
} from "../../modules/payment/payment-qerko-payment-actions.ts"
import type { PaymentId } from "../../modules/payment/payment-types.ts"
import { saveQerkoPlugin } from "../../modules/qerko-plugin/qerko-plugin-actions.ts"
import { activeReconciliationClaimsByPaymentIdQuery } from "../../modules/reconciliation-claim/reconciliation-claim-queries.ts"
import { refundPayment } from "../../modules/refund/refund-actions.ts"
import { refundablePaymentLinesQuery } from "../../modules/refund/refund-queries.ts"
import type { RefundId } from "../../modules/refund/refund-types.ts"
import {
  createRowId,
  runMutationWithCompletion,
} from "../../modules/shared/evolu-utils.ts"
import { MasterKey } from "../../modules/shared/key-derivation.ts"
import {
  NumberingCodeIndex,
  NumberingPeriod,
} from "../../modules/shared/numbering.ts"
import {
  NonEmptyString255,
  NonEmptyStringSchema,
  NonNegativeInteger,
  PositiveInteger,
  PositiveNumber,
  TimestampMs,
} from "../../modules/shared/schema.ts"
import {
  answerDocumentQuestion,
  cancelSurplusDocument,
  giveBuyer,
  giveLineRates,
  issueCorrectiveDocument,
  issueCorrectiveDocumentHere,
  issueDueTaxDocuments,
  issueTaxDocument,
  issueTaxDocumentHere,
  issueWithoutBuyer,
  loadDocumentsOverview,
  nameItems,
  replaceReceiptWithTaxDocument,
  updateTaxDocumentNumberSeries,
} from "../../modules/tax-document/tax-document-actions.ts"
import { pragueDay } from "../../modules/tax-document/tax-document-content-utils.ts"
import { holdingsOf } from "../../modules/tax-document/tax-document-holding-utils.ts"
import type { ChosenGeneralItem } from "../../modules/tax-document/tax-document-line-utils.ts"
import {
  createTaxDocumentId,
  issuedDocumentId,
  type TaxDocumentNumberFormat,
} from "../../modules/tax-document/tax-document-number-utils.ts"
import {
  documentHintsToWriteQuery,
  lastSerialsInPeriodQuery,
  loadAccountDocumentFacts,
  paymentDocumentFactsQuery,
  paymentReservationsQuery,
  refundReservationsQuery,
  taxDocumentNumberSeriesQuery,
  taxDocumentsByPaymentIdQuery,
  taxDocumentTriggerQuery,
  twiceCorrectedDocumentsQuery,
  undocumentedPaymentsFactsQuery,
} from "../../modules/tax-document/tax-document-queries.ts"
import {
  createSeenDueDocumentsDep,
  createSeenDueDocumentsStore,
  type SeenDueDocumentsStore,
} from "../../modules/tax-document/tax-document-seen-due.ts"
import type {
  DocumentLine,
  GivenLineRate,
  ItemChoice,
  TaxDocumentId,
} from "../../modules/tax-document/tax-document-types.ts"
import {
  createTaxDocumentInputId,
  derivePaymentDocumentState,
  derivePaymentDocumentsView,
  documentMarksAt,
  isCorrectiveDocument,
  paymentDocumentDecision,
  readDocumentContent,
  readDocumentInput,
  readSaleDocumentContent,
  registeredBuyer,
  TaxDocumentContentJson,
  TaxDocumentInputJson,
  toPaymentDocumentFacts,
  undecidedPaymentIds,
} from "../../modules/tax-document/tax-document-utils.ts"
import {
  createTaxRate,
  renameTaxRate,
} from "../../modules/tax-rate/tax-rate-actions.ts"
import {
  type TaxRateId,
  TaxRatePercentage,
} from "../../modules/tax-rate/tax-rate-types.ts"
import { createFakeSparkWallet } from "../../spark/spark-wallet-test-fixtures.ts"
import {
  createTestDeviceAccountDep,
  testJobStoreDeps,
} from "../../testing/background-jobs.ts"
import {
  billOfCatalogItems,
  claimTransferByHand,
  issueDocuments,
  testBusinessIdentity,
} from "../../testing/documents.ts"
import {
  testCorrectiveDocumentContent,
  testNonPayerDocumentContent,
} from "../../testing/tax-documents.ts"
import type { AppBackgroundJobContext } from "../background-job-types.ts"
import { cliBackgroundJobs } from "../background-jobs.ts"
import { createNotificationStore } from "../notifications.ts"
import {
  createTaxDocumentIssuingJob,
  startTaxDocumentIssuingJob,
} from "./tax-document-issuing-job.ts"

type TestDevice = Awaited<ReturnType<typeof createTestDeviceAccountDep>>

const jobDepsOf = (
  context: EetTestContext,
  {
    deviceId,
    deviceAccount,
    evolu = context.deps.evolu,
    errors = [],
    seenDue,
  }: {
    readonly deviceId: DeviceId
    readonly deviceAccount: TestDevice["deviceAccount"]
    readonly evolu?: EetTestContext["deps"]["evolu"]
    readonly errors?: unknown[]
    readonly seenDue?: SeenDueDocumentsStore | undefined
  }
): AppBackgroundJobContext => ({
  ...testJobStoreDeps(),
  ...createSeenDueDocumentsDep(seenDue),
  ...context.deps,
  // After the context's deps, which carry a device database of their own.
  ...deviceAccount,
  ...createQerkoApiDep({ posId: "test" }),
  ...createQerkoSocketDep(),
  ...createQerkoConnectionStatusDep(),
  connectivity: { onOnline: () => () => undefined },
  evolu,
  deviceId,
  onError: (error) => {
    errors.push(error)
  },
})

const startJob = async (
  context: EetTestContext,
  {
    deviceId = context.deviceId,
    sharedDevice,
    recheckMs,
    evolu,
    seenDue,
  }: {
    readonly deviceId?: DeviceId
    readonly sharedDevice?: TestDevice
    readonly recheckMs?: number
    readonly evolu?: EetTestContext["deps"]["evolu"]
    readonly seenDue?: SeenDueDocumentsStore
  } = {}
) => {
  const errors: unknown[] = []
  const ownDevice =
    sharedDevice === undefined ? await createTestDeviceAccountDep() : null
  const device = sharedDevice ?? ownDevice
  if (device === null) throw new Error("No device database.")
  const notifications = createNotificationStore()
  const run = testCreateRun({
    ...jobDepsOf(context, {
      deviceId,
      deviceAccount: device.deviceAccount,
      evolu,
      errors,
      seenDue,
    }),
    notifications: notifications.notifications,
  })
  const job = await run.ok(createTaxDocumentIssuingJob({ recheckMs }))

  return {
    errors,
    notifications,
    [Symbol.asyncDispose]: async () => {
      await job[Symbol.asyncDispose]()
      await run[Symbol.asyncDispose]()
      await ownDevice?.[Symbol.asyncDispose]()
    },
  }
}

const documentsOf = async (context: EetTestContext, paymentId: PaymentId) =>
  (
    await context.deps.evolu.loadQuery(taxDocumentsByPaymentIdQuery(paymentId))
  ).map((row) => ({
    deviceId: row.deviceId,
    year: row.year,
    serial: row.serial,
    content: readDocumentContent(row.contentJson),
  }))

const switchDocumentsOn = async (
  context: EetTestContext,
  account: Parameters<typeof issueDocuments>[1] = { vatPayer: false }
) => {
  await using run = testCreateRun(context.deps)
  await issueDocuments(run, account)
}

const settleInQerko = async (
  context: EetTestContext,
  paymentId: PaymentId,
  charged: string
): Promise<void> => {
  await using run = testCreateRun({
    ...context.deps,
    ...createQerkoApiDep({ posId: "test" }),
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
      identificationNumber: NonEmptyString255("25596641"),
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
    items: [{ name: "Platba", price: charged, quantity: "1" }],
    parts: [
      { provider: { id: "qerko", name: "Card", type: "CARD" }, total: charged },
    ],
    discount: null,
    tipBrutto: "0",
    tipNetto: "0",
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

const settleSomewhereElse = () =>
  new Promise((resolve) => setTimeout(resolve, 250))

const tablet = createRowId<"Device">()
const phone = createRowId<"Device">()

describe("tax document issuing job: who issues", () => {
  test("issues a document at once for cash on the till, with the till's series number", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    await using _till = await startJob(context)

    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)

    await expect
      .poll(() => documentsOf(context, paymentId))
      .toMatchObject([
        {
          deviceId: context.deviceId,
          year: 2026,
          serial: 1,
          content: {
            kind: "receipt",
            number: "2026-A-000001",
            goodsTotal: 6_500,
            paymentMethod: "cash",
          },
        },
      ])
  }, 15_000)

  test("a card payment gets a document that says it was paid by card", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    await using _till = await startJob(context)
    await using run = testCreateRun(context.deps)
    const cardAccountId = await run.ok(
      saveCardSwitchioAccount({ enabled: true, currency: "CZK" })
    )
    if (cardAccountId === null) throw new Error("No card account.")
    await run.ok(
      setCardSwitchioManualConfirm({ accountId: cardAccountId, enabled: true })
    )

    const paymentId = await createTestPayment(context, { amount: 15_500 })
    await run.orThrow(
      markPaymentPaidCard({
        paymentId,
        accountId: cardAccountId,
        deviceId: context.deviceId,
      })
    )

    await expect
      .poll(() => documentsOf(context, paymentId))
      .toMatchObject([
        {
          deviceId: context.deviceId,
          content: { goodsTotal: 15_500, paid: 15_500, paymentMethod: "card" },
        },
      ])
  }, 15_000)

  test("a payment paid in Qerko gets the merchant's document", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    await using _till = await startJob(context)

    const paymentId = await createTestPayment(context, { amount: 15_500 })
    await settleInQerko(context, paymentId, "155")

    await expect
      .poll(() => documentsOf(context, paymentId))
      .toMatchObject([
        {
          deviceId: context.deviceId,
          content: { goodsTotal: 15_500, paymentMethod: "qerko" },
        },
      ])
  }, 15_000)

  test("the device that created the payment issues for a transfer the app matched", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    await using _till = await startJob(context)
    await using _tablet = await startJob(context, { deviceId: tablet })

    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleByTransfer(context, paymentId, {
      amount: 6_500,
      deviceId: null,
    })

    await expect
      .poll(() => documentsOf(context, paymentId))
      .toMatchObject([{ deviceId: context.deviceId }])
  }, 15_000)

  test("a device that does not own a document never issues it, also an hour after the settlement", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    await using _tablet = await startJob(context, {
      deviceId: tablet,
      recheckMs: 50,
    })

    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)
    context.clock.advance(60 * 60 * 1000)
    await settleSomewhereElse()

    expect(await documentsOf(context, paymentId)).toEqual([])
  }, 15_000)

  test("a rest payment whose earlier payment gets its document later is issued by the rest's owner alone", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    await using run = testCreateRun(context.deps)
    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(
      addManualAmountToBill({
        billId,
        deviceId: null,
        name: NonEmptyString255("Espresso"),
        currency: "CZK",
        totalAmount: NonNegativeInteger(6_500),
      })
    )
    const first = await createTestPayment(context, {
      deviceId: tablet,
      billId,
      amount: 6_500,
    })
    const cakeAnotherDeviceAdded = await run.ok(
      createOrReuseItemSnapshot(
        createStandaloneItemSnapshot({
          catalogItemId: null,
          name: NonEmptyString255("Dort"),
          description: null,
          currency: "CZK",
          unitAmount: NonNegativeInteger(8_000),
          taxRateId: null,
        })
      )
    )
    await run.ok(
      appendBillLines([
        {
          billId,
          deviceId: null,
          catalogItemId: null,
          itemId: cakeAnotherDeviceAdded.id,
          type: "manualAmount",
          kind: "add",
          quantity: PositiveNumber(1),
          totalAmount: NonNegativeInteger(8_000),
        },
      ])
    )
    await settleInCash(context, first, { deviceId: tablet })
    const rest = await createTestPayment(context, { billId, amount: 8_000 })
    await settleInCash(context, rest)

    await using _till = await startJob(context)
    await settleSomewhereElse()
    expect(await documentsOf(context, rest)).toEqual([])

    context.clock.advance(60 * 60 * 1000)
    await using _tablet = await startJob(context, { deviceId: tablet })

    await expect
      .poll(() => documentsOf(context, first))
      .toMatchObject([
        { deviceId: tablet, content: { lines: [{ name: "Espresso" }] } },
      ])
    await expect
      .poll(() => documentsOf(context, rest))
      .toMatchObject([
        {
          deviceId: context.deviceId,
          content: { lines: [{ name: "Dort", amount: 8_000 }] },
        },
      ])
  }, 20_000)

  test("a device that sees a document issues none", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    await using device = await createTestDeviceAccountDep()
    await using run = testCreateRun(
      jobDepsOf(context, {
        deviceId: context.deviceId,
        deviceAccount: device.deviceAccount,
      })
    )
    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)

    const issued = await run.ok(issueTaxDocument(paymentId))
    const again = await run.ok(issueTaxDocument(paymentId))

    expect(issued).not.toBeNull()
    expect(again).toBeNull()
    expect(await documentsOf(context, paymentId)).toHaveLength(1)
  }, 15_000)

  test("two tabs of one device running the job for one payment leave one document", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    await using sharedDevice = await createTestDeviceAccountDep()
    await using _firstTab = await startJob(context, { sharedDevice })
    await using _secondTab = await startJob(context, { sharedDevice })

    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)

    await expect.poll(() => documentsOf(context, paymentId)).toHaveLength(1)
    await settleSomewhereElse()
    expect(await documentsOf(context, paymentId)).toHaveLength(1)
  }, 15_000)

  test("no device issues for a payment the CLI created", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    await using _till = await startJob(context, { recheckMs: 50 })

    const paymentId = await createTestPayment(context, {
      deviceId: null,
      amount: 6_500,
    })
    await settleByTransfer(context, paymentId, {
      amount: 6_500,
      deviceId: null,
    })
    await settleSomewhereElse()

    expect(await documentsOf(context, paymentId)).toEqual([])
  }, 15_000)
})

describe("tax document issuing job: where documents are issued", () => {
  const settledPayment = async (
    context: EetTestContext,
    amount = 6_500,
    generalItem?: ChosenGeneralItem
  ): Promise<PaymentId> => {
    const paymentId = await createTestPayment(context, { amount, generalItem })
    await settleInCash(context, paymentId)
    return paymentId
  }

  test("issues none for a payment settled before the documents moment", async () => {
    await using context = await createEetTestContext()
    const before = await settledPayment(context)
    context.clock.advance(5 * 60 * 1000)
    await switchDocumentsOn(context)
    await using _till = await startJob(context)
    const after = await settledPayment(context)

    await expect.poll(() => documentsOf(context, after)).toHaveLength(1)
    expect(await documentsOf(context, before)).toEqual([])
  }, 15_000)

  test("issues none while documents are switched off, and keeps what was issued", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    await using _till = await startJob(context, { recheckMs: 50 })
    const issued = await settledPayment(context)
    await expect.poll(() => documentsOf(context, issued)).toHaveLength(1)

    await using run = testCreateRun(context.deps)
    await run.ok(switchDocumentsOff())
    const afterwards = await settledPayment(context)
    await settleSomewhereElse()

    expect(await documentsOf(context, afterwards)).toEqual([])
    expect(await documentsOf(context, issued)).toHaveLength(1)
  }, 15_000)

  test("issues none while the account is in EUR", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    await using _till = await startJob(context, { recheckMs: 50 })
    await using run = testCreateRun(context.deps)

    await run.ok(updateSettings({ fiatCurrency: "EUR" }))
    const inEur = await settledPayment(context)
    await settleSomewhereElse()

    expect(await documentsOf(context, inEur)).toEqual([])
  }, 15_000)

  test("waits while another device's edit left the IČO empty, and issues once it is back", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    await using _till = await startJob(context, { recheckMs: 50 })
    const { evolu, evoluOwner } = context.deps

    evolu.upsert(
      "legalEntityCz",
      { id: legalEntityId, registrationNumber: null },
      { owner: evoluOwner }
    )
    const paymentId = await settledPayment(context)
    await settleSomewhereElse()
    expect(await documentsOf(context, paymentId)).toEqual([])

    await using run = testCreateRun(context.deps)
    await run.orThrow(
      saveBusinessIdentity({
        registrationNumber: testBusinessIdentity.registrationNumber,
      })
    )

    await expect.poll(() => documentsOf(context, paymentId)).toHaveLength(1)
  }, 15_000)

  test("issues none for a VAT payer's line without a rate or goods above 10 000 Kč", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context, { vatPayer: true })
    await using _till = await startJob(context, { recheckMs: 50 })
    await using run = testCreateRun(context.deps)

    const withoutRate = await settledPayment(context)
    const standard = await run.ok(
      createTaxRate({
        name: NonEmptyString255("Základní"),
        rate: TaxRatePercentage(2100),
        isDefault: true,
      })
    )
    const alcohol = { name: "Alkoholické nápoje", taxRateId: standard }
    const aboveLimit = await settledPayment(context, 1_240_000, alcohol)
    const atTheRate = await settledPayment(context, 12_000, alcohol)

    await expect
      .poll(() => documentsOf(context, atTheRate))
      .toMatchObject([
        {
          content: {
            kind: "simplifiedTaxDocument",
            lines: [{ name: "Alkoholické nápoje", ratePercentage: 2100 }],
            recap: [{ base: 9_917, tax: 2_083, total: 12_000 }],
          },
        },
      ])
    expect(await documentsOf(context, withoutRate)).toEqual([])
    expect(await documentsOf(context, aboveLimit)).toEqual([])
  }, 15_000)

  test("issues once staff confirms a canceled payment that money arrived for", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    await using _till = await startJob(context, { recheckMs: 50 })
    await using run = testCreateRun(context.deps)

    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await run.orThrow(cancelPayment(paymentId))
    await settleByTransfer(context, paymentId, {
      amount: 6_500,
      deviceId: context.deviceId,
    })
    await settleSomewhereElse()
    expect(await documentsOf(context, paymentId)).toEqual([])

    await run.orThrow(confirmPaymentPaidDespiteCancellation(paymentId))

    await expect.poll(() => documentsOf(context, paymentId)).toHaveLength(1)
  }, 15_000)
})

describe("tax document issuing job: numbers", () => {
  test("two devices number in a series each", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    await using _till = await startJob(context)
    await using _tablet = await startJob(context, { deviceId: tablet })

    const onTill = await createTestPayment(context, { amount: 6_500 })
    const alsoOnTill = await createTestPayment(context, { amount: 7_500 })
    const onTablet = await createTestPayment(context, {
      deviceId: tablet,
      amount: 6_500,
    })
    await settleInCash(context, onTill)
    await expect.poll(() => documentsOf(context, onTill)).toHaveLength(1)
    await settleInCash(context, alsoOnTill)
    await expect.poll(() => documentsOf(context, alsoOnTill)).toHaveLength(1)
    await settleInCash(context, onTablet, { deviceId: tablet })
    await expect.poll(() => documentsOf(context, onTablet)).toHaveLength(1)

    const numbers = await Promise.all(
      [onTill, alsoOnTill, onTablet].map(
        async (paymentId) =>
          (await documentsOf(context, paymentId))[0]?.content?.number
      )
    )
    // The tablet's serial does not depend on the till's documents, so the
    // two number offline without a repeat.
    expect(numbers).toEqual(["2026-A-000001", "2026-A-000002", "2026-B-000001"])
  }, 15_000)

  test("a replacement installation starts its own series", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    await using _till = await startJob(context)
    await using _tablet = await startJob(context, { deviceId: tablet })
    const numberOf = async (paymentId: PaymentId) => {
      await expect.poll(() => documentsOf(context, paymentId)).toHaveLength(1)
      return (await documentsOf(context, paymentId))[0]?.content?.number
    }
    await createTestPayment(context, { amount: 6_500 })
    const onTablet = await createTestPayment(context, {
      deviceId: tablet,
      amount: 6_500,
    })
    await settleInCash(context, onTablet, { deviceId: tablet })
    expect(await numberOf(onTablet)).toBe("2026-B-000001")

    const restored = createRowId<"Device">()
    await using _restored = await startJob(context, { deviceId: restored })
    const onRestored = await createTestPayment(context, {
      deviceId: restored,
      amount: 6_500,
    })
    await settleInCash(context, onRestored, { deviceId: restored })

    expect(await numberOf(onRestored)).toBe("2026-C-000001")
  }, 20_000)

  test("concurrent first edits preserve both format fields and default the others", async () => {
    await using context = await createEetTestContext()
    await using run = testCreateRun(context.deps)
    await Promise.all([
      run.ok(updateTaxDocumentNumberSeries({ yearFormat: "short" })),
      run.ok(updateTaxDocumentNumberSeries({ reset: "monthly" })),
    ])
    expect(
      await context.deps.evolu.loadQuery(taxDocumentNumberSeriesQuery)
    ).toEqual([
      {
        yearFormat: "short",
        reset: "monthly",
        serialNumberDigits: 6,
      },
    ])
  })

  test("a monthly series restarts each month, and each document keeps its own row", async () => {
    await using context = await createEetTestContext({
      now: new Date("2026-12-31T22:30:00+01:00"),
    })
    await switchDocumentsOn(context)
    {
      await using run = testCreateRun(context.deps)
      await run.ok(
        updateTaxDocumentNumberSeries({
          serialNumberDigits: PositiveInteger(6),
          yearFormat: "default",
          reset: "monthly",
        })
      )
    }
    await using _till = await startJob(context)
    const issuedFor = async () => {
      const paymentId = await createTestPayment(context, { amount: 6_500 })
      await settleInCash(context, paymentId)
      await expect.poll(() => documentsOf(context, paymentId)).toHaveLength(1)
      const [document] = await documentsOf(context, paymentId)
      return { serial: document?.serial, number: document?.content?.number }
    }

    expect(await issuedFor()).toEqual({
      serial: 1,
      number: "202612-A-000001",
    })
    context.clock.advance(2 * 60 * 60 * 1000)
    expect(await issuedFor()).toEqual({
      serial: 1,
      number: "202701-A-000001",
    })
    expect(await issuedFor()).toEqual({
      serial: 2,
      number: "202701-A-000002",
    })
  }, 20_000)

  test("a format change in the middle of a year repeats no number", async () => {
    await using context = await createEetTestContext({
      now: new Date("2026-06-05T12:00:00+02:00"),
    })
    await switchDocumentsOn(context)
    await using _till = await startJob(context)
    const setFormat = async (format: TaxDocumentNumberFormat) => {
      await using run = testCreateRun(context.deps)
      await run.ok(updateTaxDocumentNumberSeries(format))
    }
    const numberOfNext = async () => {
      const paymentId = await createTestPayment(context, { amount: 6_500 })
      await settleInCash(context, paymentId)
      await expect.poll(() => documentsOf(context, paymentId)).toHaveLength(1)
      return (await documentsOf(context, paymentId))[0]?.content?.number
    }
    const yearly = {
      serialNumberDigits: PositiveInteger(6),
      yearFormat: "default",
      reset: "yearly",
    } as const

    const numbers = [await numberOfNext(), await numberOfNext()]
    await setFormat({ ...yearly, reset: "daily" })
    numbers.push(await numberOfNext())
    await setFormat({
      ...yearly,
      yearFormat: "short",
      serialNumberDigits: PositiveInteger(4),
    })
    numbers.push(await numberOfNext())

    expect(numbers).toEqual([
      "2026-A-000001",
      "2026-A-000002",
      "20260605-A-000001",
      "26-A-0003",
    ])
  }, 20_000)

  test("a device numbers in the order it issues and restarts at 1 in a new Prague year", async () => {
    await using context = await createEetTestContext({
      now: new Date("2026-12-31T22:30:00+01:00"),
    })
    await switchDocumentsOn(context)
    await using _till = await startJob(context)
    const serialOf = async (paymentId: PaymentId) => {
      await expect.poll(() => documentsOf(context, paymentId)).toHaveLength(1)
      const [document] = await documentsOf(context, paymentId)
      return { year: document?.year, serial: document?.serial }
    }

    const first = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, first)
    expect(await serialOf(first)).toEqual({ year: 2026, serial: 1 })
    const second = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, second)
    expect(await serialOf(second)).toEqual({ year: 2026, serial: 2 })

    context.clock.advance(2 * 60 * 60 * 1000)
    const nextYear = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, nextYear)

    expect(await serialOf(nextYear)).toEqual({ year: 2027, serial: 1 })
  }, 20_000)

  test("a device whose app database was emptied never reuses a serial", async () => {
    // The till numbers as A, the tablet as B, with a device database of its
    // own that outlives its app database.
    await using tabletDevice = await createTestDeviceAccountDep()
    const onTablet = (context: EetTestContext): EetTestContext => ({
      ...context,
      deviceId: tablet,
      deps: { ...context.deps, ...tabletDevice.deviceAccount },
    })
    const issueOneIn = async (context: EetTestContext) => {
      await switchDocumentsOn(context)
      await using _tablet = await startJob(context, {
        sharedDevice: tabletDevice,
      })
      const paymentId = await createTestPayment(context, { amount: 6_500 })
      await settleInCash(context, paymentId)
      await expect.poll(() => documentsOf(context, paymentId)).toHaveLength(1)
      const [document] = await documentsOf(context, paymentId)
      return document?.content?.number
    }
    await using before = await createEetTestContext()
    await createTestPayment(before)

    expect(await issueOneIn(onTablet(before))).toBe("2026-B-000001")

    // The tablet's account is removed and added again: its app database
    // starts empty, its device database stays.
    await using emptied = await createEetTestContext()
    expect(await issueOneIn(onTablet(emptied))).toBe("2026-B-000002")
  }, 20_000)

  test("two accounts on one device number apart", async () => {
    await using sharedDevice = await createTestDeviceAccountDep()
    const otherAccount = {
      ...sharedDevice,
      deviceAccount: {
        ...sharedDevice.deviceAccount,
        deviceAccountId: deriveDeviceAccountId(
          MasterKey("0f0e0d0c0b0a09080706050403020100")
        ),
      },
    }
    const issueOneIn = async (context: EetTestContext, device: TestDevice) => {
      await switchDocumentsOn(context)
      await using _till = await startJob(context, { sharedDevice: device })
      const paymentId = await createTestPayment(context, { amount: 6_500 })
      await settleInCash(context, paymentId)
      await expect.poll(() => documentsOf(context, paymentId)).toHaveLength(1)
      const [document] = await documentsOf(context, paymentId)
      return document?.serial
    }
    await using first = await createEetTestContext()
    await using second = await createEetTestContext()

    expect(await issueOneIn(first, sharedDevice)).toBe(1)
    expect(await issueOneIn(second, otherAccount)).toBe(1)
  }, 20_000)

  test("two issuers running at once on one device take two serials", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    await using sharedDevice = await createTestDeviceAccountDep()
    await using _firstTab = await startJob(context, { sharedDevice })
    await using _secondTab = await startJob(context, { sharedDevice })

    const payments = await Promise.all([
      createTestPayment(context, { amount: 6_500 }),
      createTestPayment(context, { amount: 7_500 }),
    ])
    await Promise.all(
      payments.map((paymentId) => settleInCash(context, paymentId))
    )

    await expect
      .poll(async () =>
        (
          await Promise.all(
            payments.map((paymentId) => documentsOf(context, paymentId))
          )
        )
          .flat()
          .map((document) => document.serial)
          .sort()
      )
      .toEqual([1, 2])
  }, 15_000)
})

describe("tax document issuing job: an issued document never changes", () => {
  test("two documents two devices issued for one payment are two rows", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    await using _till = await startJob(context)
    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)
    await expect.poll(() => documentsOf(context, paymentId)).toHaveLength(1)
    const { evolu, evoluOwner } = context.deps
    const [issued] = await evolu.loadQuery(
      taxDocumentsByPaymentIdQuery(paymentId)
    )
    if (issued === undefined) throw new Error("No document was issued.")

    evolu.upsert(
      "taxDocument",
      {
        id: createTaxDocumentId({
          deviceId: tablet,
          codeIndex: NumberingCodeIndex(2),
          period: NumberingPeriod(String(issued.year)),
          serial: issued.serial,
        }),
        paymentId,
        deviceId: tablet,
        year: issued.year,
        serial: issued.serial,
        codeIndex: NumberingCodeIndex(2),
        period: NumberingPeriod(String(issued.year)),
        contentJson: issued.contentJson,
      },
      { owner: evoluOwner }
    )

    await expect.poll(() => documentsOf(context, paymentId)).toHaveLength(2)
    expect(
      (await documentsOf(context, paymentId)).map((row) => row.deviceId).sort()
    ).toEqual([context.deviceId, tablet].sort())
  }, 15_000)

  test("a rate rename, an identity edit and a VAT-payer change after issue leave the document as it was", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context, { vatPayer: true })
    await using _till = await startJob(context)
    await using run = testCreateRun(context.deps)
    const standard = await run.ok(
      createTaxRate({
        name: NonEmptyString255("Základní"),
        rate: TaxRatePercentage(2100),
        isDefault: true,
      })
    )
    const paymentId = await createTestPayment(context, {
      amount: 12_000,
      generalItem: { name: "Alkoholické nápoje", taxRateId: standard },
    })
    await settleInCash(context, paymentId)
    await expect.poll(() => documentsOf(context, paymentId)).toHaveLength(1)
    const [issued] = await documentsOf(context, paymentId)

    await run.ok(
      renameTaxRate({ id: standard, name: NonEmptyString255("Standard") })
    )
    await run.ok(switchDocumentsOff())
    await run.orThrow(
      saveBusinessIdentity({ addressLine: NonEmptyString255("Nová 1") })
    )
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: false }))

    expect(await documentsOf(context, paymentId)).toEqual([issued])
    expect(issued?.content).toMatchObject({
      kind: "simplifiedTaxDocument",
      seller: {
        address: { addressLine: "Lipová 12" },
        vatNumber: "CZ25596641",
      },
      lines: [{ rateName: "Základní" }],
    })
  }, 15_000)
})

describe("tax document issuing job: what the document lists", () => {
  test("a catalog rename and a line taken off the bill after issue leave the document as it was", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    await using _till = await startJob(context)
    await using run = testCreateRun(context.deps)
    const croissant = await run.orThrow(
      createCatalogItem({
        deviceId: null,
        categoryId: null,
        name: NonEmptyString255("Croissant"),
        description: null,
        currency: "CZK",
        unitAmount: NonNegativeInteger(4_500),
        sortOrder: NonNegativeInteger(10),
        scanCode: null,
      })
    )
    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    const { summary } = await run.orThrow(
      addCatalogItemToBill({
        billId,
        deviceId: null,
        catalogItemId: croissant,
        quantity: PositiveNumber(2),
        expectedDiscount: null,
      })
    )
    const paymentId = await createTestPayment(context, {
      billId,
      amount: 9_000,
    })
    await settleInCash(context, paymentId)
    await expect.poll(() => documentsOf(context, paymentId)).toHaveLength(1)
    const [issued] = await documentsOf(context, paymentId)

    await run.orThrow(
      updateCatalogItem({ id: croissant, name: NonEmptyString255("Rohlík") })
    )
    await run.ok(
      appendBillLines([
        {
          billId,
          deviceId: null,
          catalogItemId: croissant,
          itemId: summary.itemId,
          type: "catalogItem",
          kind: "remove",
          quantity: PositiveNumber(1),
          totalAmount: NonNegativeInteger(4_500),
        },
      ])
    )

    expect(await documentsOf(context, paymentId)).toEqual([issued])
    expect(issued?.content?.lines).toMatchObject([
      {
        name: "Croissant",
        quantity: 2,
        amount: 9_000,
        itemId: summary.itemId,
        catalogItemId: croissant,
      },
    ])
  }, 15_000)

  test("a keypad sale of three lines gets a document line each and a recap per rate", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context, { vatPayer: true })
    const paymentId = await threeLineKeypadSale(context)

    const [issued] = await documentsOf(context, paymentId)
    expect(issued?.content).toMatchObject({
      kind: "simplifiedTaxDocument",
      recap: [
        { ratePercentage: 2100, base: 9_917, tax: 2_083, total: 12_000 },
        { ratePercentage: 1200, base: 47_768, tax: 5_732, total: 53_500 },
      ],
    })
    // Lines written in one batch come in the order of their ids.
    expect(
      issued?.content?.lines.toSorted((one, other) => other.amount - one.amount)
    ).toMatchObject([
      { name: "Jídlo", ratePercentage: 1200, amount: 45_000 },
      { name: "Alkoholické nápoje", ratePercentage: 2100, amount: 12_000 },
      { name: "Nealkoholické nápoje", ratePercentage: 1200, amount: 8_500 },
    ])
  }, 15_000)

  test("a document keeps the unit its goods were sold in when the merchant changes the item's", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    const billId = await billOf(context, [
      {
        name: "Písek 0-4",
        unitAmount: 78_000,
        quantity: 1.5,
        unit: "MTQ",
        taxRateId: null,
      },
    ])
    const paymentId = await createTestPayment(context, {
      billId,
      amount: 117_000,
    })
    const [payment] = await context.deps.evolu.loadQuery(
      paymentDocumentFactsQuery(paymentId)
    )
    const sand = payment?.frozenLines[0]?.catalogItemId
    if (sand === undefined || sand === null) throw new Error("No line.")
    await using run = testCreateRun(context.deps)
    await run.orThrow(
      updateCatalogItem({ id: sand, unit: NonEmptyString255("TNE") })
    )
    await settleInCash(context, paymentId)
    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(await documentsOf(context, paymentId)).toMatchObject([
      { content: { lines: [{ quantity: 1.5, unit: "MTQ" }] } },
    ])
  }, 15_000)
})

const billWithLinesWithoutRate = async (
  context: EetTestContext,
  lines: ReadonlyArray<{ readonly name: string; readonly amount: number }>
) => {
  await using run = testCreateRun(context.deps)
  const billId = await run.ok(
    createBill({
      deviceId: null,
      displayNumber: PositiveInteger(1),
      label: null,
      tableId: null,
      currency: "CZK",
    })
  )
  for (const line of lines) {
    await run.orThrow(
      addManualAmountToBill({
        billId,
        deviceId: null,
        name: NonEmptyString255(line.name),
        currency: "CZK",
        totalAmount: NonNegativeInteger(line.amount),
      })
    )
  }
  return billId
}

const createRates = async (context: EetTestContext) => {
  await using run = testCreateRun(context.deps)
  const standard = await run.ok(
    createTaxRate({
      name: NonEmptyString255("Základní"),
      rate: TaxRatePercentage(2100),
      isDefault: true,
    })
  )
  const reduced = await run.ok(
    createTaxRate({
      name: NonEmptyString255("Snížená"),
      rate: TaxRatePercentage(1200),
      isDefault: false,
    })
  )
  return { standard, reduced }
}

/** Jídlo 450 and Nealkoholické nápoje 85 at 12 %, Alkoholické nápoje 120 at 21 %, settled and issued. */
const threeLineKeypadSale = async (context: EetTestContext) => {
  const { standard, reduced } = await createRates(context)
  const paymentId = await createTestPayment(context, {
    amount: 65_500,
    keypadLines: [
      {
        kind: "builtIn",
        name: "Jídlo",
        taxRateId: reduced,
        amount: PositiveInteger(45_000),
      },
      {
        kind: "builtIn",
        name: "Nealkoholické nápoje",
        taxRateId: reduced,
        amount: PositiveInteger(8_500),
      },
      {
        kind: "builtIn",
        name: "Alkoholické nápoje",
        taxRateId: standard,
        amount: PositiveInteger(12_000),
      },
    ],
  })
  await settleInCash(context, paymentId)
  await runOn(context, context.deviceId, issueTaxDocument(paymentId))
  return paymentId
}

const settledOnTheTill = async (
  context: EetTestContext,
  billId: BillId,
  amount: number
) => {
  const paymentId = await createTestPayment(context, { billId, amount })
  await settleInCash(context, paymentId)
  return paymentId
}

const ratesFor = async (
  context: EetTestContext,
  paymentId: PaymentId,
  rateOf: (lineName: string) => TaxRateId
): Promise<GivenLineRate[]> => {
  await using run = testCreateRun(context.deps)
  const [payment] = await context.deps.evolu.loadQuery(
    paymentDocumentFactsQuery(paymentId)
  )
  if (payment === undefined) throw new Error("No payment.")
  const state = derivePaymentDocumentState(
    toPaymentDocumentFacts(payment, await run.ok(loadAccountDocumentFacts()))
  )
  if (state.type !== "waits" || state.wait.reason !== "lineWithoutRate") {
    throw new Error("The document does not wait for a rate.")
  }
  return state.wait.lines.map((line) => ({
    itemId: line.itemId,
    taxRateId: rateOf(line.name),
  }))
}

const resultOn = async <T, E>(
  context: EetTestContext,
  deviceId: DeviceId,
  task: Task<T, E, AppBackgroundJobContext>,
  seenDue?: SeenDueDocumentsStore
) => {
  await using device = await createTestDeviceAccountDep()
  await using run = testCreateRun(
    jobDepsOf(context, {
      deviceId,
      deviceAccount: device.deviceAccount,
      seenDue,
    })
  )
  return await run(task)
}

const runOn = async <T, E>(
  context: EetTestContext,
  deviceId: DeviceId,
  task: Task<T, E, AppBackgroundJobContext>,
  seenDue?: SeenDueDocumentsStore
): Promise<T> => {
  const result = await resultOn(context, deviceId, task, seenDue)
  if (!result.ok)
    throw new Error(`The task failed: ${JSON.stringify(result.error)}`)
  return result.value
}

const inputArrivesBySync = async (
  context: EetTestContext,
  paymentId: PaymentId,
  contentJson: string
) => {
  const { evolu, evoluOwner } = context.deps
  await runMutationWithCompletion((options) => {
    evolu.upsert(
      "taxDocumentInput",
      { id: createTaxDocumentInputId(paymentId), paymentId, contentJson },
      { ...options, owner: evoluOwner }
    )
  })
}

const anotherDeviceEmptiesTheIco = async (context: EetTestContext) => {
  const { evolu, evoluOwner } = context.deps
  await runMutationWithCompletion((options) => {
    evolu.upsert(
      "legalEntityCz",
      { id: legalEntityId, registrationNumber: null },
      { ...options, owner: evoluOwner }
    )
  })
}

describe("tax document issuing job: staff gives the rate a line lacks", () => {
  test("the device where staff gives the rate issues the document at once with it, and the bill and the catalog stay as they are", async () => {
    await using context = await createEetTestContext()
    await using run = testCreateRun(context.deps)
    const cake = await run.orThrow(
      createCatalogItem({
        deviceId: null,
        categoryId: null,
        name: NonEmptyString255("Dort"),
        description: null,
        currency: "CZK",
        unitAmount: NonNegativeInteger(8_000),
        sortOrder: NonNegativeInteger(10),
        scanCode: null,
      })
    )
    const billId = await billWithLinesWithoutRate(context, [
      { name: "Dovoz", amount: 5_000 },
    ])
    await run.orThrow(
      addCatalogItemToBill({
        billId,
        deviceId: null,
        catalogItemId: cake,
        quantity: PositiveNumber(1),
        expectedDiscount: null,
      })
    )
    await switchDocumentsOn(context, { vatPayer: true })
    const { standard, reduced } = await createRates(context)
    const paymentId = await settledOnTheTill(context, billId, 13_000)
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    expect(await documentsOf(context, paymentId)).toEqual([])

    const issued = await runOn(
      context,
      phone,
      giveLineRates({
        paymentId,
        lineRates: await ratesFor(context, paymentId, (name) =>
          name === "Dort" ? reduced : standard
        ),
      })
    )

    expect(issued).not.toBeNull()
    expect(await documentsOf(context, paymentId)).toMatchObject([
      {
        deviceId: phone,
        content: {
          kind: "simplifiedTaxDocument",
          lines: expect.arrayContaining([
            expect.objectContaining({ name: "Dovoz", ratePercentage: 2100 }),
            expect.objectContaining({ name: "Dort", ratePercentage: 1200 }),
          ]),
        },
      },
    ])
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    expect(await documentsOf(context, paymentId)).toHaveLength(1)
    const { evolu } = context.deps
    expect(
      (await evolu.loadQuery(itemsByBillIdQuery(billId))).map(
        (item) => item.taxRateId
      )
    ).toEqual([null, null])
    const [catalogItem] = await evolu.loadQuery(catalogItemByIdQuery(cake))
    expect(catalogItem?.taxRateId).toBeNull()
  }, 20_000)

  test("a device that holds another device's rates without its document issues nothing", async () => {
    await using context = await createEetTestContext()
    const billId = await billWithLinesWithoutRate(context, [
      { name: "Dovoz", amount: 5_000 },
    ])
    await switchDocumentsOn(context, { vatPayer: true })
    const { standard } = await createRates(context)
    const paymentId = await settledOnTheTill(context, billId, 5_000)

    await inputArrivesBySync(
      context,
      paymentId,
      z.encode(TaxDocumentInputJson, {
        deviceId: phone,
        givenAt: context.clock.date.now().getTime(),
        lineRates: await ratesFor(context, paymentId, () => standard),
      })
    )
    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(await documentsOf(context, paymentId)).toEqual([])
  }, 15_000)

  test("rates given while the identity lacks its IČO are issued by the giving device once it is back, and the settling device issues none", async () => {
    await using context = await createEetTestContext()
    const billId = await billWithLinesWithoutRate(context, [
      { name: "Dovoz", amount: 5_000 },
    ])
    await switchDocumentsOn(context, { vatPayer: true })
    const { standard } = await createRates(context)
    const paymentId = await settledOnTheTill(context, billId, 5_000)
    const lineRates = await ratesFor(context, paymentId, () => standard)
    await anotherDeviceEmptiesTheIco(context)

    expect(
      await runOn(context, phone, giveLineRates({ paymentId, lineRates }))
    ).toBeNull()
    await runOn(context, phone, issueDueTaxDocuments())
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    expect(await documentsOf(context, paymentId)).toEqual([])

    await using run = testCreateRun(context.deps)
    await run.orThrow(
      saveBusinessIdentity({
        registrationNumber: testBusinessIdentity.registrationNumber,
      })
    )
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    expect(await documentsOf(context, paymentId)).toEqual([])
    await runOn(context, phone, issueDueTaxDocuments())

    expect(await documentsOf(context, paymentId)).toMatchObject([
      { deviceId: phone },
    ])
  }, 20_000)

  test("of two devices that give rates at once, one device's whole input stands and that device issues", async () => {
    await using context = await createEetTestContext()
    const billId = await billWithLinesWithoutRate(context, [
      { name: "Dovoz", amount: 5_000 },
      { name: "Balné", amount: 1_000 },
    ])
    await switchDocumentsOn(context, { vatPayer: true })
    const { standard, reduced } = await createRates(context)
    const paymentId = await settledOnTheTill(context, billId, 6_000)
    const phoneRates = await ratesFor(context, paymentId, () => standard)
    const tabletRates = await ratesFor(context, paymentId, () => reduced)
    await anotherDeviceEmptiesTheIco(context)
    const { evolu } = context.deps

    await runOn(
      context,
      phone,
      giveLineRates({ paymentId, lineRates: phoneRates })
    )
    evolu.setMutationBackdate(Date.now() - 60_000)
    await runOn(
      context,
      tablet,
      giveLineRates({ paymentId, lineRates: tabletRates })
    )
    evolu.setMutationBackdate(null)
    await using run = testCreateRun(context.deps)
    await run.orThrow(
      saveBusinessIdentity({
        registrationNumber: testBusinessIdentity.registrationNumber,
      })
    )
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    await runOn(context, tablet, issueDueTaxDocuments())
    expect(await documentsOf(context, paymentId)).toEqual([])
    await runOn(context, phone, issueDueTaxDocuments())

    expect(await documentsOf(context, paymentId)).toMatchObject([
      {
        deviceId: phone,
        content: {
          lines: [{ ratePercentage: 2100 }, { ratePercentage: 2100 }],
        },
      },
    ])
  }, 20_000)

  test("rates given over an input a newer app wrote keep what this app does not know", async () => {
    await using context = await createEetTestContext()
    const billId = await billWithLinesWithoutRate(context, [
      { name: "Dovoz", amount: 5_000 },
    ])
    await switchDocumentsOn(context, { vatPayer: true })
    const { standard } = await createRates(context)
    const paymentId = await settledOnTheTill(context, billId, 5_000)
    const lineRates = await ratesFor(context, paymentId, () => standard)
    await anotherDeviceEmptiesTheIco(context)
    await inputArrivesBySync(
      context,
      paymentId,
      JSON.stringify({
        deviceId: tablet,
        givenAt: context.clock.date.now().getTime(),
        lineRates: [],
        buyerReference: "PO-2027-118",
      })
    )

    await runOn(context, phone, giveLineRates({ paymentId, lineRates }))

    const [payment] = await context.deps.evolu.loadQuery(
      paymentDocumentFactsQuery(paymentId)
    )
    await using run = testCreateRun(context.deps)
    expect(
      payment === undefined
        ? null
        : toPaymentDocumentFacts(
            payment,
            await run.ok(loadAccountDocumentFacts())
          ).input
    ).toEqual({
      deviceId: phone,
      givenAt: context.clock.date.now().getTime(),
      lineRates,
      buyerReference: "PO-2027-118",
    })
  }, 15_000)

  test("rates given over an input this app cannot read leave it as it was and issue nothing", async () => {
    await using context = await createEetTestContext()
    const billId = await billWithLinesWithoutRate(context, [
      { name: "Dovoz", amount: 5_000 },
    ])
    await switchDocumentsOn(context, { vatPayer: true })
    const { standard } = await createRates(context)
    const paymentId = await settledOnTheTill(context, billId, 5_000)
    const lineRates = await ratesFor(context, paymentId, () => standard)
    const unreadable = JSON.stringify({
      deviceId: tablet,
      lineRates: { byItem: "a shape this app does not know" },
    })
    await inputArrivesBySync(context, paymentId, unreadable)

    for (const give of [
      giveLineRates({ paymentId, lineRates }),
      giveBuyer({
        paymentId,
        buyer: {
          name: "Firma a.s.",
          address: "Dlouhá 1, Praha",
          vatNumber: null,
        },
      }),
      issueWithoutBuyer(paymentId),
    ]) {
      expect(await resultOn(context, phone, give)).toEqual(
        err({ type: "UnreadableDocumentInput", paymentId })
      )
    }

    const [payment] = await context.deps.evolu.loadQuery(
      paymentDocumentFactsQuery(paymentId)
    )
    expect(payment?.inputJson).toBe(unreadable)
    expect(await documentsOf(context, paymentId)).toEqual([])
  }, 15_000)

  test("the device named in rates that arrive by sync issues the document as they arrive", async () => {
    await using context = await createEetTestContext()
    const billId = await billWithLinesWithoutRate(context, [
      { name: "Dovoz", amount: 5_000 },
    ])
    await switchDocumentsOn(context, { vatPayer: true })
    const { standard } = await createRates(context)
    await using _phone = await startJob(context, { deviceId: phone })
    const paymentId = await settledOnTheTill(context, billId, 5_000)

    await inputArrivesBySync(
      context,
      paymentId,
      z.encode(TaxDocumentInputJson, {
        deviceId: phone,
        givenAt: context.clock.date.now().getTime(),
        lineRates: await ratesFor(context, paymentId, () => standard),
      })
    )

    await expect
      .poll(() => documentsOf(context, paymentId))
      .toMatchObject([
        { deviceId: phone, content: { lines: [{ ratePercentage: 2100 }] } },
      ])
  }, 15_000)
})

describe("tax document issuing job: the buyer above 10 000 Kč", () => {
  const firma = {
    name: "Firma a.s.",
    address: "Dlouhá 1, 110 00 Praha 1",
    vatNumber: "CZ12345678",
  }

  const settledAboveTheLimit = async (
    context: EetTestContext,
    { amount = 1_240_000, soldAsGeneralItem = true } = {}
  ) => {
    await switchDocumentsOn(context, { vatPayer: true })
    const { standard } = await createRates(context)
    const paymentId = await createTestPayment(context, {
      amount,
      generalItem: soldAsGeneralItem
        ? { name: "Alkoholické nápoje", taxRateId: standard }
        : null,
    })
    await settleInCash(context, paymentId)
    return { paymentId, standard }
  }

  const inputOf = async (context: EetTestContext, paymentId: PaymentId) => {
    const [payment] = await context.deps.evolu.loadQuery(
      paymentDocumentFactsQuery(paymentId)
    )
    if (payment === undefined) throw new Error("No payment.")
    await using run = testCreateRun(context.deps)
    return toPaymentDocumentFacts(
      payment,
      await run.ok(loadAccountDocumentFacts())
    ).input
  }

  test("the device where staff saves the buyer issues the document at once, under the number the till reserved, and the till issues none", async () => {
    await using context = await createEetTestContext()
    const { paymentId } = await settledAboveTheLimit(context)
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    expect(await documentsOf(context, paymentId)).toEqual([])

    const issued = await runOn(
      context,
      phone,
      giveBuyer({ paymentId, buyer: firma })
    )

    expect(issued).not.toBeNull()
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    expect(await documentsOf(context, paymentId)).toMatchObject([
      {
        deviceId: phone,
        content: {
          kind: "fullTaxDocument",
          number: "2026-A-000001",
          buyer: firma,
          lines: [{ unitAmountWithoutVat: 1_024_793, ratePercentage: 2100 }],
        },
      },
    ])
  }, 15_000)

  test("the device where staff chooses no buyer issues at once a receipt that keeps each line's rate for the records", async () => {
    await using context = await createEetTestContext()
    const { paymentId } = await settledAboveTheLimit(context, {
      amount: 2_500_000,
    })

    await runOn(context, phone, issueWithoutBuyer(paymentId))

    expect(await documentsOf(context, paymentId)).toMatchObject([
      {
        deviceId: phone,
        content: {
          kind: "receiptWithoutBuyer",
          lines: [{ ratePercentage: 2100 }],
          recap: [{ ratePercentage: 2100, total: 2_500_000 }],
        },
      },
    ])
  }, 15_000)

  test("a buyer saved after a lookup by its IČO holds the IČO, in its input and on its document", async () => {
    await using context = await createEetTestContext()
    const { paymentId } = await settledAboveTheLimit(context)
    const ares = createFakeAres()
    await using lookup = testCreateRun({
      ...createAresApiDep(),
      fetch: async (input: RequestInfo | URL) =>
        (await ares.fetch(input)) ?? new Response("offline", { status: 503 }),
    })
    const registrationNumber = Ico("88403173")
    const registered = registeredBuyer(
      await lookup.orThrow(lookUpAresIdentity(registrationNumber))
    )
    const filledForm = {
      registrationNumber,
      name: registered.name ?? "",
      address: registered.address ?? "",
      vatNumber: registered.vatNumber,
    }

    await runOn(context, phone, giveBuyer({ paymentId, buyer: filledForm }))

    const saved = {
      name: "Firma a.s.",
      address: "Dlouhá 1, 110 00 Praha 1",
      vatNumber: "CZ88403173",
      registrationNumber: "88403173",
    }
    expect((await inputOf(context, paymentId))?.buyer).toEqual(saved)
    expect((await documentsOf(context, paymentId))[0]?.content?.buyer).toEqual(
      saved
    )
  }, 15_000)

  test("of two devices that save a buyer at once, one device's whole input stands and that device issues", async () => {
    await using context = await createEetTestContext()
    const { paymentId } = await settledAboveTheLimit(context)
    await anotherDeviceEmptiesTheIco(context)
    const { evolu } = context.deps

    await runOn(context, phone, giveBuyer({ paymentId, buyer: firma }))
    evolu.setMutationBackdate(Date.now() - 60_000)
    await runOn(context, tablet, issueWithoutBuyer(paymentId))
    evolu.setMutationBackdate(null)
    await using run = testCreateRun(context.deps)
    await run.orThrow(
      saveBusinessIdentity({
        registrationNumber: testBusinessIdentity.registrationNumber,
      })
    )
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    await runOn(context, tablet, issueDueTaxDocuments())
    expect(await documentsOf(context, paymentId)).toEqual([])
    await runOn(context, phone, issueDueTaxDocuments())

    expect(await documentsOf(context, paymentId)).toMatchObject([
      { deviceId: phone, content: { kind: "fullTaxDocument", buyer: firma } },
    ])
  }, 20_000)

  test("rates given over a buyer a newer app wrote keep what this app does not know of the buyer, and the document holds what it knows", async () => {
    await using context = await createEetTestContext()
    const { paymentId, standard } = await settledAboveTheLimit(context, {
      soldAsGeneralItem: false,
    })
    const lineRates = await ratesFor(context, paymentId, () => standard)
    const buyerOfANewerApp = { ...firma, branch: "Brno" }
    await inputArrivesBySync(
      context,
      paymentId,
      JSON.stringify({
        deviceId: tablet,
        givenAt: context.clock.date.now().getTime(),
        lineRates: [],
        buyer: buyerOfANewerApp,
      })
    )

    await runOn(context, phone, giveLineRates({ paymentId, lineRates }))

    expect((await inputOf(context, paymentId))?.buyer).toEqual(buyerOfANewerApp)
    expect((await documentsOf(context, paymentId))[0]?.content?.buyer).toEqual(
      firma
    )
  }, 15_000)

  test("a saved buyer cannot be changed once a document was issued from it", async () => {
    await using context = await createEetTestContext()
    const { paymentId } = await settledAboveTheLimit(context)
    await runOn(context, phone, giveBuyer({ paymentId, buyer: firma }))

    expect(
      await runOn(
        context,
        tablet,
        giveBuyer({
          paymentId,
          buyer: {
            name: "Jiná firma s.r.o.",
            address: "Krátká 2, Brno",
            vatNumber: null,
          },
        })
      )
    ).toBeNull()
    expect(
      await runOn(context, tablet, issueWithoutBuyer(paymentId))
    ).toBeNull()

    expect(await inputOf(context, paymentId)).toMatchObject({
      deviceId: phone,
      buyer: firma,
    })
    expect(await documentsOf(context, paymentId)).toMatchObject([
      { deviceId: phone, content: { buyer: firma } },
    ])
  }, 15_000)

  test("a payment that also lacks a rate is issued by the device of the last input once both are given, with what each gave", async () => {
    await using context = await createEetTestContext()
    const { paymentId, standard } = await settledAboveTheLimit(context, {
      soldAsGeneralItem: false,
    })
    const lineRates = await ratesFor(context, paymentId, () => standard)

    expect(
      await runOn(
        context,
        context.deviceId,
        giveLineRates({ paymentId, lineRates })
      )
    ).toBeNull()
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    expect(await documentsOf(context, paymentId)).toEqual([])

    await runOn(context, phone, giveBuyer({ paymentId, buyer: firma }))
    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(await documentsOf(context, paymentId)).toMatchObject([
      {
        deviceId: phone,
        content: {
          kind: "fullTaxDocument",
          buyer: firma,
          lines: [{ name: "Zboží a služby", ratePercentage: 2100 }],
        },
      },
    ])
  }, 20_000)

  test("the till that settled the payment issues nothing when the buyer reaches it before the document", async () => {
    await using context = await createEetTestContext()
    const { paymentId } = await settledAboveTheLimit(context)

    await inputArrivesBySync(
      context,
      paymentId,
      z.encode(TaxDocumentInputJson, {
        deviceId: phone,
        givenAt: context.clock.date.now().getTime(),
        lineRates: [],
        buyer: firma,
      })
    )
    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(await documentsOf(context, paymentId)).toEqual([])
  }, 15_000)

  test("goods of 9 800 Kč with a 500 Kč tip get a simplified document without waiting for a buyer", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context, { vatPayer: true })
    const { standard } = await createRates(context)
    const paymentId = await createTestPayment(context, {
      amount: 1_030_000,
      tipAmount: 50_000,
      generalItem: { name: "Alkoholické nápoje", taxRateId: standard },
    })
    await settleInCash(context, paymentId)

    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(await documentsOf(context, paymentId)).toMatchObject([
      {
        content: {
          kind: "simplifiedTaxDocument",
          goodsTotal: 980_000,
          tip: 50_000,
        },
      },
    ])
  }, 15_000)

  test("a non-payer's payment of 25 000 Kč gets a receipt without waiting for a buyer", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    const paymentId = await createTestPayment(context, { amount: 2_500_000 })
    await settleInCash(context, paymentId)

    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(await documentsOf(context, paymentId)).toMatchObject([
      { content: { kind: "receipt", goodsTotal: 2_500_000 } },
    ])
  }, 15_000)
})

const billOf = async (
  context: EetTestContext,
  lines: Parameters<typeof billOfCatalogItems>[1]
): Promise<BillId> => {
  await using run = testCreateRun(context.deps)
  return await billOfCatalogItems(run, lines)
}

const pizzasBeersAndTiramisus = async (context: EetTestContext) => {
  await switchDocumentsOn(context, { vatPayer: true })
  const { standard, reduced } = await createRates(context)
  return await billOf(context, [
    { name: "Pizza", unitAmount: 25_000, quantity: 2, taxRateId: standard },
    { name: "Pivo", unitAmount: 6_000, quantity: 5, taxRateId: standard },
    { name: "Tiramisu", unitAmount: 20_000, quantity: 2, taxRateId: reduced },
  ])
}

const transferClaimedOnTheTill = async (
  context: EetTestContext,
  billId: BillId,
  { asked, brought }: { readonly asked: number; readonly brought: number }
) => {
  const paymentId = await createTestPayment(context, { billId, amount: asked })
  await using run = testCreateRun(context.deps)
  await claimTransferByHand(run, {
    paymentId,
    amount: brought,
    deviceId: context.deviceId,
  })
  return paymentId
}

const lineOf = async (
  context: EetTestContext,
  paymentId: PaymentId,
  name: string
) => {
  const [payment] = await context.deps.evolu.loadQuery(
    paymentDocumentFactsQuery(paymentId)
  )
  const line = payment?.frozenLines.find((frozen) => frozen.name === name)
  if (line === undefined) throw new Error(`No line ${name}.`)
  return line.itemId
}

const piecesChoice = async (
  context: EetTestContext,
  paymentId: PaymentId,
  name: string,
  quantity: number
): Promise<ItemChoice> => ({
  by: "pieces",
  itemId: await lineOf(context, paymentId, name),
  quantity,
})

const amountChoice = async (
  context: EetTestContext,
  paymentId: PaymentId,
  name: string,
  amount: number
): Promise<ItemChoice> => ({
  by: "amount",
  itemId: await lineOf(context, paymentId, name),
  amount,
})

const documentsViewOf = async (
  context: EetTestContext,
  paymentId: PaymentId
) => {
  await using run = testCreateRun(context.deps)
  const [[payment], documents] = await Promise.all([
    context.deps.evolu.loadQuery(paymentDocumentFactsQuery(paymentId)),
    context.deps.evolu.loadQuery(taxDocumentsByPaymentIdQuery(paymentId)),
  ])
  if (payment === undefined) throw new Error("No payment.")
  return derivePaymentDocumentsView({
    documents,
    facts: toPaymentDocumentFacts(
      payment,
      await run.ok(loadAccountDocumentFacts())
    ),
    salesOfPayment: [],
    reversalsOfPayment: [],
    eetDue: false,
    showsEetCode: true,
    seenDueAt: undefined,
  })
}

const restOfTheBill = expect.arrayContaining([
  expect.objectContaining({ name: "Pizza", quantity: 1, amount: 25_000 }),
  expect.objectContaining({ name: "Pivo", quantity: 5, amount: 30_000 }),
  expect.objectContaining({
    name: "Tiramisu",
    amount: 35_000,
    partOf: 40_000,
  }),
])

describe("tax document issuing job: staff names the items of a part payment", () => {
  test("the device where staff names what a 300 Kč transfer of a 1 200 Kč payment paid issues its document at once, and the rest charged after it is issued by the till without staff action", async () => {
    await using context = await createEetTestContext()
    const billId = await pizzasBeersAndTiramisus(context)
    const transfer = await transferClaimedOnTheTill(context, billId, {
      asked: 120_000,
      brought: 30_000,
    })
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    expect(await documentsOf(context, transfer)).toEqual([])

    const issued = await runOn(
      context,
      phone,
      nameItems({
        paymentId: transfer,
        choices: [
          await piecesChoice(context, transfer, "Pizza", 1),
          await amountChoice(context, transfer, "Tiramisu", 5_000),
        ],
      })
    )

    expect(issued).not.toBeNull()
    expect(await documentsOf(context, transfer)).toMatchObject([
      {
        deviceId: phone,
        content: {
          kind: "simplifiedTaxDocument",
          lines: [
            {
              name: "Pizza",
              quantity: 1,
              amount: 25_000,
              ratePercentage: 2100,
            },
            {
              name: "Tiramisu",
              amount: 5_000,
              partOf: 40_000,
              ratePercentage: 1200,
            },
          ],
          recap: [
            { ratePercentage: 2100, base: 20_661, tax: 4_339, total: 25_000 },
            { ratePercentage: 1200, base: 4_464, tax: 536, total: 5_000 },
          ],
          goodsTotal: 30_000,
          paid: 30_000,
          paymentMethod: "transfer",
        },
      },
    ])

    const rest = await createTestPayment(context, { billId, amount: 90_000 })
    await settleInCash(context, rest)
    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(await documentsOf(context, rest)).toMatchObject([
      {
        deviceId: context.deviceId,
        content: { lines: restOfTheBill, goodsTotal: 90_000 },
      },
    ])
    expect(await documentsOf(context, transfer)).toHaveLength(1)
  }, 20_000)

  test("the rest of 800 Kč after a 400 Kč transfer taken before documents were on is issued at once with exactly the items staff names for it", async () => {
    await using context = await createEetTestContext()
    const { standard, reduced } = await createRates(context)
    const billId = await billOf(context, [
      { name: "Pizza", unitAmount: 25_000, quantity: 2, taxRateId: standard },
      { name: "Pivo", unitAmount: 6_000, quantity: 5, taxRateId: standard },
      { name: "Tiramisu", unitAmount: 20_000, quantity: 2, taxRateId: reduced },
    ])
    const beforeDocuments = await transferClaimedOnTheTill(context, billId, {
      asked: 40_000,
      brought: 40_000,
    })
    context.clock.advance(60 * 60 * 1000)
    await switchDocumentsOn(context, { vatPayer: true })
    const rest = await createTestPayment(context, { billId, amount: 80_000 })
    await settleInCash(context, rest)
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    expect(await documentsOf(context, rest)).toEqual([])

    const issued = await runOn(
      context,
      phone,
      nameItems({
        paymentId: rest,
        choices: [
          await piecesChoice(context, rest, "Pizza", 1),
          await piecesChoice(context, rest, "Pivo", 5),
          await amountChoice(context, rest, "Tiramisu", 25_000),
        ],
      })
    )

    expect(issued).not.toBeNull()
    expect(await documentsOf(context, rest)).toMatchObject([
      {
        deviceId: phone,
        content: {
          lines: [
            { name: "Pizza", quantity: 1, amount: 25_000 },
            { name: "Pivo", quantity: 5, amount: 30_000 },
            { name: "Tiramisu", amount: 25_000, partOf: 40_000 },
          ],
          goodsTotal: 80_000,
        },
      },
    ])
    expect(await documentsOf(context, beforeDocuments)).toEqual([])
  }, 20_000)

  test("refuses a choice that does not add up, an item another payment paid and a change after the document was issued: no document comes of them, and the one issued stays the only one", async () => {
    await using context = await createEetTestContext()
    const billId = await pizzasBeersAndTiramisus(context)
    const transfer = await transferClaimedOnTheTill(context, billId, {
      asked: 120_000,
      brought: 30_000,
    })
    const otherTransfer = await transferClaimedOnTheTill(context, billId, {
      asked: 120_000,
      brought: 50_000,
    })
    await runOn(
      context,
      tablet,
      nameItems({
        paymentId: otherTransfer,
        choices: [await piecesChoice(context, otherTransfer, "Pizza", 2)],
      })
    )

    expect(
      await resultOn(
        context,
        phone,
        nameItems({
          paymentId: transfer,
          choices: [
            await piecesChoice(context, transfer, "Pivo", 4),
            await amountChoice(context, transfer, "Tiramisu", 2_500),
          ],
        })
      )
    ).toEqual(
      err({
        type: "NamedItemsDoNotAddUp",
        paymentId: transfer,
        stillToName: 3_500,
      })
    )
    expect(
      await resultOn(
        context,
        phone,
        nameItems({
          paymentId: transfer,
          choices: [
            await piecesChoice(context, transfer, "Pizza", 1),
            await amountChoice(context, transfer, "Tiramisu", 5_000),
          ],
        })
      )
    ).toEqual(err({ type: "ItemPaidByAnotherPayment", paymentId: transfer }))
    await runOn(context, phone, issueDueTaxDocuments())
    expect(await documentsOf(context, transfer)).toEqual([])
    expect(await documentsViewOf(context, transfer)).toMatchObject({
      type: "broughtLess",
      naming: { goods: 30_000 },
    })

    await runOn(
      context,
      phone,
      nameItems({
        paymentId: transfer,
        choices: [await piecesChoice(context, transfer, "Pivo", 5)],
      })
    )
    expect(
      await resultOn(
        context,
        tablet,
        nameItems({
          paymentId: transfer,
          choices: [await amountChoice(context, transfer, "Tiramisu", 30_000)],
        })
      )
    ).toEqual(err({ type: "NoItemsToName", paymentId: transfer }))
    await runOn(context, tablet, issueDueTaxDocuments())
    expect(await documentsOf(context, transfer)).toMatchObject([
      { deviceId: phone, content: { lines: [{ name: "Pivo", quantity: 5 }] } },
    ])
    expect(await documentsViewOf(context, transfer)).toMatchObject({
      type: "issued",
      documents: [{ deviceId: phone }],
      owed: { type: "none" },
    })
  }, 20_000)

  test("refuses half a piece, no pieces, a negative amount and a line named twice before it values anything, and no document comes of them", async () => {
    await using context = await createEetTestContext()
    const billId = await pizzasBeersAndTiramisus(context)
    const transfer = await transferClaimedOnTheTill(context, billId, {
      asked: 120_000,
      brought: 30_000,
    })

    for (const choices of [
      [
        await piecesChoice(context, transfer, "Pizza", 0.5),
        await amountChoice(context, transfer, "Pivo", 17_500),
      ],
      [
        await piecesChoice(context, transfer, "Pizza", 1),
        await piecesChoice(context, transfer, "Pivo", 0),
        await amountChoice(context, transfer, "Tiramisu", 5_000),
      ],
      [
        await piecesChoice(context, transfer, "Pizza", 2),
        await amountChoice(context, transfer, "Tiramisu", -20_000),
      ],
      [
        await piecesChoice(context, transfer, "Pizza", 1),
        await amountChoice(context, transfer, "Pizza", 5_000),
      ],
    ]) {
      expect(
        await resultOn(
          context,
          phone,
          nameItems({ paymentId: transfer, choices })
        )
      ).toEqual(err({ type: "MalformedItemChoice", paymentId: transfer }))
    }
    await runOn(context, phone, issueDueTaxDocuments())
    expect(await documentsOf(context, transfer)).toEqual([])
    expect(await documentsViewOf(context, transfer)).toMatchObject({
      type: "broughtLess",
      naming: { goods: 30_000 },
    })
  }, 20_000)

  test("a keypad sale settled on the till is not its items' to name: the phone is refused, writes nothing, and the till issues its document", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context, { vatPayer: true })
    const { standard } = await createRates(context)
    const paymentId = await createTestPayment(context, {
      amount: 15_500,
      generalItem: { name: "Alkoholické nápoje", taxRateId: standard },
    })
    await settleInCash(context, paymentId)

    expect(
      await resultOn(
        context,
        phone,
        nameItems({
          paymentId,
          choices: [{ by: "amount", itemId: null, amount: 15_500 }],
        })
      )
    ).toEqual(err({ type: "NoItemsToName", paymentId }))
    expect(await documentsViewOf(context, paymentId)).toMatchObject({
      type: "notIssuedYet",
      owner: context.deviceId,
    })
    await runOn(context, phone, issueDueTaxDocuments())
    expect(await documentsOf(context, paymentId)).toEqual([])
    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(await documentsOf(context, paymentId)).toMatchObject([
      {
        deviceId: context.deviceId,
        content: { lines: [{ name: "Alkoholické nápoje", quantity: 1 }] },
      },
    ])
    const [line] =
      (await documentsOf(context, paymentId))[0]?.content?.lines ?? []
    expect(line?.partOf).toBeUndefined()
  }, 20_000)

  test("a chooser left open for the rest that naming the short money freed names nothing, and the till alone issues the rest", async () => {
    await using context = await createEetTestContext()
    const billId = await pizzasBeersAndTiramisus(context)
    const transfer = await transferClaimedOnTheTill(context, billId, {
      asked: 120_000,
      brought: 30_000,
    })
    const rest = await createTestPayment(context, { billId, amount: 90_000 })
    await settleInCash(context, rest)
    const leftOpenForTheRest = [
      await piecesChoice(context, rest, "Pizza", 1),
      await piecesChoice(context, rest, "Pivo", 5),
      await amountChoice(context, rest, "Tiramisu", 35_000),
    ]
    await runOn(
      context,
      phone,
      nameItems({
        paymentId: transfer,
        choices: [
          await piecesChoice(context, transfer, "Pizza", 1),
          await amountChoice(context, transfer, "Tiramisu", 5_000),
        ],
      })
    )

    expect(
      await resultOn(
        context,
        phone,
        nameItems({ paymentId: rest, choices: leftOpenForTheRest })
      )
    ).toEqual(err({ type: "NoItemsToName", paymentId: rest }))
    expect(await documentsViewOf(context, rest)).toMatchObject({
      type: "notIssuedYet",
      owner: context.deviceId,
    })
    await runOn(context, phone, issueDueTaxDocuments())
    expect(await documentsOf(context, rest)).toEqual([])
    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(await documentsOf(context, rest)).toMatchObject([
      {
        deviceId: context.deviceId,
        content: { lines: restOfTheBill, goodsTotal: 90_000 },
      },
    ])
  }, 20_000)

  test("the rest of a bill is issued by its own owner while the items named for the first payment wait with its document for a buyer", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context, { vatPayer: true })
    const { standard } = await createRates(context)
    const billId = await billOf(context, [
      {
        name: "Degustační menu",
        unitAmount: 155_000,
        quantity: 8,
        taxRateId: standard,
      },
      { name: "Pivo", unitAmount: 6_000, quantity: 5, taxRateId: standard },
    ])
    const dinner = await transferClaimedOnTheTill(context, billId, {
      asked: 1_270_000,
      brought: 1_240_000,
    })

    expect(
      await runOn(
        context,
        phone,
        nameItems({
          paymentId: dinner,
          choices: [await piecesChoice(context, dinner, "Degustační menu", 8)],
        })
      )
    ).toBeNull()
    expect(await documentsViewOf(context, dinner)).toMatchObject({
      type: "waits",
      wait: { reason: "buyer" },
    })
    const rest = await createTestPayment(context, { billId, amount: 30_000 })
    await settleInCash(context, rest)
    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(await documentsOf(context, rest)).toMatchObject([
      {
        deviceId: context.deviceId,
        content: {
          lines: [{ name: "Pivo", quantity: 5, amount: 30_000 }],
          goodsTotal: 30_000,
        },
      },
    ])
    expect(await documentsOf(context, dinner)).toEqual([])
  }, 20_000)

  test("of two devices that name the items at once, one device's whole choice stands and that device issues", async () => {
    await using context = await createEetTestContext()
    const billId = await pizzasBeersAndTiramisus(context)
    const transfer = await transferClaimedOnTheTill(context, billId, {
      asked: 120_000,
      brought: 30_000,
    })
    const phoneChoice = [
      await piecesChoice(context, transfer, "Pizza", 1),
      await amountChoice(context, transfer, "Tiramisu", 5_000),
    ]
    const tabletNamed = z.encode(TaxDocumentInputJson, {
      deviceId: tablet,
      givenAt: context.clock.date.now().getTime(),
      lineRates: [],
      namedItems: [
        {
          by: "pieces",
          itemId: await lineOf(context, transfer, "Pivo"),
          quantity: 5,
          amount: 30_000,
          discount: 0,
        },
      ],
    })
    await anotherDeviceEmptiesTheIco(context)
    const { evolu } = context.deps

    await runOn(
      context,
      phone,
      nameItems({ paymentId: transfer, choices: phoneChoice })
    )
    evolu.setMutationBackdate(Date.now() - 60_000)
    await inputArrivesBySync(context, transfer, tabletNamed)
    evolu.setMutationBackdate(null)
    await using run = testCreateRun(context.deps)
    await run.orThrow(
      saveBusinessIdentity({
        registrationNumber: testBusinessIdentity.registrationNumber,
      })
    )
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    await runOn(context, tablet, issueDueTaxDocuments())
    expect(await documentsOf(context, transfer)).toEqual([])
    await runOn(context, phone, issueDueTaxDocuments())

    expect(await documentsOf(context, transfer)).toMatchObject([
      {
        deviceId: phone,
        content: {
          lines: [
            { name: "Pizza", quantity: 1 },
            { name: "Tiramisu", amount: 5_000, partOf: 40_000 },
          ],
        },
      },
    ])
  }, 20_000)

  test("the three pieces of a 100,00 Kč line, named one by one for three payments, add up to 100,00", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    const billId = await billOf(context, [
      { name: "Káva", unitAmount: 4_000, quantity: 3, taxRateId: null },
      { name: "Sleva", unitAmount: -2_000, quantity: 1, taxRateId: null },
    ])
    const coffeesDocumented: DocumentLine[] = []
    for (const amount of [3_333, 3_333, 3_334]) {
      const paymentId = await transferClaimedOnTheTill(context, billId, {
        asked: 4_000,
        brought: amount,
      })
      await runOn(
        context,
        phone,
        nameItems({
          paymentId,
          choices: [await piecesChoice(context, paymentId, "Káva", 1)],
        })
      )
      for (const { content } of await documentsOf(context, paymentId)) {
        if (content !== null) coffeesDocumented.push(...content.lines)
      }
    }

    expect(coffeesDocumented).toMatchObject([
      { name: "Káva", quantity: 1 },
      { name: "Káva", quantity: 1 },
      { name: "Káva", quantity: 1 },
    ])
    expect(
      coffeesDocumented.map((line) => line.amount + line.discount)
    ).toEqual([3_333, 3_333, 3_334])
  }, 20_000)

  test("a device that holds another device's named items without the document issues nothing", async () => {
    await using context = await createEetTestContext()
    const billId = await pizzasBeersAndTiramisus(context)
    const transfer = await transferClaimedOnTheTill(context, billId, {
      asked: 120_000,
      brought: 30_000,
    })

    await inputArrivesBySync(
      context,
      transfer,
      z.encode(TaxDocumentInputJson, {
        deviceId: phone,
        givenAt: context.clock.date.now().getTime(),
        lineRates: [],
        namedItems: [
          {
            by: "pieces",
            itemId: await lineOf(context, transfer, "Pizza"),
            quantity: 1,
            amount: 25_000,
            discount: 0,
          },
          {
            by: "amount",
            itemId: await lineOf(context, transfer, "Tiramisu"),
            amount: 5_000,
          },
        ],
      })
    )
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    await runOn(context, tablet, issueDueTaxDocuments())

    expect(await documentsOf(context, transfer)).toEqual([])
  }, 15_000)

  test("a rest settled on the till before the short money was named is issued by the till alone, after the phone issued the short money's document", async () => {
    await using context = await createEetTestContext()
    const billId = await pizzasBeersAndTiramisus(context)
    const transfer = await transferClaimedOnTheTill(context, billId, {
      asked: 120_000,
      brought: 30_000,
    })
    const rest = await createTestPayment(context, { billId, amount: 90_000 })
    await settleInCash(context, rest)
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    expect(await documentsOf(context, rest)).toEqual([])

    context.clock.advance(60 * 60 * 1000)
    await runOn(
      context,
      phone,
      nameItems({
        paymentId: transfer,
        choices: [
          await piecesChoice(context, transfer, "Pizza", 1),
          await amountChoice(context, transfer, "Tiramisu", 5_000),
        ],
      })
    )
    await runOn(context, phone, issueDueTaxDocuments())

    expect(await documentsOf(context, transfer)).toMatchObject([
      { deviceId: phone },
    ])
    expect(await documentsOf(context, rest)).toEqual([])

    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(await documentsOf(context, rest)).toMatchObject([
      {
        deviceId: context.deviceId,
        content: { lines: restOfTheBill, goodsTotal: 90_000 },
      },
    ])
  }, 20_000)
})

const restAfterAnEarlierPayment = async (
  context: EetTestContext,
  earlierOwner: DeviceId
) => {
  await using run = testCreateRun(context.deps)
  const billId = await billWithLinesWithoutRate(context, [
    { name: "Espresso", amount: 6_500 },
  ])
  const earlier = await createTestPayment(context, {
    deviceId: earlierOwner,
    billId,
    amount: 6_500,
  })
  const cake = await run.ok(
    createOrReuseItemSnapshot(
      createStandaloneItemSnapshot({
        catalogItemId: null,
        name: NonEmptyString255("Dort"),
        description: null,
        currency: "CZK",
        unitAmount: NonNegativeInteger(8_000),
        taxRateId: null,
      })
    )
  )
  await run.ok(
    appendBillLines([
      {
        billId,
        deviceId: null,
        catalogItemId: null,
        itemId: cake.id,
        type: "manualAmount",
        kind: "add",
        quantity: PositiveNumber(1),
        totalAmount: NonNegativeInteger(8_000),
      },
    ])
  )
  await settleInCash(context, earlier, { deviceId: earlierOwner })
  const rest = await createTestPayment(context, { billId, amount: 8_000 })
  await settleInCash(context, rest)
  return { earlier, rest }
}

describe("tax document issuing job: another device issues at staff's press", () => {
  const minutes = (count: number) => count * 60 * 1000
  const seconds = (count: number) => count * 1000

  const overviewOn = async (
    context: EetTestContext,
    seenDue: SeenDueDocumentsStore
  ) => {
    await using run = testCreateRun(context.deps)
    return await run.ok(loadDocumentsOverview(seenDue.getSnapshot()))
  }

  const marksOn = async (
    context: EetTestContext,
    seenDue: SeenDueDocumentsStore
  ) =>
    documentMarksAt(
      await overviewOn(context, seenDue),
      context.clock.date.now()
    )

  const settledOnTheTillNow = async (context: EetTestContext) => {
    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)
    return paymentId
  }

  test("issue here is refused before the 10 minutes and issues with this device's series after them", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    const phoneSaw = createSeenDueDocumentsStore()
    const paymentId = await settledOnTheTillNow(context)
    await runOn(context, phone, issueDueTaxDocuments(), phoneSaw)

    context.clock.advance(minutes(9))
    expect(
      await runOn(context, phone, issueTaxDocumentHere(paymentId), phoneSaw)
    ).toBeNull()
    expect(await marksOn(context, phoneSaw)).toEqual(new Map())

    context.clock.advance(minutes(1))
    expect(await marksOn(context, phoneSaw)).toEqual(
      new Map([[paymentId, "notIssued"]])
    )
    expect(
      await runOn(context, phone, issueTaxDocumentHere(paymentId), phoneSaw)
    ).not.toBeNull()
    expect(await documentsOf(context, paymentId)).toMatchObject([
      {
        deviceId: phone,
        content: { number: "2026-B-000001" },
      },
    ])
  }, 15_000)

  test("the 10 minutes count from the last thing staff gave when that is later than the settlement", async () => {
    await using context = await createEetTestContext()
    const billId = await billWithLinesWithoutRate(context, [
      { name: "Dovoz", amount: 5_000 },
    ])
    await switchDocumentsOn(context, { vatPayer: true })
    const { standard } = await createRates(context)
    const paymentId = await settledOnTheTill(context, billId, 5_000)
    const lineRates = await ratesFor(context, paymentId, () => standard)
    const tabletSaw = createSeenDueDocumentsStore()

    context.clock.advance(minutes(5))
    await inputArrivesBySync(
      context,
      paymentId,
      z.encode(TaxDocumentInputJson, {
        deviceId: phone,
        givenAt: context.clock.date.now().getTime(),
        lineRates,
      })
    )
    await runOn(context, tablet, issueDueTaxDocuments(), tabletSaw)

    context.clock.advance(minutes(6))
    expect(
      await runOn(context, tablet, issueTaxDocumentHere(paymentId), tabletSaw)
    ).toBeNull()
    expect(await marksOn(context, tabletSaw)).toEqual(new Map())

    context.clock.advance(minutes(4))
    expect(await marksOn(context, tabletSaw)).toEqual(
      new Map([[paymentId, "notIssued"]])
    )
    expect(
      await runOn(context, tablet, issueTaxDocumentHere(paymentId), tabletSaw)
    ).not.toBeNull()
    expect(await documentsOf(context, paymentId)).toMatchObject([
      { deviceId: tablet, content: { lines: [{ ratePercentage: 2100 }] } },
    ])
  }, 15_000)

  test("an input written before its moment was kept keeps its rates and its device as owner, and its 10 minutes count from the settlement", async () => {
    await using context = await createEetTestContext()
    const billId = await billWithLinesWithoutRate(context, [
      { name: "Dovoz", amount: 5_000 },
    ])
    await switchDocumentsOn(context, { vatPayer: true })
    const { standard } = await createRates(context)
    const paymentId = await settledOnTheTill(context, billId, 5_000)
    const lineRates = await ratesFor(context, paymentId, () => standard)
    const tabletSaw = createSeenDueDocumentsStore()

    context.clock.advance(minutes(5))
    await inputArrivesBySync(
      context,
      paymentId,
      JSON.stringify({ deviceId: phone, lineRates })
    )
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    await runOn(context, tablet, issueDueTaxDocuments(), tabletSaw)
    expect(await documentsOf(context, paymentId)).toEqual([])

    context.clock.advance(minutes(5))
    expect(await marksOn(context, tabletSaw)).toEqual(
      new Map([[paymentId, "notIssued"]])
    )
    await runOn(context, phone, issueDueTaxDocuments())
    expect(await documentsOf(context, paymentId)).toMatchObject([
      { deviceId: phone, content: { lines: [{ ratePercentage: 2100 }] } },
    ])
  }, 15_000)

  test("two presses on one device for one payment leave one document", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    const phoneSaw = createSeenDueDocumentsStore()
    const paymentId = await settledOnTheTillNow(context)
    await runOn(context, phone, issueDueTaxDocuments(), phoneSaw)
    context.clock.advance(minutes(10))

    const presses = await Promise.all([
      runOn(context, phone, issueTaxDocumentHere(paymentId), phoneSaw),
      runOn(context, phone, issueTaxDocumentHere(paymentId), phoneSaw),
    ])

    expect(presses.filter((issued) => issued !== null)).toHaveLength(1)
    expect(await documentsOf(context, paymentId)).toMatchObject([
      { deviceId: phone },
    ])
  }, 15_000)

  test("offers nothing and marks nothing in the first minute after a device saw a rest payment become possible, and the rest's owner issues it", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    const { rest } = await restAfterAnEarlierPayment(context, tablet)
    const phoneSaw = createSeenDueDocumentsStore()
    await runOn(context, phone, issueDueTaxDocuments(), phoneSaw)

    context.clock.advance(minutes(60))
    await runOn(context, tablet, issueDueTaxDocuments())
    await runOn(context, phone, issueDueTaxDocuments(), phoneSaw)

    context.clock.advance(seconds(59))
    expect(await marksOn(context, phoneSaw)).toEqual(new Map())
    expect(
      await runOn(context, phone, issueTaxDocumentHere(rest), phoneSaw)
    ).toBeNull()
    context.clock.advance(seconds(1))
    expect(await marksOn(context, phoneSaw)).toEqual(
      new Map([[rest, "notIssued"]])
    )

    await runOn(context, context.deviceId, issueDueTaxDocuments())
    expect(await documentsOf(context, rest)).toMatchObject([
      { deviceId: context.deviceId, content: { lines: [{ name: "Dort" }] } },
    ])
    expect(await marksOn(context, phoneSaw)).toEqual(new Map())
  }, 20_000)

  test("offers nothing in the first minute after the earlier document syncs, though a device that was offline issued it two hours ago", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    const { evolu } = context.deps
    const { rest } = await restAfterAnEarlierPayment(context, phone)
    const tabletSaw = createSeenDueDocumentsStore()
    await runOn(context, tablet, issueDueTaxDocuments(), tabletSaw)

    context.clock.advance(minutes(60))
    evolu.setMutationBackdate(Date.now() - minutes(120))
    await runOn(context, phone, issueDueTaxDocuments())
    evolu.setMutationBackdate(null)
    context.clock.advance(minutes(120))
    await runOn(context, tablet, issueDueTaxDocuments(), tabletSaw)

    context.clock.advance(seconds(59))
    expect(await marksOn(context, tabletSaw)).toEqual(new Map())
    expect(
      await runOn(context, tablet, issueTaxDocumentHere(rest), tabletSaw)
    ).toBeNull()
    context.clock.advance(seconds(1))
    expect(await marksOn(context, tabletSaw)).toEqual(
      new Map([[rest, "notIssued"]])
    )
  }, 20_000)

  test("offers nothing in the first minute after the identity got its IČO back, though the device saw the document possible before", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    const phoneSaw = createSeenDueDocumentsStore()
    const paymentId = await settledOnTheTillNow(context)
    await runOn(context, phone, issueDueTaxDocuments(), phoneSaw)

    context.clock.advance(minutes(30))
    await anotherDeviceEmptiesTheIco(context)
    await runOn(context, phone, issueDueTaxDocuments(), phoneSaw)
    context.clock.advance(minutes(30))
    await using run = testCreateRun(context.deps)
    await run.orThrow(
      saveBusinessIdentity({
        registrationNumber: testBusinessIdentity.registrationNumber,
      })
    )
    await runOn(context, phone, issueDueTaxDocuments(), phoneSaw)

    context.clock.advance(seconds(59))
    expect(await marksOn(context, phoneSaw)).toEqual(new Map())
    expect(
      await runOn(context, phone, issueTaxDocumentHere(paymentId), phoneSaw)
    ).toBeNull()
    context.clock.advance(seconds(1))
    expect(await marksOn(context, phoneSaw)).toEqual(
      new Map([[paymentId, "notIssued"]])
    )
  }, 20_000)

  test("the owner offers issue here after the 10 minutes when its job did not issue, and its press beside its job leaves one document", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    const tillSaw = createSeenDueDocumentsStore()
    const paymentId = await settledOnTheTillNow(context)
    tillSaw.see([paymentId], context.clock.date.now().getTime())

    context.clock.advance(minutes(10))
    expect(await marksOn(context, tillSaw)).toEqual(
      new Map([[paymentId, "notIssued"]])
    )
    await Promise.all([
      runOn(
        context,
        context.deviceId,
        issueTaxDocumentHere(paymentId),
        tillSaw
      ),
      runOn(context, context.deviceId, issueDueTaxDocuments(), tillSaw),
    ])

    expect(await documentsOf(context, paymentId)).toMatchObject([
      { deviceId: context.deviceId },
    ])
  }, 15_000)

  test("a payment the CLI created is offered to issue here after the 10 minutes", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    const phoneSaw = createSeenDueDocumentsStore()
    const paymentId = await createTestPayment(context, {
      deviceId: null,
      amount: 6_500,
    })
    await settleByTransfer(context, paymentId, {
      amount: 6_500,
      deviceId: null,
    })
    await runOn(context, phone, issueDueTaxDocuments(), phoneSaw)

    context.clock.advance(minutes(10))
    expect(await marksOn(context, phoneSaw)).toEqual(
      new Map([[paymentId, "notIssued"]])
    )
    expect(
      await runOn(context, phone, issueTaxDocumentHere(paymentId), phoneSaw)
    ).not.toBeNull()
    expect(await documentsOf(context, paymentId)).toMatchObject([
      { deviceId: phone },
    ])
  }, 15_000)

  test("a device started an hour after the settlement offers issue here a minute after it saw the payment, and not before", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    const paymentId = await settledOnTheTillNow(context)
    context.clock.advance(minutes(60))
    const startedAt = context.clock.date.now().getTime()

    const phoneSaw = createSeenDueDocumentsStore()
    await using _phone = await startJob(context, {
      deviceId: phone,
      seenDue: phoneSaw,
    })
    await expect
      .poll(async () =>
        (await overviewOn(context, phoneSaw)).issueHereFromByPayment.get(
          paymentId
        )
      )
      .toBe(startedAt + seconds(60))

    context.clock.advance(seconds(59))
    expect(await marksOn(context, phoneSaw)).toEqual(new Map())
    expect(
      await runOn(context, phone, issueTaxDocumentHere(paymentId), phoneSaw)
    ).toBeNull()
    context.clock.advance(seconds(1))
    expect(await marksOn(context, phoneSaw)).toEqual(
      new Map([[paymentId, "notIssued"]])
    )
    expect(
      await runOn(context, phone, issueTaxDocumentHere(paymentId), phoneSaw)
    ).not.toBeNull()
  }, 15_000)
})

describe("tax document issuing job: staff answers whether a payment gets one", () => {
  const settledUnderAsk = async (context: EetTestContext) => {
    await switchDocumentsOn(context, { vatPayer: false, documentPolicy: "ask" })
    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)
    return paymentId
  }

  const inputOf = async (context: EetTestContext, paymentId: PaymentId) => {
    const [payment] = await context.deps.evolu.loadQuery(
      paymentDocumentFactsQuery(paymentId)
    )
    return readDocumentInput(payment?.inputJson ?? null)
  }

  test("a payment of an unset group gets its document by itself (tax-document/0039)", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context, { vatPayer: false, documentPolicy: null })
    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)
    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(await documentsOf(context, paymentId)).toHaveLength(1)
  }, 15_000)

  test("a payment of an asking group gets none by itself, and the device that answers yes writes its document at once with the answer", async () => {
    await using context = await createEetTestContext()
    const paymentId = await settledUnderAsk(context)
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    expect(await documentsOf(context, paymentId)).toEqual([])

    const issued = await runOn(
      context,
      phone,
      answerDocumentQuestion({ paymentId, issue: "yes", eet: "no" })
    )

    expect(issued).not.toBeNull()
    expect(await documentsOf(context, paymentId)).toMatchObject([
      { deviceId: phone, content: { goodsTotal: 6_500 } },
    ])
    expect(await inputOf(context, paymentId)).toEqual({
      deviceId: phone,
      givenAt: context.clock.date.now().getTime(),
      lineRates: [],
      issue: "yes",
      eet: "no",
    })
  }, 15_000)

  test("a no issues nothing and keeps what else the input held, a later yes issues, and an answer after the document writes nothing", async () => {
    await using context = await createEetTestContext()
    const paymentId = await settledUnderAsk(context)
    await inputArrivesBySync(
      context,
      paymentId,
      JSON.stringify({
        deviceId: tablet,
        lineRates: [],
        buyerReference: "PO-2027-118",
      })
    )

    expect(
      await runOn(
        context,
        phone,
        answerDocumentQuestion({ paymentId, issue: "no" })
      )
    ).toBeNull()
    await runOn(context, phone, issueDueTaxDocuments())
    expect(await documentsOf(context, paymentId)).toEqual([])
    expect(await inputOf(context, paymentId)).toMatchObject({
      deviceId: phone,
      issue: "no",
      buyerReference: "PO-2027-118",
    })

    await runOn(
      context,
      tablet,
      answerDocumentQuestion({ paymentId, issue: "yes" })
    )
    expect(await documentsOf(context, paymentId)).toMatchObject([
      { deviceId: tablet },
    ])

    expect(
      await runOn(
        context,
        phone,
        answerDocumentQuestion({ paymentId, issue: "no" })
      )
    ).toBeNull()
    expect(await inputOf(context, paymentId)).toMatchObject({
      deviceId: tablet,
      issue: "yes",
    })
  }, 15_000)

  test("an EET answer after the document writes its eet key with its own time and the yes it implies, and leaves the document as it was", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context, { vatPayer: false })
    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    const issued = await documentsOf(context, paymentId)
    expect(issued).toMatchObject([{ deviceId: context.deviceId }])

    context.clock.advance(5 * 60 * 1000)
    expect(
      await runOn(
        context,
        phone,
        answerDocumentQuestion({ paymentId, issue: "yes", eet: "no" })
      )
    ).toBeNull()

    expect(await documentsOf(context, paymentId)).toEqual(issued)
    expect(await inputOf(context, paymentId)).toEqual({
      deviceId: phone,
      lineRates: [],
      issue: "yes",
      eet: "no",
      eetGivenAt: context.clock.date.now().getTime(),
    })
  }, 15_000)

  test("an EET answer for a payment that gets its document anyway moves no ownership and issues nothing there", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context, { vatPayer: false })
    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)

    // The till owns the document by the group's "always"; the phone answers
    // EET before the till's document reaches it.
    context.clock.advance(60 * 1000)
    expect(
      await runOn(
        context,
        phone,
        answerDocumentQuestion({ paymentId, issue: "yes", eet: "yes" })
      )
    ).toBeNull()
    await runOn(context, phone, issueDueTaxDocuments())

    expect(await documentsOf(context, paymentId)).toEqual([])
    expect(await inputOf(context, paymentId)).toEqual({
      deviceId: context.deviceId,
      lineRates: [],
      eet: "yes",
      eetGivenAt: context.clock.date.now().getTime(),
    })
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    expect(await documentsOf(context, paymentId)).toMatchObject([
      { deviceId: context.deviceId },
    ])
  }, 15_000)

  test("an EET answer after another device's yes keeps that device the owner and its answer's time", async () => {
    await using context = await createEetTestContext()
    const paymentId = await settledUnderAsk(context)
    const tabletAnswer = {
      deviceId: tablet,
      givenAt: TimestampMs(context.clock.date.now().getTime()),
      lineRates: [],
      issue: "yes" as const,
    }
    // The tablet's answer syncs, its document not yet.
    await inputArrivesBySync(
      context,
      paymentId,
      z.encode(TaxDocumentInputJson, tabletAnswer)
    )

    context.clock.advance(60 * 1000)
    expect(
      await runOn(
        context,
        phone,
        answerDocumentQuestion({ paymentId, issue: "yes", eet: "no" })
      )
    ).toBeNull()
    await runOn(context, phone, issueDueTaxDocuments())

    expect(await documentsOf(context, paymentId)).toEqual([])
    expect(await inputOf(context, paymentId)).toEqual({
      ...tabletAnswer,
      eet: "no",
      eetGivenAt: context.clock.date.now().getTime(),
    })
  }, 15_000)

  test("a no given before another device's yes synced leaves that yes, its owner and its time, and the owner still issues", async () => {
    await using context = await createEetTestContext()
    const paymentId = await settledUnderAsk(context)
    const tabletAnswer = {
      deviceId: tablet,
      givenAt: TimestampMs(context.clock.date.now().getTime()),
      lineRates: [],
      issue: "yes" as const,
      eet: "no" as const,
    }
    // The phone showed the question before the tablet's yes reached it.
    await inputArrivesBySync(
      context,
      paymentId,
      z.encode(TaxDocumentInputJson, tabletAnswer)
    )

    context.clock.advance(60 * 1000)
    expect(
      await runOn(
        context,
        phone,
        answerDocumentQuestion({ paymentId, issue: "no" })
      )
    ).toBeNull()

    expect(await inputOf(context, paymentId)).toEqual(tabletAnswer)
    await runOn(context, tablet, issueDueTaxDocuments())
    expect(await documentsOf(context, paymentId)).toMatchObject([
      { deviceId: tablet },
    ])
  }, 15_000)

  test("a no for a payment its group's always gives a document writes nothing", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context, { vatPayer: false })
    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)

    expect(
      await runOn(
        context,
        phone,
        answerDocumentQuestion({ paymentId, issue: "no" })
      )
    ).toBeNull()

    expect(await inputOf(context, paymentId)).toBeNull()
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    expect(await documentsOf(context, paymentId)).toMatchObject([
      { deviceId: context.deviceId },
    ])
  }, 15_000)

  test("an EET answer given already stays, before the document and after it", async () => {
    await using context = await createEetTestContext()
    const paymentId = await settledUnderAsk(context)
    const tabletAnswer = {
      deviceId: tablet,
      givenAt: TimestampMs(context.clock.date.now().getTime()),
      lineRates: [],
      issue: "yes" as const,
      eet: "no" as const,
    }
    await inputArrivesBySync(
      context,
      paymentId,
      z.encode(TaxDocumentInputJson, tabletAnswer)
    )

    context.clock.advance(60 * 1000)
    expect(
      await runOn(
        context,
        phone,
        answerDocumentQuestion({ paymentId, issue: "yes", eet: "yes" })
      )
    ).toBeNull()
    expect(await inputOf(context, paymentId)).toEqual(tabletAnswer)

    await runOn(context, tablet, issueDueTaxDocuments())
    expect(await documentsOf(context, paymentId)).toMatchObject([
      { deviceId: tablet },
    ])
    expect(
      await runOn(
        context,
        phone,
        answerDocumentQuestion({ paymentId, issue: "yes", eet: "yes" })
      )
    ).toBeNull()
    expect(await inputOf(context, paymentId)).toEqual(tabletAnswer)
  }, 15_000)

  test("a yes after a no keeps the EET answer the no left and issues", async () => {
    await using context = await createEetTestContext()
    const paymentId = await settledUnderAsk(context)
    const tabletAnswer = {
      deviceId: tablet,
      givenAt: TimestampMs(context.clock.date.now().getTime()),
      lineRates: [],
      issue: "no" as const,
      eet: "no" as const,
    }
    await inputArrivesBySync(
      context,
      paymentId,
      z.encode(TaxDocumentInputJson, tabletAnswer)
    )

    context.clock.advance(60 * 1000)
    expect(
      await runOn(
        context,
        phone,
        answerDocumentQuestion({ paymentId, issue: "yes", eet: "yes" })
      )
    ).not.toBeNull()

    expect(await documentsOf(context, paymentId)).toMatchObject([
      { deviceId: phone },
    ])
    expect(await inputOf(context, paymentId)).toEqual({
      deviceId: phone,
      givenAt: context.clock.date.now().getTime(),
      lineRates: [],
      issue: "yes",
      eet: "no",
    })
  }, 15_000)

  test("an answer over an input this app cannot read leaves it as it was and issues nothing", async () => {
    await using context = await createEetTestContext()
    const paymentId = await settledUnderAsk(context)
    const unreadable = JSON.stringify({ deviceId: tablet, lineRates: "?" })
    await inputArrivesBySync(context, paymentId, unreadable)

    const answered = await resultOn(
      context,
      phone,
      answerDocumentQuestion({ paymentId, issue: "yes" })
    )

    expect(answered).toMatchObject({
      ok: false,
      error: { type: "UnreadableDocumentInput", paymentId },
    })
    expect(await documentsOf(context, paymentId)).toEqual([])
    const [payment] = await context.deps.evolu.loadQuery(
      paymentDocumentFactsQuery(paymentId)
    )
    expect(payment?.inputJson).toBe(unreadable)
  }, 15_000)

  test("the job raises the count of undecided payments as a notification and clears it once each is answered, which a policy saved after their settlement does not do", async () => {
    await using context = await createEetTestContext()
    const answered = await settledUnderAsk(context)
    const declinedByPolicy = await createTestPayment(context, { amount: 4_200 })
    await settleInCash(context, declinedByPolicy)
    await using till = await startJob(context)

    await expect
      .poll(() => till.notifications.getSnapshot())
      .toEqual([{ type: "documentsUndecided", count: 2 }])

    await runOn(
      context,
      phone,
      answerDocumentQuestion({ paymentId: answered, issue: "no" })
    )
    await expect
      .poll(() => till.notifications.getSnapshot())
      .toEqual([{ type: "documentsUndecided", count: 1 }])

    await using run = testCreateRun(context.deps)
    context.clock.advance(1_000)
    await run.ok(
      saveMethodPolicy({ subject: "document", group: "cash", policy: "never" })
    )
    // The trigger moves with the policy; give the job its pass.
    await new Promise((resolve) => setTimeout(resolve, 300))
    expect(till.notifications.getSnapshot()).toEqual([
      { type: "documentsUndecided", count: 1 },
    ])

    await runOn(
      context,
      phone,
      answerDocumentQuestion({ paymentId: declinedByPolicy, issue: "no" })
    )
    await expect.poll(() => till.notifications.getSnapshot()).toEqual([])
    expect(till.errors).toEqual([])
  }, 20_000)

  test("a group set to always issues its next payment by itself, and none for a payment settled before it", async () => {
    await using context = await createEetTestContext()
    const first = await settledUnderAsk(context)
    await using run = testCreateRun(context.deps)

    context.clock.advance(60 * 1000)
    await run.ok(
      saveMethodPolicy({ subject: "document", group: "cash", policy: "always" })
    )
    const next = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, next)
    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(await documentsOf(context, next)).toHaveLength(1)
    expect(await documentsOf(context, first)).toEqual([])
  }, 15_000)

  test("a transfer takes the transfer group's policy and cash the cash group's", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context, { vatPayer: false, documentPolicy: null })
    await using run = testCreateRun(context.deps)
    await run.ok(
      saveMethodPolicy({ subject: "document", group: "cash", policy: "always" })
    )
    await run.ok(
      saveMethodPolicy({
        subject: "document",
        group: "transfer",
        policy: "never",
      })
    )
    context.clock.advance(60 * 1000)
    const inCash = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, inCash)
    const byTransfer = await createTestPayment(context, { amount: 6_500 })
    await settleByTransfer(context, byTransfer, { amount: 6_500 })
    await runOn(context, context.deviceId, issueDueTaxDocuments())

    const account = await run.ok(loadAccountDocumentFacts())
    const decisionOf = async (paymentId: PaymentId) => {
      const [payment] = await context.deps.evolu.loadQuery(
        paymentDocumentFactsQuery(paymentId)
      )
      return payment === undefined
        ? undefined
        : paymentDocumentDecision(toPaymentDocumentFacts(payment, account))
    }
    expect(await decisionOf(inCash)).toMatchObject({
      decision: "issue",
      group: "cash",
    })
    expect(await decisionOf(byTransfer)).toMatchObject({
      decision: "declined",
      group: "transfer",
    })
    expect(await documentsOf(context, inCash)).toHaveLength(1)
    expect(await documentsOf(context, byTransfer)).toEqual([])
  }, 15_000)
})

describe("the documents overview", () => {
  test("marks a payment whose document waits on staff's answer as undecided until it is answered", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context, { vatPayer: false, documentPolicy: "ask" })
    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)
    await using run = testCreateRun(context.deps)

    const before = await run.ok(loadDocumentsOverview(new Map()))
    expect(before.standingMarks).toEqual(new Map([[paymentId, "undecided"]]))
    expect(undecidedPaymentIds(before.standingMarks)).toEqual([paymentId])

    await runOn(
      context,
      phone,
      answerDocumentQuestion({ paymentId, issue: "no" })
    )
    const after = await run.ok(loadDocumentsOverview(new Map()))
    expect(undecidedPaymentIds(after.standingMarks)).toEqual([])
  }, 15_000)

  test("counts what still waits and marks a waiting payment and one with two documents", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context, { vatPayer: true })
    await using run = testCreateRun(context.deps)
    const { evolu, evoluOwner } = context.deps
    const standard = await run.ok(
      createTaxRate({
        name: NonEmptyString255("Základní"),
        rate: TaxRatePercentage(2100),
        isDefault: true,
      })
    )
    const withoutRate = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, withoutRate)
    const due = await createTestPayment(context, {
      amount: 6_500,
      generalItem: { name: "Alkoholické nápoje", taxRateId: standard },
    })
    await settleInCash(context, due)

    expect(await run.ok(loadDocumentsOverview(new Map()))).toEqual({
      standingMarks: new Map([[withoutRate, "waits"]]),
      stillWaiting: 2,
      issueHereFromByPayment: new Map(),
    })

    await using _till = await startJob(context)
    await expect.poll(() => documentsOf(context, due)).toHaveLength(1)
    const [issued] = await evolu.loadQuery(taxDocumentsByPaymentIdQuery(due))
    if (issued === undefined) throw new Error("No document was issued.")
    evolu.upsert(
      "taxDocument",
      {
        id: createTaxDocumentId({
          deviceId: tablet,
          codeIndex: NumberingCodeIndex(2),
          period: NumberingPeriod(String(issued.year)),
          serial: issued.serial,
        }),
        paymentId: due,
        deviceId: tablet,
        year: issued.year,
        serial: issued.serial,
        codeIndex: NumberingCodeIndex(2),
        period: NumberingPeriod(String(issued.year)),
        contentJson: issued.contentJson,
      },
      { owner: evoluOwner }
    )

    await expect
      .poll(() => run.ok(loadDocumentsOverview(new Map())))
      .toEqual({
        standingMarks: new Map([
          [withoutRate, "waits"],
          [due, "two"],
        ]),
        stillWaiting: 1,
        issueHereFromByPayment: new Map(),
      })
  }, 20_000)
})

describe("tax document issuing job: its trigger", () => {
  test("subscribes to the trigger and to no other query", async () => {
    await using context = await createEetTestContext()
    const subscribed: unknown[] = []
    const evolu = new Proxy(context.deps.evolu, {
      get: (target, property, receiver) =>
        property === "subscribeQuery"
          ? (query: unknown) => {
              subscribed.push(query)
              return target.subscribeQuery(query as never)
            }
          : Reflect.get(target, property, receiver),
    })

    await using _till = await startJob(context, { evolu })

    expect(subscribed).toEqual([taxDocumentTriggerQuery])
  }, 15_000)

  test("issues at its periodic look when no subscription told it", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    const evolu = new Proxy(context.deps.evolu, {
      get: (target, property, receiver) =>
        property === "subscribeQuery"
          ? () => () => () => undefined
          : Reflect.get(target, property, receiver),
    })
    await using _till = await startJob(context, { evolu, recheckMs: 50 })

    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)

    await expect.poll(() => documentsOf(context, paymentId)).toHaveLength(1)
  }, 15_000)

  test("has a row only while the documents switch is on or the account holds a document", async () => {
    await using context = await createEetTestContext()
    const triggerRows = () =>
      context.deps.evolu.loadQuery(taxDocumentTriggerQuery)
    await using run = testCreateRun(context.deps)

    await run.ok(setLegalEntity({ country: "CZ", vatPayer: false }))
    expect(await triggerRows()).toHaveLength(0)

    await switchDocumentsOn(context)
    await expect.poll(triggerRows).toHaveLength(1)

    await using _till = await startJob(context)
    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)
    await expect.poll(() => documentsOf(context, paymentId)).toHaveLength(1)
    await run.ok(switchDocumentsOff())

    await expect.poll(triggerRows).toHaveLength(1)
  }, 15_000)

  test("moves with an identity edit synced with a timestamp older than the latest change", async () => {
    await using context = await createEetTestContext()
    const { evolu } = context.deps
    await using run = testCreateRun(context.deps)
    const hourAgo = Date.now() - 3_600_000

    evolu.setMutationBackdate(hourAgo - 3_600_000)
    await switchDocumentsOn(context)
    evolu.setMutationBackdate(null)
    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)
    const [before] = await evolu.loadQuery(taxDocumentTriggerQuery)

    evolu.setMutationBackdate(hourAgo)
    await run.orThrow(
      saveBusinessIdentity({ city: NonEmptyString255("Praha") })
    )
    evolu.setMutationBackdate(null)

    await expect
      .poll(() => evolu.loadQuery(taxDocumentTriggerQuery))
      .toMatchObject([{ city: "Praha" }])
    expect(before).toMatchObject({ city: "Brno", claimCount: 1 })
  }, 15_000)

  test("moves when a document input arrives by sync, also with a timestamp older than the latest change", async () => {
    await using context = await createEetTestContext()
    const { evolu, evoluOwner } = context.deps
    await switchDocumentsOn(context)
    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)
    const [before] = await evolu.loadQuery(taxDocumentTriggerQuery)

    evolu.setMutationBackdate(Date.now() - 3_600_000)
    evolu.upsert(
      "taxDocumentInput",
      {
        id: createTaxDocumentInputId(paymentId),
        paymentId,
        contentJson: z.encode(TaxDocumentInputJson, {
          deviceId: phone,
          givenAt: context.clock.date.now().getTime(),
          lineRates: [],
        }),
      },
      { owner: evoluOwner }
    )
    evolu.setMutationBackdate(null)

    await expect
      .poll(() => evolu.loadQuery(taxDocumentTriggerQuery))
      .toMatchObject([{ inputCount: 1 }])
    expect(before).toMatchObject({ inputCount: 0 })
  }, 15_000)

  test("moves when the document policy changes", async () => {
    await using context = await createEetTestContext()
    await using run = testCreateRun(context.deps)
    await switchDocumentsOn(context, { vatPayer: false, documentPolicy: null })
    const [before] = await context.deps.evolu.loadQuery(taxDocumentTriggerQuery)

    await run.ok(
      saveMethodPolicy({ subject: "document", group: "card", policy: "never" })
    )

    await expect
      .poll(() => context.deps.evolu.loadQuery(taxDocumentTriggerQuery))
      .toMatchObject([{ policyChangeCount: 1 }])
    expect(before).toMatchObject({ policyChangeCount: 0 })
  }, 15_000)

  test("is the job the app runs, and the CLI does not", () => {
    expect(cliBackgroundJobs).not.toContain(startTaxDocumentIssuingJob)
  })
})

const rowArrivesBySync = async (
  context: EetTestContext,
  row: {
    readonly paymentId: PaymentId
    readonly deviceId: DeviceId
    readonly year: PositiveInteger
    readonly serial: PositiveInteger
    readonly contentJson: string
    readonly refundId?: RefundId
    readonly originalDocumentId?: TaxDocumentId
    readonly replacedDocumentId?: TaxDocumentId
  }
): Promise<TaxDocumentId> => {
  const { evolu, evoluOwner } = context.deps
  // In the series of the till, the account's first device (code A), for the
  // year: as if the till itself had issued it elsewhere.
  const series = {
    codeIndex: NumberingCodeIndex(1),
    period: NumberingPeriod(String(row.year)),
  }
  const id = createTaxDocumentId({ ...row, ...series })
  await runMutationWithCompletion((options) => {
    evolu.upsert(
      "taxDocument",
      { id, ...row, ...series },
      { ...options, owner: evoluOwner }
    )
  })
  return id
}

const issuedRowOf = async (context: EetTestContext, paymentId: PaymentId) => {
  const [row] = await context.deps.evolu.loadQuery(
    taxDocumentsByPaymentIdQuery(paymentId)
  )
  if (row === undefined) throw new Error("No document was issued.")
  return row
}

describe("tax document issuing job: a payment's standing documents", () => {
  test("a payment whose surplus document was cancelled carries no mark of two documents and gets no third", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    await using run = testCreateRun(context.deps)
    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)
    await runOn(context, context.deviceId, issueTaxDocument(paymentId))
    const tills = await issuedRowOf(context, paymentId)
    const duplicate = await rowArrivesBySync(context, {
      paymentId,
      deviceId: tablet,
      year: tills.year,
      serial: PositiveInteger(1),
      contentJson: tills.contentJson,
    })
    const marks = async () =>
      (await run.ok(loadDocumentsOverview(new Map()))).standingMarks

    expect(await marks()).toEqual(new Map([[paymentId, "two"]]))

    await rowArrivesBySync(context, {
      paymentId,
      deviceId: tablet,
      year: tills.year,
      serial: PositiveInteger(2),
      originalDocumentId: duplicate,
      contentJson: z.encode(
        TaxDocumentContentJson,
        testCorrectiveDocumentContent({
          reason: "duplicate",
          refundMethod: null,
        })
      ),
    })

    expect(await marks()).toEqual(new Map())
    expect(
      await runOn(context, context.deviceId, issueTaxDocument(paymentId))
    ).toBeNull()
    expect(await documentsOf(context, paymentId)).toHaveLength(3)
  }, 15_000)

  test("a refund's corrective document of an earlier payment leaves the rest of its bill listing what it paid", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    const { earlier, rest } = await restAfterAnEarlierPayment(context, tablet)
    await runOn(context, tablet, issueTaxDocument(earlier))
    const tablets = await issuedRowOf(context, earlier)
    await rowArrivesBySync(context, {
      paymentId: earlier,
      deviceId: tablet,
      year: tablets.year,
      serial: PositiveInteger(2),
      refundId: createRowId<"Refund">(),
      originalDocumentId: tablets.id,
      contentJson: z.encode(
        TaxDocumentContentJson,
        testCorrectiveDocumentContent()
      ),
    })

    await runOn(context, context.deviceId, issueTaxDocument(rest))

    expect(await documentsOf(context, rest)).toMatchObject([
      { content: { lines: [{ name: "Dort", amount: 8_000 }] } },
    ])
  }, 15_000)

  test("a cancelled duplicate of an earlier payment's document no longer counts against what the rest of its bill pays", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    const { earlier, rest } = await restAfterAnEarlierPayment(context, tablet)
    await runOn(context, tablet, issueTaxDocument(earlier))
    const tablets = await issuedRowOf(context, earlier)
    const espresso = readSaleDocumentContent(tablets.contentJson)
    const [restFacts] = await context.deps.evolu.loadQuery(
      paymentDocumentFactsQuery(rest)
    )
    const dort = restFacts?.frozenLines.find((line) => line.name === "Dort")
    if (espresso === null || dort === undefined) {
      throw new Error("No document or no cake.")
    }
    const duplicateListingTheCake = await rowArrivesBySync(context, {
      paymentId: earlier,
      deviceId: phone,
      year: tablets.year,
      serial: PositiveInteger(1),
      contentJson: z.encode(TaxDocumentContentJson, {
        ...espresso,
        lines: [
          ...espresso.lines,
          {
            itemId: dort.itemId,
            catalogItemId: null,
            name: "Dort",
            quantity: 1,
            unitAmount: 8_000,
            amount: 8_000,
            discount: 0,
            ratePercentage: null,
            rateName: null,
          },
        ],
        goodsTotal: 14_500,
      }),
    })

    expect(
      await runOn(context, context.deviceId, issueTaxDocument(rest))
    ).toBeNull()

    await rowArrivesBySync(context, {
      paymentId: earlier,
      deviceId: phone,
      year: tablets.year,
      serial: PositiveInteger(2),
      originalDocumentId: duplicateListingTheCake,
      contentJson: z.encode(
        TaxDocumentContentJson,
        testCorrectiveDocumentContent({
          reason: "duplicate",
          refundMethod: null,
        })
      ),
    })
    await runOn(context, context.deviceId, issueTaxDocument(rest))

    expect(await documentsOf(context, rest)).toMatchObject([
      { content: { lines: [{ name: "Dort", amount: 8_000 }] } },
    ])
  }, 15_000)
})

describe("tax document issuing job: corrective documents", () => {
  const minutes = (count: number) => count * 60 * 1000

  test("a document keeps the footer of its issue, and its corrective document takes the footer of its own", async () => {
    await using context = await createEetTestContext()
    const paymentId = await cafeBill(context)
    await using run = testCreateRun(context.deps)
    await run.ok(setDocumentFooter(DocumentFooter("Děkujeme za návštěvu!")))
    await runOn(context, context.deviceId, issueTaxDocument(paymentId))

    await run.ok(setDocumentFooter(DocumentFooter("Wi-Fi: lipa")))
    await refundOneCroissant(context, paymentId, context.deviceId)
    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(
      readDocumentContent((await issuedRowOf(context, paymentId)).contentJson)
    ).toMatchObject({ footer: "Děkujeme za návštěvu!" })
    expect(await correctionsOf(context, paymentId)).toMatchObject([
      { content: { kind: "correctiveTaxDocument", footer: "Wi-Fi: lipa" } },
    ])
  }, 15_000)

  const cafeBill = async (
    context: EetTestContext,
    {
      vatPayer = true,
      croissantPrice = 4_500,
      cashReceived,
    }: {
      readonly vatPayer?: boolean
      readonly croissantPrice?: number
      readonly cashReceived?: number
    } = {}
  ) => {
    await switchDocumentsOn(context, { vatPayer })
    await using run = testCreateRun(context.deps)
    const { standard, reduced } = await createRates(context)
    const catalogItem = async (
      name: string,
      unitAmount: number,
      taxRateId: TaxRateId
    ) =>
      await run.orThrow(
        createCatalogItem({
          deviceId: null,
          categoryId: null,
          name: NonEmptyString255(name),
          description: null,
          currency: "CZK",
          unitAmount: NonNegativeInteger(unitAmount),
          sortOrder: NonNegativeInteger(10),
          scanCode: null,
          ...(vatPayer ? { taxRateId } : {}),
        })
      )
    const espresso = await catalogItem("Espresso", 6_500, standard)
    const croissant = await catalogItem("Croissant", croissantPrice, reduced)
    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    for (const [catalogItemId, quantity] of [
      [espresso, 1],
      [croissant, 2],
    ] as const) {
      await run.orThrow(
        addCatalogItemToBill({
          billId,
          deviceId: null,
          catalogItemId,
          quantity: PositiveNumber(quantity),
          expectedDiscount: null,
        })
      )
    }
    const paymentId = await createTestPayment(context, {
      billId,
      amount: 6_500 + 2 * croissantPrice,
    })
    await settleInCash(context, paymentId, { receivedAmount: cashReceived })
    return paymentId
  }

  const refundOneCroissant = async (
    context: EetTestContext,
    paymentId: PaymentId,
    deviceId: DeviceId | null
  ): Promise<RefundId> => {
    await using run = testCreateRun(context.deps)
    const lines = await context.deps.evolu.loadQuery(
      refundablePaymentLinesQuery(paymentId)
    )
    const croissant = lines.find((line) => line.name === "Croissant")
    if (croissant === undefined) throw new Error("No croissant to refund.")
    return await run.orThrow(
      refundPayment({
        paymentId,
        method: "cashRegister",
        deviceId,
        lines: [{ paymentLineId: croissant.id, quantity: PositiveNumber(1) }],
      })
    )
  }

  const refundByAmount = async (
    context: EetTestContext,
    paymentId: PaymentId,
    amount: number,
    deviceId: DeviceId | null
  ): Promise<RefundId> => {
    await using run = testCreateRun(context.deps)
    return await run.orThrow(
      refundPayment({
        paymentId,
        method: "outside",
        deviceId,
        amount: NonNegativeInteger(amount),
      })
    )
  }

  const refundFromAnOlderApp = async (
    context: EetTestContext,
    paymentId: PaymentId,
    deviceId: DeviceId
  ): Promise<RefundId> => {
    const { evolu, evoluOwner } = context.deps
    const refundId = createRowId<"Refund">()
    await runMutationWithCompletion((options) => {
      evolu.upsert(
        "refund",
        {
          id: refundId,
          paymentId,
          deviceId,
          amount: NonNegativeInteger(4_500),
          currency: "CZK",
          method: "outside",
          refundedAt: TimestampMs(context.clock.date.now().getTime()),
        },
        { ...options, owner: evoluOwner }
      )
    })
    return refundId
  }

  const correctionsOf = async (context: EetTestContext, paymentId: PaymentId) =>
    (
      await context.deps.evolu.loadQuery(
        taxDocumentsByPaymentIdQuery(paymentId)
      )
    )
      .filter((row) => row.originalDocumentId !== null)
      .map((row) => ({
        deviceId: row.deviceId,
        refundId: row.refundId,
        originalDocumentId: row.originalDocumentId,
        content: readDocumentContent(row.contentJson),
      }))

  test("a refund on another device than the payment's is corrected by the refund's device, in its own series", async () => {
    await using context = await createEetTestContext()
    const paymentId = await cafeBill(context)
    await runOn(context, context.deviceId, issueTaxDocument(paymentId))
    const original = await issuedRowOf(context, paymentId)

    const refundId = await refundOneCroissant(context, paymentId, phone)
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    expect(await correctionsOf(context, paymentId)).toEqual([])

    await runOn(context, phone, issueDueTaxDocuments())

    expect(await correctionsOf(context, paymentId)).toMatchObject([
      {
        deviceId: phone,
        refundId,
        originalDocumentId: original.id,
        content: {
          kind: "correctiveTaxDocument",
          number: "2026-B-000001",
          originalNumber: readDocumentContent(original.contentJson)?.number,
          reason: "refund",
          refundMethod: "cash",
          lines: [{ name: "Croissant", quantity: -1, amount: -4_500 }],
          recap: [
            { ratePercentage: 1200, base: -4_018, tax: -482, total: -4_500 },
          ],
          total: -4_500,
        },
      },
    ])
  }, 15_000)

  test("a refund recorded by an updated device is corrected without staff action, once", async () => {
    await using context = await createEetTestContext()
    const paymentId = await cafeBill(context)
    await runOn(context, context.deviceId, issueTaxDocument(paymentId))
    const refundId = await refundOneCroissant(context, paymentId, phone)

    await runOn(context, phone, issueDueTaxDocuments())
    await runOn(context, phone, issueDueTaxDocuments())

    expect(
      await runOn(context, phone, issueCorrectiveDocument(refundId))
    ).toBeNull()
    expect(await correctionsOf(context, paymentId)).toHaveLength(1)
  }, 15_000)

  test("a refund without a device waits for issue here, and the device where staff presses issues it in its own series", async () => {
    await using context = await createEetTestContext()
    const paymentId = await cafeBill(context)
    await runOn(context, context.deviceId, issueTaxDocument(paymentId))
    const refundId = await refundOneCroissant(context, paymentId, null)
    const phoneSaw = createSeenDueDocumentsStore()

    await runOn(context, context.deviceId, issueDueTaxDocuments())
    await runOn(context, phone, issueDueTaxDocuments(), phoneSaw)
    expect(await correctionsOf(context, paymentId)).toEqual([])
    context.clock.advance(minutes(9))
    expect(
      await runOn(
        context,
        phone,
        issueCorrectiveDocumentHere(refundId),
        phoneSaw
      )
    ).toBeNull()

    context.clock.advance(minutes(1))
    expect(
      await runOn(
        context,
        phone,
        issueCorrectiveDocumentHere(refundId),
        phoneSaw
      )
    ).not.toBeNull()
    expect(await correctionsOf(context, paymentId)).toMatchObject([
      {
        deviceId: phone,
        refundId,
        content: { number: "2026-B-000001" },
      },
    ])
  }, 15_000)

  test("a refund before the buyer was entered is corrected by the refund's device alone, after the Daňový doklad for the whole goods", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context, { vatPayer: true })
    const { standard } = await createRates(context)
    const paymentId = await createTestPayment(context, {
      amount: 1_240_000,
      generalItem: { name: "Alkoholické nápoje", taxRateId: standard },
    })
    await settleInCash(context, paymentId)
    const refundId = await refundByAmount(context, paymentId, 100_000, phone)
    await runOn(context, phone, issueDueTaxDocuments())
    expect(await documentsOf(context, paymentId)).toEqual([])

    await runOn(
      context,
      context.deviceId,
      giveBuyer({
        paymentId,
        buyer: {
          name: "Firma a.s.",
          address: "Dlouhá 1, 110 00 Praha 1",
          vatNumber: null,
        },
      })
    )
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    expect(await correctionsOf(context, paymentId)).toEqual([])
    await runOn(context, phone, issueDueTaxDocuments())

    expect(
      (await documentsOf(context, paymentId)).find(
        ({ content }) => content?.kind === "fullTaxDocument"
      )
    ).toMatchObject({
      deviceId: context.deviceId,
      content: { goodsTotal: 1_240_000 },
    })
    expect(await correctionsOf(context, paymentId)).toMatchObject([
      {
        deviceId: phone,
        refundId,
        content: {
          kind: "correctiveTaxDocument",
          buyer: { name: "Firma a.s." },
          corrects: "lines",
          lines: [{ amount: -100_000, partOf: 1_240_000 }],
          recap: [{ base: -82_645, tax: -17_355, total: -100_000 }],
          total: -100_000,
          refundMethod: "other",
        },
      },
    ])
  }, 15_000)

  test("a refund after documents were switched off is still corrected", async () => {
    await using context = await createEetTestContext()
    const paymentId = await cafeBill(context)
    await runOn(context, context.deviceId, issueTaxDocument(paymentId))
    await using run = testCreateRun(context.deps)
    await run.ok(switchDocumentsOff())

    await refundOneCroissant(context, paymentId, phone)
    await runOn(context, phone, issueDueTaxDocuments())

    expect(await correctionsOf(context, paymentId)).toMatchObject([
      { deviceId: phone, content: { total: -4_500 } },
    ])
  }, 15_000)

  test("a refund after the sídlo changed holds the sídlo of the original", async () => {
    await using context = await createEetTestContext()
    const paymentId = await cafeBill(context)
    await runOn(context, context.deviceId, issueTaxDocument(paymentId))
    await using run = testCreateRun(context.deps)
    await run.orThrow(
      saveBusinessIdentity({ addressLine: NonEmptyString255("Nová 1") })
    )

    await refundOneCroissant(context, paymentId, phone)
    await runOn(context, phone, issueDueTaxDocuments())

    expect(await correctionsOf(context, paymentId)).toMatchObject([
      { content: { seller: { address: { addressLine: "Lipová 12" } } } },
    ])
  }, 15_000)

  test("a non-payer's receipt refunded after the account became a VAT payer gets a Doklad o vrácení platby without VAT", async () => {
    await using context = await createEetTestContext()
    const paymentId = await cafeBill(context, { vatPayer: false })
    await runOn(context, context.deviceId, issueTaxDocument(paymentId))
    await using run = testCreateRun(context.deps)
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: true }))

    await refundOneCroissant(context, paymentId, phone)
    await runOn(context, phone, issueDueTaxDocuments())

    expect(await correctionsOf(context, paymentId)).toMatchObject([
      {
        content: {
          kind: "refundReceipt",
          lines: [{ name: "Croissant", ratePercentage: null }],
          recap: [],
          total: -4_500,
        },
      },
    ])
  }, 15_000)

  const cashDocumentOf = async (
    context: EetTestContext,
    paymentId: PaymentId
  ) => {
    await runOn(context, context.deviceId, issueTaxDocument(paymentId))
    return readDocumentContent(
      (await issuedRowOf(context, paymentId)).contentJson
    )
  }

  test("change left in cash is a tip: 155,00 back of 155,00 paid with 200,00 corrects all 155,00", async () => {
    await using context = await createEetTestContext()
    const paymentId = await cafeBill(context, { cashReceived: 20_000 })
    expect(await cashDocumentOf(context, paymentId)).toMatchObject({
      goodsTotal: 15_500,
      paid: 20_000,
      tip: 4_500,
      overpayment: 0,
    })

    await refundByAmount(context, paymentId, 15_500, context.deviceId)
    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(await correctionsOf(context, paymentId)).toMatchObject([
      {
        content: {
          corrects: "lines",
          total: -15_500,
        },
      },
    ])
  }, 15_000)

  test("155,40 in cash rounded down to 155,00 and refunded in full is corrected for all 155,40 its document states", async () => {
    await using context = await createEetTestContext()
    const paymentId = await cafeBill(context, { croissantPrice: 4_520 })
    expect(await cashDocumentOf(context, paymentId)).toMatchObject({
      goodsTotal: 15_540,
      rounding: -40,
      paid: 15_500,
    })

    await refundByAmount(context, paymentId, 15_500, context.deviceId)
    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(await correctionsOf(context, paymentId)).toMatchObject([
      {
        content: {
          corrects: "lines",
          lines: expect.arrayContaining([
            expect.objectContaining({ name: "Espresso", amount: -6_500 }),
            expect.objectContaining({ name: "Croissant", amount: -9_040 }),
          ]),
          recap: [
            { base: -5_372, tax: -1_128, total: -6_500 },
            { base: -8_071, tax: -969, total: -9_040 },
          ],
          total: -15_540,
        },
      },
    ])
  }, 15_000)

  test("155,60 in cash rounded up to 156,00 returns its rounding first: 100,00 back corrects 99,60, and the last 56,00 corrects the 56,00 its document still states", async () => {
    await using context = await createEetTestContext()
    const paymentId = await cafeBill(context, {
      croissantPrice: 4_530,
      cashReceived: 15_600,
    })
    expect(await cashDocumentOf(context, paymentId)).toMatchObject({
      goodsTotal: 15_560,
      rounding: 40,
      paid: 15_600,
      overpayment: 0,
    })

    await refundByAmount(context, paymentId, 10_000, context.deviceId)
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    context.clock.advance(minutes(1))
    await refundByAmount(context, paymentId, 5_600, context.deviceId)
    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(await correctionsOf(context, paymentId)).toMatchObject([
      { content: { total: -9_960 } },
      { content: { total: -5_600 } },
    ])
  }, 15_000)

  test("a refund of a payment without a document gets none", async () => {
    await using context = await createEetTestContext()
    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)
    context.clock.advance(minutes(5))
    await switchDocumentsOn(context)

    await refundByAmount(context, paymentId, 6_500, phone)
    await runOn(context, phone, issueDueTaxDocuments())

    expect(await documentsOf(context, paymentId)).toEqual([])
  }, 15_000)

  test("a refund an older app recorded gets none by itself, also when its payment's document is issued later, and its press issues it on this device", async () => {
    await using context = await createEetTestContext()
    const paymentId = await cafeBill(context, { vatPayer: false })
    const refundId = await refundFromAnOlderApp(context, paymentId, phone)
    await runOn(context, context.deviceId, issueTaxDocument(paymentId))

    await runOn(context, phone, issueDueTaxDocuments())
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    expect(await correctionsOf(context, paymentId)).toEqual([])

    expect(
      await runOn(context, tablet, issueCorrectiveDocumentHere(refundId))
    ).not.toBeNull()
    expect(
      await runOn(context, tablet, issueCorrectiveDocumentHere(refundId))
    ).toBeNull()
    expect(await correctionsOf(context, paymentId)).toMatchObject([
      {
        deviceId: tablet,
        refundId,
        content: {
          kind: "refundReceipt",
          corrects: "partOfPayment",
          total: -4_500,
          refundMethod: "other",
        },
      },
    ])
  }, 15_000)

  test("a refund a device recorded before it updated stays uncorrected beside one an updated device recorded", async () => {
    await using context = await createEetTestContext()
    const paymentId = await cafeBill(context)
    await runOn(context, context.deviceId, issueTaxDocument(paymentId))
    const fromTheOlderTablet = await refundFromAnOlderApp(
      context,
      paymentId,
      tablet
    )
    const fromTheUpdatedPhone = await refundOneCroissant(
      context,
      paymentId,
      phone
    )

    await runOn(context, phone, issueDueTaxDocuments())
    await runOn(context, tablet, issueDueTaxDocuments())

    expect(await correctionsOf(context, paymentId)).toMatchObject([
      { deviceId: phone, refundId: fromTheUpdatedPhone },
    ])
    expect(
      (await correctionsOf(context, paymentId)).map(({ refundId }) => refundId)
    ).not.toContain(fromTheOlderTablet)
  }, 15_000)

  test("the trigger moves when a refund arrives", async () => {
    await using context = await createEetTestContext()
    const { evolu } = context.deps
    const paymentId = await cafeBill(context)
    const [before] = await evolu.loadQuery(taxDocumentTriggerQuery)

    await refundOneCroissant(context, paymentId, phone)

    expect(before).toMatchObject({ refundCount: 0 })
    expect(await evolu.loadQuery(taxDocumentTriggerQuery)).toMatchObject([
      { refundCount: 1 },
    ])
  }, 15_000)

  test("a keypad sale's item is refunded as an item and listed on its corrective document", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context, { vatPayer: true })
    const { standard } = await createRates(context)
    await using run = testCreateRun(context.deps)
    const paymentId = await createTestPayment(context, {
      amount: 12_100,
      generalItem: { name: "Alkoholické nápoje", taxRateId: standard },
    })
    await settleInCash(context, paymentId)
    await runOn(context, context.deviceId, issueTaxDocument(paymentId))
    const [line] = await context.deps.evolu.loadQuery(
      refundablePaymentLinesQuery(paymentId)
    )
    if (line === undefined) throw new Error("No line of the keypad sale.")

    await run.orThrow(
      refundPayment({
        paymentId,
        method: "outside",
        deviceId: context.deviceId,
        lines: [{ paymentLineId: line.id, quantity: PositiveNumber(1) }],
      })
    )
    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(await correctionsOf(context, paymentId)).toMatchObject([
      {
        content: {
          corrects: "lines",
          lines: [
            { name: "Alkoholické nápoje", quantity: -1, amount: -12_100 },
          ],
          recap: [{ ratePercentage: 2100, total: -12_100 }],
          total: -12_100,
        },
      },
    ])
  }, 15_000)

  test("refunds one line of a keypad sale on its corrective document", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context, { vatPayer: true })
    await using run = testCreateRun(context.deps)
    const paymentId = await threeLineKeypadSale(context)
    const lines = await context.deps.evolu.loadQuery(
      refundablePaymentLinesQuery(paymentId)
    )
    const drinks = lines.find((line) => line.name === "Nealkoholické nápoje")
    if (drinks === undefined) throw new Error("No line of the soft drinks.")

    await run.orThrow(
      refundPayment({
        paymentId,
        method: "outside",
        deviceId: context.deviceId,
        lines: [{ paymentLineId: drinks.id, quantity: PositiveNumber(1) }],
      })
    )
    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(await correctionsOf(context, paymentId)).toMatchObject([
      {
        content: {
          corrects: "lines",
          lines: [
            { name: "Nealkoholické nápoje", quantity: -1, amount: -8_500 },
          ],
          recap: [{ ratePercentage: 1200, total: -8_500 }],
          total: -8_500,
        },
      },
    ])
  }, 15_000)
})

describe("tax document issuing job: cancelling a surplus document", () => {
  const twoDocuments = async (context: EetTestContext) => {
    await switchDocumentsOn(context)
    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)
    await runOn(context, context.deviceId, issueTaxDocument(paymentId))
    const tills = await issuedRowOf(context, paymentId)
    const tablets = await rowArrivesBySync(context, {
      paymentId,
      deviceId: tablet,
      year: tills.year,
      serial: PositiveInteger(7),
      contentJson: z.encode(TaxDocumentContentJson, {
        ...testNonPayerDocumentContent({
          number: "2026-000007",
          lines: [
            {
              itemId: null,
              catalogItemId: null,
              name: "Zboží a služby",
              quantity: 1,
              unitAmount: 6_500,
              amount: 6_500,
              discount: 0,
              ratePercentage: null,
              rateName: null,
            },
          ],
          goodsTotal: 6_500,
          paid: 6_500,
        }),
      }),
    })
    return { paymentId, tills: tills.id, tablets }
  }

  const rowsOf = async (context: EetTestContext, paymentId: PaymentId) =>
    await context.deps.evolu.loadQuery(taxDocumentsByPaymentIdQuery(paymentId))

  test("cancelling one of two documents issues a corrective document for the whole of it, with Duplicitní doklad and the day of the cancel, and neither issued row changes", async () => {
    await using context = await createEetTestContext()
    const { paymentId, tills, tablets } = await twoDocuments(context)
    const issued = await rowsOf(context, paymentId)
    const duplicate = readDocumentContent(
      issued.find((row) => row.id === tablets)?.contentJson ?? ""
    )
    const duplicateSuppliedOn =
      duplicate === null || isCorrectiveDocument(duplicate)
        ? null
        : (duplicate.suppliedOn ?? duplicate.issuedOn)
    context.clock.advance(24 * 60 * 60 * 1000)

    const cancel = await resultOn(
      context,
      phone,
      cancelSurplusDocument(tablets)
    )

    expect(cancel.ok).toBe(true)
    const rows = await rowsOf(context, paymentId)
    expect(rows.filter((row) => row.originalDocumentId === null)).toEqual(
      issued
    )
    expect(
      rows
        .filter((row) => row.originalDocumentId !== null)
        .map((row) => ({
          deviceId: row.deviceId,
          refundId: row.refundId,
          originalDocumentId: row.originalDocumentId,
          content: readDocumentContent(row.contentJson),
        }))
    ).toMatchObject([
      {
        deviceId: phone,
        refundId: null,
        originalDocumentId: tablets,
        content: {
          kind: "refundReceipt",
          number: "2026-B-000001",
          originalNumber: "2026-000007",
          reason: "duplicate",
          issuedOn: "2026-06-06",
          correctedOn: "2026-06-06",
          lines: [{ name: "Zboží a služby", quantity: -1, amount: -6_500 }],
          total: -6_500,
          refundMethod: null,
          // The whole of the duplicate, dated by its day of supply
          // (tax-document/0034).
          cancelledDocument: {
            suppliedOn: duplicateSuppliedOn,
            rounding: 0,
            tip: 0,
            overpayment: 0,
          },
        },
      },
    ])
    await using run = testCreateRun(context.deps)
    expect(
      (await run.ok(loadDocumentsOverview(new Map()))).standingMarks
    ).toEqual(new Map())
    expect(
      await resultOn(context, phone, cancelSurplusDocument(tills))
    ).toEqual(err({ type: "DocumentNotCancellable", documentId: tills }))
  }, 15_000)

  test("a document two devices each cancelled marks the payment with its surplus correction, and the overview reads only that document and its corrections", async () => {
    await using context = await createEetTestContext()
    const { paymentId, tablets } = await twoDocuments(context)
    const documentsReadForMarks = async () =>
      (await context.deps.evolu.loadQuery(twiceCorrectedDocumentsQuery)).map(
        (row) => row.originalDocumentId ?? row.id
      )
    await runOn(context, phone, cancelSurplusDocument(tablets))
    expect(await documentsReadForMarks()).toEqual([])
    const tillsRow = await issuedRowOf(context, paymentId)
    await rowArrivesBySync(context, {
      paymentId,
      deviceId: tablet,
      year: tillsRow.year,
      serial: PositiveInteger(8),
      originalDocumentId: tablets,
      contentJson: z.encode(
        TaxDocumentContentJson,
        testCorrectiveDocumentContent({
          number: "2026-000008",
          issuedOn: "2026-06-05",
          issuedAtTime: "23:00",
          reason: "duplicate",
          refundMethod: null,
          lines: [],
          recap: [],
          total: -6_500,
        })
      ),
    })
    await using run = testCreateRun(context.deps)

    expect(
      (await run.ok(loadDocumentsOverview(new Map()))).standingMarks
    ).toEqual(new Map([[paymentId, "surplusCorrection"]]))
    expect(await documentsReadForMarks()).toEqual([tablets, tablets, tablets])
  }, 15_000)

  test("a payment with one document cannot be cancelled this way", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)
    await runOn(context, context.deviceId, issueTaxDocument(paymentId))
    const { id } = await issuedRowOf(context, paymentId)

    expect(await resultOn(context, phone, cancelSurplusDocument(id))).toEqual(
      err({ type: "DocumentNotCancellable", documentId: id })
    )
    expect(await rowsOf(context, paymentId)).toHaveLength(1)
  }, 15_000)

  test("two devices that each cancel a different one of two documents leave none standing, and the payment's owner issues it again", async () => {
    await using context = await createEetTestContext()
    const { paymentId, tills, tablets } = await twoDocuments(context)
    await runOn(context, phone, cancelSurplusDocument(tablets))
    const tillsRow = await issuedRowOf(context, paymentId)
    await rowArrivesBySync(context, {
      paymentId,
      deviceId: tablet,
      year: tillsRow.year,
      serial: PositiveInteger(8),
      originalDocumentId: tills,
      contentJson: z.encode(
        TaxDocumentContentJson,
        testCorrectiveDocumentContent({
          reason: "duplicate",
          refundMethod: null,
        })
      ),
    })

    expect(
      await runOn(context, context.deviceId, issueTaxDocument(paymentId))
    ).not.toBeNull()
    expect(await rowsOf(context, paymentId)).toHaveLength(5)
  }, 15_000)

  test("a document a refund already corrected cannot be cancelled, and the other one can", async () => {
    await using context = await createEetTestContext()
    const { paymentId, tills, tablets } = await twoDocuments(context)
    await using run = testCreateRun(context.deps)
    await run.orThrow(
      refundPayment({
        paymentId,
        method: "outside",
        deviceId: context.deviceId,
        amount: NonNegativeInteger(1_000),
      })
    )
    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(
      await resultOn(context, phone, cancelSurplusDocument(tills))
    ).toEqual(err({ type: "DocumentNotCancellable", documentId: tills }))
    expect(
      (await resultOn(context, phone, cancelSurplusDocument(tablets))).ok
    ).toBe(true)
  }, 15_000)
})

describe("tax document issuing job: money above the goods comes back once", () => {
  const namedShortTransfer = async (context: EetTestContext) => {
    const billId = await pizzasBeersAndTiramisus(context)
    const transfer = await transferClaimedOnTheTill(context, billId, {
      asked: 120_000,
      brought: 30_000,
    })
    await runOn(
      context,
      phone,
      nameItems({
        paymentId: transfer,
        choices: [
          await piecesChoice(context, transfer, "Pizza", 1),
          await amountChoice(context, transfer, "Tiramisu", 5_000),
        ],
      })
    )
    return transfer
  }

  const claimedAfterTheDocument = async (
    context: EetTestContext,
    paymentId: PaymentId,
    amount: number
  ) => {
    await using run = testCreateRun(context.deps)
    await claimTransferByHand(run, {
      paymentId,
      amount,
      deviceId: context.deviceId,
    })
  }

  const refundItems = async (
    context: EetTestContext,
    paymentId: PaymentId,
    { name, quantity }: { readonly name: string; readonly quantity: number },
    deviceId: DeviceId
  ) => {
    context.clock.advance(60_000)
    await using run = testCreateRun(context.deps)
    const line = (
      await context.deps.evolu.loadQuery(refundablePaymentLinesQuery(paymentId))
    ).find((refundable) => refundable.name === name)
    if (line === undefined) throw new Error(`No ${name} to refund.`)
    await run.orThrow(
      refundPayment({
        paymentId,
        method: "outside",
        deviceId,
        lines: [{ paymentLineId: line.id, quantity: PositiveNumber(quantity) }],
      })
    )
  }

  const refundAnAmount = async (
    context: EetTestContext,
    paymentId: PaymentId,
    amount: number,
    deviceId: DeviceId
  ) => {
    context.clock.advance(60_000)
    await using run = testCreateRun(context.deps)
    await run.orThrow(
      refundPayment({
        paymentId,
        method: "outside",
        deviceId,
        amount: NonNegativeInteger(amount),
      })
    )
  }

  const correctionsOf = async (context: EetTestContext, paymentId: PaymentId) =>
    (await documentsOf(context, paymentId)).flatMap(({ content }) =>
      content !== null && isCorrectiveDocument(content) ? [content] : []
    )

  const heldPerRate = async (context: EetTestContext, paymentId: PaymentId) => {
    const [original] = (await documentsOf(context, paymentId)).flatMap(
      ({ content }) =>
        content !== null && !isCorrectiveDocument(content) ? [content] : []
    )
    if (original === undefined) throw new Error("No document.")
    return holdingsOf(original, await correctionsOf(context, paymentId))
  }

  const heldBy = async (context: EetTestContext, paymentId: PaymentId) =>
    (await heldPerRate(context, paymentId)).reduce(
      (held, holding) => held + holding.total,
      0
    )

  test("1× Tiramisu by items and then 150 Kč by amount return the 100 Kč above the goods once, and 350 of 400 refunded leaves the document holding 50,00", async () => {
    await using context = await createEetTestContext()
    const transfer = await namedShortTransfer(context)
    await claimedAfterTheDocument(context, transfer, 10_000)

    await refundItems(
      context,
      transfer,
      { name: "Tiramisu", quantity: 1 },
      context.deviceId
    )
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    await refundAnAmount(context, transfer, 15_000, context.deviceId)
    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(
      (await correctionsOf(context, transfer)).map(({ total }) => total)
    ).toEqual([-10_000, -15_000])
    expect(await heldBy(context, transfer)).toBe(5_000)
  }, 20_000)

  test("the Pivo the document never listed, refunded by items, takes money above the goods, so 700 Kč by amount after it corrects 100,00 and leaves 200,00", async () => {
    await using context = await createEetTestContext()
    const transfer = await namedShortTransfer(context)
    await claimedAfterTheDocument(context, transfer, 90_000)

    await refundItems(
      context,
      transfer,
      { name: "Pivo", quantity: 5 },
      context.deviceId
    )
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    expect(await correctionsOf(context, transfer)).toEqual([])
    await refundAnAmount(context, transfer, 70_000, context.deviceId)
    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(
      (await correctionsOf(context, transfer)).map(({ total }) => total)
    ).toEqual([-10_000])
    expect(await heldBy(context, transfer)).toBe(20_000)
  }, 20_000)

  test("a refund by amount while an earlier refund by items still owes its corrective document corrects no more than the goods it returned, and the two add up once the earlier one is issued", async () => {
    await using context = await createEetTestContext()
    const transfer = await namedShortTransfer(context)
    await claimedAfterTheDocument(context, transfer, 10_000)

    await refundItems(
      context,
      transfer,
      { name: "Tiramisu", quantity: 1 },
      tablet
    )
    await refundAnAmount(context, transfer, 15_000, context.deviceId)
    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(
      (await correctionsOf(context, transfer)).map(({ total }) => total)
    ).toEqual([-15_000])
    expect(await heldBy(context, transfer)).toBe(15_000)

    await runOn(context, tablet, issueDueTaxDocuments())

    expect(
      (await correctionsOf(context, transfer))
        .map(({ total }) => total)
        .sort((lower, higher) => lower - higher)
    ).toEqual([-15_000, -10_000])
    expect(await heldBy(context, transfer)).toBe(5_000)
  }, 20_000)

  test("150 Kč by amount and then 1× Tiramisu by items also leave the document holding the 50,00 kept", async () => {
    await using context = await createEetTestContext()
    const transfer = await namedShortTransfer(context)
    await claimedAfterTheDocument(context, transfer, 10_000)

    await refundAnAmount(context, transfer, 15_000, context.deviceId)
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    await refundItems(
      context,
      transfer,
      { name: "Tiramisu", quantity: 1 },
      context.deviceId
    )
    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(
      (await correctionsOf(context, transfer)).map(({ total }) => total)
    ).toEqual([-5_000, -20_000])
    expect(await heldBy(context, transfer)).toBe(5_000)
  }, 20_000)

  test("1× Tiramisu by items on the tablet and 240 Kč by amount on the till, issued till first, hold the 150,00 kept, as in the order recorded", async () => {
    const heldWhenIssued = async (tillFirst: boolean) => {
      await using context = await createEetTestContext()
      const transfer = await namedShortTransfer(context)
      await claimedAfterTheDocument(context, transfer, 29_000)
      await refundItems(
        context,
        transfer,
        { name: "Tiramisu", quantity: 1 },
        tablet
      )
      await refundAnAmount(context, transfer, 24_000, context.deviceId)
      for (const deviceId of tillFirst
        ? [context.deviceId, tablet]
        : [tablet, context.deviceId]) {
        await runOn(context, deviceId, issueDueTaxDocuments())
      }
      return {
        perRate: (await heldPerRate(context, transfer)).map(
          ({ ratePercentage, total }) => ({ ratePercentage, total })
        ),
        total: await heldBy(context, transfer),
      }
    }
    const kept = {
      perRate: [
        { ratePercentage: 2100, total: 15_000 },
        { ratePercentage: 1200, total: 0 },
      ],
      total: 15_000,
    }

    expect(await heldWhenIssued(true)).toEqual(kept)
    expect(await heldWhenIssued(false)).toEqual(kept)
  }, 30_000)

  test("a 650 document with a 50 Kč tip line holds the 200,00 kept after 1× Tiramisu twice by items and 100 Kč by amount, issued in reverse on three devices", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context, { vatPayer: true })
    const { standard, reduced } = await createRates(context)
    const billId = await billOf(context, [
      { name: "Pizza", unitAmount: 25_000, quantity: 1, taxRateId: standard },
      { name: "Tiramisu", unitAmount: 20_000, quantity: 2, taxRateId: reduced },
    ])
    await using run = testCreateRun(context.deps)
    await run.orThrow(
      addTipToBill({
        billId,
        deviceId: null,
        name: NonEmptyString255("Spropitné"),
        currency: "CZK",
        totalAmount: NonNegativeInteger(5_000),
      })
    )
    const paymentId = await transferClaimedOnTheTill(context, billId, {
      asked: 70_000,
      brought: 70_000,
    })
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    expect(await heldBy(context, paymentId)).toBe(65_000)

    await refundItems(
      context,
      paymentId,
      { name: "Tiramisu", quantity: 1 },
      tablet
    )
    await refundItems(
      context,
      paymentId,
      { name: "Tiramisu", quantity: 1 },
      phone
    )
    await refundAnAmount(context, paymentId, 10_000, context.deviceId)
    for (const deviceId of [context.deviceId, phone, tablet]) {
      await runOn(context, deviceId, issueDueTaxDocuments())
    }

    expect(
      (await correctionsOf(context, paymentId))
        .map(({ total }) => total)
        .sort((lower, higher) => lower - higher)
    ).toEqual([-20_000, -20_000, -5_000])
    expect(await heldBy(context, paymentId)).toBe(20_000)
  }, 30_000)
})

describe("tax document issuing job: a tax document after a receipt without a buyer", () => {
  const firma = {
    name: "Firma a.s.",
    address: "Dlouhá 1, 110 00 Praha 1",
    vatNumber: "CZ12345678",
  }
  const sixDays = 6 * 24 * 60 * 60 * 1000

  const weddingBill = async (context: EetTestContext, menus: number) => {
    await switchDocumentsOn(context, { vatPayer: true })
    const { standard } = await createRates(context)
    return await billOf(context, [
      {
        name: "Svatební menu",
        unitAmount: 125_000,
        quantity: menus,
        taxRateId: standard,
      },
    ])
  }

  const partyWithItsReceipt = async (context: EetTestContext) => {
    const billId = await weddingBill(context, 20)
    const paymentId = await settledOnTheTill(context, billId, 2_500_000)
    await runOn(context, phone, issueWithoutBuyer(paymentId))
    return { paymentId, receipt: await issuedRowOf(context, paymentId) }
  }

  const rowsOf = async (context: EetTestContext, paymentId: PaymentId) =>
    await context.deps.evolu.loadQuery(taxDocumentsByPaymentIdQuery(paymentId))

  const factsRowOf = async (context: EetTestContext, paymentId: PaymentId) => {
    const [payment] = await context.deps.evolu.loadQuery(
      paymentDocumentFactsQuery(paymentId)
    )
    if (payment === undefined) throw new Error("No payment.")
    return payment
  }

  const marksOf = async (context: EetTestContext) => {
    await using run = testCreateRun(context.deps)
    return (await run.ok(loadDocumentsOverview(new Map()))).standingMarks
  }

  const refundOneMenu = async (
    context: EetTestContext,
    paymentId: PaymentId,
    deviceId: DeviceId
  ) => {
    await using run = testCreateRun(context.deps)
    const lines = await context.deps.evolu.loadQuery(
      refundablePaymentLinesQuery(paymentId)
    )
    const menu = lines.find((line) => line.name === "Svatební menu")
    if (menu === undefined) throw new Error("No menu to refund.")
    return await run.orThrow(
      refundPayment({
        paymentId,
        method: "cashRegister",
        deviceId,
        lines: [{ paymentLineId: menu.id, quantity: PositiveNumber(1) }],
      })
    )
  }

  test("the device where staff saves the buyer issues a Daňový doklad at once, with its own series number, that names the receipt and the day of the payment, and the receipt stays as issued", async () => {
    await using context = await createEetTestContext()
    const { paymentId, receipt } = await partyWithItsReceipt(context)
    context.clock.advance(sixDays)

    const issued = await runOn(
      context,
      tablet,
      replaceReceiptWithTaxDocument({ receiptId: receipt.id, buyer: firma })
    )

    const rows = await rowsOf(context, paymentId)
    expect(rows).toHaveLength(2)
    expect(rows.find((row) => row.id === receipt.id)).toEqual(receipt)
    const taxDocument = rows.find((row) => row.id === issued)
    expect(taxDocument).toMatchObject({
      deviceId: tablet,
      refundId: null,
      originalDocumentId: null,
      replacedDocumentId: receipt.id,
    })
    const payment = await factsRowOf(context, paymentId)
    expect(readDocumentContent(taxDocument?.contentJson ?? "")).toMatchObject({
      kind: "fullTaxDocument",
      number: "2026-C-000001",
      replacedNumber: readSaleDocumentContent(receipt.contentJson)?.number,
      issuedOn: "2026-06-11",
      suppliedOn: pragueDay(new Date(payment.createdAt)),
      buyer: firma,
      lines: [
        {
          name: "Svatební menu",
          quantity: 20,
          unitAmountWithoutVat: 103_306,
          ratePercentage: 2100,
        },
      ],
      recap: [
        {
          ratePercentage: 2100,
          base: 2_066_116,
          tax: 433_884,
          total: 2_500_000,
        },
      ],
      goodsTotal: 2_500_000,
    })
    expect(readDocumentInput(payment.inputJson)).toMatchObject({
      deviceId: tablet,
      buyer: firma,
    })
  }, 20_000)

  test("a second save, on the same device or on one the tax document reached, issues nothing and says the receipt can no longer be replaced", async () => {
    await using context = await createEetTestContext()
    const { paymentId, receipt } = await partyWithItsReceipt(context)
    const replace = replaceReceiptWithTaxDocument({
      receiptId: receipt.id,
      buyer: firma,
    })
    await runOn(context, tablet, replace)

    for (const device of [tablet, context.deviceId]) {
      expect(await resultOn(context, device, replace)).toEqual(
        err({ type: "ReceiptNotReplaceable", receiptId: receipt.id })
      )
    }
    expect(await rowsOf(context, paymentId)).toHaveLength(2)
  }, 20_000)

  test("a save over an input this app cannot read leaves it as it was and issues nothing", async () => {
    await using context = await createEetTestContext()
    const { paymentId, receipt } = await partyWithItsReceipt(context)
    const unreadable = JSON.stringify({
      deviceId: tablet,
      lineRates: { byItem: "a shape this app does not know" },
    })
    await inputArrivesBySync(context, paymentId, unreadable)

    expect(
      await resultOn(
        context,
        tablet,
        replaceReceiptWithTaxDocument({ receiptId: receipt.id, buyer: firma })
      )
    ).toEqual(err({ type: "UnreadableDocumentInput", paymentId }))
    expect((await factsRowOf(context, paymentId)).inputJson).toBe(unreadable)
    expect(await rowsOf(context, paymentId)).toEqual([receipt])
  }, 20_000)

  test("a payment with a receipt and the tax document that replaced it carries no mark of two documents, offers no cancel and gets no third document", async () => {
    await using context = await createEetTestContext()
    const { paymentId, receipt } = await partyWithItsReceipt(context)
    await runOn(
      context,
      tablet,
      replaceReceiptWithTaxDocument({ receiptId: receipt.id, buyer: firma })
    )

    expect(await marksOf(context)).toEqual(new Map())
    expect(await documentsViewOf(context, paymentId)).toMatchObject({
      standingDocuments: 1,
      documents: [{ isCancellable: false }, { isCancellable: false }],
      receiptReplacement: { type: "none" },
    })
    expect(
      await runOn(context, context.deviceId, issueTaxDocument(paymentId))
    ).toBeNull()
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    expect(await rowsOf(context, paymentId)).toHaveLength(2)
  }, 20_000)

  test("the rest of a bill of 21 menus lists 1× Svatební menu when the replaced receipt and its tax document each list 20", async () => {
    await using context = await createEetTestContext()
    const billId = await weddingBill(context, 21)
    const party = await settledOnTheTill(context, billId, 2_500_000)
    await runOn(
      context,
      phone,
      nameItems({
        paymentId: party,
        choices: [await piecesChoice(context, party, "Svatební menu", 20)],
      })
    )
    await runOn(context, phone, issueWithoutBuyer(party))
    const receipt = await issuedRowOf(context, party)
    await runOn(
      context,
      tablet,
      replaceReceiptWithTaxDocument({ receiptId: receipt.id, buyer: firma })
    )
    expect(
      (await documentsOf(context, party)).map(
        (document) => document.content?.lines
      )
    ).toMatchObject([[{ quantity: 20 }], [{ quantity: 20 }]])

    const rest = await settledOnTheTill(context, billId, 125_000)
    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(await documentsOf(context, rest)).toMatchObject([
      {
        content: {
          kind: "simplifiedTaxDocument",
          lines: [{ name: "Svatební menu", quantity: 1, amount: 125_000 }],
          goodsTotal: 125_000,
        },
      },
    ])
  }, 30_000)

  test("two devices that each replace the receipt offline leave two standing tax documents, and cancelling one leaves the payment with one", async () => {
    await using context = await createEetTestContext()
    const { paymentId, receipt } = await partyWithItsReceipt(context)
    const tablets = await runOn(
      context,
      tablet,
      replaceReceiptWithTaxDocument({ receiptId: receipt.id, buyer: firma })
    )
    const tabletsRow = (await rowsOf(context, paymentId)).find(
      (row) => row.id === tablets
    )
    const tabletsContent =
      tabletsRow === undefined
        ? null
        : readSaleDocumentContent(tabletsRow.contentJson)
    if (tabletsRow === undefined || tabletsContent === null) {
      throw new Error("No tax document.")
    }
    // Each replacement takes its own number as it is issued.
    const tills = await rowArrivesBySync(context, {
      paymentId,
      deviceId: context.deviceId,
      year: tabletsRow.year,
      serial: PositiveInteger(7),
      replacedDocumentId: receipt.id,
      contentJson: z.encode(TaxDocumentContentJson, {
        ...tabletsContent,
        number: "2026-A-000007",
      }),
    })

    expect(await marksOf(context)).toEqual(new Map([[paymentId, "two"]]))
    const both = await documentsViewOf(context, paymentId)
    expect(both).toMatchObject({ standingDocuments: 2 })
    expect(
      both.type === "issued"
        ? both.documents
            .filter((document) => document.isCancellable)
            .map((document) => document.id)
            .sort()
        : []
    ).toEqual([tablets, tills].sort())

    await runOn(context, phone, cancelSurplusDocument(tills))

    expect(await marksOf(context)).toEqual(new Map())
    expect(await documentsViewOf(context, paymentId)).toMatchObject({
      standingDocuments: 1,
      receiptReplacement: { type: "none" },
    })
  }, 20_000)

  test("a refund of one menu after the tax document gets an Opravný daňový doklad of the tax document that names the buyer, and no Doklad o vrácení platby", async () => {
    await using context = await createEetTestContext()
    const { paymentId, receipt } = await partyWithItsReceipt(context)
    const taxDocumentId = await runOn(
      context,
      tablet,
      replaceReceiptWithTaxDocument({ receiptId: receipt.id, buyer: firma })
    )

    const refundId = await refundOneMenu(context, paymentId, phone)
    await runOn(context, phone, issueDueTaxDocuments())

    expect(
      (await rowsOf(context, paymentId))
        .filter((row) => row.originalDocumentId !== null)
        .map((row) => ({
          deviceId: row.deviceId,
          refundId: row.refundId,
          originalDocumentId: row.originalDocumentId,
          content: readDocumentContent(row.contentJson),
        }))
    ).toMatchObject([
      {
        deviceId: phone,
        refundId,
        originalDocumentId: taxDocumentId,
        content: {
          kind: "correctiveTaxDocument",
          originalNumber: "2026-C-000001",
          buyer: firma,
          lines: [{ name: "Svatební menu", quantity: -1, amount: -125_000 }],
          recap: [{ base: -103_306, tax: -21_694, total: -125_000 }],
          total: -125_000,
        },
      },
    ])
  }, 20_000)

  test("a receipt a refund corrected is not replaced, and its payment detail sends the tax document outside the app", async () => {
    await using context = await createEetTestContext()
    const { paymentId, receipt } = await partyWithItsReceipt(context)
    await refundOneMenu(context, paymentId, phone)
    await runOn(context, phone, issueDueTaxDocuments())

    expect(
      await resultOn(
        context,
        tablet,
        replaceReceiptWithTaxDocument({ receiptId: receipt.id, buyer: firma })
      )
    ).toEqual(err({ type: "ReceiptNotReplaceable", receiptId: receipt.id }))
    expect(await documentsViewOf(context, paymentId)).toMatchObject({
      receiptReplacement: { type: "issueOutsideApp" },
    })
    expect(await rowsOf(context, paymentId)).toHaveLength(2)
  }, 20_000)

  test("a receipt of an account that stopped being a VAT payer is not replaced", async () => {
    await using context = await createEetTestContext()
    const { paymentId, receipt } = await partyWithItsReceipt(context)
    await using run = testCreateRun(context.deps)
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: false }))

    expect(
      await resultOn(
        context,
        tablet,
        replaceReceiptWithTaxDocument({ receiptId: receipt.id, buyer: firma })
      )
    ).toEqual(err({ type: "ReceiptNotReplaceable", receiptId: receipt.id }))
    expect(await documentsViewOf(context, paymentId)).toMatchObject({
      receiptReplacement: { type: "issueOutsideApp" },
    })
    expect(await rowsOf(context, paymentId)).toEqual([receipt])
  }, 20_000)
})

describe("tax document issuing job: what waits is read by hints", () => {
  const hintsOf = async (context: EetTestContext, paymentId: PaymentId) => {
    const { evolu } = context.deps
    const [payment] = await evolu.loadQuery(
      createQuery((db) =>
        db
          .selectFrom("payment")
          .select("taxDocumentId")
          .where("id", "=", paymentId)
      )
    )
    const claims = await evolu.loadQuery(
      activeReconciliationClaimsByPaymentIdQuery(paymentId)
    )
    return {
      payment: payment?.taxDocumentId ?? null,
      claims: claims.map((claim) => claim.taxDocumentId),
    }
  }

  const waiting = async (context: EetTestContext) =>
    (await context.deps.evolu.loadQuery(undocumentedPaymentsFactsQuery)).map(
      (payment) => payment.id
    )

  const tabletsSale = (number: string) =>
    z.encode(TaxDocumentContentJson, {
      ...testNonPayerDocumentContent({
        number,
        lines: [
          {
            itemId: null,
            catalogItemId: null,
            name: "Zboží a služby",
            quantity: 1,
            unitAmount: 6_500,
            amount: 6_500,
            discount: 0,
            ratePercentage: null,
            rateName: null,
          },
        ],
        goodsTotal: 6_500,
        paid: 6_500,
      }),
    })

  test("a standing document is named on its payment and its claims, and a corrective document names nothing", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)
    expect(await hintsOf(context, paymentId)).toEqual({
      payment: null,
      claims: [null],
    })
    expect(await waiting(context)).toEqual([paymentId])

    const documentId = await runOn(
      context,
      context.deviceId,
      issueTaxDocument(paymentId)
    )
    expect(await hintsOf(context, paymentId)).toEqual({
      payment: documentId,
      claims: [documentId],
    })
    expect(await waiting(context)).toEqual([])

    await using run = testCreateRun(context.deps)
    const refundId = await run.orThrow(
      refundPayment({
        paymentId,
        method: "outside",
        deviceId: context.deviceId,
        amount: NonNegativeInteger(1_000),
      })
    )
    expect(
      await runOn(context, context.deviceId, issueCorrectiveDocument(refundId))
    ).not.toBeNull()
    expect(await hintsOf(context, paymentId)).toEqual({
      payment: documentId,
      claims: [documentId],
    })
  }, 15_000)

  test("a payment whose hint names a document since cancelled waits again, and the pass issues it a new one", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)
    await runOn(context, context.deviceId, issueTaxDocument(paymentId))
    const tills = await issuedRowOf(context, paymentId)
    await rowArrivesBySync(context, {
      paymentId,
      deviceId: tablet,
      year: tills.year,
      serial: PositiveInteger(1),
      originalDocumentId: tills.id,
      contentJson: z.encode(
        TaxDocumentContentJson,
        testCorrectiveDocumentContent({
          reason: "duplicate",
          refundMethod: null,
        })
      ),
    })
    expect(await waiting(context)).toEqual([paymentId])

    await runOn(context, context.deviceId, issueDueTaxDocuments())

    const standing = (await documentsOf(context, paymentId)).filter(
      (document) =>
        document.content !== null && !isCorrectiveDocument(document.content)
    )
    expect(standing).toHaveLength(2)
    const hints = await hintsOf(context, paymentId)
    expect(hints.payment).not.toBe(tills.id)
    expect(hints.claims).toEqual([hints.payment])
    expect(await waiting(context)).toEqual([])
  }, 15_000)

  test("a document that came without its hints is named by the device that issued it, and another device writes nothing", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)
    const tablets = await rowArrivesBySync(context, {
      paymentId,
      deviceId: tablet,
      year: PositiveInteger(2026),
      serial: PositiveInteger(1),
      contentJson: tabletsSale("2026-000001"),
    })
    const toWrite = async () =>
      (await context.deps.evolu.loadQuery(documentHintsToWriteQuery)).map(
        ({ id, documentId }) => ({ id, documentId })
      )
    expect(await toWrite()).toEqual([{ id: paymentId, documentId: tablets }])

    await runOn(context, context.deviceId, issueDueTaxDocuments())
    expect(await hintsOf(context, paymentId)).toEqual({
      payment: null,
      claims: [null],
    })
    expect(await documentsOf(context, paymentId)).toHaveLength(1)

    await runOn(context, tablet, issueDueTaxDocuments())
    expect(await hintsOf(context, paymentId)).toEqual({
      payment: tablets,
      claims: [tablets],
    })
    expect(await toWrite()).toEqual([])
    expect(await waiting(context)).toEqual([])
  }, 15_000)
})

describe("tax document issuing job: numbers reserved at the decision", () => {
  const minutes = (count: number) => count * 60 * 1000
  const firma = {
    name: "Firma a.s.",
    address: "Dlouhá 1, 110 00 Praha 1",
    vatNumber: "CZ12345678",
  }

  const reservationsOf = (context: EetTestContext, paymentId: PaymentId) =>
    context.deps.evolu.loadQuery(paymentReservationsQuery(paymentId))

  const documentIdsOf = async (context: EetTestContext, paymentId: PaymentId) =>
    (
      await context.deps.evolu.loadQuery(
        taxDocumentsByPaymentIdQuery(paymentId)
      )
    ).map(({ id }) => id)

  /** 12 400 Kč a VAT payer took on the till, which waits for its buyer. */
  const waitingForItsBuyer = async (context: EetTestContext) => {
    await switchDocumentsOn(context, { vatPayer: true })
    const { standard } = await createRates(context)
    const paymentId = await createTestPayment(context, {
      amount: 1_240_000,
      generalItem: { name: "Alkoholické nápoje", taxRateId: standard },
    })
    await settleInCash(context, paymentId)
    return { paymentId, standard }
  }

  test("the numbering screen shows a reserved serial as its code's last, before its document is issued", async () => {
    await using context = await createEetTestContext()
    const { paymentId } = await waitingForItsBuyer(context)
    const period = NumberingPeriod("2026")
    await expect(
      context.deps.evolu.loadQuery(lastSerialsInPeriodQuery(period))
    ).resolves.toMatchObject([{ codeIndex: 1, lastSerial: null }])

    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(await documentIdsOf(context, paymentId)).toEqual([])
    await expect(
      context.deps.evolu.loadQuery(lastSerialsInPeriodQuery(period))
    ).resolves.toMatchObject([{ codeIndex: 1, lastSerial: 1 }])
  })

  test("a document that waits for its buyer has its number reserved by its owner, and is issued later under that id and number, at the moment of its issue", async () => {
    await using context = await createEetTestContext()
    const { paymentId } = await waitingForItsBuyer(context)
    const settledAt = context.clock.date.now().getTime()

    await runOn(context, context.deviceId, issueDueTaxDocuments())
    const [reserved] = await reservationsOf(context, paymentId)
    expect(await reservationsOf(context, paymentId)).toEqual([
      {
        id: expect.any(String),
        deviceId: context.deviceId,
        codeIndex: 1,
        period: "2026",
        serial: 1,
        number: "2026-A-000001",
        reservedAt: settledAt,
        documentId: null,
      },
    ])
    expect(await documentsOf(context, paymentId)).toEqual([])

    context.clock.advance(minutes(90))
    const issued = await runOn(
      context,
      context.deviceId,
      giveBuyer({ paymentId, buyer: firma })
    )

    // The document's id is the issuing device's under the reservation
    // (tax-document/0032).
    const documentId =
      reserved === undefined
        ? null
        : issuedDocumentId({
            deviceId: context.deviceId,
            reservationId: reserved.id,
          })
    expect(issued).toBe(documentId)
    expect(await documentIdsOf(context, paymentId)).toEqual([documentId])
    expect(await documentsOf(context, paymentId)).toMatchObject([
      {
        deviceId: context.deviceId,
        serial: 1,
        content: { number: "2026-A-000001", issuedAtTime: "15:30" },
      },
    ])
    expect(await reservationsOf(context, paymentId)).toMatchObject([
      { id: reserved?.id, documentId },
    ])
  }, 15_000)

  test("a due document takes its number in the batch that issues it", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)

    const issued = await runOn(
      context,
      context.deviceId,
      issueTaxDocument(paymentId)
    )

    expect(await reservationsOf(context, paymentId)).toMatchObject([
      { number: "2026-A-000001", documentId: issued },
    ])
  }, 15_000)

  test("no number is reserved for a payment whose document is undecided or declined", async () => {
    await using context = await createEetTestContext({
      documents: { policy: "ask" },
    })
    const undecided = await createTestPayment(context, { amount: 6_500 })
    const declined = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, undecided)
    await settleInCash(context, declined)
    await runOn(
      context,
      context.deviceId,
      answerDocumentQuestion({ paymentId: declined, issue: "no" })
    )

    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(await reservationsOf(context, undecided)).toEqual([])
    expect(await reservationsOf(context, declined)).toEqual([])
  }, 15_000)

  test("no number is reserved for a payment whose short first settlement covered only its tip", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    const paymentId = await createTestPayment(context, {
      amount: 25_000,
      tipAmount: 5_000,
    })
    await settleByTransfer(context, paymentId, {
      amount: 3_000,
      deviceId: context.deviceId,
    })

    await runOn(context, context.deviceId, issueDueTaxDocuments())

    expect(await reservationsOf(context, paymentId)).toEqual([])
    expect(await documentsOf(context, paymentId)).toEqual([])
  }, 15_000)

  test("a staff yes to a document that waits reserves its number in the answer's batch, from the answering device's series", async () => {
    await using context = await createEetTestContext({
      documents: { policy: "ask", vatPayer: true },
    })
    const { standard } = await createRates(context)
    const paymentId = await createTestPayment(context, {
      amount: 1_240_000,
      generalItem: { name: "Alkoholické nápoje", taxRateId: standard },
    })
    await settleInCash(context, paymentId)
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    expect(await reservationsOf(context, paymentId)).toEqual([])

    const issued = await runOn(
      context,
      phone,
      answerDocumentQuestion({ paymentId, issue: "yes" })
    )

    expect(issued).toBeNull()
    expect(await reservationsOf(context, paymentId)).toMatchObject([
      { deviceId: phone, number: "2026-B-000001", documentId: null },
    ])
    expect(await documentsOf(context, paymentId)).toEqual([])
  }, 15_000)

  test("a reserved serial is never given again: a document issued after it takes the next one, and the reserved document keeps its own", async () => {
    await using context = await createEetTestContext()
    const { paymentId: waiting, standard } = await waitingForItsBuyer(context)
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    const small = await createTestPayment(context, {
      amount: 6_500,
      generalItem: { name: "Alkoholické nápoje", taxRateId: standard },
    })
    await settleInCash(context, small)

    await runOn(context, context.deviceId, issueDueTaxDocuments())
    await runOn(
      context,
      context.deviceId,
      giveBuyer({ paymentId: waiting, buyer: firma })
    )

    expect(await documentsOf(context, small)).toMatchObject([
      { serial: 2, content: { number: "2026-A-000002" } },
    ])
    expect(await documentsOf(context, waiting)).toMatchObject([
      { serial: 1, content: { number: "2026-A-000001" } },
    ])
  }, 15_000)

  test("a press on another device issues under the number the owner reserved, and one with no reservation reserves from the pressing device's series", async () => {
    await using context = await createEetTestContext()
    const billId = await billWithLinesWithoutRate(context, [
      { name: "Dovoz", amount: 5_000 },
    ])
    await switchDocumentsOn(context, { vatPayer: true })
    const { standard } = await createRates(context)
    const reserved = await settledOnTheTill(context, billId, 5_000)
    // The till reserves the number of the document that waits for a rate;
    // the rate then arrives naming a tablet that never issues it.
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    await inputArrivesBySync(
      context,
      reserved,
      z.encode(TaxDocumentInputJson, {
        deviceId: tablet,
        givenAt: context.clock.date.now().getTime(),
        lineRates: await ratesFor(context, reserved, () => standard),
      })
    )
    // A payment no device ever reserved: the CLI created it.
    const unreserved = await createTestPayment(context, {
      deviceId: null,
      amount: 6_500,
      generalItem: { name: "Alkoholické nápoje", taxRateId: standard },
    })
    await settleByTransfer(context, unreserved, {
      amount: 6_500,
      deviceId: null,
    })
    const phoneSaw = createSeenDueDocumentsStore()
    await runOn(context, phone, issueDueTaxDocuments(), phoneSaw)
    context.clock.advance(minutes(11))

    await runOn(context, phone, issueTaxDocumentHere(reserved), phoneSaw)
    await runOn(context, phone, issueTaxDocumentHere(unreserved), phoneSaw)

    expect(await documentsOf(context, reserved)).toMatchObject([
      { deviceId: phone, content: { number: "2026-A-000001" } },
    ])
    expect(await documentsOf(context, unreserved)).toMatchObject([
      { deviceId: phone, content: { number: "2026-B-000001" } },
    ])
    expect(await reservationsOf(context, unreserved)).toMatchObject([
      { deviceId: phone, number: "2026-B-000001" },
    ])
  }, 15_000)

  test("a refund's corrective document takes its number in the batch that issues it, keyed by the refund", async () => {
    await using context = await createEetTestContext()
    await switchDocumentsOn(context)
    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    await using run = testCreateRun(context.deps)
    const refundId = await run.orThrow(
      refundPayment({
        paymentId,
        method: "cashRegister",
        deviceId: context.deviceId,
        amount: NonNegativeInteger(1_000),
      })
    )

    const corrected = await runOn(
      context,
      context.deviceId,
      issueCorrectiveDocument(refundId)
    )

    expect(
      await context.deps.evolu.loadQuery(refundReservationsQuery(refundId))
    ).toMatchObject([{ number: "2026-A-000002", documentId: corrected }])
    expect(await reservationsOf(context, paymentId)).toHaveLength(1)
  }, 15_000)
})

describe("tax document issuing job: one number issued twice", () => {
  test("a press on another device issues under the owner's reservation a row of its own, so a document another device issued under that number, cut off from it, stays beside it, and only the later is offered for cancelling", async () => {
    await using context = await createEetTestContext()
    const billId = await billWithLinesWithoutRate(context, [
      { name: "Dovoz", amount: 5_000 },
    ])
    await switchDocumentsOn(context, { vatPayer: true })
    const { standard } = await createRates(context)
    const paymentId = await settledOnTheTill(context, billId, 5_000)
    // The till reserves the number of the document that waits for a rate;
    // the rate then arrives naming the tablet as the document's owner.
    await runOn(context, context.deviceId, issueDueTaxDocuments())
    const [reservation] = await context.deps.evolu.loadQuery(
      paymentReservationsQuery(paymentId)
    )
    if (reservation === undefined) throw new Error("No reservation.")
    await inputArrivesBySync(
      context,
      paymentId,
      z.encode(TaxDocumentInputJson, {
        deviceId: tablet,
        givenAt: context.clock.date.now().getTime(),
        lineRates: await ratesFor(context, paymentId, () => standard),
      })
    )
    const phoneSaw = createSeenDueDocumentsStore()
    await runOn(context, phone, issueDueTaxDocuments(), phoneSaw)
    context.clock.advance(11 * 60 * 1000)

    const phones = await runOn(
      context,
      phone,
      issueTaxDocumentHere(paymentId),
      phoneSaw
    )
    const phonesRow = await issuedRowOf(context, paymentId)
    // The tablet issued it too, under the same reservation, before the
    // phone's document reached it.
    await new Promise((resolve) => setTimeout(resolve, 5))
    const tablets = issuedDocumentId({
      deviceId: tablet,
      reservationId: reservation.id,
    })
    await runMutationWithCompletion((options) => {
      context.deps.evolu.upsert(
        "taxDocument",
        {
          id: tablets,
          paymentId,
          deviceId: tablet,
          year: phonesRow.year,
          serial: phonesRow.serial,
          codeIndex: reservation.codeIndex,
          period: reservation.period,
          contentJson: phonesRow.contentJson,
        },
        { ...options, owner: context.deps.evoluOwner }
      )
    })

    expect(phones).toBe(
      issuedDocumentId({ deviceId: phone, reservationId: reservation.id })
    )
    // Both share a year and a serial, so the query orders them by id, which
    // the random device ids leave either way round.
    const documents = await documentsOf(context, paymentId)
    expect(documents).toHaveLength(2)
    expect(documents).toEqual(
      expect.arrayContaining(
        [phone, tablet].map((deviceId) =>
          expect.objectContaining({
            deviceId,
            content: expect.objectContaining({ number: "2026-A-000001" }),
          })
        )
      )
    )
    const both = await documentsViewOf(context, paymentId)
    expect(both).toMatchObject({ standingDocuments: 2 })
    expect(
      both.type === "issued"
        ? both.documents
            .filter((document) => document.isCancellable)
            .map((document) => document.id)
        : []
    ).toEqual([tablets])

    await runOn(context, context.deviceId, cancelSurplusDocument(tablets))

    expect(await documentsViewOf(context, paymentId)).toMatchObject({
      standingDocuments: 1,
    })
  }, 15_000)
})
