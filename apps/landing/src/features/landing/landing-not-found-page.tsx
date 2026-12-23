import "@fontsource/jetbrains-mono/500.css"
import "@fontsource/jetbrains-mono/700.css"
import "@/features/landing/landing-not-found.css"
import "@/features/landing/landing-receipt.css"
import { HouseIcon, SearchIcon } from "lucide-react"
import { buttonVariants } from "@/components/ui/button.tsx"
import { landingT } from "@/core/landing-copy.ts"
import { landingLanguages } from "@/core/landing-documents.ts"
import { landingHelpPaths, landingPaths } from "@/core/landing-site.ts"
import { menuLinks } from "@/features/landing/landing-header.tsx"
import { LandingLink } from "@/features/landing/landing-link.tsx"
import {
  RequestedPath,
  VisitTime,
} from "@/features/landing/landing-not-found-visit.tsx"
import {
  bodyClassName,
  primaryActionClassName,
} from "@/features/landing/landing-parts.tsx"
import { LandingShell } from "@/features/landing/landing-shell.tsx"
import type { Language } from "@/i18n/resources.ts"
import { cn } from "@/lib/utils.ts"

/** The address's language (landing/0004), on `<html>` before the first paint. */
const languageScript = `(()=>{var m=/^(?:\\/landing)?\\/(en|sk)(?:\\/|$)/.exec(location.pathname);if(m)document.documentElement.lang=m[1]})()`

const digits = {
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "0": [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
} as const

/** "404" in the dots of a thermal printer: a 12-unit dot every 14. */
const dots = (["4", "0", "4"] as const)
  .flatMap((digit, index) =>
    digits[digit].flatMap((row, y) =>
      [...row].map((dot, x) =>
        dot === "#" ? `M${(index * 7 + x) * 14} ${y * 14}h12v12h-12z` : ""
      )
    )
  )
  .join("")

/** "404" in Code 128: the widths of its bars and spaces, by turns. */
const barcodeWidths = [..."2112142212311231222212312213122331112"].map(Number)

const barcode = barcodeWidths
  .map((width, index) =>
    index % 2 === 0
      ? `M${barcodeWidths.slice(0, index).reduce((sum, bar) => sum + bar, 0)} 0h${width}v1h-${width}z`
      : ""
  )
  .join("")

function Receipt({ language }: { readonly language: Language }) {
  const t = landingT(language)
  return (
    <div>
      <div aria-hidden="true" className="landing-receipt-printer" />
      <div className="landing-receipt-slot">
        <div className="landing-receipt-print">
          <div className="landing-receipt">
            <div className="flex items-center justify-center gap-3">
              <img
                src="/landing/pwa-icon.svg"
                alt=""
                className="size-11 brightness-155 contrast-300 grayscale"
              />
              <div className="leading-tight">
                <p className="text-[21px] font-bold tracking-tight">
                  {t("app.name")}
                </p>
                <p>{t("landing.footer.website")}</p>
              </div>
            </div>
            <hr />
            <p className="flex justify-between gap-3">
              <span>{t("landing.notFound.receipt")}</span>
              <span>
                <VisitTime language={language} />
              </span>
            </p>
            <svg
              role="img"
              aria-label="404"
              viewBox="0 0 264 96"
              className="mx-auto mt-4.5 mb-3.5 w-66 max-w-full"
            >
              <path fill="currentColor" d={dots} />
            </svg>
            <p className="text-center text-base font-bold">
              {t("landing.notFound.status")}
            </p>
            <p className="line-clamp-3 text-center wrap-anywhere">
              <RequestedPath />
            </p>
            <hr />
            <p>{t("landing.notFound.instead")}</p>
            <ul>
              {menuLinks(undefined, language).map((link) => (
                <li key={link.label}>
                  <LandingLink href={link.href} className="landing-receipt-row">
                    <span className="text-base font-bold">{t(link.label)}</span>
                    <span className="landing-receipt-path">{link.href}</span>
                  </LandingLink>
                </li>
              ))}
            </ul>
            <hr />
            <svg
              aria-hidden="true"
              viewBox="0 0 68 1"
              preserveAspectRatio="none"
              shapeRendering="crispEdges"
              className="mx-auto mt-1 h-10 w-51"
            >
              <path fill="currentColor" d={barcode} />
            </svg>
            <p className="mt-3 text-center">{t("landing.notFound.thanks")}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * What an unknown address answers (landing/0024): the landing's ways on,
 * printed on a receipt. One file answers every address, so it holds all the
 * languages, and `landing-not-found.css` shows the one `<html>` names.
 */
export function LandingNotFoundPage() {
  return (
    <>
      <script
        // biome-ignore lint/security/noDangerouslySetInnerHtml: a constant script.
        dangerouslySetInnerHTML={{ __html: languageScript }}
      />
      {landingLanguages.map((language) => {
        const t = landingT(language)
        return (
          <div key={language} lang={language} className="landing-not-found">
            <LandingShell language={language}>
              <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 pt-7 sm:px-6 lg:grid-cols-[minmax(0,1fr)_27.5rem] lg:gap-18 lg:px-8 lg:pt-6">
                <div className="flex flex-col gap-5 lg:gap-6 lg:pb-10">
                  <h1 className="text-[2.625rem] leading-[1.04] font-extrabold tracking-[-0.03em] text-balance sm:text-6xl lg:text-7xl">
                    {t("landing.notFound.title")}
                  </h1>
                  <p className={cn(bodyClassName, "max-w-lg")}>
                    {t("landing.notFound.body")}
                  </p>
                  <div className="flex flex-wrap gap-3 max-sm:*:flex-auto">
                    <LandingLink
                      href={landingPaths[language]}
                      className={primaryActionClassName}
                    >
                      <HouseIcon aria-hidden="true" data-icon="inline-start" />
                      {t("landing.notFound.home")}
                    </LandingLink>
                    {/* Finito's landing alone has a help center (landing/0018). */}
                    {landingHelpPaths === undefined ? null : (
                      <LandingLink
                        href={landingHelpPaths[language]}
                        className={cn(
                          buttonVariants({ variant: "secondary", size: "lg" }),
                          "h-12 rounded-full px-6 text-base font-semibold has-data-[icon=inline-start]:pl-5"
                        )}
                      >
                        <SearchIcon
                          aria-hidden="true"
                          data-icon="inline-start"
                        />
                        {t("landing.help.search.label")}
                      </LandingLink>
                    )}
                  </div>
                </div>
                <Receipt language={language} />
              </div>
            </LandingShell>
          </div>
        )
      })}
    </>
  )
}
