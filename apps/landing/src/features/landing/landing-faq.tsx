"use client"

import { ChevronDownIcon } from "lucide-react"
import { useState } from "react"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible.tsx"
import { Reveal } from "@/features/landing/landing-effects.tsx"
import { cn } from "@/lib/utils.ts"

/** A question and its answer, in the page's language. */
export interface FaqEntry {
  readonly question: string
  readonly answer: string
}

/**
 * Questions that open one at a time; their answers stay in the markup.
 * `muted` sets the band off, unless the band before it already is.
 */
export function Faq({
  title,
  items,
  muted = true,
}: {
  readonly title: string
  readonly items: ReadonlyArray<FaqEntry>
  readonly muted?: boolean
}) {
  const [openFaq, setOpenFaq] = useState<number | null>(null)

  return (
    <section className={cn(muted && "bg-muted/40")}>
      <Reveal className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
          <h2 className="text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
            {title}
          </h2>
          <div className="flex flex-col gap-3">
            {items.map((item, index) => {
              const isOpen = openFaq === index
              return (
                <Collapsible
                  key={item.question}
                  className="rounded-2xl bg-card px-5 shadow-sm"
                  open={isOpen}
                  onOpenChange={(nextOpen) => {
                    setOpenFaq(nextOpen ? index : null)
                  }}
                >
                  <CollapsibleTrigger className="flex w-full items-center justify-between gap-4 py-5 text-left text-lg font-semibold">
                    <span>{item.question}</span>
                    <ChevronDownIcon
                      aria-hidden="true"
                      className={cn(
                        "size-5 shrink-0 text-(--landing-ink) transition-transform",
                        isOpen && "rotate-180"
                      )}
                    />
                  </CollapsibleTrigger>
                  {/* Rendered while closed too: the answers are in the prerendered
                      page and its FAQ structured data, and Ctrl+F opens them. */}
                  <CollapsibleContent
                    hiddenUntilFound
                    className="pb-5 leading-relaxed text-pretty whitespace-pre-line text-muted-foreground"
                  >
                    {item.answer}
                  </CollapsibleContent>
                </Collapsible>
              )
            })}
          </div>
        </div>
      </Reveal>
    </section>
  )
}
