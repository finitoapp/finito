import { useEventListener } from "@dedalik/use-react"
import {
  ArrowRightIcon,
  ChartColumnIcon,
  CheckIcon,
  ChevronDownIcon,
  CreditCardIcon,
  type LucideIcon,
  PlayIcon,
  ReceiptTextIcon,
  SearchIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  UsersIcon,
} from "lucide-react"
import { Fragment, type MouseEvent, useMemo, useState } from "react"
import {
  landingPaths,
  landingSite,
  landingTerminalPaths,
} from "@/core/landing-site.ts"
import { fillLandingCopy } from "@/core/landing-sites.ts"
import {
  type HelpBlock,
  type HelpCategory,
  type HelpSection,
  type HelpSlug,
  helpCategories,
  helpSlugs,
  isHelpSlug,
} from "@/features/help/help-guide.ts"
import {
  helpGuidePaths,
  helpGuides,
  helpIndexPaths,
  helpShotUrl,
} from "@/features/help/help-guides.ts"
import { helpSearchIndex, searchHelp } from "@/features/help/help-search.ts"
import { LandingWaysIn } from "@/features/landing/landing-closing.tsx"
import {
  mockupHeight,
  mockupWidth,
} from "@/features/landing/landing-mockups.ts"
import { LandingShell } from "@/features/landing/landing-page.tsx"
import { useLandingTranslation } from "@/features/landing/landing-translation.ts"
import type { Language, TranslationKey } from "@/i18n/resources.ts"
import { cn } from "@/lib/utils.ts"

/** A guide's text in the page's language, its brand and hosts filled in. */
function useFill(): (text: string) => string {
  const { language } = useLandingTranslation()
  return (text) => fillLandingCopy(landingSite, language, text)
}

// `**label**` and `[text](target)`, kept by `split` at the odd indexes.
const inlineMarks = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/u
const linkMark = /^\[([^\]]+)\]\(([^)\s]+)\)$/u

const linkClassName =
  "font-semibold text-(--landing-ink) underline-offset-4 hover:underline"

/**
 * A guide's text with its marks: an app label in bold, as the app shows it,
 * and a link to another guide in the page's language or to an address.
 */
function HelpText({ text }: { readonly text: string }) {
  const { language } = useLandingTranslation()
  const fill = useFill()
  return fill(text)
    .split(inlineMarks)
    .map((part, index) => {
      // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one fixed string.
      if (index % 2 === 0) return <Fragment key={index}>{part}</Fragment>
      const link = linkMark.exec(part)
      if (link === null) {
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one fixed string.
          <strong key={index} className="font-bold text-foreground">
            {part.slice(2, -2)}
          </strong>
        )
      }
      const [, label = "", target = ""] = link
      const href = isHelpSlug(target)
        ? helpGuidePaths(target)[language]
        : target
      return (
        // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one fixed string.
        <a key={index} href={href} className={linkClassName}>
          {label}
        </a>
      )
    })
}

/**
 * A step's first sentence, its heading, and the rest, its detail. A sentence
 * ends at `.`, `!` or `?` before a capital or a mark, never inside a mark.
 * ponytail: derived from the text; give a step a title of its own once one
 * reads wrong as its first sentence.
 */
function splitStep(text: string): readonly [string, string] {
  let offset = 0
  for (const [index, part] of text.split(inlineMarks).entries()) {
    const end = index % 2 === 0 ? /[.!?](?=\s+(?:\p{Lu}|$))/u.exec(part) : null
    if (end !== null) {
      const at = offset + end.index + 1
      return [text.slice(0, at), text.slice(at).trim()]
    }
    offset += part.length
  }
  return [text, ""]
}

const proseClassName = "leading-[1.7] text-pretty text-foreground/80"

type Step = Extract<HelpBlock, { kind: "steps" }>["items"][number]

/** One screen of the app, phone-framed on a panel, or nothing until it is captured. */
function Shot({ shot }: { readonly shot: NonNullable<Step["shot"]> }) {
  const { language } = useLandingTranslation()
  const src = helpShotUrl(language, shot.name)
  if (src === undefined) return null
  return (
    <div className="flex justify-center rounded-[18px] bg-muted p-5">
      <img
        src={src}
        alt={shot.alt}
        width={mockupWidth}
        height={mockupHeight}
        loading="lazy"
        decoding="async"
        className="h-auto w-44 sm:w-48"
      />
    </div>
  )
}

function Block({
  block,
  checklist = false,
}: {
  readonly block: HelpBlock
  /** A list of what the reader needs, as ticked tiles. */
  readonly checklist?: boolean
}) {
  const { t } = useLandingTranslation()
  switch (block.kind) {
    case "paragraph":
      return (
        <p className={proseClassName}>
          <HelpText text={block.text} />
        </p>
      )
    case "list":
      if (checklist) {
        return (
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {block.items.map((item) => (
              <li
                key={item}
                className="flex gap-2.5 rounded-[14px] bg-muted px-4 py-3.5 leading-relaxed"
              >
                <CheckIcon
                  aria-hidden="true"
                  strokeWidth={3}
                  className="mt-1 size-4 shrink-0 text-emerald-700 dark:text-emerald-400"
                />
                <span>
                  <HelpText text={item} />
                </span>
              </li>
            ))}
          </ul>
        )
      }
      return (
        <ul
          className={cn(
            proseClassName,
            "flex list-disc flex-col gap-1.5 pl-5 marker:text-(--landing-ink)"
          )}
        >
          {block.items.map((item) => (
            <li key={item}>
              <HelpText text={item} />
            </li>
          ))}
        </ul>
      )
    case "steps":
      return (
        <ol className="flex flex-col gap-8">
          {block.items.map((item, index) => {
            const [heading, detail] = splitStep(item.text)
            return (
              <li key={item.text} className="flex gap-4">
                <span
                  aria-hidden="true"
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-foreground font-extrabold text-background"
                >
                  {index + 1}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-3 pt-1">
                  <p className="text-lg leading-snug font-bold text-pretty">
                    <HelpText text={heading} />
                  </p>
                  {detail === "" ? null : (
                    <p className={proseClassName}>
                      <HelpText text={detail} />
                    </p>
                  )}
                  {item.shot === undefined ? null : <Shot shot={item.shot} />}
                </div>
              </li>
            )
          })}
        </ol>
      )
    case "note":
      return (
        <aside
          className={cn(
            "flex flex-col gap-1.5 rounded-[14px] px-[18px] py-4",
            block.tone === "warning"
              ? "bg-amber-500/10 shadow-[inset_4px_0_0_var(--color-amber-500)]"
              : "bg-muted shadow-[inset_4px_0_0_var(--primary)]"
          )}
        >
          <p className="text-sm font-bold">
            {t(
              block.tone === "warning"
                ? "landing.help.warning"
                : "landing.help.tip"
            )}
          </p>
          <p className="text-sm leading-relaxed text-pretty text-foreground/80">
            <HelpText text={block.text} />
          </p>
        </aside>
      )
    case "faq":
      return (
        <div className="flex flex-col">
          {block.items.map((item) => (
            <div
              key={item.question}
              className="flex flex-col gap-1.5 border-b border-border/70 py-3"
            >
              <h3 className="font-bold text-pretty">
                <HelpText text={item.question} />
              </h3>
              <p className="text-[15px] leading-[1.65] text-pretty text-foreground/80">
                <HelpText text={item.answer} />
              </p>
            </div>
          ))}
        </div>
      )
    case "getApp":
      return <LandingWaysIn />
  }
}

// Every guide opens with its answer in a few lines, and most go on with what
// the reader needs; the two read as a box and as ticked tiles.
const summaryId = "v-kostce"
const checklistId = "co-budete-potrebovat"

const sectionHeadingClassName =
  "text-[1.75rem] leading-tight font-bold tracking-[-0.02em] text-balance"

function GuideSection({ section }: { readonly section: HelpSection }) {
  const fill = useFill()
  const summary = section.id === summaryId
  return (
    <section
      id={section.id}
      className={cn(
        "flex scroll-mt-28 flex-col",
        summary ? "gap-2.5 rounded-[18px] bg-accent px-6 py-5" : "gap-4"
      )}
    >
      <h2
        className={summary ? "text-[15px] font-bold" : sectionHeadingClassName}
      >
        {fill(section.title)}
      </h2>
      {section.blocks.map((block, index) => (
        <Block
          // biome-ignore lint/suspicious/noArrayIndexKey: a section's fixed blocks.
          key={index}
          block={block}
          checklist={section.id === checklistId}
        />
      ))}
    </section>
  )
}

/** Below this far from the top a section's heading has passed under the header. */
const passedTop = 128

/** The section being read: the last whose heading has scrolled past the header. */
function useActiveSection(ids: ReadonlyArray<string>): string | undefined {
  const [active, setActive] = useState(ids[0])
  useEventListener("scroll", () => {
    const passed = ids.filter((id) => {
      const top = document.getElementById(id)?.getBoundingClientRect().top
      return top !== undefined && top < passedTop
    })
    setActive(passed.at(-1) ?? ids[0])
  })
  return active
}

/** A guide's sections as links to their anchors, the one being read marked. */
function SectionLinks({
  sections,
  active,
}: {
  readonly sections: ReadonlyArray<HelpSection>
  readonly active: string | undefined
}) {
  const fill = useFill()
  return (
    <ol className="flex flex-col gap-0.5 text-sm">
      {sections.map((section) => (
        <li key={section.id}>
          <a
            href={`#${section.id}`}
            aria-current={section.id === active ? "location" : undefined}
            className={cn(
              "block py-1.5 pl-3 transition-colors",
              section.id === active
                ? "font-bold text-foreground shadow-[inset_2px_0_0_var(--primary)]"
                : "text-muted-foreground shadow-[inset_2px_0_0_var(--border)] hover:text-foreground"
            )}
          >
            {fill(section.title)}
          </a>
        </li>
      ))}
    </ol>
  )
}

const categoryLooks = {
  start: {
    name: "landing.help.start",
    lead: "landing.help.start.lead",
    icon: PlayIcon,
  },
  selling: {
    name: "landing.help.selling",
    lead: "landing.help.selling.lead",
    icon: ReceiptTextIcon,
  },
  payments: {
    name: "landing.help.payments",
    lead: "landing.help.payments.lead",
    icon: CreditCardIcon,
  },
  devices: {
    name: "landing.help.devices",
    lead: "landing.help.devices.lead",
    icon: UsersIcon,
  },
  reports: {
    name: "landing.help.reports",
    lead: "landing.help.reports.lead",
    icon: ChartColumnIcon,
  },
  eet: {
    name: "landing.help.eet",
    lead: "landing.help.eet.lead",
    icon: ShieldCheckIcon,
  },
  advanced: {
    name: "landing.help.advanced",
    lead: "landing.help.advanced.lead",
    icon: SlidersHorizontalIcon,
  },
} satisfies Record<
  HelpCategory,
  {
    readonly name: TranslationKey
    readonly lead: TranslationKey
    readonly icon: LucideIcon
  }
>

interface HelpCategoryLinks {
  readonly category: HelpCategory
  readonly links: ReadonlyArray<{
    readonly title: string
    readonly href: string
    readonly slug?: HelpSlug
  }>
}

/**
 * The help center's categories: their guides, then the documents the
 * landing already has on the same subject, which stay at their addresses.
 */
function useHelpCategories(): ReadonlyArray<HelpCategoryLinks> {
  const { language, t } = useLandingTranslation()
  const fill = useFill()
  const documents: Partial<
    Record<HelpCategory, ReadonlyArray<HelpCategoryLinks["links"][number]>>
  > = {
    payments:
      landingTerminalPaths === undefined
        ? []
        : [
            {
              title: t("landing.terminal.hero.title"),
              href: landingTerminalPaths[language],
            },
          ],
  }
  return helpCategories.map((category) => ({
    category,
    links: [
      ...helpSlugs
        .filter((slug) => helpGuides[slug].category === category)
        .map((slug) => ({
          title: fill(helpGuides[slug].content[language].title),
          href: helpGuidePaths(slug)[language],
          slug,
        })),
      ...(documents[category] ?? []),
    ],
  }))
}

/** Getting started read in order, one guide after another (landing/0018). */
const startSeries = helpSlugs.filter(
  (slug) => helpGuides[slug].category === "start"
)

const labelClassName =
  "px-2 text-xs font-bold tracking-[0.04em] text-muted-foreground uppercase"

/**
 * Every guide: getting started as numbered steps, then the other categories,
 * the open guide's unfolded.
 */
function GuideTree({ current }: { readonly current: HelpSlug }) {
  const { language, t } = useLandingTranslation()
  const fill = useFill()
  const categories = useHelpCategories()
  return (
    <nav
      aria-label={t("landing.help.all")}
      className="flex flex-col gap-1 text-sm"
    >
      <p className={cn(labelClassName, "mb-1")}>{t("landing.help.start")}</p>
      <ol className="flex flex-col gap-0.5">
        {startSeries.map((slug, index) => (
          <li key={slug}>
            <a
              href={helpGuidePaths(slug)[language]}
              aria-current={slug === current ? "page" : undefined}
              className={cn(
                "flex items-center gap-2.5 rounded-[10px] px-2 py-1.5 transition-colors",
                slug === current
                  ? "bg-accent font-bold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold",
                  slug === current
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground ring-[1.5px] ring-border ring-inset"
                )}
              >
                {index + 1}
              </span>
              <span className="leading-snug">
                {fill(helpGuides[slug].content[language].title)}
              </span>
            </a>
          </li>
        ))}
      </ol>
      <p className={cn(labelClassName, "mt-5 mb-1")}>
        {t("landing.help.otherTopics")}
      </p>
      {categories
        .filter(({ category }) => category !== "start")
        .map(({ category, links }) => (
          <details
            key={category}
            open={category === helpGuides[current].category}
            className="group/category"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between rounded-[10px] px-2 py-1.5 font-semibold transition-colors hover:bg-muted [&::-webkit-details-marker]:hidden">
              {t(categoryLooks[category].name)}
              <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                {links.length}
                <ChevronDownIcon
                  aria-hidden="true"
                  className="size-3.5 -rotate-90 transition-transform group-open/category:rotate-0"
                />
              </span>
            </summary>
            <div className="flex flex-col pb-1.5">
              {links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  aria-current={link.slug === current ? "page" : undefined}
                  className={cn(
                    "rounded-lg py-1.5 pr-2 pl-4 transition-colors",
                    link.slug === current
                      ? "bg-accent font-bold shadow-[inset_3px_0_0_var(--primary)]"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {link.title}
                </a>
              ))}
            </div>
          </details>
        ))}
    </nav>
  )
}

/** The help center's way to a person, its home page's contact form (landing/0010). */
function ContactCard({ className }: { readonly className?: string }) {
  const { language, t } = useLandingTranslation()
  return (
    <aside
      className={cn(
        "flex flex-col gap-2 rounded-[14px] bg-muted p-4",
        className
      )}
    >
      <p className="font-bold">{t("landing.help.contact.title")}</p>
      <p className="text-sm text-muted-foreground">
        {t("landing.help.contact.body")}
      </p>
      <a
        href={`${landingPaths[language]}#contact`}
        className={cn(linkClassName, "text-sm font-bold")}
      >
        {t("landing.help.contact.action")} <span aria-hidden="true">→</span>
      </a>
    </aside>
  )
}

const pageClassName = "mx-auto max-w-6xl px-4 sm:px-6 lg:px-8"

const updatedFormats = {
  cs: new Intl.DateTimeFormat("cs", { dateStyle: "long", timeZone: "UTC" }),
  en: new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" }),
  sk: new Intl.DateTimeFormat("sk", { dateStyle: "long", timeZone: "UTC" }),
} satisfies Record<Language, Intl.DateTimeFormat>

function Guide({ slug }: { readonly slug: HelpSlug }) {
  const { language, t } = useLandingTranslation()
  const fill = useFill()
  const guide = helpGuides[slug]
  const article = guide.content[language]
  const position = helpSlugs.indexOf(slug)
  const previous = helpSlugs[position - 1]
  const next = helpSlugs[position + 1]
  // A getting-started guide leads on to its next step, not the next guide.
  const step = startSeries.indexOf(slug)
  const nextStep = step === -1 ? undefined : startSeries[step + 1]
  const related = guide.related.filter((other) => other !== nextStep)
  const active = useActiveSection(
    useMemo(
      () => article.sections.map((section) => section.id),
      [article.sections]
    )
  )
  const activeTitle = article.sections.find(
    (section) => section.id === active
  )?.title

  // A link in the phone's contents closes them as it jumps.
  const closeContents = (event: MouseEvent<HTMLElement>) => {
    if (event.target instanceof Element && event.target.closest("a") !== null) {
      event.currentTarget.closest("details")?.removeAttribute("open")
    }
  }

  return (
    <div
      className={cn(
        "mx-auto grid max-w-7xl gap-x-10 px-4 sm:px-6 lg:px-8 lg:grid-cols-[minmax(0,1fr)_13rem] xl:grid-cols-[13rem_minmax(0,1fr)_13rem]"
      )}
    >
      {/* On a phone the columns beside fold into a bar under the header. */}
      <details className="group sticky top-16 z-40 -mx-4 border-b border-border/70 bg-muted sm:-mx-6 lg:hidden">
        <summary className="flex h-11 cursor-pointer list-none items-center gap-2 px-4 text-sm font-semibold sm:px-6 [&::-webkit-details-marker]:hidden">
          {t("landing.help.contents")}
          {activeTitle === undefined ? null : (
            <span className="min-w-0 truncate font-medium text-muted-foreground">
              · {fill(activeTitle)}
            </span>
          )}
          <ChevronDownIcon
            aria-hidden="true"
            className="ml-auto size-4 shrink-0 transition-transform group-open:rotate-180"
          />
        </summary>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: closes on the click of a link inside, which is the control. */}
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: a link's Enter fires the same click. */}
        <div
          onClick={closeContents}
          className="flex max-h-[70svh] flex-col gap-5 overflow-y-auto border-t border-border/70 bg-background px-4 py-4 sm:px-6"
        >
          <SectionLinks sections={article.sections} active={active} />
          <GuideTree current={slug} />
        </div>
      </details>

      <aside className="hidden border-r border-border/70 py-8 pr-5 xl:block">
        <GuideTree current={slug} />
      </aside>

      <article className="flex min-w-0 flex-col gap-7 pt-6 pb-20 lg:pt-8">
        <header className="flex flex-col gap-3.5">
          <nav aria-label={t("landing.help.breadcrumb")}>
            <ol className="flex flex-wrap items-center gap-2 text-sm font-medium text-muted-foreground">
              <li>
                <a
                  href={helpIndexPaths()[language]}
                  className="transition-colors hover:text-foreground"
                >
                  {t("landing.help.title")}
                </a>
              </li>
              <li aria-hidden="true">›</li>
              <li>{t(categoryLooks[guide.category].name)}</li>
              {step === -1 ? null : (
                <>
                  <li aria-hidden="true">›</li>
                  <li className="font-bold text-foreground">
                    {t("landing.help.series.step")} {step + 1}/
                    {startSeries.length}
                  </li>
                </>
              )}
            </ol>
          </nav>
          {step === -1 ? null : (
            <div aria-hidden="true" className="flex max-w-xs gap-1.5">
              {startSeries.map((other, index) => (
                <span
                  key={other}
                  className={cn(
                    "h-1.5 flex-1 rounded-full",
                    index <= step ? "bg-primary" : "bg-muted"
                  )}
                />
              ))}
            </div>
          )}
          <h1 className="text-4xl leading-[1.08] font-extrabold tracking-[-0.025em] text-balance sm:text-[2.75rem]">
            {fill(article.title)}
          </h1>
          <p className="text-lg leading-relaxed text-pretty text-muted-foreground sm:text-[19px]">
            {fill(article.description)}
          </p>
          <p className="text-[13px] font-medium text-muted-foreground">
            {t("landing.help.updated")}{" "}
            <time dateTime={guide.updated}>
              {updatedFormats[language].format(new Date(guide.updated))}
            </time>
          </p>
        </header>

        {article.sections.map((section) => (
          <GuideSection key={section.id} section={section} />
        ))}

        {nextStep === undefined ? null : (
          <a
            href={helpGuidePaths(nextStep)[language]}
            className="flex flex-wrap items-start gap-x-5 gap-y-4 rounded-[20px] bg-foreground px-6 py-6 text-background transition-opacity hover:opacity-95 sm:flex-nowrap sm:items-center"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-extrabold text-primary-foreground">
              {step + 2}
            </span>
            <span className="flex min-w-0 flex-1 basis-56 flex-col gap-1">
              <span className="text-[13px] font-semibold opacity-75">
                {t("landing.help.series.next")}
              </span>
              <span className="text-xl leading-snug font-bold text-balance">
                {fill(helpGuides[nextStep].content[language].title)}
              </span>
              <span className="text-sm leading-relaxed text-pretty opacity-85">
                {fill(helpGuides[nextStep].content[language].description)}
              </span>
            </span>
            <span className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-primary px-5 font-bold text-primary-foreground">
              {t("landing.help.series.continue")}
              <ArrowRightIcon aria-hidden="true" className="size-4" />
            </span>
          </a>
        )}

        <section className="flex flex-col gap-3.5">
          {related.length === 0 ? null : (
            <h2 className={sectionHeadingClassName}>
              {t("landing.help.related")}
            </h2>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {related.map((related) => {
              const relatedArticle = helpGuides[related].content[language]
              return (
                <a
                  key={related}
                  href={helpGuidePaths(related)[language]}
                  className="flex flex-col gap-1 rounded-[14px] bg-muted px-[18px] py-4 transition-colors hover:bg-accent"
                >
                  <span className="font-bold">
                    {fill(relatedArticle.title)}
                  </span>
                  <span className="text-sm leading-relaxed text-pretty text-muted-foreground">
                    {fill(relatedArticle.description)}
                  </span>
                </a>
              )
            })}
          </div>
          {nextStep !== undefined ? null : (
            <nav className="mt-2 grid gap-3 sm:grid-cols-2">
              {previous === undefined ? (
                <span className="hidden sm:block" />
              ) : (
                <a
                  href={helpGuidePaths(previous)[language]}
                  className="flex flex-col gap-0.5 rounded-[14px] px-[18px] py-3.5 ring-1 ring-border ring-inset transition-colors hover:bg-muted"
                >
                  <span className="text-[13px] text-muted-foreground">
                    <span aria-hidden="true">← </span>
                    {t("landing.help.previous")}
                  </span>
                  <span className="font-bold">
                    {fill(helpGuides[previous].content[language].title)}
                  </span>
                </a>
              )}
              {next === undefined ? null : (
                <a
                  href={helpGuidePaths(next)[language]}
                  className="flex flex-col gap-0.5 rounded-[14px] px-[18px] py-3.5 text-right ring-1 ring-border ring-inset transition-colors hover:bg-muted"
                >
                  <span className="text-[13px] text-muted-foreground">
                    {t("landing.help.next")}
                    <span aria-hidden="true"> →</span>
                  </span>
                  <span className="font-bold">
                    {fill(helpGuides[next].content[language].title)}
                  </span>
                </a>
              )}
            </nav>
          )}
        </section>

        <ContactCard className="lg:hidden" />
      </article>

      <aside className="hidden py-8 lg:block">
        <div className="sticky top-24 flex flex-col gap-1">
          <nav aria-label={t("landing.help.contents")}>
            <p className={cn(labelClassName, "mb-2 px-0")}>
              {t("landing.help.contents")}
            </p>
            <SectionLinks sections={article.sections} active={active} />
          </nav>
          <ContactCard className="mt-5" />
        </div>
      </aside>
    </div>
  )
}

/** One guide of the help center at its own address (landing/0018). */
export function HelpGuidePage({
  language,
  slug,
}: {
  readonly language: Language
  readonly slug: HelpSlug
}) {
  const paths = useMemo(() => helpGuidePaths(slug), [slug])
  return (
    <LandingShell language={language} paths={paths} wide>
      <Guide slug={slug} />
    </LandingShell>
  )
}

/** What people come to the help center for most, each to its guide. */
const commonTasks = [
  ["landing.help.task.install", "instalace"],
  ["landing.help.task.firstPayment", "prvni-platba"],
  ["landing.help.task.fio", "fio-banka"],
  ["landing.help.task.eet", "nastaveni-eet"],
  ["landing.help.task.refund", "vraceni-penez"],
  ["landing.help.task.backup", "zaloha-uctu"],
] as const satisfies ReadonlyArray<readonly [TranslationKey, HelpSlug]>

/**
 * A search through every guide, its sections and its questions as one
 * types; Enter opens the first hit. Nothing shows before a query, so the
 * prerendered page needs no script to read.
 */
function HelpSearch() {
  const { language, t } = useLandingTranslation()
  const [query, setQuery] = useState("")
  const index = useMemo(() => helpSearchIndex(language), [language])
  const results = searchHelp(index, query)
  const groups = [
    ["landing.help.search.guides", results.guides],
    ["landing.help.search.sections", results.sections],
    ["landing.help.search.questions", results.questions],
  ] as const
  const first = groups.flatMap(([, hits]) => hits)[0]

  return (
    <search>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (first !== undefined) window.location.assign(first.href)
        }}
        className="flex w-full flex-col gap-2 text-left"
      >
        <div className="relative">
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label={t("landing.help.search.label")}
            placeholder={t("landing.help.search.placeholder")}
            className="h-14 w-full rounded-full bg-card pr-5 pl-13 text-base shadow-[0_8px_24px_rgb(23_25_28/0.06)] ring-2 ring-primary outline-none placeholder:text-muted-foreground focus-visible:ring-[3px]"
          />
        </div>
        {query.trim() === "" ? null : (
          <div className="flex max-h-[60svh] flex-col gap-1 overflow-y-auto rounded-[18px] bg-card p-2 shadow-xl ring-1 ring-border">
            {first === undefined ? (
              <p className="px-3 py-3 text-[15px] text-muted-foreground">
                {t("landing.help.search.empty")}{" "}
                <a
                  href={`${landingPaths[language]}#contact`}
                  className={linkClassName}
                >
                  {t("landing.help.contact.action")}
                </a>
              </p>
            ) : (
              groups.map(([label, hits]) =>
                hits.length === 0 ? null : (
                  <div key={label} className="flex flex-col">
                    <p className={cn(labelClassName, "px-3 pt-2 pb-1")}>
                      {t(label)}
                    </p>
                    {hits.map((hit) => (
                      <a
                        key={`${hit.href} ${hit.title}`}
                        href={hit.href}
                        className="flex flex-col rounded-xl px-3 py-2 transition-colors hover:bg-muted focus-visible:bg-muted"
                      >
                        <span className="font-semibold">{hit.title}</span>
                        <span className="line-clamp-1 text-sm text-muted-foreground">
                          {hit.detail}
                        </span>
                      </a>
                    ))}
                  </div>
                )
              )
            )}
          </div>
        )}
      </form>
    </search>
  )
}

/**
 * A category on the index: its guides beside the others on a wide window,
 * folded under its heading on a phone.
 */
function Topic({ category, links }: HelpCategoryLinks) {
  const { t } = useLandingTranslation()
  const [open, setOpen] = useState(false)
  const look = categoryLooks[category]
  const heading = (
    <>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-accent">
        <look.icon
          aria-hidden="true"
          className="size-[18px] text-(--landing-ink)"
        />
      </span>
      {t(look.name)}
    </>
  )
  return (
    <div className="flex flex-col border-t border-border/70 py-3 lg:border-0 lg:py-0">
      <h3 className="text-[17px] font-extrabold">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex w-full items-center gap-3 text-left lg:hidden"
        >
          {heading}
          <ChevronDownIcon
            aria-hidden="true"
            className={cn(
              "ml-auto size-4 text-muted-foreground transition-transform",
              open && "rotate-180"
            )}
          />
        </button>
        <span className="hidden items-center gap-3 lg:flex">{heading}</span>
      </h3>
      <div className={cn("mt-2 flex-col", open ? "flex" : "hidden lg:flex")}>
        <p className="mb-2.5 text-[13px] leading-normal text-pretty text-muted-foreground">
          {t(look.lead)}
        </p>
        {links.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="border-t border-border/70 py-2 text-sm leading-snug font-semibold transition-colors hover:text-(--landing-ink)"
          >
            {link.title}
          </a>
        ))}
      </div>
    </div>
  )
}

function Index() {
  const { language, t } = useLandingTranslation()
  const fill = useFill()
  const categories = useHelpCategories()

  return (
    <>
      <section className="border-b border-border/70 bg-accent/50">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 px-4 pt-14 pb-12 text-center sm:px-6 sm:pt-16 sm:pb-14">
          <h1 className="text-5xl leading-[1.03] font-extrabold tracking-[-0.03em] text-balance sm:text-6xl">
            {t("landing.help.heading")}
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-pretty text-muted-foreground sm:text-[19px]">
            {t("landing.help.body")}
          </p>
          <div className="mt-2 w-full">
            <HelpSearch />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="mr-1 text-[13px] font-bold text-muted-foreground">
              {t("landing.help.tasks")}
            </span>
            {commonTasks.map(([label, slug]) => (
              <a
                key={slug}
                href={helpGuidePaths(slug)[language]}
                className="inline-flex h-9 items-center rounded-full bg-card px-4 text-sm font-semibold ring-1 ring-border ring-inset transition-colors hover:bg-muted"
              >
                {t(label)}
              </a>
            ))}
          </div>
        </div>
      </section>

      <section
        className={cn(pageClassName, "flex flex-col gap-4 pt-12 sm:pt-14")}
      >
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h2 className="text-[1.75rem] font-bold tracking-[-0.02em]">
            {t("landing.help.start")}
          </h2>
          <p className="text-[15px] text-muted-foreground">
            {t("landing.help.start.lead")}
          </p>
        </div>
        <ol className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0 lg:pb-0">
          {startSeries.map((slug, index) => {
            const article = helpGuides[slug].content[language]
            return (
              <li key={slug} className="w-60 shrink-0 snap-start lg:w-auto">
                <a
                  href={helpGuidePaths(slug)[language]}
                  className="flex h-full flex-col gap-1.5 rounded-2xl bg-muted p-4 transition-colors hover:bg-accent"
                >
                  <span className="mb-1.5 flex size-7 items-center justify-center rounded-full bg-foreground text-[13px] font-extrabold text-background">
                    {index + 1}
                  </span>
                  <span className="leading-snug font-bold text-balance">
                    {fill(article.title)}
                  </span>
                  <span className="line-clamp-3 text-[13px] leading-normal text-muted-foreground">
                    {fill(article.description)}
                  </span>
                </a>
              </li>
            )
          })}
        </ol>
      </section>

      <section
        className={cn(pageClassName, "flex flex-col gap-5 pt-12 sm:pt-14")}
      >
        <h2 className="text-[1.75rem] font-bold tracking-[-0.02em]">
          {t("landing.help.topics")}
        </h2>
        <div className="grid gap-x-10 sm:grid-cols-2 sm:gap-y-2 lg:grid-cols-3 lg:gap-y-10">
          {categories
            .filter(({ category }) => category !== "start")
            .map((topic) => (
              <Topic key={topic.category} {...topic} />
            ))}
        </div>
      </section>

      <section className={cn(pageClassName, "py-16")}>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-5 rounded-3xl bg-foreground px-7 py-8 text-background sm:px-9">
          <div className="flex min-w-0 flex-[1_1_24rem] flex-col gap-1.5">
            <h2 className="text-2xl font-bold tracking-[-0.01em] text-balance">
              {t("landing.help.contact.title")}
            </h2>
            <p className="text-[15px] leading-relaxed text-pretty opacity-80">
              {t("landing.help.contact.inApp")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <a
              href={`${landingPaths[language]}#contact`}
              className="inline-flex h-12 items-center rounded-full bg-primary px-6 font-bold text-primary-foreground transition-opacity hover:opacity-90"
            >
              {t("landing.help.contact.action")}
            </a>
            <a
              href={helpGuidePaths("pomoc-v-aplikaci")[language]}
              className="inline-flex h-12 items-center rounded-full bg-background/10 px-5 font-semibold transition-colors hover:bg-background/20"
            >
              {t("landing.help.contact.inAppAction")}
            </a>
          </div>
        </div>
      </section>
    </>
  )
}

/** The help center's index: a search, getting started and the topics (landing/0018). */
export function HelpIndexPage({ language }: { readonly language: Language }) {
  return (
    <LandingShell language={language} paths={helpIndexPaths()}>
      <Index />
    </LandingShell>
  )
}
