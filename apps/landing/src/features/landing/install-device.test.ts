import { describe, expect, test } from "vitest"
import { installDeviceOf } from "./install-device.ts"

describe("installDeviceOf", () => {
  test.each([
    [
      "android",
      "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36",
      5,
    ],
    [
      "ios",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1",
      5,
    ],
    // An iPad asking for desktop pages, as it does by default.
    [
      "ios",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15",
      5,
    ],
    [
      "pc",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15",
      0,
    ],
    // A Windows laptop with a touch screen.
    [
      "pc",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36",
      10,
    ],
  ] as const)("reads %s from %s", (device, userAgent, maxTouchPoints) => {
    expect(installDeviceOf({ userAgent, maxTouchPoints })).toBe(device)
  })
})
