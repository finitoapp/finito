import { testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"

import { AppSchema, createQuery, type Evolu } from "../../evolu/schema.ts"
import { createTestDeviceAccountDep } from "../../testing/background-jobs.ts"
import { issueDocuments } from "../../testing/documents.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { createAccount } from "../account/account-actions.ts"
import { createAccountTransaction } from "../account-transaction/account-transaction-actions.ts"
import type { DeviceId } from "../device/device-types.ts"
import {
  createEetTestContext,
  createTestPayment,
  type EetTestContext,
  settleInCash,
} from "../eet/eet-test-fixtures.ts"
import { cancelPayment, createPayment } from "../payment/payment-actions.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import { claimManualReconciliation } from "../reconciliation-claim/reconciliation-claim-actions.ts"
import { refundPayment } from "../refund/refund-actions.ts"
import {
  createRowId,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import { SparkSecret } from "../shared/key-derivation.ts"
import {
  Integer,
  NonEmptyString255,
  NonEmptyStringSchema,
  NonNegativeInteger,
  PositiveNumber,
  TimestampMs,
} from "../shared/schema.ts"
import {
  answerDocumentQuestion,
  issueTaxDocument,
} from "../tax-document/tax-document-actions.ts"
import {
  type ClosingDeps,
  closeNow,
  previewClosing,
  previewPaymentClosing,
  setClosingBitcoinOwner,
} from "./closing-actions.ts"
import {
  closingEntriesOfPaymentQuery,
  closingEntriesQuery,
  closingsQuery,
  doubleTakeEntriesQuery,
  paymentMovementsQuery,
} from "./closing-queries.ts"
import type { ClosingId } from "./closing-types.ts"
import {
  derivePaymentClosingState,
  readClosingContent,
  readClosingEntryContent,
} from "./closing-utils.ts"

type TestDevice = Awaited<ReturnType<typeof createTestDeviceAccountDep>>

const minute = 60 * 1000
const day = 24 * 60 * minute

const on = (
  context: EetTestContext,
  device: TestDevice,
  deviceId: DeviceId,
  evolu: Evolu = context.deps.evolu
): ClosingDeps => ({
  ...context.deps,
  ...device.deviceAccount,
  deviceId,
  evolu,
  evoluOwner: evolu.appOwner,
})

const press = async (
  deps: ClosingDeps,
  options: Parameters<typeof closeNow>[0] = {}
) => {
  await using run = testCreateRun(deps)
  return await run(closeNow(options))
}

const pressOk = async (
  deps: ClosingDeps,
  options: Parameters<typeof closeNow>[0] = {}
): Promise<ClosingId> => {
  const result = await press(deps, options)
  if (!result.ok) throw new Error(`The press failed: ${result.error.type}`)
  return result.value
}

const closingsOf = async (evolu: Evolu) =>
  (await evolu.loadQuery(closingsQuery)).map((closing) => ({
    id: closing.id,
    kind: closing.kind,
    deviceId: closing.deviceId,
    cutoffAt: closing.cutoffAt,
    content: readClosingContent(closing.contentJson),
  }))

const entriesOf = async (evolu: Evolu, closingId: ClosingId) =>
  (await evolu.loadQuery(closingEntriesQuery(closingId))).map((entry) => ({
    movementKey: entry.movementKey,
    kind: entry.kind,
    correctsClosingId: entry.correctsClosingId,
    content: readClosingEntryContent(entry.contentJson),
  }))

// A local-only table (`_closingVerified`) never syncs.
const tables = (
  Object.keys(AppSchema) as ReadonlyArray<keyof typeof AppSchema>
).filter((table) => !table.startsWith("_"))

/**
 * What sync does between two devices: every row of `from` lands in `to`,
 * without the columns `without` names, as a row half synced, and without
 * the tables `pending` names, which have not synced yet.
 */
const syncInto = async (
  from: Evolu,
  to: Evolu,
  without: Partial<Record<keyof typeof AppSchema, ReadonlyArray<string>>> = {},
  pending: ReadonlyArray<keyof typeof AppSchema> = []
): Promise<void> => {
  const loaded = await Promise.all(
    tables
      .filter((table) => !pending.includes(table))
      .map(async (table) => ({
        table,
        rows: (await from.loadQuery(
          createQuery((db) => db.selectFrom(table as "payment").selectAll())
        )) as ReadonlyArray<Record<string, unknown>>,
      }))
  )
  await runMutationWithCompletion((options) => {
    for (const { table, rows } of loaded) {
      for (const {
        createdAt: _createdAt,
        updatedAt: _updatedAt,
        ownerId: _ownerId,
        isDeleted,
        ...synced
      } of rows) {
        const row = Object.fromEntries(
          Object.entries(synced).filter(
            ([column]) => !(without[table] ?? []).includes(column)
          )
        )
        to.upsert(
          table,
          (isDeleted === null ? row : { ...row, isDeleted }) as never,
          { ...options, owner: to.appOwner }
        )
      }
    }
  })
}

const paidInCash = async (
  context: EetTestContext,
  amount = 25_000
): Promise<PaymentId> => {
  const paymentId = await createTestPayment(context, { amount })
  await settleInCash(context, paymentId)
  context.clock.advance(minute)
  return paymentId
}

/** Cash another device took for the payment while apart: its own transaction. */
const settleInCashApart = async (
  context: EetTestContext,
  evolu: Evolu,
  deviceId: DeviceId,
  paymentId: PaymentId,
  amount = 25_000
): Promise<void> => {
  await using run = testCreateRun({
    ...context.deps,
    evolu,
    evoluOwner: evolu.appOwner,
  })
  const accountTransactionId = await run.ok(
    createAccountTransaction({
      id: createRowId<"AccountTransaction">(),
      accountId: context.cashRegisterAccountId,
      kind: "cashRegister",
      amount: Integer(amount),
      currency: "CZK",
      occurredAt: TimestampMs(context.clock.date.now().getTime()),
      note: null,
      internalTransferGroupId: null,
      source: { deviceId, source: "manual" },
    })
  )
  await run.ok(
    claimManualReconciliation({ paymentId, accountTransactionId, deviceId })
  )
}

const paidWithLightning = async (
  context: EetTestContext,
  amount = 25_000
): Promise<PaymentId> => {
  await using run = testCreateRun(context.deps)
  const now = TimestampMs(context.clock.date.now().getTime())
  const sparkAccountId = await run.ok(
    createAccount({
      deviceId: null,
      name: NonEmptyString255("Spark wallet"),
      spark: { secret: SparkSecret("42373a7543db65ae0228ead6c9cbffcc") },
    })
  )
  const paymentId = await run.orThrow(
    createPayment({
      deviceId: context.deviceId,
      billId: null,
      tableId: null,
      amount: NonNegativeInteger(amount),
      currency: "CZK",
      tipAmount: NonNegativeInteger(0),
      canceledAt: null,
      expiresAt: null,
      spark: {
        accountId: sparkAccountId,
        amountSats: NonNegativeInteger(16_000),
        exchangeRate: PositiveNumber(1_550_000),
        exchangeRateSource: "yadio",
        exchangeRateFetchedAt: now,
        lightning: {
          lnInvoice: NonEmptyStringSchema.decode("lnbc1test"),
          lightningReceiveRequestId: null,
          paymentHash: null,
          paymentPreimage: null,
        },
      },
    })
  )
  const accountTransactionId = await run.ok(
    createAccountTransaction({
      accountId: sparkAccountId,
      amount: Integer(16_000),
      currency: "BTC",
      occurredAt: now,
      note: null,
      internalTransferGroupId: null,
      source: { deviceId: null, source: "auto" },
      spark: {
        sparkTransferId: NonEmptyStringSchema.decode(`transfer-${paymentId}`),
      },
    })
  )
  await run.ok(
    claimManualReconciliation({
      paymentId,
      accountTransactionId,
      deviceId: context.deviceId,
    })
  )
  context.clock.advance(minute)
  return paymentId
}

describe("closeNow", () => {
  test("the first press writes the opening with the closing", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps = on(context, device, context.deviceId)
    const paymentId = await paidInCash(context)

    const closingId = await pressOk(deps)

    expect(await closingsOf(context.deps.evolu)).toEqual([
      {
        id: closingId,
        kind: "closing",
        deviceId: context.deviceId,
        cutoffAt: context.clock.date.now().getTime(),
        content: expect.objectContaining({
          number: "Z-2026-0001",
          periodFrom: Date.parse("2026-05-31T22:00:00.000Z"),
          previousNumber: null,
          entryCount: 1,
          totals: [{ currency: "CZK", amount: 25_000 }],
          cashMovement: [{ currency: "CZK", amount: 25_000 }],
        }),
      },
      {
        id: expect.any(String),
        kind: "opening",
        deviceId: context.deviceId,
        cutoffAt: Date.parse("2026-05-31T22:00:00.000Z"),
        content: null,
      },
    ])
    expect(await entriesOf(context.deps.evolu, closingId)).toEqual([
      expect.objectContaining({
        movementKey: `sale:${paymentId}`,
        kind: "sale",
        content: expect.objectContaining({
          method: "cashRegister",
          amount: 25_000,
          goods: 25_000,
          late: false,
        }),
      }),
    ])
  })

  test("a start day after today is refused, and today is taken", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps = on(context, device, context.deviceId)
    await paidInCash(context)

    expect(await press(deps, { startDay: "2026-06-06" })).toMatchObject({
      ok: false,
      error: { type: "InvalidStartDay", startDay: "2026-06-06" },
    })
    expect(await press(deps, { startDay: "2026-06-05" })).toMatchObject({
      ok: true,
    })
    const [closing, opening] = await closingsOf(context.deps.evolu)
    expect(opening?.cutoffAt).toBe(Date.parse("2026-06-04T22:00:00.000Z"))
    expect(closing?.content?.entryCount).toBe(1)
  })

  test("a refund enters with its money below zero and the cash it took out", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps = on(context, device, context.deviceId)
    const paymentId = await paidInCash(context)
    await using run = testCreateRun(context.deps)
    await run.orThrow(
      refundPayment({
        paymentId,
        method: "cashRegister",
        deviceId: context.deviceId,
        amount: NonNegativeInteger(5_000),
      })
    )
    context.clock.advance(minute)

    const closingId = await pressOk(deps)

    const entries = await entriesOf(context.deps.evolu, closingId)
    expect(entries.map(({ kind, content }) => [kind, content?.amount])).toEqual(
      [
        ["sale", 25_000],
        ["refund", -5_000],
      ]
    )
    const [closing] = await closingsOf(context.deps.evolu)
    expect(closing?.content?.cashMovement).toEqual([
      { currency: "CZK", amount: 20_000 },
    ])
  })

  test("another device closes only when it takes closings over", async () => {
    await using context = await createEetTestContext()
    await using till = await createTestDeviceAccountDep()
    await using phone = await createTestDeviceAccountDep()
    const phoneId = createRowId<"Device">()
    await paidInCash(context)
    await pressOk(on(context, till, context.deviceId))
    await paidInCash(context)

    expect(await press(on(context, phone, phoneId))).toMatchObject({
      ok: false,
      error: {
        type: "ClosingDeviceIsAnother",
        closingDeviceId: context.deviceId,
      },
    })
    await pressOk(on(context, phone, phoneId), { override: true })

    const [latest] = await closingsOf(context.deps.evolu)
    expect(latest?.content).toMatchObject({
      number: "Z-2026-0002",
      previousNumber: "Z-2026-0001",
      takenOverFrom: { deviceId: context.deviceId },
      entryCount: 1,
    })
    expect(await press(on(context, till, context.deviceId))).toMatchObject({
      ok: false,
      error: { type: "ClosingDeviceIsAnother", closingDeviceId: phoneId },
    })
  })

  test("a movement two devices' closings took is corrected once by the closing device", async () => {
    await using context = await createEetTestContext()
    await using phoneEvolu = await createEvoluTest()
    await using till = await createTestDeviceAccountDep()
    await using phone = await createTestDeviceAccountDep()
    const phoneId = createRowId<"Device">()
    const tillEvolu = context.deps.evolu
    const paymentId = await paidInCash(context)
    await syncInto(tillEvolu, phoneEvolu.evolu)

    const tillClosing = await pressOk(on(context, till, context.deviceId))
    context.clock.advance(minute)
    const phoneClosing = await pressOk(
      on(context, phone, phoneId, phoneEvolu.evolu)
    )
    await syncInto(phoneEvolu.evolu, tillEvolu)
    context.clock.advance(minute)

    const phoneDeps = on(context, phone, phoneId)
    await using run = testCreateRun(phoneDeps)
    const preview = await run.ok(previewClosing())
    expect(preview.closingDeviceId).toBe(phoneId)
    expect(preview.doubleTakes).toEqual([
      {
        movementKey: `sale:${paymentId}`,
        keptBy: tillClosing,
        surplus: [
          expect.objectContaining({
            closingId: phoneClosing,
            corrected: false,
          }),
        ],
      },
    ])

    const correcting = await pressOk(phoneDeps)
    expect(await entriesOf(tillEvolu, correcting)).toEqual([
      expect.objectContaining({
        kind: "correction",
        correctsClosingId: phoneClosing,
        content: expect.objectContaining({ amount: -25_000, goods: -25_000 }),
      }),
    ])

    context.clock.advance(minute)
    const next = await pressOk(phoneDeps)
    expect(await entriesOf(tillEvolu, next)).toEqual([])
    const [nextClosing] = await closingsOf(tillEvolu)
    expect(nextClosing?.content?.number).toBe("Z-2026-0003")
  })

  test("a late first press on another device keeps the earlier opening and corrects nothing", async () => {
    await using context = await createEetTestContext()
    await using phoneEvolu = await createEvoluTest()
    await using till = await createTestDeviceAccountDep()
    await using phone = await createTestDeviceAccountDep()
    const phoneId = createRowId<"Device">()
    const tillEvolu = context.deps.evolu
    const paymentId = await paidInCash(context)
    const tillClosing = await pressOk(on(context, till, context.deviceId))

    // The phone joins two days later and presses before it synced anything.
    context.clock.advance(2 * day)
    await pressOk(on(context, phone, phoneId, phoneEvolu.evolu), {
      startDay: "2026-06-07",
    })
    await syncInto(phoneEvolu.evolu, tillEvolu)
    context.clock.advance(minute)

    const phoneDeps = on(context, phone, phoneId)
    await using run = testCreateRun(phoneDeps)
    const preview = await run.ok(previewClosing())
    expect(preview.opening).toMatchObject({
      cutoffAt: Date.parse("2026-05-31T22:00:00.000Z"),
      isNew: false,
    })
    expect(preview.doubleTakes).toEqual([])

    const next = await pressOk(phoneDeps)
    expect(await entriesOf(tillEvolu, next)).toEqual([])
    expect(await entriesOf(tillEvolu, tillClosing)).toEqual([
      expect.objectContaining({
        movementKey: `sale:${paymentId}`,
        content: expect.objectContaining({ amount: 25_000 }),
      }),
    ])
  })

  test("a sale two closings froze with different transactions keeps the keeper's and closes the other as extra money", async () => {
    await using context = await createEetTestContext()
    await using phoneEvolu = await createEvoluTest()
    await using till = await createTestDeviceAccountDep()
    await using phone = await createTestDeviceAccountDep()
    const phoneId = createRowId<"Device">()
    const tillEvolu = context.deps.evolu
    const paymentId = await createTestPayment(context, { amount: 25_000 })
    await syncInto(tillEvolu, phoneEvolu.evolu)

    // Paid in cash on both devices while apart, each its own transaction.
    await settleInCash(context, paymentId)
    await settleInCashApart(context, phoneEvolu.evolu, phoneId, paymentId)
    context.clock.advance(minute)
    const tillClosing = await pressOk(on(context, till, context.deviceId))
    context.clock.advance(minute)
    const phoneClosing = await pressOk(
      on(context, phone, phoneId, phoneEvolu.evolu)
    )
    await syncInto(phoneEvolu.evolu, tillEvolu)
    context.clock.advance(minute)

    const phoneDeps = on(context, phone, phoneId)
    const correcting = await pressOk(phoneDeps)
    context.clock.advance(minute)
    const next = await pressOk(phoneDeps)

    const [phoneSale] = await entriesOf(tillEvolu, phoneClosing)
    expect(await entriesOf(tillEvolu, correcting)).toEqual([
      expect.objectContaining({
        kind: "extraMoney",
        content: expect.objectContaining({
          amount: 25_000,
          parts: [
            expect.objectContaining({
              transactionId: phoneSale?.content?.parts[0]?.transactionId,
            }),
          ],
        }),
      }),
      expect.objectContaining({
        kind: "correction",
        correctsClosingId: phoneClosing,
        content: expect.objectContaining({ amount: -25_000 }),
      }),
    ])
    expect(await entriesOf(tillEvolu, next)).toEqual([])
    const all = await Promise.all(
      [tillClosing, phoneClosing, correcting, next].map((closingId) =>
        entriesOf(tillEvolu, closingId)
      )
    )
    expect(
      all
        .flat()
        .reduce((total, entry) => total + (entry.content?.amount ?? 0), 0)
    ).toBe(50_000)
  })

  test("extra money whose transaction the sale's keeper froze too is corrected out", async () => {
    await using context = await createEetTestContext()
    await using phoneEvolu = await createEvoluTest()
    await using till = await createTestDeviceAccountDep()
    await using phone = await createTestDeviceAccountDep()
    const phoneId = createRowId<"Device">()
    const tillEvolu = context.deps.evolu
    const paymentId = await createTestPayment(context, { amount: 25_000 })
    await syncInto(tillEvolu, phoneEvolu.evolu)

    await settleInCash(context, paymentId)
    await settleInCashApart(context, phoneEvolu.evolu, phoneId, paymentId)
    context.clock.advance(minute)
    const tillClosing = await pressOk(on(context, till, context.deviceId))
    context.clock.advance(minute)
    const phoneDeps = on(context, phone, phoneId, phoneEvolu.evolu)
    const phoneClosing = await pressOk(phoneDeps)

    // The till's cash reaches the phone before the till's closing does: the
    // phone's sale did not freeze it, so the phone closes it as extra money.
    await syncInto(tillEvolu, phoneEvolu.evolu, {}, ["closing", "closingEntry"])
    context.clock.advance(minute)
    const extraMoney = await pressOk(phoneDeps)
    expect(await entriesOf(phoneEvolu.evolu, extraMoney)).toEqual([
      expect.objectContaining({ kind: "extraMoney" }),
    ])

    await syncInto(tillEvolu, phoneEvolu.evolu)
    context.clock.advance(minute)
    const correcting = await pressOk(phoneDeps)
    expect(await entriesOf(phoneEvolu.evolu, correcting)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: "correction",
          correctsClosingId: phoneClosing,
        }),
        expect.objectContaining({
          kind: "correction",
          correctsClosingId: extraMoney,
        }),
        expect.objectContaining({ kind: "extraMoney" }),
      ])
    )
    context.clock.advance(minute)
    const next = await pressOk(phoneDeps)
    expect(await entriesOf(phoneEvolu.evolu, next)).toEqual([])

    const all = (
      await Promise.all(
        [tillClosing, phoneClosing, extraMoney, correcting, next].map(
          (closingId) => entriesOf(phoneEvolu.evolu, closingId)
        )
      )
    ).flat()
    expect(all).toHaveLength(6)
    const byTransaction = Map.groupBy(
      all.flatMap((entry) => entry.content?.parts ?? []),
      (part) => part.transactionId
    )
    expect(
      [...byTransaction.values()].map((parts) =>
        parts.reduce((total, part) => total + part.amount, 0)
      )
    ).toEqual([25_000, 25_000])
  })

  test("a sale waiting for its document is held back and enters the closing after it", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps = on(context, device, context.deviceId)
    await using run = testCreateRun(deps)
    await issueDocuments(run, { vatPayer: false })
    const paymentId = await paidInCash(context, 6_500)

    const first = await pressOk(deps)
    expect(await entriesOf(context.deps.evolu, first)).toEqual([])
    const [firstClosing] = await closingsOf(context.deps.evolu)
    expect(firstClosing?.content?.heldBack).toEqual([
      expect.objectContaining({
        movementKey: `sale:${paymentId}`,
        reason: "documentWaits",
        amount: 6_500,
      }),
    ])

    const documentId = await run.ok(issueTaxDocument(paymentId))
    expect(documentId).not.toBeNull()
    context.clock.advance(minute)
    const second = await pressOk(deps)

    expect(await entriesOf(context.deps.evolu, second)).toEqual([
      expect.objectContaining({
        movementKey: `sale:${paymentId}`,
        content: expect.objectContaining({
          amount: 6_500,
          late: true,
          documents: [{ id: documentId, number: expect.any(String) }],
        }),
      }),
    ])
  })

  test("a sale whose document staff has not decided on is held back, and enters from its lines once staff declines it", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps = on(context, device, context.deviceId)
    await using run = testCreateRun(deps)
    await issueDocuments(run, { vatPayer: false, documentPolicy: null })
    const paymentId = await paidInCash(context, 6_500)

    const first = await pressOk(deps)
    expect(await entriesOf(context.deps.evolu, first)).toEqual([])
    const [firstClosing] = await closingsOf(context.deps.evolu)
    expect(firstClosing?.content?.heldBack).toEqual([
      expect.objectContaining({
        movementKey: `sale:${paymentId}`,
        reason: "documentUndecided",
        amount: 6_500,
      }),
    ])

    await run.orThrow(answerDocumentQuestion({ paymentId, issue: "no" }))
    context.clock.advance(minute)
    const second = await pressOk(deps)

    expect(await entriesOf(context.deps.evolu, second)).toEqual([
      expect.objectContaining({
        movementKey: `sale:${paymentId}`,
        content: expect.objectContaining({
          amount: 6_500,
          goods: 6_500,
          late: true,
          documents: [],
        }),
      }),
    ])
  })

  test("a refund of only the money above the goods, with no corrective document, is booked outside the base", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps = on(context, device, context.deviceId)
    await using run = testCreateRun(deps)
    await issueDocuments(run, { vatPayer: false })
    // 65,60 Kč paid in cash rounds up to 66 Kč: 40 haléř above the goods.
    const paymentId = await paidInCash(context, 6_560)
    await run.ok(issueTaxDocument(paymentId))
    await run.orThrow(
      refundPayment({
        paymentId,
        method: "outside",
        deviceId: context.deviceId,
        amount: NonNegativeInteger(40),
      })
    )
    context.clock.advance(minute)

    const closingId = await pressOk(deps)
    const entries = await entriesOf(context.deps.evolu, closingId)
    expect(
      entries.find(({ kind }) => kind === "refund")?.content
    ).toMatchObject({
      amount: -40,
      goods: 0,
      overpayment: -40,
      vat: [],
      documents: [],
    })
  })

  test("the serial continues on the device and waits while its last closing has not synced back", async () => {
    await using context = await createEetTestContext()
    await using emptied = await createEvoluTest()
    await using device = await createTestDeviceAccountDep()
    await paidInCash(context)
    const first = await pressOk(on(context, device, context.deviceId))

    const afterReinstall = on(context, device, context.deviceId, emptied.evolu)
    expect(await press(afterReinstall)).toMatchObject({
      ok: false,
      error: { type: "LastClosingNotSynced", closingId: first },
    })

    await syncInto(context.deps.evolu, emptied.evolu)
    context.clock.advance(minute)
    await pressOk(afterReinstall)
    const [latest] = await closingsOf(emptied.evolu)
    expect(latest?.content?.number).toBe("Z-2026-0002")
  })

  test("the owner closes anyway when the last closing never syncs, on a serial never given", async () => {
    await using context = await createEetTestContext()
    await using emptied = await createEvoluTest()
    await using device = await createTestDeviceAccountDep()
    await paidInCash(context)
    await pressOk(on(context, device, context.deviceId))

    const afterReinstall = on(context, device, context.deviceId, emptied.evolu)
    expect(await press(afterReinstall)).toMatchObject({
      ok: false,
      error: { type: "LastClosingNotSynced" },
    })
    await pressOk(afterReinstall, { override: true })
    const [latest] = await closingsOf(emptied.evolu)
    expect(latest?.content?.number).toBe("Z-2026-0002")

    context.clock.advance(minute)
    await pressOk(afterReinstall)
    const [next] = await closingsOf(emptied.evolu)
    expect(next?.content?.number).toBe("Z-2026-0003")
  })

  test("refuses a closing whose id a row still syncing holds", async () => {
    await using context = await createEetTestContext()
    await using halfSynced = await createEvoluTest()
    await using device = await createTestDeviceAccountDep()
    await using reinstalled = await createTestDeviceAccountDep()
    await paidInCash(context)
    const first = await pressOk(on(context, device, context.deviceId))
    await syncInto(context.deps.evolu, halfSynced.evolu, {
      closing: ["year", "serial"],
    })

    expect(
      await press(
        on(context, reinstalled, context.deviceId, halfSynced.evolu),
        { override: true }
      )
    ).toMatchObject({
      ok: false,
      error: { type: "ClosingIdTaken", closingId: first },
    })
  })

  test("the owner's deposit for bitcoin stays owed until confirmed and is carried", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps = on(context, device, context.deviceId)
    await using run = testCreateRun(deps)
    await run.ok(setClosingBitcoinOwner("owner"))
    await paidWithLightning(context)

    await pressOk(deps)
    const [owed] = await closingsOf(context.deps.evolu)
    expect(owed?.content).toMatchObject({
      bitcoinOwner: "owner",
      ownerDeposits: [
        { currency: "CZK", bitcoin: 25_000, carried: 0, confirmed: false },
      ],
      cashMovement: [],
    })

    await paidInCash(context, 10_000)
    await pressOk(deps, { ownerDepositConfirmed: true })
    const [confirmed] = await closingsOf(context.deps.evolu)
    expect(confirmed?.content).toMatchObject({
      ownerDeposits: [
        { currency: "CZK", bitcoin: 0, carried: 25_000, confirmed: true },
      ],
      cashMovement: [{ currency: "CZK", amount: 35_000 }],
    })

    await paidInCash(context, 10_000)
    await pressOk(deps)
    const [settled] = await closingsOf(context.deps.evolu)
    expect(settled?.content?.ownerDeposits).toEqual([])
  })
})

/** The closing each of a payment's rows names (closing/0009). */
const hintsOf = async (evolu: Evolu, paymentId: PaymentId) => {
  const [[payment], claims, refunds] = await Promise.all([
    evolu.loadQuery(
      createQuery((db) =>
        db.selectFrom("payment").select("closingId").where("id", "=", paymentId)
      )
    ),
    evolu.loadQuery(
      createQuery((db) =>
        db
          .selectFrom("reconciliationClaim")
          .select(["id", "closingId"])
          .where("paymentId", "=", paymentId)
      )
    ),
    evolu.loadQuery(
      createQuery((db) =>
        db
          .selectFrom("refund")
          .select("closingId")
          .where("paymentId", "=", paymentId)
      )
    ),
  ])
  return {
    payment: payment?.closingId ?? null,
    claims: claims.map((claim) => claim.closingId),
    refunds: refunds.map((refund) => refund.closingId),
    claimIds: claims.map((claim) => claim.id),
  }
}

const previewOn = async (deps: ClosingDeps) => {
  await using run = testCreateRun(deps)
  return await run.ok(previewClosing())
}

describe("what is not closed yet (closing/0009)", () => {
  test("the press names its closing on the payment, the claims and the refunds it took", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps = on(context, device, context.deviceId)
    const paymentId = await paidInCash(context)
    await using run = testCreateRun(context.deps)
    await run.orThrow(
      refundPayment({
        paymentId,
        method: "cashRegister",
        deviceId: context.deviceId,
        amount: NonNegativeInteger(5_000),
      })
    )
    context.clock.advance(minute)

    const closingId = await pressOk(deps)

    expect(await hintsOf(context.deps.evolu, paymentId)).toMatchObject({
      payment: closingId,
      claims: [closingId],
      refunds: [closingId],
    })
    const next = await previewOn(deps)
    expect(next.movements).toEqual([])
    expect(next.reads.open).toEqual([])
  })

  test("a hint whose closing is missing or not whole leaves its movement to be read", async () => {
    await using context = await createEetTestContext()
    await using phoneEvolu = await createEvoluTest()
    await using till = await createTestDeviceAccountDep()
    await using phone = await createTestDeviceAccountDep()
    const phoneId = createRowId<"Device">()
    const tillEvolu = context.deps.evolu
    const paymentId = await paidInCash(context)
    const tillClosing = await pressOk(on(context, till, context.deviceId))
    const phoneDeps = on(context, phone, phoneId, phoneEvolu.evolu)
    const sale = `sale:${paymentId}`
    const unclosedOn = async () =>
      (await previewOn(phoneDeps)).movements.map(
        ({ movementKey, flagged }) => ({
          movementKey,
          flagged,
        })
      )

    // The hints synced, the closing and its entries not: the closing is
    // missing, so what names it is read and nothing holds it here.
    await syncInto(tillEvolu, phoneEvolu.evolu, {}, ["closing", "closingEntry"])
    expect((await previewOn(phoneDeps)).reads.open).toEqual([tillClosing])
    expect(await unclosedOn()).toEqual([
      { movementKey: sale, flagged: tillClosing },
    ])

    // The closing synced without its entry: not whole, still read.
    await syncInto(tillEvolu, phoneEvolu.evolu, {}, ["closingEntry"])
    expect((await previewOn(phoneDeps)).reads.open).toEqual([tillClosing])
    expect(await unclosedOn()).toEqual([
      { movementKey: sale, flagged: tillClosing },
    ])

    await syncInto(tillEvolu, phoneEvolu.evolu)
    const synced = await previewOn(phoneDeps)
    expect(synced.reads.open).toEqual([])
    expect(synced.movements).toEqual([])
  })

  test("an entry whose closing has not synced holds its movement, and its closing is read as missing", async () => {
    await using context = await createEetTestContext()
    await using phoneEvolu = await createEvoluTest()
    await using till = await createTestDeviceAccountDep()
    await using phone = await createTestDeviceAccountDep()
    const phoneId = createRowId<"Device">()
    await paidInCash(context)
    const tillClosing = await pressOk(on(context, till, context.deviceId))

    await syncInto(context.deps.evolu, phoneEvolu.evolu, {}, ["closing"])
    const preview = await previewOn(
      on(context, phone, phoneId, phoneEvolu.evolu)
    )
    expect(preview.reads).toMatchObject({
      open: [tillClosing],
      unverified: [tillClosing],
    })
    expect(preview.movements).toEqual([])
    expect(preview.verifiable).toEqual([])
  })

  test("a closing verified here is checked again when another closing of its movement syncs in", async () => {
    await using context = await createEetTestContext()
    await using phoneEvolu = await createEvoluTest()
    await using till = await createTestDeviceAccountDep()
    await using phone = await createTestDeviceAccountDep()
    const phoneId = createRowId<"Device">()
    const tillEvolu = context.deps.evolu
    const paymentId = await paidInCash(context)
    await syncInto(tillEvolu, phoneEvolu.evolu)

    const tillDeps = on(context, till, context.deviceId)
    const tillClosing = await pressOk(tillDeps)
    expect((await previewOn(tillDeps)).verifiable).toEqual([tillClosing])
    expect((await previewOn(tillDeps)).reads.unverified).toEqual([])

    context.clock.advance(minute)
    const phoneClosing = await pressOk(
      on(context, phone, phoneId, phoneEvolu.evolu)
    )
    await syncInto(phoneEvolu.evolu, tillEvolu)
    context.clock.advance(minute)

    const twice = await previewOn(tillDeps)
    expect(twice.reads.unverified).toEqual([phoneClosing])
    expect(twice.doubleTakes).toEqual([
      {
        movementKey: `sale:${paymentId}`,
        keptBy: tillClosing,
        surplus: [
          expect.objectContaining({
            closingId: phoneClosing,
            corrected: false,
          }),
        ],
      },
    ])
    expect(twice.verifiable).toEqual([])

    const correcting = await pressOk(on(context, phone, phoneId))
    context.clock.advance(minute)
    expect((await previewOn(tillDeps)).verifiable.toSorted()).toEqual(
      [phoneClosing, correcting].toSorted()
    )
    const settled = await previewOn(tillDeps)
    expect(settled.reads.unverified).toEqual([])
    expect(settled.doubleTakes).toEqual([])
    const [phoneRow] = (await tillEvolu.loadQuery(closingsQuery)).filter(
      (closing) => closing.id === phoneClosing
    )
    expect(phoneRow?.corrected).toBe(1)
  })

  test("a device verifies its closings in one pass, reading only the payments that could hold a double take", async () => {
    await using context = await createEetTestContext()
    await using phoneEvolu = await createEvoluTest()
    await using till = await createTestDeviceAccountDep()
    await using phone = await createTestDeviceAccountDep()
    await using office = await createTestDeviceAccountDep()
    const phoneId = createRowId<"Device">()
    const tillEvolu = context.deps.evolu
    const twice = await paidInCash(context)
    await syncInto(tillEvolu, phoneEvolu.evolu)
    const tillDeps = on(context, till, context.deviceId)
    const tillClosing = await pressOk(tillDeps)
    const phoneClosing = await pressOk(
      on(context, phone, phoneId, phoneEvolu.evolu)
    )
    await paidInCash(context)
    const laterClosing = await pressOk(tillDeps)
    await syncInto(phoneEvolu.evolu, tillEvolu)
    context.clock.advance(minute)

    // A device that verified nothing yet.
    await using officeEvolu = await createEvoluTest()
    await syncInto(tillEvolu, officeEvolu.evolu)
    const officeDeps = on(
      context,
      office,
      createRowId<"Device">(),
      officeEvolu.evolu
    )
    const first = await previewOn(officeDeps)
    expect(first.reads.unverified.toSorted()).toEqual(
      [tillClosing, phoneClosing, laterClosing].toSorted()
    )
    expect(first.verifiable).toEqual([laterClosing])
    const read = await officeEvolu.evolu.loadQuery(
      paymentMovementsQuery(first.reads)
    )
    expect(read.map(({ id }) => id)).toEqual([twice])
    const doubleTakeEntries = await officeEvolu.evolu.loadQuery(
      doubleTakeEntriesQuery(first.reads.unverified)
    )
    expect(doubleTakeEntries.map(({ paymentId }) => paymentId)).toEqual([
      twice,
      twice,
    ])
    const next = await previewOn(officeDeps)
    expect(next.reads.unverified.toSorted()).toEqual(
      [tillClosing, phoneClosing].toSorted()
    )
    expect(next.doubleTakes).toEqual([
      expect.objectContaining({ movementKey: `sale:${twice}` }),
    ])
  })

  test("verified marks go with the app database, so an account added again checks a double take whose closings sync back in any order", async () => {
    await using context = await createEetTestContext()
    await using phoneEvolu = await createEvoluTest()
    await using till = await createTestDeviceAccountDep()
    await using phone = await createTestDeviceAccountDep()
    const phoneId = createRowId<"Device">()
    const tillEvolu = context.deps.evolu
    const paymentId = await paidInCash(context)
    await syncInto(tillEvolu, phoneEvolu.evolu)
    const tillDeps = on(context, till, context.deviceId)
    const tillClosing = await pressOk(tillDeps)
    await previewOn(tillDeps)
    expect((await previewOn(tillDeps)).reads.unverified).toEqual([])

    // The phone took the same sale while apart.
    context.clock.advance(minute)
    const phoneClosing = await pressOk(
      on(context, phone, phoneId, phoneEvolu.evolu)
    )

    // The till's account removed and added again: a new app database, the
    // same device database. The phone's rows sync back first.
    await using readded = await createEvoluTest()
    const readdedDeps = on(context, till, context.deviceId, readded.evolu)
    await syncInto(phoneEvolu.evolu, readded.evolu)
    expect((await previewOn(readdedDeps)).verifiable).toEqual([phoneClosing])
    await syncInto(tillEvolu, readded.evolu)
    context.clock.advance(minute)

    const after = await previewOn(readdedDeps)
    expect(after.reads.unverified).toEqual([tillClosing])
    expect(after.doubleTakes).toEqual([
      expect.objectContaining({
        movementKey: `sale:${paymentId}`,
        keptBy: tillClosing,
      }),
    ])
  })

  test("a closing that is not whole keeps back only its own verification, and is checked once its entries arrive", async () => {
    await using context = await createEetTestContext()
    await using phoneEvolu = await createEvoluTest()
    await using till = await createTestDeviceAccountDep()
    await using phone = await createTestDeviceAccountDep()
    const phoneId = createRowId<"Device">()
    const tillEvolu = context.deps.evolu
    const paymentId = await paidInCash(context)
    await syncInto(tillEvolu, phoneEvolu.evolu)
    const tillDeps = on(context, till, context.deviceId)
    const tillClosing = await pressOk(tillDeps)
    context.clock.advance(minute)
    const phoneClosing = await pressOk(
      on(context, phone, phoneId, phoneEvolu.evolu)
    )

    // The phone's closing synced, its entry not yet.
    await syncInto(phoneEvolu.evolu, tillEvolu, {}, ["closingEntry"])
    const partial = await previewOn(tillDeps)
    expect(partial.reads.open).toEqual([phoneClosing])
    expect(partial.verifiable).toEqual([tillClosing])

    await syncInto(phoneEvolu.evolu, tillEvolu)
    context.clock.advance(minute)
    const whole = await previewOn(tillDeps)
    expect(whole.reads.unverified).toEqual([phoneClosing])
    expect(whole.verifiable).toEqual([])
    expect(whole.doubleTakes).toEqual([
      expect.objectContaining({
        movementKey: `sale:${paymentId}`,
        keptBy: tillClosing,
        surplus: [expect.objectContaining({ closingId: phoneClosing })],
      }),
    ])
  })

  test("a row whose movement an entry holds but that names no closing is named by the next press, which takes nothing twice", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps = on(context, device, context.deviceId)
    const evolu = context.deps.evolu
    const paymentId = await paidInCash(context)
    const closingId = await pressOk(deps)

    // The payment's hint cleared, and a second claim of its transaction (an
    // automatic one beside the hand-made) synced in after the press.
    const [claim] = await evolu.loadQuery(
      createQuery((db) =>
        db
          .selectFrom("reconciliationClaim")
          .select("accountTransactionId")
          .where("paymentId", "=", paymentId)
      )
    )
    await runMutationWithCompletion((options) => {
      evolu.update(
        "payment",
        { id: paymentId, closingId: null },
        { ...options, owner: evolu.appOwner }
      )
      if (claim?.accountTransactionId !== null && claim !== undefined) {
        evolu.insert(
          "reconciliationClaim",
          {
            deviceId: null,
            paymentId,
            accountTransactionId: claim.accountTransactionId,
            source: "auto",
            claimedAt: TimestampMs(context.clock.date.now().getTime()),
          },
          { ...options, owner: evolu.appOwner }
        )
      }
    })
    context.clock.advance(minute)

    const preview = await previewOn(deps)
    expect(preview.movements).toEqual([])
    expect(preview.lateHints.map(({ table }) => table).toSorted()).toEqual([
      "payment",
      "reconciliationClaim",
    ])
    const next = await pressOk(deps)
    expect(await entriesOf(evolu, next)).toEqual([])
    expect(await hintsOf(evolu, paymentId)).toMatchObject({
      payment: closingId,
      claims: [closingId, closingId],
    })
    const after = await previewOn(deps)
    expect(after.lateHints).toEqual([])
    expect(await evolu.loadQuery(paymentMovementsQuery(after.reads))).toEqual(
      []
    )
  })

  test("the preview, a payment's own preview and the press take the same movements", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps = on(context, device, context.deviceId)
    const evolu = context.deps.evolu
    await paidInCash(context)
    await pressOk(deps)
    const paid = await paidInCash(context)
    await using run = testCreateRun(deps)
    await run.orThrow(
      refundPayment({
        paymentId: paid,
        method: "cashRegister",
        deviceId: context.deviceId,
        amount: NonNegativeInteger(5_000),
      })
    )
    const underpaid = await createTestPayment(context, { amount: 25_000 })
    await settleInCashApart(context, evolu, context.deviceId, underpaid, 10_000)
    context.clock.advance(minute)

    const preview = await previewOn(deps)
    const byKey = (a: { movementKey: string }, b: { movementKey: string }) =>
      a.movementKey.localeCompare(b.movementKey)
    // A payment's closing line reads its sale, which its own preview plans
    // as the whole preview does.
    for (const paymentId of [paid, underpaid]) {
      const own = await run.ok(previewPaymentClosing(paymentId))
      const isSale = (movement: { kind: string; paymentId: string }) =>
        movement.kind === "sale" && movement.paymentId === paymentId
      expect(own.entries.filter(isSale)).toEqual(preview.entries.filter(isSale))
      expect(own.heldBack.filter(isSale)).toEqual(
        preview.heldBack.filter(isSale)
      )
    }

    const closingId = await pressOk(deps)
    expect(closingId).toBe(preview.closingId)
    // Through JSON, as the press stores the content: a refund's -0 tax reads 0.
    expect((await entriesOf(evolu, closingId)).toSorted(byKey)).toEqual(
      JSON.parse(
        JSON.stringify(
          preview.entries
            .map(({ movementKey, kind, correctsClosingId, content }) => ({
              movementKey,
              kind,
              correctsClosingId,
              content,
            }))
            .toSorted(byKey)
        )
      )
    )
    expect(
      (await closingsOf(evolu)).find((closing) => closing.id === closingId)
        ?.content?.heldBack
    ).toEqual(preview.heldBack)
    expect(preview.entries.map(({ kind }) => kind).toSorted()).toEqual([
      "refund",
      "sale",
    ])
    expect(preview.heldBack.map(({ reason }) => reason)).toEqual(["underpaid"])
  })

  test("a preview whose closings another preview marked verified first still resolves", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps = on(context, device, context.deviceId)
    await paidInCash(context)
    const closingId = await pressOk(deps)
    context.clock.advance(minute)

    // Another preview (the press page's, the export's) marks the closing
    // between this preview's screen read and its verification read, which
    // then finds nothing left to mark. A hang fails the test by timeout.
    let marked = false
    const racing = new Proxy(deps.evolu, {
      get: (target, key) =>
        key !== "loadQuery"
          ? Reflect.get(target, key)
          : async (query: Parameters<Evolu["loadQuery"]>[0]) => {
              if (!marked && String(query).includes('"verify"')) {
                marked = true
                await runMutationWithCompletion((options) => {
                  target.upsert(
                    "_closingVerified",
                    { id: closingId },
                    { ...options, owner: target.appOwner }
                  )
                })
              }
              return await target.loadQuery(query)
            },
    })
    await previewOn({ ...deps, evolu: racing })
    expect(marked).toBe(true)
  })
})

describe("unresolved money (closing/0010)", () => {
  test("an underpaid payment's money is held back and listed, its refund with it, until all of it came back", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps = on(context, device, context.deviceId)
    const evolu = context.deps.evolu
    const paymentId = await createTestPayment(context, { amount: 25_000 })
    await settleInCashApart(context, evolu, context.deviceId, paymentId, 10_000)
    context.clock.advance(minute)
    const sale = `sale:${paymentId}`

    const first = await pressOk(deps)
    expect(await entriesOf(evolu, first)).toEqual([])
    const [firstClosing] = await closingsOf(evolu)
    expect(firstClosing?.content?.heldBack).toEqual([
      expect.objectContaining({
        movementKey: sale,
        kind: "sale",
        paymentId,
        reason: "underpaid",
        amount: 10_000,
      }),
    ])
    await using run = testCreateRun(deps)
    expect(
      derivePaymentClosingState({
        paymentId,
        entries: [],
        plan: await run.ok(previewPaymentClosing(paymentId)),
      })
    ).toEqual({ type: "unclosed", reason: "underpaid" })

    // Part of the money back: the refund waits with the money, no refund
    // below zero without the money it returns.
    await run.orThrow(
      refundPayment({
        paymentId,
        method: "cashRegister",
        deviceId: context.deviceId,
        amount: NonNegativeInteger(4_000),
      })
    )
    context.clock.advance(minute)
    const second = await pressOk(deps)
    expect(await entriesOf(evolu, second)).toEqual([])
    const [secondClosing] = await closingsOf(evolu)
    expect(
      secondClosing?.content?.heldBack.map(({ kind, reason, amount }) => ({
        kind,
        reason,
        amount,
      }))
    ).toEqual([
      { kind: "sale", reason: "underpaid", amount: 10_000 },
      { kind: "refund", reason: "underpaid", amount: -4_000 },
    ])

    // The rest back: the money and its refunds close together, no goods.
    await run.orThrow(
      refundPayment({
        paymentId,
        method: "cashRegister",
        deviceId: context.deviceId,
        amount: NonNegativeInteger(6_000),
      })
    )
    context.clock.advance(minute)
    const third = await pressOk(deps)
    const entries = await entriesOf(evolu, third)
    expect(
      entries.map(({ kind, content }) => ({
        kind,
        amount: content?.amount,
        goods: content?.goods,
        vat: content?.vat,
      }))
    ).toEqual([
      { kind: "extraMoney", amount: 10_000, goods: 0, vat: [] },
      { kind: "refund", amount: -4_000, goods: 0, vat: [] },
      { kind: "refund", amount: -6_000, goods: 0, vat: [] },
    ])
    const [thirdClosing] = await closingsOf(evolu)
    expect(thirdClosing?.content?.heldBack).toEqual([])
    expect((await previewOn(deps)).movements).toEqual([])
  })

  test("money booked once all of it came back stays out of what is held back when more comes", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps = on(context, device, context.deviceId)
    const evolu = context.deps.evolu
    const paymentId = await createTestPayment(context, { amount: 25_000 })
    await settleInCashApart(context, evolu, context.deviceId, paymentId, 10_000)
    context.clock.advance(minute)
    await using run = testCreateRun(deps)
    await run.orThrow(
      refundPayment({
        paymentId,
        method: "cashRegister",
        deviceId: context.deviceId,
        amount: NonNegativeInteger(10_000),
      })
    )
    context.clock.advance(minute)
    const first = await pressOk(deps)
    const stateOf = async () =>
      derivePaymentClosingState({
        paymentId,
        entries: await evolu.loadQuery(closingEntriesOfPaymentQuery(paymentId)),
        plan: await run.ok(previewPaymentClosing(paymentId)),
      })
    expect(await stateOf()).toEqual({
      type: "returned",
      closings: [{ closingId: first, number: "Z-2026-0001" }],
    })

    // More comes, still short of the amount: only it is held back.
    await settleInCashApart(context, evolu, context.deviceId, paymentId, 5_000)
    context.clock.advance(minute)
    const plan = await previewOn(deps)
    expect(
      plan.heldBack.map(({ kind, reason, amount }) => ({
        kind,
        reason,
        amount,
      }))
    ).toEqual([{ kind: "sale", reason: "underpaid", amount: 5_000 }])
    expect(plan.verifiable).toEqual([first])
    expect(await stateOf()).toEqual({ type: "unclosed", reason: "underpaid" })
  })

  test("money that came to a canceled payment is held back and listed", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps = on(context, device, context.deviceId)
    const evolu = context.deps.evolu
    const paymentId = await createTestPayment(context, { amount: 25_000 })
    await using run = testCreateRun(deps)
    await run.orThrow(cancelPayment(paymentId))
    await settleInCashApart(context, evolu, context.deviceId, paymentId)
    context.clock.advance(minute)

    const closingId = await pressOk(deps)
    expect(await entriesOf(evolu, closingId)).toEqual([])
    const [closing] = await closingsOf(evolu)
    expect(closing?.content?.heldBack).toEqual([
      expect.objectContaining({
        movementKey: `sale:${paymentId}`,
        reason: "canceledWithMoney",
        amount: 25_000,
      }),
    ])
  })
})
