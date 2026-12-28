import {
  ArrowDownIcon,
  ArrowRightIcon,
  CheckIcon,
  EyeOffIcon,
  FileXIcon,
  LockIcon,
  type LucideIcon,
  PlusIcon,
  ServerIcon,
} from "lucide-react"
import { buttonVariants } from "@/components/ui/button.tsx"
import { landingT } from "@/core/landing-copy.ts"
import { landingTerminalPaths } from "@/core/landing-site.ts"
import { Reveal, Scene } from "@/features/landing/landing-effects.tsx"
import { LandingLink } from "@/features/landing/landing-link.tsx"
import type { Language, TranslationKey } from "@/i18n/resources.ts"
import { cn } from "@/lib/utils.ts"

const basePoints: ReadonlyArray<TranslationKey> = [
  "landing.options.base.point.payments",
  "landing.options.base.point.bills",
  "landing.options.base.point.eet",
  "landing.options.base.point.stats",
  "landing.options.base.point.devices",
]

/** What holds whatever the merchant pays, each icon acted out. */
const promises: ReadonlyArray<{
  readonly icon: LucideIcon
  readonly label: TranslationKey
  readonly className: string
}> = [
  {
    icon: FileXIcon,
    label: "landing.options.promise.contract",
    className: "landing-promise-contract",
  },
  {
    icon: LockIcon,
    label: "landing.options.promise.data",
    className: "landing-promise-data",
  },
  {
    icon: EyeOffIcon,
    label: "landing.options.promise.privacy",
    className: "landing-promise-privacy",
  },
]

/** One layer of a column's picture, all of a picture's in the same frame. */
interface PictureLayer {
  readonly src: (language: Language) => string
  /** How it moves (landing-scenes.css); a layer without it stands still. */
  readonly className?: string
}

/** A picture acted out over its layers, the first of which gives it its size. */
interface Picture {
  readonly width: number
  readonly height: number
  readonly layers: ReadonlyArray<PictureLayer>
  /** Missing where the picture says nothing the text does not. */
  readonly alt?: TranslationKey
}

/** The bill on a computer, its QR code on a phone, and the payment received. */
const basePicture: Picture = {
  width: 840,
  height: 597,
  layers: [
    { src: (language) => `/landing/app-computer-${language}.webp` },
    {
      src: (language) => `/landing/app-phone-${language}.webp`,
      className: "landing-options-phone",
    },
    {
      src: (language) => `/landing/app-phone-paid-${language}.webp`,
      className: "landing-options-paid",
    },
  ],
}

interface AddOn {
  readonly title: TranslationKey
  readonly picture: Picture
  readonly price: TranslationKey
  /** What the price is of, beside it. */
  readonly priceUnit?: TranslationKey
  /** The line below the price: a second price in bold, or what it depends on. */
  readonly note: {
    readonly figure?: TranslationKey
    readonly text: TranslationKey
  }
  readonly points: ReadonlyArray<TranslationKey>
  /** Leads on to the page about it (landing/0015). */
  readonly link?: {
    readonly label: TranslationKey
    readonly href: Readonly<Record<Language, string>>
  }
  readonly action: TranslationKey
  /** What the contact form's message starts with, coming from here. */
  readonly message: TranslationKey
}

const addOns: ReadonlyArray<AddOn> = [
  {
    title: "landing.options.card.title",
    // The NEXGO N92 with the documentation's screens: waiting for the card
    // held to it, then paid.
    picture: {
      width: 720,
      height: 598,
      alt: "landing.options.card.photo.alt",
      layers: [
        { src: (language) => `/landing/terminal-waiting-${language}.webp` },
        {
          src: (language) => `/landing/terminal-paid-${language}.webp`,
          className: "landing-options-approved",
        },
        {
          src: () => "/landing/terminal-card.webp",
          className: "landing-options-card",
        },
      ],
    },
    price: "landing.options.card.price",
    priceUnit: "landing.options.card.priceUnit",
    note: {
      figure: "landing.options.card.terminalPrice",
      text: "landing.options.card.terminalUnit",
    },
    points: [
      "landing.options.card.point.devices",
      "landing.options.card.point.freeTerminal",
    ],
    ...(landingTerminalPaths === undefined
      ? {}
      : {
          link: {
            label: "landing.options.card.link",
            href: landingTerminalPaths,
          } as const,
        }),
    action: "landing.options.card.action",
    message: "landing.options.card.message",
  },
  {
    // The servers come on one after another and their guard stands by them.
    picture: {
      width: 728,
      height: 592,
      layers: [
        { src: () => "/landing/servers.webp" },
        {
          src: () => "/landing/servers-lights.webp",
          className: "landing-options-lights",
        },
        {
          src: () => "/landing/servers-shield.webp",
          className: "landing-options-shield",
        },
      ],
    },
    title: "landing.options.care.title",
    price: "landing.options.care.price",
    priceUnit: "landing.options.care.priceUnit",
    note: { text: "landing.options.care.note" },
    points: [
      "landing.options.care.point.servers",
      "landing.options.care.point.support",
      "landing.options.care.point.setup",
    ],
    action: "landing.options.care.action",
    message: "landing.options.care.message",
  },
]

function Points({
  points,
  language,
  className,
}: {
  readonly points: ReadonlyArray<TranslationKey>
  readonly language: Language
  readonly className?: string
}) {
  const t = landingT(language)
  return (
    <ul className={cn("grid content-start gap-3", className)}>
      {points.map((point) => (
        <li key={point} className="flex gap-3 leading-snug">
          <CheckIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-(--landing-ink)"
          />
          {t(point)}
        </li>
      ))}
    </ul>
  )
}

/** A column's picture, acted out while it is in view (landing/0027). */
function ColumnPicture({
  picture,
  language,
  className,
}: {
  readonly picture: Picture
  readonly language: Language
  readonly className?: string
}) {
  const t = landingT(language)
  return (
    <Scene className={cn("relative w-fit self-center", className)}>
      {picture.layers.map((layer, index) => (
        <img
          key={layer.src(language)}
          src={layer.src(language)}
          alt={index === 0 && picture.alt !== undefined ? t(picture.alt) : ""}
          width={picture.width}
          height={picture.height}
          loading="lazy"
          className={cn(
            "h-full w-auto max-w-none",
            index > 0 && "absolute inset-0",
            layer.className
          )}
        />
      ))}
    </Scene>
  )
}

/** The whole app at no charge, and under what condition. */
function Base({ language }: { readonly language: Language }) {
  const t = landingT(language)
  return (
    <Reveal className="relative z-10 flex flex-col gap-6 rounded-3xl bg-[color-mix(in_oklab,var(--primary)_10%,var(--background))] p-6 pb-10 shadow-xl ring-2 shadow-primary/15 ring-primary sm:p-8 sm:pb-10 lg:pb-8">
      <ColumnPicture
        picture={basePicture}
        language={language}
        className="h-48 sm:absolute sm:top-3 sm:right-6 sm:h-36 lg:relative lg:top-auto lg:right-auto lg:h-48"
      />
      <div className="flex flex-col gap-1">
        <h3 className="text-2xl font-bold tracking-tight">
          {t("landing.options.base.title")}
        </h3>
        <p className="text-6xl font-extrabold tracking-tight text-(--landing-ink)">
          {t("landing.options.base.price")}
        </p>
        <p className="font-semibold">{t("landing.options.base.priceUnit")}</p>
      </div>
      <Points
        points={basePoints}
        language={language}
        className="sm:grid-cols-2 lg:grid-cols-1"
      />
      <a
        href="#download"
        className={cn(
          buttonVariants({ size: "lg" }),
          "mt-auto h-12 w-full rounded-full px-6 text-base font-semibold"
        )}
      >
        <ArrowDownIcon aria-hidden="true" data-icon="inline-start" />
        {t("landing.options.base.action")}
      </a>
      <div className="flex gap-3 border-t border-primary/40 pt-5 text-sm leading-snug">
        <ServerIcon
          aria-hidden="true"
          className="mt-px size-4 shrink-0 text-(--landing-ink)"
        />
        <p className="text-pretty text-muted-foreground">
          {t("landing.options.base.note")}
        </p>
      </div>
      {/* On the seam between the app and what can be added to it. */}
      <span
        aria-hidden="true"
        className="absolute -bottom-6 left-1/2 flex size-12 -translate-x-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground ring-4 ring-background lg:top-1/2 lg:-right-6 lg:bottom-auto lg:left-auto lg:translate-x-0 lg:-translate-y-1/2"
      >
        <PlusIcon className="size-6" />
      </span>
    </Reveal>
  )
}

function AddOnColumn({
  addOn,
  language,
}: {
  readonly addOn: AddOn
  readonly language: Language
}) {
  const t = landingT(language)
  return (
    <div className="grid gap-5 py-7 sm:row-span-4 sm:grid-rows-subgrid sm:gap-6 sm:px-6 sm:py-0 sm:first:pl-0 sm:last:pr-0">
      <div className="flex flex-col gap-5">
        <ColumnPicture
          picture={addOn.picture}
          language={language}
          className="h-36"
        />
        <h3 className="text-xl leading-tight font-bold tracking-tight">
          {t(addOn.title)}
        </h3>
      </div>
      <div className="flex flex-col gap-1">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-3xl font-extrabold tracking-tight">
            {t(addOn.price)}
          </span>
          {addOn.priceUnit === undefined ? null : (
            <span>{t(addOn.priceUnit)}</span>
          )}
        </p>
        {addOn.note.figure === undefined ? (
          <p className="text-muted-foreground">{t(addOn.note.text)}</p>
        ) : (
          <p>
            <strong className="font-bold">+ {t(addOn.note.figure)}</strong>{" "}
            {t(addOn.note.text)}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-3">
        <Points points={addOn.points} language={language} />
        {addOn.link === undefined ? null : (
          <LandingLink
            className="inline-flex items-center gap-1 self-start font-semibold text-(--landing-ink) hover:underline"
            href={addOn.link.href[language]}
          >
            {t(addOn.link.label)}
            <ArrowRightIcon aria-hidden="true" className="size-4" />
          </LandingLink>
        )}
      </div>
      <a
        href="#contact"
        data-contact-message={t(addOn.message)}
        className={cn(
          buttonVariants({ variant: "outline", size: "lg" }),
          "h-12 w-full rounded-full px-4 text-base font-semibold"
        )}
      >
        {t(addOn.action)}
      </a>
    </div>
  )
}

/**
 * What the app costs, on the home page of the landing that takes card
 * payments, Finito's (landing/0030): an accent band with what holds at any
 * price, and standing out of it the whole app at no charge, raised, joined by
 * a plus to one quieter panel with the two add-ons.
 */
export function LandingOptions({ language }: { readonly language: Language }) {
  const t = landingT(language)
  return (
    <section id="options" className="scroll-mt-16">
      <div className="landing-grain bg-primary text-primary-foreground">
        <Reveal className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 pt-16 pb-44 text-center sm:px-6 lg:px-8 lg:pt-24 lg:pb-52">
          <h2 className="text-4xl font-extrabold tracking-tight text-balance sm:text-5xl lg:text-6xl">
            {t("landing.options.title")}
          </h2>
          <p className="max-w-2xl text-lg text-pretty">
            {t("landing.options.body")}
          </p>
          <Scene className="mt-4">
            <ul className="flex flex-col gap-x-6 gap-y-3 font-semibold whitespace-nowrap sm:flex-row md:gap-x-10 md:text-lg">
              {promises.map(({ icon: Icon, label, className }) => (
                <li key={label} className="flex items-center gap-2.5">
                  <Icon
                    aria-hidden="true"
                    className={cn(
                      "size-7 shrink-0 overflow-visible",
                      className
                    )}
                    strokeWidth={1.75}
                  />
                  {t(label)}
                </li>
              ))}
            </ul>
          </Scene>
        </Reveal>
      </div>
      <div className="mx-auto -mt-32 max-w-6xl px-4 pb-16 sm:px-6 lg:-mt-36 lg:px-8 lg:pb-24">
        <div className="grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <Base language={language} />
          <Reveal className="mx-3 flex flex-col rounded-b-3xl bg-muted px-5 pt-12 pb-6 shadow-xl shadow-black/5 sm:px-8 lg:mx-0 lg:my-6 lg:rounded-r-3xl lg:rounded-bl-none lg:pt-8 lg:pl-12">
            {/* The two share their rows, so prices, points and buttons line
                up whatever the length of the copy above them. */}
            <div className="grid flex-1 divide-y divide-border sm:grid-cols-2 sm:grid-rows-[auto_auto_1fr_auto] sm:divide-x sm:divide-y-0">
              {addOns.map((addOn) => (
                <AddOnColumn
                  key={addOn.title}
                  addOn={addOn}
                  language={language}
                />
              ))}
            </div>
            <p className="mt-6 border-t border-border pt-5 text-muted-foreground">
              {t("landing.options.custom.body")}{" "}
              <a
                href="#contact"
                data-contact-message={t("landing.options.custom.message")}
                className="font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-4"
              >
                {t("landing.options.custom.action")}
              </a>
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
