import { sqliteQueryStringToSqliteQuery, testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"

import { createTestAppEvolu } from "../../evolu/client.ts"
import { createQuery } from "../../evolu/schema.ts"
import { setupRunWithEvoluDeps } from "../../runtime/node-evolu.ts"
import { switchDocumentsOff } from "../legal-entity/legal-entity-actions.ts"
import { saveMethodPolicy } from "../method-policy/method-policy-actions.ts"
import {
  createRowId,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import { NonNegativeInteger, TimestampMs } from "../shared/schema.ts"
import {
  createEetReversal,
  createEetSale,
  deliverEetReversal,
  deliverEetSale,
  disableEet,
} from "./eet-actions.ts"
import {
  eetCreationTriggerQuery,
  eetPaymentsToReportQuery,
  eetReportsPageQuery,
  eetReversalByRefundIdQuery,
  eetReversalsByPaymentIdQuery,
  eetReversalsToDeliverQuery,
  eetSaleByIdQuery,
  eetSalesToDeliverQuery,
  unconfirmedEetReversalsQuery,
  unconfirmedEetSalesQuery,
} from "./eet-queries.ts"
import {
  answerDocument,
  configureEet,
  createEetTestContext,
  createTestPayment,
  type EetTestContext,
  settleByTransfer,
  settleInCash,
} from "./eet-test-fixtures.ts"

const createSale = async (
  context: EetTestContext,
  {
    currency = "CZK",
    deviceId = context.deviceId,
  }: {
    readonly currency?: "CZK" | "EUR"
    readonly deviceId?: EetTestContext["deviceId"]
  } = {}
) => {
  await using run = testCreateRun(context.deps)
  const saleId = await run.ok(
    createEetSale({
      payment: {
        id: createRowId<"Payment">(),
        billId: null,
        amount: NonNegativeInteger(25_000),
        tipAmount: NonNegativeInteger(0),
        cashReceivedAmount: null,
        currency,
        method: "cashRegister",
        firstClaimedAt: TimestampMs(context.clock.date.now().getTime()),
        firstClaimTransactionId: createRowId<"AccountTransaction">(),
        firstSettlementValue: NonNegativeInteger(25_000),
      },
      deviceId,
      documentNumber: "2026-A-000001",
    })
  )
  if (saleId === null) throw new Error("Expected a created sale.")
  return saleId
}

describe("eetPaymentsToReportQuery", () => {
  test("lists settled payments of every device since EET was enabled", async () => {
    await using context = await createEetTestContext({ documents: {} })
    const before = await createTestPayment(context)
    await settleInCash(context, before)
    context.clock.advance(1_000)
    await configureEet(context)
    context.clock.advance(1_000)
    const settled = await createTestPayment(context, { tipAmount: 2_000 })
    await settleInCash(context, settled, { receivedAmount: 26_000 })
    const unsettled = await createTestPayment(context)
    const phoneDeviceId = createRowId<"Device">()
    const takenOnPhone = await createTestPayment(context, {
      deviceId: phoneDeviceId,
    })
    await settleInCash(context, takenOnPhone)

    const rows = await context.deps.evolu.loadQuery(eetPaymentsToReportQuery)

    expect(rows).toHaveLength(2)
    expect(rows).toEqual(
      expect.arrayContaining([
        {
          id: settled,
          billId: null,
          amount: 25_000,
          tipAmount: 2_000,
          currency: "CZK",
          canceledAt: null,
          confirmedPaidAt: null,
          claims: [expect.objectContaining({ kind: "cashRegister" })],
          inputJson: null,
          hasDocument: 0,
          documentNumber: null,
          paymentDeviceId: context.deviceId,
          cashReceivedAmount: 26_000,
          enabledAt: context.clock.date.now().getTime() - 1_000,
          firstClaimedAt: context.clock.date.now().getTime(),
          firstClaimDeviceId: context.deviceId,
          method: "cashRegister",
          firstClaimTransactionId: expect.any(String),
          firstClaimAmount: 25_000,
          firstClaimCurrency: "CZK",
          paymentAmountSats: null,
        },
        expect.objectContaining({
          id: takenOnPhone,
          paymentDeviceId: phoneDeviceId,
          firstClaimDeviceId: context.deviceId,
        }),
      ])
    )
    expect(rows.map(({ id }) => id)).not.toContain(unsettled)
  })

  test("drops a payment once its sale record exists", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId)
    const [row] = await context.deps.evolu.loadQuery(eetPaymentsToReportQuery)
    if (row === undefined) throw new Error("Expected a payment to report.")
    await using run = testCreateRun(context.deps)

    await run.ok(
      createEetSale({
        payment: { ...row, firstSettlementValue: row.amount },
        deviceId: context.deviceId,
        documentNumber: "2026-A-000001",
      })
    )

    await expect
      .poll(() => context.deps.evolu.loadQuery(eetPaymentsToReportQuery))
      .toEqual([])
  })
})

describe("eetSalesToDeliverQuery and unconfirmedEetSalesQuery", () => {
  test("separate what may still be sent from what staff must see", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    const pending = await createSale(context)
    const confirmed = await createSale(context)
    const rejected = await createSale(context)
    const unsupported = await createSale(context, { currency: "EUR" })
    const otherDeviceId = createRowId<"Device">()
    const otherDevice = await createSale(context, { deviceId: otherDeviceId })
    await using run = testCreateRun(context.deps)
    await run.orThrow(
      deliverEetSale({ id: confirmed, deviceId: context.deviceId })
    )
    context.responder.answerNext({ type: "error", code: 4, message: "Refused" })
    await run.orThrow(
      deliverEetSale({ id: rejected, deviceId: context.deviceId })
    )

    await expect
      .poll(async () =>
        (await context.deps.evolu.loadQuery(eetSalesToDeliverQuery)).map(
          ({ id, deviceId }) => ({ id, deviceId })
        )
      )
      .toEqual([
        { id: pending, deviceId: context.deviceId },
        { id: otherDevice, deviceId: otherDeviceId },
      ])
    const unconfirmed = await context.deps.evolu.loadQuery(
      unconfirmedEetSalesQuery
    )
    expect(new Set(unconfirmed.map(({ id }) => id))).toEqual(
      new Set([pending, rejected, unsupported, otherDevice])
    )
  })
})

describe("what still waits for EET (eet/0029)", () => {
  test("is read from the unconfirmed ones by an index, never walking the confirmed history", async () => {
    await using setup = await setupRunWithEvoluDeps("memory")
    await using evolu = await setup.run.ok(createTestAppEvolu())
    await evolu.loadQuery(unconfirmedEetSalesQuery) // creates the schema
    const planOf = (query: unknown) => {
      const parsed = sqliteQueryStringToSqliteQuery(query as never)
      return setup.sqlite
        .exec({ ...parsed, sql: `explain query plan ${parsed.sql}` as never })
        .rows.map((row) => String(row.detail))
        .filter((detail) => /^(SCAN|SEARCH) eet(Sale|Reversal) /.test(detail))
    }

    expect(planOf(unconfirmedEetSalesQuery)).toEqual([
      "SEARCH eetSale USING INDEX eetSale_confirmedAt_saleAt (confirmedAt=? AND saleAt>?)",
    ])
    expect(planOf(eetSalesToDeliverQuery)).toEqual([
      "SEARCH eetSale USING INDEX eetSale_confirmedAt_saleAt (confirmedAt=? AND saleAt>?)",
    ])
    expect(planOf(unconfirmedEetReversalsQuery)).toEqual([
      "SEARCH eetReversal USING INDEX eetReversal_confirmedAt_saleAt (confirmedAt=? AND saleAt>?)",
      "SEARCH eetSale USING INDEX eetSale_paymentId (paymentId=?)",
    ])
    expect(planOf(eetReversalsToDeliverQuery)).toEqual([
      "SEARCH eetReversal USING INDEX eetReversal_confirmedAt_saleAt (confirmedAt=? AND saleAt>?)",
      "SEARCH eetSale USING INDEX eetSale_paymentId (paymentId=?)",
      "SEARCH eetSale USING INDEX eetSale_paymentId (paymentId=?)",
    ])
  })

  test("names a confirmed sale on it, and one confirmed without the name stays confirmed", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    const confirmed = await createSale(context)
    const unnamed = await createSale(context)
    await using run = testCreateRun(context.deps)
    for (const id of [confirmed, unnamed]) {
      await run.orThrow(deliverEetSale({ id, deviceId: context.deviceId }))
    }
    // As a sale confirmed before the hints, or by an older version.
    await runMutationWithCompletion((options) =>
      context.deps.evolu.update(
        "eetSale",
        { id: unnamed, confirmedAt: null },
        { ...options, owner: context.deps.evoluOwner }
      )
    )
    const hints = createQuery((db) =>
      db.selectFrom("eetSale").select(["id", "confirmedAt"])
    )

    const rows = await context.deps.evolu.loadQuery(hints)
    expect(rows.find(({ id }) => id === confirmed)?.confirmedAt).not.toBeNull()
    expect(rows.find(({ id }) => id === unnamed)?.confirmedAt).toBeNull()
    expect(
      await context.deps.evolu.loadQuery(unconfirmedEetSalesQuery)
    ).toEqual([])
    expect(await context.deps.evolu.loadQuery(eetSalesToDeliverQuery)).toEqual(
      []
    )
  })
})

describe("unconfirmedEetReversalsQuery", () => {
  test("lists a reversal until it is confirmed, also one never sent", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    const saleId = await createSale(context)
    await using run = testCreateRun(context.deps)
    await run.orThrow(
      deliverEetSale({ id: saleId, deviceId: context.deviceId })
    )
    const [sale] = await context.deps.evolu.loadQuery(eetSaleByIdQuery(saleId))
    if (sale === undefined) throw new Error("Expected a created sale.")
    const reverse = async () => {
      const reversalId = await run.ok(
        createEetReversal({
          refund: {
            id: createRowId<"Refund">(),
            paymentId: sale.paymentId,
            amount: NonNegativeInteger(5_000),
            cashHandedAmount: null,
            isTip: null,
            refundedAt: TimestampMs(context.clock.date.now().getTime()),
            saleId,
          },
          deviceId: context.deviceId,
          sequenceNumber: "2026-A-000002",
        })
      )
      if (reversalId === null) throw new Error("Expected a reversal.")
      return reversalId
    }
    const pending = await reverse()
    const confirmed = await reverse()

    await run.orThrow(
      deliverEetReversal({ id: confirmed, deviceId: context.deviceId })
    )
    await run.ok(disableEet())
    context.clock.advance(1_000)
    const neverSent = await reverse()

    expect(
      (await context.deps.evolu.loadQuery(unconfirmedEetReversalsQuery)).map(
        ({ id }) => id
      )
    ).toEqual([neverSent, pending])
  })
})

describe("eetReportsPageQuery (eet/0033)", () => {
  test("lists sales and reversals of every state together, newest first, up to its limit", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    const confirmed = await createSale(context)
    await using run = testCreateRun(context.deps)
    await run.orThrow(
      deliverEetSale({ id: confirmed, deviceId: context.deviceId })
    )
    const [sale] = await context.deps.evolu.loadQuery(
      eetSaleByIdQuery(confirmed)
    )
    if (sale === undefined) throw new Error("Expected a created sale.")
    context.clock.advance(1_000)
    const reversal = await run.ok(
      createEetReversal({
        refund: {
          id: createRowId<"Refund">(),
          paymentId: sale.paymentId,
          amount: NonNegativeInteger(5_000),
          cashHandedAmount: null,
          isTip: null,
          refundedAt: TimestampMs(context.clock.date.now().getTime()),
          saleId: confirmed,
        },
        deviceId: context.deviceId,
        sequenceNumber: "2026-A-000002",
      })
    )
    context.clock.advance(1_000)
    const pending = await createSale(context)

    const rows = await context.deps.evolu.loadQuery(eetReportsPageQuery(10))
    expect(rows).toMatchObject([
      { kind: "sale", id: pending, pok: null },
      { kind: "reversal", id: reversal, method: null, pok: null },
      { kind: "sale", id: confirmed, pok: expect.any(String) },
    ])
    expect(await context.deps.evolu.loadQuery(eetReportsPageQuery(2))).toEqual(
      rows.slice(0, 2)
    )
  })

  test("sorts nothing: each half walks its own index and the limit stops both", async () => {
    await using setup = await setupRunWithEvoluDeps("memory")
    await using evolu = await setup.run.ok(createTestAppEvolu())
    await evolu.loadQuery(eetReportsPageQuery(21)) // creates the schema
    const parsed = sqliteQueryStringToSqliteQuery(
      eetReportsPageQuery(21) as never
    )
    const plan = setup.sqlite
      .exec({ ...parsed, sql: `explain query plan ${parsed.sql}` as never })
      .rows.map((row) => String(row.detail))

    // `history-query-plans.test.ts` pins the indexes.
    expect(plan.length).toBeGreaterThan(0)
    expect(plan.filter((step) => step.includes("TEMP B-TREE"))).toEqual([])
  })
})

describe("eetReversalByRefundIdQuery", () => {
  test("finds the reversal of one refund, the row the payment's list holds", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context)
    const saleId = await createSale(context)
    await using run = testCreateRun(context.deps)
    await run.orThrow(
      deliverEetSale({ id: saleId, deviceId: context.deviceId })
    )
    const [sale] = await context.deps.evolu.loadQuery(eetSaleByIdQuery(saleId))
    if (sale === undefined) throw new Error("Expected a created sale.")
    const reverse = async () => {
      const refundId = createRowId<"Refund">()
      const reversalId = await run.ok(
        createEetReversal({
          refund: {
            id: refundId,
            paymentId: sale.paymentId,
            amount: NonNegativeInteger(5_000),
            cashHandedAmount: null,
            isTip: null,
            refundedAt: TimestampMs(context.clock.date.now().getTime()),
            saleId,
          },
          deviceId: context.deviceId,
          sequenceNumber: "2026-A-000002",
        })
      )
      if (reversalId === null) throw new Error("Expected a reversal.")
      return { refundId, reversalId }
    }
    const { refundId: first } = await reverse()
    const { refundId: second, reversalId } = await reverse()
    await run.orThrow(
      deliverEetReversal({ id: reversalId, deviceId: context.deviceId })
    )

    const byPayment = await context.deps.evolu.loadQuery(
      eetReversalsByPaymentIdQuery(sale.paymentId)
    )
    const [reversal] = await context.deps.evolu.loadQuery(
      eetReversalByRefundIdQuery(second)
    )
    expect(reversal).toEqual(
      byPayment.find(({ refundId }) => refundId === second)
    )
    expect(reversal).toMatchObject({
      refundId: second,
      pok: expect.any(String),
    })
    await expect(
      context.deps.evolu.loadQuery(eetReversalByRefundIdQuery(first))
    ).resolves.toMatchObject([{ refundId: first, pok: null }])
    await expect(
      context.deps.evolu.loadQuery(
        eetReversalByRefundIdQuery(createRowId<"Refund">())
      )
    ).resolves.toEqual([])
  })
})

describe("eetCreationTriggerQuery", () => {
  test("moves with every claim, sale and refund written, and has no row while EET is off", async () => {
    await using context = await createEetTestContext({ documents: {} })
    await configureEet(context, { enabled: false })
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId)
    await expect(
      context.deps.evolu.loadQuery(eetCreationTriggerQuery)
    ).resolves.toEqual([])

    await configureEet(context)
    const [enabled] = await context.deps.evolu.loadQuery(
      eetCreationTriggerQuery
    )
    await settleByTransfer(context, paymentId)
    const [claimed] = await context.deps.evolu.loadQuery(
      eetCreationTriggerQuery
    )
    await createSale(context)
    const [sold] = await context.deps.evolu.loadQuery(eetCreationTriggerQuery)

    expect(enabled).toMatchObject({ claimCount: 1, saleCount: 0 })
    expect(claimed).toMatchObject({ claimCount: 2, saleCount: 0 })
    expect(sold).toMatchObject({ claimCount: 2, saleCount: 1 })
  })

  test("moves with a document answer and with both policies and the documents switch", async () => {
    await using context = await createEetTestContext({
      documents: { policy: null },
    })
    await configureEet(context, { eetPolicy: null })
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId)
    const trigger = async () =>
      (await context.deps.evolu.loadQuery(eetCreationTriggerQuery))[0]
    const before = await trigger()

    await answerDocument(context, paymentId, { issue: "yes", eet: "yes" })
    const answered = await trigger()
    await using run = testCreateRun(context.deps)
    await run.ok(
      saveMethodPolicy({ subject: "document", group: "cash", policy: "always" })
    )
    const documentPolicySaved = await trigger()
    await run.ok(
      saveMethodPolicy({ subject: "eet", group: "cash", policy: "always" })
    )
    const eetPolicySaved = await trigger()
    await run.ok(switchDocumentsOff())
    const documentsOff = await trigger()

    expect(before).toMatchObject({ inputCount: 0, policyChangeCount: 0 })
    expect(answered).toMatchObject({ inputCount: 1 })
    expect(documentPolicySaved).toMatchObject({ policyChangeCount: 1 })
    expect(eetPolicySaved).toMatchObject({ policyChangeCount: 2 })
    expect(documentsOff).toMatchObject({ documentsIssuedFrom: null })
    expect(eetPolicySaved?.documentsIssuedFrom).not.toBeNull()
  })

  test("reads the latest reservation by its index, never walking the reservations", async () => {
    await using setup = await setupRunWithEvoluDeps("memory")
    await using evolu = await setup.run.ok(createTestAppEvolu())
    await evolu.loadQuery(eetCreationTriggerQuery) // creates the schema
    const parsed = sqliteQueryStringToSqliteQuery(
      eetCreationTriggerQuery as never
    )

    const plan = setup.sqlite
      .exec({ ...parsed, sql: `explain query plan ${parsed.sql}` as never })
      .rows.map((row) => String(row.detail))

    expect(
      plan.filter((detail) => detail.includes("taxDocumentReservation"))
    ).toEqual([
      "SEARCH taxDocumentReservation USING COVERING INDEX taxDocumentReservation_createdAt",
    ])
  })

  test("moves when a document's number is reserved, and the candidate carries that number", async () => {
    await using context = await createEetTestContext({
      documents: { policy: "ask" },
    })
    await configureEet(context)
    const paymentId = await createTestPayment(context)
    await settleInCash(context, paymentId)
    const trigger = async () =>
      (await context.deps.evolu.loadQuery(eetCreationTriggerQuery))[0]
    const before = await trigger()
    const [waiting] = await context.deps.evolu.loadQuery(
      eetPaymentsToReportQuery
    )

    await answerDocument(context, paymentId, { issue: "yes" })

    expect(before).toMatchObject({ reservationCreatedAt: null })
    expect((await trigger())?.reservationCreatedAt).not.toBeNull()
    expect(waiting).toMatchObject({ id: paymentId, documentNumber: null })
    expect(
      await context.deps.evolu.loadQuery(eetPaymentsToReportQuery)
    ).toMatchObject([{ id: paymentId, documentNumber: "2026-A-000001" }])
  })
})
