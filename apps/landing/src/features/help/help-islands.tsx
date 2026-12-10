"use client"

/*
 * The help center's interactive parts (landing/0018): the index's search and
 * folding topics, and a guide's contents marking the section being read.
 * The server renders everything else and hands these the strings, the search
 * index of the page's language and the server-rendered pieces they show.
 */

import { useEventListener } from "@dedalik/use-react"
import { ChevronDownIcon, SearchIcon } from "lucide-react"
import { type MouseEvent, type ReactNode, useMemo, useState } from "react"
import {
  type HelpSearchIndex,
  searchHelp,
} from "@/features/help/help-search.ts"
import { cn } from "@/lib/utils.ts"

const labelClassName =
  "px-2 text-xs font-bold tracking-[0.04em] text-muted-foreground uppercase"

/**
 * A search through every guide, its sections and its questions as one
 * types; Enter opens the first hit. Nothing shows before a query, so the
 * prerendered page needs no script to read.
 */
export function HelpSearch({
  index,
  label,
  placeholder,
  groups,
  empty,
}: {
  /** The page's language's index (`help-search-index.ts`). */
  readonly index: HelpSearchIndex
  readonly label: string
  readonly placeholder: string
  /** Each group of hits' heading. */
  readonly groups: {
    readonly guides: string
    readonly sections: string
    readonly questions: string
  }
  /** What shows when nothing is found: the way to a person. */
  readonly empty: ReactNode
}) {
  const [query, setQuery] = useState("")
  const results = searchHelp(index, query)
  const found = [
    [groups.guides, results.guides],
    [groups.sections, results.sections],
    [groups.questions, results.questions],
  ] as const
  const first = found.flatMap(([, hits]) => hits)[0]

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
            aria-label={label}
            placeholder={placeholder}
            className="h-14 w-full rounded-full bg-card pr-5 pl-13 text-base shadow-[0_8px_24px_rgb(23_25_28/0.06)] ring-2 ring-primary outline-none placeholder:text-muted-foreground focus-visible:ring-[3px]"
          />
        </div>
        {query.trim() === "" ? null : (
          <div className="flex max-h-[60svh] flex-col gap-1 overflow-y-auto rounded-[18px] bg-card p-2 shadow-xl ring-1 ring-border">
            {first === undefined ? (
              <p className="px-3 py-3 text-[15px] text-muted-foreground">
                {empty}
              </p>
            ) : (
              found.map(([heading, hits]) =>
                hits.length === 0 ? null : (
                  <div key={heading} className="flex flex-col">
                    <p className={cn(labelClassName, "px-3 pt-2 pb-1")}>
                      {heading}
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
export function HelpTopic({
  heading,
  children,
}: {
  /** The category's icon and name. */
  readonly heading: ReactNode
  /** Its lead and its guides. */
  readonly children: ReactNode
}) {
  const [open, setOpen] = useState(false)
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
        {children}
      </div>
    </div>
  )
}

/** A guide's section as its contents list it, its title filled in. */
export interface HelpSectionLink {
  readonly id: string
  readonly title: string
}

/** Below this far from the top a section's heading has passed under the header. */
const passedTop = 128

/** The section being read: the last whose heading has scrolled past the header. */
function useActiveSection(
  sections: ReadonlyArray<HelpSectionLink>
): string | undefined {
  const ids = useMemo(() => sections.map((section) => section.id), [sections])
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
function SectionLinkList({
  sections,
  active,
}: {
  readonly sections: ReadonlyArray<HelpSectionLink>
  readonly active: string | undefined
}) {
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
            {section.title}
          </a>
        </li>
      ))}
    </ol>
  )
}

/** A guide's sections beside it on a wide window, the one being read marked. */
export function HelpSectionLinks({
  sections,
}: {
  readonly sections: ReadonlyArray<HelpSectionLink>
}) {
  return (
    <SectionLinkList sections={sections} active={useActiveSection(sections)} />
  )
}

/**
 * On a phone the columns beside a guide fold into a bar under the header,
 * which names the section being read; a link inside closes it as it jumps.
 */
export function HelpContentsBar({
  label,
  sections,
  children,
}: {
  readonly label: string
  readonly sections: ReadonlyArray<HelpSectionLink>
  /** The guide tree, under the sections. */
  readonly children: ReactNode
}) {
  const active = useActiveSection(sections)
  const activeTitle = sections.find((section) => section.id === active)?.title

  // A section's link closes the panel at once. Another guide's leaves it
  // open until the page goes: a link hidden while its tap is still on the
  // way cancels the prerender the press started (landing/0022).
  const closeContents = (event: MouseEvent<HTMLElement>) => {
    const link =
      event.target instanceof Element ? event.target.closest("a") : null
    const contents = event.currentTarget.closest("details")
    if (link === null || contents === null) return
    if (link.getAttribute("href")?.startsWith("#") === true) {
      contents.removeAttribute("open")
    } else {
      addEventListener("pagehide", () => contents.removeAttribute("open"), {
        once: true,
      })
    }
  }

  return (
    <details className="group sticky top-16 z-40 -mx-4 border-b border-border/70 bg-muted sm:-mx-6 lg:hidden">
      <summary className="flex h-11 cursor-pointer list-none items-center gap-2 px-4 text-sm font-semibold sm:px-6 [&::-webkit-details-marker]:hidden">
        {label}
        {activeTitle === undefined ? null : (
          <span className="min-w-0 truncate font-medium text-muted-foreground">
            · {activeTitle}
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
        <SectionLinkList sections={sections} active={active} />
        {children}
      </div>
    </details>
  )
}
