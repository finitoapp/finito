"use client"

import { useEventListener } from "@dedalik/use-react"
import { PlayIcon } from "lucide-react"
import { type ReactNode, useState, useSyncExternalStore } from "react"
import { buttonVariants } from "@/components/ui/button.tsx"
import {
  type InstallDevice,
  installDeviceOf,
  type NativeWayIn,
  nativeLinkProps,
} from "@/features/landing/install-device.ts"
import { nativeWayInIcons } from "@/features/landing/landing-native-icons.ts"
import type { Language } from "@/i18n/resources.ts"
import { cn } from "@/lib/utils.ts"

declare global {
  interface WindowEventMap {
    readonly appinstalled: Event
  }
}

/** The web app, a plain link to another document (landing/0003). */
export interface WebWayIn {
  readonly href: string
  readonly label: string
}

const subscribeToNothing = () => () => {}

/**
 * The device the visitor is on, whose way in the page offers first
 * (landing/0032). A computer on the server and while hydrating, so the
 * prerendered page and the first render agree (landing/0002); a phone's page
 * switches right after.
 */
const useInstallDevice = (): InstallDevice =>
  useSyncExternalStore(
    subscribeToNothing,
    () => installDeviceOf(navigator),
    () => "pc"
  )

/**
 * The piece of the page for the visitor's device. The server renders each
 * one; this island only picks.
 */
export function ForDevice({
  nodes,
}: {
  readonly nodes: Readonly<Record<InstallDevice, ReactNode>>
}) {
  return nodes[useInstallDevice()]
}

const devices = [
  "android",
  "ios",
  "pc",
] as const satisfies ReadonlyArray<InstallDevice>

/** The switch between the devices to install on. */
export function DevicePicker({
  label,
  names,
  device,
  onPick,
}: {
  readonly label: string
  readonly names: Readonly<Record<InstallDevice, string>>
  readonly device: InstallDevice
  readonly onPick: (device: InstallDevice) => void
}) {
  return (
    <fieldset
      aria-label={label}
      className="flex flex-wrap gap-1.5 rounded-[26px] bg-muted p-[5px]"
    >
      {devices.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === device}
          onClick={() => onPick(option)}
          className={cn(
            "h-11 rounded-full px-3.5 text-[15px] font-bold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foreground sm:px-[18px]",
            option === device
              ? "bg-card text-foreground shadow-[0_1px_3px_rgb(38_43_54/0.18)]"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {names[option]}
        </button>
      ))}
    </fieldset>
  )
}

/**
 * The ways to install by device, the visitor's own open until they pick
 * another (landing/0032). Every panel is in the page, so its links are there
 * for a crawler too.
 */
export function InstallSwitch({
  label,
  names,
  panels,
}: {
  readonly label: string
  readonly names: Readonly<Record<InstallDevice, string>>
  readonly panels: Readonly<Record<InstallDevice, ReactNode>>
}) {
  const own = useInstallDevice()
  const [picked, setPicked] = useState<InstallDevice | null>(null)
  const device = picked ?? own
  return (
    <div className="flex w-full flex-col gap-7">
      <div className="flex flex-col items-center gap-3.5">
        <p aria-hidden="true" className="text-lg text-muted-foreground">
          {label}
        </p>
        <DevicePicker
          label={label}
          names={names}
          device={device}
          onPick={setPicked}
        />
      </div>
      {devices.map((option) => (
        <div key={option} hidden={option !== device}>
          {panels[option]}
        </div>
      ))}
    </div>
  )
}

const actionClassName = (primary: boolean) =>
  cn(
    buttonVariants({ variant: primary ? "default" : "secondary", size: "lg" }),
    "h-12 rounded-full px-7 text-base font-semibold has-data-[icon=inline-start]:pl-6"
  )

/**
 * Every way in at once, the visitor's main one first and the only one filled
 * in: the download section where the landing shares the app's origin, which
 * has no install guide to lead to (landing/0032).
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
  const isAndroid = useInstallDevice() === "android"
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
