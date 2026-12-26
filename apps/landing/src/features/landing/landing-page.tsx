import {
  ArrowRightIcon,
  BanknoteIcon,
  CodeIcon,
  DatabaseIcon,
  EyeOffIcon,
  FileXIcon,
  LockIcon,
  type LucideIcon,
  ReceiptTextIcon,
  WifiOffIcon,
  ZapIcon,
} from "lucide-react"
import { landingCopy, landingT } from "@/core/landing-copy.ts"
import {
  landingEetPaths,
  landingHelpPaths,
  landingTechPaths,
} from "@/core/landing-site.ts"
import { LandingAccountant } from "@/features/landing/landing-accountant.tsx"
import { LandingCardPayments } from "@/features/landing/landing-card-payments.tsx"
import {
  LandingClosing,
  LandingDownload,
} from "@/features/landing/landing-closing.tsx"
import { Reveal } from "@/features/landing/landing-effects.tsx"
import { Faq } from "@/features/landing/landing-faq.tsx"
import { homeFaqItems } from "@/features/landing/landing-faqs.ts"
import { LandingFeatureStory } from "@/features/landing/landing-feature-story.tsx"
import { LandingHero } from "@/features/landing/landing-hero.tsx"
import { LandingLink } from "@/features/landing/landing-link.tsx"
import {
  mockupBoxStyle,
  mockupHeight,
  mockupMarks,
  mockupsByLanguage,
  mockupWidth,
} from "@/features/landing/landing-mockups.ts"
import { LandingReceipts } from "@/features/landing/landing-receipts.tsx"
import { LandingShell } from "@/features/landing/landing-shell.tsx"
import type { Language, TranslationKey } from "@/i18n/resources.ts"

interface IconItem {
  readonly icon: LucideIcon
  readonly title: TranslationKey
  readonly body: TranslationKey
  /** Leads on to the page about it (landing/0006). */
  readonly link?: {
    readonly label: TranslationKey
    readonly href: Readonly<Record<Language, string>>
  }
}

const notNeeded: ReadonlyArray<LucideIcon> = [FileXIcon, LockIcon, EyeOffIcon]

const moreItems: ReadonlyArray<IconItem> = [
  {
    icon: WifiOffIcon,
    title: "landing.more.offline.title",
    body: "landing.more.offline.body",
  },
  {
    icon: DatabaseIcon,
    title: "landing.more.data.title",
    body: "landing.more.data.body",
    link: { label: "landing.more.data.link", href: landingTechPaths },
  },
  {
    icon: ReceiptTextIcon,
    title: "landing.more.eet.title",
    body: "landing.more.eet.body",
    link: { label: "landing.more.eet.link", href: landingEetPaths },
  },
  {
    icon: BanknoteIcon,
    title: "landing.more.cash.title",
    body: "landing.more.cash.body",
  },
  {
    icon: ZapIcon,
    title: "landing.more.bitcoin.title",
    body: "landing.more.bitcoin.body",
  },
  {
    icon: CodeIcon,
    title: "landing.more.free.title",
    body: "landing.more.free.body",
  },
]

/** What a merchant does not need, as a one-line statement between the stories. */
function NotNeeded({ language }: { readonly language: Language }) {
  const t = landingT(language)
  return (
    <section className="landing-grain bg-primary text-primary-foreground">
      <Reveal className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="flex flex-col items-center gap-7 text-center">
          <div
            className="flex gap-7"
            role="img"
            aria-label={t("landing.noNeed.alt")}
          >
            {notNeeded.map((Icon) => (
              <Icon
                key={Icon.displayName}
                aria-hidden="true"
                className="size-8"
                strokeWidth={1.75}
              />
            ))}
          </div>
          <h2 className="max-w-3xl text-3xl font-bold tracking-tight text-balance whitespace-pre-line sm:text-4xl lg:text-5xl">
            {t("landing.noNeed.title")}
          </h2>
        </div>
      </Reveal>
    </section>
  )
}

function More({ language }: { readonly language: Language }) {
  const t = landingT(language)
  return (
    <section className="bg-muted/40">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <Reveal>
          <h2 className="text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
            {t("landing.more.title")}
          </h2>
        </Reveal>
        <div className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {moreItems.map((item) => {
            const Icon = item.icon
            return (
              <Reveal key={item.title}>
                <article className="flex flex-col gap-3">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-(--landing-ink)">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <h3 className="text-xl font-semibold tracking-tight">
                    {t(item.title)}
                  </h3>
                  <p className="leading-relaxed text-pretty text-muted-foreground">
                    {t(item.body)}
                  </p>
                  {item.link === undefined ? null : (
                    <LandingLink
                      className="inline-flex items-center gap-1 font-semibold text-(--landing-ink) hover:underline"
                      href={item.link.href[language]}
                    >
                      {t(item.link.label)}
                      <ArrowRightIcon aria-hidden="true" className="size-4" />
                    </LandingLink>
                  )}
                </article>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/** The home page: the server renders it whole, its islands take strings. */
export function LandingPage({ language }: { readonly language: Language }) {
  const t = landingT(language)
  const mockups = mockupsByLanguage[language]
  return (
    <LandingShell document="home" language={language}>
      <LandingHero language={language} />
      <LandingFeatureStory
        copy={{
          ...landingCopy(language, "landing.flows."),
          ...landingCopy(language, "landing.mockup."),
        }}
        phone={{
          screens: {
            bill: mockups.bill.src,
            home: mockups.home.src,
            items: mockups.items.src,
            paid: mockups.paid.src,
            payment: mockups.payment.src,
            split: mockups.split.src,
            tableBill: mockups.tableBill.src,
            tables: mockups.tables.src,
          },
          width: mockupWidth,
          height: mockupHeight,
          paidCheck: mockupMarks.paidCheck,
          qrCard: mockupBoxStyle(mockupMarks.qrCard),
          taps: mockupMarks.taps,
        }}
      />
      {/* Documents: Finito's, and a Czech business's only (landing/0026). */}
      {landingHelpPaths === undefined || language === "sk" ? null : (
        <>
          <LandingReceipts language={language} />
          <LandingAccountant language={language} />
        </>
      )}
      <NotNeeded language={language} />
      <LandingCardPayments language={language} />
      <More language={language} />
      <LandingDownload language={language} />
      <Faq
        title={t("landing.faq.title")}
        items={homeFaqItems.map((item) => ({
          question: t(item.question),
          answer: t(item.answer),
        }))}
      />
      <LandingClosing language={language} />
    </LandingShell>
  )
}
