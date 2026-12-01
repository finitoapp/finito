import type { ReactNode } from "react"
import { finitoUrl } from "../../server/site-host"
import { type SiteValues, textValue } from "../site-template"

export const pillClass =
  "inline-flex rounded-full bg-primary px-4 py-2 font-semibold text-primary-foreground text-sm"

/**
 * A page of the template: its `colorScheme` as `data-color-scheme`, which
 * `globals.css` forces the whole page's colours by; `auto`, or no value,
 * follows the visitor's device.
 */
export const BasicMain = ({
  values,
  className,
  children,
}: {
  readonly values: SiteValues
  readonly className: string
  readonly children: ReactNode
}) => {
  const scheme = textValue(values, "colorScheme")
  return (
    <main
      className={className}
      data-color-scheme={
        scheme === "light" || scheme === "dark" ? scheme : undefined
      }
    >
      {children}
    </main>
  )
}

/** The footer's link to Finito, Czech like the rest of the copy. */
export const MadeWithFinito = () => (
  <a className={pillClass} href={finitoUrl}>
    Vytvořeno ve Finitu
  </a>
)
