"use client"

import { useEventListener } from "@dedalik/use-react"
import { PlayIcon } from "lucide-react"
import { type ReactNode, useSyncExternalStore } from "react"
import { buttonVariants } from "@/components/ui/button.tsx"
import type { NativeWayInId } from "@/core/landing-site.ts"
import { nativeWayInIcons } from "@/features/landing/landing-native-icons.ts"
import type { Language } from "@/i18n/resources.ts"
import { cn } from "@/lib/utils.ts"

declare global {
  interface WindowEventMap {
    readonly appinstalled: Event
  }
}

/** A place the native app comes from, named in the page's language. */
export interface NativeWayIn {
  readonly id: NativeWayInId
  readonly href: string
  readonly label: string
}

/** The web app, a plain link to another document (landing/0003). */
export interface WebWayIn {
  readonly href: string
  readonly label: string
}

/** A store opens in a tab of its own; the APK downloads from this one. */
export const nativeLinkProps = (option: NativeWayIn) =>
  option.id === "apk"
    ? { href: option.href }
    : { href: option.href, target: "_blank", rel: "noopener noreferrer" }

const subscribeToNothing = () => () => {}

/**
 * Whether the visitor is on Android, whose main way in is the native app
 * (landing/0016). `false` on the server and while hydrating, so the
 * prerendered page and the first render agree (landing/0002); an Android
 * visitor's page switches right after.
 */
export const useIsAndroid = (): boolean =>
  useSyncExternalStore(
    subscribeToNothing,
    () => /android/iu.test(navigator.userAgent),
    () => false
  )

/**
 * The page's main action: the recommended store on Android, opening the web
 * app everywhere else (landing/0016). The server renders both contents; this
 * island only picks one.
 */
export function MainWayInLink({
  native,
  web,
  className,
}: {
  /** The recommended store and what its button says, where there is one. */
  readonly native?: {
    readonly option: NativeWayIn
    readonly content: ReactNode
  }
  readonly web: { readonly href: string; readonly content: ReactNode }
  readonly className?: string
}) {
  const isAndroid = useIsAndroid()
  return isAndroid && native !== undefined ? (
    <a {...nativeLinkProps(native.option)} className={className}>
      {native.content}
    </a>
  ) : (
    <a href={web.href} className={className}>
      {web.content}
    </a>
  )
}

const actionClassName = (primary: boolean) =>
  cn(
    buttonVariants({ variant: primary ? "default" : "secondary", size: "lg" }),
    "h-12 rounded-full px-7 text-base font-semibold has-data-[icon=inline-start]:pl-6"
  )

/**
 * Every way in at once, the visitor's main one first and the only one filled
 * in (landing/0016): the home page's download section and the help center's
 * installation guide (landing/0018) show them.
 */
export function LandingWaysIn({
  language,
  native,
  web,
  className,
}: {
  readonly language: Language
  readonly native: ReadonlyArray<NativeWayIn>
  readonly web: WebWayIn
  readonly className?: string
}) {
  const isAndroid = useIsAndroid()
  const [recommended, ...otherNative] = native

  // The browser installs the app from its own menu, where the landing shares
  // the app's manifest; the app then starts in this page's language. The
  // module that remembers it (and its zod) loads only then.
  useEventListener("appinstalled", async () => {
    const { rememberInstallLanguage } = await import(
      "@payky/web-shared/landing-redirect"
    )
    rememberInstallLanguage(language)
  })

  const nativeButton = (option: NativeWayIn, primary: boolean) => {
    const Icon = nativeWayInIcons[option.id]
    return (
      <a
        key={option.id}
        {...nativeLinkProps(option)}
        className={actionClassName(primary)}
      >
        <Icon aria-hidden="true" data-icon="inline-start" />
        {option.label}
      </a>
    )
  }
  const webButton = (primary: boolean) => (
    // The app is another document than this prerendered page, and starts in
    // this page's language (landing/0003).
    <a key="web" href={web.href} className={actionClassName(primary)}>
      <PlayIcon aria-hidden="true" data-icon="inline-start" />
      {web.label}
    </a>
  )
  const nativeFirst = isAndroid && recommended !== undefined

  return (
    <div className={cn("flex flex-wrap gap-3", className)}>
      {nativeFirst
        ? [
            nativeButton(recommended, true),
            webButton(false),
            ...otherNative.map((option) => nativeButton(option, false)),
          ]
        : [
            webButton(true),
            ...native.map((option) => nativeButton(option, false)),
          ]}
    </div>
  )
}
