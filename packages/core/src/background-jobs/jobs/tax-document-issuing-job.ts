import { ok } from "@evolu/common"

import { issueDueTaxDocuments } from "../../modules/tax-document/tax-document-actions.ts"
import { taxDocumentTriggerQuery } from "../../modules/tax-document/tax-document-queries.ts"
import type { AppBackgroundJob } from "../background-job-types.ts"
import { createKeyedTaskQueue } from "../keyed-task-queue.ts"

export const TAX_DOCUMENT_RECHECK_MS = 5 * 60 * 1000

export const createTaxDocumentIssuingJob =
  ({
    recheckMs = TAX_DOCUMENT_RECHECK_MS,
  }: {
    readonly recheckMs?: number
  } = {}): AppBackgroundJob =>
  (run) => {
    const jobRun = run.create({
      ...run.deps,
      console: run.deps.console.child("tax-document-issuing-job"),
    })
    const queue = createKeyedTaskQueue<"issue">({
      onError: (error) => jobRun.deps.onError(error),
    })
    const queueIssuing = () => {
      queue.enqueue("issue", async () => {
        await jobRun.ok(issueDueTaxDocuments())
      })
    }

    const unsubscribe = jobRun.deps.evolu.subscribeQuery(
      taxDocumentTriggerQuery
    )(queueIssuing)
    const recheck = setInterval(queueIssuing, recheckMs)
    ;(recheck as { readonly unref?: () => void }).unref?.()
    queueIssuing()

    const disposer = new AsyncDisposableStack()
    disposer.use(jobRun)
    disposer.defer(async () => {
      unsubscribe()
      clearInterval(recheck)
      await queue[Symbol.asyncDispose]()
    })
    return ok(disposer)
  }

export const startTaxDocumentIssuingJob = createTaxDocumentIssuingJob()
