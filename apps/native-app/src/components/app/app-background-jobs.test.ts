import { ok, sqliteFalse, sqliteTrue } from "@evolu/common"
import { createStore, Provider } from "jotai"
import { act, createElement, Fragment } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

/**
 * No React Native renderer runs in this suite, so the components render with
 * React DOM into a stand-in container: they draw nothing, and only their
 * effects — the job runs — are watched. The jobs, runs and atoms are fakes
 * that record what starts and stops.
 */
const fake = vi.hoisted(() => {
  const consentListeners = new Set<() => void>()
  const featureListeners = new Set<() => void>()
  const siteRowListeners = new Set<() => void>()
  return {
    os: "web" as "web" | "android",
    events: [] as string[],
    siteEvents: [] as string[],
    openingHoursEvents: [] as string[],
    offerEvents: [] as string[],
    reservationEvents: [] as string[],
    // The account's feature switches, as `useFeatureEnabled` reads them.
    features: {
      websiteEnabled: false,
      openingHoursEnabled: false,
      offerEnabled: false,
      reservationEnabled: false,
    },
    featureListeners,
    setFeatureEnabled(
      feature:
        | "websiteEnabled"
        | "openingHoursEnabled"
        | "offerEnabled"
        | "reservationEnabled",
      value: boolean
    ) {
      this.features = { ...this.features, [feature]: value }
      for (const listener of featureListeners) listener()
    },
    // The account's site row, as the app Evolu holds it.
    siteRows: [] as ReadonlyArray<{ readonly offerOwner: string | null }>,
    siteRowListeners,
    setSiteRows(rows: ReadonlyArray<{ readonly offerOwner: string | null }>) {
      this.siteRows = rows
      for (const listener of siteRowListeners) listener()
    },
    fetchDepOptions: [] as unknown[],
    consent: null as 0 | 1 | null,
    consentListeners,
    setConsent(value: 0 | 1 | null) {
      this.consent = value
      for (const listener of consentListeners) listener()
    },
  }
})

vi.mock("react-native", () => ({
  Platform: {
    get OS() {
      return fake.os
    },
  },
}))

vi.mock("@payky/core/background-jobs/background-jobs", () => ({
  appBackgroundJobs: [{ group: "app" }],
  bankBackgroundJobs: [{ group: "bank" }],
  cashuBackgroundJobs: [{ group: "cashu" }],
}))

vi.mock("@payky/core/background-jobs/run-background-jobs", () => {
  interface FakeRun {
    group?: string
  }
  const start =
    (jobs: ReadonlyArray<{ readonly group: string }>) => (run: FakeRun) => {
      const group = jobs.map((job) => job.group).join()
      run.group = group
      fake.events.push(`start ${group}`)
      return ok({
        [Symbol.asyncDispose]: async () => {
          fake.events.push(`stop ${group}`)
        },
      })
    }
  return {
    runBackgroundJobs: (jobs: ReadonlyArray<{ readonly group: string }>) =>
      start(jobs),
  }
})

vi.mock("../../core/native-runtime.ts", () => ({
  nativeConsole: { error: () => {}, debug: () => {} },
  nativeRun: {
    create: (deps: unknown) => {
      const run: {
        group?: string
        deps: unknown
        ok: (task: (run: unknown) => unknown) => Promise<unknown>
        [Symbol.asyncDispose]: () => Promise<void>
      } = {
        deps,
        ok: async (task) => {
          const result = (await task(run)) as
            | { ok: true; value: unknown }
            | { ok: false; error: unknown }
          if (!result.ok) throw result.error
          return result.value
        },
        [Symbol.asyncDispose]: async () => {
          fake.events.push(`dispose ${run.group ?? "?"} run`)
        },
      }
      return run
    },
  },
}))

vi.mock("../../platform/native-deps.ts", () => ({
  createFetchDep: (options: unknown) => {
    fake.fetchDepOptions.push(options)
    return { fetch: () => Promise.reject(new Error("no fetch in this test")) }
  },
  createConnectivityDep: () => ({}),
}))
vi.mock("../../platform/eet-crypto", () => ({ eetNativeCrypto: {} }))
vi.mock("../../platform/evolu-runtime", () => ({ lockManager: {} }))
vi.mock("../../core/error-reporting.ts", () => ({
  captureReportedError: (error: unknown) => {
    throw error
  },
}))
vi.mock("../../core/native-env.ts", () => ({ nativeEnv: {} }))
vi.mock("@payky/core/integrations/eet/eet-client", () => ({
  createEetApiDep: () => ({}),
}))
vi.mock("@payky/core/integrations/nostr/nostr-client", () => ({
  createNostrDep: () => ({}),
}))
vi.mock("@payky/core/integrations/qerko/qerko-client", () => ({
  createQerkoApiDep: () => ({}),
}))
vi.mock("@payky/core/integrations/qerko/qerko-connection-status", () => ({
  createQerkoConnectionStatusDep: () => ({}),
}))
vi.mock("@payky/core/integrations/qerko/qerko-socket", () => ({
  createQerkoSocketDep: () => ({}),
}))

const deviceEvolu = vi.hoisted(() => ({ name: "device" }))
vi.mock("../../atoms/account.ts", async () => {
  const { atom } = await import("jotai")
  return {
    accountAtom: atom({
      id: "device-account-1",
      device: { id: "device-1" },
      demo: null,
      masterKey: "master-key",
    }),
  }
})
vi.mock("../../atoms/app-migrations.ts", async () => {
  const { atom } = await import("jotai")
  return { appMigrationsAtom: atom(null) }
})
// Reading the site owner is what syncs it (`businessSiteOwnerAtom`).
vi.mock("../../atoms/business-site.ts", async () => {
  const { atom } = await import("jotai")
  return {
    businessSiteOwnerAtom: atom(() => {
      fake.siteEvents.push("read site owner")
      return {}
    }),
  }
})
// Reading the opening hours owner is what syncs it (`openingHoursOwnerAtom`).
vi.mock("../../atoms/opening-hours.ts", async () => {
  const { atom } = await import("jotai")
  return {
    openingHoursOwnerAtom: atom(() => {
      fake.openingHoursEvents.push("read opening hours owner")
      return {}
    }),
  }
})
// Reading the offer owner is what syncs it (`offerOwnerAtom`).
vi.mock("../../atoms/offer.ts", async () => {
  const { atom } = await import("jotai")
  return {
    offerOwnerAtom: atom(() => {
      fake.offerEvents.push("read offer owner")
      return { id: "offer-owner" }
    }),
  }
})
// Reading the reservation owner is what syncs it (`reservationOwnerAtom`).
vi.mock("../../atoms/reservation.ts", async () => {
  const { atom } = await import("jotai")
  return {
    reservationOwnerAtom: atom(() => {
      fake.reservationEvents.push("read reservation owner")
      return {}
    }),
  }
})
// Which accounts sync has tests of its own.
vi.mock("../../atoms/shared-owner.ts", () => ({
  syncsPublicOwners: () => true,
}))
vi.mock("../../hooks/use-site-registration.ts", async () => {
  const { useEffect } = await import("react")
  return {
    useSiteRegistration: () => {
      useEffect(() => {
        fake.siteEvents.push("register site")
        return () => {
          fake.siteEvents.push("stop registering")
        }
      }, [])
    },
  }
})
vi.mock("../../hooks/use-feature-enabled.ts", async () => {
  const { useSyncExternalStore } = await import("react")
  return {
    useFeatureEnabled: (
      feature:
        | "websiteEnabled"
        | "openingHoursEnabled"
        | "offerEnabled"
        | "reservationEnabled"
    ) =>
      useSyncExternalStore(
        (listener) => {
          fake.featureListeners.add(listener)
          return () => fake.featureListeners.delete(listener)
        },
        () => fake.features[feature]
      ),
  }
})
vi.mock("@payky/core/modules/business-site/business-site-queries", () => ({
  businessSiteQuery: () => "businessSiteQuery",
}))
// The column holds the linked owner's id alone here.
vi.mock("@payky/core/modules/business-site/business-site-utils", () => ({
  decodeLinkedOfferOwner: (value: string | null) =>
    value === null ? null : { id: value },
}))
vi.mock("@payky/core/modules/business-site/business-site-actions", () => ({
  linkBusinessSiteOffers:
    ({ offerOwner }: { readonly offerOwner: { readonly id: string } }) =>
    async () => {
      fake.offerEvents.push(`link ${offerOwner.id}`)
      return { ok: true, value: undefined }
    },
}))
vi.mock("../../atoms/cashu.ts", async () => {
  const { atom } = await import("jotai")
  return { cashuShardStoreAtom: atom({}), cashuWalletDepAtom: atom({}) }
})
vi.mock("../../atoms/device-evolu.ts", async () => {
  const { atom } = await import("jotai")
  return { deviceEvoluAtom: atom(deviceEvolu) }
})
vi.mock("../../atoms/evolu.ts", async () => {
  const { atom } = await import("jotai")
  return { evoluAtom: atom({ appOwner: {} }) }
})
vi.mock("../../atoms/notifications.ts", async () => {
  const { atom } = await import("jotai")
  return { notificationStoreAtom: atom({ notifications: {} }) }
})
vi.mock("../../atoms/qerko-connection-status.ts", () => ({
  qerkoConnectionStatusStore: {},
}))

// The consent row of the device database, as `useCanReachBanks` reads it,
// and the site row.
vi.mock("../../hooks/use-evolu-query.ts", async () => {
  const { useSyncExternalStore } = await import("react")
  return {
    useEvoluQuery: (query: unknown) => {
      const siteRows = useSyncExternalStore(
        (listener) => {
          fake.siteRowListeners.add(listener)
          return () => fake.siteRowListeners.delete(listener)
        },
        () => fake.siteRows
      )
      return { data: query === "businessSiteQuery" ? siteRows : [] }
    },
    useDeviceEvoluQuery: () => {
      const serviceProxyEnabled = useSyncExternalStore(
        (listener) => {
          fake.consentListeners.add(listener)
          return () => fake.consentListeners.delete(listener)
        },
        () => fake.consent
      )
      return { data: [{ id: "settings", serviceProxyEnabled }] }
    },
  }
})

import {
  AppEvoluConsumers,
  CashuEvoluConsumers,
} from "./app-background-jobs.tsx"

/**
 * What React DOM touches of the page, a container and its document to render
 * nothing: no DOM runs in this suite.
 */
const fakeWindow = {
  event: undefined,
  document: { activeElement: null },
  HTMLIFrameElement: class {},
}
const createContainer = () => {
  const noop = () => {}
  const document = {
    nodeType: 9,
    defaultView: fakeWindow,
    addEventListener: noop,
    removeEventListener: noop,
  }
  return {
    nodeType: 1,
    nodeName: "DIV",
    tagName: "DIV",
    namespaceURI: "http://www.w3.org/1999/xhtml",
    ownerDocument: document,
    addEventListener: noop,
    removeEventListener: noop,
  }
}

const reactActEnvironment = globalThis as {
  IS_REACT_ACT_ENVIRONMENT?: boolean
}

let root: Root | null = null

const renderJobs = async () => {
  const store = createStore()
  root = createRoot(createContainer() as unknown as Element)
  await act(async () => {
    root?.render(
      createElement(
        Provider,
        { store },
        createElement(
          Fragment,
          null,
          createElement(AppEvoluConsumers),
          createElement(CashuEvoluConsumers)
        )
      )
    )
  })
}

const setConsent = async (value: 0 | 1 | null) => {
  await act(async () => {
    fake.setConsent(value)
  })
}

describe("app background jobs and the service proxy consent", () => {
  beforeEach(() => {
    vi.stubGlobal("window", fakeWindow)
    reactActEnvironment.IS_REACT_ACT_ENVIRONMENT = true
    fake.os = "web"
    fake.events = []
    fake.siteEvents = []
    fake.openingHoursEvents = []
    fake.offerEvents = []
    fake.reservationEvents = []
    fake.features = {
      websiteEnabled: false,
      openingHoursEnabled: false,
      offerEnabled: false,
      reservationEnabled: false,
    }
    fake.siteRows = []
    fake.fetchDepOptions = []
    fake.consent = null
  })

  afterEach(async () => {
    await act(async () => {
      root?.unmount()
    })
    root = null
    reactActEnvironment.IS_REACT_ACT_ENVIRONMENT = false
    vi.unstubAllGlobals()
  })

  test("in the PWA, turning the consent on and off starts and stops the bank jobs alone", async () => {
    await renderJobs()
    await vi.waitFor(() => {
      expect(fake.events).toEqual(["start app", "start cashu"])
    })
    // The fetch asks for the consent itself; the job deps never carry it.
    for (const options of fake.fetchDepOptions) {
      expect(options).toEqual({ deviceEvolu })
    }

    await setConsent(sqliteTrue)
    await vi.waitFor(() => {
      expect(fake.events.slice(2)).toEqual(["start bank"])
    })

    await setConsent(sqliteFalse)
    await vi.waitFor(() => {
      expect(fake.events.slice(3)).toEqual(["stop bank", "dispose bank run"])
    })

    await setConsent(sqliteTrue)
    await vi.waitFor(() => {
      expect(fake.events.slice(5)).toEqual(["start bank"])
    })

    // The app and Cashu jobs started once and were never stopped.
    expect(fake.events.filter((event) => /app|cashu/u.test(event))).toEqual([
      "start app",
      "start cashu",
    ])
  })

  test("in the APK, the bank jobs run from the start and the consent changes nothing", async () => {
    fake.os = "android"
    await renderJobs()
    await vi.waitFor(() => {
      expect([...fake.events].sort()).toEqual([
        "start app",
        "start bank",
        "start cashu",
      ])
    })

    await setConsent(sqliteTrue)
    await setConsent(sqliteFalse)
    await setConsent(null)
    await new Promise((resolve) => setTimeout(resolve, 10))

    expect(fake.events).toHaveLength(3)
  })

  test("the business site syncs and registers only while the account's website switch is on (business-site/0007)", async () => {
    await renderJobs()
    await vi.waitFor(() => {
      expect(fake.events).toEqual(["start app", "start cashu"])
    })
    expect(fake.siteEvents).toEqual([])

    await act(async () => {
      fake.setFeatureEnabled("websiteEnabled", true)
    })
    await vi.waitFor(() => {
      expect(fake.siteEvents).toEqual(["read site owner", "register site"])
    })

    // A published site stays online; it only stops being kept up to date.
    await act(async () => {
      fake.setFeatureEnabled("websiteEnabled", false)
    })
    expect(fake.siteEvents.slice(2)).toEqual(["stop registering"])
  })

  test("opening hours' owner syncs only while the account's opening hours switch is on (opening-hours/0004)", async () => {
    await renderJobs()
    await vi.waitFor(() => {
      expect(fake.events).toEqual(["start app", "start cashu"])
    })
    expect(fake.openingHoursEvents).toEqual([])

    // The website's switch is another feature's.
    await act(async () => {
      fake.setFeatureEnabled("websiteEnabled", true)
    })
    expect(fake.openingHoursEvents).toEqual([])

    await act(async () => {
      fake.setFeatureEnabled("openingHoursEnabled", true)
    })
    await vi.waitFor(() => {
      expect(fake.openingHoursEvents).toEqual(["read opening hours owner"])
    })
    expect(fake.siteEvents).toEqual(["read site owner", "register site"])
  })

  test("the reservation owner syncs only while the account's reservations switch is on", async () => {
    await renderJobs()
    await vi.waitFor(() => {
      expect(fake.events).toEqual(["start app", "start cashu"])
    })
    expect(fake.reservationEvents).toEqual([])

    // Another feature's switch syncs no reservation owner.
    await act(async () => {
      fake.setFeatureEnabled("offerEnabled", true)
    })
    expect(fake.reservationEvents).toEqual([])

    await act(async () => {
      fake.setFeatureEnabled("reservationEnabled", true)
    })
    await vi.waitFor(() => {
      expect(fake.reservationEvents).toEqual(["read reservation owner"])
    })
  })

  test("the offer owner syncs while the offers switch is on, and the site row links it only while the website's is on too", async () => {
    fake.siteRows = [{ offerOwner: null }]
    await renderJobs()
    await vi.waitFor(() => {
      expect(fake.events).toEqual(["start app", "start cashu"])
    })

    // The website alone syncs no offer owner and links nothing.
    await act(async () => {
      fake.setFeatureEnabled("websiteEnabled", true)
    })
    await vi.waitFor(() => {
      expect(fake.siteEvents).toEqual(["read site owner", "register site"])
    })
    expect(fake.offerEvents).toEqual([])

    // Offers on: the owner syncs, and the row, linking none, links it.
    await act(async () => {
      fake.setFeatureEnabled("offerEnabled", true)
    })
    await vi.waitFor(() => {
      expect(fake.offerEvents).toEqual(["read offer owner", "link offer-owner"])
    })

    // Linked: nothing more. Linking another owner: linked back.
    await act(async () => {
      fake.setSiteRows([{ offerOwner: "offer-owner" }])
    })
    await act(async () => {
      fake.setSiteRows([{ offerOwner: "another-owner" }])
    })
    await vi.waitFor(() => {
      expect(fake.offerEvents.slice(2)).toEqual(["link offer-owner"])
    })

    // Switched off: nothing is unlinked, and nothing links any more.
    await act(async () => {
      fake.setFeatureEnabled("offerEnabled", false)
    })
    await act(async () => {
      fake.setSiteRows([{ offerOwner: null }])
    })
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(fake.offerEvents).toEqual([
      "read offer owner",
      "link offer-owner",
      "link offer-owner",
    ])
  })

  test("the offers are linked once the site row exists, and not with the website off", async () => {
    await renderJobs()
    await act(async () => {
      fake.setFeatureEnabled("offerEnabled", true)
    })
    await vi.waitFor(() => {
      expect(fake.offerEvents).toEqual(["read offer owner"])
    })

    // A row with no link, but the website off: nothing to link from.
    await act(async () => {
      fake.setSiteRows([{ offerOwner: null }])
    })
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(fake.offerEvents).toEqual(["read offer owner"])

    // The website on, but no site row saved yet: still nothing.
    await act(async () => {
      fake.setSiteRows([])
      fake.setFeatureEnabled("websiteEnabled", true)
    })
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(fake.offerEvents).toEqual(["read offer owner"])

    // The site saved, from here or another device: linked.
    await act(async () => {
      fake.setSiteRows([{ offerOwner: null }])
    })
    await vi.waitFor(() => {
      expect(fake.offerEvents).toEqual(["read offer owner", "link offer-owner"])
    })
  })
})
