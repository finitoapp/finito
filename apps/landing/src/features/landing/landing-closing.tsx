import { landingCopy, landingT } from "@/core/landing-copy.ts"
import {
  apiBaseUrl,
  landingAppEntryUrl,
  landingInstallUrl,
  landingStartPaths,
  nativeWayIns,
} from "@/core/landing-site.ts"
import { LandingContactForm } from "@/features/landing/landing-contact-form.tsx"
import { Reveal } from "@/features/landing/landing-effects.tsx"
import { InstallOptions } from "@/features/landing/landing-install.tsx"
import { LandingLink } from "@/features/landing/landing-link.tsx"
import { Glow } from "@/features/landing/landing-parts.tsx"
import { LandingWaysIn } from "@/features/landing/landing-ways-in.tsx"
import type { Language } from "@/i18n/resources.ts"

/** "We'll help you": the one thing the page asks for, a way to reach the sender. */
function HelpYou({ language }: { readonly language: Language }) {
  const t = landingT(language)
  return (
    <article className="landing-beam grid gap-8 rounded-3xl p-6 shadow-sm sm:p-10 lg:grid-cols-[2fr_3fr] lg:gap-14">
      <div className="flex flex-col gap-4">
        <h2 className="text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
          {t("landing.closing.contact.title")}
        </h2>
        <p className="text-lg leading-relaxed text-pretty text-muted-foreground">
          {t("landing.closing.contact.body")}
        </p>
      </div>
      {/* The menu's #contact lands on the form itself, not on the heading above it. */}
      <div id="contact" className="scroll-mt-24">
        <LandingContactForm
          copy={landingCopy(language, "landing.contact.")}
          language={language}
          apiBaseUrl={apiBaseUrl}
        />
      </div>
    </article>
  )
}

/**
 * Every way in at once (landing/0032), in `language`: the home page's
 * download section and the help center's installation guide (landing/0018)
 * show them. By device where the app has an install guide, else as buttons.
 */
export function ServerWaysIn({
  language,
  className,
}: {
  readonly language: Language
  readonly className?: string
}) {
  const t = landingT(language)
  const installUrl = landingInstallUrl(language)
  return installUrl !== null ? (
    <InstallOptions language={language} installUrl={installUrl} />
  ) : (
    <LandingWaysIn
      language={language}
      className={className}
      native={nativeWayIns.map((option) => ({
        ...option,
        label: t(option.label),
      }))}
      web={{
        href: landingAppEntryUrl(language),
        label: t("landing.cta.startShort"),
      }}
    />
  )
}

/** Getting the app, as Linky's landing has it: the logo and every way in. */
function GetTheApp({ language }: { readonly language: Language }) {
  const t = landingT(language)
  return (
    <div className="relative isolate flex flex-col items-center gap-10 py-8 text-center sm:py-12">
      <Glow size="40%" top="30%" left="50%" />
      <img src="/landing/pwa-icon.svg" alt="" className="size-24 sm:size-32" />
      <h2 className="text-4xl font-extrabold tracking-tight text-balance sm:text-6xl">
        {t(
          landingInstallUrl(language) === null
            ? "landing.closing.get.title"
            : "landing.install.title"
        )}
      </h2>
      <ServerWaysIn language={language} className="justify-center" />
      {/* Finito's getting started goes on from here to the first payment (landing/0021). */}
      {landingStartPaths === undefined ? null : (
        <LandingLink
          href={landingStartPaths[language]}
          className="font-semibold text-(--landing-ink) hover:underline"
        >
          {t("landing.start.link")}
        </LandingLink>
      )}
    </div>
  )
}

/** Installing the app, the hero's "More options" lead here (landing/0032). */
export function LandingDownload({ language }: { readonly language: Language }) {
  return (
    <section
      id="download"
      className="mx-auto flex max-w-6xl scroll-mt-16 flex-col px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
    >
      <Reveal>
        <GetTheApp language={language} />
      </Reveal>
    </section>
  )
}

/** The home page's end, after the FAQ: the contact form. */
export function LandingClosing({ language }: { readonly language: Language }) {
  return (
    <section
      id="get-started"
      className="mx-auto flex max-w-6xl scroll-mt-16 flex-col gap-6 px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
    >
      <Reveal>
        <HelpYou language={language} />
      </Reveal>
    </section>
  )
}
