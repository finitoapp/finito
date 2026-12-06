import type { LucideIcon } from "lucide-react-native"
import { Text, YStack } from "tamagui"
import { ListItemFrame } from "tamagui/unstyled"
import { control, fontSize, fontWeight, shape } from "../theme/tokens.ts"
import { RowIcon, type RowTileTone } from "./section.tsx"
import { useInSettingsTileList } from "./settings-tile.tsx"
import { pressFillClause, useFastTransition } from "./ui/press-fill.tsx"
import { Switch } from "./ui/switch.tsx"

/**
 * One settings row that is a label and a switch, at least `control.md` high: the main
 * bitcoin method, tips on or off, the VAT status. The switch trails; an
 * optional description sits under the label in `xs` muted text, and the label
 * column wraps beside the switch when either runs long. The label names the
 * switch for a screen reader and the e2e flows (`ui/switch` makes it the
 * testID). Native only: web draws the same as a horizontal `Field` around a
 * `Switch`.
 *
 * A Tamagui `ListItemFrame`: a press anywhere on the row flips the switch,
 * under the neutral fill on the kit's `fast` transition. The row itself is
 * not announced; the switch is.
 *
 * In a card's content its fill reaches 8 past the text. In a
 * `SettingsTileList` it is one of the list's rows (design/0005): at least
 * `control.lg` high, `px-3`, its fill reaching the card's sides, an optional icon or
 * `RowTile` leading it.
 */
export function SwitchRow({
  label,
  description,
  icon,
  iconTile,
  checked,
  disabled = false,
  onCheckedChange,
}: {
  /** Already translated. */
  readonly label: string
  /** Already translated; drawn under the label. */
  readonly description?: string
  /** Drawn at 20 before the label, or on a tile with `iconTile`. */
  readonly icon?: LucideIcon
  /** Draws `icon` on a 40 `RowTile` of this tone. */
  readonly iconTile?: RowTileTone
  readonly checked: boolean
  readonly disabled?: boolean
  readonly onCheckedChange: (checked: boolean) => void
}) {
  const transition = useFastTransition()
  const inList = useInSettingsTileList()
  return (
    <ListItemFrame
      gap={12}
      // In a card's content the fill reaches 8 past the text, which stays 4
      // in as before; in a list it reaches the card's sides.
      {...(inList
        ? { minH: control.lg, px: 12, py: 6, rounded: 0 }
        : { minH: control.md, px: 12, mx: -8, rounded: shape.control })}
      bg={
        disabled
          ? "transparent"
          : pressFillClause({ rest: "transparent", pressed: "neutral-soft" })
      }
      transition={transition}
      cursor={disabled ? undefined : "web:pointer"}
      onPress={disabled ? undefined : () => onCheckedChange(!checked)}
      role="none"
      accessible={false}
    >
      <RowIcon icon={icon} tile={iconTile} />
      <YStack flex={1} minW={0} gap={4}>
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.semibold}
        >
          {label}
        </Text>
        {description === undefined ? null : (
          <Text
            fontSize={fontSize.xs}
            lineHeight={fontSize.xs}
            color="muted-foreground"
          >
            {description}
          </Text>
        )}
      </YStack>
      <Switch
        checked={checked}
        disabled={disabled}
        aria-label={label}
        onCheckedChange={onCheckedChange}
      />
    </ListItemFrame>
  )
}
