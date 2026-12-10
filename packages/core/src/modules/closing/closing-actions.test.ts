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
import { createPayment } from "../payment/payment-actions.ts"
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
import { issueTaxDocument } from "../tax-document/tax-document-actions.ts"
import {
  type ClosingDeps,
  closeNow,
  previewClosing,
  setClosingBitcoinOwner,
} from "./closing-actions.ts"
import { closingEntriesQuery, closingsQuery } from "./closing-queries.ts"
import type { ClosingId } from "./closing-types.ts"
import { readClosingContent, readClosingEntryContent } from "./closing-utils.ts"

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

const tables = Object.keys(AppSchema) as ReadonlyArray<keyof typeof AppSchema>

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
  paymentId: PaymentId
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
      amount: Integer(25_000),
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
