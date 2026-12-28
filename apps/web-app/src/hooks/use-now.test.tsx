// @vitest-environment jsdom
import { useNow } from "@payky/app-shared/use-now"
import { TimestampMs } from "@payky/core/modules/shared/schema"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"

const nextMinute = (now: Date) =>
  TimestampMs((Math.floor(now.getTime() / 60_000) + 1) * 60_000)
const Clock = () => Math.floor(useNow(nextMinute).getTime() / 60_000)

afterEach(() => {
  vi.useRealTimers()
})

test("a recurring deadline ticks every time, not only the first", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  vi.useFakeTimers({ now: 0 })
  const container = document.createElement("div")
  const root = createRoot(container)
  await act(() => root.render(<Clock />))

  for (const minute of ["1", "2", "3"]) {
    await act(() => vi.advanceTimersByTimeAsync(60_001))
    expect(container.textContent).toBe(minute)
  }

  await act(() => root.unmount())
})
