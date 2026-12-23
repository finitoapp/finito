import { describe, expect, test } from "vitest"
import { scanPermissionView, shouldAcceptScan } from "./scan-state.ts"

describe("scanPermissionView", () => {
  test("maps every permission state", () => {
    const denied = { granted: false, status: "denied" }
    expect(scanPermissionView(null, false)).toBe("checking")
    expect(
      scanPermissionView(
        { granted: true, canAskAgain: true, status: "granted" },
        false
      )
    ).toBe("granted")
    expect(scanPermissionView({ ...denied, canAskAgain: true }, false)).toBe(
      "request"
    )
    expect(scanPermissionView({ ...denied, canAskAgain: false }, false)).toBe(
      "open-settings"
    )
  })
  test("asks by itself once, while nothing was decided yet", () => {
    const undecided = {
      granted: false,
      canAskAgain: true,
      status: "undetermined",
    }
    expect(scanPermissionView(undecided, false)).toBe("ask")
    expect(scanPermissionView(undecided, true)).toBe("request")
  })
})

describe("shouldAcceptScan", () => {
  const last = { value: "a", at: 1000 }
  test("rejects the same value inside the window", () => {
    expect(shouldAcceptScan(last, "a", 2500, 2000)).toBe(false)
  })
  test("accepts it after the window, or a different value at once", () => {
    expect(shouldAcceptScan(last, "a", 3000, 2000)).toBe(true)
    expect(shouldAcceptScan(last, "b", 1001, 2000)).toBe(true)
    expect(shouldAcceptScan(null, "a", 0, 2000)).toBe(true)
  })
})
