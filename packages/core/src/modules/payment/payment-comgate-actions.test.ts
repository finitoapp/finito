import { err, testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { createQuery } from "../../evolu/schema.ts"
import { createComgateTerminalApiDep } from "../../integrations/comgate/comgate-terminal-client.ts"
import {
  createFakeComgateTerminal,
  fakeComgateAmounts,
} from "../../integrations/comgate/fake-comgate-terminal.ts"
import {
  createSwitchioLaunchRefusedError,
  interpretSwitchioPaymentResult,
  type SwitchioTerminalDep,
} from "../../switchio.ts"
import { createTestDateDep } from "../../testing/date-dep.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import {
  saveCardSwitchioAccount,
  setCardSwitchioComgateCredentials,
  setCardSwitchioManualConfirm,
  setCardSwitchioProtocol,
} from "../account/account-actions.ts"
import { createCardSwitchioAccountId } from "../account/account-utils.ts"
import { createRowId } from "../shared/evolu-utils.ts"
import {
  type FiatCurrency,
  NonEmptyString255,
  NonNegativeInteger,
} from "../shared/schema.ts"
import {
  cancelPayment,
  createPayment,
  markPaymentPaidCard,
  payPaymentWithSwitchioCard,
  resolveSwitchioCardPayment,
} from "./payment-actions.ts"
import {
  payPaymentWithComgateCard,
  syncComgateCardPayment,
} from "./payment-comgate-actions.ts"
import { unresolvedCardSwitchioPaymentsByDeviceIdQuery } from "./payment-queries.ts"
import {
  accountTransactionsByPaymentIdQuery,
  reconciliationClaimsByPaymentIdQuery,
} from "./payment-test-fixtures.ts"
import type { PaymentId } from "./payment-types.ts"

const login = NonEmptyString255("T-0001")
const secret = NonEmptyString255("s3cret")

const cardRowQuery = (id: PaymentId) =>
  createQuery((db) =>
    db.selectFrom("paymentCardSwitchio").selectAll().where("id", "=", id)
  )

/**
 * A CZK card account on the `comgate` protocol with its login, over the fake
 * terminal, and one payment of `amount` (tip included) on it. `fetch` wraps
 * the fake, so a test can hold a call back.
 */
const setUp = async ({
  amount = 12_900,
  tipAmount = 0,
  currency = "CZK",
  fetch,
  switchioPay,
}: {
  readonly amount?: number
  readonly tipAmount?: number
  readonly currency?: FiatCurrency
  readonly fetch?: (fake: typeof globalThis.fetch) => typeof globalThis.fetch
  /** SwitchioPay on this phone, for an ECR attempt on the same payment. */
  readonly switchioPay?: SwitchioTerminalDep["switchioTerminal"]["pay"]
} = {}) => {
  const testEvolu = await createEvoluTest()
  const { evolu } = testEvolu
  const terminal = createFakeComgateTerminal()
  const dateDep = createTestDateDep()
  const lookups: Array<string> = []
  const deps = {
    ...evoluTestDeps(evolu),
    ...dateDep,
    ...createComgateTerminalApiDep(),
    fetch: fetch === undefined ? terminal.fetch : fetch(terminal.fetch),
    switchioTerminal: {
      pay:
        switchioPay ??
        (() => {
          throw new Error("SwitchioPay was launched.")
        }),
    },
    switchioPaymentLookup: {
      lookup: async (transactionId: string) => {
        lookups.push(transactionId)
        return { type: "unknown" as const }
      },
    },
  }
  const run = testCreateRun(deps)
  await run.ok(saveCardSwitchioAccount({ enabled: true, currency: "CZK" }))
  const accountId = createCardSwitchioAccountId("CZK")
  await run.orThrow(setCardSwitchioProtocol({ accountId, protocol: "comgate" }))
  await run.ok(setCardSwitchioComgateCredentials({ accountId, login, secret }))
  const paymentId = await run.orThrow(
    createPayment({
      deviceId: null,
      billId: null,
      tableId: null,
      amount: NonNegativeInteger(amount),
      currency,
      tipAmount: NonNegativeInteger(tipAmount),
      canceledAt: null,
      expiresAt: null,
    })
  )
  const cardRow = async () =>
    (await evolu.loadQuery(cardRowQuery(paymentId)))[0]
  return {
    evolu,
    run,
    terminal,
    accountId,
    paymentId,
    cardRow,
    lookups,
    advanceClock: dateDep.advance,
    [Symbol.asyncDispose]: async () => {
      await run[Symbol.asyncDispose]()
      await testEvolu[Symbol.asyncDispose]()
    },
  }
}

describe("card payment on a Comgate terminal", () => {
  test("records an approval with the card Comgate reports, on the attempt's account", async () => {
    await using ctx = await setUp({ amount: 12_900, tipAmount: 900 })
    const { evolu, run, terminal, accountId, paymentId, cardRow } = ctx
    const deviceId = createRowId<"Device">()

    await expect(
      run(payPaymentWithComgateCard({ paymentId, accountId, deviceId }))
    ).resolves.toEqual({ ok: true, value: { status: "pending" } })
    // Comgate's price is the whole charge, the tip included.
    expect(terminal.payment("FAKE-0001")).toMatchObject({
      price: 12_900,
      tip: 900,
      curr: "CZK",
    })
    expect(await cardRow()).toMatchObject({
      accountId,
      deviceId,
      comgateTransId: "FAKE-0001",
      approvedAt: null,
    })

    await expect(run(syncComgateCardPayment({ paymentId }))).resolves.toEqual({
      ok: true,
      value: { status: "paid" },
    })
    const row = await cardRow()
    expect(row).toMatchObject({
      unresolvedTransactionId: null,
      comgateTransId: "FAKE-0001",
      maskedPan: "411111******1111",
      terminalId: login,
      authCode: null,
      refundId: null,
      failureReason: null,
      deviceId,
    })
    expect(row?.approvedAt).not.toBeNull()
    await expect(
      evolu.loadQuery(accountTransactionsByPaymentIdQuery(paymentId))
    ).resolves.toMatchObject([
      { accountId, kind: "cardSwitchio", amount: 12_900, currency: "CZK" },
    ])
    await expect(
      evolu.loadQuery(reconciliationClaimsByPaymentIdQuery(paymentId))
    ).resolves.toMatchObject([{ source: "auto" }])
  }, 15_000)

  test("settles a declined card with Comgate's reason, and the next attempt clears it", async () => {
    await using ctx = await setUp({ amount: fakeComgateAmounts.declined })
    const { evolu, run, accountId, paymentId, cardRow, advanceClock } = ctx

    await run.orThrow(payPaymentWithComgateCard({ paymentId, accountId }))
    await expect(run(syncComgateCardPayment({ paymentId }))).resolves.toEqual({
      ok: true,
      value: { status: "failed", reason: "Declined" },
    })
    expect(await cardRow()).toMatchObject({
      unresolvedTransactionId: null,
      failureReason: "Declined",
    })
    await expect(
      evolu.loadQuery(accountTransactionsByPaymentIdQuery(paymentId))
    ).resolves.toEqual([])

    // A decline is settled: the next attempt needs no confirmation.
    advanceClock(1_000)
    await run.orThrow(payPaymentWithComgateCard({ paymentId, accountId }))
    expect(await cardRow()).toMatchObject({
      comgateTransId: "FAKE-0002",
      failureReason: null,
    })
  }, 15_000)

  describe("a terminal Comgate reports unavailable (comgate/0004)", () => {
    test.each(["OFFLINE", "BUSY"] as const)(
      "%s charges nothing and writes nothing",
      async (status) => {
        await using ctx = await setUp()
        const { run, terminal, accountId, paymentId, cardRow } = ctx
        terminal.setTerminalStatus(status)

        await expect(
          run(payPaymentWithComgateCard({ paymentId, accountId }))
        ).resolves.toEqual({
          ok: false,
          error: { type: "ComgateTerminalUnavailable", id: accountId, status },
        })
        expect(await cardRow()).toBeUndefined()
        expect(terminal.payment("FAKE-0001")).toBeUndefined()

        // Nothing to confirm before the next attempt.
        terminal.setTerminalStatus("ONLINE")
        await expect(
          run(payPaymentWithComgateCard({ paymentId, accountId }))
        ).resolves.toEqual({ ok: true, value: { status: "pending" } })
      },
      15_000
    )
  })

  describe("a lost answer to creating the payment (comgate/0003)", () => {
    test("stays unknown and needs staff's confirmation before another attempt", async () => {
      await using ctx = await setUp({ amount: fakeComgateAmounts.lostResponse })
      const { run, terminal, accountId, paymentId, cardRow, advanceClock } = ctx

      const lost = await run(
        payPaymentWithComgateCard({ paymentId, accountId })
      )
      expect(!lost.ok && lost.error.type).toBe("ComgateNoResponseError")
      // The terminal did get it: the card may be charged.
      expect(terminal.payment("FAKE-0001")).toBeDefined()
      const row = await cardRow()
      expect(row?.transactionId).not.toBeNull()
      expect(row).toMatchObject({
        unresolvedTransactionId: row?.transactionId,
        comgateTransId: null,
      })
      await expect(run(syncComgateCardPayment({ paymentId }))).resolves.toEqual(
        { ok: true, value: { status: "unknown" } }
      )

      advanceClock(1_000)
      await expect(
        run(payPaymentWithComgateCard({ paymentId, accountId }))
      ).resolves.toEqual({
        ok: false,
        error: {
          type: "SwitchioAttemptUnresolved",
          id: paymentId,
          transactionId: row?.transactionId,
        },
      })
      expect(terminal.payment("FAKE-0002")).toBeUndefined()

      const retried = await run(
        payPaymentWithComgateCard({
          paymentId,
          accountId,
          retryUnresolved: true,
        })
      )
      expect(!retried.ok && retried.error.type).toBe("ComgateNoResponseError")
      expect(terminal.payment("FAKE-0002")).toBeDefined()
    }, 15_000)

    test("keeps the payment from being canceled until staff confirm (payment/0025)", async () => {
      await using ctx = await setUp({ amount: fakeComgateAmounts.lostResponse })
      const { run, accountId, paymentId } = ctx
      await run(payPaymentWithComgateCard({ paymentId, accountId }))

      const refused = await run(cancelPayment(paymentId))
      expect(!refused.ok && refused.error.type).toBe("PaymentAttemptUnresolved")
      await expect(
        run(cancelPayment(paymentId, { confirmUnresolved: true }))
      ).resolves.toEqual({ ok: true, value: paymentId })
    }, 15_000)
  })

  describe("an answer to creating the payment that refuses nothing (comgate/0003)", () => {
    test.each([
      ["a server error with a refusing code", 500, { code: 1309 }],
      ["a server error without Comgate's answer", 502, null],
      ["Comgate's unknown error", 400, { code: 1100 }],
      ["Comgate's database error", 400, { code: 1200 }],
      ["Comgate's unexpected result", 400, { code: 1399 }],
      ["Comgate's unknown result", 400, { code: 1500 }],
    ] as const)(
      "%s stays unknown",
      async (_, status, body) => {
        await using ctx = await setUp({
          fetch: (fake) => async (input, init) => {
            const request = new Request(input, init)
            if (
              request.method === "POST" &&
              request.url.endsWith("/terminalPayment.json")
            ) {
              return new Response(
                body === null
                  ? "Bad gateway"
                  : JSON.stringify({ ...body, message: "Error" }),
                { status }
              )
            }
            return fake(request)
          },
        })
        const { run, accountId, paymentId, cardRow } = ctx

        const result = await run(
          payPaymentWithComgateCard({ paymentId, accountId })
        )

        expect(result.ok).toBe(false)
        const row = await cardRow()
        expect(row?.transactionId).not.toBeNull()
        expect(row).toMatchObject({
          unresolvedTransactionId: row?.transactionId,
          comgateTransId: null,
        })
      },
      15_000
    )
  })

  test("a refusal to create the payment settles the attempt", async () => {
    // Comgate refuses a price below its least, 1 CZK (1309).
    await using ctx = await setUp({ amount: 50 })
    const { run, accountId, paymentId, cardRow } = ctx

    const refused = await run(
      payPaymentWithComgateCard({ paymentId, accountId })
    )
    expect(!refused.ok && refused.error).toMatchObject({
      type: "ComgateResultError",
      code: 1309,
    })
    expect(await cardRow()).toMatchObject({ unresolvedTransactionId: null })
  }, 15_000)

  test("a terminal that turns busy after the status check settles the attempt (comgate/0003)", async () => {
    await using ctx = await setUp({
      // Comgate reported it ONLINE a moment before; the payment finds it busy.
      fetch: (fake) => async (input, init) => {
        const request = new Request(input, init)
        if (
          request.method === "POST" &&
          request.url.endsWith("/terminalPayment.json")
        ) {
          return Response.json(
            { transId: "IT27-RO0N-IOAB", code: 1500, message: "Terminal busy" },
            { status: 503 }
          )
        }
        return fake(request)
      },
    })
    const { run, accountId, paymentId, cardRow } = ctx

    const refused = await run(
      payPaymentWithComgateCard({ paymentId, accountId })
    )
    expect(!refused.ok && refused.error).toMatchObject({
      type: "ComgateResultError",
      code: 1500,
      message: "Terminal busy",
    })
    expect(await cardRow()).toMatchObject({
      unresolvedTransactionId: null,
      comgateTransId: null,
    })
  }, 15_000)

  test("a late answer for an older attempt does not settle a newer one", async () => {
    let releaseFirstRead = () => {}
    const firstRead = new Promise<void>((resolve) => {
      releaseFirstRead = resolve
    })
    let reads = 0
    await using ctx = await setUp({
      amount: fakeComgateAmounts.declined,
      fetch: (fake) => async (input, init) => {
        const request = new Request(input, init)
        if (request.method === "GET" && request.url.includes("/transId/")) {
          reads += 1
          if (reads === 1) await firstRead
        }
        return fake(request)
      },
    })
    const { run, accountId, paymentId, cardRow, advanceClock } = ctx
    await run.orThrow(payPaymentWithComgateCard({ paymentId, accountId }))

    // A poll of the first attempt waits for its answer...
    const stale = run(syncComgateCardPayment({ paymentId }))
    await expect.poll(() => reads).toBe(1)
    // ...while staff send the payment again.
    advanceClock(1_000)
    await run.orThrow(
      payPaymentWithComgateCard({
        paymentId,
        accountId,
        retryUnresolved: true,
      })
    )
    const newer = await cardRow()
    releaseFirstRead()

    await expect(stale).resolves.toEqual({
      ok: true,
      value: { status: "failed", reason: "Declined" },
    })
    expect(await cardRow()).toMatchObject({
      transactionId: newer?.transactionId,
      unresolvedTransactionId: newer?.transactionId,
      comgateTransId: "FAKE-0002",
      failureReason: null,
    })
  }, 15_000)

  test("a late PAID of an older attempt records the money but leaves the newer attempt as it is", async () => {
    let releaseFirstRead = () => {}
    const firstRead = new Promise<void>((resolve) => {
      releaseFirstRead = resolve
    })
    let reads = 0
    await using ctx = await setUp({
      fetch: (fake) => async (input, init) => {
        const request = new Request(input, init)
        if (request.method === "GET" && request.url.includes("/transId/")) {
          reads += 1
          if (reads === 1) await firstRead
        }
        return fake(request)
      },
    })
    const { evolu, run, accountId, paymentId, cardRow, advanceClock } = ctx
    await run.orThrow(payPaymentWithComgateCard({ paymentId, accountId }))

    // A poll of the first attempt waits for its answer...
    const stale = run(syncComgateCardPayment({ paymentId }))
    await expect.poll(() => reads).toBe(1)
    // ...while staff send the payment again.
    advanceClock(1_000)
    await run.orThrow(
      payPaymentWithComgateCard({
        paymentId,
        accountId,
        retryUnresolved: true,
      })
    )
    const newer = await cardRow()
    releaseFirstRead()

    await expect(stale).resolves.toEqual({
      ok: true,
      value: { status: "paid" },
    })
    await expect(
      evolu.loadQuery(accountTransactionsByPaymentIdQuery(paymentId))
    ).resolves.toMatchObject([{ accountId, amount: 12_900 }])
    expect(await cardRow()).toMatchObject({
      transactionId: newer?.transactionId,
      unresolvedTransactionId: newer?.transactionId,
      comgateTransId: "FAKE-0002",
      approvedAt: null,
      maskedPan: null,
    })
  }, 15_000)

  describe("SwitchioPay is never asked about a Comgate attempt (comgate/0002)", () => {
    test("not by the device it was sent from, though its answer was lost", async () => {
      await using ctx = await setUp({ amount: fakeComgateAmounts.lostResponse })
      const { evolu, run, accountId, paymentId, cardRow, lookups } = ctx
      const deviceId = createRowId<"Device">()
      await run(payPaymentWithComgateCard({ paymentId, accountId, deviceId }))
      expect(await cardRow()).toMatchObject({
        deviceId,
        comgateTransId: null,
        protocol: "comgate",
      })

      await expect(
        evolu.loadQuery(unresolvedCardSwitchioPaymentsByDeviceIdQuery(deviceId))
      ).resolves.toEqual([])
      await expect(
        run(resolveSwitchioCardPayment({ paymentId, deviceId }))
      ).resolves.toEqual({
        ok: false,
        error: { type: "CardSwitchioNotEcr", id: accountId },
      })
      expect(lookups).toEqual([])
    }, 15_000)

    test("not after a SwitchioPay launch refused on the account switched to ECR puts it back", async () => {
      await using ctx = await setUp({
        amount: fakeComgateAmounts.lostResponse,
        switchioPay: async () => err(createSwitchioLaunchRefusedError()),
      })
      const { evolu, run, accountId, paymentId, cardRow, advanceClock } = ctx
      const deviceId = createRowId<"Device">()
      await run(payPaymentWithComgateCard({ paymentId, accountId, deviceId }))
      const comgateAttempt = await cardRow()
      await run.orThrow(setCardSwitchioProtocol({ accountId, protocol: "ecr" }))

      advanceClock(1_000)
      const refused = await run(
        payPaymentWithSwitchioCard({
          paymentId,
          accountId,
          deviceId,
          retryUnresolved: true,
        })
      )

      expect(!refused.ok && refused.error.type).toBe("SwitchioLaunchRefused")
      expect(await cardRow()).toMatchObject({
        transactionId: comgateAttempt?.transactionId,
        unresolvedTransactionId: comgateAttempt?.transactionId,
        protocol: "comgate",
      })
      await expect(
        evolu.loadQuery(unresolvedCardSwitchioPaymentsByDeviceIdQuery(deviceId))
      ).resolves.toEqual([])
    }, 15_000)
  })

  test("an ECR approval after a declined Comgate attempt names no Comgate payment (comgate/0002)", async () => {
    let approve = () => {}
    const approval = new Promise<void>((resolve) => {
      approve = resolve
    })
    await using ctx = await setUp({
      amount: fakeComgateAmounts.declined,
      switchioPay: async () => {
        await approval
        return interpretSwitchioPaymentResult({
          resultCode: -1,
          transactionResult: JSON.stringify({ responseCode: "OK" }),
        })
      },
    })
    const { run, accountId, paymentId, cardRow, advanceClock } = ctx
    const deviceId = createRowId<"Device">()
    // SwitchioPay takes the card on this phone, its answer still to come...
    await run.orThrow(setCardSwitchioProtocol({ accountId, protocol: "ecr" }))
    const ecr = run(
      payPaymentWithSwitchioCard({ paymentId, accountId, deviceId })
    )
    await expect.poll(async () => (await cardRow())?.protocol).toBe("ecr")
    const ecrAttempt = (await cardRow())?.transactionId
    // ...while another device sends it through Comgate, which declines.
    await run.orThrow(
      setCardSwitchioProtocol({ accountId, protocol: "comgate" })
    )
    advanceClock(1_000)
    await run.orThrow(
      payPaymentWithComgateCard({ paymentId, accountId, retryUnresolved: true })
    )
    await run.orThrow(syncComgateCardPayment({ paymentId }))
    expect(await cardRow()).toMatchObject({
      comgateTransId: "FAKE-0001",
      unresolvedTransactionId: null,
    })

    approve()
    await expect(ecr).resolves.toEqual({ ok: true, value: paymentId })

    // The row names the attempt that charged the card, an ECR one.
    const row = await cardRow()
    expect(row).toMatchObject({
      transactionId: ecrAttempt,
      unresolvedTransactionId: null,
      comgateTransId: null,
      protocol: "ecr",
      failureReason: null,
    })
    expect(row?.approvedAt).not.toBeNull()
  }, 15_000)

  test("a PAID read by two devices at once records the money once", async () => {
    await using ctx = await setUp()
    const { evolu, run, accountId, paymentId } = ctx
    await run.orThrow(payPaymentWithComgateCard({ paymentId, accountId }))

    const [first, second] = await Promise.all([
      run(syncComgateCardPayment({ paymentId })),
      run(syncComgateCardPayment({ paymentId })),
    ])
    expect(first).toEqual({ ok: true, value: { status: "paid" } })
    expect(second).toEqual({ ok: true, value: { status: "paid" } })
    await expect(run(syncComgateCardPayment({ paymentId }))).resolves.toEqual({
      ok: true,
      value: { status: "idle" },
    })
    await expect(
      evolu.loadQuery(accountTransactionsByPaymentIdQuery(paymentId))
    ).resolves.toMatchObject([{ accountId, amount: 12_900 }])
  }, 15_000)

  test("a PAID after staff confirmed the payment by hand records the money once (payment/0035)", async () => {
    await using ctx = await setUp({ amount: fakeComgateAmounts.pending })
    const { evolu, run, terminal, accountId, paymentId } = ctx
    await run.ok(setCardSwitchioManualConfirm({ accountId, enabled: true }))
    await run.orThrow(payPaymentWithComgateCard({ paymentId, accountId }))
    await expect(run(syncComgateCardPayment({ paymentId }))).resolves.toEqual({
      ok: true,
      value: { status: "pending" },
    })

    await run.orThrow(markPaymentPaidCard({ paymentId, accountId }))
    const charged = terminal.payment("FAKE-0001")
    if (charged === undefined) throw new Error("Expected the fake payment.")
    charged.status = "PAID"

    await expect(run(syncComgateCardPayment({ paymentId }))).resolves.toEqual({
      ok: true,
      value: { status: "paid" },
    })
    await expect(
      evolu.loadQuery(accountTransactionsByPaymentIdQuery(paymentId))
    ).resolves.toMatchObject([
      { accountId, amount: fakeComgateAmounts.pending },
    ])
    await expect(
      evolu.loadQuery(reconciliationClaimsByPaymentIdQuery(paymentId))
    ).resolves.toMatchObject([{ source: "auto" }])
  }, 15_000)

  test("follows an attempt through Comgate though the account went back to ECR since (comgate/0002)", async () => {
    await using ctx = await setUp()
    const { evolu, run, accountId, paymentId } = ctx
    await run.orThrow(payPaymentWithComgateCard({ paymentId, accountId }))
    await run.orThrow(setCardSwitchioProtocol({ accountId, protocol: "ecr" }))

    await expect(run(syncComgateCardPayment({ paymentId }))).resolves.toEqual({
      ok: true,
      value: { status: "paid" },
    })
    await expect(
      evolu.loadQuery(accountTransactionsByPaymentIdQuery(paymentId))
    ).resolves.toMatchObject([{ accountId, amount: 12_900 }])
  }, 15_000)

  describe("refuses before anything is written", () => {
    test("an account on the ECR protocol", async () => {
      await using ctx = await setUp()
      const { run, terminal, accountId, paymentId, cardRow } = ctx
      await run.orThrow(setCardSwitchioProtocol({ accountId, protocol: "ecr" }))

      await expect(
        run(payPaymentWithComgateCard({ paymentId, accountId }))
      ).resolves.toEqual({
        ok: false,
        error: { type: "CardSwitchioNotComgate", id: accountId },
      })
      expect(await cardRow()).toBeUndefined()
      expect(terminal.payment("FAKE-0001")).toBeUndefined()
    }, 15_000)

    test("an account without its Comgate login", async () => {
      await using ctx = await setUp()
      const { run, accountId, paymentId, cardRow } = ctx
      await run.ok(
        setCardSwitchioComgateCredentials({ accountId, secret: null })
      )

      await expect(
        run(payPaymentWithComgateCard({ paymentId, accountId }))
      ).resolves.toEqual({
        ok: false,
        error: { type: "ComgateLoginMissing", id: accountId },
      })
      expect(await cardRow()).toBeUndefined()
    }, 15_000)

    test("a payment in another currency than the account's", async () => {
      await using ctx = await setUp({ currency: "EUR" })
      const { run, accountId, paymentId, cardRow } = ctx

      const refused = await run(
        payPaymentWithComgateCard({ paymentId, accountId })
      )
      expect(!refused.ok && refused.error.type).toBe("AccountCurrencyMismatch")
      expect(await cardRow()).toBeUndefined()
    }, 15_000)
  })
})
