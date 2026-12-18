import { Menu } from "@base-ui/react/menu"
import {
  Check,
  Languages,
  type LucideIcon,
  Monitor,
  Moon,
  Sun,
} from "lucide-react"
import type { ReactNode } from "react"
import appIcon from "./assets/app-icon.png"
import {
  appName,
  currentLanguage,
  type Language,
  languageNames,
  languages,
  setLanguage,
  t,
} from "./i18n.ts"
import { nextTheme, switchTheme, type Theme, useTheme } from "./use-theme.ts"

/** The page's frame: Finito's mark over one narrow column. */
export function Page({ children }: { readonly children: ReactNode }) {
  return (
    <div className="page">
      <main className="column">
        <div className="brand-bar">
          <img src={appIcon} alt="" width={24} height={24} />
          <span>{appName}</span>
          <span className="muted">{t("header.title")}</span>
          <LanguageMenu />
          <ThemeToggle />
        </div>
        {children}
      </main>
    </div>
  )
}

const themeIcons = {
  system: Monitor,
  light: Sun,
  dark: Moon,
} satisfies Record<Theme, LucideIcon>

const themeLabelKeys = {
  system: "theme.system",
  light: "theme.light",
  dark: "theme.dark",
} as const satisfies Record<Theme, string>

/**
 * The language, as the landing's language menu offers it: a menu of the
 * languages under the icon, the current one checked.
 */
function LanguageMenu() {
  const language = currentLanguage()
  const label = `${t("language.label")}: ${languageNames[language]}`
  return (
    <Menu.Root>
      <Menu.Trigger
        className="icon-button language-menu"
        aria-label={label}
        title={label}
      >
        <Languages size={18} aria-hidden />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className="menu-positioner" align="end" sideOffset={4}>
          <Menu.Popup className="menu-popup">
            <Menu.RadioGroup
              value={language}
              onValueChange={(value: Language) => setLanguage(value)}
            >
              {languages.map((value) => (
                <Menu.RadioItem
                  key={value}
                  value={value}
                  className="menu-item"
                  closeOnClick
                >
                  {languageNames[value]}
                  <Menu.RadioItemIndicator className="menu-item-check">
                    <Check size={16} aria-hidden />
                  </Menu.RadioItemIndicator>
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}

/** The appearance, round Auto, light and dark, as on the landing. */
function ThemeToggle() {
  const [theme, setTheme] = useTheme()
  const Icon = themeIcons[theme]
  const label = `${t("theme.label")}: ${t(themeLabelKeys[theme])}`
  return (
    <button
      type="button"
      className="icon-button theme-toggle"
      aria-label={label}
      title={label}
      onClick={(event) =>
        switchTheme(event.currentTarget, () => setTheme(nextTheme[theme]))
      }
    >
      <Icon size={18} aria-hidden />
    </button>
  )
}

/** A whole-page state: a round icon, a title and a line under it. */
export function StateMessage({
  icon: Icon,
  title,
  lead,
  near = false,
  children,
}: {
  readonly icon: LucideIcon
  readonly title: string
  readonly lead: string
  /** Closer to the top, for a state with more below it. */
  readonly near?: boolean
  readonly children?: ReactNode
}) {
  return (
    <div className={near ? "state near" : "state"}>
      <div className="round-icon large">
        <Icon size={28} aria-hidden />
      </div>
      <h1 className="title-state">{title}</h1>
      <p className="text muted lead">{lead}</p>
      {children}
    </div>
  )
}

export function CodeBox({
  label,
  code,
}: {
  readonly label: string
  readonly code: string
}) {
  return (
    <div className="code-box">
      <span className="tiny muted">{label}</span>
      <code>{code}</code>
    </div>
  )
}

export function BackHomeButton({ onPress }: { readonly onPress: () => void }) {
  return (
    <button type="button" className="button link" onClick={onPress}>
      {t("common.backHome")}
    </button>
  )
}

/** Leaves a receipt for the start page; the hash change re-renders the app. */
export const goHome = () => {
  window.location.hash = ""
}
