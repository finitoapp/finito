import {
  CircleHelpIcon,
  DownloadIcon,
  HouseIcon,
  type LucideIcon,
  MailIcon,
  PlayIcon,
  ReceiptTextIcon,
  RocketIcon,
} from "lucide-react"
import { buttonVariants } from "@/components/ui/button.tsx"
import { landingT } from "@/core/landing-copy.ts"
import {
  documentPaths,
  guideOf,
  type LandingDocument,
  landingRoute,
} from "@/core/landing-documents.ts"
import {
  landingAppEntryUrl,
  landingEetPaths,
  landingHelpPaths,
  landingInstallUrl,
  landingPaths,
  landingStartPaths,
  nativeWayIns,
} from "@/core/landing-site.ts"
import { nativeLinkProps } from "@/features/landing/install-device.ts"
import {
  type HeaderMenuLink,
  LanguageMenu,
  MobileMenu,
  ThemeToggle,
} from "@/features/landing/landing-header-menus.tsx"
import { LandingLink } from "@/features/landing/landing-link.tsx"
import { ForDevice } from "@/features/landing/landing-ways-in.tsx"
import type { Language, TranslationKey } from "@/i18n/resources.ts"
import { cn } from "@/lib/utils.ts"

interface MenuLink {
  readonly label: TranslationKey
  readonly icon: LucideIcon
  readonly href: string
  readonly active: boolean
}

/**
 * The header's menu: the home page, getting started on Finito's landing
 * (landing/0021), the EET page (landing/0006), the help center on Finito's
 * landing, active on its guides too (landing/0018), and the home page's
 * contact form, which only the home page carries (landing/0010). The page on
 * how the app works is linked from the footer (landing/0008). None is active
 * on the 404 page, which is no document and lists them too (landing/0024).
 */
export function menuLinks(
  document: LandingDocument | undefined,
  language: Language
): ReadonlyArray<MenuLink> {
  const help: ReadonlyArray<MenuLink> =
    landingHelpPaths === undefined
      ? []
      : [
          {
            label: "landing.menu.help",
            icon: CircleHelpIcon,
            href: landingHelpPaths[language],
            active:
              document === "help" ||
              (document !== undefined && guideOf(document) !== undefined),
          },
        ]
  const start: ReadonlyArray<MenuLink> =
    landingStartPaths === undefined
      ? []
      : [
          {
            label: "landing.menu.start",
            icon: RocketIcon,
            href: landingStartPaths[language],
            active: document === "start",
          },
        ]
  return [
    {
      label: "landing.menu.home",
      icon: HouseIcon,
      href: landingPaths[language],
      active: document === "home",
    },
    ...start,
    {
      label: "landing.menu.eet",
      icon: ReceiptTextIcon,
      href: landingEetPaths[language],
      active: document === "eet",
    },
    ...help,
    {
      label: "landing.menu.contact",
      icon: MailIcon,
      href: `${landingPaths[language]}#contact`,
      active: false,
    },
  ]
}

const iconButtonClassName = cn(
  buttonVariants({ variant: "ghost", size: "icon-lg" }),
  "rounded-full text-muted-foreground hover:text-foreground"
)

/**
 * The header's button, the way in for the visitor's device as the hero's is
 * (landing/0032): the store on Android, the app's install guide on an iPhone
 * and the download section on a computer, or the app itself on both where it
 * has no guide.
 */
function HeaderWayIn({ language }: { readonly language: Language }) {
  const t = landingT(language)
  const [recommended] = nativeWayIns
  const installUrl = landingInstallUrl(language)
  const className = cn(
    buttonVariants({ size: "lg" }),
    "mr-2 rounded-full px-4 font-semibold has-data-[icon=inline-start]:pl-3.5 max-sm:mr-0 max-sm:px-3 max-sm:has-data-[icon=inline-start]:pl-2.5"
  )
  const content = (
    <>
      <DownloadIcon aria-hidden="true" data-icon="inline-start" />
      {t(installUrl === null ? "landing.cta.download" : "landing.install.cta")}
    </>
  )
  // Plain links, the app is another document (landing/0003).
  const web =
    installUrl === null ? (
      <a href={landingAppEntryUrl(language)} className={className}>
        <PlayIcon aria-hidden="true" data-icon="inline-start" />
        {t("landing.cta.startShort")}
      </a>
    ) : (
      <a href={installUrl} className={className}>
        {content}
      </a>
    )
  return (
    <ForDevice
      nodes={{
        android:
          recommended === undefined ? (
            web
          ) : (
            <a {...nativeLinkProps(recommended)} className={className}>
              {content}
            </a>
          ),
        ios: web,
        pc:
          installUrl === null ? (
            web
          ) : (
            <LandingLink
              href={`${landingPaths[language]}#download`}
              className={className}
            >
              {content}
            </LandingLink>
          ),
      }}
    />
  )
}

/**
 * Brand and menu on the left; on the right the one action, the language and
 * the appearance. The menu's links sit in the bar on wide screens and behind
 * a menu button on narrow ones.
 */
export function LandingHeader({
  document,
  language,
}: {
  readonly document: LandingDocument | undefined
  readonly language: Language
}) {
  const t = landingT(language)
  const links = menuLinks(document, language)

  return (
    <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8 in-[.landing-wide]:max-w-7xl">
        <LandingLink
          href={landingPaths[language]}
          className="inline-flex shrink-0 items-center gap-2.5 text-lg font-bold tracking-tight"
          aria-label={t("app.name")}
        >
          <img src="/landing/pwa-icon.svg" alt="" className="size-8 shrink-0" />
          {/* The smallest phones need the room for the menu button. */}
          <span className="hidden min-[380px]:inline">{t("app.name")}</span>
        </LandingLink>

        <nav
          aria-label={t("landing.menu.label")}
          className="mr-auto ml-8 hidden items-center gap-1 md:flex"
        >
          {links.map((link) => (
            <LandingLink
              key={link.label}
              href={link.href}
              aria-current={link.active ? "page" : undefined}
              data-label={t(link.label)}
              // The hidden `after` copy reserves the bold label's width, so the
              // menu is as wide on every page. `before` is the active underline.
              className={cn(
                "relative inline-flex flex-col items-center px-3 py-2 text-sm font-medium text-muted-foreground transition-colors after:invisible after:h-0 after:overflow-hidden after:font-semibold after:content-[attr(data-label)] hover:text-foreground",
                link.active &&
                  "font-semibold text-foreground before:absolute before:inset-x-3 before:bottom-0.5 before:h-0.5 before:rounded-full before:bg-primary"
              )}
            >
              {t(link.label)}
            </LandingLink>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <HeaderWayIn language={language} />

          <MobileMenu
            label={t("landing.menu.label")}
            className={iconButtonClassName}
            links={links.map(
              (link): HeaderMenuLink => ({
                label: t(link.label),
                // Every menu link is one of the landing's documents.
                route: landingRoute(link.href) ?? link.href,
                active: link.active,
                icon: (
                  <link.icon
                    aria-hidden="true"
                    className={cn(
                      "text-muted-foreground",
                      link.active && "text-(--landing-ink)"
                    )}
                  />
                ),
              })
            )}
          />

          <LanguageMenu
            label={t("landing.language.label")}
            className={iconButtonClassName}
            language={language}
            paths={documentPaths(document ?? "home")}
          />

          <ThemeToggle
            className={iconButtonClassName}
            labels={{
              label: t("landing.theme.label"),
              system: t("settings.theme.system.title"),
              light: t("settings.theme.light.title"),
              dark: t("settings.theme.dark.title"),
            }}
          />
        </div>
      </div>
    </header>
  )
}
