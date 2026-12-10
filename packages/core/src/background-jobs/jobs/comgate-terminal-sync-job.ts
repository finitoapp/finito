import { ok, type Run } from "@evolu/common"
import { syncComgateCardPayment } from "../../modules/payment/payment-comgate-actions.ts"
import { pendingComgateCardPaymentsQuery } from "../../modules/payment/payment-queries.ts"
import type { PaymentId } from "../../modules/payment/payment-types.ts"
import { syncComgateCardReversal } from "../../modules/refund/refund-comgate-actions.ts"
import { openComgateRefundAttemptsQuery } from "../../modules/refund/refund-queries.ts"
import type { CardSwitchioRefundAttemptId } from "../../modules/refund/refund-types.ts"
import type {
  ComgateBackgroundJob,
  ComgateBackgroundJobContext,
} from "../background-job-types.ts"
import { createKeyedTaskQueue } from "../keyed-task-queue.ts"
import { getQerkoPollDelayMs } from "./qerko-terminal-sync-job.ts"

const COMGATE_POLL_BASE_DELAY_MS = 1_000

/** What is being polled: a payment's attempt or a reversal of a payment. */
type Subject =
  | { readonly kind: "payment"; readonly id: PaymentId }
  | { readonly kind: "refund"; readonly id: CardSwitchioRefundAttemptId }

const subjectKey = ({ kind, id }: Subject): string => `${kind}:${id}`

interface TrackedAttempt {
  readonly subject: Subject
  /**
   * What identifies the attempt: Comgate's id of a payment's attempt (a new
   * attempt on the payment starts over), or a reversal's status.
   */
  readonly attemptId: string
  readonly polls: number
  readonly timer: ReturnType<typeof setTimeout> | null
}

/**
 * Settles card payments and reversals waiting on a Comgate terminal that
 * nobody is watching (comgate/0005, 0006): every payment attempt Comgate
 * gave an id and that is still unsettled, and every reversal still pending
 * or unknown, is polled, first after a second and then at doubling
 * intervals up to a minute, or at once when the device comes back online,
 * as Qerko's terminal job does (qerko/0005). `syncComgateCardPayment` and
 * `syncComgateCardReversal` are idempotent, so this runs beside the screens'
 * own calls and on every device of the account at once. Comgate answers no
 * browser, so only Finito's APK runs it (`comgateBackgroundJobs`).
 */
export const createComgateTerminalSyncJob =
  ({
    retryBaseDelayMs = COMGATE_POLL_BASE_DELAY_MS,
  }: {
    readonly retryBaseDelayMs?: number
  } = {}): ComgateBackgroundJob =>
  (run) => {
    const jobRun = run.create({
      ...run.deps,
      console: run.deps.console.child("comgate-terminal-sync-job"),
    })
    const sync = new ComgateTerminalSync(jobRun, retryBaseDelayMs)

    sync.start()

    const disposer = new AsyncDisposableStack()
    disposer.use(jobRun)
    disposer.defer(() => sync.dispose())

    return ok(disposer)
  }

export const startComgateTerminalSyncJob = createComgateTerminalSyncJob()

class ComgateTerminalSync {
  private readonly run: Run<ComgateBackgroundJobContext>
  private readonly baseDelayMs: number
  private readonly tracked = new Map<string, TrackedAttempt>()
  private readonly unsubscribes: ReadonlyArray<() => void>
  private readonly queue = createKeyedTaskQueue<string>({
    onError: (error) => this.run.deps.onError(error),
  })

  constructor(run: Run<ComgateBackgroundJobContext>, baseDelayMs: number) {
    this.run = run
    this.baseDelayMs = baseDelayMs
    const { evolu, connectivity } = run.deps
    this.unsubscribes = [
      evolu.subscribeQuery(pendingComgateCardPaymentsQuery)(() => {
        this.queueReconcile()
      }),
      evolu.subscribeQuery(openComgateRefundAttemptsQuery)(() => {
        this.queueReconcile()
      }),
      connectivity.onOnline(() => {
        this.pollAllNow()
      }),
    ]
  }

  start(): void {
    this.queueReconcile()
  }

  async dispose(): Promise<void> {
    if (this.queue.isDisposed) return

    for (const unsubscribe of this.unsubscribes) unsubscribe()
    for (const { timer } of this.tracked.values()) {
      if (timer !== null) clearTimeout(timer)
    }
    this.tracked.clear()
    await this.queue[Symbol.asyncDispose]()
  }

  private queueReconcile(): void {
    this.queue.enqueue("reconcile", () => this.reconcile())
  }

  /** Starts watching new attempts and forgets the ones that ended. */
  private async reconcile(): Promise<void> {
    const { evolu } = this.run.deps
    const [payments, refunds] = await Promise.all([
      evolu.loadQuery(pendingComgateCardPaymentsQuery),
      evolu.loadQuery(openComgateRefundAttemptsQuery),
    ])
    if (this.queue.isDisposed) return

    const pending: ReadonlyArray<{
      readonly subject: Subject
      readonly attemptId: string
    }> = [
      ...payments.map((row) => ({
        subject: { kind: "payment", id: row.id } satisfies Subject,
        attemptId: row.comgateTransId,
      })),
      ...refunds.map((row) => ({
        subject: { kind: "refund", id: row.id } satisfies Subject,
        attemptId: row.status,
      })),
    ]
    const pendingKeys = new Set(
      pending.map(({ subject }) => subjectKey(subject))
    )
    for (const [key, attempt] of this.tracked) {
      if (pendingKeys.has(key)) continue
      if (attempt.timer !== null) clearTimeout(attempt.timer)
      this.tracked.delete(key)
    }

    for (const { subject, attemptId } of pending) {
      const attempt = this.tracked.get(subjectKey(subject))
      if (attempt?.attemptId === attemptId) continue
      if (attempt !== undefined && attempt.timer !== null) {
        clearTimeout(attempt.timer)
      }
      this.track(subject, attemptId, 0)
    }
  }

  private track(subject: Subject, attemptId: string, polls: number): void {
    const key = subjectKey(subject)
    const timer = setTimeout(
      () => {
        this.queue.enqueue(key, () => this.poll(key))
      },
      getQerkoPollDelayMs(polls, this.baseDelayMs)
    )
    ;(timer as { readonly unref?: () => void }).unref?.()
    this.tracked.set(key, { subject, attemptId, polls, timer })
  }

  private pollAllNow(): void {
    for (const [key, attempt] of this.tracked) {
      if (attempt.timer !== null) clearTimeout(attempt.timer)
      this.tracked.set(key, { ...attempt, polls: 0, timer: null })
      this.queue.enqueue(key, () => this.poll(key))
    }
  }

  private async poll(key: string): Promise<void> {
    const attempt = this.tracked.get(key)
    if (attempt === undefined) return
    const { subject } = attempt

    const result =
      subject.kind === "payment"
        ? await this.run(syncComgateCardPayment({ paymentId: subject.id }))
        : await this.run(syncComgateCardReversal({ attemptId: subject.id }))
    if (this.queue.isDisposed) return

    if (!result.ok) {
      // Never the error itself: it may carry Comgate's answer.
      this.run.deps.console.debug("Comgate poll failed.", {
        key,
        reason: result.error.type,
      })
      if (result.error.type === "PaymentNotFound") {
        this.tracked.delete(key)
        return
      }
      // Offline, Comgate down, or a login being fixed: tried again later.
      this.track(subject, attempt.attemptId, attempt.polls + 1)
      return
    }

    // A payment the terminal still waits on, or a reversal Comgate does not
    // report reversed yet.
    if (
      result.value.status === "pending" ||
      result.value.status === "unresolved"
    ) {
      this.track(subject, attempt.attemptId, attempt.polls + 1)
      return
    }

    this.run.deps.console.info("Settled a Comgate attempt.", {
      key,
      status: result.value.status,
    })
    this.tracked.delete(key)
  }
}
