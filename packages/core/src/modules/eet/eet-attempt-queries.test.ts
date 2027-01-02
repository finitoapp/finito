import { sqliteTrue, testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"

import type { EetApi } from "../../integrations/eet/eet-client.ts"
import { registerDevice } from "../device/device-actions.ts"
import { createRowId } from "../shared/evolu-utils.ts"
import {
  NonEmptyString255,
  NonNegativeInteger,
  TimestampMs,
} from "../shared/schema.ts"
import {
  createEetSale,
  deliverEetSale,
  sendEetTestMessage,
} from "./eet-actions.ts"
import { formatEetAttemptsCsv } from "./eet-attempt-csv.ts"
import {
  eetAttemptByIdQuery,
  eetAttemptSummaryQuery,
  eetAttemptsByPaymentIdQuery,
  eetAttemptsExportQuery,
  eetAttemptsQuery,
  eetRecordAttemptsQuery,
  latestEetVerificationQuery,
} from "./eet-attempt-queries.ts"
import { deriveEetLogOwner } from "./eet-log-owner.ts"
import {
  configureEet,
  createEetTestContext,
  createTestPayment,
  type EetTestContext,
  eetTestEic,
} from "./eet-test-fixtures.ts"
import { deriveEetAttemptState } from "./eet-utils.ts"

const hour = 60 * 60 * 1000

/** A sale of a numbered payment, delivered once per answer given. */
const deliverSale = async (
  context: EetTestContext,
  answers: ReadonlyArray<"confirm" | "timeout"> = ["confirm"]
) => {
  const paymentId = await createTestPayment(context)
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
  for (const type of answers) {
    context.responder.answerNext({ type })
    await run.orThrow(
      deliverEetSale({ id: saleId, deviceId: context.deviceId })
    )
    context.clock.advance(1_000)
  }
  return { paymentId, saleId }
}

describe("EET log queries", () => {
  test("list a period's requests newest first, without their XML, under the owner they are handed", async () => {
    await using context = await createEetTestContext()
    await configureEet(context)
    const { evolu } = context.deps
    const owner = deriveEetLogOwner(evolu.appOwner).id
    const from = TimestampMs(context.clock.date.now().getTime())
    const to = TimestampMs(from + 2 * hour)
    const first = await deliverSale(context)
    context.clock.advance(hour)
    const second = await deliverSale(context, ["timeout"])
    context.clock.advance(24 * hour)
    await deliverSale(context)

    const rows = await evolu.loadQuery(eetAttemptsQuery(owner, from, to, 10))

    expect(rows).toMatchObject([
      { paymentId: second.paymentId, outcome: "retry", unanswered: 1 },
      {
        paymentId: first.paymentId,
        kind: "sale",
        outcome: "accepted",
        amount: 25_000,
        currency: "CZK",
        firstSubmission: 1,
        deviceId: context.deviceId,
        paymentSerialNumber: expect.any(Number),
        saleExtraFrom: null,
      },
    ])
    for (const row of rows) {
      expect(Object.keys(row)).not.toContain("requestXml")
      expect(Object.keys(row)).not.toContain("responseXml")
    }
    await expect(
      evolu.loadQuery(eetAttemptsQuery(owner, from, to, 1))
    ).resolves.toMatchObject([{ paymentId: second.paymentId }])
    await expect(
      evolu.loadQuery(eetAttemptsQuery(evolu.appOwner.id, from, to, 10))
    ).resolves.toEqual([])
    await expect(
      evolu.loadQuery(eetAttemptSummaryQuery(owner, from, to))
    ).resolves.toEqual([{ total: 2, confirmed: 1, unconfirmed: 1 }])
  })

  test("read one request whole, with its sale's and its payment's other attempts", async () => {
    await using context = await createEetTestContext()
    await configureEet(context)
    const { evolu } = context.deps
    const owner = deriveEetLogOwner(evolu.appOwner).id
    await using run = testCreateRun(context.deps)
    await run.ok(
      registerDevice({
        id: context.deviceId,
        name: NonEmptyString255("Bar"),
        deviceType: null,
        browserName: null,
        osName: null,
        joining: false,
      })
    )
    const from = TimestampMs(context.clock.date.now().getTime())
    const { paymentId, saleId } = await deliverSale(context, [
      "timeout",
      "confirm",
    ])
    const to = TimestampMs(context.clock.date.now().getTime())

    const attempts = await evolu.loadQuery(
      eetAttemptsByPaymentIdQuery(owner, paymentId, 10)
    )
    expect(attempts).toMatchObject([
      { outcome: "accepted", deviceName: "Bar" },
      { outcome: "retry" },
    ])
    const [accepted, unanswered] = attempts
    if (accepted === undefined || unanswered === undefined)
      throw new Error("Expected two attempts.")
    await expect(
      evolu.loadQuery(eetRecordAttemptsQuery(owner, { saleId }))
    ).resolves.toEqual([
      {
        id: unanswered.id,
        startedAt: unanswered.startedAt,
        outcome: "retry",
        unanswered: 1,
        firstSubmission: 1,
        errorType: unanswered.errorType,
        errorCode: null,
        hasRequest: 1,
      },
      {
        id: accepted.id,
        startedAt: accepted.startedAt,
        outcome: "accepted",
        unanswered: 0,
        firstSubmission: 0,
        errorType: null,
        errorCode: null,
        hasRequest: 1,
      },
    ])
    await expect(
      evolu.loadQuery(eetAttemptByIdQuery(owner, accepted.id))
    ).resolves.toMatchObject([
      {
        id: accepted.id,
        deviceName: "Bar",
        requestXml: context.responder.requests[1]?.body,
        responseXml: expect.stringContaining("<eet:Potvrzeni"),
      },
    ])
    await expect(
      evolu.loadQuery(eetAttemptByIdQuery(evolu.appOwner.id, accepted.id))
    ).resolves.toEqual([])
    await expect(
      evolu.loadQuery(eetAttemptsExportQuery(owner, from, to, false))
    ).resolves.toMatchObject([
      { id: unanswered.id, requestXml: null, responseXml: null },
      { id: accepted.id, requestXml: null, responseXml: null },
    ])
    const exported = await evolu.loadQuery(
      eetAttemptsExportQuery(owner, from, to, true)
    )
    expect(exported).toMatchObject([
      { requestXml: context.responder.requests[0]?.body, responseXml: null },
      { requestXml: context.responder.requests[1]?.body },
    ])
    expect(formatEetAttemptsCsv(exported, { withXml: true })).toContain(
      ";sale;accepted;false;"
    )
  })
  test("tell a request that left from one that never did, without reading its XML", async () => {
    await using context = await createEetTestContext()
    await configureEet(context)
    const { evolu } = context.deps
    const owner = deriveEetLogOwner(evolu.appOwner).id
    const from = TimestampMs(context.clock.date.now().getTime())
    const sent = await deliverSale(context, ["timeout"])
    // A key that cannot sign: the attempt ends before a request exists.
    const eetApi: EetApi = {
      ...context.deps.eetApi,
      submit: async () => ({
        outcome: {
          type: "rejected",
          unanswered: false,
          errorType: "EetSignerError",
          code: null,
          message: "The stored private key cannot sign.",
          globalTransactionId: null,
        },
        rawRequest: null,
        rawResponse: null,
      }),
    }
    const unsent = await deliverSale({
      ...context,
      deps: { ...context.deps, eetApi },
    })
    const to = TimestampMs(context.clock.date.now().getTime())

    const rows = await evolu.loadQuery(eetAttemptsQuery(owner, from, to, 10))

    expect(rows).toMatchObject([
      {
        paymentId: unsent.paymentId,
        outcome: "rejected",
        errorType: "EetSignerError",
        hasRequest: 0,
      },
      { paymentId: sent.paymentId, outcome: "retry", hasRequest: 1 },
    ])
    expect(
      rows.map((row) =>
        deriveEetAttemptState({
          ...row,
          hasRequest: row.hasRequest === sqliteTrue,
        })
      )
    ).toEqual(["unsent", "unanswered"])
    await expect(
      evolu.loadQuery(eetAttemptsByPaymentIdQuery(owner, unsent.paymentId, 10))
    ).resolves.toMatchObject([{ hasRequest: 0 }])
  })

  test("read the latest verification message that ended, past the sales sent after it", async () => {
    await using context = await createEetTestContext()
    await configureEet(context)
    const { evolu } = context.deps
    const owner = deriveEetLogOwner(evolu.appOwner).id
    await using run = testCreateRun(context.deps)
    const verify = () =>
      run.orThrow(
        sendEetTestMessage({ kind: "verification", deviceId: context.deviceId })
      )
    context.responder.answerNext({ type: "error", code: 4, message: "Refused" })
    await verify()
    context.clock.advance(1_000)
    context.responder.answerNext({
      type: "confirm",
      warnings: [{ code: 6, message: "Neobvykle cislo provozovny" }],
    })
    await verify()
    // No verdict, so the warning before it stays the latest (eet/0034).
    context.clock.advance(1_000)
    context.responder.answerNext({ type: "networkFailure" })
    await verify()
    context.clock.advance(1_000)
    await deliverSale(context)

    await expect(
      evolu.loadQuery(latestEetVerificationQuery(owner))
    ).resolves.toMatchObject([
      {
        outcome: "verified",
        environment: "playground",
        eic: eetTestEic,
        establishmentId: "24",
        errorCode: null,
        warningsJson: expect.stringContaining('"code":6'),
      },
    ])
    await expect(
      evolu.loadQuery(latestEetVerificationQuery(evolu.appOwner.id))
    ).resolves.toEqual([])
  })
})
