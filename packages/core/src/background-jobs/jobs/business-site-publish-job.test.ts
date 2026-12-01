import { testCreateConsole, testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { z } from "zod"
import type { ConnectivityDep } from "../../deps.ts"
import {
  SiteTemplateManifestJson,
  SiteTemplateManifestSchema,
} from "../../integrations/business-site/site-template-contract.ts"
import { createEetApiDep } from "../../integrations/eet/eet-client.ts"
import { createQerkoApiDep } from "../../integrations/qerko/qerko-client.ts"
import { createQerkoConnectionStatusDep } from "../../integrations/qerko/qerko-connection-status.ts"
import { createQerkoSocketDep } from "../../integrations/qerko/qerko-socket.ts"
import {
  connectBusinessSite,
  disconnectBusinessSite,
  saveBusinessSiteForm,
  setBusinessSiteManifest,
} from "../../modules/business-site/business-site-actions.ts"
import { businessSiteConnectionsQuery } from "../../modules/business-site/business-site-queries.ts"
import {
  createFakeSites,
  pairingLink,
  siteManifest,
  sitesUrl,
} from "../../modules/business-site/business-site-test-fixtures.ts"
import { createOffer, updateOffer } from "../../modules/offer/offer-actions.ts"
import { deriveOfferOwner } from "../../modules/offer/offer-owner.ts"
import { createRowId } from "../../modules/shared/evolu-utils.ts"
import { NonEmptyString255 } from "../../modules/shared/schema.ts"
import { createInProcessLockManager } from "../../runtime/in-process-lock-manager.ts"
import {
  createTestDeviceAccountDep,
  testJobStoreDeps,
} from "../../testing/background-jobs.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import type { AppBackgroundJobContext } from "../background-job-types.ts"
import {
  createBusinessSitePublishJob,
  getBusinessSitePublishDelayMs,
} from "./business-site-publish-job.ts"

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

const quiet = () => new Promise((resolve) => setTimeout(resolve, 100))

const setup = async () => {
  const testEvolu = await createEvoluTest()
  const { evolu } = testEvolu
  const fake = createFakeSites()
  const deps = {
    ...evoluTestDeps(evolu),
    ...fake.deps,
    date: { now: () => new Date() },
  }
  const run = testCreateRun(deps)
  const connectivity = createConnectivity()
  const errors: unknown[] = []

  const connect = (slug = "bistro") =>
    run.orThrow(connectBusinessSite({ link: pairingLink(slug), sitesUrl }))

  const startJob = async ({
    retryBaseDelayMs = 5,
    jobSitesUrl = sitesUrl,
  }: {
    readonly retryBaseDelayMs?: number
    readonly jobSitesUrl?: string
  } = {}) => {
    const device = await createTestDeviceAccountDep()
    const jobDeps: AppBackgroundJobContext = {
      ...device.deviceAccount,
      ...deps,
      ...createEetApiDep(deps),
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
      createBusinessSitePublishJob({ sitesUrl: jobSitesUrl, retryBaseDelayMs })
    )
    return {
      [Symbol.asyncDispose]: async () => {
        await job[Symbol.asyncDispose]()
        await jobRun[Symbol.asyncDispose]()
        await device[Symbol.asyncDispose]()
      },
    }
  }

  const pushes = (slug = "bistro") =>
    fake.sites.pushes.filter((push) => push.slug === slug)

  return {
    evolu,
    run,
    sites: fake.sites,
    connectivity,
    errors,
    connect,
    startJob,
    pushes,
    async [Symbol.asyncDispose]() {
      await run[Symbol.asyncDispose]()
      await testEvolu[Symbol.asyncDispose]()
    },
  }
}

const http = (status: number) => () => new Response("refused", { status })

/**
 * A connection whose form chose a colour scheme the template has since
 * dropped: the site refuses a push carrying it, as `siteContentSchema` would.
 */
const setUpRefusingTemplateChange = async () => {
  const t = await setup()
  const id = await t.connect()
  await t.run.ok(
    saveBusinessSiteForm({
      id,
      values: { name: "Bistro", colorScheme: "dark" },
      published: true,
    })
  )
  const current = siteManifest("2")
  t.sites.manifest = SiteTemplateManifestSchema.parse({
    ...current,
    fields: current.fields.map((field) =>
      field.key === "colorScheme"
        ? { ...field, options: [{ value: "light", label: { en: "Light" } }] }
        : field
    ),
  })
  const saved = t.sites.publish
  t.sites.publish = () =>
    t.pushes().at(-1)?.content.values.colorScheme === "dark"
      ? http(422)()
      : saved()
  return t
}

describe("getBusinessSitePublishDelayMs", () => {
  test("doubles from two seconds up to 15 minutes", () => {
    expect(
      [0, 1, 2, 3, 8, 9, 20].map((failures) =>
        getBusinessSitePublishDelayMs(failures)
      )
    ).toEqual([2_000, 4_000, 8_000, 16_000, 512_000, 900_000, 900_000])
  })
})

describe("business site publish job", () => {
  test("pushes each site once per start, with its token", async () => {
    await using t = await setup()
    const id = await t.connect()

    {
      await using _job = await t.startJob()
      await expect.poll(() => t.pushes().length).toBe(1)
      expect(t.pushes()[0]).toMatchObject({
        authorization: "Bearer site-token-1",
        // A new connection goes unpublished until its form is first saved.
        content: { contract: 1, published: false, values: { name: null } },
      })

      // Nothing changed: coming online or a reconnect elsewhere pushes nothing.
      t.connectivity.goOnline()
      await t.connect("kavarna")
      await expect.poll(() => t.pushes("kavarna").length).toBe(1)
      await quiet()
      expect(t.pushes()).toHaveLength(1)

      await t.run.ok(
        saveBusinessSiteForm({
          id,
          values: { name: "Bistro" },
          published: true,
        })
      )
      await expect.poll(() => t.pushes().length).toBe(2)
      expect(t.pushes()[1]?.content).toMatchObject({
        published: true,
        values: { name: "Bistro" },
      })
    }

    await using _restarted = await t.startJob()
    await expect.poll(() => t.pushes().length).toBe(3)
    await quiet()
    expect(t.pushes()).toHaveLength(3)
    expect(t.errors).toEqual([])
  }, 15_000)

  test("pushes again when a chosen offer changes", async () => {
    await using t = await setup()
    const owner = deriveOfferOwner(t.evolu.appOwner)
    const offerId = await t.run.ok(
      createOffer({ owner, name: NonEmptyString255("Lunch") })
    )
    const id = await t.connect()
    await t.run.ok(
      saveBusinessSiteForm({ id, values: { menu: offerId }, published: true })
    )
    await using _job = await t.startJob()
    await expect.poll(() => t.pushes().length).toBe(1)
    expect(t.pushes()[0]?.content.values.menu).toMatchObject({
      name: "Lunch",
      status: "draft",
    })

    await t.run.ok(updateOffer({ owner, id: offerId, status: "published" }))

    await expect.poll(() => t.pushes().length).toBe(2)
    const [first, second] = t.pushes()
    expect(second?.content.values.menu).toMatchObject({ status: "published" })
    expect(
      String(second?.content.version) >= String(first?.content.version)
    ).toBe(true)
  }, 15_000)

  test("backs off and retries a failing site until it saves the push", async () => {
    await using t = await setup()
    const answers = [
      http(503),
      () => {
        throw new TypeError("Network request failed")
      },
      http(500),
    ]
    const saved = t.sites.publish
    t.sites.publish = () => (answers.shift() ?? saved)()
    await t.connect()
    await using _job = await t.startJob()

    await expect.poll(() => t.pushes().length).toBe(4)
    await quiet()
    expect(t.pushes()).toHaveLength(4)
    expect(t.errors).toEqual([])
  }, 15_000)

  test("retries at once when the device comes back online", async () => {
    await using t = await setup()
    t.sites.publish = http(503)
    await t.connect()
    // A retry a minute away: only coming online pushes again.
    await using _job = await t.startJob({ retryBaseDelayMs: 60_000 })
    await expect.poll(() => t.pushes().length).toBe(1)

    t.connectivity.goOnline()

    await expect.poll(() => t.pushes().length).toBe(2)
  }, 15_000)

  test.each([
    ["a revoked token", http(401)],
    ["values the template refuses", http(422)],
    ["too much content", http(413)],
    ["a site taken down", () => Response.json({ status: "blocked" })],
  ])(
    "stops on %s until the content changes",
    async (_case, answer) => {
      await using t = await setup()
      t.sites.publish = answer
      const id = await t.connect()
      await using _job = await t.startJob()

      await expect.poll(() => t.pushes().length).toBe(1)
      t.connectivity.goOnline()
      await quiet()
      expect(t.pushes()).toHaveLength(1)

      await t.run.ok(
        saveBusinessSiteForm({
          id,
          values: { name: "Bistro" },
          published: true,
        })
      )
      await expect.poll(() => t.pushes().length).toBe(2)
    },
    15_000
  )

  test("pushes again with the token of a new pairing", async () => {
    await using t = await setup()
    t.sites.publish = http(401)
    await t.connect()
    await using _job = await t.startJob()
    await expect.poll(() => t.pushes().length).toBe(1)

    t.sites.token = "site-token-2"
    await t.connect()

    await expect.poll(() => t.pushes().length).toBe(2)
    expect(t.pushes()[1]?.authorization).toBe("Bearer site-token-2")
  }, 15_000)

  test("stores the template's new manifest when the site names another revision", async () => {
    await using t = await setup()
    await t.connect()
    t.sites.manifest = siteManifest("2")
    await using _job = await t.startJob()

    await expect
      .poll(async () =>
        (
          await t.evolu.loadQuery(
            businessSiteConnectionsQuery(t.evolu.appOwner.id)
          )
        ).map((row) => row.manifestJson)
      )
      .toEqual([z.encode(SiteTemplateManifestJson, siteManifest("2"))])
    expect(t.sites.reads).toEqual(["bistro"])
    // The new manifest moves the version, so the content goes again, and the
    // revisions then agree.
    await expect.poll(() => t.pushes().length).toBe(2)
    await quiet()
    expect(t.pushes()).toHaveLength(2)
    expect(t.sites.reads).toEqual(["bistro"])
  }, 15_000)

  test("stores the template's new manifest after a push it refuses, and pushes against it", async () => {
    await using t = await setUpRefusingTemplateChange()
    await using _job = await t.startJob()

    await expect
      .poll(async () =>
        (
          await t.evolu.loadQuery(
            businessSiteConnectionsQuery(t.evolu.appOwner.id)
          )
        ).map((row) => row.manifestJson)
      )
      .toEqual([z.encode(SiteTemplateManifestJson, t.sites.manifest)])
    // The value the template no longer takes goes as null, and is saved.
    await expect.poll(() => t.pushes().length).toBe(2)
    expect(t.pushes()[1]?.content.values).toMatchObject({
      name: "Bistro",
      colorScheme: null,
    })
    await quiet()
    expect(t.pushes()).toHaveLength(2)
    expect(t.sites.reads).toEqual(["bistro"])
  }, 15_000)

  test("pushes nothing while the stored manifest has a field this version skips", async () => {
    await using t = await setup()
    t.sites.manifest = siteManifest("2", [
      { key: "gallery", type: "pictures", label: { en: "Gallery" } },
    ])
    const id = await t.connect()
    await using _job = await t.startJob()
    await quiet()
    // Its push would leave the field out, and the site would blank it.
    expect(t.pushes()).toHaveLength(0)

    await t.run.ok(setBusinessSiteManifest({ id, manifest: siteManifest("3") }))
    await expect.poll(() => t.pushes().length).toBe(1)
  }, 15_000)

  test("pushes only to sites under its sites host", async () => {
    await using t = await setup()
    await t.connect()

    {
      // A connection synced from a build with another sites host.
      await using _job = await t.startJob({
        jobSitesUrl: "https://sites.example.com",
      })
      await quiet()
      expect(t.pushes()).toHaveLength(0)
    }

    await using _job = await t.startJob()
    await expect.poll(() => t.pushes().length).toBe(1)
  }, 15_000)

  test("forgets a disconnected site, its pending retry included", async () => {
    await using t = await setup()
    t.sites.publish = http(503)
    const id = await t.connect()
    await using _job = await t.startJob({ retryBaseDelayMs: 100 })
    await expect.poll(() => t.pushes().length).toBe(1)

    await t.run.ok(disconnectBusinessSite({ id }))
    t.connectivity.goOnline()
    await quiet()
    await quiet()

    expect(t.pushes()).toHaveLength(1)
  }, 15_000)
})
