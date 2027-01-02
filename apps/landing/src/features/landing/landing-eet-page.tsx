import {
  ArrowRightIcon,
  CalendarClockIcon,
  CheckIcon,
  FileTextIcon,
  type LucideIcon,
  PercentIcon,
  PlayIcon,
  ReceiptTextIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  TimerIcon,
  Undo2Icon,
  WifiOffIcon,
  XIcon,
} from "lucide-react"
import { buttonVariants } from "@/components/ui/button.tsx"
import { type LandingT, landingT } from "@/core/landing-copy.ts"
import { landingAppEntryUrl, landingHelpPaths } from "@/core/landing-site.ts"
import { helpGuidePaths } from "@/features/help/help-guides.ts"
import { Reveal } from "@/features/landing/landing-effects.tsx"
import { Faq } from "@/features/landing/landing-faq.tsx"
import { eetFaqItems } from "@/features/landing/landing-faqs.ts"
import { LandingLink } from "@/features/landing/landing-link.tsx"
import {
  Band,
  bodyClassName,
  Eyebrow,
  type IconCard,
  IconGrid,
  primaryActionClassName,
  SectionHeading,
} from "@/features/landing/landing-parts.tsx"
import { LandingShell } from "@/features/landing/landing-shell.tsx"
import type { Language, TranslationKey } from "@/i18n/resources.ts"
import { cn } from "@/lib/utils.ts"

interface Step {
  readonly title: TranslationKey
  readonly body: TranslationKey
  readonly link?: { readonly label: TranslationKey; readonly href: string }
}

interface TimelineItem extends Step {
  readonly date: TranslationKey
}

// Every fact on this page comes from the act and the guideline on eet.gov.cz
// as of the date the source line names (landing/0007, landing/0031).
const eetSourceUrl = "https://eet.gov.cz/cs/o-eet/dokumenty-k-eet-2-0"
const eetExemptionsUrl =
  "https://eet.gov.cz/cs/koho-se-eet-tyka/co-je-z-evidence-trzeb-vyjmuto"

const timeline: ReadonlyArray<TimelineItem> = [
  {
    date: "landing.eet.timeline.off.date",
    title: "landing.eet.timeline.off.title",
    body: "landing.eet.timeline.off.body",
  },
  {
    date: "landing.eet.timeline.pilot.date",
    title: "landing.eet.timeline.pilot.title",
    body: "landing.eet.timeline.pilot.body",
  },
  {
    date: "landing.eet.timeline.standard.date",
    title: "landing.eet.timeline.standard.title",
    body: "landing.eet.timeline.standard.body",
  },
]

const recorded: ReadonlyArray<TranslationKey> = [
  "landing.eet.scope.yes.cash",
  "landing.eet.scope.yes.card",
  "landing.eet.scope.yes.qr",
  "landing.eet.scope.yes.crypto",
  "landing.eet.scope.yes.vouchers",
  "landing.eet.scope.yes.invoice",
]

const notRecorded: ReadonlyArray<TranslationKey> = [
  "landing.eet.scope.no.eshop",
  "landing.eet.scope.no.invoice",
  "landing.eet.scope.no.private",
]

const changes = (t: LandingT): ReadonlyArray<IconCard> => [
  {
    icon: FileTextIcon,
    title: t("landing.eet.changes.data.title"),
    body: t("landing.eet.changes.data.body"),
  },
  {
    icon: ReceiptTextIcon,
    title: t("landing.eet.changes.receipt.title"),
    body: t("landing.eet.changes.receipt.body"),
  },
  {
    icon: SmartphoneIcon,
    title: t("landing.eet.changes.cards.title"),
    body: t("landing.eet.changes.cards.body"),
  },
  {
    icon: WifiOffIcon,
    title: t("landing.eet.changes.offline.title"),
    body: t("landing.eet.changes.offline.body"),
  },
  {
    icon: PercentIcon,
    title: t("landing.eet.changes.credit.title"),
    body: t("landing.eet.changes.credit.body"),
  },
]

const officeSteps: ReadonlyArray<Step> = [
  {
    title: "landing.eet.prepare.dis.title",
    body: "landing.eet.prepare.dis.body",
  },
  {
    title: "landing.eet.prepare.unit.title",
    body: "landing.eet.prepare.unit.body",
  },
  {
    title: "landing.eet.prepare.certificate.title",
    body: "landing.eet.prepare.certificate.body",
  },
]

const paykySteps: ReadonlyArray<Step> = [
  {
    title: "landing.eet.setup.documents.title",
    body: "landing.eet.setup.documents.body",
  },
  {
    title: "landing.eet.setup.dis.title",
    body: "landing.eet.setup.dis.body",
    link: { label: "landing.eet.setup.dis.link", href: "#dis" },
  },
  {
    title: "landing.eet.setup.certificate.title",
    body: "landing.eet.setup.certificate.body",
  },
  {
    title: "landing.eet.setup.unit.title",
    body: "landing.eet.setup.unit.body",
  },
  { title: "landing.eet.setup.tip.title", body: "landing.eet.setup.tip.body" },
  { title: "landing.eet.setup.on.title", body: "landing.eet.setup.on.body" },
]

const handled = (t: LandingT): ReadonlyArray<IconCard> => [
  {
    icon: TimerIcon,
    title: t("landing.eet.handles.background.title"),
    body: t("landing.eet.handles.background.body"),
  },
  {
    icon: RotateCcwIcon,
    title: t("landing.eet.handles.offline.title"),
    body: t("landing.eet.handles.offline.body"),
  },
  {
    icon: Undo2Icon,
    title: t("landing.eet.handles.refund.title"),
    body: t("landing.eet.handles.refund.body"),
  },
  {
    icon: SmartphoneIcon,
    title: t("landing.eet.handles.devices.title"),
    body: t("landing.eet.handles.devices.body"),
  },
  {
    icon: CheckIcon,
    title: t("landing.eet.handles.code.title"),
    body: t("landing.eet.handles.code.body"),
  },
  {
    icon: ShieldCheckIcon,
    title: t("landing.eet.handles.certificate.title"),
    body: t("landing.eet.handles.certificate.body"),
  },
]

const secondaryActionClassName = cn(
  buttonVariants({ variant: "secondary", size: "lg" }),
  "h-12 rounded-full px-6 text-base font-semibold has-data-[icon=inline-end]:pr-5"
)

function Hero({ language }: { readonly language: Language }) {
  const t = landingT(language)
  return (
    <section className="landing-dots relative isolate overflow-hidden">
      <div className="mx-auto flex max-w-4xl flex-col gap-7 px-4 pt-12 pb-16 sm:px-6 lg:px-8 lg:pt-24 lg:pb-24">
        <Eyebrow>{t("landing.eet.hero.eyebrow")}</Eyebrow>
        <h1 className="landing-rise text-5xl font-extrabold tracking-tight text-balance sm:text-6xl">
          {t("landing.eet.hero.title")}
        </h1>
        <p className="landing-rise landing-delay-1 max-w-2xl text-lg leading-relaxed text-pretty text-muted-foreground sm:text-xl">
          {t("landing.eet.hero.body")}
        </p>
        <div className="landing-rise landing-delay-2 flex flex-wrap gap-3">
          <a
            href={landingAppEntryUrl(language)}
            className={primaryActionClassName}
          >
            <PlayIcon aria-hidden="true" data-icon="inline-start" />
            {t("landing.eet.hero.start")}
          </a>
          <a href="#setup" className={secondaryActionClassName}>
            {t("landing.eet.hero.connect")}
            <ArrowRightIcon aria-hidden="true" data-icon="inline-end" />
          </a>
        </div>
        <p className="landing-rise landing-delay-3 max-w-2xl text-sm leading-relaxed text-pretty text-muted-foreground">
          {t("landing.eet.hero.note")}
        </p>
      </div>
    </section>
  )
}

function Timeline({ language }: { readonly language: Language }) {
  const t = landingT(language)
  return (
    <Band muted>
      <SectionHeading
        eyebrow={t("landing.eet.timeline.eyebrow")}
        title={t("landing.eet.timeline.title")}
      />
      <ol className="mt-12 grid gap-6 md:grid-cols-3">
        {timeline.map((item) => (
          <Reveal key={item.date}>
            <li className="flex h-full flex-col gap-3 rounded-2xl bg-card p-6 shadow-sm">
              <span className="inline-flex items-center gap-2 font-mono text-sm font-semibold text-(--landing-ink)">
                <CalendarClockIcon aria-hidden="true" className="size-4" />
                {t(item.date)}
              </span>
              <h3 className="text-xl font-semibold tracking-tight">
                {t(item.title)}
              </h3>
              <p className="leading-relaxed text-pretty text-muted-foreground">
                {t(item.body)}
              </p>
            </li>
          </Reveal>
        ))}
      </ol>
      <Reveal>
        <p className="mt-8 max-w-3xl leading-relaxed text-pretty text-muted-foreground">
          {t("landing.eet.timeline.note")}
        </p>
      </Reveal>
    </Band>
  )
}

function ScopeList({
  t,
  title,
  items,
  icon: Icon,
}: {
  readonly t: LandingT
  readonly title: TranslationKey
  readonly items: ReadonlyArray<TranslationKey>
  readonly icon: LucideIcon
}) {
  return (
    <Reveal className="flex flex-col gap-4 rounded-2xl bg-card p-6 shadow-sm">
      <h3 className="text-xl font-semibold tracking-tight">{t(title)}</h3>
      <ul className="flex flex-col gap-3">
        {items.map((item) => (
          <li key={item} className="flex gap-3 leading-relaxed">
            <Icon
              aria-hidden="true"
              className="mt-1 size-4 shrink-0 text-(--landing-ink)"
            />
            <span>{t(item)}</span>
          </li>
        ))}
      </ul>
    </Reveal>
  )
}

function Scope({ language }: { readonly language: Language }) {
  const t = landingT(language)
  return (
    <Band>
      <SectionHeading
        eyebrow={t("landing.eet.scope.eyebrow")}
        title={t("landing.eet.scope.title")}
        body={t("landing.eet.scope.body")}
      />
      <div className="mt-12 grid gap-6 md:grid-cols-2">
        <ScopeList
          t={t}
          title="landing.eet.scope.yes.title"
          items={recorded}
          icon={CheckIcon}
        />
        <ScopeList
          t={t}
          title="landing.eet.scope.no.title"
          items={notRecorded}
          icon={XIcon}
        />
      </div>
      <Reveal>
        <p className="mt-8 max-w-3xl leading-relaxed text-pretty text-muted-foreground">
          {t("landing.eet.scope.exemptions")}{" "}
          <a
            className="font-semibold text-(--landing-ink) hover:underline"
            href={eetExemptionsUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("landing.eet.scope.exemptionsLink")}
          </a>
        </p>
      </Reveal>
      <Reveal className="mt-8 flex max-w-3xl flex-col gap-3 rounded-2xl bg-accent p-6">
        <h3 className="text-xl font-semibold tracking-tight">
          {t("landing.eet.scope.off.title")}
        </h3>
        <p className="leading-relaxed text-pretty">
          {t("landing.eet.scope.off.body")}
        </p>
      </Reveal>
    </Band>
  )
}

function Changes({ language }: { readonly language: Language }) {
  const t = landingT(language)
  return (
    <Band>
      <SectionHeading
        eyebrow={t("landing.eet.changes.eyebrow")}
        title={t("landing.eet.changes.title")}
      />
      <IconGrid items={changes(t)} />
    </Band>
  )
}

function NumberedSteps({
  t,
  steps,
}: {
  readonly t: LandingT
  readonly steps: ReadonlyArray<Step>
}) {
  return (
    <ol className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {steps.map((step, index) => (
        <Reveal key={step.title}>
          <li className="flex h-full flex-col gap-3 rounded-2xl bg-card p-6 shadow-sm">
            <span
              aria-hidden="true"
              className="flex size-9 items-center justify-center rounded-full bg-primary font-mono text-sm font-bold text-primary-foreground"
            >
              {index + 1}
            </span>
            <h3 className="text-xl font-semibold tracking-tight">
              {t(step.title)}
            </h3>
            <p className="leading-relaxed text-pretty text-muted-foreground">
              {t(step.body)}
            </p>
            {step.link === undefined ? null : (
              <a
                className="mt-auto font-semibold text-(--landing-ink) hover:underline"
                href={step.link.href}
              >
                {t(step.link.label)}
              </a>
            )}
          </li>
        </Reveal>
      ))}
    </ol>
  )
}

function Prepare({ language }: { readonly language: Language }) {
  const t = landingT(language)
  return (
    <Band id="dis" muted>
      <SectionHeading
        eyebrow={t("landing.eet.prepare.eyebrow")}
        title={t("landing.eet.prepare.title")}
        body={t("landing.eet.prepare.body")}
      />
      <NumberedSteps t={t} steps={officeSteps} />
    </Band>
  )
}

function Setup({ language }: { readonly language: Language }) {
  const t = landingT(language)
  return (
    <Band id="setup" muted>
      <SectionHeading
        eyebrow={t("landing.eet.setup.eyebrow")}
        title={t("landing.eet.setup.title")}
        body={t("landing.eet.setup.body")}
      />
      <NumberedSteps t={t} steps={paykySteps} />
      {landingHelpPaths === undefined ? null : (
        <Reveal className="mt-8">
          <LandingLink
            className="inline-flex items-center gap-2 font-semibold text-(--landing-ink) hover:underline"
            href={helpGuidePaths("nastaveni-eet")[language]}
          >
            {t("landing.eet.setup.guide")}
            <ArrowRightIcon aria-hidden="true" className="size-4" />
          </LandingLink>
        </Reveal>
      )}
      <Reveal className="landing-beam mt-10 flex flex-col gap-5 rounded-3xl p-6 shadow-sm sm:p-10 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex max-w-2xl flex-col gap-3">
          <h3 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {t("landing.eet.setup.sandbox.title")}
          </h3>
          <p className={bodyClassName}>{t("landing.eet.setup.sandbox.body")}</p>
        </div>
        <a
          href={landingAppEntryUrl(language)}
          className={cn(primaryActionClassName, "w-fit shrink-0")}
        >
          <PlayIcon aria-hidden="true" data-icon="inline-start" />
          {t("landing.cta.start")}
        </a>
      </Reveal>
    </Band>
  )
}

function Handles({ language }: { readonly language: Language }) {
  const t = landingT(language)
  return (
    <Band>
      <SectionHeading
        eyebrow={t("landing.eet.handles.eyebrow")}
        title={t("landing.eet.handles.title")}
      />
      <IconGrid items={handled(t)} />
    </Band>
  )
}

/** Where the facts come from and when they were checked (landing/0007). */
function Source({ language }: { readonly language: Language }) {
  const t = landingT(language)
  return (
    <section className="mx-auto max-w-6xl px-4 pb-4 sm:px-6 lg:px-8">
      <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
        {t("landing.eet.source")}{" "}
        <a
          className="font-semibold hover:underline"
          href={eetSourceUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t("landing.eet.sourceLink")}
        </a>
      </p>
    </section>
  )
}

/**
 * The EET 2.0 page (landing/0006): how to turn it on in the app first, then
 * the law in brief, rendered on the server. Bands alternate muted and plain
 * in this order, starting muted below the hero so the FAQ's muted band
 * follows a plain one.
 */
export function LandingEetPage({ language }: { readonly language: Language }) {
  const t = landingT(language)
  return (
    <LandingShell document="eet" language={language}>
      <Hero language={language} />
      <Setup language={language} />
      <Handles language={language} />
      <Timeline language={language} />
      <Scope language={language} />
      <Prepare language={language} />
      <Changes language={language} />
      <Faq
        title={t("landing.faq.title")}
        items={eetFaqItems.map((item) => ({
          question: t(item.question),
          answer: t(item.answer),
        }))}
      />
      <Source language={language} />
    </LandingShell>
  )
}
