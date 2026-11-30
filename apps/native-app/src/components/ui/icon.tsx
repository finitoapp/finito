import type { LucideIcon } from "lucide-react-native"
import { useAppColors } from "../../theme/app-colors.ts"
import type { ThemeColor } from "../../theme/themes.ts"

export interface IconProps {
  readonly icon: LucideIcon
  /** 20 by default, Linky's `md` icon (`sm` 16, `lg` 24, `xl` 40). */
  readonly size?: number
  /** Web's `currentColor`: pass the theme key of the surrounding text. */
  readonly color?: ThemeColor
  readonly strokeWidth?: number
}

/**
 * A lucide icon colored from the theme. Web uses `lucide-react` at the same
 * version, so an icon has the same name on both.
 *
 * Import each icon from its own module,
 * `import ArrowLeft from "lucide-react-native/icons/arrow-left"`, never from
 * the package root: Metro does not tree-shake, and the root pulls in all
 * ~1,900 icons (+2 MB of bytecode). Type-only imports of the root are fine.
 *
 * The color comes from `useAppColors`, a React context, not Tamagui's
 * `useTheme`: a tab kept mounted under React's `Activity` (navigation/0006)
 * misses Tamagui's theme change while hidden, and its icons kept the old
 * theme's color once shown again, beside labels that follow it through CSS
 * variables. A context change reaches a hidden tree too.
 */
export function Icon({
  icon: LucideComponent,
  size = 20,
  color = "color",
  strokeWidth = 2,
}: IconProps) {
  const colors = useAppColors()
  return (
    <LucideComponent
      size={size}
      color={colors[color]}
      strokeWidth={strokeWidth}
    />
  )
}
