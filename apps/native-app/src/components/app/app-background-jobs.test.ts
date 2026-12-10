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
  return {
    os: "web" as "web" | "android",
    demo: null as string | null,
    events: [] as string[],
    openingHoursEvents: [] as string[],
    offerEvents: [] as string[],
    reservationEvents: [] as string[],
    eetLogEvents: [] as string[],
    // The EET settings row's log sync switch, as `EetLogOwnerSync` reads it.
    eetLogSync: null as 0 | 1 | null,
    eetLogListeners: new Set<() => void>(),
    setEetLogSync(value: 0 | 1 | null) {
      this.eetLogSync = value
      for (const listener of this.eetLogListeners) listener()
    },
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
  businessSiteBackgroundJobs: () => [{ group: "business-site" }],
  comgateBackgroundJobs: [{ group: "comgate" }],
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
vi.mock("@payky/core/integrations/comgate/comgate-terminal-client", () => ({
  createComgateTerminalApiDep: () => ({}),
}))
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
    // Read anew by each test's store, so a test sets `fake.demo` first.
    accountAtom: atom(() => ({
      id: "device-account-1",
      device: { id: "device-1" },
      demo: fake.demo,
      masterKey: "master-key",
    })),
  }
})
vi.mock("../../atoms/app-migrations.ts", async () => {
  const { atom } = await import("jotai")
  return { appMigrationsAtom: atom(null) }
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
// The EET log owner's sync, started on mount and stopped on unmount, as
// `useEetLogOwnerSync`'s effect does.
vi.mock("../../hooks/use-eet-log-owner-sync.ts", async () => {
  const { useEffect } = await import("react")
  return {
    useEetLogOwnerSync: () => {
      useEffect(() => {
        fake.eetLogEvents.push("start EET log sync")
        return () => {
          fake.eetLogEvents.push("stop EET log sync")
        }
      }, [])
    },
  }
})
vi.mock("@payky/core/modules/eet/eet-queries", () => ({
  eetSettingsQuery: { name: "eetSettings" },
}))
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
// and the EET settings row of the app's, as `EetLogOwnerSync` reads it.
vi.mock("../../hooks/use-evolu-query.ts", async () => {
  const { useSyncExternalStore } = await import("react")
  return {
    useEvoluQuery: () => {
      const logSyncEnabled = useSyncExternalStore(
        (listener) => {
          fake.eetLogListeners.add(listener)
          return () => fake.eetLogListeners.delete(listener)
        },
        () => fake.eetLogSync
      )
      return { data: [{ logSyncEnabled }] }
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
    fake.demo = null
    fake.events = []
    fake.openingHoursEvents = []
    fake.offerEvents = []
    fake.reservationEvents = []
    fake.eetLogEvents = []
    fake.eetLogSync = null
    fake.features = {
      websiteEnabled: false,
      openingHoursEnabled: false,
      offerEnabled: false,
      reservationEnabled: false,
    }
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
        // Comgate answers the APK alone (comgate/0005).
        "start comgate",
      ])
    })

    await setConsent(sqliteTrue)
    await setConsent(sqliteFalse)
    await setConsent(null)
    await new Promise((resolve) => setTimeout(resolve, 10))

    expect(fake.events).toHaveLength(4)
  })

  test("the business sites' publish job runs only while the account's website switch is on (business-site/0007)", async () => {
    await renderJobs()
    await vi.waitFor(() => {
      expect(fake.events).toEqual(["start app", "start cashu"])
    })

    await act(async () => {
      fake.setFeatureEnabled("websiteEnabled", true)
    })
    await vi.waitFor(() => {
      expect(fake.events.slice(2)).toEqual(["start business-site"])
    })

    // A published site stays online; it only stops being kept up to date.
    await act(async () => {
      fake.setFeatureEnabled("websiteEnabled", false)
    })
    await vi.waitFor(() => {
      expect(fake.events.slice(3)).toEqual([
        "stop business-site",
        "dispose business-site run",
      ])
    })
    // The other jobs never restarted.
    expect(fake.events.filter((event) => /app|cashu/u.test(event))).toEqual([
      "start app",
      "start cashu",
    ])
  })

  test("a demo account runs no publish job, even with the website switched on", async () => {
    fake.demo = "seeded"
    fake.features = { ...fake.features, websiteEnabled: true }
    await renderJobs()
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(fake.events).toEqual([])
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

  test("the offer owner syncs only while the offers switch is on, apart from the website's", async () => {
    await renderJobs()
    await vi.waitFor(() => {
      expect(fake.events).toEqual(["start app", "start cashu"])
    })

    // The website alone syncs no offer owner.
    await act(async () => {
      fake.setFeatureEnabled("websiteEnabled", true)
    })
    await vi.waitFor(() => {
      expect(fake.events.slice(2)).toEqual(["start business-site"])
    })
    expect(fake.offerEvents).toEqual([])

    await act(async () => {
      fake.setFeatureEnabled("offerEnabled", true)
    })
    await vi.waitFor(() => {
      expect(fake.offerEvents).toEqual(["read offer owner"])
    })
  })

  test("the EET log owner syncs only while the account switches the log's sync on, and stops at once when it goes off (eet/0017)", async () => {
    await renderJobs()
    await vi.waitFor(() => {
      expect(fake.events).toEqual(["start app", "start cashu"])
    })
    // Never set is off, and so is off.
    expect(fake.eetLogEvents).toEqual([])
    await act(async () => {
      fake.setEetLogSync(0)
    })
    expect(fake.eetLogEvents).toEqual([])

    await act(async () => {
      fake.setEetLogSync(1)
    })
    await vi.waitFor(() => {
      expect(fake.eetLogEvents).toEqual(["start EET log sync"])
    })

    await act(async () => {
      fake.setEetLogSync(0)
    })
    expect(fake.eetLogEvents).toEqual([
      "start EET log sync",
      "stop EET log sync",
    ])
  })
})
