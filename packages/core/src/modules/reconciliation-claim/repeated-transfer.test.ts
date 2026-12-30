import { DateIso, testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"

import { billOfCatalogItems } from "../../testing/documents.ts"
import { saveCashRegisterAccount } from "../account/account-actions.ts"
import {
  createCashRegisterAccountId,
  createIbanAccountId,
} from "../account/account-utils.ts"
import {
  computeAccountTransactionRows,
  moveAccountTransactionToCashRegister,
  upsertAccountTransactionRows,
} from "../account-transaction/account-transaction-actions.ts"
import { accountTransactionsQuery } from "../account-transaction/account-transaction-queries.ts"
import { salesExportPaymentsQuery } from "../accounting-export/accounting-export-queries.ts"
import { openBillsQuery } from "../bill/bill-queries.ts"
import { eetPaymentsToReportQuery } from "../eet/eet-queries.ts"
import {
  configureEet,
  confirmTransferByHand,
  createEetTestContext,
  createTestPayment,
} from "../eet/eet-test-fixtures.ts"
import {
  correctPaymentToCash,
  markPaymentCharged,
} from "../payment/payment-actions.ts"
import {
  paymentByIdQuery,
  paymentReconciliationsQuery,
} from "../payment/payment-queries.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import { refundPayment } from "../refund/refund-actions.ts"
import { signalsQuery } from "../sales-stats/sales-stats-queries.ts"
import { runMutationWithCompletion } from "../shared/evolu-utils.ts"
import {
  IbanSchema,
  Integer,
  NonEmptyString255,
  NonNegativeInteger,
  TimestampMs,
  VariableSymbol,
} from "../shared/schema.ts"
import {
  issueDueTaxDocuments,
  issueTaxDocument,
} from "../tax-document/tax-document-actions.ts"
import { taxDocumentsByPaymentIdQuery } from "../tax-document/tax-document-queries.ts"
import {
  createSeenDueDocumentsDep,
  createSeenDueDocumentsStore,
} from "../tax-document/tax-document-seen-due.ts"
import {
  loadUnrecordedBankTransactions,
  reconcileUnclaimedBankTransactions,
  recordBankTransactions,
} from "./bank-sync-actions.ts"
import {
  loadBillClosedAtForPayment,
  mergeRepeatedTransfer,
  upsertReconciliationClaimRows,
} from "./reconciliation-claim-actions.ts"
import type { BankTransaction } from "./reconciliation-claim-types.ts"
import { createAutomaticReconciliationClaim } from "./reconciliation-claim-utils.ts"

const amount = 20_000
const minute = 60_000
const now = new Date("2027-02-01T10:00:00.000Z")
const accountId = createIbanAccountId({
  iban: IbanSchema.decode("CZ6508000000192000145399"),
  currency: "CZK",
})

const createContext = async () => {
  const context = await createEetTestContext({ now, documents: {} })
  const run = testCreateRun({
    ...context.deps,
    deviceId: context.deviceId,
    ...createSeenDueDocumentsDep(createSeenDueDocumentsStore()),
  })
  const { evolu, evoluOwner, date } = context.deps

  /**
   * The bank's record and claim as a device that has not seen staff's
   * confirmation writes them, or a version from before payment/0047.
   */
  const bankClaims = async (
    paymentId: PaymentId,
    bankReference: string,
    received = amount,
    toAccountId = accountId
  ) => {
    context.clock.advance(minute)
    const rows = computeAccountTransactionRows(
      {
        accountId: toAccountId,
        amount: Integer(received),
        currency: "CZK",
        occurredAt: TimestampMs(date.now().getTime()),
        note: null,
        internalTransferGroupId: null,
        source: { deviceId: null, source: "auto" },
        iban: {
          variableSymbol: VariableSymbol("123456"),
          constantSymbol: null,
          specificSymbol: null,
          bankReference: NonEmptyString255(bankReference),
        },
      },
      date.now()
    )
    const billClosing = await run.ok(
      loadBillClosedAtForPayment(paymentId, {
        id: rows.id,
        kind: "iban",
        amount: received,
        currency: "CZK",
      })
    )
    const options = { owner: evoluOwner }
    upsertAccountTransactionRows(evolu, rows, options)
    upsertReconciliationClaimRows(
      evolu,
      createAutomaticReconciliationClaim(paymentId, rows.id, date.now()),
      billClosing,
      options
    )
  }

  const staffConfirm = async (paymentId: PaymentId) => {
    context.clock.advance(minute)
    await confirmTransferByHand(context, paymentId)
  }

  const payment = async (unitAmount = amount) => {
    const billId = await billOfCatalogItems(run, [
      { name: "Oběd", unitAmount, quantity: 1, taxRateId: null },
    ])
    return createTestPayment(context, { billId, amount })
  }

  const claims = (paymentId: PaymentId) =>
    evolu.loadQuery(paymentReconciliationsQuery(paymentId))

  /** The documents a payment has once its goods are refunded. */
  const documentsAfterRefund = async (paymentId: PaymentId) => {
    context.clock.advance(minute)
    await run.orThrow(
      refundPayment({
        paymentId,
        method: "outside",
        deviceId: context.deviceId,
        amount: NonNegativeInteger(amount),
      })
    )
    await run.ok(issueDueTaxDocuments())
    const documents = await evolu.loadQuery(
      taxDocumentsByPaymentIdQuery(paymentId)
    )
    return documents.length
  }

  return {
    ...context,
    context,
    run,
    evolu,
    bankClaims,
    staffConfirm,
    payment,
    claims,
    documentsAfterRefund,
    openBills: async () => (await evolu.loadQuery(openBillsQuery)).length,
    [Symbol.asyncDispose]: async () => {
      await run[Symbol.asyncDispose]()
      await context[Symbol.asyncDispose]()
    },
  }
}

describe("a claim of a transfer staff confirmed (payment/0047)", () => {
  /** The bank's sync, and a transfer it recorded before the payment came. */
  test.each([
    { name: "new", isRecorded: false },
    { name: "recorded before", isRecorded: true },
  ])(
    "of a $name transfer replaces the confirmation and closes no split bill",
    async ({ isRecorded }) => {
      await using t = await createContext()
      const listed: BankTransaction = {
        bankReference: NonEmptyString255("E-1"),
        amount: Integer(amount),
        currency: "CZK",
        occurredAt: TimestampMs(now.getTime()),
        note: null,
        variableSymbol: VariableSymbol("123456"),
        constantSymbol: null,
        specificSymbol: null,
      }
      const sync = () =>
        t.run.ok(recordBankTransactions({ accountId, transactions: [listed] }))
      if (isRecorded) await sync()

      const paymentId = await t.payment(2 * amount)
      await runMutationWithCompletion((options) =>
        t.evolu.upsert(
          "paymentIban",
          {
            id: paymentId,
            accountId,
            variableSymbol: VariableSymbol("123456"),
            specificSymbol: null,
          },
          { ...options, owner: t.deps.evoluOwner }
        )
      )
      await t.staffConfirm(paymentId)
      if (isRecorded) {
        const { unclaimed } = await t.run.ok(
          loadUnrecordedBankTransactions({ accountId, transactions: [listed] })
        )
        await t.run.ok(
          reconcileUnclaimedBankTransactions({
            accountTransactionIds: unclaimed,
          })
        )
      } else await sync()

      expect(await t.claims(paymentId)).toMatchObject([
        { source: "auto", bankReference: "E-1", deviceId: t.deviceId },
      ])
      expect(await t.openBills()).toBe(1)
    }
  )
})

describe("confirming a transfer the bank has listed (payment/0047)", () => {
  test.each([
    { name: "claimed", isConfirmedBefore: false },
    { name: "put in place of the confirmation", isConfirmedBefore: true },
  ])(
    "that the sync $name meanwhile changes nothing",
    async ({ isConfirmedBefore }) => {
      await using t = await createContext()
      const paymentId = await t.payment(2 * amount)
      if (isConfirmedBefore) await t.staffConfirm(paymentId)
      await t.bankClaims(paymentId, "E-1")
      await t.run.ok(mergeRepeatedTransfer(paymentId))

      await t.staffConfirm(paymentId)
      expect(await t.claims(paymentId)).toMatchObject([
        { source: "auto", bankReference: "E-1" },
      ])
      expect(await t.openBills()).toBe(1)
    }
  )

  test.each([
    { name: "part of the money", received: amount / 2, toAccountId: accountId },
    {
      name: "money on another account",
      received: amount,
      toAccountId: createIbanAccountId({
        iban: IbanSchema.decode("CZ9455000000001011038930"),
        currency: "CZK",
      }),
    },
  ])("beside $name still counts", async ({ received, toAccountId }) => {
    await using t = await createContext()
    const paymentId = await t.payment()
    await t.bankClaims(paymentId, "E-1", received, toAccountId)
    await t.staffConfirm(paymentId)
    expect(await t.claims(paymentId)).toHaveLength(2)
  })
})

describe("a larger transfer staff took a tip from (payment/0050)", () => {
  test.each([
    { name: "after", isListedFirst: false },
    { name: "before", isListedFirst: true },
  ])(
    "counts once when the bank lists it $name the confirmation",
    async ({ isListedFirst }) => {
      await using t = await createContext()
      const received = amount + 5_000
      const listed: BankTransaction = {
        bankReference: NonEmptyString255("E-1"),
        amount: Integer(received),
        currency: "CZK",
        occurredAt: TimestampMs(now.getTime()),
        note: null,
        variableSymbol: VariableSymbol("123456"),
        constantSymbol: null,
        specificSymbol: null,
      }
      const sync = async () => {
        const { unrecorded, unclaimed } = await t.run.ok(
          loadUnrecordedBankTransactions({ accountId, transactions: [listed] })
        )
        await t.run.ok(
          recordBankTransactions({ accountId, transactions: unrecorded })
        )
        await t.run.ok(
          reconcileUnclaimedBankTransactions({
            accountTransactionIds: unclaimed,
          })
        )
      }
      const paymentId = await t.payment()
      await runMutationWithCompletion((options) =>
        t.evolu.upsert(
          "paymentIban",
          {
            id: paymentId,
            accountId,
            variableSymbol: VariableSymbol("123456"),
            specificSymbol: null,
          },
          { ...options, owner: t.deps.evoluOwner }
        )
      )
      if (isListedFirst) await sync()
      expect(await t.claims(paymentId)).toEqual([])

      await confirmTransferByHand(t.context, paymentId, received)
      await sync()

      expect(await t.claims(paymentId)).toMatchObject([
        { source: "auto", bankReference: "E-1", transactionAmount: received },
      ])
      expect(
        await t.evolu.loadQuery(paymentByIdQuery(paymentId))
      ).toMatchObject([{ amount: received, tipAmount: 5_000 }])
      expect(await t.openBills()).toBe(0)
    }
  )

  test("counts once when it was paired by hand while staff were confirming it", async () => {
    await using t = await createContext()
    const paymentId = await t.payment()
    await t.bankClaims(paymentId, "E-1", amount + 5_000)

    await confirmTransferByHand(t.context, paymentId, amount + 5_000)

    expect(await t.claims(paymentId)).toMatchObject([
      { bankReference: "E-1", transactionAmount: amount + 5_000 },
    ])
    expect(await t.evolu.loadQuery(paymentByIdQuery(paymentId))).toMatchObject([
      { amount, tipAmount: 0 },
    ])
  })

  test("a confirmation that had not seen it leaves the payment and its money equal", async () => {
    await using t = await createContext()
    const paymentId = await t.payment()

    await Promise.all([
      confirmTransferByHand(t.context, paymentId, amount + 5_000),
      confirmTransferByHand(t.context, paymentId),
    ])

    expect(await t.claims(paymentId)).toMatchObject([
      { transactionAmount: amount },
    ])
    expect(await t.evolu.loadQuery(paymentByIdQuery(paymentId))).toMatchObject([
      { amount, tipAmount: 0 },
    ])
    expect(await t.openBills()).toBe(0)
  })
})

describe("mergeRepeatedTransfer (payment/0047)", () => {
  test("leaves the bank's record, at the moment and on the device of the confirmation", async () => {
    await using t = await createContext()
    const paymentId = await t.payment()
    await t.staffConfirm(paymentId)
    const [confirmed] = await t.claims(paymentId)
    await t.bankClaims(paymentId, "E-1")
    expect(await t.claims(paymentId)).toHaveLength(2)

    await t.run.ok(mergeRepeatedTransfer(paymentId))

    expect(await t.claims(paymentId)).toMatchObject([
      {
        source: "auto",
        bankReference: "E-1",
        claimedAt: confirmed?.claimedAt,
        deviceId: t.deviceId,
      },
    ])
    const listed = await t.evolu.loadQuery(
      accountTransactionsQuery(null, "all", 10)
    )
    expect(listed.map((row) => row.variableSymbol)).toEqual(["123456"])
    await expect(
      t.evolu.loadQuery(accountTransactionsQuery(null, "unpaired", 10))
    ).resolves.toEqual([])
    const signals = await t.evolu.loadQuery(
      signalsQuery({
        fromIso: DateIso.orThrow("2020-01-01T00:00:00.000Z"),
        toIso: DateIso.orThrow("2100-01-01T00:00:00.000Z"),
      })
    )
    expect(signals).toEqual([])
  })

  test("a second transfer still overpays, and merging again changes nothing", async () => {
    await using t = await createContext()
    const paymentId = await t.payment()
    await t.staffConfirm(paymentId)
    await t.bankClaims(paymentId, "E-1")
    await t.bankClaims(paymentId, "E-2")
    await t.run.ok(mergeRepeatedTransfer(paymentId))
    const merged = await t.claims(paymentId)
    expect(merged.map((row) => row.bankReference).toSorted()).toEqual([
      "E-1",
      "E-2",
    ])

    await t.run.ok(mergeRepeatedTransfer(paymentId))
    expect(await t.claims(paymentId)).toEqual(merged)
  })

  test("a correction to cash on another device meanwhile leaves the cash listed", async () => {
    await using t = await createContext()
    const paymentId = await t.payment()
    await t.staffConfirm(paymentId)
    await t.bankClaims(paymentId, "E-1")
    const confirmed = (await t.claims(paymentId)).find(
      (claim) => claim.source === "manual"
    )
    if (confirmed === undefined) throw new Error("Staff confirmed nothing.")
    await t.run.ok(mergeRepeatedTransfer(paymentId))

    // What the correction writes, synced after the replacement.
    await t.run.ok(saveCashRegisterAccount({ enabled: true, currency: "CZK" }))
    moveAccountTransactionToCashRegister(
      t.evolu,
      {
        id: confirmed.accountTransactionId,
        accountId: createCashRegisterAccountId("CZK"),
      },
      { owner: t.deps.evoluOwner }
    )
    const unpaired = await t.evolu.loadQuery(
      accountTransactionsQuery(null, "unpaired", 10)
    )
    expect(unpaired.map((row) => row.id)).toEqual([
      confirmed.accountTransactionId,
    ])
  })

  test("a transfer staff corrected to cash is other money", async () => {
    await using t = await createContext()
    const paymentId = await t.payment()
    await t.staffConfirm(paymentId)
    await t.run.ok(saveCashRegisterAccount({ enabled: true, currency: "CZK" }))
    await t.run.orThrow(correctPaymentToCash({ paymentId, deviceId: null }))
    await t.bankClaims(paymentId, "E-1")
    await t.run.ok(mergeRepeatedTransfer(paymentId))
    expect(await t.claims(paymentId)).toHaveLength(2)
  })

  test("reopens a split bill the money counted twice closed, and no bill paid without it", async () => {
    await using t = await createContext()
    const half = await t.payment(2 * amount)
    await t.staffConfirm(half)
    await t.bankClaims(half, "E-1")
    expect(await t.openBills()).toBe(0)
    await t.run.ok(mergeRepeatedTransfer(half))
    expect(await t.openBills()).toBe(1)

    const whole = await t.payment()
    await t.staffConfirm(whole)
    await t.bankClaims(whole, "E-2")
    await t.run.ok(mergeRepeatedTransfer(whole))
    expect(await t.openBills()).toBe(1)
  })
})

describe("documents and EET of a transfer the bank's record replaced (payment/0047)", () => {
  test("a refund corrects the document that names the confirmed transfer", async () => {
    await using t = await createContext()
    const paymentId = await t.payment()
    await t.staffConfirm(paymentId)
    await t.run.ok(issueTaxDocument(paymentId))
    await t.bankClaims(paymentId, "E-1")
    await t.run.ok(mergeRepeatedTransfer(paymentId))
    expect(await t.documentsAfterRefund(paymentId)).toBe(2)
  })

  test("a refund corrects the document that names the bank's", async () => {
    await using t = await createContext()
    const paymentId = await t.payment()
    await t.bankClaims(paymentId, "E-1")
    await t.run.ok(issueTaxDocument(paymentId))
    const [listed] = await t.claims(paymentId)
    // On a device the bank's claim has not reached.
    t.clock.advance(minute)
    await t.run.orThrow(
      markPaymentCharged({
        paymentId,
        accountId,
        accountKind: "iban",
        source: "manual",
        deviceId: t.deviceId,
      })
    )
    await t.run.ok(mergeRepeatedTransfer(paymentId))
    expect(await t.claims(paymentId)).toMatchObject([
      { bankReference: "E-1", claimedAt: listed?.claimedAt },
    ])
    expect(await t.documentsAfterRefund(paymentId)).toBe(2)
  })

  test("a refund of the excess corrects the document once the two are one", async () => {
    await using t = await createContext()
    const paymentId = await t.payment()
    await t.staffConfirm(paymentId)
    await t.run.ok(issueTaxDocument(paymentId))
    await t.bankClaims(paymentId, "E-1")
    expect(await t.documentsAfterRefund(paymentId)).toBe(1)

    await t.run.ok(mergeRepeatedTransfer(paymentId))
    await t.run.ok(issueDueTaxDocuments())
    await expect(
      t.evolu.loadQuery(taxDocumentsByPaymentIdQuery(paymentId))
    ).resolves.toHaveLength(2)
  })

  test("EET and the sales export read one sale, named by the confirmed transfer", async () => {
    await using t = await createContext()
    await configureEet(t.context)
    const paymentId = await t.payment()
    await t.staffConfirm(paymentId)
    const [confirmed] = await t.claims(paymentId)
    await t.bankClaims(paymentId, "E-1")
    await t.run.ok(mergeRepeatedTransfer(paymentId))

    const toReport = await t.evolu.loadQuery(eetPaymentsToReportQuery)
    expect(toReport).toMatchObject([
      {
        firstClaimTransactionId: confirmed?.accountTransactionId,
        firstClaimDeviceId: t.deviceId,
        claims: [{ accountTransactionId: confirmed?.accountTransactionId }],
      },
    ])
    const [exported] = await t.evolu.loadQuery(
      salesExportPaymentsQuery(
        TimestampMs(0),
        TimestampMs(Date.parse("2100-01-01T00:00:00.000Z"))
      )
    )
    expect(exported?.claims).toHaveLength(1)
  })
})
