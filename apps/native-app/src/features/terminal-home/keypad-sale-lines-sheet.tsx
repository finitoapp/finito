import { keypadTileKey } from "@payky/core/modules/catalog-item/keypad-tile-utils"
import {
  type FiatCurrency,
  NonNegativeInteger,
} from "@payky/core/modules/shared/schema"
import { activeTaxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
import type { TaxRatePercentage } from "@payky/core/modules/tax-rate/tax-rate-types"
import { taxRatePercentageToDecimalString } from "@payky/core/modules/tax-rate/tax-rate-utils"
import { useAtom } from "jotai"
import Trash2 from "lucide-react-native/icons/trash-2"
import { Text, XStack, YStack } from "tamagui"
import { keypadSaleLinesAtom } from "../../atoms/terminal-amount.ts"
import { Button } from "../../components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog.tsx"
import { Separator } from "../../components/ui/separator.tsx"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useKeypadTileLabel } from "../../hooks/use-keypad-tiles.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import {
  keypadSaleLinesTotal,
  removeKeypadSaleLine,
  totalsPerRate,
} from "./keypad-sale-lines.ts"

/**
 * The keypad sale's lines (A3): each with a button that deletes it, what
 * they sold at each rate, the total, and deleting them all.
 */
export function KeypadSaleLinesSheet({
  open,
  onOpenChange,
  currency,
}: {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly currency: FiatCurrency
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const [lines, setLines] = useAtom(keypadSaleLinesAtom)
  const { data: taxRates } = useEvoluQuery(activeTaxRatesQuery)
  const money = (value: number) =>
    formatMoney({ value: NonNegativeInteger(value), currency }, locale)
  const rateOf = (rate: TaxRatePercentage) =>
    t("home.saleLines.rate", {
      rate: taxRatePercentageToDecimalString(rate),
    })
  // A line is named as its key was, a built-in tile in the app's language.
  const tileLabel = useKeypadTileLabel()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={t("dialog.close")}>
        <DialogHeader>
          <DialogTitle>{t("home.saleLines.title")}</DialogTitle>
        </DialogHeader>
        <YStack>
          {lines.map((line) => {
            const { name, percentage } = tileLabel(line.tile)
            return (
              <XStack
                key={keypadTileKey(line.tile)}
                items="center"
                gap={8}
                py={8}
              >
                <YStack flex={1} minW={0} gap={2}>
                  <Text
                    numberOfLines={1}
                    fontSize={fontSize.sm}
                    lineHeight={fontSize.sm}
                    fontWeight={fontWeight.medium}
                  >
                    {name}
                  </Text>
                  {percentage === null ? null : (
                    <Text
                      fontSize={fontSize.xs}
                      lineHeight={fontSize.xs}
                      color="muted-foreground"
                    >
                      {t("home.saleLines.vatRate", {
                        rate: rateOf(percentage),
                      })}
                    </Text>
                  )}
                </YStack>
                <Text
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                  fontWeight={fontWeight.semibold}
                >
                  {money(line.amount)}
                </Text>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  iconStart={Trash2}
                  aria-label={t("home.saleLines.remove", { name })}
                  onPress={() => {
                    const left = removeKeypadSaleLine(lines, line.tile)
                    setLines(left)
                    if (left.length === 0) onOpenChange(false)
                  }}
                />
              </XStack>
            )
          })}
        </YStack>
        <Separator />
        <YStack gap={8}>
          {totalsPerRate(lines, taxRates).map((total) => (
            <XStack key={total.taxRateId} justify="space-between" gap={8}>
              <Text
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                color="muted-foreground"
              >
                {t("home.saleLines.ofWhichVat", { rate: rateOf(total.rate) })}
              </Text>
              <Text
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                color="muted-foreground"
              >
                {money(total.amount)}
              </Text>
            </XStack>
          ))}
          <XStack justify="space-between" gap={8}>
            <Text
              fontSize={fontSize.base}
              lineHeight={fontSize.base}
              fontWeight={fontWeight.bold}
            >
              {t("home.saleLines.total")}
            </Text>
            <Text
              fontSize={fontSize.base}
              lineHeight={fontSize.base}
              fontWeight={fontWeight.bold}
            >
              {money(keypadSaleLinesTotal(lines))}
            </Text>
          </XStack>
        </YStack>
        <DialogFooter>
          <Button
            size="lg"
            label={t("home.saleLines.done")}
            onPress={() => onOpenChange(false)}
          />
          <Button
            size="lg"
            variant="destructive"
            label={t("home.saleLines.removeAll")}
            onPress={() => {
              setLines([])
              onOpenChange(false)
            }}
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
