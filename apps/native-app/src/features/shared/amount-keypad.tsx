import {
  type AmountKeypadKey,
  amountKeypadKeys,
  applyAmountKey,
  formatAmountInputParts,
  getDecimalSeparator,
} from "@payky/app-shared/amount-entry"
import {
  decimalAmountToMinorUnits,
  minorUnitsToDecimalString,
} from "@payky/core/modules/shared/money"
import {
  type FiatCurrency,
  NonNegativeInteger,
} from "@payky/core/modules/shared/schema"
import { useFocusEffect } from "expo-router"
import { type PrimitiveAtom, useAtomValue, useSetAtom, useStore } from "jotai"
import { memo, type ReactNode, useCallback, useRef, useState } from "react"
import { Animated, StyleSheet } from "react-native"
import { Text, useTheme, XStack, YStack } from "tamagui"
import { AmountFigure } from "../../components/amount-figure.tsx"
import { replay } from "../../components/motion.ts"
import { underBarTitle } from "../../components/screen.tsx"
import { Button } from "../../components/ui/button.tsx"
import { useChangePulse } from "../../hooks/use-change-pulse.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { hapticButtonPress } from "../../platform/haptics.ts"
import { isReduceMotionEnabled } from "../../platform/reduce-motion.ts"
import { control, fontSize, fontWeight, radius } from "../../theme/tokens.ts"
import { useKeypadKeyboard } from "./use-keypad-keyboard.ts"

type AmountInputAtom = PrimitiveAtom<string>

/**
 * The amount the keypad stands at: the typed one, or `emptyAmount` while
 * nothing is typed; `null` when neither gives one.
 */
export const readKeypadAmount = ({
  amountInput,
  currency,
  emptyAmount,
}: {
  readonly amountInput: string
  readonly currency: FiatCurrency
  readonly emptyAmount: NonNegativeInteger | undefined
}): NonNegativeInteger | null => {
  if (amountInput === "" && emptyAmount !== undefined) return emptyAmount
  const amount = decimalAmountToMinorUnits({ currency, value: amountInput })
  return amount === null ? null : NonNegativeInteger(amount)
}

/** What the submit button says, and whether it is off, for an amount. */
export interface KeypadSubmit {
  readonly label: string
  readonly disabled: boolean
}

/**
 * What submitting `amountInput` would charge, and how the button says it:
 * the Charge button and a physical keyboard's Enter both go by it.
 */
export type DescribeKeypadInput = (
  amountInput: string
) => KeypadSubmit & { readonly amount: NonNegativeInteger | null }

/**
 * Resolves once a frame has passed since the call, so a state set before it
 * is on screen. A Charge that navigates (home with tips on pushes the tip
 * step) renders the next screen synchronously in the press handler, and
 * React committed the pending state together with it: on a PAX A920Pro the
 * button stayed as it was for about a second, the time the tip step took to
 * render (measured 2026-11-17, 934–1062 ms from touch to the pending frame).
 * Only the Charge button renders for `pending` (`Keys` and `AmountDisplay`
 * are memoized), so the frame it waits for is a cheap one.
 */
const afterNextFrame = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve())
    })
  })

/** The key bubble, read as `changePulseKeyframes` in `components/motion.ts`. */
const bubbleKeyframes = {
  inputRange: [0, 0.6, 1],
  opacity: [0.28, 0.16, 0],
  scale: [0.25, 1.15, 1.65],
  duration: 340,
  /** Web's `size-24`. */
  size: 96,
} as const

/**
 * Web's `AmountKeypad`: the typed amount, the keys and one submit button.
 * Home charges from it, holding the amount in `terminalAmountInputAtom` so
 * a half-typed amount survives leaving home; the custom tip step types its
 * tip into an atom of its own. The atom is passed down as a prop (AGENTS.md;
 * web's `AmountKeypad` has the measurement), so a key press re-renders only
 * the display and the submit button, not the keys.
 *
 * Drawn as web's `AmountKeypad`: the `header` (a spacer on home), the amount (the
 * `AmountFigure` every screen headlines with, at its largest), the 3-column grid of round ghost keys
 * (`text-3xl`, rows `gap-y-10` around keys that overlap by `-m-6`) and the
 * round Charge button (`h-14 rounded-full text-base font-bold`), filled
 * with the primary color where web outlines it,
 * spread over the height, with web's two motion effects: the amount
 * bounces when it changes and a key blooms a bubble where it is pressed.
 * Both run on RN `Animated` with the native driver, on plain
 * `Animated.View`s, as `ui/skeleton.tsx` explains, and neither runs under reduced motion. A physical keyboard
 * types too (`useKeypadKeyboard`), and its Enter charges as the
 * Charge button does, so the pending charge lives here, shared by both.
 *
 * A submit that leaves the screen says so (`onSubmit` resolves `true`), and
 * the button stays pending until the screen is focused again: reset at once,
 * it rendered the keypad a second time before the next screen could (on a
 * PAX A920Pro the tip step came ~450 ms later and the button looked idle
 * for ~0.8 s in between).
 *
 * The staff's tip step (payment/0036) stands at the order while nothing is
 * typed (`emptyAmount`), names its button after the amount
 * (`describeSubmit`) and says the tip under it (`belowAmount`). The tip's
 * keypads name the amount in the bar (`titleInBar`), so it stands right under
 * it at the size and height the payment screen then shows it (design/0022).
 */
export function AmountKeypad({
  amountInputAtom,
  currency,
  submitLabel,
  onSubmit,
  header,
  emptyAmount,
  describeSubmit,
  belowAmount,
  aboveSubmit,
  titleInBar = false,
  keyboardPaused = false,
}: {
  readonly amountInputAtom: AmountInputAtom
  readonly currency: FiatCurrency
  readonly submitLabel: string
  /** Resolves `true` when it left the screen (navigated), `false` when not. */
  readonly onSubmit: (amount: NonNegativeInteger) => Promise<boolean> | boolean
  /** Drawn above the amount; an empty spacer when left out. */
  readonly header?: ReactNode
  /** Shown, and submitted, while nothing is typed. */
  readonly emptyAmount?: NonNegativeInteger
  /** Overrides `submitLabel`, and can turn the button off, per amount. */
  readonly describeSubmit?: (amount: NonNegativeInteger) => KeypadSubmit
  /** Drawn under the amount. */
  readonly belowAmount?: ReactNode
  /** Drawn between the keys and the submit button. */
  readonly aboveSubmit?: ReactNode
  /** The screen's bar names the amount, which stands under it; no `header`. */
  readonly titleInBar?: boolean
  /**
   * While true a physical keyboard neither types nor charges: a sheet of the
   * screen's own is over the keypad.
   */
  readonly keyboardPaused?: boolean
}) {
  const [pending, setPending] = useState(false)
  // The ref closes the window before `pending` re-renders: a double tap
  // creates one payment (web's `AmountKeypad` does the same).
  const pendingRef = useRef(false)

  const settle = useCallback(() => {
    if (!pendingRef.current) return
    pendingRef.current = false
    setPending(false)
  }, [])
  // Back on this screen after a submit that left it.
  useFocusEffect(settle)

  const charge = async (minor: number) => {
    if (pendingRef.current) return
    pendingRef.current = true
    setPending(true)
    let left = false
    try {
      await afterNextFrame()
      left = await onSubmit(NonNegativeInteger(minor))
    } finally {
      if (!left) settle()
    }
  }
  const handleCharge = (minor: number) => void charge(minor)

  const describe: DescribeKeypadInput = (amountInput) => {
    const amount = readKeypadAmount({ amountInput, currency, emptyAmount })
    const submit =
      amount === null || describeSubmit === undefined
        ? { label: submitLabel, disabled: amount === null }
        : describeSubmit(amount)
    return { amount, ...submit }
  }

  useKeypadKeyboard({
    amountInputAtom,
    currency,
    pending,
    describe,
    onCharge: handleCharge,
    paused: keyboardPaused,
  })

  return (
    <YStack
      flex={1}
      justify="space-between"
      mt={titleInBar ? underBarTitle : 0}
    >
      {titleInBar ? null : (header ?? <YStack />)}
      <YStack gap={12}>
        <AmountDisplay
          amountInputAtom={amountInputAtom}
          currency={currency}
          emptyAmount={emptyAmount}
          size={titleInBar ? "lg" : "xl"}
        />
        {belowAmount}
      </YStack>
      <Keys amountInputAtom={amountInputAtom} currency={currency} />
      {aboveSubmit}
      <ChargeButton
        amountInputAtom={amountInputAtom}
        pending={pending}
        onCharge={handleCharge}
        describe={describe}
      />
    </YStack>
  )
}

const AmountDisplay = memo(function AmountDisplay({
  amountInputAtom,
  currency,
  emptyAmount,
  size,
}: {
  readonly amountInputAtom: AmountInputAtom
  readonly currency: FiatCurrency
  readonly emptyAmount: NonNegativeInteger | undefined
  readonly size: "lg" | "xl"
}) {
  const typed = useAtomValue(amountInputAtom)
  const locale = useLocale()
  const amountInput =
    typed === "" && emptyAmount !== undefined
      ? minorUnitsToDecimalString({ value: emptyAmount, currency })
      : typed
  const parts = formatAmountInputParts(amountInput, currency, locale)

  const pulse = useChangePulse(parts.text)

  // The one amount figure (`AmountFigure`). The transform
  // sits on a wrapper so `adjustsFontSizeToFit` measures the untransformed
  // text.
  return (
    <YStack items="center">
      <Animated.View style={[{ maxWidth: "100%" }, pulse]}>
        <AmountFigure
          size={size}
          number={parts.number}
          unit={parts.unit}
          unitFirst={parts.unitFirst}
          label={parts.text}
        />
      </Animated.View>
    </YStack>
  )
})

/**
 * Memoized, as `AmountDisplay` is: its props are an atom and a currency, so
 * the keypad's own renders (`pending`) pass it by. Twelve kit buttons cost
 * ~200 ms to render on a PAX A920Pro.
 */
const Keys = memo(function Keys({
  amountInputAtom,
  currency,
}: {
  readonly amountInputAtom: AmountInputAtom
  readonly currency: FiatCurrency
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const setAmountInput = useSetAtom(amountInputAtom)
  const decimalSeparator = getDecimalSeparator(locale)

  const label = (key: AmountKeypadKey) =>
    key === "."
      ? t("home.keypad.decimal")
      : key === "<"
        ? t("home.keypad.backspace")
        : key

  const rows = [0, 3, 6, 9].map((start) =>
    amountKeypadKeys.slice(start, start + 3)
  )

  return (
    <YStack gap={16}>
      {rows.map((row) => (
        <XStack key={row.join("")}>
          {row.map((key) => (
            <KeypadKey
              key={key}
              label={label(key)}
              onKey={() => {
                hapticButtonPress()
                setAmountInput((current) =>
                  applyAmountKey(current, key, currency)
                )
              }}
            >
              {key === "." ? decimalSeparator : key}
            </KeypadKey>
          ))}
        </XStack>
      ))}
    </YStack>
  )
})

const PRESS_IN_EXPIRES_MS = 5000

const styles = StyleSheet.create({
  bubble: {
    position: "absolute",
    top: "50%",
    left: "50%",
    width: bubbleKeyframes.size,
    height: bubbleKeyframes.size,
    marginTop: -bubbleKeyframes.size / 2,
    marginLeft: -bubbleKeyframes.size / 2,
    borderRadius: bubbleKeyframes.size / 2,
  },
})

/**
 * A key that types as the finger lands, as web's keypad does on
 * `pointerdown`, rather than on release: fast typing feels immediate. A
 * screen reader activates it without a touch, so `onPress` types only when
 * no `onPressIn` came just before it; a press the finger slid off of has
 * no `onPress`, and its stamp expires.
 * ponytail: holding a key past PRESS_IN_EXPIRES_MS types it again on release.
 *
 * The landing finger also blooms web's bubble (`bg-primary/20`, clipped by
 * the round key); the ghost press tint stays under it.
 */
function KeypadKey({
  label,
  children,
  onKey,
}: {
  readonly label: string
  readonly children: string
  readonly onKey: () => void
}) {
  const typedOnPressInAt = useRef<number | null>(null)
  const theme = useTheme()
  const [bubble] = useState(() => new Animated.Value(1))
  return (
    <Button
      variant="ghost"
      flex={1}
      h={60}
      rounded={radius.full}
      overflow="hidden"
      aria-label={label}
      onPressIn={() => {
        typedOnPressInAt.current = Date.now()
        if (!isReduceMotionEnabled()) {
          replay(bubble, bubbleKeyframes.duration)
        }
        onKey()
      }}
      onPress={() => {
        const at = typedOnPressInAt.current
        typedOnPressInAt.current = null
        if (at === null || Date.now() - at > PRESS_IN_EXPIRES_MS) onKey()
      }}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.bubble,
          {
            backgroundColor: theme.primary?.val,
            // Web's `/20` alpha folded into the animated opacity.
            opacity: bubble.interpolate({
              inputRange: bubbleKeyframes.inputRange,
              outputRange: bubbleKeyframes.opacity.map((o) => o * 0.2),
            }),
            transform: [
              {
                scale: bubble.interpolate({
                  inputRange: bubbleKeyframes.inputRange,
                  outputRange: bubbleKeyframes.scale,
                }),
              },
            ],
          },
        ]}
      />
      <Text fontSize={fontSize["3xl"]} lineHeight={fontSize["3xl"]}>
        {children}
      </Text>
    </Button>
  )
}

function ChargeButton({
  amountInputAtom,
  pending,
  onCharge,
  describe,
}: {
  readonly amountInputAtom: AmountInputAtom
  readonly pending: boolean
  readonly onCharge: (minor: number) => void
  readonly describe: DescribeKeypadInput
}) {
  const { label, disabled } = describe(useAtomValue(amountInputAtom))
  // The press reads the amount when it lands, so the button's element only
  // changes with its label or state: a typed digit no longer renders the
  // kit's Button again (~8 ms of a PAX A920Pro's ~66 ms of JS per key).
  const store = useStore()

  return (
    <Button
      variant="default"
      h={control.lg}
      rounded={radius.full}
      aria-label={label}
      pending={pending}
      disabled={disabled}
      onPress={() => {
        const submit = describe(store.get(amountInputAtom))
        if (submit.amount === null || submit.disabled) return
        hapticButtonPress()
        onCharge(submit.amount)
      }}
    >
      <Text
        fontSize={fontSize.base}
        lineHeight={fontSize.base}
        fontWeight={fontWeight.bold}
        color="primary-foreground"
      >
        {label}
      </Text>
    </Button>
  )
}
