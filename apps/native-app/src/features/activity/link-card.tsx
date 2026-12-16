import type { Href } from "expo-router"
import type { LucideIcon } from "lucide-react-native"
import ChevronRight from "lucide-react-native/icons/chevron-right"
import { Text, View, XStack, YStack } from "tamagui"
import { Icon } from "../../components/ui/icon.tsx"
import { useFastTransition } from "../../components/ui/press-fill.tsx"
import { useOpenDetail } from "../../hooks/use-open-detail.ts"
import type { ThemeColor } from "../../theme/themes.ts"
import {
  edge,
  edgeWidth,
  fontSize,
  fontWeight,
  shape,
} from "../../theme/tokens.ts"

/** The icon tile's tones: money that came, a document, anything else. */
export type LinkCardTone = "success" | "warning" | "neutral"

const tileColors = {
  success: { bg: "success-10", color: "success" },
  warning: { bg: "warning-10", color: "warning" },
  neutral: { bg: "neutral-soft", color: "muted-foreground" },
} as const satisfies Record<
  LinkCardTone,
  { readonly bg: ThemeColor; readonly color: ThemeColor }
>

/**
 * One of a payment's links in its detail (navigation/0020): an icon on a
 * tinted tile, what it is over a muted line about it, opening it when it
 * has an `href`. What should be there and is not yet (`missing`) is a
 * dashed amber box instead of a card, and the block's head (`lead`) sits on
 * the neutral fill, on a phone and a wide window alike.
 */
export function LinkCard({
  icon,
  tone,
  title,
  subtitle,
  href,
  missing = false,
  lead = false,
}: {
  readonly icon: LucideIcon
  readonly tone: LinkCardTone
  /** Already translated. */
  readonly title: string
  readonly subtitle?: string | null
  readonly href?: Href
  readonly missing?: boolean
  /**
   * The block's head (the bill), on the neutral fill with no edge, its tile
   * on the card's white, as the mockup's: the cards under it hang off it.
   */
  readonly lead?: boolean
}) {
  const openDetail = useOpenDetail()
  const transition = useFastTransition()
  const tile = tileColors[missing ? "warning" : tone]
  const label =
    subtitle === undefined || subtitle === null
      ? title
      : `${title}, ${subtitle}`
  const text = (
    <YStack flex={1} minW={0} gap={2}>
      <Text
        numberOfLines={1}
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={fontWeight.semibold}
      >
        {title}
      </Text>
      {subtitle === undefined || subtitle === null ? null : (
        <Text
          numberOfLines={2}
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
        >
          {subtitle}
        </Text>
      )}
    </YStack>
  )
  const chevron =
    href === undefined ? null : (
      <Icon icon={ChevronRight} size={16} color="muted-foreground" />
    )
  return (
    <XStack
      gap={12}
      px={12}
      py={10}
      items="center"
      rounded={shape.control}
      {...(missing
        ? {
            bg: "warning-4",
            borderWidth: edgeWidth,
            borderStyle: "dashed" as const,
            borderColor: "warning-30",
          }
        : lead
          ? {
              bg:
                href === undefined
                  ? "neutral-soft"
                  : "neutral-soft hover:surface-raised press:surface-raised",
            }
          : {
              bg:
                href === undefined
                  ? "card"
                  : "card hover:button-outline-pressed press:button-outline-pressed",
              ...edge("block"),
            })}
      transition={href === undefined ? undefined : transition}
      cursor={href === undefined ? undefined : "web:pointer"}
      role={href === undefined ? undefined : "link"}
      aria-label={label}
      onPress={href === undefined ? undefined : () => openDetail(href)}
    >
      <View
        w={28}
        h={28}
        rounded={8}
        bg={lead && !missing ? "card" : tile.bg}
        items="center"
        justify="center"
      >
        <Icon icon={icon} size={16} color={tile.color} />
      </View>
      {text}
      {chevron}
    </XStack>
  )
}
