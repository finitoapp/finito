import {
  frameBodyHeight,
  frameBodyLeft,
  frameBodyTop,
  frameBodyWidth,
  frameWidth,
} from "@payky/doc-mockups/phone-frame-geometry"
import {
  ArrowRightIcon,
  ChartColumnIcon,
  CheckIcon,
  ChevronDownIcon,
  CreditCardIcon,
  type LucideIcon,
  PlayIcon,
  ReceiptTextIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  SmartphoneIcon,
  UsersIcon,
} from "lucide-react"
import type { CSSProperties } from "react"
import { landingT } from "@/core/landing-copy.ts"
import { landingPaths, landingStartPaths } from "@/core/landing-site.ts"
import {
  type HelpBlock,
  type HelpCategory,
  type HelpSection,
  type HelpSlug,
  helpCategories,
  helpSlugs,
} from "@/features/help/help-guide.ts"
import {
  helpGuidePaths,
  helpGuides,
  helpIndexPaths,
  helpShotUrls,
} from "@/features/help/help-guides.ts"
import {
  HelpContentsBar,
  HelpSearch,
  HelpSectionLinks,
  HelpTopic,
} from "@/features/help/help-islands.tsx"
import { helpSearchIndex } from "@/features/help/help-search-index.ts"
import {
  fillHelp,
  HelpText,
  helpLinkClassName,
  inlineMarks,
} from "@/features/help/help-text.tsx"
import { ServerWaysIn } from "@/features/landing/landing-closing.tsx"
import { LandingLink } from "@/features/landing/landing-link.tsx"
import {
  mockupHeight,
  mockupWidth,
} from "@/features/landing/landing-mockups.ts"
import { percent, shotThemes } from "@/features/landing/landing-parts.tsx"
import { LandingShell } from "@/features/landing/landing-shell.tsx"
import type { Language, TranslationKey } from "@/i18n/resources.ts"
import { cn } from "@/lib/utils.ts"

/*
 * The help center, Finito's only (landing/0018): rendered on the server per
 * language, the guides and the app's labels they quote resolved while the
 * page is prerendered. Only the search, the index's folding topics and a
 * guide's contents run in the browser (`help-islands.tsx`).
 */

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

/** The mockup placed so that only the phone shows, not the margin around it. */
const phoneCropStyle: CSSProperties = {
  width: percent((frameWidth / frameBodyWidth) * 100),
  left: percent((-frameBodyLeft / frameBodyWidth) * 100),
  top: percent((-frameBodyTop / frameBodyHeight) * 100),
}

/**
 * One screen of the app, phone-framed on a panel, in the page's own theme,
 * or nothing until it is captured.
 */
function Shot({
  language,
  shot,
}: {
  readonly language: Language
  readonly shot: NonNullable<Step["shot"]>
}) {
  const src = helpShotUrls(language, shot.name)
  if (src.dark === undefined) return null
  return (
    <div className="flex justify-center rounded-[18px] bg-muted p-3">
      <div
        className="relative w-40 overflow-hidden sm:w-[10.625rem]"
        style={{ aspectRatio: `${frameBodyWidth} / ${frameBodyHeight}` }}
      >
        {shotThemes.map(({ theme, className }) => (
          <img
            key={theme}
            src={src[theme]}
            alt={shot.alt}
            width={mockupWidth}
            height={mockupHeight}
            loading="lazy"
            decoding="async"
            className={cn("absolute h-auto max-w-none", className)}
            style={phoneCropStyle}
          />
        ))}
      </div>
    </div>
  )
}

function Block({
  language,
  block,
  checklist = false,
}: {
  readonly language: Language
  readonly block: HelpBlock
  /** A list of what the reader needs, as ticked tiles. */
  readonly checklist?: boolean
}) {
  const t = landingT(language)
  switch (block.kind) {
    case "paragraph":
      return (
        <p className={proseClassName}>
          <HelpText language={language} text={block.text} />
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
                  <HelpText language={language} text={item} />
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
              <HelpText language={language} text={item} />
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
                    <HelpText language={language} text={heading} />
                  </p>
                  {detail === "" ? null : (
                    <p className={proseClassName}>
                      <HelpText language={language} text={detail} />
                    </p>
                  )}
                  {item.shot === undefined ? null : (
                    <Shot language={language} shot={item.shot} />
                  )}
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
            <HelpText language={language} text={block.text} />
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
                <HelpText language={language} text={item.question} />
              </h3>
              <p className="text-[15px] leading-[1.65] text-pretty text-foreground/80">
                <HelpText language={language} text={item.answer} />
              </p>
            </div>
          ))}
        </div>
      )
    case "getApp":
      return <ServerWaysIn language={language} />
  }
}

// Every guide opens with its answer in a few lines, and most go on with what
// the reader needs; the two read as a box and as ticked tiles.
const summaryId = "v-kostce"
const checklistId = "co-budete-potrebovat"

const sectionHeadingClassName =
  "text-[1.75rem] leading-tight font-bold tracking-[-0.02em] text-balance"

function GuideSection({
  language,
  section,
}: {
  readonly language: Language
  readonly section: HelpSection
}) {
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
        {fillHelp(language)(section.title)}
      </h2>
      {section.blocks.map((block, index) => (
        <Block
          // biome-ignore lint/suspicious/noArrayIndexKey: a section's fixed blocks.
          key={index}
          language={language}
          block={block}
          checklist={section.id === checklistId}
        />
      ))}
    </section>
  )
}

const categoryLooks = {
  account: {
    name: "landing.help.account",
    lead: "landing.help.account.lead",
    icon: SmartphoneIcon,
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
    readonly slug: HelpSlug
  }>
}

/** The help center's categories and their guides in `language`. */
const helpCategoryLinks = (
  language: Language
): ReadonlyArray<HelpCategoryLinks> =>
  helpCategories.map((category) => ({
    category,
    links: helpSlugs
      .filter((slug) => helpGuides[slug].category === category)
      .map((slug) => ({
        title: fillHelp(language)(helpGuides[slug].content[language].title),
        href: helpGuidePaths(slug)[language],
        slug,
      })),
  }))

const labelClassName =
  "px-2 text-xs font-bold tracking-[0.04em] text-muted-foreground uppercase"

/**
 * Every guide by its category, the open guide's unfolded, under the way to
 * getting started, which is a page of its own (landing/0021).
 */
function GuideTree({
  language,
  current,
}: {
  readonly language: Language
  readonly current: HelpSlug
}) {
  const t = landingT(language)
  return (
    <nav
      aria-label={t("landing.help.all")}
      className="flex flex-col gap-1 text-sm"
    >
      {landingStartPaths === undefined ? null : (
        <LandingLink
          href={landingStartPaths[language]}
          className="mb-4 flex items-center gap-2.5 rounded-[10px] bg-accent px-2 py-2 font-bold transition-colors hover:bg-accent/70"
        >
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <PlayIcon aria-hidden="true" className="size-3" />
          </span>
          {t("landing.menu.start")}
        </LandingLink>
      )}
      <p className={cn(labelClassName, "mb-1")}>{t("landing.help.topics")}</p>
      {helpCategoryLinks(language).map(({ category, links }) => (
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
              <LandingLink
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
              </LandingLink>
            ))}
          </div>
        </details>
      ))}
    </nav>
  )
}

/** The way to a person, the home page's contact form (landing/0010). */
const contactHref = (language: Language) => `${landingPaths[language]}#contact`

/** The help center's way to a person beside a guide. */
function ContactCard({
  language,
  className,
}: {
  readonly language: Language
  readonly className?: string
}) {
  const t = landingT(language)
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
      <LandingLink
        href={contactHref(language)}
        className={cn(helpLinkClassName, "text-sm font-bold")}
      >
        {t("landing.help.contact.action")} <span aria-hidden="true">→</span>
      </LandingLink>
    </aside>
  )
}

const pageClassName = "mx-auto max-w-6xl px-4 sm:px-6 lg:px-8"

const updatedFormats = {
  cs: new Intl.DateTimeFormat("cs", { dateStyle: "long", timeZone: "UTC" }),
  en: new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" }),
  sk: new Intl.DateTimeFormat("sk", { dateStyle: "long", timeZone: "UTC" }),
} satisfies Record<Language, Intl.DateTimeFormat>

function Guide({
  language,
  slug,
}: {
  readonly language: Language
  readonly slug: HelpSlug
}) {
  const t = landingT(language)
  const fill = fillHelp(language)
  const guide = helpGuides[slug]
  const article = guide.content[language]
  const position = helpSlugs.indexOf(slug)
  const previous = helpSlugs[position - 1]
  const next = helpSlugs[position + 1]
  const related = guide.related
  const sections = article.sections.map((section) => ({
    id: section.id,
    title: fill(section.title),
  }))

  return (
    <div
      className={cn(
        "mx-auto grid max-w-7xl gap-x-10 px-4 sm:px-6 lg:px-8 lg:grid-cols-[minmax(0,1fr)_13rem] xl:grid-cols-[13rem_minmax(0,1fr)_13rem]"
      )}
    >
      <HelpContentsBar label={t("landing.help.contents")} sections={sections}>
        <GuideTree language={language} current={slug} />
      </HelpContentsBar>

      <aside className="hidden border-r border-border/70 py-8 pr-5 xl:block">
        <GuideTree language={language} current={slug} />
      </aside>

      <article className="flex min-w-0 flex-col gap-7 pt-6 pb-20 lg:pt-8">
        <header className="flex flex-col gap-3.5">
          <nav aria-label={t("landing.help.breadcrumb")}>
            <ol className="flex flex-wrap items-center gap-2 text-sm font-medium text-muted-foreground">
              <li>
                <LandingLink
                  href={helpIndexPaths()[language]}
                  className="transition-colors hover:text-foreground"
                >
                  {t("landing.help.title")}
                </LandingLink>
              </li>
              <li aria-hidden="true">›</li>
              <li>{t(categoryLooks[guide.category].name)}</li>
            </ol>
          </nav>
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
          <GuideSection
            key={section.id}
            language={language}
            section={section}
          />
        ))}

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
                <LandingLink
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
                </LandingLink>
              )
            })}
          </div>
          <nav className="mt-2 grid gap-3 sm:grid-cols-2">
            {previous === undefined ? (
              <span className="hidden sm:block" />
            ) : (
              <LandingLink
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
              </LandingLink>
            )}
            {next === undefined ? null : (
              <LandingLink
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
              </LandingLink>
            )}
          </nav>
        </section>

        <ContactCard language={language} className="lg:hidden" />
      </article>

      <aside className="hidden py-8 lg:block">
        <div className="sticky top-24 flex flex-col gap-1">
          <nav aria-label={t("landing.help.contents")}>
            <p className={cn(labelClassName, "mb-2 px-0")}>
              {t("landing.help.contents")}
            </p>
            <HelpSectionLinks sections={sections} />
          </nav>
          <ContactCard language={language} className="mt-5" />
        </div>
      </aside>
    </div>
  )
}

/** One guide at its own address, on a wide three-column page (landing/0018). */
export function HelpGuidePage({
  language,
  slug,
}: {
  readonly language: Language
  readonly slug: HelpSlug
}) {
  return (
    <LandingShell document={`help/${slug}`} language={language} wide>
      <Guide language={language} slug={slug} />
    </LandingShell>
  )
}

/** What people come to the help center for most, each to its guide. */
const commonTasks = [
  ["landing.help.task.install", "instalace"],
  ["landing.help.task.fio", "fio-banka"],
  ["landing.help.task.eet", "nastaveni-eet"],
  ["landing.help.task.refund", "vraceni-penez"],
  ["landing.help.task.backup", "zaloha-uctu"],
] as const satisfies ReadonlyArray<readonly [TranslationKey, HelpSlug]>

/**
 * A category on the index: its guides beside the others on a wide window,
 * folded under its heading on a phone.
 */
function Topic({
  language,
  category,
  links,
}: HelpCategoryLinks & { readonly language: Language }) {
  const t = landingT(language)
  const look = categoryLooks[category]
  return (
    <HelpTopic
      heading={
        <>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-accent">
            <look.icon
              aria-hidden="true"
              className="size-[18px] text-(--landing-ink)"
            />
          </span>
          {t(look.name)}
        </>
      }
    >
      <p className="mb-2.5 text-[13px] leading-normal text-pretty text-muted-foreground">
        {t(look.lead)}
      </p>
      {links.map((link) => (
        <LandingLink
          key={link.href}
          href={link.href}
          className="border-t border-border/70 py-2 text-sm leading-snug font-semibold transition-colors hover:text-(--landing-ink)"
        >
          {link.title}
        </LandingLink>
      ))}
    </HelpTopic>
  )
}

function Index({ language }: { readonly language: Language }) {
  const t = landingT(language)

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
            <HelpSearch
              index={helpSearchIndex(language)}
              label={t("landing.help.search.label")}
              placeholder={t("landing.help.search.placeholder")}
              groups={{
                guides: t("landing.help.search.guides"),
                sections: t("landing.help.search.sections"),
                questions: t("landing.help.search.questions"),
              }}
              empty={
                <>
                  {t("landing.help.search.empty")}{" "}
                  <LandingLink
                    href={contactHref(language)}
                    className={helpLinkClassName}
                  >
                    {t("landing.help.contact.action")}
                  </LandingLink>
                </>
              }
            />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="mr-1 text-[13px] font-bold text-muted-foreground">
              {t("landing.help.tasks")}
            </span>
            {commonTasks.map(([label, slug]) => (
              <LandingLink
                key={slug}
                href={helpGuidePaths(slug)[language]}
                className="inline-flex h-9 items-center rounded-full bg-card px-4 text-sm font-semibold ring-1 ring-border ring-inset transition-colors hover:bg-muted"
              >
                {t(label)}
              </LandingLink>
            ))}
          </div>
        </div>
      </section>

      {/* Getting started is a page of its own, led to from here (landing/0021). */}
      {landingStartPaths === undefined ? null : (
        <section className={cn(pageClassName, "pt-12 sm:pt-14")}>
          <LandingLink
            href={landingStartPaths[language]}
            className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-3xl bg-accent px-6 py-6 transition-colors hover:bg-accent/70 sm:flex-nowrap sm:px-8"
          >
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <PlayIcon aria-hidden="true" className="size-5" />
            </span>
            <span className="flex min-w-0 flex-1 basis-64 flex-col gap-1">
              <span className="text-xl font-extrabold tracking-[-0.01em] text-balance">
                {t("landing.help.startBand.title")}
              </span>
              <span className="text-[15px] leading-relaxed text-pretty text-muted-foreground">
                {t("landing.help.startBand.body")}
              </span>
            </span>
            <span className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-foreground px-5 font-bold text-background">
              {t("landing.menu.start")}
              <ArrowRightIcon aria-hidden="true" className="size-4" />
            </span>
          </LandingLink>
        </section>
      )}

      <section
        className={cn(pageClassName, "flex flex-col gap-5 pt-12 sm:pt-14")}
      >
        <h2 className="text-[1.75rem] font-bold tracking-[-0.02em]">
          {t("landing.help.topics")}
        </h2>
        <div className="grid gap-x-10 sm:grid-cols-2 sm:gap-y-2 lg:grid-cols-3 lg:gap-y-10">
          {helpCategoryLinks(language).map((topic) => (
            <Topic key={topic.category} language={language} {...topic} />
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
            <LandingLink
              href={contactHref(language)}
              className="inline-flex h-12 items-center rounded-full bg-primary px-6 font-bold text-primary-foreground transition-opacity hover:opacity-90"
            >
              {t("landing.help.contact.action")}
            </LandingLink>
            <LandingLink
              href={helpGuidePaths("pomoc-v-aplikaci")[language]}
              className="inline-flex h-12 items-center rounded-full bg-background/10 px-5 font-semibold transition-colors hover:bg-background/20"
            >
              {t("landing.help.contact.inAppAction")}
            </LandingLink>
          </div>
        </div>
      </section>
    </>
  )
}

/** The help center's index: a search, the way to getting started and the topics (landing/0018, landing/0021). */
export function HelpIndexPage({ language }: { readonly language: Language }) {
  return (
    <LandingShell document="help" language={language}>
      <Index language={language} />
    </LandingShell>
  )
}
