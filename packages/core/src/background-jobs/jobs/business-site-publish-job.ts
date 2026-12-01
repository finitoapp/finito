import { type OwnerId, ok, type Run } from "@evolu/common"
import { z } from "zod"
import {
  getBusinessSite,
  publishSiteContent,
} from "../../integrations/business-site/business-site-client.ts"
import {
  isSiteUrlUnder,
  SiteTemplateManifestJson,
} from "../../integrations/business-site/site-template-contract.ts"
import {
  loadSiteContent,
  setBusinessSiteManifest,
} from "../../modules/business-site/business-site-actions.ts"
import {
  type BusinessSiteConnectionQueryRow,
  businessSiteConnectionQuery,
  businessSiteConnectionsQuery,
} from "../../modules/business-site/business-site-queries.ts"
import type { BusinessSiteConnectionId } from "../../modules/business-site/business-site-types.ts"
import { deriveOfferOwner } from "../../modules/offer/offer-owner.ts"
import { offerOwnerVersionQuery } from "../../modules/offer/offer-queries.ts"
import { deriveOpeningHoursOwner } from "../../modules/opening-hours/opening-hours-owner.ts"
import { openingHoursOwnerVersionQuery } from "../../modules/opening-hours/opening-hours-queries.ts"
import type {
  AppBackgroundJob,
  AppBackgroundJobContext,
} from "../background-job-types.ts"
import { createKeyedTaskQueue } from "../keyed-task-queue.ts"

const PUBLISH_RETRY_BASE_DELAY_MS = 2_000
const PUBLISH_RETRY_MAX_DELAY_MS = 15 * 60 * 1000

/**
 * The site's HTTP answers that no retry would change: a revoked token, too
 * much content, values the template refuses. The push waits for new content
 * or a new token instead; a 422 also reads the template's manifest, which
 * may have changed under the stored one.
 */
const refusedStatuses: ReadonlySet<number> = new Set([401, 413, 422])

/** The wait after `failures` failed pushes in a row: doubling up to 15 minutes. */
export const getBusinessSitePublishDelayMs = (
  failures: number,
  baseDelayMs = PUBLISH_RETRY_BASE_DELAY_MS
): number => Math.min(baseDelayMs * 2 ** failures, PUBLISH_RETRY_MAX_DELAY_MS)

interface PublishedSite {
  /** The token and content last settled with the site, serialized. */
  readonly settled: string | null
  readonly failures: number
  /** The retry after a failed push, while one is pending. */
  readonly timer: ReturnType<typeof setTimeout> | null
}

/**
 * Pushes each connected business site's content: whenever what it is
 * composed from changes, on any device, it is composed again and pushed if
 * it differs from what this device last settled. That is held in memory, so
 * every start pushes once; an extra push is harmless, as the site keeps the
 * latest version. A refusal no retry would change waits for new content or a
 * new token; anything else retries with backoff, and at once when the device
 * comes back online. Only sites under `sitesUrl` are pushed to, as only they
 * can be paired with (`isSiteUrlUnder`).
 */
export const createBusinessSitePublishJob =
  ({
    sitesUrl,
    retryBaseDelayMs = PUBLISH_RETRY_BASE_DELAY_MS,
  }: {
    /** The app's configured sites host. */
    readonly sitesUrl: string
    readonly retryBaseDelayMs?: number
  }): AppBackgroundJob =>
  (run) => {
    const jobRun = run.create({
      ...run.deps,
      console: run.deps.console.child("business-site-publish-job"),
    })
    const publish = new BusinessSitePublish(jobRun, sitesUrl, retryBaseDelayMs)

    publish.start()

    const disposer = new AsyncDisposableStack()
    disposer.use(jobRun)
    disposer.defer(() => publish.dispose())

    return ok(disposer)
  }

class BusinessSitePublish {
  private readonly run: Run<AppBackgroundJobContext>
  private readonly sitesUrl: string
  private readonly baseDelayMs: number
  private readonly ownerId: OwnerId
  private readonly sites = new Map<BusinessSiteConnectionId, PublishedSite>()
  private readonly unsubscribes: ReadonlyArray<() => void>
  private readonly queue = createKeyedTaskQueue<string>({
    onError: (error) => this.run.deps.onError(error),
  })

  constructor(
    run: Run<AppBackgroundJobContext>,
    sitesUrl: string,
    baseDelayMs: number
  ) {
    this.run = run
    this.sitesUrl = sitesUrl
    this.baseDelayMs = baseDelayMs
    const { evolu, evoluOwner, connectivity } = run.deps
    this.ownerId = evoluOwner.id
    const reconcile = () => {
      this.queueReconcile()
    }
    this.unsubscribes = [
      evolu.subscribeQuery(businessSiteConnectionsQuery(this.ownerId))(
        reconcile
      ),
      evolu.subscribeQuery(
        offerOwnerVersionQuery(deriveOfferOwner(evoluOwner).id)
      )(reconcile),
      evolu.subscribeQuery(
        openingHoursOwnerVersionQuery(deriveOpeningHoursOwner(evoluOwner).id)
      )(reconcile),
      connectivity.onOnline(() => {
        this.retryNow()
      }),
    ]
  }

  start(): void {
    this.queueReconcile()
  }

  async dispose(): Promise<void> {
    if (this.queue.isDisposed) return

    for (const unsubscribe of this.unsubscribes) unsubscribe()
    for (const { timer } of this.sites.values()) {
      if (timer !== null) clearTimeout(timer)
    }
    this.sites.clear()
    await this.queue[Symbol.asyncDispose]()
  }

  private queueReconcile(): void {
    this.queue.enqueue("reconcile", () => this.reconcile())
  }

  private queuePush(id: BusinessSiteConnectionId): void {
    this.queue.enqueue(id, () => this.push(id))
  }

  private forget(id: BusinessSiteConnectionId): void {
    const site = this.sites.get(id)
    if (site?.timer !== null && site?.timer !== undefined) {
      clearTimeout(site.timer)
    }
    this.sites.delete(id)
  }

  /** Forgets removed connections and pushes the others where needed. */
  private async reconcile(): Promise<void> {
    const connections = await this.run.deps.evolu.loadQuery(
      businessSiteConnectionsQuery(this.ownerId)
    )
    if (this.queue.isDisposed) return

    const ids = new Set(connections.map((connection) => connection.id))
    for (const id of this.sites.keys()) {
      if (!ids.has(id)) this.forget(id)
    }
    for (const { id } of connections) {
      // A pending retry pushes whatever the content is by then.
      if ((this.sites.get(id)?.timer ?? null) === null) this.queuePush(id)
    }
  }

  private retryNow(): void {
    for (const [id, site] of this.sites) {
      if (site.timer === null) continue
      clearTimeout(site.timer)
      this.sites.set(id, { ...site, failures: 0, timer: null })
      this.queuePush(id)
    }
  }

  private settle(id: BusinessSiteConnectionId, settled: string): void {
    this.sites.set(id, { settled, failures: 0, timer: null })
  }

  private retryLater(id: BusinessSiteConnectionId, site: PublishedSite): void {
    const timer = setTimeout(
      () => {
        const current = this.sites.get(id)
        if (current === undefined) return
        this.sites.set(id, { ...current, timer: null })
        this.queuePush(id)
      },
      getBusinessSitePublishDelayMs(site.failures, this.baseDelayMs)
    )
    ;(timer as { readonly unref?: () => void }).unref?.()
    this.sites.set(id, { ...site, failures: site.failures + 1, timer })
  }

  private async push(id: BusinessSiteConnectionId): Promise<void> {
    const { evolu, console } = this.run.deps
    const [connection] = await evolu.loadQuery(
      businessSiteConnectionQuery(this.ownerId, id)
    )
    if (this.queue.isDisposed) return
    if (connection === undefined) {
      this.forget(id)
      return
    }
    if (!isSiteUrlUnder(connection.url, this.sitesUrl)) {
      console.debug("A business site is not under this build's sites host.", {
        url: connection.url,
      })
      return
    }

    const content = await this.run(loadSiteContent(connection))
    if (this.queue.isDisposed) return
    if (!content.ok) {
      console.debug("Cannot compose a business site's content.", {
        url: connection.url,
        reason: content.error.type,
      })
      return
    }

    const site = this.sites.get(id) ?? {
      settled: null,
      failures: 0,
      timer: null,
    }
    const settled = JSON.stringify([connection.token, content.value])
    if (site.settled === settled) return

    const answer = await this.run(
      publishSiteContent({
        url: connection.url,
        token: connection.token,
        content: content.value,
      })
    )
    if (this.queue.isDisposed) return

    if (!answer.ok) {
      const status =
        answer.error.type === "BusinessSiteHttpError"
          ? answer.error.status
          : null
      if (status !== null && refusedStatuses.has(status)) {
        console.debug("A business site refused the push.", {
          url: connection.url,
          status,
        })
        this.settle(id, settled)
        // Values the stored manifest took and the template no longer does:
        // a new manifest changes the connection, which composes them as null.
        if (status === 422) await this.refreshManifest(connection, null)
        return
      }
      console.debug("Pushing a business site failed; retrying.", {
        url: connection.url,
        reason: answer.error.type,
        status,
      })
      this.retryLater(id, site)
      return
    }

    this.settle(id, settled)
    if (answer.value.status === "blocked") {
      console.debug("A business site is taken down.", { url: connection.url })
      return
    }
    console.debug("Pushed a business site.", {
      url: connection.url,
      status: answer.value.status,
    })
    await this.refreshManifest(connection, answer.value.manifestRevision)
  }

  /**
   * Reads the site and stores its template's manifest when its revision is
   * not the stored one, unless `revision`, the one the site's answer named,
   * is the stored one already; null, an answer that named none, always reads.
   */
  private async refreshManifest(
    connection: BusinessSiteConnectionQueryRow,
    revision: string | null
  ): Promise<void> {
    const stored = z.safeDecode(
      SiteTemplateManifestJson,
      connection.manifestJson
    )
    if (!stored.success || stored.data.revision === revision) return

    const site = await this.run(
      getBusinessSite({ url: connection.url, token: connection.token })
    )
    if (this.queue.isDisposed) return
    if (!site.ok) {
      this.run.deps.console.debug("Reading a business site failed.", {
        url: connection.url,
        reason: site.error.type,
      })
      return
    }
    // A site still serving the stored revision changes nothing, so a
    // revision it reports inconsistently cannot loop the push.
    if (site.value.manifest.revision === stored.data.revision) return
    await this.run.ok(
      setBusinessSiteManifest({
        id: connection.id,
        manifest: site.value.manifest,
      })
    )
  }
}
