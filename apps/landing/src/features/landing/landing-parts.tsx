import type { LucideIcon } from "lucide-react"
import type { CSSProperties, ReactNode } from "react"
import { buttonVariants } from "@/components/ui/button.tsx"
import { Reveal } from "@/features/landing/landing-effects.tsx"
import { cn } from "@/lib/utils.ts"

/*
 * The pieces the landing's pages are built of. None holds state or reads the
 * copy or the site: a page passes them its strings and addresses, so a
 * server component and a client component can both draw them.
 */

export interface Point {
  readonly x: number
  readonly y: number
}

/** An app screen in the page's theme. */
export interface ThemedShot {
  readonly light: string | undefined
  readonly dark: string | undefined
}

/**
 * The classes that show each theme's picture on the page of that theme only.
 * Both are in the document, since the theme is only known in the browser;
 * give them `loading="lazy"`, and the one not displayed is never downloaded.
 */
export const shotThemes = [
  { theme: "light", className: "dark:hidden" },
  { theme: "dark", className: "hidden dark:block" },
] as const satisfies ReadonlyArray<{
  readonly theme: keyof ThemedShot
  readonly className: string
}>

export const percent = (value: number) => `${value}%`

/** A soft pool of accent light behind the product. */
export function Glow({
  size,
  top,
  left,
}: {
  readonly size: string
  readonly top: string
  readonly left: string
}) {
  return (
    <div
      aria-hidden="true"
      className="landing-glow"
      style={{
        width: size,
        height: size,
        top,
        left,
        transform: "translate(-50%, -50%)",
      }}
    />
  )
}

/**
 * A spark of accent light travelling from one percent position to another,
 * or whatever `children` draw, such as a padlock (`landing-pulse-icon`).
 */
export function Pulse({
  from,
  to,
  via,
  delay,
  duration,
  className,
  children,
}: {
  readonly from: Point
  readonly to: Point
  /** The apex of an arc to travel along instead of the straight line; it bulges along one axis only. */
  readonly via?: Point
  readonly delay: number
  readonly duration?: number
  readonly className?: string
  readonly children?: ReactNode
}) {
  const style: CSSProperties & Record<`--${string}`, string> = {
    "--from-x": percent(from.x),
    "--from-y": percent(from.y),
    "--to-x": percent(to.x),
    "--to-y": percent(to.y),
    ...(via === undefined
      ? {}
      : { "--via-x": percent(via.x), "--via-y": percent(via.y) }),
    animationDelay: `${delay}s`,
    animationDuration: duration === undefined ? undefined : `${duration}s`,
  }
  return (
    <div
      aria-hidden="true"
      className={cn(
        "landing-pulse",
        via !== undefined &&
          (from.y === to.y ? "landing-pulse-arc-y" : "landing-pulse-arc-x"),
        className
      )}
      style={style}
    >
      {children}
    </div>
  )
}

/** Places a piece of a stage at percent offsets. */
export function Placed({
  children,
  className,
  ...placement
}: Pick<CSSProperties, "left" | "right" | "top" | "bottom" | "width"> & {
  readonly children: ReactNode
  readonly className?: string
}) {
  return (
    <div className={className} style={{ position: "absolute", ...placement }}>
      {children}
    </div>
  )
}

/** A phone in the gold rim of the app's mockups, around a rounded screen. */
export function PhoneFrame({ children }: { readonly children: ReactNode }) {
  return (
    <div className="rounded-[1.6rem] bg-linear-to-br from-[oklch(0.86_0.13_88)] via-[oklch(0.62_0.12_75)] to-[oklch(0.82_0.13_88)] p-[3px] shadow-2xl">
      <div className="rounded-[calc(1.6rem-3px)] bg-[#0b0c0d] p-[4%]">
        {children}
      </div>
    </div>
  )
}

/** The eyebrow above a section title: a small accent label. */
export function Eyebrow({ children }: { readonly children: ReactNode }) {
  return (
    <p className="font-mono text-sm font-semibold tracking-[0.12em] text-(--landing-ink) uppercase">
      {children}
    </p>
  )
}

export const primaryActionClassName = cn(
  buttonVariants({ size: "lg" }),
  "h-12 rounded-full px-6 text-base font-semibold has-data-[icon=inline-start]:pl-5"
)

const sectionClassName = "mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24"

const titleClassName =
  "text-4xl font-extrabold tracking-tight text-balance sm:text-5xl"

export const bodyClassName =
  "text-lg leading-relaxed text-pretty text-muted-foreground"

/** A full-width band of a page, plain or muted to set it off. */
export function Band({
  id,
  muted = false,
  children,
}: {
  readonly id?: string
  readonly muted?: boolean
  readonly children: ReactNode
}) {
  return (
    <section id={id} className={cn("scroll-mt-16", muted && "bg-muted/40")}>
      <div className={sectionClassName}>{children}</div>
    </section>
  )
}

export function SectionHeading({
  eyebrow,
  title,
  body,
}: {
  readonly eyebrow: string
  readonly title: string
  readonly body?: string
}) {
  return (
    <Reveal className="flex max-w-3xl flex-col gap-4">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className={titleClassName}>{title}</h2>
      {body === undefined ? null : <p className={bodyClassName}>{body}</p>}
    </Reveal>
  )
}

export interface IconCard {
  readonly icon: LucideIcon
  readonly title: string
  readonly body: string
  readonly link?: { readonly label: string; readonly href: string }
}

export function IconGrid({
  items,
}: {
  readonly items: ReadonlyArray<IconCard>
}) {
  return (
    <div className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => {
        const Icon = item.icon
        return (
          <Reveal key={item.title}>
            <article className="flex flex-col gap-3">
              <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-(--landing-ink)">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <h3 className="text-xl font-semibold tracking-tight">
                {item.title}
              </h3>
              <p className="leading-relaxed text-pretty text-muted-foreground">
                {item.body}
              </p>
              {item.link === undefined ? null : (
                <a
                  className="font-semibold text-(--landing-ink) hover:underline"
                  href={item.link.href}
                >
                  {item.link.label}
                </a>
              )}
            </article>
          </Reveal>
        )
      })}
    </div>
  )
}
