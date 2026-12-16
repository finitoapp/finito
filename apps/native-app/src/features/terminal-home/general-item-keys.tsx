import { decimalAmountToMinorUnits } from "@payky/core/modules/shared/money"
import {
  type FiatCurrency,
  NonNegativeInteger,
  PositiveInteger,
} from "@payky/core/modules/shared/schema"
import { offeredGeneralItems } from "@payky/core/modules/tax-document/tax-document-line-utils"
import { activeTaxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
import { taxRatePercentageToDecimalString } from "@payky/core/modules/tax-rate/tax-rate-utils"
import { router } from "expo-router"
import { useAtomValue, useStore } from "jotai"
import { useState } from "react"
import { ScrollView } from "react-native"
import { Text, XStack, YStack } from "tamagui"
import {
  keypadSaleLinesAtom,
  terminalAmountInputAtom,
  terminalAmountTypedAtom,
} from "../../atoms/terminal-amount.ts"
import { Button } from "../../components/ui/button.tsx"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { hapticButtonPress } from "../../platform/haptics.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import { addKeypadSaleLine } from "./keypad-sale-lines.ts"

const keyGap = 8

/**
 * The general items under home's keypad (payment/0040), for an account that
 * asks for VAT rates: a tap makes the typed amount a line of that item and
 * clears it. Each key shows its line's amount once it has one. Three keys
 * fill the row; more scroll. The keys are off until an amount above zero is
 * typed, so a tap never does nothing. The amount itself is read when a key
 * is tapped (`useStore().get`) and the keys follow only whether one is
 * typed, so typing re-renders them only on the first digit and on clearing
 * (AGENTS.md); the lines re-render them too.
 */
export function GeneralItemKeys({
  currency,
}: {
  readonly currency: FiatCurrency
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const store = useStore()
  const lines = useAtomValue(keypadSaleLinesAtom)
  const typed = useAtomValue(terminalAmountTypedAtom)
  const { data: taxRates } = useEvoluQuery(activeTaxRatesQuery)
  const [rowWidth, setRowWidth] = useState(0)
  const items = offeredGeneralItems(taxRates)

  if (items.length === 0)
    return (
      <YStack items="center" gap={4}>
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          color="muted-foreground"
          text="center"
        >
          {t("home.saleLines.noGeneralItems")}
        </Text>
        <Button
          variant="link"
          label={t("home.saleLines.setUpGeneralItems")}
          onPress={() => router.push("/settings/general-items")}
        />
      </YStack>
    )

  const keyWidth = (rowWidth - 2 * keyGap) / 3

  const add = (item: (typeof items)[number]) => {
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
        item,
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
            : items.map((item) => {
                const name =
                  item.key === undefined
                    ? item.name
                    : t(`taxRatePrompt.generalItem.${item.key}`)
                const rate = t("home.saleLines.rate", {
                  rate: taxRatePercentageToDecimalString(item.rate),
                })
                const line = lines.find(
                  (one) =>
                    one.name === item.name && one.taxRateId === item.taxRateId
                )
                const amount =
                  line === undefined
                    ? null
                    : formatMoney(
                        { value: NonNegativeInteger(line.amount), currency },
                        locale
                      )
                return (
                  <Button
                    key={`${item.taxRateId} ${item.name}`}
                    variant="secondary"
                    w={keyWidth}
                    minH={60}
                    justify="flex-start"
                    disabled={!typed}
                    aria-label={[name, rate, amount]
                      .filter((part) => part !== null)
                      .join(", ")}
                    onPress={() => add(item)}
                  >
                    <YStack flex={1} minW={0} gap={2}>
                      <Text
                        numberOfLines={2}
                        fontSize={fontSize.xs}
                        lineHeight={fontSize.xs}
                        fontWeight={fontWeight.semibold}
                      >
                        {name}
                      </Text>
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
                            {` · ${amount}`}
                          </Text>
                        )}
                      </Text>
                    </YStack>
                  </Button>
                )
              })}
        </XStack>
      </ScrollView>
    </YStack>
  )
}
