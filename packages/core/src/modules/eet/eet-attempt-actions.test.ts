import { testCreateConsole, testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"

import { createQuery } from "../../evolu/schema.ts"
import {
  createEetApiDep,
  type EetApi,
} from "../../integrations/eet/eet-client.ts"
import { createRowId } from "../shared/evolu-utils.ts"
import { NonNegativeInteger, TimestampMs } from "../shared/schema.ts"
import {
  createEetReversal,
  createEetSale,
  deliverEetReversal,
  deliverEetSale,
  sendEetTestMessage,
} from "./eet-actions.ts"
import { deriveEetLogOwner } from "./eet-log-owner.ts"
import { eetSaleByIdQuery, eetSettingsQuery } from "./eet-queries.ts"
import {
  configureEet,
  createEetTestContext,
  type EetTestContext,
  eetTestEic,
} from "./eet-test-fixtures.ts"

const allAttemptsQuery = createQuery((db) =>
  db.selectFrom("eetAttempt").selectAll().orderBy("startedAt")
)

const loadAttempts = (context: EetTestContext) =>
  context.deps.evolu.loadQuery(allAttemptsQuery)

const createSale = async (context: EetTestContext) => {
  const paymentId = createRowId<"Payment">()
  await using run = testCreateRun(context.deps)
  const saleId = await run.ok(
    createEetSale({
      payment: {
        id: paymentId,
        billId: null,
        amount: NonNegativeInteger(25_000),
        tipAmount: NonNegativeInteger(0),
        cashReceivedAmount: null,
        currency: "CZK",
        method: "cashRegister",
        firstClaimedAt: TimestampMs(context.clock.date.now().getTime()),
        firstClaimTransactionId: createRowId<"AccountTransaction">(),
        firstSettlementValue: NonNegativeInteger(25_000),
      },
      deviceId: context.deviceId,
      documentNumber: "2026-A-000001",
    })
  )
  if (saleId === null) throw new Error("Expected a created sale.")
  return { paymentId, saleId }
}

/** EET that takes `milliseconds` to answer, on the test clock. */
const answeringAfter = (context: EetTestContext, milliseconds: number) => ({
  ...context.deps,
  ...createEetApiDep(
    {
      ...context.deps,
      fetch: async (input, init) => {
        context.clock.advance(milliseconds)
        return await context.responder.fetch(input, init)
      },
    },
    { timeoutMs: 200 }
  ),
})

describe("the EET log", () => {
  test("keeps an accepted sale's request and response under the log owner", async () => {
    await using context = await createEetTestContext()
    await configureEet(context)
    const { paymentId, saleId } = await createSale(context)
    const sentAt = context.clock.date.now().getTime()
    await using run = testCreateRun(answeringAfter(context, 1_500))

    await run.orThrow(
      deliverEetSale({ id: saleId, deviceId: context.deviceId })
    )

    const [request] = context.responder.requests
    const [sale] = await context.deps.evolu.loadQuery(eetSaleByIdQuery(saleId))
    const { evolu } = context.deps
    expect(await loadAttempts(context)).toEqual([
      expect.objectContaining({
        ownerId: deriveEetLogOwner(evolu.appOwner).id,
        kind: "sale",
        saleId,
        reversalId: null,
        paymentId,
        refundId: null,
        deviceId: context.deviceId,
        environment: "playground",
        firstSubmission: 1,
        amount: 25_000,
        currency: "CZK",
        totalAmount: "250.00",
        eic: eetTestEic,
        establishmentId: "24",
        cashRegisterId: sale?.cashRegisterId,
        sequenceNumber: "2026-A-000001",
        saleAt: sale?.saleAt,
        messageUuid: request?.header.uuid_zpravy,
        startedAt: sentAt,
        finishedAt: sentAt + 1_500,
        outcome: "accepted",
        unanswered: 0,
        errorType: null,
        pok: sale?.pok,
        receivedAt: sale?.receivedAt,
        isTest: 1,
        warningsJson: "[]",
        requestXml: request?.body,
        responseXml: expect.stringContaining("<eet:Potvrzeni"),
      }),
    ])
    expect(evolu.appOwner.id).not.toBe(deriveEetLogOwner(evolu.appOwner).id)
  })

  test("keeps a reversal with its refund, its payment and the negative amount", async () => {
    await using context = await createEetTestContext()
    await configureEet(context)
    const { paymentId, saleId } = await createSale(context)
    const refundId = createRowId<"Refund">()
    await using run = testCreateRun(context.deps)
    await run.orThrow(
      deliverEetSale({ id: saleId, deviceId: context.deviceId })
    )
    const reversalId = await run.ok(
      createEetReversal({
        refund: {
          id: refundId,
          paymentId,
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
    context.clock.advance(1_000)

    await run.orThrow(
      deliverEetReversal({ id: reversalId, deviceId: context.deviceId })
    )

    expect(await loadAttempts(context)).toMatchObject([
      { kind: "sale", paymentId },
      {
        kind: "reversal",
        saleId,
        reversalId,
        paymentId,
        refundId,
        amount: -5_000,
        totalAmount: "-50.00",
        sequenceNumber: "2026-A-000002",
        outcome: "accepted",
      },
    ])
  })

  test("keeps the request of an attempt EET never answered, without a response", async () => {
    await using context = await createEetTestContext()
    await configureEet(context)
    const { saleId } = await createSale(context)
    context.responder.answerNext({ type: "timeout" })
    await using run = testCreateRun(context.deps)

    await run.orThrow(
      deliverEetSale({ id: saleId, deviceId: context.deviceId })
    )

    expect(await loadAttempts(context)).toMatchObject([
      {
        outcome: "retry",
        unanswered: 1,
        errorType: "EetTimeoutError",
        requestXml: context.responder.requests[0]?.body,
        responseXml: null,
        finishedAt: context.clock.date.now().getTime(),
      },
    ])
  })

  test("keeps an attempt that failed before anything was sent, with no XML", async () => {
    await using context = await createEetTestContext({
      productionUrl: "https://eet.invalid/production",
    })
    await configureEet(context, { environment: "production" })
    const { saleId } = await createSale(context)
    await using run = testCreateRun(context.withEetApi({}))

    await run.orThrow(
      deliverEetSale({ id: saleId, deviceId: context.deviceId })
    )

    expect(context.responder.requests).toEqual([])
    expect(await loadAttempts(context)).toMatchObject([
      {
        kind: "sale",
        environment: "production",
        totalAmount: "250.00",
        startedAt: context.clock.date.now().getTime(),
        outcome: "retry",
        unanswered: 0,
        errorType: "EetProductionUnavailable",
        messageUuid: null,
        requestXml: null,
        responseXml: null,
      },
    ])
  })

  test("keeps the request of an app that closed while it waited, with no outcome", async () => {
    await using context = await createEetTestContext()
    await configureEet(context)
    const { saleId } = await createSale(context)
    const rawRequest =
      '<Hlavicka uuid_zpravy="a5f1e3b0-0000-4000-8000-000000000001"/>'
    const eetApi: EetApi = {
      ...context.deps.eetApi,
      submit: async ({ onRequest }) => {
        await onRequest?.(rawRequest)
        throw new Error("App closed")
      },
    }
    await using run = testCreateRun({ ...context.deps, eetApi })

    await expect(
      run(deliverEetSale({ id: saleId, deviceId: context.deviceId }))
    ).rejects.toMatchObject({ type: "AbortError" })

    expect(await loadAttempts(context)).toMatchObject([
      {
        kind: "sale",
        saleId,
        requestXml: rawRequest,
        messageUuid: "a5f1e3b0-0000-4000-8000-000000000001",
        outcome: null,
        finishedAt: null,
        responseXml: null,
      },
    ])
  })

  test("a log that cannot be written changes nothing about the delivery", async () => {
    await using context = await createEetTestContext()
    await configureEet(context)
    const { saleId } = await createSale(context)
    const { evolu } = context.deps
    const failOnLog =
      <A extends ReadonlyArray<unknown>, R>(write: (...args: A) => R) =>
      (...args: A): R => {
        if (args[0] === "eetAttempt") throw new Error("The log is broken.")
        return write(...args)
      }
    const brokenLog = new Proxy(evolu, {
      get: (target, key) =>
        key === "upsert" || key === "update"
          ? failOnLog(Reflect.get(target, key).bind(target))
          : Reflect.get(target, key),
    })
    const console = testCreateConsole()
    await using run = testCreateRun({
      ...context.deps,
      evolu: brokenLog,
      console,
    })

    await expect(
      run.orThrow(deliverEetSale({ id: saleId, deviceId: context.deviceId }))
    ).resolves.toMatchObject({ type: "accepted" })

    await expect(
      evolu.loadQuery(eetSaleByIdQuery(saleId))
    ).resolves.toMatchObject([{ pok: expect.stringMatching(/-ff$/u) }])
    expect(await loadAttempts(context)).toEqual([])
    expect(
      console.getEntriesSnapshot().filter(({ method }) => method === "warn")
    ).toHaveLength(2)
  })

  test("a log write that never completes holds the delivery up only briefly", async () => {
    await using context = await createEetTestContext()
    await configureEet(context)
    const { saleId } = await createSale(context)
    const { evolu } = context.deps
    // A write the worker failed: Evolu never calls its `onComplete`.
    const stuckLog = new Proxy(evolu, {
      get: (target, key) =>
        key === "upsert" || key === "update"
          ? (...args: ReadonlyArray<unknown>) =>
              args[0] === "eetAttempt"
                ? undefined
                : Reflect.apply(Reflect.get(target, key), target, args)
          : Reflect.get(target, key),
    })
    const console = testCreateConsole()
    await using run = testCreateRun({
      ...context.deps,
      evolu: stuckLog,
      console,
    })

    await expect(
      run.orThrow(deliverEetSale({ id: saleId, deviceId: context.deviceId }))
    ).resolves.toMatchObject({ type: "accepted" })
    expect(
      console.getEntriesSnapshot().filter(({ method }) => method === "warn")
    ).toHaveLength(2)
  }, 10_000)

  test("keeps the settings' test messages as verification and test sale", async () => {
    await using context = await createEetTestContext()
    await configureEet(context)
    await using run = testCreateRun(context.deps)

    await run.orThrow(
      sendEetTestMessage({ kind: "verification", deviceId: context.deviceId })
    )
    context.clock.advance(1_000)
    await run.orThrow(
      sendEetTestMessage({ kind: "sale", deviceId: context.deviceId })
    )

    expect(await loadAttempts(context)).toMatchObject([
      {
        kind: "verification",
        paymentId: null,
        saleId: null,
        amount: 100,
        totalAmount: "1.00",
        outcome: "verified",
        pok: null,
        requestXml: expect.stringContaining('overeni="true"'),
      },
      {
        kind: "testSale",
        paymentId: null,
        amount: 100,
        outcome: "accepted",
        pok: expect.stringMatching(/-ff$/u),
      },
    ])
  })
  test("returns the verdict the log row holds, with the settings it checked", async () => {
    await using context = await createEetTestContext()
    await configureEet(context)
    await using run = testCreateRun(context.deps)
    const [settings] = await context.deps.evolu.loadQuery(eetSettingsQuery)
    const test = () =>
      run.orThrow(
        sendEetTestMessage({ kind: "verification", deviceId: context.deviceId })
      )

    context.responder.answerNext({
      type: "confirm",
      warnings: [{ code: 6, message: "Neobvykle cislo provozovny" }],
    })
    const warned = await test()
    context.clock.advance(1_000)
    context.responder.answerNext({ type: "error", code: 4, message: "Refused" })
    const refused = await test()

    expect(warned.attempt).toMatchObject({
      outcome: "verified",
      establishmentId: "24",
      certificateId: settings?.certificateId,
      warningsJson: expect.stringContaining('"code":6'),
    })
    expect(refused.attempt).toMatchObject({
      outcome: "rejected",
      errorCode: 4,
      errorMessage: "Refused",
    })
    expect(await loadAttempts(context)).toMatchObject([
      warned.attempt,
      refused.attempt,
    ])
  })
})
