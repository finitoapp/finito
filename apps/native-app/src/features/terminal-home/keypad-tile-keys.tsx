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
} from "@payky/core/modules/shared/schema"
import { useAtomValue, useStore } from "jotai"
import X from "lucide-react-native/icons/x"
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
import { keypadKeys, tapKeypadKey } from "./keypad-sale-lines.ts"

const keyGap = 8

/**
 * The tiles under home's keypad (payment/0041), unless it has none or one
 * custom tile: a tap makes the typed amount a line of that tile and clears
 * it, and with nothing typed deletes the tile's line (payment/0045). Each key
 * shows its name, its rate where it has one, and its line's amount once it
 * has one. Up to three keys fill the row evenly (two
 * halves); more scroll. A key without a line is off until an amount above
 * zero is typed, so a tap never does nothing; while one is, the keys are
 * rimmed in gold, since Charge waits for a key (payment/0042). A key with a
 * line is filled, so what the amount went to stays in sight, and has a small
 * cross while a tap would delete it; a line whose
 * tile the keypad no longer has keeps a key too (`keypadKeys`). The amount itself is read when a key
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
  const keys = keypadKeys(tiles, lines)
  const perRow = Math.min(keys.length, 3)
  const keyWidth = (rowWidth - (perRow - 1) * keyGap) / perRow

  const tap = (tile: KeypadTile, offered: boolean) => {
    const amount =
      decimalAmountToMinorUnits({
        currency,
        value: store.get(terminalAmountInputAtom),
      }) ?? 0
    const before = store.get(keypadSaleLinesAtom)
    const after = tapKeypadKey({ lines: before, tile, offered, typed: amount })
    // No line to delete, or a tile that takes no amount any more.
    if (after === before || (amount <= 0 && after.length === before.length))
      return
    hapticButtonPress()
    store.set(keypadSaleLinesAtom, after)
    store.set(terminalAmountInputAtom, "")
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      // A ScrollView grows by default, which would take the height the
      // keypad spreads between its parts.
      style={{ flexGrow: 0 }}
      onLayout={(event) => setRowWidth(event.nativeEvent.layout.width)}
    >
      <XStack gap={keyGap}>
        {rowWidth === 0
          ? null
          : keys.map(({ tile, offered }, index) => {
              const key = keypadTileKey(tile)
              const { name, rate } = tileLabel(tile)
              const line = lines.find((one) => keypadTileKey(one.tile) === key)
              const amount =
                line === undefined
                  ? null
                  : formatMoney(
                      { value: NonNegativeInteger(line.amount), currency },
                      locale
                    )
              const takesAmount = typed && offered
              const removes = !typed && line !== undefined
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
                  aria-disabled={!takesAmount && !removes}
                  aria-label={[name, rate, amount]
                    .filter((part) => part !== null)
                    .join(", ")}
                  accessibilityHint={
                    removes ? t("home.saleLines.remove", { name }) : undefined
                  }
                  onPress={() => tap(tile, offered)}
                  onLongPress={
                    offered
                      ? () => onEdit(keypadTileRef(tile, index))
                      : undefined
                  }
                >
                  {({ pressed }) => (
                    <YStack
                      w={keyWidth}
                      minH={60}
                      // The 2-wide rim takes a point of the padding, so
                      // the key keeps its size.
                      px={takesAmount ? 13 : 14}
                      py={takesAmount ? 7 : 8}
                      gap={2}
                      rounded={shape.control}
                      {...(takesAmount
                        ? { borderWidth: 2, borderColor: "primary" }
                        : edge("control"))}
                      bg={
                        pressed && (takesAmount || removes)
                          ? "button-outline-pressed"
                          : line === undefined
                            ? "surface-raised"
                            : "tile-primary-10"
                      }
                      opacity={takesAmount || line !== undefined ? 1 : 0.5}
                      cursor="web:pointer"
                    >
                      {removes ? (
                        // Only while a tap deletes the line: with an amount typed it adds.
                        <YStack position="absolute" t={6} r={6}>
                          <Icon icon={X} size={12} color="muted-foreground" />
                        </YStack>
                      ) : null}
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
  )
}
