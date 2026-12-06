import { Platform } from "react-native"
import { Text, XStack, YStack } from "tamagui"
import { control, fontWeight, shape } from "../theme/tokens.ts"
import {
  type PressFillColors,
  pressFillClause,
  useFastTransition,
} from "./ui/press-fill.tsx"

/**
 * The one way an amount is headlined, wherever a screen does it (the
 * keypad, the payment screen, a wallet's balance, a detail): the number
 * large and its unit beside it on the baseline, bold and muted, at a third
 * of the number's size, on the side the locale puts it ("120 Kč", "$5").
 * Linky's `Amount`; the two sizes keep that one ratio. Given `onPress`, the
 * whole figure is a button (a bitcoin amount switching its unit), its
 * fill fading on the kit's `fast` transition; a plain figure animates
 * nothing.
 */
const sizes = {
  /** The keypad. */
  xl: { number: "6xl", unit: "xl" },
  /** Everything else. */
  lg: { number: "4xl", unit: "xs" },
} as const

/** A pressable figure's fill under the finger. */
const figureFill = {
  rest: "transparent",
  pressed: "neutral-soft",
} as const satisfies PressFillColors

/**
 * The touch area a pressable figure adds above and below its `lg` number
 * (a 40 line): enough to reach a large control's height.
 */
/**
 * Whether the number may not fit its line at its size. Fitting costs a
 * redraw on every change, ~6.5 ms of a PAX A920Pro's frame per typed digit
 * at 6xl, which took most keypad frames past 16.7 ms. Six digits and their
 * separators fit a 320 dp wide screen at 6xl (60), so only a longer number
 * is fitted.
 */
const needsFitting = (number: string) => number.replace(/\D/gu, "").length > 6

const pressSlop = {
  top: (control.lg - 40) / 2,
  bottom: (control.lg - 40) / 2,
}

export function AmountFigure({
  number,
  unit,
  unitFirst = false,
  size = "lg",
  align = "center",
  label,
  onPress,
  pressLabel,
  testID,
}: {
  readonly number: string
  readonly unit: string
  readonly unitFirst?: boolean
  readonly size?: keyof typeof sizes
  readonly align?: "center" | "start"
  /** What a screen reader says: the whole amount. */
  readonly label: string
  readonly onPress?: () => void
  /** The press's name on web, as a tooltip. */
  readonly pressLabel?: string
  readonly testID?: string
}) {
  const unitText = (
    <Text
      fontSize={sizes[size].unit}
      lineHeight={sizes[size].unit}
      fontWeight={fontWeight.bold}
      color="muted-foreground"
    >
      {unit}
    </Text>
  )
  const pressable = onPress !== undefined
  const transition = useFastTransition()
  return (
    <YStack
      // Tamagui keeps a view's animated state for its whole mount, so the
      // transition a pressable figure takes must not come and go on the
      // same view: the payment screen switches between the two.
      key={pressable ? "press" : "plain"}
      items={align === "center" ? "center" : "flex-start"}
      self={align === "center" ? "stretch" : "flex-start"}
      gap={4}
      px={onPress === undefined ? 0 : 12}
      // A pressable figure reaches a large control's height through its
      // touch area, not its box, so it takes the same room as a plain one:
      // the payment screen switches between the two with the method, and a
      // taller box pushed the amount away from "Pay" and back.
      hitSlop={onPress === undefined ? undefined : pressSlop}
      justify="center"
      rounded={shape.control}
      bg={pressable ? pressFillClause(figureFill) : undefined}
      {...(pressable ? { transition } : {})}
      cursor={onPress === undefined ? undefined : "web:pointer"}
      accessible
      role={onPress === undefined ? "heading" : "button"}
      aria-label={label}
      {...(Platform.OS === "web" && pressLabel !== undefined
        ? { title: pressLabel }
        : {})}
      onPress={onPress}
      testID={testID}
    >
      <XStack
        items="baseline"
        justify={align === "center" ? "center" : "flex-start"}
        gap={size === "xl" ? 8 : 6}
        maxW="100%"
      >
        {unitFirst ? unitText : null}
        <Text
          fontSize={sizes[size].number}
          lineHeight={sizes[size].number}
          fontWeight={fontWeight.semibold}
          fontVariant={["tabular-nums"]}
          adjustsFontSizeToFit={needsFitting(number)}
          numberOfLines={1}
          shrink={1}
        >
          {number}
        </Text>
        {unitFirst ? null : unitText}
      </XStack>
    </YStack>
  )
}
