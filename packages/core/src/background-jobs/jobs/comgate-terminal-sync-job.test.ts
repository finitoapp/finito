import { testCreateConsole, testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"
import type { ConnectivityDep } from "../../deps.ts"
import { createComgateTerminalApiDep } from "../../integrations/comgate/comgate-terminal-client.ts"
import {
  createFakeComgateTerminal,
  fakeComgateAmounts,
} from "../../integrations/comgate/fake-comgate-terminal.ts"
import { createEetApiDep } from "../../integrations/eet/eet-client.ts"
import { createQerkoApiDep } from "../../integrations/qerko/qerko-client.ts"
import { createQerkoConnectionStatusDep } from "../../integrations/qerko/qerko-connection-status.ts"
import { createQerkoSocketDep } from "../../integrations/qerko/qerko-socket.ts"
import {
  saveCardSwitchioAccount,
  setCardSwitchioComgateCredentials,
  setCardSwitchioProtocol,
} from "../../modules/account/account-actions.ts"
import { createCardSwitchioAccountId } from "../../modules/account/account-utils.ts"
import { createPayment } from "../../modules/payment/payment-actions.ts"
import {
  payPaymentWithComgateCard,
  syncComgateCardPayment,
} from "../../modules/payment/payment-comgate-actions.ts"
import { pendingComgateCardPaymentsQuery } from "../../modules/payment/payment-queries.ts"
import { accountTransactionsByPaymentIdQuery } from "../../modules/payment/payment-test-fixtures.ts"
import { reverseComgateCardPayment } from "../../modules/refund/refund-comgate-actions.ts"
import {
  openComgateRefundAttemptsQuery,
  refundsByPaymentIdQuery,
} from "../../modules/refund/refund-queries.ts"
import { createRowId } from "../../modules/shared/evolu-utils.ts"
import {
  NonEmptyString255,
  NonNegativeInteger,
} from "../../modules/shared/schema.ts"
import { createInProcessLockManager } from "../../runtime/in-process-lock-manager.ts"
import {
  createTestDeviceAccountDep,
  testJobStoreDeps,
} from "../../testing/background-jobs.ts"
import { createTestDateDep } from "../../testing/date-dep.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import type { ComgateBackgroundJobContext } from "../background-job-types.ts"
import { createComgateTerminalSyncJob } from "./comgate-terminal-sync-job.ts"

const accountId = createCardSwitchioAccountId("CZK")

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

/** A payment of `amount` sent to the fake Comgate terminal, its status not yet read. */
const setup = async (amount: number) => {
  const testEvolu = await createEvoluTest()
  const { evolu } = testEvolu
  const terminal = createFakeComgateTerminal()
  let reads = 0
  const clock = createTestDateDep()
  const connectivity = createConnectivity()
  const deps = {
    ...evoluTestDeps(evolu),
    ...clock,
    ...createComgateTerminalApiDep(),
    fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input).includes("/transId/")) reads += 1
      return terminal.fetch(input, init)
    },
  }
  await using run = testCreateRun(deps)
  await run.ok(saveCardSwitchioAccount({ enabled: true, currency: "CZK" }))
  await run.orThrow(setCardSwitchioProtocol({ accountId, protocol: "comgate" }))
  await run.ok(
    setCardSwitchioComgateCredentials({
      accountId,
      login: NonEmptyString255("T-0001"),
      secret: NonEmptyString255("s3cret"),
    })
  )
  const paymentId = await run.orThrow(
    createPayment({
      deviceId: null,
      billId: null,
      tableId: null,
      amount: NonNegativeInteger(amount),
      currency: "CZK",
      tipAmount: NonNegativeInteger(0),
      canceledAt: null,
      expiresAt: null,
    })
  )
  await run.orThrow(payPaymentWithComgateCard({ paymentId, accountId }))

  const errors: unknown[] = []
  const startJob = async (retryBaseDelayMs: number) => {
    const device = await createTestDeviceAccountDep()
    const jobDeps: ComgateBackgroundJobContext = {
      ...device.deviceAccount,
      ...deps,
      ...createEetApiDep({ ...deps, ...clock }),
      ...createQerkoApiDep({ posId: "pos" }),
      ...createQerkoSocketDep(),
      ...createQerkoConnectionStatusDep(),
      ...connectivity,
      deviceId: createRowId<"Device">(),
      lockManager: createInProcessLockManager(),
      ...testJobStoreDeps(),
      console: testCreateConsole(),
      onError: (error) => {
        errors.push(error)
      },
    }
    const jobRun = testCreateRun(jobDeps)
    const job = await jobRun.ok(
      createComgateTerminalSyncJob({ retryBaseDelayMs })
    )
    return {
      [Symbol.asyncDispose]: async () => {
        await job[Symbol.asyncDispose]()
        await jobRun[Symbol.asyncDispose]()
        await device[Symbol.asyncDispose]()
      },
    }
  }

  /** Records the payment paid and starts reversing it, as another device would. */
  const startReversal = async () => {
    await using reversalRun = testCreateRun(deps)
    await reversalRun.orThrow(syncComgateCardPayment({ paymentId }))
    return await reversalRun.orThrow(
      reverseComgateCardPayment({
        paymentId,
        deviceId: createRowId<"Device">(),
      })
    )
  }

  return {
    evolu,
    terminal,
    paymentId,
    errors,
    startReversal,
    connectivity,
    reads: () => reads,
    startJob,
    [Symbol.asyncDispose]: () => testEvolu[Symbol.asyncDispose](),
  }
}

describe("comgate terminal sync job", () => {
  test("settles a payment nobody is watching once Comgate reports it paid", async () => {
    await using test = await setup(12_900)
    await using _job = await test.startJob(5)

    await expect
      .poll(() =>
        test.evolu.loadQuery(
          accountTransactionsByPaymentIdQuery(test.paymentId)
        )
      )
      .toMatchObject([{ accountId, kind: "cardSwitchio", amount: 12_900 }])
    await expect
      .poll(() => test.evolu.loadQuery(pendingComgateCardPaymentsQuery))
      .toEqual([])
    expect(test.errors).toEqual([])
  }, 15_000)

  test("settles a reversal nobody is watching once Comgate reports it reversed (comgate/0006)", async () => {
    await using test = await setup(fakeComgateAmounts.reversalUnknown)
    await expect(test.startReversal()).resolves.toEqual({
      status: "unresolved",
    })
    await using _job = await test.startJob(5)

    await expect
      .poll(() => test.evolu.loadQuery(refundsByPaymentIdQuery(test.paymentId)))
      .toMatchObject([{ amount: fakeComgateAmounts.reversalUnknown }])
    await expect
      .poll(() => test.evolu.loadQuery(openComgateRefundAttemptsQuery))
      .toEqual([])
    expect(test.errors).toEqual([])
  }, 15_000)

  test("keeps polling while the terminal waits, then settles", async () => {
    await using test = await setup(fakeComgateAmounts.pending)
    await using _job = await test.startJob(5)

    await expect.poll(() => test.reads()).toBeGreaterThanOrEqual(2)
    await expect(
      test.evolu.loadQuery(accountTransactionsByPaymentIdQuery(test.paymentId))
    ).resolves.toEqual([])

    const charged = test.terminal.payment("FAKE-0001")
    if (charged === undefined) throw new Error("Expected the fake payment.")
    charged.status = "PAID"
    await expect
      .poll(() =>
        test.evolu.loadQuery(
          accountTransactionsByPaymentIdQuery(test.paymentId)
        )
      )
      .toHaveLength(1)
  }, 15_000)

  test("settles a declined card and stops polling it", async () => {
    await using test = await setup(fakeComgateAmounts.declined)
    await using _job = await test.startJob(5)

    await expect
      .poll(() => test.evolu.loadQuery(pendingComgateCardPaymentsQuery))
      .toEqual([])
    const settledReads = test.reads()
    await new Promise((resolve) => setTimeout(resolve, 60))
    expect(test.reads()).toBe(settledReads)
    await expect(
      test.evolu.loadQuery(accountTransactionsByPaymentIdQuery(test.paymentId))
    ).resolves.toEqual([])
  }, 15_000)

  test("polls at once when the device comes back online", async () => {
    await using test = await setup(12_900)
    // A first poll a minute away: only coming online can fetch the answer.
    await using _job = await test.startJob(60_000)
    expect(test.reads()).toBe(0)

    await expect
      .poll(async () => {
        test.connectivity.goOnline()
        return (
          await test.evolu.loadQuery(
            accountTransactionsByPaymentIdQuery(test.paymentId)
          )
        ).length
      })
      .toBe(1)
  }, 15_000)
})
