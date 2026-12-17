import type { LucideIcon } from "lucide-react-native"
import {
  Children,
  createContext,
  isValidElement,
  type ReactNode,
  useContext,
} from "react"
import { Text, View, XStack, YStack } from "tamagui"
import {
  control,
  fontSize,
  fontWeight,
  rowRule,
  shape,
} from "../theme/tokens.ts"
import { ListGroupLabel, RowIcon, type RowTileTone } from "./section.tsx"
import { pressFillClause, useFastTransition } from "./ui/press-fill.tsx"
import { VerticalNavShell } from "./vertical-nav.tsx"

export interface SettingsTileProps {
  /** Drawn at 20, as a `VerticalNavRow`'s icon, or on a tile with `iconTile`. */
  readonly icon?: LucideIcon
  /** Draws `icon` on a 40 `RowTile` of this tone (design/0005). */
  readonly iconTile?: RowTileTone
  /** A string is drawn `sm` semibold; a node (a status line, a URL) as is. */
  readonly title: ReactNode
  /** A string is drawn `xs` muted under the title; a node as is. */
  readonly description?: ReactNode
  /** The row's control: a switch, a badge, a labelled ghost `sm` remove. */
  readonly trailing?: ReactNode
  /** A body under the title and description, e.g. a row of actions or an editor. */
  readonly children?: ReactNode
  /**
   * A press anywhere on the row, as a `SwitchRow` flips its switch: focuses
   * the field the row edits. The row fills while pressed.
   */
  readonly onPress?: () => void
  readonly testID?: string
}

/**
 * One editable row of a settings list, where a `VerticalNavRow` is for a
 * row that navigates or only reads: a device, a Fio token, a transport, a
 * tip preset. The icon (bare, or on a `RowTile`), the title over its
 * description and any custom body, and the trailing control, at least `control.lg`
 * high. In a `SettingsTileList` it is a row of the list's card, `px-4` on the
 * card's fill; alone, a `neutral-soft` fill 12 round (`shape.control`),
 * `px-3`. Native only: web has no counterpart file.
 */

/** True inside a `SettingsTileList`, whose card draws the rows' fill and rules. */
const GroupedContext = createContext(false)

/** Whether a row sits in a `SettingsTileList`'s card, for `SwitchRow`. */
export const useInSettingsTileList = () => useContext(GroupedContext)

export function SettingsTile({
  icon,
  iconTile,
  title,
  description,
  trailing,
  children,
  onPress,
  testID,
}: SettingsTileProps) {
  const grouped = useContext(GroupedContext)
  const transition = useFastTransition()
  const rest = grouped ? "transparent" : "neutral-soft"
  return (
    <XStack
      items="center"
      gap={12}
      minH={control.lg}
      px={12}
      py={6}
      rounded={grouped ? 0 : shape.control}
      testID={testID}
      {...(onPress === undefined
        ? { bg: rest }
        : {
            bg: pressFillClause({
              rest,
              pressed: grouped ? "neutral-soft" : "surface-raised",
            }),
            transition,
            cursor: "web:pointer",
            onPress,
          })}
    >
      <RowIcon icon={icon} tile={iconTile} />
      <YStack flex={1} minW={0} gap={4}>
        {typeof title === "string" ? (
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            fontWeight={fontWeight.semibold}
          >
            {title}
          </Text>
        ) : (
          title
        )}
        {typeof description === "string" ? (
          <Text
            fontSize={fontSize.xs}
            lineHeight={fontSize.xs}
            color="muted-foreground"
          >
            {description}
          </Text>
        ) : (
          description
        )}
        {children}
      </YStack>
      {trailing === undefined ? null : (
        <XStack shrink={0} items="center" gap={8}>
          {trailing}
        </XStack>
      )}
    </XStack>
  )
}

const isGroupLabel = (child: ReactNode) =>
  isValidElement(child) && child.type === ListGroupLabel

/**
 * Rows as one card (design/0005): the list's shell (`VerticalNavShell`, the
 * block edge), the rows split by hairline rules (`tokens.ts`'s `rowRule`).
 * Its rows are `SettingsTile`s, `SwitchRow`s and `ListGroupLabel`s: no rule
 * above the first child or between a label and its first row. Each child sits
 * in a view of its own, so a row drawn by another component (a device row)
 * takes its rule as well. Put its title in a `Section` above it.
 */
export function SettingsTileList({
  children,
  testID,
}: {
  readonly children: ReactNode
  readonly testID?: string
}) {
  const rows = Children.toArray(children)
  return (
    <GroupedContext value={true}>
      <VerticalNavShell testID={testID}>
        {rows.map((child, index) => (
          // `toArray` keys every child, so a reordered list keeps its rows.
          <View
            key={isValidElement(child) ? child.key : null}
            {...rowRule(index === 0 || isGroupLabel(rows[index - 1]))}
          >
            {child}
          </View>
        ))}
      </VerticalNavShell>
    </GroupedContext>
  )
}
