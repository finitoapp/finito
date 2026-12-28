// @vitest-environment jsdom
import { nextMidnight, nextMinute, useNow } from "@payky/app-shared/use-now"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"

const minutes = (now: Date) => [nextMinute(now)]
const Clock = () => Math.floor(useNow(minutes).getTime() / 60_000)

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

test("the next midnight is the local one, on the days the time changes too", () => {
  expect(nextMidnight(new Date(2026, 9, 25))).toBe(
    new Date(2026, 9, 26).getTime()
  )
  expect(nextMidnight(new Date(2026, 2, 29, 23, 59))).toBe(
    new Date(2026, 2, 30).getTime()
  )
})
