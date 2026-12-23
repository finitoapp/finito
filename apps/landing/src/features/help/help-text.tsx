import { Fragment } from "react"
import { landingSite, landingStartPaths } from "@/core/landing-site.ts"
import { fillLandingCopy } from "@/core/landing-sites.ts"
import { isHelpSlug } from "@/features/help/help-guide.ts"
import { helpGuidePaths } from "@/features/help/help-guides.ts"
import { LandingLink } from "@/features/landing/landing-link.tsx"
import type { Language } from "@/i18n/resources.ts"

/** A guide's text in `language`, its brand and hosts filled in. */
export const fillHelp =
  (language: Language) =>
  (text: string): string =>
    fillLandingCopy(landingSite, language, text)

// `**label**` and `[text](target)`, kept by `split` at the odd indexes.
export const inlineMarks = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/u
const linkMark = /^\[([^\]]+)\]\(([^)\s]+)\)$/u

export const helpLinkClassName =
  "font-semibold text-(--landing-ink) underline-offset-4 hover:underline"

/** A link's target: a guide or getting started, each with its section, or an address. */
function linkHref(target: string, language: Language): string {
  const [page = "", section] = target.split("#")
  const paths = isHelpSlug(page)
    ? helpGuidePaths(page)
    : page === "zaciname"
      ? landingStartPaths
      : undefined
  if (paths === undefined) return target
  return `${paths[language]}${section === undefined ? "" : `#${section}`}`
}

/**
 * A guide's text with its marks: an app label in bold, as the app shows it,
 * and a link to another guide or to getting started in `language`, or to an
 * address. Getting started marks its labels its own way.
 */
export function HelpText({
  language,
  text,
  labelClassName = "font-bold text-foreground",
}: {
  readonly language: Language
  readonly text: string
  readonly labelClassName?: string
}) {
  return fillHelp(language)(text)
    .split(inlineMarks)
    .map((part, index) => {
      // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one fixed string.
      if (index % 2 === 0) return <Fragment key={index}>{part}</Fragment>
      const link = linkMark.exec(part)
      if (link === null) {
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one fixed string.
          <strong key={index} className={labelClassName}>
            {part.slice(2, -2)}
          </strong>
        )
      }
      const [, label = "", target = ""] = link
      return (
        <LandingLink
          // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one fixed string.
          key={index}
          href={linkHref(target, language)}
          className={helpLinkClassName}
        >
          {label}
        </LandingLink>
      )
    })
}
