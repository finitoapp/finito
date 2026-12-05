import type { LucideIcon } from "lucide-react-native"
import type { ReactNode } from "react"
import { Text, View, XStack, YStack } from "tamagui"
import { fontSize, fontWeight, shape } from "../theme/tokens.ts"
import { Icon } from "./ui/icon.tsx"

/**
 * The parts a screen of grouped blocks is built from (design/0005): a
 * `Section` heads a block from outside it, a `ListGroupLabel` splits the rows
 * of one block into groups, a `RowTile` holds a row's icon. Native only: web
 * keeps its titles inside its cards.
 */

/**
 * A heading above a block (a `Card`, a `VerticalNav`, a `SettingsTileList`),
 * an optional control at the end of the heading's line, and an optional
 * footnote under the block: the heading `sm` semibold muted, the footnote
 * `xs` muted, both 4 in from the block's side, 8 from it. A screen stacks
 * sections in its own gap (`Screen`'s 24). Without a title or footnote it
 * draws its children alone.
 */
const isStrings = (value: unknown): value is ReadonlyArray<string> =>
  Array.isArray(value) && value.every((line) => typeof line === "string")

export function Section({
  title,
  action,
  footnote,
  children,
  shrink = false,
  testID,
}: {
  /** Already translated, in sentence case. */
  readonly title?: string
  /** A small control at the end of the heading's line (a link button). */
  readonly action?: ReactNode
  /** Already translated; a string is drawn `xs` muted, a node as is. */
  /** A line or several (each its own paragraph), or a node of its own. */
  readonly footnote?: ReactNode | ReadonlyArray<string>
  readonly children: ReactNode
  /** Shrink to the parent, so a block that scrolls inside keeps to the screen. */
  readonly shrink?: boolean
  readonly testID?: string
}) {
  const hasTitle = title !== undefined && title !== ""
  if (!hasTitle && footnote === undefined) return children
  return (
    <YStack gap={8} shrink={shrink ? 1 : undefined} minH={0} testID={testID}>
      {hasTitle ? (
        <XStack items="center" gap={8} px={4}>
          <Text
            role="heading"
            flex={1}
            minW={0}
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            fontWeight={fontWeight.semibold}
            color="muted-foreground"
          >
            {title}
          </Text>
          {action}
        </XStack>
      ) : null}
      {children}
      {typeof footnote === "string" || isStrings(footnote)
        ? [footnote].flat().map((line) => (
            <Text
              key={line}
              px={4}
              fontSize={fontSize.xs}
              lineHeight={fontSize.xs}
              color="muted-foreground"
            >
              {line}
            </Text>
          ))
        : footnote}
    </YStack>
  )
}

/**
 * A group's sub-heading inside a block of rows: `xs` bold muted, 16 in, 12
 * over and 4 under it. The block draws the rule above it (none when it comes
 * first) and none between it and its first row: pass it as a child of a
 * `SettingsTileList`, or give `VerticalNav` items a `group`.
 */
export function ListGroupLabel({ children }: { readonly children: string }) {
  return (
    <View px={16} pt={12} pb={4}>
      <Text
        role="heading"
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        fontWeight={fontWeight.bold}
        color="muted-foreground"
      >
        {children}
      </Text>
    </View>
  )
}

/** A `RowTile`'s fill and icon color: the gold's tint and ink, or the neutral fill and the text color. */
const tileTones = {
  accent: { bg: "primary-20", color: "accent-text" },
  neutral: { bg: "neutral-soft", color: "foreground" },
} as const

export type RowTileTone = keyof typeof tileTones

/**
 * A row's icon on a 40 tile, 12 round (`shape.control`): `accent` for what
 * the row is about, `neutral` for the rest. A `VerticalNavItem`'s `icon`,
 * or drawn by `SettingsTile` and `SwitchRow` through their `iconTile`.
 */
export function RowTile({
  icon,
  tone = "neutral",
}: {
  readonly icon: LucideIcon
  readonly tone?: RowTileTone
}) {
  const { bg, color } = tileTones[tone]
  return (
    <View
      w={40}
      h={40}
      shrink={0}
      rounded={shape.control}
      bg={bg}
      items="center"
      justify="center"
    >
      <Icon icon={icon} size={20} color={color} />
    </View>
  )
}

/** A row's leading icon: bare at 20, or on a `RowTile` of `tile`'s tone. */
export function RowIcon({
  icon,
  tile,
}: {
  readonly icon: LucideIcon | undefined
  readonly tile: RowTileTone | undefined
}) {
  if (icon === undefined) return null
  return tile === undefined ? (
    <Icon icon={icon} />
  ) : (
    <RowTile icon={icon} tone={tile} />
  )
}
