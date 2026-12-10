import { createIdFromString, testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { createQuery } from "../../evolu/schema.ts"
import {
  closeComgateTerminal,
  createComgateTerminalApiDep,
} from "../../integrations/comgate/comgate-terminal-client.ts"
import {
  createFakeComgateTerminal,
  fakeComgateAmounts,
} from "../../integrations/comgate/fake-comgate-terminal.ts"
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
import {
  createPayment,
  markPaymentPaidCard,
} from "../payment/payment-actions.ts"
import {
  payPaymentWithComgateCard,
  syncComgateCardPayment,
} from "../payment/payment-comgate-actions.ts"
import {
  createRowId,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import { NonEmptyString255, NonNegativeInteger } from "../shared/schema.ts"
import { refundPayment } from "./refund-actions.ts"
import {
  reverseComgateCardPayment,
  syncComgateCardReversal,
} from "./refund-comgate-actions.ts"
import {
  cardSwitchioRefundAttemptsByPaymentIdQuery,
  refundsByPaymentIdQuery,
} from "./refund-queries.ts"
import {
  dismissCardSwitchioRefundAttempt,
  startCardSwitchioRefund,
} from "./refund-switchio-actions.ts"

const accountId = createCardSwitchioAccountId("CZK")
const login = NonEmptyString255("T-0001")
const secret = NonEmptyString255("s3cret")
const credentials = { login, secret }

const unreachable = (): never => {
  throw new Error("SwitchioPay was asked about a Comgate payment.")
}

/**
 * A payment of `amount` (tip included) paid on the fake Comgate terminal as
 * `FAKE-0001`. `fetch` wraps the fake, so a test can lose an answer.
 */
const setUp = async ({
  amount = 27_000,
  tipAmount = 2_000,
  fetch,
}: {
  readonly amount?: number
  readonly tipAmount?: number
  readonly fetch?: (fake: typeof globalThis.fetch) => typeof globalThis.fetch
} = {}) => {
  const testEvolu = await createEvoluTest()
  const { evolu } = testEvolu
  const terminal = createFakeComgateTerminal()
  const dateDep = createTestDateDep()
  const deps = {
    ...evoluTestDeps(evolu),
    ...dateDep,
    ...createComgateTerminalApiDep(),
    fetch: fetch === undefined ? terminal.fetch : fetch(terminal.fetch),
    uuid: { create: () => crypto.randomUUID() },
    // A Comgate payment never reaches SwitchioPay.
    switchioRefund: {
      reverse: unreachable,
      referralRefund: unreachable,
      lookup: unreachable,
    },
  }
  const run = testCreateRun(deps)
  await run.ok(saveCardSwitchioAccount({ enabled: true, currency: "CZK" }))
  await run.orThrow(setCardSwitchioProtocol({ accountId, protocol: "comgate" }))
  await run.ok(setCardSwitchioComgateCredentials({ accountId, login, secret }))
  const paymentId = await run.orThrow(
    createPayment({
      deviceId: null,
      billId: null,
      tableId: null,
      amount: NonNegativeInteger(amount),
      currency: "CZK",
      tipAmount: NonNegativeInteger(tipAmount),
      canceledAt: null,
      expiresAt: null,
    })
  )
  await run.orThrow(payPaymentWithComgateCard({ paymentId, accountId }))
  await run.orThrow(syncComgateCardPayment({ paymentId }))

  const deviceId = createRowId<"Device">()
  const attempts = () =>
    evolu.loadQuery(cardSwitchioRefundAttemptsByPaymentIdQuery(paymentId))
  const refunds = () => evolu.loadQuery(refundsByPaymentIdQuery(paymentId))
  const cardDetails = () =>
    evolu.loadQuery(
      createQuery((db) =>
        db
          .selectFrom("refundCardSwitchio")
          .select(["id", "accountId", "transactionId", "kind", "authCode"])
          .orderBy("id")
      )
    )
  const refundTransactions = () =>
    evolu.loadQuery(
      createQuery((db) =>
        db
          .selectFrom("accountTransaction")
          .select(["amount"])
          .where("accountId", "=", accountId)
          .where("amount", "<", 0 as never)
      )
    )

  return {
    run,
    terminal,
    paymentId,
    deviceId,
    attempts,
    refunds,
    cardDetails,
    refundTransactions,
    advanceClock: dateDep.advance,
    [Symbol.asyncDispose]: async () => {
      await run[Symbol.asyncDispose]()
      await testEvolu[Symbol.asyncDispose]()
    },
  }
}

/** Passes everything to the fake but loses the answer to the first reversal. */
const loseFirstReversalAnswer =
  ({ reach }: { readonly reach: boolean }) =>
  (fake: typeof globalThis.fetch): typeof globalThis.fetch => {
    let lost = false
    return async (input, init) => {
      if (!lost && init?.method === "DELETE") {
        lost = true
        if (reach) await fake(input, init)
        throw new TypeError("Network request failed")
      }
      return fake(input, init)
    }
  }

describe("reversal on a Comgate terminal (comgate/0006)", () => {
  test("takes the whole payment back, the tip as its own refund", async () => {
    await using t = await setUp()

    await expect(
      t.run(
        reverseComgateCardPayment({
          paymentId: t.paymentId,
          deviceId: t.deviceId,
        })
      )
    ).resolves.toEqual({ ok: true, value: { status: "refunded" } })

    expect(t.terminal.payment("FAKE-0001")?.reversed).toBe(true)
    const refunds = await t.refunds()
    expect(
      [...refunds].sort((a, b) => (a.isTip ?? 0) - (b.isTip ?? 0))
    ).toMatchObject([
      {
        id: createIdFromString(`refund:reversal:${t.paymentId}`),
        amount: 25_000,
        method: "cardSwitchio",
        isTip: null,
        deviceId: t.deviceId,
      },
      {
        id: createIdFromString(`refund:tip:${t.paymentId}`),
        amount: 2_000,
        isTip: 1,
        deviceId: t.deviceId,
      },
    ])
    // Comgate gives a reversal no id: both keep the payment's transId.
    const details = await t.cardDetails()
    expect(details.map(({ id }) => id).sort()).toEqual(
      refunds.map(({ id }) => id).sort()
    )
    for (const detail of details) {
      expect(detail).toMatchObject({
        accountId,
        transactionId: "FAKE-0001",
        kind: "reversal",
        authCode: null,
      })
    }
    const transactions = await t.refundTransactions()
    expect(transactions.map(({ amount }) => amount).sort()).toEqual([
      -2_000, -25_000,
    ])
    await expect(t.attempts()).resolves.toEqual([])

    // Reversed once: there is nothing left to reverse.
    await expect(
      t.run(
        reverseComgateCardPayment({
          paymentId: t.paymentId,
          deviceId: t.deviceId,
        })
      )
    ).resolves.toMatchObject({ ok: false })
    await expect(t.refunds()).resolves.toHaveLength(2)
  }, 15_000)

  test("after the terminal's closing, Comgate's refusal fails the attempt and records nothing", async () => {
    await using t = await setUp()
    await t.run.orThrow(closeComgateTerminal(credentials))

    const result = await t.run(
      reverseComgateCardPayment({
        paymentId: t.paymentId,
        deviceId: t.deviceId,
      })
    )
    expect(result).toMatchObject({
      ok: false,
      error: { type: "ComgateReversalRefused" },
    })
    await expect(t.attempts()).resolves.toMatchObject([
      { status: "failed", failureReason: "notReversible" },
    ])
    await expect(t.refunds()).resolves.toEqual([])
    await expect(t.refundTransactions()).resolves.toEqual([])
  }, 15_000)

  test("a busy terminal reverses nothing and leaves no attempt behind", async () => {
    await using t = await setUp()
    t.terminal.setTerminalStatus("BUSY")

    const result = await t.run(
      reverseComgateCardPayment({
        paymentId: t.paymentId,
        deviceId: t.deviceId,
      })
    )
    expect(result).toMatchObject({
      ok: false,
      error: {
        type: "ComgateResultError",
        code: 1500,
        message: "Terminal busy",
      },
    })
    await expect(t.attempts()).resolves.toEqual([])
    await expect(t.refunds()).resolves.toEqual([])

    // Once the terminal is free, the reversal goes through.
    t.terminal.setTerminalStatus("ONLINE")
    await t.run.orThrow(
      reverseComgateCardPayment({
        paymentId: t.paymentId,
        deviceId: t.deviceId,
      })
    )
    await expect(t.refunds()).resolves.not.toEqual([])
  }, 15_000)

  test("a refusal whose payment status cannot be read leaves the reversal unknown, not refused", async () => {
    await using t = await setUp({
      // Comgate's status of the payment stops answering once it was asked
      // to reverse it.
      fetch: (fake) => {
        let reversing = false
        return async (input, init) => {
          if (init?.method === "DELETE") reversing = true
          else if (reversing) throw new TypeError("Network request failed")
          return fake(input, init)
        }
      },
    })
    await t.run.orThrow(closeComgateTerminal(credentials))

    await expect(
      t.run(
        reverseComgateCardPayment({
          paymentId: t.paymentId,
          deviceId: t.deviceId,
        })
      )
    ).resolves.toEqual({ ok: true, value: { status: "unresolved" } })
    await expect(t.attempts()).resolves.toMatchObject([
      { status: "unknown", failureReason: null },
    ])
    await expect(t.refunds()).resolves.toEqual([])
  }, 15_000)

  test("an unknown result is recorded once Comgate reports the payment reversed", async () => {
    await using t = await setUp({
      amount: fakeComgateAmounts.reversalUnknown,
      tipAmount: 0,
    })

    await expect(
      t.run(
        reverseComgateCardPayment({
          paymentId: t.paymentId,
          deviceId: t.deviceId,
        })
      )
    ).resolves.toEqual({ ok: true, value: { status: "unresolved" } })
    const [attempt] = await t.attempts()
    expect(attempt).toMatchObject({
      status: "unknown",
      comgateTransId: "FAKE-0001",
    })
    await expect(t.refunds()).resolves.toEqual([])
    if (attempt === undefined) throw new Error("No attempt")

    await expect(
      t.run(syncComgateCardReversal({ attemptId: attempt.id }))
    ).resolves.toEqual({ ok: true, value: { status: "refunded" } })
    await expect(
      t.run(syncComgateCardReversal({ attemptId: attempt.id }))
    ).resolves.toEqual({ ok: true, value: { status: "idle" } })
    await expect(t.refunds()).resolves.toMatchObject([
      { amount: fakeComgateAmounts.reversalUnknown, isTip: null },
    ])
    await expect(t.refundTransactions()).resolves.toEqual([
      { amount: -fakeComgateAmounts.reversalUnknown },
    ])
  }, 15_000)

  test("an answer lost on its way leaves the reversal unknown and blocks another until Comgate tells", async () => {
    await using t = await setUp({
      fetch: loseFirstReversalAnswer({ reach: false }),
    })

    await expect(
      t.run(
        reverseComgateCardPayment({
          paymentId: t.paymentId,
          deviceId: t.deviceId,
        })
      )
    ).resolves.toEqual({ ok: true, value: { status: "unresolved" } })
    const [attempt] = await t.attempts()
    if (attempt === undefined) throw new Error("No attempt")

    // Not reversed is not a failed reversal: the attempt stays unknown.
    await expect(
      t.run(syncComgateCardReversal({ attemptId: attempt.id }))
    ).resolves.toEqual({ ok: true, value: { status: "unresolved" } })
    await expect(t.attempts()).resolves.toMatchObject([{ status: "unknown" }])
    await expect(
      t.run(
        reverseComgateCardPayment({
          paymentId: t.paymentId,
          deviceId: t.deviceId,
        })
      )
    ).resolves.toEqual({
      ok: false,
      error: {
        type: "CardSwitchioRefundAttemptRunning",
        paymentId: t.paymentId,
        attemptId: attempt.id,
      },
    })
    await expect(t.refunds()).resolves.toEqual([])
  }, 15_000)

  test("any device settles a reversal another one started, under the device that started it", async () => {
    await using t = await setUp({
      fetch: loseFirstReversalAnswer({ reach: true }),
    })
    await t.run.orThrow(
      reverseComgateCardPayment({
        paymentId: t.paymentId,
        deviceId: t.deviceId,
      })
    )
    const [attempt] = await t.attempts()
    if (attempt === undefined) throw new Error("No attempt")

    // Settling takes no device: whichever asks Comgate records it.
    await expect(
      t.run(syncComgateCardReversal({ attemptId: attempt.id }))
    ).resolves.toEqual({ ok: true, value: { status: "refunded" } })
    const refunds = await t.refunds()
    expect(refunds).toHaveLength(2)
    expect(refunds.every(({ deviceId }) => deviceId === t.deviceId)).toBe(true)
  }, 15_000)

  test("a pending reversal nothing answers any more becomes unknown, never failed", async () => {
    await using t = await setUp({
      fetch: loseFirstReversalAnswer({ reach: false }),
    })
    await t.run.orThrow(
      reverseComgateCardPayment({
        paymentId: t.paymentId,
        deviceId: t.deviceId,
      })
    )
    const [attempt] = await t.attempts()
    if (attempt === undefined) throw new Error("No attempt")
    // As if the app was killed before writing what became of the request.
    await runMutationWithCompletion((options) =>
      t.run.deps.evolu.update(
        "cardSwitchioRefundAttempt",
        { id: attempt.id, status: "pending" },
        { ...options, owner: t.run.deps.evoluOwner }
      )
    )

    await t.run.orThrow(syncComgateCardReversal({ attemptId: attempt.id }))
    await expect(t.attempts()).resolves.toMatchObject([{ status: "pending" }])
    t.advanceClock(61_000)
    await t.run.orThrow(syncComgateCardReversal({ attemptId: attempt.id }))
    await expect(t.attempts()).resolves.toMatchObject([{ status: "unknown" }])
  }, 15_000)

  test("a reversal Comgate refuses because a lost one went through is recorded, not refused", async () => {
    await using t = await setUp({
      fetch: loseFirstReversalAnswer({ reach: true }),
    })
    await t.run.orThrow(
      reverseComgateCardPayment({
        paymentId: t.paymentId,
        deviceId: t.deviceId,
      })
    )
    const [attempt] = await t.attempts()
    if (attempt === undefined) throw new Error("No attempt")
    // Staff dismiss it without asking, and reverse again.
    await t.run.ok(dismissCardSwitchioRefundAttempt(attempt.id))

    await expect(
      t.run(
        reverseComgateCardPayment({
          paymentId: t.paymentId,
          deviceId: t.deviceId,
        })
      )
    ).resolves.toEqual({ ok: true, value: { status: "refunded" } })
    await expect(t.refunds()).resolves.toHaveLength(2)
  }, 15_000)

  test("reverses through Comgate though the account went back to ECR since (comgate/0002)", async () => {
    await using t = await setUp()
    await t.run.orThrow(setCardSwitchioProtocol({ accountId, protocol: "ecr" }))

    await expect(
      t.run(
        reverseComgateCardPayment({
          paymentId: t.paymentId,
          deviceId: t.deviceId,
        })
      )
    ).resolves.toEqual({ ok: true, value: { status: "refunded" } })
    expect(t.terminal.payment("FAKE-0001")?.reversed).toBe(true)
  }, 15_000)

  describe("refuses before anything is written", () => {
    test("a reversal on another terminal than the one that took the payment", async () => {
      await using t = await setUp()
      await t.run.ok(
        setCardSwitchioComgateCredentials({
          accountId,
          login: NonEmptyString255("T-0002"),
        })
      )

      await expect(
        t.run(
          reverseComgateCardPayment({
            paymentId: t.paymentId,
            deviceId: t.deviceId,
          })
        )
      ).resolves.toEqual({
        ok: false,
        error: { type: "ComgateTerminalChanged", accountId },
      })
      await expect(t.attempts()).resolves.toEqual([])
      expect(t.terminal.payment("FAKE-0001")?.reversed).toBe(false)
    }, 15_000)

    test("a payment sent to Comgate but confirmed by hand, which Comgate never charged", async () => {
      await using t = await setUp({
        amount: fakeComgateAmounts.pending,
        tipAmount: 0,
      })
      await t.run.ok(setCardSwitchioManualConfirm({ accountId, enabled: true }))
      await t.run.orThrow(
        markPaymentPaidCard({ paymentId: t.paymentId, accountId })
      )

      await expect(
        t.run(
          reverseComgateCardPayment({
            paymentId: t.paymentId,
            deviceId: t.deviceId,
          })
        )
      ).resolves.toEqual({
        ok: false,
        error: {
          type: "CardSwitchioRefundNotAvailable",
          paymentId: t.paymentId,
        },
      })
      await expect(t.attempts()).resolves.toEqual([])
      expect(t.terminal.payment("FAKE-0001")?.reversed).toBe(false)
    }, 15_000)

    test("a partial refund to the card, and a reversal once part was refunded", async () => {
      await using t = await setUp()

      // SwitchioPay's refund to the card needs the `refundId` Comgate never gives.
      await expect(
        t.run(
          startCardSwitchioRefund({
            paymentId: t.paymentId,
            deviceId: t.deviceId,
            amount: NonNegativeInteger(5_000),
          })
        )
      ).resolves.toEqual({
        ok: false,
        error: {
          type: "CardSwitchioRefundNotAvailable",
          paymentId: t.paymentId,
        },
      })

      await t.run.orThrow(
        refundPayment({
          paymentId: t.paymentId,
          method: "outside",
          deviceId: t.deviceId,
          amount: NonNegativeInteger(5_000),
        })
      )
      await expect(
        t.run(
          reverseComgateCardPayment({
            paymentId: t.paymentId,
            deviceId: t.deviceId,
          })
        )
      ).resolves.toEqual({
        ok: false,
        error: {
          type: "ComgatePaymentPartlyRefunded",
          paymentId: t.paymentId,
        },
      })
      await expect(t.attempts()).resolves.toEqual([])
      expect(t.terminal.payment("FAKE-0001")?.reversed).toBe(false)
    }, 15_000)
  })
})
