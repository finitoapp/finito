/**
 * The ways a browser gets the app onto the device's home screen or dock,
 * each with its own steps in the install guide (landing/0032):
 *
 * - `safariMenu` iOS 26's Safari, whose Share sits under "⋯" at the bottom
 *   right, `safariShare` an older one with Share at the bottom center, and
 *   `safariTop` an iPad's with Share at the top right;
 * - `chromeTop` Chrome on iOS, Share at the right of the address bar;
 * - `iosBrowser` any other browser on iOS, Share somewhere in its menu;
 * - `inApp` a page opened inside another app, which cannot install;
 * - `dock` Safari on a Mac, from its File menu (macOS 14, Safari 17);
 * - `prompt` Chrome and Edge on a computer, which ask in a dialog;
 * - `android` the store rather than the web app;
 * - `unsupported` a browser that installs nothing, such as Firefox.
 */
export type InstallWay =
  | "safariMenu"
  | "safariShare"
  | "safariTop"
  | "chromeTop"
  | "iosBrowser"
  | "inApp"
  | "dock"
  | "prompt"
  | "android"
  | "unsupported"

/** Apps whose own browser names itself beside, or in place of, Safari. */
const inAppBrowser = /FBAN|FBAV|Instagram|Line\/|GSA\/|LinkedInApp|Snapchat/u

export const installWayOf = ({
  userAgent,
  maxTouchPoints,
}: Pick<Navigator, "userAgent" | "maxTouchPoints">): InstallWay => {
  if (/android/iu.test(userAgent)) return "android"
  // iOS 26 freezes the system's version in the string, never Safari's.
  const safari = Number(/Version\/(\d+)[^ ]* .*Safari\//u.exec(userAgent)?.[1])
  // An iPad asks for desktop pages as a Mac; only its touch screen tells.
  const iPad =
    /iPad/u.test(userAgent) ||
    (/Macintosh/u.test(userAgent) && maxTouchPoints > 1)
  if (iPad || /iPhone|iPod/u.test(userAgent)) {
    if (inAppBrowser.test(userAgent)) return "inApp"
    if (/CriOS/u.test(userAgent)) return "chromeTop"
    if (/FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo|Brave/u.test(userAgent)) {
      return "iosBrowser"
    }
    // A bare web view names no Safari.
    if (Number.isNaN(safari)) return "inApp"
    if (iPad) return "safariTop"
    return safari >= 26 ? "safariMenu" : "safariShare"
  }
  if (/Chrome\//u.test(userAgent)) return "prompt"
  return /Macintosh/u.test(userAgent) && safari >= 17 ? "dock" : "unsupported"
}

/** Where the Share button (or the menu holding it) is, off the page's edge. */
export const installPointerOf = {
  safariMenu: "bottomRight",
  safariShare: "bottomCenter",
  safariTop: "topRight",
  chromeTop: "topRight",
  iosBrowser: null,
  inApp: null,
  dock: null,
  prompt: null,
  android: null,
  unsupported: null,
} as const satisfies Record<
  InstallWay,
  "bottomRight" | "bottomCenter" | "topRight" | null
>
