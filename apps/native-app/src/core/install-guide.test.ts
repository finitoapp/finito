import { describe, expect, test } from "vitest"
import { installWayOf } from "./install-guide.ts"

const iPhone = (rest: string) =>
  `Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ${rest}`
const mac = (rest: string) =>
  `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${rest}`

describe("installWayOf", () => {
  test.each([
    ["safariMenu", iPhone("Version/26.1 Mobile/15E148 Safari/604.1"), 5],
    ["safariShare", iPhone("Version/18.6 Mobile/15E148 Safari/604.1"), 5],
    ["chromeTop", iPhone("CriOS/140.0.0.0 Mobile/15E148 Safari/604.1"), 5],
    ["iosBrowser", iPhone("FxiOS/140.0 Mobile/15E148 Safari/605.1.15"), 5],
    [
      "inApp",
      iPhone("Mobile/15E148 Instagram 390.0.0.20 (iPhone17,1; iOS 18_6)"),
      5,
    ],
    ["inApp", iPhone("Mobile/15E148 [FBAN/FBIOS;FBAV/500.0]"), 5],
    ["inApp", iPhone("Mobile/15E148"), 5],
    [
      "safariTop",
      mac(
        "AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15"
      ),
      5,
    ],
    [
      "dock",
      mac(
        "AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Safari/605.1.15"
      ),
      0,
    ],
    [
      "unsupported",
      mac(
        "AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Safari/605.1.15"
      ),
      0,
    ],
    [
      "prompt",
      mac(
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0"
      ),
      0,
    ],
    [
      "unsupported",
      "Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0",
      0,
    ],
    [
      "android",
      "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36",
      5,
    ],
  ] as const)("installs by %s from %s", (way, userAgent, maxTouchPoints) => {
    expect(installWayOf({ userAgent, maxTouchPoints })).toBe(way)
  })
})
