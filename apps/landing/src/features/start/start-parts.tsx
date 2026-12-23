import type { ShotName } from "@payky/doc-mockups/compose-mockup"
import {
  frameHeight,
  frameScreenCornerRadius,
  frameScreenHeight,
  frameScreenLeft,
  frameScreenTop,
  frameScreenWidth,
  frameWidth,
} from "@payky/doc-mockups/phone-frame-geometry"
import type { CSSProperties, ReactNode } from "react"
import {
  percent,
  shotThemes,
  type ThemedShot,
} from "@/features/landing/landing-parts.tsx"
import type { ScreenBox } from "@/features/start/start-demo.ts"
import { cn } from "@/lib/utils.ts"

/*
 * Getting started's pieces that both its server components and its client
 * islands draw: no state, no copy, no site.
 */

export const pageClassName = "mx-auto max-w-6xl px-4 sm:px-6 lg:px-8"

export const buttonClassName =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-base font-bold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foreground disabled:pointer-events-none disabled:opacity-40"

export const boxStyle = (box: ScreenBox): CSSProperties => ({
  left: percent(box.left),
  top: percent(box.top),
  width: percent(box.width),
  height: percent(box.height),
})

/** The phone frame's screen inside a documentation mockup, its corners rounded as the frame's. */
const screenStyle: CSSProperties = {
  left: percent((frameScreenLeft / frameWidth) * 100),
  top: percent((frameScreenTop / frameHeight) * 100),
  width: percent((frameScreenWidth / frameWidth) * 100),
  height: percent((frameScreenHeight / frameHeight) * 100),
  borderRadius: `${percent((frameScreenCornerRadius / frameScreenWidth) * 100)} / ${percent((frameScreenCornerRadius / frameScreenHeight) * 100)}`,
}

/** A documentation screen as the page shows it: its addresses and its alt text, filled in. */
export interface PhoneShot {
  readonly name: ShotName
  readonly src: ThemedShot
  readonly alt: string
}

/**
 * The app's screens as its documentation captures them, phone-framed, one
 * shown at a time, and what is drawn over the screen: places to tap and the
 * demo's controls, laid out in percent of the screen and sized in `cqw`.
 */
export function Phone({
  shots,
  shown,
  className,
  children,
}: {
  readonly shots: ReadonlyArray<PhoneShot>
  readonly shown: number
  readonly className?: string
  readonly children?: ReactNode
}) {
  return (
    <div
      className={cn(
        "relative mx-auto aspect-[1164/2044] w-full max-w-[22rem]",
        className
      )}
    >
      {shots.flatMap((shot, index) =>
        shotThemes.map(({ theme, className: themeClassName }) => (
          <img
            key={`${shot.name} ${theme}`}
            src={shot.src[theme]}
            alt={index === shown ? shot.alt : ""}
            aria-hidden={index === shown ? undefined : true}
            width={frameWidth}
            height={frameHeight}
            loading="lazy"
            decoding="async"
            className={cn(
              "absolute inset-0 h-full w-full transition-opacity duration-300 motion-reduce:transition-none",
              index === shown ? "opacity-100" : "opacity-0",
              themeClassName
            )}
          />
        ))
      )}
      <div className="@container absolute overflow-hidden" style={screenStyle}>
        {children}
      </div>
    </div>
  )
}

export function Hotspot({
  box,
  className,
}: {
  readonly box: ScreenBox
  readonly className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn("landing-hotspot", className)}
      style={boxStyle(box)}
    />
  )
}
