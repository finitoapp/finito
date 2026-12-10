import { ExternalLinkIcon } from "lucide-react"
import { buttonVariants } from "@/components/ui/button.tsx"
import { type LandingT, landingCopy, landingT } from "@/core/landing-copy.ts"
import { CertificateTool } from "@/features/landing/landing-certificate-tool-loader.tsx"
import { bodyClassName, Eyebrow } from "@/features/landing/landing-parts.tsx"
import { LandingShell } from "@/features/landing/landing-shell.tsx"
import type { Language, TranslationKey } from "@/i18n/resources.ts"
import { cn } from "@/lib/utils.ts"

/** Where the MOJE daně portal signs a merchant in (CA EET's own link). */
const mojeDaneLoginUrl = "https://mojedane.gov.cz/pmd/home/prihlaseni-do-dis"

const certificateStepTitles = [
  "landing.certificate.file.title",
  "landing.certificate.qr.title",
  "landing.certificate.code.title",
] as const satisfies ReadonlyArray<TranslationKey>

const guideSteps = [
  "landing.certificate.guide.step1",
  "landing.certificate.guide.step2",
  "landing.certificate.guide.step3",
  "landing.certificate.guide.step4",
  "landing.certificate.guide.step5",
] as const satisfies ReadonlyArray<TranslationKey>

/** The tool's three steps, before the tool itself has loaded. */
function ToolOutline({ t }: { readonly t: LandingT }) {
  return (
    <ol className="flex flex-col gap-6">
      {certificateStepTitles.map((title, index) => (
        <li key={title} className="flex items-center gap-4">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted font-semibold text-muted-foreground">
            {index + 1}
          </span>
          <span className="text-lg font-semibold">{t(title)}</span>
        </li>
      ))}
    </ol>
  )
}

/** Copy with the portal's buttons, written `[[LABEL]]`, set as labels. */
function PortalText({ text }: { readonly text: string }) {
  return text.split(/\[\[(.+?)\]\]/u).map((part, index) =>
    index % 2 === 1 ? (
      <span
        // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one fixed string.
        key={index}
        className="rounded-md border border-border bg-background px-1.5 py-0.5 font-mono text-xs font-semibold box-decoration-clone"
      >
        {part}
      </span>
    ) : (
      part
    )
  )
}

function CertificateGuide({ t }: { readonly t: LandingT }) {
  return (
    <aside className="flex flex-col gap-5 rounded-3xl bg-muted/50 p-5 sm:p-8">
      <h2 className="text-xl font-bold tracking-tight">
        {t("landing.certificate.guide.title")}
      </h2>
      <ol className="flex flex-col gap-4">
        {guideSteps.map((step, index) => (
          <li key={step} className="flex gap-3 leading-relaxed">
            <span className="font-mono font-semibold text-(--landing-ink)">
              {index + 1}
            </span>
            <span className="text-pretty">
              <PortalText text={t(step)} />
            </span>
          </li>
        ))}
      </ol>
      <a
        href={mojeDaneLoginUrl}
        target="_blank"
        rel="noreferrer"
        className={cn(
          buttonVariants({ variant: "secondary" }),
          "h-11 rounded-full px-5 text-base font-semibold"
        )}
      >
        {t("landing.certificate.guide.open")}
        <ExternalLinkIcon aria-hidden="true" data-icon="inline-end" />
      </a>
      <p className="text-sm text-muted-foreground">
        {t("landing.certificate.guide.more")}
      </p>
    </aside>
  )
}

/**
 * Sends a cash-register certificate downloaded on a computer to the phone
 * (eet/0016), at finito.fit/eet, the address the app's EET setup names,
 * Finito's only. The server renders the page and its guide; the tool
 * mounts after hydration (`CertificateTool`).
 */
export function LandingCertificatePage({
  language,
}: {
  readonly language: Language
}) {
  const t = landingT(language)
  return (
    <LandingShell document="certificate" language={language}>
      <section className="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 lg:px-8 lg:pt-20 lg:pb-24">
        <div className="flex max-w-3xl flex-col gap-4">
          <Eyebrow>{t("landing.certificate.eyebrow")}</Eyebrow>
          <h1 className="text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
            {t("landing.certificate.title")}
          </h1>
          <p className={bodyClassName}>{t("landing.certificate.body")}</p>
        </div>
        <div className="mt-10 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="min-w-0 rounded-3xl bg-muted/50 p-5 sm:p-8">
            <CertificateTool
              copy={landingCopy(language, "landing.certificate.")}
              language={language}
              outline={<ToolOutline t={t} />}
            />
          </div>
          <CertificateGuide t={t} />
        </div>
      </section>
    </LandingShell>
  )
}
