import { ok, sqliteTrue, type Task } from "@evolu/common"
import { eetSettingsQuery } from "../../modules/eet/eet-queries.ts"
import {
  deriveEetCertificateExpiry,
  getEetCertificateExpiryChangeAt,
} from "../../modules/eet/eet-utils.ts"
import type { BackgroundJobContext } from "../background-job-types.ts"
import { createKeyedTaskQueue } from "../keyed-task-queue.ts"
import type { JobNotification } from "../notifications.ts"

/** `setTimeout` overflows past this; a longer wait is simply re-armed. */
const MAX_TIMER_DELAY_MS = 2_147_483_647

/**
 * Raises the EET certificate notification while reporting is on and the
 * merchant's certificate expires within three weeks or has expired, the
 * same window the EET settings warn in. The merchant rarely opens those
 * settings, and a certificate that runs out stops every sale from being
 * reported. A test certificate in the sandbox raises nothing. It follows the
 * EET settings and wakes when the expiry next changes, so the notification
 * comes without anything on screen changing. It writes nothing.
 */
export const startEetCertificateExpiryJob: Task<
  AsyncDisposable,
  never,
  BackgroundJobContext
> = (run) => {
  const { evolu, date, notifications, onError } = run.deps
  const scope = notifications.open("eet-certificate-expiry")
  const queue = createKeyedTaskQueue<"recompute">({ onError })
  let timer: ReturnType<typeof setTimeout> | null = null

  const clearTimer = () => {
    if (timer !== null) clearTimeout(timer)
    timer = null
  }

  const recompute = async (): Promise<void> => {
    const [settings] = await evolu.loadQuery(eetSettingsQuery)
    if (queue.isDisposed) return

    clearTimer()
    const validTo = settings?.validTo ?? null
    if (
      settings === undefined ||
      settings.enabledAt === null ||
      settings.isTestCertificate === sqliteTrue ||
      validTo === null
    ) {
      scope.set([])
      return
    }

    const now = date.now()
    const expiry = deriveEetCertificateExpiry({
      validTo: new Date(validTo),
      now,
    })
    const list: ReadonlyArray<JobNotification> =
      expiry === "valid" ? [] : [{ type: "eetCertificateExpiring" }]
    scope.set(list)

    const changeAt = getEetCertificateExpiryChangeAt({
      validTo: new Date(validTo),
      now,
    })
    if (changeAt !== null) {
      timer = setTimeout(
        queueRecompute,
        Math.min(changeAt.getTime() - now.getTime(), MAX_TIMER_DELAY_MS)
      )
      ;(timer as { readonly unref?: () => void }).unref?.()
    }
  }

  const queueRecompute = () => {
    queue.enqueue("recompute", recompute)
  }

  const unsubscribe = evolu.subscribeQuery(eetSettingsQuery)(queueRecompute)
  queueRecompute()

  const disposer = new AsyncDisposableStack()
  disposer.use(scope)
  disposer.defer(async () => {
    unsubscribe()
    clearTimer()
    await queue[Symbol.asyncDispose]()
  })

  return ok(disposer)
}
