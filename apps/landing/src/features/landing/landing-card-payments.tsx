import {
  ArrowRightIcon,
  type LucideIcon,
  PercentIcon,
  ReceiptTextIcon,
  SmartphoneIcon,
  WalletIcon,
} from "lucide-react"
import { type LandingT, landingT } from "@/core/landing-copy.ts"
import { landingTerminalPaths } from "@/core/landing-site.ts"
import { Reveal } from "@/features/landing/landing-effects.tsx"
import { LandingLink } from "@/features/landing/landing-link.tsx"
import { Eyebrow, Glow, Placed } from "@/features/landing/landing-parts.tsx"
import { terminalShots } from "@/features/landing/landing-terminal-shots.ts"
import type { Language, TranslationKey } from "@/i18n/resources.ts"
import { cn } from "@/lib/utils.ts"

interface CardFact {
  readonly icon: LucideIcon
  readonly title: TranslationKey
  readonly body: TranslationKey
  /** A price, set large in the accent color. */
  readonly figure?: boolean
}

const cardFacts: ReadonlyArray<CardFact> = [
  {
    icon: PercentIcon,
    title: "landing.card.fee.title",
    body: "landing.card.fee.body",
    figure: true,
  },
  {
    icon: ReceiptTextIcon,
    title: "landing.card.terminal.title",
    body: "landing.card.terminal.body",
    figure: true,
  },
  {
    icon: SmartphoneIcon,
    title: "landing.card.mobile.title",
    body: "landing.card.mobile.body",
  },
  {
    icon: WalletIcon,
    title: "landing.card.optional.title",
    body: "landing.card.optional.body",
  },
]

/** A screen of the app as the terminal documentation captured it (landing/0015). */
function Screen({
  src,
  alt,
  className,
}: {
  readonly src: string | undefined
  readonly alt: string
  readonly className?: string
}) {
  return src === undefined ? (
    <div className={cn("aspect-[720/1600] bg-[#0b0c0d]", className)} />
  ) : (
    <img
      src={src}
      alt={alt}
      width={600}
      height={1333}
      loading="lazy"
      className={cn("block aspect-[720/1600] w-full object-cover", className)}
    />
  )
}

/** A phone in the gold rim of the app's mockups. */
function Phone({ src, alt }: { readonly src?: string; readonly alt: string }) {
  return (
    <div className="rounded-[1.6rem] bg-linear-to-br from-[oklch(0.86_0.13_88)] via-[oklch(0.62_0.12_75)] to-[oklch(0.82_0.13_88)] p-[3px] shadow-2xl">
      <div className="rounded-[calc(1.6rem-3px)] bg-[#0b0c0d] p-[4%]">
        <Screen src={src} alt={alt} className="rounded-[1.2rem]" />
      </div>
    </div>
  )
}

/** A photo of the card terminal, a phone taking a card payment beside it. */
function CardStage({ language }: { readonly language: Language }) {
  const t = landingT(language)

  return (
    <div className="relative mx-auto aspect-[1.05] w-full max-w-lg">
      <Glow size="90%" top="50%" left="45%" />
      <Placed left="0" top="4%" width="86%">
        <img
          src="/landing/card-terminal.webp"
          alt={t("landing.card.stage.terminal.alt")}
          width={840}
          height={730}
          loading="lazy"
          className="block h-auto w-full drop-shadow-2xl"
        />
      </Placed>
      <Placed right="0" bottom="0" width="30%" className="z-10 rotate-6">
        <Phone
          src={terminalShots[language]["pay-received"]}
          alt={t("landing.card.stage.phone.alt")}
        />
      </Placed>
      <StageLabel
        t={t}
        left="30%"
        bottom="10%"
        label="landing.card.stage.terminal"
      />
      <StageLabel
        t={t}
        left="84%"
        bottom="-4%"
        label="landing.card.stage.phone"
      />
    </div>
  )
}

function StageLabel({
  t,
  left,
  bottom,
  label,
}: {
  readonly t: LandingT
  readonly left: string
  readonly bottom: string
  readonly label: TranslationKey
}) {
  return (
    <Placed left={left} bottom={bottom} className="z-30 -translate-x-1/2">
      <span className="inline-flex items-center rounded-full bg-card/90 px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap shadow-lg backdrop-blur-sm">
        {t(label)}
      </span>
    </Placed>
  )
}

/**
 * Card payments and what they cost, on the home page of the landing that
 * documents the card terminal, Finito's (landing/0017).
 */
export function LandingCardPayments({
  language,
}: {
  readonly language: Language
}) {
  const t = landingT(language)
  if (landingTerminalPaths === undefined) return null

  return (
    <section
      id="card"
      className="relative isolate scroll-mt-16 overflow-hidden"
    >
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-16">
          <Reveal className="flex flex-col gap-5">
            <Eyebrow>{t("landing.card.eyebrow")}</Eyebrow>
            <h2 className="text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
              {t("landing.card.title")}
            </h2>
            <p className="text-lg leading-relaxed text-pretty text-muted-foreground">
              {t("landing.card.body")}
            </p>
            <dl className="grid grid-cols-2 gap-3">
              {cardFacts.map((fact) => {
                const Icon = fact.icon
                return (
                  <div
                    key={fact.title}
                    className="flex flex-col gap-1 rounded-2xl bg-muted/50 p-4"
                  >
                    <dt className="flex items-center gap-2 font-bold tracking-tight">
                      <Icon
                        aria-hidden="true"
                        className="size-4 shrink-0 text-(--landing-ink)"
                      />
                      <span
                        className={cn(
                          fact.figure
                            ? "text-lg font-extrabold text-(--landing-ink) sm:text-xl"
                            : "text-base"
                        )}
                      >
                        {t(fact.title)}
                      </span>
                    </dt>
                    <dd className="text-sm leading-snug text-pretty text-muted-foreground">
                      {t(fact.body)}
                    </dd>
                  </div>
                )
              })}
            </dl>
            <LandingLink
              className="inline-flex items-center gap-1 font-semibold text-(--landing-ink) hover:underline"
              href={landingTerminalPaths[language]}
            >
              {t("landing.card.link")}
              <ArrowRightIcon aria-hidden="true" className="size-4" />
            </LandingLink>
          </Reveal>
          <Reveal className="px-2 pb-6 sm:px-6">
            <CardStage language={language} />
          </Reveal>
        </div>
      </div>
    </section>
  )
}
