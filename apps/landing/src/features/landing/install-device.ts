import type { NativeWayInId } from "@/core/landing-site.ts"

/** What a visitor installs the app on, each with a way of its own (landing/0032). */
export type InstallDevice = "android" | "ios" | "pc"

/**
 * The device a browser runs on. An iPad asks for desktop pages as a Mac and
 * gives itself away only by its touch screen, which no Mac has.
 */
export const installDeviceOf = ({
  userAgent,
  maxTouchPoints,
}: Pick<Navigator, "userAgent" | "maxTouchPoints">): InstallDevice => {
  if (/android/iu.test(userAgent)) return "android"
  return /iphone|ipad|ipod/iu.test(userAgent) ||
    (/macintosh/iu.test(userAgent) && maxTouchPoints > 1)
    ? "ios"
    : "pc"
}

/** A place the native app comes from, named in the page's language. */
export interface NativeWayIn {
  readonly id: NativeWayInId
  readonly href: string
  readonly label: string
}

/** A store opens in a tab of its own; the APK downloads from this one. */
export const nativeLinkProps = ({
  id,
  href,
}: Pick<NativeWayIn, "id" | "href">) =>
  id === "apk"
    ? { href }
    : { href, target: "_blank", rel: "noopener noreferrer" }
