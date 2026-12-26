import {
  ArrowDownIcon,
  CheckIcon,
  type LucideIcon,
  MessageCircleIcon,
} from "lucide-react"
import { buttonVariants } from "@/components/ui/button.tsx"
import { landingT } from "@/core/landing-copy.ts"
import { landingTerminalPaths } from "@/core/landing-site.ts"
import { Reveal } from "@/features/landing/landing-effects.tsx"
import { SectionHeading } from "@/features/landing/landing-parts.tsx"
import type { Language, TranslationKey } from "@/i18n/resources.ts"
import { cn } from "@/lib/utils.ts"

interface Option {
  readonly title: TranslationKey
  readonly body: TranslationKey
  readonly price: TranslationKey
  readonly priceUnit?: TranslationKey
  /** What the price comes with; one with a figure is a second price, in bold. */
  readonly note: {
    readonly figure?: TranslationKey
    readonly text: TranslationKey
  }
  readonly points: ReadonlyArray<TranslationKey>
  readonly action: {
    readonly icon: LucideIcon
    readonly label: TranslationKey
    /** A section of the home page: every way in (landing/0016) or the form. */
    readonly href: "#download" | "#contact"
  }
  /** The one to start with: set off by the accent, a badge and its button. */
  readonly badge?: TranslationKey
}

const options: ReadonlyArray<Option> = [
  {
    title: "landing.options.free.title",
    body: "landing.options.free.body",
    price: "landing.options.free.price",
    note: { text: "landing.options.free.note" },
    points: [
      "landing.options.free.point.payments",
      "landing.options.free.point.bills",
      "landing.options.free.point.eet",
    ],
    action: {
      icon: ArrowDownIcon,
      label: "landing.options.free.action",
      href: "#download",
    },
    badge: "landing.options.free.badge",
  },
  {
    title: "landing.options.card.title",
    body: "landing.options.card.body",
    // The prices are the card payments band's own (landing/0017).
    price: "landing.card.fee.title",
    priceUnit: "landing.options.card.priceUnit",
    note: {
      figure: "landing.card.terminal.title",
      text: "landing.options.card.note",
    },
    points: [
      "landing.options.card.point.everything",
      "landing.options.card.point.devices",
      "landing.options.card.point.freeTerminal",
    ],
    action: {
      icon: MessageCircleIcon,
      label: "landing.options.card.action",
      href: "#contact",
    },
  },
  {
    title: "landing.options.custom.title",
    body: "landing.options.custom.body",
    price: "landing.options.custom.price",
    note: { text: "landing.options.custom.note" },
    points: [
      "landing.options.custom.point.features",
      "landing.options.custom.point.systems",
      "landing.options.custom.point.setup",
    ],
    action: {
      icon: MessageCircleIcon,
      label: "landing.options.custom.action",
      href: "#contact",
    },
  },
]

/**
 * The three ways to have the app, free, with card payments and tailored, on
 * the home page of the landing that takes card payments, Finito's
 * (landing/0030).
 */
export function LandingOptions({ language }: { readonly language: Language }) {
  const t = landingT(language)
  if (landingTerminalPaths === undefined) return null

  return (
    <section id="options" className="scroll-mt-16">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <SectionHeading
          eyebrow={t("landing.options.eyebrow")}
          title={t("landing.options.title")}
          body={t("landing.options.body")}
        />
        {/* On a wide page the cards share their rows, so prices, points and
            buttons line up whatever the length of the copy above them. */}
        <div className="mt-12 grid gap-5 lg:grid-cols-3 lg:grid-rows-[repeat(4,auto)] lg:gap-y-0">
          {options.map((option) => {
            const Icon = option.action.icon
            const highlighted = option.badge !== undefined
            return (
              <Reveal
                key={option.title}
                className={cn(
                  "relative grid gap-6 rounded-3xl p-6 sm:p-8 lg:row-span-4 lg:grid-rows-subgrid",
                  highlighted ? "bg-accent" : "bg-muted/50"
                )}
              >
                <div className="flex flex-col gap-2">
                  {/* On the card's top edge, so the titles stay in one line. */}
                  {option.badge === undefined ? null : (
                    <span className="absolute -top-3.5 left-6 rounded-full bg-primary px-3 py-1 text-sm font-semibold text-primary-foreground sm:left-8">
                      {t(option.badge)}
                    </span>
                  )}
                  <h3 className="text-2xl font-bold tracking-tight">
                    {t(option.title)}
                  </h3>
                  <p className="leading-relaxed text-pretty text-muted-foreground">
                    {t(option.body)}
                  </p>
                </div>
                <div className="flex flex-col gap-1">
                  <p className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-4xl font-extrabold tracking-tight text-(--landing-ink)">
                      {t(option.price)}
                    </span>
                    {option.priceUnit === undefined ? null : (
                      <span className="font-semibold">
                        {t(option.priceUnit)}
                      </span>
                    )}
                  </p>
                  {option.note.figure === undefined ? (
                    <p className="text-sm leading-snug text-pretty text-muted-foreground">
                      {t(option.note.text)}
                    </p>
                  ) : (
                    <p className="font-semibold">
                      + {t(option.note.figure)} {t(option.note.text)}
                    </p>
                  )}
                </div>
                <ul className="flex flex-col gap-3">
                  {option.points.map((point) => (
                    <li key={point} className="flex gap-3 leading-snug">
                      <CheckIcon
                        aria-hidden="true"
                        className="mt-0.5 size-4 shrink-0 text-(--landing-ink)"
                      />
                      {t(point)}
                    </li>
                  ))}
                </ul>
                <a
                  href={option.action.href}
                  className={cn(
                    buttonVariants({
                      variant: highlighted ? "default" : "secondary",
                      size: "lg",
                    }),
                    "h-12 w-full self-end rounded-full px-6 text-base font-semibold"
                  )}
                >
                  <Icon aria-hidden="true" data-icon="inline-start" />
                  {t(option.action.label)}
                </a>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
