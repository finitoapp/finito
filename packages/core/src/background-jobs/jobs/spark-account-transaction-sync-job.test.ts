import { SparkWalletEvent } from "@buildonspark/spark-sdk"
import {
  createIdFromString,
  sqliteTrue,
  testCreateConsole,
  testCreateRun,
} from "@evolu/common"
import { subHours } from "date-fns"
import { describe, expect, test, vi } from "vitest"
import type { FetchDep } from "../../deps.ts"
import { createQuery } from "../../evolu/schema.ts"
import { createAccount } from "../../modules/account/account-actions.ts"
import type { AccountId } from "../../modules/account/account-types.ts"
import { createAccountTransaction } from "../../modules/account-transaction/account-transaction-actions.ts"
import { createPayment } from "../../modules/payment/payment-actions.ts"
import { loadPaymentStatus } from "../../modules/payment/payment-guards.ts"
import { sparkReconciliationCandidateByValuesQuery } from "../../modules/reconciliation-claim/reconciliation-claim-queries.ts"
import type { EvoluDep } from "../../modules/shared/evolu-deps.ts"
import {
  createRowId,
  runMutationWithCompletion,
} from "../../modules/shared/evolu-utils.ts"
import type { SparkSecret } from "../../modules/shared/key-derivation.ts"
import { createTestInvoice } from "../../modules/shared/lightning-invoice-test-fixtures.ts"
import {
  Integer,
  NonEmptyString255,
  NonEmptyStringSchema,
  NonNegativeInteger,
  PositiveInteger,
  PositiveNumber,
  TimestampMs,
} from "../../modules/shared/schema.ts"
import { createInProcessLockManager } from "../../runtime/in-process-lock-manager.ts"
import type {
  SharedSparkSyncWalletEventHandlers,
  SparkWalletTransfer,
} from "../../spark/spark-wallet.ts"
import { testJobStoreDeps } from "../../testing/background-jobs.ts"
import { createTestDateDep, testFixedDate } from "../../testing/date-dep.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import {
  type AwaitedPayment,
  createAwaitedPayments,
} from "../awaited-payments.ts"
import { createSparkAccountTransactionSyncJob } from "./spark-account-transaction-sync-job.ts"

const unimplementedFetch: FetchDep["fetch"] = (() => {
  throw new Error("fetch is not implemented in this test.")
}) as unknown as FetchDep["fetch"]

const sparkTransactionsByAccountIdQuery = (accountId: AccountId) =>
  createQuery((db) =>
    db
      .selectFrom("accountTransaction")
      .innerJoin(
        "accountTransactionSpark",
        "accountTransactionSpark.id",
        "accountTransaction.id"
      )
      .leftJoin(
        "accountTransactionLightning",
        "accountTransactionLightning.id",
        "accountTransaction.id"
      )
      .leftJoin(
        "accountTransactionSparkInvoice",
        "accountTransactionSparkInvoice.id",
        "accountTransaction.id"
      )
      .select([
        "accountTransaction.accountId",
        "accountTransaction.amount",
        "accountTransaction.currency",
        "accountTransaction.occurredAt",
        "accountTransaction.note",
        "accountTransactionSpark.sparkTransferId",
        "accountTransactionLightning.lnInvoice",
        "accountTransactionSparkInvoice.sparkInvoice",
        "accountTransactionLightning.preImage",
        "accountTransactionLightning.paymentHash",
      ])
      .where("accountTransaction.accountId", "=", accountId)
      .where("accountTransaction.isDeleted", "is not", sqliteTrue)
  )

const reconciliationClaimsByAccountIdQuery = (accountId: AccountId) =>
  createQuery((db) =>
    db
      .selectFrom("reconciliationClaim")
      .innerJoin(
        "accountTransaction",
        "accountTransaction.id",
        "reconciliationClaim.accountTransactionId"
      )
      .select(["reconciliationClaim.paymentId"])
      .where("accountTransaction.accountId", "=", accountId)
      .where("reconciliationClaim.isDeleted", "is not", sqliteTrue)
  )

interface FakeTransfer {
  readonly id: string
  readonly status: string
  readonly type: string
  readonly valueSentByWallet: number
  readonly valueReceivedByWallet: number
  readonly transferDirection: string
  readonly updatedTime: Date | undefined
  readonly createdTime: Date | undefined
  readonly lnInvoice?: string | undefined
  readonly sparkInvoice: string | undefined
  readonly userRequest: unknown
}

class FakeSparkWallet {
  readonly disposals: unknown[] = []
  readonly getTransferIds: string[] = []
  readonly getTransfersCalls: Array<{
    readonly limit: number
    readonly offset: number
    readonly createdAfter: Date | undefined
  }> = []
  private readonly listeners = new Map<
    string,
    Set<(...args: ReadonlyArray<unknown>) => void>
  >()

  /** What the operators list; a test replaces it as transfers complete. */
  transfers: ReadonlyArray<FakeTransfer>
  /** Holds every `getTransfers` call, a sweep's, until it resolves. */
  getTransfersGate: Promise<void> = Promise.resolve()

  constructor(transfers: ReadonlyArray<FakeTransfer>) {
    this.transfers = transfers
  }

  async getTransfers(limit = 20, offset = 0, createdAfter?: Date) {
    this.getTransfersCalls.push({ limit, offset, createdAfter })
    await this.getTransfersGate

    // Mirrors the real SDK: `createdAfter` narrows the set pagination then
    // walks — "strictly after", per its own doc comment.
    const filtered =
      createdAfter === undefined
        ? this.transfers
        : this.transfers.filter(
            (transfer) =>
              transfer.createdTime !== undefined &&
              transfer.createdTime.getTime() > createdAfter.getTime()
          )
    const transfers = filtered.slice(offset, offset + limit)
    const nextOffset =
      offset + transfers.length < filtered.length
        ? offset + transfers.length
        : offset

    return {
      // FakeTransfer intentionally implements only the subset of
      // SparkWalletTransfer that the sync job reads (see its own narrower
      // `SparkTransfer` interface).
      transfers: transfers as unknown as SparkWalletTransfer[],
      offset: nextOffset,
    }
  }

  async getTransfer(id: string) {
    this.getTransferIds.push(id)
    return this.transfers.find((transfer) => transfer.id === id) as
      | SparkWalletTransfer
      | undefined
  }

  private on(
    event: string,
    listener: (...args: ReadonlyArray<unknown>) => void
  ): void {
    const listeners = this.listeners.get(event) ?? new Set()
    listeners.add(listener)
    this.listeners.set(event, listeners)
  }

  private off(
    event: string,
    listener: (...args: ReadonlyArray<unknown>) => void
  ): void {
    this.listeners.get(event)?.delete(listener)
  }

  subscribe(handlers: SharedSparkSyncWalletEventHandlers): () => void {
    const entries = Object.entries(handlers).filter(
      (entry): entry is [string, (...args: ReadonlyArray<unknown>) => void] =>
        entry[1] !== undefined
    )

    for (const [event, listener] of entries) {
      this.on(event, listener)
    }

    return () => {
      for (const [event, listener] of entries) {
        this.off(event, listener)
      }
    }
  }

  listenerCount(event: string): number {
    return this.listeners.get(event)?.size ?? 0
  }

  async [Symbol.asyncDispose](): Promise<void> {
    this.disposals.push(null)
    this.listeners.clear()
  }

  emit(event: string, ...args: ReadonlyArray<unknown>): void {
    for (const listener of this.listeners.get(event) ?? []) {
      listener(...args)
    }
  }

  /** `transfer:incoming` as the wallet delivers it: what the handlers return holds its claim. */
  announce(transfer: FakeTransfer): Promise<ReadonlyArray<unknown>> {
    return Promise.all(
      [...(this.listeners.get("transfer:incoming") ?? [])].map((listener) =>
        listener(transfer.id, Promise.resolve(transfer))
      )
    )
  }
}

/** `balance:update`'s balance: once a claim ended, and before it starts. */
const settledBalance = { available: 1234n, owned: 1234n, incoming: 0n }
const incomingBalance = { available: 0n, owned: 0n, incoming: 1234n }

const createCompletedTransfer = (
  override: Partial<FakeTransfer> = {}
): FakeTransfer => ({
  id: "spark-transfer-1",
  status: "TRANSFER_STATUS_COMPLETED",
  type: "TRANSFER",
  valueSentByWallet: 0,
  valueReceivedByWallet: 1234,
  transferDirection: "INCOMING",
  updatedTime: new Date("2026-05-27T10:00:00Z"),
  createdTime: new Date("2026-05-27T09:59:00Z"),
  sparkInvoice: "spark-invoice-1",
  userRequest: {
    invoice: {
      encodedInvoice: "lnbc1invoice",
      paymentHash: "payment-hash-1",
      memo: "Table 1",
    },
    paymentPreimage: "preimage-1",
  },
  ...override,
})

/** A Lightning payment the default transfer's invoice pays. */
const createSparkLightningPayment = (accountId: AccountId) =>
  createPayment({
    deviceId: null,
    billId: null,
    tableId: null,
    amount: NonNegativeInteger(12_900),
    currency: "CZK",
    tipAmount: NonNegativeInteger(0),
    canceledAt: null,
    expiresAt: null,
    spark: {
      accountId,
      amountSats: NonNegativeInteger(1_234),
      exchangeRate: PositiveNumber(1_500_000),
      exchangeRateSource: "yadio",
      exchangeRateFetchedAt: TimestampMs(1_700_000_000_000),
      lightning: {
        lnInvoice: NonEmptyStringSchema.decode("lnbc1invoice"),
        lightningReceiveRequestId: null,
        paymentHash: NonEmptyStringSchema.decode("payment-hash-1"),
        paymentPreimage: null,
      },
    },
  })

let uniqueSecretCounter = 0

const createUniqueSecret = (): SparkSecret =>
  (uniqueSecretCounter++).toString(16).padStart(32, "0") as SparkSecret

const createFakeWalletFactory =
  (secret: SparkSecret, wallet: FakeSparkWallet) =>
  async (receivedSecret: SparkSecret): Promise<FakeSparkWallet> =>
    receivedSecret === secret ? wallet : new FakeSparkWallet([])

describe("spark account transaction sync job", () => {
  test("stores completed Spark transfers from the periodic history check without duplicates", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun({
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    })
    const errors: unknown[] = []
    const secret = createUniqueSecret()
    const accountId = await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Spark account"),
        spark: {
          secret,
        },
      })
    )
    const transferId = `spark-transfer-${accountId}`
    const paymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(12_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        spark: {
          accountId,
          amountSats: NonNegativeInteger(1_234),
          exchangeRate: PositiveNumber(1_500_000),
          exchangeRateSource: "yadio",
          exchangeRateFetchedAt: TimestampMs(1_700_000_000_000),
          lightning: {
            lnInvoice: NonEmptyStringSchema.decode("lnbc1invoice"),
            lightningReceiveRequestId: null,
            paymentHash: NonEmptyStringSchema.decode("payment-hash-1"),
            paymentPreimage: null,
          },
        },
      })
    )
    const wallet = new FakeSparkWallet([
      createCompletedTransfer({
        id: transferId,
      }),
    ])
    const upsertSpy = vi.spyOn(evolu, "upsert")
    await using jobRun = testCreateRun({
      console: testCreateConsole(),
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
      fetch: unimplementedFetch,
      lockManager: createInProcessLockManager(),
      ...testJobStoreDeps(),
      onError: (error: unknown) => {
        errors.push(error)
      },
    })
    await using _job = await jobRun.ok(
      createSparkAccountTransactionSyncJob({
        walletFactory: createFakeWalletFactory(secret, wallet),
        recheckIntervalMs: 60_000,
      })
    )

    await expect
      .poll(() => evolu.loadQuery(sparkTransactionsByAccountIdQuery(accountId)))
      .toEqual([
        {
          accountId,
          amount: 1234,
          currency: "BTC",
          occurredAt: new Date("2026-05-27T10:00:00Z").getTime(),
          note: "Table 1",
          sparkTransferId: transferId,
          lnInvoice: "lnbc1invoice",
          sparkInvoice: "spark-invoice-1",
          preImage: "preimage-1",
          paymentHash: "payment-hash-1",
        },
      ])

    await expect
      .poll(() =>
        evolu.loadQuery(reconciliationClaimsByAccountIdQuery(accountId))
      )
      .toEqual([{ paymentId }])
    const writeCalls = upsertSpy.mock.calls.filter(
      (call) =>
        call[0] === "accountTransaction" || call[0] === "reconciliationClaim"
    )
    const completions = new Set(writeCalls.map((call) => call[2]?.onComplete))
    upsertSpy.mockRestore()
    expect(writeCalls).toHaveLength(2)
    expect(completions.size).toBe(1)
    expect(errors).toEqual([])
  })

  test("sweeps the last hour every minute and the 72 hours before its pointer every half hour", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const errors: unknown[] = []
    const secret = createUniqueSecret()
    await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Spark account"),
        spark: {
          secret,
        },
      })
    )
    // No transfers at all — this test only cares about what `createdAfter`
    // each `getTransfers` call carries, not about recording anything.
    const wallet = new FakeSparkWallet([])
    const clock = createTestDateDep(testFixedDate)
    await using jobRun = testCreateRun({
      console: testCreateConsole(),
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...clock,
      fetch: unimplementedFetch,
      lockManager: createInProcessLockManager(),
      ...testJobStoreDeps(),
      onError: (error: unknown) => {
        errors.push(error)
      },
    })
    await using _job = await jobRun.ok(
      createSparkAccountTransactionSyncJob({
        walletFactory: createFakeWalletFactory(secret, wallet),
        recheckIntervalMs: 10,
      })
    )

    // First sync: no pointer yet, so the sweep is unbounded.
    await expect
      .poll(() => wallet.getTransfersCalls.length)
      .toBeGreaterThanOrEqual(1)
    expect(wallet.getTransfersCalls[0]).toMatchObject({
      createdAfter: undefined,
    })

    // The next sweeps, on the recheck timer, look back only the last hour.
    await expect
      .poll(() => wallet.getTransfersCalls.length)
      .toBeGreaterThanOrEqual(2)
    expect(wallet.getTransfersCalls[1]).toMatchObject({
      createdAfter: subHours(testFixedDate, 1),
    })

    // Half an hour after the first, a sweep reaches back 72 hours before the
    // pointer that first sweep saved.
    clock.advance(30 * 60_000)
    await expect
      .poll(() =>
        wallet.getTransfersCalls.some(
          ({ createdAfter }) =>
            createdAfter?.getTime() === subHours(testFixedDate, 72).getTime()
        )
      )
      .toBe(true)
    expect(errors).toEqual([])
  })

  test("sweeps the 72 hours again once a deposit is confirmed, as its transfer may be older than an hour", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const errors: unknown[] = []
    const secret = createUniqueSecret()
    await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Spark account"),
        spark: { secret },
      })
    )
    const wallet = new FakeSparkWallet([])
    await using jobRun = testCreateRun({
      console: testCreateConsole(),
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(testFixedDate),
      fetch: unimplementedFetch,
      lockManager: createInProcessLockManager(),
      ...testJobStoreDeps(),
      onError: (error: unknown) => {
        errors.push(error)
      },
    })
    await using _job = await jobRun.ok(
      createSparkAccountTransactionSyncJob({
        walletFactory: createFakeWalletFactory(secret, wallet),
        recheckIntervalMs: 60_000,
      })
    )
    await expect.poll(() => wallet.getTransfersCalls.length).toBe(1)

    wallet.emit("balance:update", settledBalance)
    await expect.poll(() => wallet.getTransfersCalls.length).toBe(2)
    wallet.emit("deposit:confirmed")
    await expect.poll(() => wallet.getTransfersCalls.length).toBe(3)

    expect(
      wallet.getTransfersCalls.map(({ createdAfter }) => createdAfter)
    ).toEqual([
      undefined,
      subHours(testFixedDate, 1),
      subHours(testFixedDate, 72),
    ])
    expect(errors).toEqual([])
  })

  test("sweeps on a balance update only once nothing is incoming, after the claim", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const secret = createUniqueSecret()
    await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Spark account"),
        spark: { secret },
      })
    )
    const wallet = new FakeSparkWallet([])
    await using jobRun = testCreateRun({
      console: testCreateConsole(),
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(testFixedDate),
      fetch: unimplementedFetch,
      lockManager: createInProcessLockManager(),
      ...testJobStoreDeps(),
      onError: () => undefined,
    })
    await using _job = await jobRun.ok(
      createSparkAccountTransactionSyncJob({
        walletFactory: createFakeWalletFactory(secret, wallet),
        recheckIntervalMs: 60_000,
      })
    )
    await expect.poll(() => wallet.getTransfersCalls.length).toBe(1)

    wallet.emit("balance:update", incomingBalance)
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(wallet.getTransfersCalls).toHaveLength(1)

    wallet.emit("balance:update", settledBalance)
    await expect.poll(() => wallet.getTransfersCalls.length).toBe(2)
  })

  test("skips the sweep after a claim once its announced transfer is recorded", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const errors: unknown[] = []
    const secret = createUniqueSecret()
    const accountId = await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Spark account"),
        spark: { secret },
      })
    )
    const transfer = createCompletedTransfer({
      id: `spark-transfer-recorded-before-claim-${accountId}`,
      status: "TRANSFER_STATUS_SENDER_KEY_TWEAKED",
    })
    const wallet = new FakeSparkWallet([])
    await using jobRun = testCreateRun({
      console: testCreateConsole(),
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(testFixedDate),
      fetch: unimplementedFetch,
      lockManager: createInProcessLockManager(),
      ...testJobStoreDeps(),
      onError: (error: unknown) => {
        errors.push(error)
      },
    })
    await using _job = await jobRun.ok(
      createSparkAccountTransactionSyncJob({
        walletFactory: createFakeWalletFactory(secret, wallet),
        recheckIntervalMs: 60_000,
      })
    )
    await expect.poll(() => wallet.getTransfersCalls.length).toBe(1)

    wallet.emit("transfer:incoming", transfer.id, Promise.resolve(transfer))
    await expect
      .poll(() => evolu.loadQuery(sparkTransactionsByAccountIdQuery(accountId)))
      .toMatchObject([{ sparkTransferId: transfer.id }])
    wallet.emit("balance:update", incomingBalance)
    wallet.emit("balance:update", settledBalance)
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(wallet.getTransfersCalls).toHaveLength(1)

    // With no announcement since that claim, a balance update sweeps again.
    wallet.emit("balance:update", settledBalance)
    await expect.poll(() => wallet.getTransfersCalls.length).toBe(2)
    expect(errors).toEqual([])
  })

  test("sweeps after a claim whose announced transfer was not recorded", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const errors: unknown[] = []
    const console = testCreateConsole()
    const secret = createUniqueSecret()
    const accountId = await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Spark account"),
        spark: { secret },
      })
    )
    // A Lightning transfer announced before the SSP returns its request.
    const unrecorded = createCompletedTransfer({
      id: `spark-transfer-unrecorded-before-claim-${accountId}`,
      status: "TRANSFER_STATUS_SENDER_KEY_TWEAKED",
      sparkInvoice: undefined,
      userRequest: undefined,
    })
    const recorded = createCompletedTransfer({
      id: `spark-transfer-recorded-after-sweep-${accountId}`,
      status: "TRANSFER_STATUS_SENDER_KEY_TWEAKED",
    })
    const wallet = new FakeSparkWallet([])
    await using jobRun = testCreateRun({
      console,
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(testFixedDate),
      fetch: unimplementedFetch,
      lockManager: createInProcessLockManager(),
      ...testJobStoreDeps(),
      onError: (error: unknown) => {
        errors.push(error)
      },
    })
    await using _job = await jobRun.ok(
      createSparkAccountTransactionSyncJob({
        walletFactory: createFakeWalletFactory(secret, wallet),
        recheckIntervalMs: 60_000,
      })
    )
    await expect.poll(() => wallet.getTransfersCalls.length).toBe(1)

    wallet.emit("transfer:incoming", unrecorded.id, Promise.resolve(unrecorded))
    await expect
      .poll(() =>
        console
          .getEntriesSnapshot()
          .some(
            (entry) => entry.args[0] === "Ignored incomplete Spark transfer."
          )
      )
      .toBe(true)
    wallet.emit("balance:update", settledBalance)
    await expect.poll(() => wallet.getTransfersCalls.length).toBe(2)

    // That sweep covered it, so it does not keep the next claim, of a
    // transfer that is recorded, from skipping its sweep.
    wallet.emit("transfer:incoming", recorded.id, Promise.resolve(recorded))
    await expect
      .poll(() => evolu.loadQuery(sparkTransactionsByAccountIdQuery(accountId)))
      .toMatchObject([{ sparkTransferId: recorded.id }])
    wallet.emit("balance:update", settledBalance)
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(wallet.getTransfersCalls).toHaveLength(2)
    expect(errors).toEqual([])
  })

  test("checks a page of recorded transfers in one query, without taking each transfer's lock", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const errors: unknown[] = []
    const secret = createUniqueSecret()
    await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Spark account"),
        spark: { secret },
      })
    )
    // Within the last hour, so the recent sweep lists them too.
    const transfers = [1, 2, 3].map((index) =>
      createCompletedTransfer({
        id: `spark-transfer-page-${index}-${secret}`,
        createdTime: new Date(testFixedDate.getTime() - index * 60_000),
        updatedTime: new Date(testFixedDate.getTime() - index * 60_000),
      })
    )
    const wallet = new FakeSparkWallet(transfers)
    const lockManager = createInProcessLockManager()
    const transferLocks: string[] = []
    const console = testCreateConsole()
    await using jobRun = testCreateRun({
      console,
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(testFixedDate),
      fetch: unimplementedFetch,
      lockManager: {
        ...lockManager,
        request: ((name: string, ...rest: ReadonlyArray<unknown>) => {
          if (name.startsWith("spark-transfer-")) transferLocks.push(name)
          return (lockManager.request as (...args: unknown[]) => unknown)(
            name,
            ...rest
          )
        }) as typeof lockManager.request,
      },
      ...testJobStoreDeps(),
      onError: (error: unknown) => {
        errors.push(error)
      },
    })
    await using _job = await jobRun.ok(
      createSparkAccountTransactionSyncJob({
        walletFactory: createFakeWalletFactory(secret, wallet),
        recheckIntervalMs: 60_000,
      })
    )
    // The snapshot empties the console, so the sweeps are counted here.
    let sweeps = 0
    const finishedSweeps = () => {
      sweeps += console
        .getEntriesSnapshot()
        .filter(
          (entry) => entry.args[0] === "Finished Spark transfer history sync."
        ).length
      return sweeps
    }
    await expect.poll(finishedSweeps).toBe(1)
    expect(transferLocks).toHaveLength(3)

    wallet.emit("balance:update", settledBalance)
    await expect.poll(finishedSweeps).toBe(2)

    expect(wallet.getTransfersCalls[1]).toMatchObject({
      createdAfter: subHours(testFixedDate, 1),
    })
    expect(transferLocks).toHaveLength(3)
    expect(errors).toEqual([])
  })

  test.each([
    { name: "half an hour behind", behindMs: 30 * 60_000, written: false },
    { name: "two hours behind", behindMs: 2 * 60 * 60_000, written: true },
    {
      name: "an hour ahead of the clock",
      behindMs: -60 * 60_000,
      written: true,
    },
  ])(
    "writes the sync pointer again only once a sweep moves it an hour, or pulls it back to now: $name",
    async ({ behindMs, written }) => {
      await using testEvolu = await createEvoluTest()
      const { evolu } = testEvolu
      await using run = testCreateRun(evoluTestDeps(evolu))
      const errors: unknown[] = []
      const console = testCreateConsole()
      const secret = createUniqueSecret()
      const accountId = await run.ok(
        createAccount({
          deviceId: null,
          name: NonEmptyString255("Spark account"),
          spark: { secret },
        })
      )
      await runMutationWithCompletion((options) =>
        evolu.upsert(
          "sparkAccountSyncPointer",
          {
            id: accountId,
            lastSyncedAt: TimestampMs(testFixedDate.getTime() - behindMs),
          },
          { ...options, owner: evolu.appOwner }
        )
      )
      const upsertSpy = vi.spyOn(evolu, "upsert")
      await using jobRun = testCreateRun({
        console,
        ...evoluTestDeps(evolu),
        ...testEvolu.deviceAccount,
        ...createTestDateDep(testFixedDate),
        fetch: unimplementedFetch,
        lockManager: createInProcessLockManager(),
        ...testJobStoreDeps(),
        onError: (error: unknown) => {
          errors.push(error)
        },
      })
      await using _job = await jobRun.ok(
        createSparkAccountTransactionSyncJob({
          walletFactory: createFakeWalletFactory(
            secret,
            new FakeSparkWallet([])
          ),
          recheckIntervalMs: 60_000,
        })
      )

      // Logged after the pointer would have been written.
      await expect
        .poll(() =>
          console
            .getEntriesSnapshot()
            .some(
              (entry) =>
                entry.args[0] === "Finished Spark transfer history sync."
            )
        )
        .toBe(true)
      expect(
        upsertSpy.mock.calls.some(
          ([table]) => table === "sparkAccountSyncPointer"
        )
      ).toBe(written)
      expect(errors).toEqual([])
    }
  )

  test("retries reconciliation for a Spark transfer already recorded but never claimed", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun({
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    })
    const errors: unknown[] = []
    const secret = createUniqueSecret()
    const accountId = await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Spark account"),
        spark: {
          secret,
        },
      })
    )
    const transferId = `spark-transfer-${accountId}`
    const paymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(12_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        spark: {
          accountId,
          amountSats: NonNegativeInteger(1_234),
          exchangeRate: PositiveNumber(1_500_000),
          exchangeRateSource: "yadio",
          exchangeRateFetchedAt: TimestampMs(1_700_000_000_000),
          lightning: {
            lnInvoice: NonEmptyStringSchema.decode("lnbc1invoice"),
            lightningReceiveRequestId: null,
            paymentHash: NonEmptyStringSchema.decode("payment-hash-1"),
            paymentPreimage: null,
          },
        },
      })
    )
    // Simulates a prior sync that recorded the transfer but crashed (or
    // threw) before it got a chance to reconcile it — the existing-row check
    // in `recordTransfer` used to short-circuit on every later sync without
    // ever retrying reconciliation for it.
    await run.ok(
      createAccountTransaction({
        accountId,
        amount: Integer(1_234),
        currency: "BTC",
        occurredAt: Date.parse("2026-05-27T10:00:00.000Z"),
        note: null,
        internalTransferGroupId: null,
        source: {
          deviceId: null,
          source: "auto",
        },
        spark: {
          sparkTransferId: NonEmptyStringSchema.decode(transferId),
          lightning: {
            lnInvoice: NonEmptyStringSchema.decode("lnbc1invoice"),
            preImage: NonEmptyStringSchema.decode("preimage-1"),
            paymentHash: NonEmptyStringSchema.decode("payment-hash-1"),
          },
        },
      })
    )
    const wallet = new FakeSparkWallet([
      createCompletedTransfer({
        id: transferId,
      }),
    ])
    await using jobRun = testCreateRun({
      console: testCreateConsole(),
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
      fetch: unimplementedFetch,
      lockManager: createInProcessLockManager(),
      ...testJobStoreDeps(),
      onError: (error: unknown) => {
        errors.push(error)
      },
    })
    await using _job = await jobRun.ok(
      createSparkAccountTransactionSyncJob({
        walletFactory: createFakeWalletFactory(secret, wallet),
        recheckIntervalMs: 10,
      })
    )

    await expect
      .poll(() =>
        evolu.loadQuery(reconciliationClaimsByAccountIdQuery(accountId))
      )
      .toEqual([{ paymentId }])

    // Still exactly one account transaction — the retry reconciled the
    // existing row rather than recording a duplicate.
    expect(
      await evolu.loadQuery(sparkTransactionsByAccountIdQuery(accountId))
    ).toHaveLength(1)
    expect(errors).toEqual([])
  })

  test("records a claimed transfer live and removes listeners on dispose", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const errors: unknown[] = []
    const secret = createUniqueSecret()
    const accountId = await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Spark account"),
        spark: {
          secret,
        },
      })
    )
    const transferId = `spark-transfer-live-${accountId}`
    const wallet = new FakeSparkWallet([
      createCompletedTransfer({
        id: transferId,
        valueSentByWallet: 2100,
        valueReceivedByWallet: 0,
        transferDirection: "OUTGOING",
      }),
    ])
    {
      await using jobRun = testCreateRun({
        console: testCreateConsole(),
        ...evoluTestDeps(evolu),
        ...testEvolu.deviceAccount,
        ...createTestDateDep(),
        fetch: unimplementedFetch,
        lockManager: createInProcessLockManager(),
        ...testJobStoreDeps(),
        onError: (error: unknown) => {
          errors.push(error)
        },
      })
      await using _job = await jobRun.ok(
        createSparkAccountTransactionSyncJob({
          walletFactory: createFakeWalletFactory(secret, wallet),
          recheckIntervalMs: 60_000,
        })
      )

      await expect
        .poll(() => wallet.listenerCount(SparkWalletEvent.TransferClaimed))
        .toBe(1)

      wallet.emit(SparkWalletEvent.TransferClaimed, transferId)

      await expect
        .poll(() =>
          evolu.loadQuery(sparkTransactionsByAccountIdQuery(accountId))
        )
        .toMatchObject([
          {
            amount: -2100,
            sparkTransferId: transferId,
            lnInvoice: "lnbc1invoice",
            sparkInvoice: "spark-invoice-1",
            preImage: "preimage-1",
            paymentHash: "payment-hash-1",
          },
        ])
    }

    wallet.emit(SparkWalletEvent.TransferClaimed, transferId)

    expect(wallet.disposals).toHaveLength(1)
    expect(errors).toEqual([])
  })

  test("recovers a transfer claimed before the sync job could subscribe, via the fallback history sync", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const errors: unknown[] = []
    const secret = createUniqueSecret()
    const accountId = await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Spark account"),
        spark: {
          secret,
        },
      })
    )
    const transferId = `spark-transfer-before-subscribe-${accountId}`
    const wallet = new FakeSparkWallet([
      createCompletedTransfer({
        id: transferId,
      }),
    ])
    await using jobRun = testCreateRun({
      console: testCreateConsole(),
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
      fetch: unimplementedFetch,
      lockManager: createInProcessLockManager(),
      ...testJobStoreDeps(),
      onError: (error: unknown) => {
        errors.push(error)
      },
    })
    await using _job = await jobRun.ok(
      createSparkAccountTransactionSyncJob({
        // Simulates the shared wallet instance emitting an event before the
        // sync job's init() has had a chance to call subscribe() on it -
        // the event is missed, but the fallback history sync (also run by
        // init()) still records the transfer.
        walletFactory: async (receivedSecret) => {
          const selectedWallet =
            receivedSecret === secret ? wallet : new FakeSparkWallet([])
          selectedWallet.emit(SparkWalletEvent.TransferClaimed, transferId)
          return selectedWallet
        },
        recheckIntervalMs: 60_000,
      })
    )

    await expect
      .poll(() => evolu.loadQuery(sparkTransactionsByAccountIdQuery(accountId)))
      .toMatchObject([
        {
          amount: 1234,
          sparkTransferId: transferId,
        },
      ])
    expect(errors).toEqual([])
  })

  test("retries wallet initialization after a transient failure", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const errors: unknown[] = []
    const secret = createUniqueSecret()
    const accountId = await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Spark account"),
        spark: {
          secret,
        },
      })
    )
    const transferId = `spark-transfer-retry-${accountId}`
    const wallet = new FakeSparkWallet([
      createCompletedTransfer({
        id: transferId,
      }),
    ])
    let initializationAttempts = 0
    await using jobRun = testCreateRun({
      console: testCreateConsole(),
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
      fetch: unimplementedFetch,
      lockManager: createInProcessLockManager(),
      ...testJobStoreDeps(),
      onError: (error: unknown) => {
        errors.push(error)
      },
    })
    await using _job = await jobRun.ok(
      createSparkAccountTransactionSyncJob({
        walletFactory: async (receivedSecret) => {
          initializationAttempts += 1
          if (receivedSecret === secret && initializationAttempts === 1) {
            throw new Error("Temporary Spark wallet failure")
          }

          return receivedSecret === secret ? wallet : new FakeSparkWallet([])
        },
        recheckIntervalMs: 10,
      })
    )

    await expect
      .poll(() => evolu.loadQuery(sparkTransactionsByAccountIdQuery(accountId)))
      .toMatchObject([
        {
          sparkTransferId: transferId,
        },
      ])

    expect(initializationAttempts).toBeGreaterThanOrEqual(2)
    expect(errors).toHaveLength(1)
  })

  test("backs off starting a wallet that keeps failing, doubling the ticks it waits", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const errors: unknown[] = []
    await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Spark account"),
        spark: { secret: createUniqueSecret() },
      })
    )
    let initializationAttempts = 0
    await using jobRun = testCreateRun({
      console: testCreateConsole(),
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
      fetch: unimplementedFetch,
      lockManager: createInProcessLockManager(),
      ...testJobStoreDeps(),
      onError: (error: unknown) => {
        errors.push(error)
      },
    })
    await using _job = await jobRun.ok(
      createSparkAccountTransactionSyncJob({
        walletFactory: async () => {
          initializationAttempts += 1
          throw new Error("Spark operators unreachable")
        },
        recheckIntervalMs: 10,
      })
    )

    // About 30 ticks: at start, then after 1, 2, 4, 8 and 16 ticks, where
    // trying on every tick would make about 30 attempts.
    await new Promise((resolve) => setTimeout(resolve, 300))

    expect(initializationAttempts).toBeGreaterThanOrEqual(3)
    expect(initializationAttempts).toBeLessThanOrEqual(8)
    expect(errors).toHaveLength(initializationAttempts)
  })

  test("does not retry wallet initialization after disposal", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const errors: unknown[] = []
    const secret = createUniqueSecret()
    await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Spark account"),
        spark: {
          secret,
        },
      })
    )
    let initializationAttempts = 0
    await using jobRun = testCreateRun({
      console: testCreateConsole(),
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
      fetch: unimplementedFetch,
      lockManager: createInProcessLockManager(),
      ...testJobStoreDeps(),
      onError: (error: unknown) => {
        errors.push(error)
      },
    })
    const job = await jobRun.ok(
      createSparkAccountTransactionSyncJob({
        walletFactory: async () => {
          initializationAttempts += 1
          throw new Error("Temporary Spark wallet failure")
        },
        recheckIntervalMs: 1_000,
      })
    )

    await expect.poll(() => errors).toHaveLength(1)
    await job[Symbol.asyncDispose]()
    await new Promise((resolve) => setTimeout(resolve, 30))

    expect(initializationAttempts).toBe(1)
  })

  test("records completed Spark transfers without a BOLT11 invoice when Spark invoice exists", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const errors: unknown[] = []
    const secret = createUniqueSecret()
    const accountId = await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Spark account"),
        spark: {
          secret,
        },
      })
    )
    const transferId = `spark-transfer-without-bolt11-${accountId}`
    const wallet = new FakeSparkWallet([
      createCompletedTransfer({
        id: transferId,
        userRequest: undefined,
      }),
    ])
    await using jobRun = testCreateRun({
      console: testCreateConsole(),
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
      fetch: unimplementedFetch,
      lockManager: createInProcessLockManager(),
      ...testJobStoreDeps(),
      onError: (error: unknown) => {
        errors.push(error)
      },
    })
    await using _job = await jobRun.ok(
      createSparkAccountTransactionSyncJob({
        walletFactory: createFakeWalletFactory(secret, wallet),
        recheckIntervalMs: 10,
      })
    )

    await expect
      .poll(() => evolu.loadQuery(sparkTransactionsByAccountIdQuery(accountId)))
      .toEqual([
        {
          accountId,
          amount: 1234,
          currency: "BTC",
          occurredAt: new Date("2026-05-27T10:00:00Z").getTime(),
          note: null,
          sparkTransferId: transferId,
          lnInvoice: null,
          sparkInvoice: "spark-invoice-1",
          preImage: null,
          paymentHash: null,
        },
      ])

    expect(errors).toEqual([])
  })

  test("ignores completed Spark transfers without a Spark or BOLT11 invoice", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const errors: unknown[] = []
    const secret = createUniqueSecret()
    const accountId = await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Spark account"),
        spark: {
          secret,
        },
      })
    )
    const transferId = `spark-transfer-without-identifier-${accountId}`
    const wallet = new FakeSparkWallet([
      createCompletedTransfer({
        id: transferId,
        sparkInvoice: undefined,
        userRequest: undefined,
      }),
    ])
    await using jobRun = testCreateRun({
      console: testCreateConsole(),
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
      fetch: unimplementedFetch,
      lockManager: createInProcessLockManager(),
      ...testJobStoreDeps(),
      onError: (error: unknown) => {
        errors.push(error)
      },
    })
    await using _job = await jobRun.ok(
      createSparkAccountTransactionSyncJob({
        walletFactory: createFakeWalletFactory(secret, wallet),
        recheckIntervalMs: 10,
      })
    )

    await new Promise((resolve) => setTimeout(resolve, 30))

    expect(
      await evolu.loadQuery(sparkTransactionsByAccountIdQuery(accountId))
    ).toEqual([])
    expect(errors).toEqual([])
  })
  test("settles what the wallet holds the claim for once the announced transfer is recorded", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun({
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    })
    const secret = createUniqueSecret()
    const accountId = await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Spark account"),
        spark: { secret },
      })
    )
    const paymentId = await run.orThrow(createSparkLightningPayment(accountId))
    const transfer = createCompletedTransfer({
      id: `spark-transfer-held-claim-${accountId}`,
      status: "TRANSFER_STATUS_SENDER_KEY_TWEAKED",
      sparkInvoice: undefined,
    })
    const wallet = new FakeSparkWallet([])
    await using jobRun = testCreateRun({
      console: testCreateConsole(),
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
      fetch: unimplementedFetch,
      lockManager: createInProcessLockManager(),
      ...testJobStoreDeps(),
      onError: () => undefined,
    })
    await using _job = await jobRun.ok(
      createSparkAccountTransactionSyncJob({
        walletFactory: createFakeWalletFactory(secret, wallet),
        recheckIntervalMs: 60_000,
      })
    )
    await expect.poll(() => wallet.listenerCount("transfer:incoming")).toBe(1)

    await wallet.announce(transfer)

    // Settled only once the record is written, so the claim follows it.
    expect(
      await evolu.loadQuery(reconciliationClaimsByAccountIdQuery(accountId))
    ).toEqual([{ paymentId }])
  })

  test("records an incoming transfer as soon as it arrives, before its claim", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun({
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    })
    const errors: unknown[] = []
    const secret = createUniqueSecret()
    const accountId = await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Spark account"),
        spark: { secret },
      })
    )
    const paymentId = await run.orThrow(createSparkLightningPayment(accountId))
    const transfer = createCompletedTransfer({
      id: `spark-transfer-incoming-${accountId}`,
      status: "TRANSFER_STATUS_SENDER_KEY_TWEAKED",
      sparkInvoice: undefined,
    })
    // Neither a sweep nor `getTransfer` finds it: only the stream announced it.
    const wallet = new FakeSparkWallet([])
    await using jobRun = testCreateRun({
      console: testCreateConsole(),
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
      fetch: unimplementedFetch,
      lockManager: createInProcessLockManager(),
      ...testJobStoreDeps(),
      onError: (error: unknown) => {
        errors.push(error)
      },
    })
    await using _job = await jobRun.ok(
      createSparkAccountTransactionSyncJob({
        walletFactory: createFakeWalletFactory(secret, wallet),
        recheckIntervalMs: 60_000,
      })
    )
    await expect.poll(() => wallet.listenerCount("transfer:incoming")).toBe(1)

    wallet.emit("transfer:incoming", transfer.id, Promise.resolve(transfer))

    await expect
      .poll(() =>
        evolu.loadQuery(reconciliationClaimsByAccountIdQuery(accountId))
      )
      .toEqual([{ paymentId }])
    expect(
      await evolu.loadQuery(sparkTransactionsByAccountIdQuery(accountId))
    ).toMatchObject([
      {
        amount: 1234,
        sparkTransferId: transfer.id,
        lnInvoice: "lnbc1invoice",
        preImage: "preimage-1",
      },
    ])
    expect(
      await run.ok(
        loadPaymentStatus({
          id: paymentId,
          canceledAt: null,
          confirmedPaidAt: null,
          expiresAt: null,
        })
      )
    ).toBe("paid")
    expect(wallet.getTransferIds).toEqual([])
    expect(errors).toEqual([])
  })

  test("records an arriving transfer without waiting behind a sweep", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const errors: unknown[] = []
    const secret = createUniqueSecret()
    const accountId = await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Spark account"),
        spark: { secret },
      })
    )
    const transfer = createCompletedTransfer({
      id: `spark-transfer-behind-sweep-${accountId}`,
      status: "TRANSFER_STATUS_SENDER_KEY_TWEAKED",
    })
    const wallet = new FakeSparkWallet([])
    const sweep = Promise.withResolvers<void>()
    wallet.getTransfersGate = sweep.promise
    await using jobRun = testCreateRun({
      console: testCreateConsole(),
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
      fetch: unimplementedFetch,
      lockManager: createInProcessLockManager(),
      ...testJobStoreDeps(),
      onError: (error: unknown) => {
        errors.push(error)
      },
    })
    await using _job = await jobRun.ok(
      createSparkAccountTransactionSyncJob({
        walletFactory: createFakeWalletFactory(secret, wallet),
        recheckIntervalMs: 60_000,
      })
    )
    // Released before the job is disposed, which waits for the sweep.
    using _releaseSweep = { [Symbol.dispose]: () => sweep.resolve() }
    await expect.poll(() => wallet.getTransfersCalls.length).toBe(1)

    wallet.emit("transfer:incoming", transfer.id, Promise.resolve(transfer))

    await expect
      .poll(() => evolu.loadQuery(sparkTransactionsByAccountIdQuery(accountId)))
      .toMatchObject([{ sparkTransferId: transfer.id }])
    expect(wallet.getTransfersCalls).toHaveLength(1)
    expect(errors).toEqual([])
  })

  test("leaves an arriving Lightning transfer whose request the SSP does not return yet to the sweep after it completes", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const errors: unknown[] = []
    const console = testCreateConsole()
    const secret = createUniqueSecret()
    const accountId = await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Spark account"),
        spark: { secret },
      })
    )
    // Within the last hour, so the recent sweep lists it.
    const completed = createCompletedTransfer({
      id: `spark-transfer-without-request-${accountId}`,
      sparkInvoice: undefined,
      createdTime: new Date(testFixedDate.getTime() - 60_000),
      updatedTime: testFixedDate,
    })
    const wallet = new FakeSparkWallet([])
    await using jobRun = testCreateRun({
      console,
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(testFixedDate),
      fetch: unimplementedFetch,
      lockManager: createInProcessLockManager(),
      ...testJobStoreDeps(),
      onError: (error: unknown) => {
        errors.push(error)
      },
    })
    await using _job = await jobRun.ok(
      createSparkAccountTransactionSyncJob({
        walletFactory: createFakeWalletFactory(secret, wallet),
        recheckIntervalMs: 60_000,
      })
    )
    await expect.poll(() => wallet.listenerCount("transfer:incoming")).toBe(1)

    wallet.emit(
      "transfer:incoming",
      completed.id,
      Promise.resolve({
        ...completed,
        status: "TRANSFER_STATUS_SENDER_KEY_TWEAKED",
        userRequest: undefined,
      })
    )

    await expect
      .poll(() =>
        console
          .getEntriesSnapshot()
          .some(
            (entry) => entry.args[0] === "Ignored incomplete Spark transfer."
          )
      )
      .toBe(true)
    expect(
      await evolu.loadQuery(sparkTransactionsByAccountIdQuery(accountId))
    ).toEqual([])

    wallet.transfers = [completed]
    wallet.emit("balance:update", settledBalance)

    await expect
      .poll(() => evolu.loadQuery(sparkTransactionsByAccountIdQuery(accountId)))
      .toMatchObject([
        {
          sparkTransferId: completed.id,
          lnInvoice: "lnbc1invoice",
          preImage: "preimage-1",
        },
      ])
    expect(errors).toEqual([])
  })

  test("checks a recorded transfer locally before fetching it on transfer:claimed", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun({
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    })
    const errors: unknown[] = []
    const secret = createUniqueSecret()
    const accountId = await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Spark account"),
        spark: { secret },
      })
    )
    const transferId = `spark-transfer-recorded-${accountId}`
    const paymentId = await run.orThrow(createSparkLightningPayment(accountId))
    // Recorded on `transfer:incoming` and not claimed yet, so the claim
    // written below can only come from the `transfer:claimed` path.
    await run.ok(
      createAccountTransaction({
        accountId,
        amount: Integer(1_234),
        currency: "BTC",
        occurredAt: Date.parse("2026-05-27T10:00:00.000Z"),
        note: null,
        internalTransferGroupId: null,
        source: { deviceId: null, source: "auto" },
        spark: {
          sparkTransferId: NonEmptyStringSchema.decode(transferId),
          lightning: {
            lnInvoice: NonEmptyStringSchema.decode("lnbc1invoice"),
            preImage: NonEmptyStringSchema.decode("preimage-1"),
            paymentHash: NonEmptyStringSchema.decode("payment-hash-1"),
          },
        },
      })
    )
    const wallet = new FakeSparkWallet([])
    await using jobRun = testCreateRun({
      console: testCreateConsole(),
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
      fetch: unimplementedFetch,
      lockManager: createInProcessLockManager(),
      ...testJobStoreDeps(),
      onError: (error: unknown) => {
        errors.push(error)
      },
    })
    await using _job = await jobRun.ok(
      createSparkAccountTransactionSyncJob({
        walletFactory: createFakeWalletFactory(secret, wallet),
        recheckIntervalMs: 60_000,
      })
    )
    await expect
      .poll(() => wallet.listenerCount(SparkWalletEvent.TransferClaimed))
      .toBe(1)

    wallet.emit(SparkWalletEvent.TransferClaimed, transferId)

    await expect
      .poll(() =>
        evolu.loadQuery(reconciliationClaimsByAccountIdQuery(accountId))
      )
      .toEqual([{ paymentId }])
    expect(wallet.getTransferIds).toEqual([])
    expect(errors).toEqual([])
  })
})

describe("spark account transaction sync job, awaited payments", () => {
  /**
   * A job over a fresh database with one Spark account and the default
   * transfer's Lightning payment, the awaited payments in the test's hands
   * and every `loadQuery` spied on.
   */
  const startJob = async () => {
    const testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const run = testCreateRun({
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    })
    const secret = createUniqueSecret()
    const accountId = await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Spark account"),
        spark: { secret },
      })
    )
    const paymentId = await run.orThrow(createSparkLightningPayment(accountId))
    const loadQuery = vi.spyOn(evolu, "loadQuery")
    const awaitedPayments = createAwaitedPayments()
    const errors: unknown[] = []
    const wallet = new FakeSparkWallet([])
    const jobRun = testCreateRun({
      console: testCreateConsole(),
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
      fetch: unimplementedFetch,
      lockManager: createInProcessLockManager(),
      ...testJobStoreDeps(),
      awaitedPayments,
      onError: (error: unknown) => {
        errors.push(error)
      },
    })
    const job = await jobRun.ok(
      createSparkAccountTransactionSyncJob({
        walletFactory: createFakeWalletFactory(secret, wallet),
        recheckIntervalMs: 60_000,
      })
    )
    await expect.poll(() => wallet.listenerCount("transfer:incoming")).toBe(1)
    const awaited: AwaitedPayment = {
      paymentId,
      accountId,
      amountSats: NonNegativeInteger(1234),
      lnInvoice: NonEmptyStringSchema.decode("lnbc1invoice"),
      sparkInvoice: null,
    }
    const transfer = createCompletedTransfer({
      id: `spark-transfer-awaited-${accountId}`,
      status: "TRANSFER_STATUS_SENDER_KEY_TWEAKED",
      sparkInvoice: undefined,
    })
    const candidateQuery = sparkReconciliationCandidateByValuesQuery({
      accountId,
      amount: awaited.amountSats,
      lnInvoice: awaited.lnInvoice,
      sparkInvoice: null,
    })
    return {
      evolu,
      accountId,
      paymentId,
      awaitedPayments,
      awaited,
      transfer,
      wallet,
      errors,
      queriedCandidates: () =>
        loadQuery.mock.calls.some(([query]) => query === candidateQuery),
      [Symbol.asyncDispose]: async () => {
        await job[Symbol.asyncDispose]()
        await jobRun[Symbol.asyncDispose]()
        await run[Symbol.asyncDispose]()
        await testEvolu[Symbol.asyncDispose]()
      },
    }
  }

  test("records an awaited payment's claim without querying for candidates, and signals it", async () => {
    await using setup = await startJob()
    const onRecorded = vi.fn()
    using _registration = setup.awaitedPayments.await(setup.awaited, onRecorded)

    await setup.wallet.announce(setup.transfer)

    expect(
      await setup.evolu.loadQuery(
        reconciliationClaimsByAccountIdQuery(setup.accountId)
      )
    ).toEqual([{ paymentId: setup.paymentId }])
    expect(setup.queriedCandidates()).toBe(false)
    expect(onRecorded).toHaveBeenCalledTimes(1)
    expect(setup.errors).toEqual([])
  })

  test("queries for candidates when no registration matches, and still signals the payment it finds", async () => {
    await using setup = await startJob()
    const onRecorded = vi.fn()
    using _registration = setup.awaitedPayments.await(
      { ...setup.awaited, amountSats: NonNegativeInteger(1235) },
      onRecorded
    )

    await setup.wallet.announce(setup.transfer)

    expect(
      await setup.evolu.loadQuery(
        reconciliationClaimsByAccountIdQuery(setup.accountId)
      )
    ).toEqual([{ paymentId: setup.paymentId }])
    expect(setup.queriedCandidates()).toBe(true)
    expect(onRecorded).toHaveBeenCalledTimes(1)
    expect(setup.errors).toEqual([])
  })

  test("signals once the mutation is queued, before it completes", async () => {
    await using setup = await startJob()
    const events: string[] = []
    const upsert = setup.evolu.upsert.bind(setup.evolu)
    vi.spyOn(setup.evolu, "upsert").mockImplementation(((
      table: string,
      values: unknown,
      options?: { readonly onComplete?: () => void }
    ) => {
      events.push(`upsert:${table}`)
      return (upsert as (...args: ReadonlyArray<unknown>) => unknown)(
        table,
        values,
        {
          ...options,
          onComplete: () => {
            events.push("complete")
            options?.onComplete?.()
          },
        }
      )
    }) as typeof setup.evolu.upsert)
    using _registration = setup.awaitedPayments.await(setup.awaited, () => {
      events.push("signal")
    })

    await setup.wallet.announce(setup.transfer)

    const signalAt = events.indexOf("signal")
    expect(signalAt).toBeGreaterThan(
      events.indexOf("upsert:reconciliationClaim")
    )
    expect(events.indexOf("upsert:reconciliationClaim")).toBeGreaterThan(-1)
    expect(events.slice(0, signalAt)).not.toContain("complete")
    expect(events.slice(signalAt)).toContain("complete")
  })

  test("sends no signal for a duplicate or an ignored transfer", async () => {
    await using setup = await startJob()
    // Recorded before anybody awaits it.
    await setup.wallet.announce(setup.transfer)
    const onRecorded = vi.fn()
    using _registration = setup.awaitedPayments.await(setup.awaited, onRecorded)

    await setup.wallet.announce(setup.transfer)
    await setup.wallet.announce(
      createCompletedTransfer({
        id: `spark-transfer-expired-${setup.accountId}`,
        status: "TRANSFER_STATUS_EXPIRED",
        sparkInvoice: undefined,
      })
    )

    expect(onRecorded).not.toHaveBeenCalled()
    expect(
      await setup.evolu.loadQuery(
        sparkTransactionsByAccountIdQuery(setup.accountId)
      )
    ).toHaveLength(1)
    expect(setup.errors).toEqual([])
  })
})

describe("spark account transaction sync job, withdrawals", () => {
  const sourcesQuery = (accountId: AccountId) =>
    createQuery((db) =>
      db
        .selectFrom("accountTransactionSource")
        .innerJoin(
          "accountTransaction",
          "accountTransaction.id",
          "accountTransactionSource.accountTransactionId"
        )
        .select(["accountTransactionSource.id"])
        .where("accountTransaction.accountId", "=", accountId)
    )

  const recordLightningWithdrawal = async (
    evolu: EvoluDep["evolu"],
    accountId: AccountId,
    sparkTransferId: string
  ) => {
    const id = createRowId<"Withdrawal">()
    await runMutationWithCompletion((options) => {
      const mutationOptions = { ...options, owner: evolu.appOwner }
      evolu.upsert(
        "withdrawal",
        {
          id,
          accountId,
          deviceId: null,
          amountSats: PositiveInteger(1000),
          accountTransactionId: createIdFromString<"AccountTransaction">(
            `accountTransaction:spark:${sparkTransferId}`
          ),
          failedAt: null,
          failureReason: null,
        },
        mutationOptions
      )
      evolu.upsert(
        "withdrawalLightning",
        {
          id,
          lightningAddress: null,
          lnInvoice: NonEmptyStringSchema.decode("lnbc1invoice"),
          sparkTransferId: NonEmptyStringSchema.decode(sparkTransferId),
          maxFeeSats: NonNegativeInteger(13),
        },
        mutationOptions
      )
    })
  }

  const startJob = async (
    transfers: ReadonlyArray<FakeTransfer>,
    {
      recheckIntervalMs = 10,
      withdrawalRecheckIntervalMs,
    }: {
      readonly recheckIntervalMs?: number
      readonly withdrawalRecheckIntervalMs?: number
    } = {}
  ) => {
    const testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const secret = createUniqueSecret()
    const accountId = await run.ok(
      createAccount({
        deviceId: null,
        name: NonEmptyString255("Spark account"),
        spark: { secret },
      })
    )
    const errors: unknown[] = []
    const wallet = new FakeSparkWallet(transfers)
    const start = async () => {
      const jobRun = testCreateRun({
        console: testCreateConsole(),
        ...evoluTestDeps(evolu),
        ...testEvolu.deviceAccount,
        ...createTestDateDep(),
        fetch: unimplementedFetch,
        lockManager: createInProcessLockManager(),
        ...testJobStoreDeps(),
        onError: (error: unknown) => {
          errors.push(error)
        },
      })
      const job = await jobRun.ok(
        createSparkAccountTransactionSyncJob({
          walletFactory: createFakeWalletFactory(secret, wallet),
          recheckIntervalMs,
          withdrawalRecheckIntervalMs,
        })
      )
      return {
        async [Symbol.asyncDispose]() {
          await job[Symbol.asyncDispose]()
          await jobRun[Symbol.asyncDispose]()
        },
      }
    }
    return { testEvolu, evolu, accountId, errors, start }
  }

  const invoice = createTestInvoice({ hrp: "lnbc10u" })

  const outgoing = (override: Partial<FakeTransfer>): FakeTransfer =>
    createCompletedTransfer({
      transferDirection: "OUTGOING",
      valueSentByWallet: 1013,
      valueReceivedByWallet: 0,
      sparkInvoice: undefined,
      ...override,
    })

  test("records an outgoing Lightning payment with its preimage once, fee included, under its transfer id", async () => {
    const transferId = "0192f7a4-0000-7000-8000-00000000000a"
    const setup = await startJob([
      outgoing({
        id: transferId,
        userRequest: {
          encodedInvoice: invoice,
          paymentPreimage: "preimage-out",
          status: "PREIMAGE_PROVIDED",
        },
      }),
    ])
    await using _ = setup.testEvolu
    const { evolu, accountId, errors } = setup
    await using _job = await setup.start()

    await expect
      .poll(() => evolu.loadQuery(sparkTransactionsByAccountIdQuery(accountId)))
      .toMatchObject([
        {
          amount: -1013,
          sparkTransferId: transferId,
          lnInvoice: invoice,
          preImage: "preimage-out",
          paymentHash: "11".repeat(32),
        },
      ])
    const [row] = await evolu.loadQuery(
      createQuery((db) =>
        db
          .selectFrom("accountTransaction")
          .select(["id"])
          .where("accountId", "=", accountId)
      )
    )
    expect(row?.id).toBe(
      createIdFromString(`accountTransaction:spark:${transferId}`)
    )
    expect(errors).toEqual([])
  })

  test("skips an outgoing Lightning payment without a preimage", async () => {
    const setup = await startJob([
      outgoing({
        id: "0192f7a4-0000-7000-8000-00000000000b",
        userRequest: { encodedInvoice: invoice, status: "PENDING" },
      }),
    ])
    await using _ = setup.testEvolu
    const { evolu, accountId } = setup
    await using _job = await setup.start()

    await new Promise((resolve) => setTimeout(resolve, 30))

    expect(
      await evolu.loadQuery(sparkTransactionsByAccountIdQuery(accountId))
    ).toEqual([])
  })

  test("records a bare Spark-fallback withdrawal through the withdrawal check, once", async () => {
    const transferId = "0192f7a4-0000-7000-8000-00000000000c"
    const setup = await startJob([
      outgoing({ id: transferId, userRequest: undefined }),
    ])
    await using _ = setup.testEvolu
    const { evolu, accountId, errors } = setup
    await recordLightningWithdrawal(evolu, accountId, transferId)
    await using _job = await setup.start()

    await expect
      .poll(() => evolu.loadQuery(sparkTransactionsByAccountIdQuery(accountId)))
      .toMatchObject([
        {
          amount: -1013,
          sparkTransferId: transferId,
          lnInvoice: null,
          sparkInvoice: null,
        },
      ])
    await new Promise((resolve) => setTimeout(resolve, 30))
    expect(await evolu.loadQuery(sourcesQuery(accountId))).toHaveLength(1)
    expect(errors).toEqual([])
  })

  test("records a Spark-fallback withdrawal with a Spark invoice once, between the sweep and the check", async () => {
    const transferId = "0192f7a4-0000-7000-8000-00000000000d"
    const setup = await startJob([
      outgoing({
        id: transferId,
        sparkInvoice: "spark-invoice-out",
        userRequest: undefined,
      }),
    ])
    await using _ = setup.testEvolu
    const { evolu, accountId, errors } = setup
    await recordLightningWithdrawal(evolu, accountId, transferId)
    await using _job = await setup.start()

    await expect
      .poll(() => evolu.loadQuery(sparkTransactionsByAccountIdQuery(accountId)))
      .toMatchObject([
        { sparkTransferId: transferId, sparkInvoice: "spark-invoice-out" },
      ])
    await new Promise((resolve) => setTimeout(resolve, 30))
    expect(
      await evolu.loadQuery(sparkTransactionsByAccountIdQuery(accountId))
    ).toHaveLength(1)
    expect(await evolu.loadQuery(sourcesQuery(accountId))).toHaveLength(1)
    expect(errors).toEqual([])
  })

  test("records a Lightning withdrawal whose transfer is older than the sweep's window", async () => {
    const transferId = "0192f7a4-0000-7000-8000-00000000000e"
    const setup = await startJob([
      outgoing({
        id: transferId,
        createdTime: subHours(testFixedDate, 24 * 5),
        updatedTime: testFixedDate,
        userRequest: {
          encodedInvoice: invoice,
          paymentPreimage: "late-preimage",
        },
      }),
    ])
    await using _ = setup.testEvolu
    const { evolu, accountId, errors } = setup
    await runMutationWithCompletion((options) =>
      evolu.upsert(
        "sparkAccountSyncPointer",
        { id: accountId, lastSyncedAt: TimestampMs(testFixedDate.getTime()) },
        { ...options, owner: evolu.appOwner }
      )
    )
    await recordLightningWithdrawal(evolu, accountId, transferId)
    await using _job = await setup.start()

    await expect
      .poll(() => evolu.loadQuery(sparkTransactionsByAccountIdQuery(accountId)))
      .toMatchObject([
        { sparkTransferId: transferId, preImage: "late-preimage" },
      ])
    expect(errors).toEqual([])
  })

  test("checks a withdrawal made after the sweep without waiting for the next one", async () => {
    const transferId = "0192f7a4-0000-7000-8000-00000000000f"
    const setup = await startJob(
      [outgoing({ id: transferId, userRequest: undefined })],
      { recheckIntervalMs: 60_000, withdrawalRecheckIntervalMs: 10 }
    )
    await using _ = setup.testEvolu
    const { evolu, accountId, errors } = setup
    await using _job = await setup.start()
    // Let the first sweep pass and skip the bare transfer.
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(
      await evolu.loadQuery(sparkTransactionsByAccountIdQuery(accountId))
    ).toEqual([])

    await recordLightningWithdrawal(evolu, accountId, transferId)

    await expect
      .poll(() => evolu.loadQuery(sparkTransactionsByAccountIdQuery(accountId)))
      .toMatchObject([{ sparkTransferId: transferId }])
    expect(errors).toEqual([])
  })
})
