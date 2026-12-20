import {
  type KeypadTile,
  type KeypadTileRef,
  keypadTileKey,
  keypadTileRef,
} from "@payky/core/modules/catalog-item/keypad-tile-utils"
import { decimalAmountToMinorUnits } from "@payky/core/modules/shared/money"
import {
  type FiatCurrency,
  NonNegativeInteger,
  PositiveInteger,
} from "@payky/core/modules/shared/schema"
import { useAtomValue, useStore } from "jotai"
import Check from "lucide-react-native/icons/check"
import { useState } from "react"
import { Pressable, ScrollView } from "react-native"
import { Text, XStack, YStack } from "tamagui"
import {
  keypadSaleLinesAtom,
  terminalAmountInputAtom,
  terminalAmountTypedAtom,
} from "../../atoms/terminal-amount.ts"
import { Icon } from "../../components/ui/icon.tsx"
import { useKeypadTileLabel } from "../../hooks/use-keypad-tiles.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { hapticButtonPress } from "../../platform/haptics.ts"
import { edge, fontSize, fontWeight, shape } from "../../theme/tokens.ts"
import { addKeypadSaleLine } from "./keypad-sale-lines.ts"

const keyGap = 8

/**
 * The tiles under home's keypad (payment/0041), unless it has none or one
 * custom tile: a tap makes the typed amount a line of that tile and clears it. Each key
 * shows its name, its rate where it has one, and its line's amount once it
 * has one. Up to three keys fill the row evenly (two
 * halves); more scroll. The keys are off until an amount above zero is
 * typed, so a tap never does nothing; while one is, they are rimmed in gold,
 * since Charge waits for a key (payment/0042). A key with a line is filled
 * and checked, so what the amount went to stays in sight. The amount itself is read when a key
 * is tapped (`useStore().get`) and the keys follow only whether one is
 * typed, so typing re-renders them only on the first digit and on clearing
 * (AGENTS.md); the lines re-render them too. A long press on a key edits
 * its tile (`onEdit`, the caller's sheet).
 */
export function KeypadTileKeys({
  currency,
  tiles,
  onEdit,
}: {
  readonly currency: FiatCurrency
  readonly tiles: ReadonlyArray<KeypadTile>
  readonly onEdit: (tile: KeypadTileRef) => void
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const store = useStore()
  const lines = useAtomValue(keypadSaleLinesAtom)
  const typed = useAtomValue(terminalAmountTypedAtom)
  const tileLabel = useKeypadTileLabel()
  const [rowWidth, setRowWidth] = useState(0)

  // Up to three keys share the row's width; more keep a third and scroll.
  const perRow = Math.min(tiles.length, 3)
  const keyWidth = (rowWidth - (perRow - 1) * keyGap) / perRow

  const add = (tile: KeypadTile) => {
    const typed = decimalAmountToMinorUnits({
      currency,
      value: store.get(terminalAmountInputAtom),
    })
    if (typed === null || typed <= 0) return
    hapticButtonPress()
    store.set(
      keypadSaleLinesAtom,
      addKeypadSaleLine(
        store.get(keypadSaleLinesAtom),
        tile,
        PositiveInteger(typed)
      )
    )
    store.set(terminalAmountInputAtom, "")
  }

  return (
    <YStack gap={8}>
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        fontWeight={fontWeight.semibold}
        color="muted-foreground"
        px={4}
      >
        {t("taxRatePrompt.keypad.title")}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        onLayout={(event) => setRowWidth(event.nativeEvent.layout.width)}
      >
        <XStack gap={keyGap}>
          {rowWidth === 0
            ? null
            : tiles.map((tile, index) => {
                const key = keypadTileKey(tile)
                const { name, rate } = tileLabel(tile)
                const line = lines.find(
                  (one) => keypadTileKey(one.tile) === key
                )
                const amount =
                  line === undefined
                    ? null
                    : formatMoney(
                        { value: NonNegativeInteger(line.amount), currency },
                        locale
                      )
                return (
                  /*
                   * React Native's Pressable rather than the kit's Button,
                   * whose disabled frame takes no touch, so a key is long
                   * pressed with no amount typed too; and on the web
                   * Tamagui calls `onLongPress` on every click (`TableTile`).
                   */
                  <Pressable
                    key={key}
                    role="button"
                    aria-disabled={!typed}
                    aria-label={[name, rate, amount]
                      .filter((part) => part !== null)
                      .join(", ")}
                    onPress={() => add(tile)}
                    onLongPress={() => onEdit(keypadTileRef(tile, index))}
                  >
                    {({ pressed }) => (
                      <YStack
                        w={keyWidth}
                        minH={60}
                        // The 2-wide rim takes a point of the padding, so
                        // the key keeps its size.
                        px={typed ? 13 : 14}
                        py={typed ? 7 : 8}
                        gap={2}
                        rounded={shape.control}
                        {...(typed
                          ? { borderWidth: 2, borderColor: "primary" }
                          : edge("control"))}
                        bg={
                          pressed && typed
                            ? "button-outline-pressed"
                            : line === undefined
                              ? "surface-raised"
                              : "tile-primary-10"
                        }
                        opacity={typed || line !== undefined ? 1 : 0.5}
                        cursor="web:pointer"
                      >
                        {line === undefined ? null : (
                          <YStack
                            position="absolute"
                            t={5}
                            r={5}
                            w={16}
                            h={16}
                            rounded={999}
                            bg="foreground"
                            items="center"
                            justify="center"
                          >
                            <Icon icon={Check} size={11} color="background" />
                          </YStack>
                        )}
                        <Text
                          numberOfLines={2}
                          fontSize={fontSize.xs}
                          lineHeight={fontSize.xs}
                          fontWeight={fontWeight.semibold}
                        >
                          {name}
                        </Text>
                        {/* A tile without a rate (a non-payer's) shows its
                            name only. */}
                        {rate === null && amount === null ? null : (
                          <Text
                            numberOfLines={1}
                            fontSize={fontSize.xs}
                            lineHeight={fontSize.xs}
                            color="muted-foreground"
                          >
                            {rate}
                            {amount === null ? null : (
                              <Text
                                fontSize={fontSize.xs}
                                lineHeight={fontSize.xs}
                                fontWeight={fontWeight.bold}
                                color="accent-text"
                              >
                                {rate === null ? amount : ` · ${amount}`}
                              </Text>
                            )}
                          </Text>
                        )}
                      </YStack>
                    )}
                  </Pressable>
                )
              })}
        </XStack>
      </ScrollView>
    </YStack>
  )
}
