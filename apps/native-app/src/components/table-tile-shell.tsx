import Table2 from "lucide-react-native/icons/table-2"
import type { ReactNode } from "react"
import { type GetProps, Text, View, XStack } from "tamagui"
import { fontSize, fontWeight } from "../theme/tokens.ts"
import { Card } from "./ui/card.tsx"
import { Icon } from "./ui/icon.tsx"

/**
 * The visual shell of a table picker's tiles (the bill's and the
 * reservation's; home's grid draws its own, navigation/0016), web's
 * `TableTileShell` in
 * `apps/web-app/src/features/shared/table-tile.tsx`: occupancy is the whole
 * surface, so a free table stays bare and an occupied one is tinted, in the
 * info tone for one that needs a look (`attention`). Takes a plain
 * name/subtitle so no table row is needed.
 *
 * Tailwind mirrored: a `Card` with `h-full gap-3 p-4`; occupied `bg-primary/10
 * ring-primary/30`, attention `bg-info/10 ring-info/40`, free
 * `bg-transparent`; selected `ring-2 ring-primary`; the name `truncate
 * text-base font-semibold`, the subtitle `text-sm text-muted-foreground`,
 * the icon a muted `size-5` `Table2` at the top right.
 *
 * Both pickers draw it in a dialog's white sheet, so it takes the neutral
 * fill and the plain tints rather than a page tile's `tile*` keys.
 */
export function TableTileShell({
  name,
  subtitle,
  occupied,
  attention = false,
  selected = false,
  children,
  ...cardProps
}: Omit<GetProps<typeof Card>, "children"> & {
  /** Already translated or user-entered. */
  readonly name: string
  readonly subtitle?: string
  readonly occupied: boolean
  readonly attention?: boolean
  readonly selected?: boolean
  readonly children: ReactNode
}) {
  return (
    <Card
      // Grows to its row, never below its content: `flex={1}`'s zero basis
      // let a tile listing several bills clip its total.
      grow={1}
      minH={112}
      p={16}
      gap={12}
      // A chosen tile is the soft accent, an occupied one its tint, a free
      // one the neutral fill, each within the card's neutral edge.
      bg={
        selected
          ? "accent"
          : occupied
            ? attention
              ? "info-10"
              : "primary-10"
            : "neutral-soft"
      }
      {...cardProps}
    >
      <XStack items="flex-start" justify="space-between" gap={8}>
        <View shrink={1} minW={0}>
          <Text
            fontSize={fontSize.base}
            lineHeight={fontSize.base}
            fontWeight={fontWeight.semibold}
            numberOfLines={1}
          >
            {name}
          </Text>
          {subtitle === undefined ? null : (
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
            >
              {subtitle}
            </Text>
          )}
        </View>
        <Icon icon={Table2} size={20} color="muted-foreground" />
      </XStack>
      {children}
    </Card>
  )
}
