"use client"

import { languageOptions } from "@payky/web-shared/language-options"
import {
  LanguagesIcon,
  type LucideIcon,
  MenuIcon,
  MonitorIcon,
  MoonIcon,
  SunIcon,
} from "lucide-react"
import type { ReactNode } from "react"
import { flushSync } from "react-dom"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.tsx"
import { RouteLink } from "@/features/landing/route-link.tsx"
import {
  type LandingTheme,
  useLandingTheme,
} from "@/features/landing/use-landing-theme.ts"
import type { Language } from "@/i18n/resources.ts"
import { cn } from "@/lib/utils.ts"

/*
 * The header's three menus, the islands of a header the server renders.
 * Each takes the few strings it shows.
 */

/** A menu link as the server resolved it: `route` for `RouteLink`. */
export interface HeaderMenuLink {
  readonly label: string
  readonly route: string
  readonly active: boolean
  readonly icon: ReactNode
}

/** The menu's links behind a button on narrow screens. */
export function MobileMenu({
  label,
  className,
  links,
}: {
  readonly label: string
  readonly className: string
  readonly links: ReadonlyArray<HeaderMenuLink>
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(className, "md:hidden")}
        aria-label={label}
        title={label}
      >
        <MenuIcon aria-hidden="true" />
      </DropdownMenuTrigger>
      {/* Portalled out of the page: `landing` brings its gold along. */}
      <DropdownMenuContent align="end" className="landing min-w-48">
        {links.map((link) => (
          <DropdownMenuItem
            key={link.route}
            className={cn(
              "gap-2.5 px-2.5 py-2",
              link.active && "font-semibold"
            )}
            render={
              <RouteLink
                href={link.route}
                aria-current={link.active ? "page" : undefined}
              />
            }
          >
            {link.icon}
            {link.label}
            {link.active ? (
              <span
                aria-hidden="true"
                className="ml-auto size-2 rounded-full bg-primary"
              />
            ) : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * The app's own reader of the remembered language, with the zod codec it
 * stores it through: loaded when the language menu opens, so no landing page
 * carries it from the start.
 */
const loadLandingRedirect = () => import("@payky/web-shared/landing-redirect")

/**
 * Moves to the page's address in another language and remembers the choice
 * for the app's own redirect (landing/0002). `paths` are the page's full
 * addresses, a document load apart: each language has its own root layout.
 */
export function LanguageMenu({
  label,
  className,
  language,
  paths,
}: {
  readonly label: string
  readonly className: string
  readonly language: Language
  readonly paths: Readonly<Record<Language, string>>
}) {
  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (open) void loadLandingRedirect()
      }}
    >
      <DropdownMenuTrigger
        className={className}
        aria-label={label}
        title={label}
      >
        <LanguagesIcon aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuRadioGroup
          value={language}
          onValueChange={async (value) => {
            const next = value as Language
            try {
              const { rememberLandingLanguage } = await loadLandingRedirect()
              rememberLandingLanguage(next)
            } catch {
              // Its chunk did not load (offline, a newer deployment): the
              // page still moves, only the app's redirect does not know.
            }
            window.location.assign(paths[next])
          }}
        >
          {languageOptions.map((option) => (
            <DropdownMenuRadioItem
              key={option.value}
              value={option.value}
              className="py-1.5"
            >
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const themeIcons = {
  system: MonitorIcon,
  light: SunIcon,
  dark: MoonIcon,
} satisfies Record<LandingTheme, LucideIcon>

/** Auto, light, dark, and round again, as the app's own setting does. */
const nextTheme = {
  system: "light",
  light: "dark",
  dark: "system",
} satisfies Record<LandingTheme, LandingTheme>

/**
 * Applies a theme change as a circle growing out of `origin` (landing.css),
 * or at once where View Transitions are missing or motion is reduced.
 */
function switchTheme(origin: Element, apply: () => void) {
  if (
    typeof document.startViewTransition !== "function" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    apply()
    return
  }
  const rect = origin.getBoundingClientRect()
  const x = rect.left + rect.width / 2
  const y = rect.top + rect.height / 2
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  )
  const root = document.documentElement.style
  root.setProperty("--landing-theme-x", `${x}px`)
  root.setProperty("--landing-theme-y", `${y}px`)
  root.setProperty("--landing-theme-r", `${radius}px`)
  // Synchronous, so the `dark` class is on before the new snapshot is taken.
  document.startViewTransition(() => flushSync(apply))
}

/** The appearance, round the three; `labels` name the setting and each. */
export function ThemeToggle({
  className,
  labels,
}: {
  readonly className: string
  readonly labels: Readonly<Record<LandingTheme | "label", string>>
}) {
  const [theme, setTheme] = useLandingTheme()
  const ThemeIcon = themeIcons[theme]
  const themeLabel = `${labels.label}: ${labels[theme]}`
  return (
    <button
      type="button"
      className={className}
      aria-label={themeLabel}
      title={themeLabel}
      onClick={(event) =>
        switchTheme(event.currentTarget, () => setTheme(nextTheme[theme]))
      }
    >
      <ThemeIcon aria-hidden="true" />
    </button>
  )
}
