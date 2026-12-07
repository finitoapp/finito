import { afterEach, describe, expect, it, vi } from "vitest"
import {
  type ServiceWorkerHandle,
  type ServiceWorkerPage,
  watchServiceWorker,
} from "./service-worker.web.ts"

const createListeners = () => {
  const listeners = new Map<string, Array<() => void>>()
  return {
    addEventListener: (type: string, listener: () => void) => {
      listeners.set(type, [...(listeners.get(type) ?? []), listener])
    },
    emit: (type: string) => {
      for (const listener of listeners.get(type) ?? []) listener()
    },
  }
}

const setUp = ({ controlled = true } = {}) => {
  const calls: string[] = []
  const workboxEvents = createListeners()
  const workbox: ServiceWorkerHandle = {
    addEventListener: workboxEvents.addEventListener,
    register: async () => {
      calls.push("register")
      return undefined
    },
    update: async () => {
      calls.push("update")
    },
    messageSkipWaiting: () => {
      calls.push("skipWaiting")
    },
  }
  const documentEvents = createListeners()
  const document = {
    visibilityState: "visible" as DocumentVisibilityState,
    addEventListener: documentEvents.addEventListener,
  }
  const page: ServiceWorkerPage = {
    document,
    isControlled: () => controlled,
    reload: () => calls.push("reload"),
  }
  const offers: Array<() => void> = []
  watchServiceWorker((apply) => offers.push(apply), workbox, page)
  return { calls, offers, workboxEvents, documentEvents, document }
}

afterEach(() => {
  vi.useRealTimers()
})

describe("watchServiceWorker", () => {
  it("offers a waiting worker and reloads only once it is accepted and in control", () => {
    const { calls, offers, workboxEvents } = setUp()
    expect(calls).toEqual(["register"])

    workboxEvents.emit("waiting")
    expect(offers).toHaveLength(1)
    expect(calls).toEqual(["register"])

    offers[0]?.()
    expect(calls).toEqual(["register", "skipWaiting"])
    workboxEvents.emit("controlling")
    expect(calls).toEqual(["register", "skipWaiting", "reload"])
  })

  it("offers nothing to a page the worker does not control", () => {
    const { offers, workboxEvents } = setUp({ controlled: false })

    workboxEvents.emit("waiting")
    expect(offers).toHaveLength(0)
  })

  it("looks for a new worker when the app comes back and every hour", () => {
    vi.useFakeTimers()
    const { calls, documentEvents, document } = setUp()

    document.visibilityState = "hidden"
    documentEvents.emit("visibilitychange")
    expect(calls).toEqual(["register"])

    document.visibilityState = "visible"
    documentEvents.emit("visibilitychange")
    expect(calls).toEqual(["register", "update"])

    vi.advanceTimersByTime(60 * 60 * 1000)
    expect(calls).toEqual(["register", "update", "update"])
  })
})
