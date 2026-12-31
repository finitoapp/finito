import { numberFormat } from "@payky/app-shared/number-format"
import {
  calculatePercentageTipAmount,
  calculateTipPercentage,
} from "@payky/core/modules/payment/payment-tip-utils"
import {
  type FiatCurrency,
  NonNegativeInteger,
} from "@payky/core/modules/shared/schema"
import { Text, YStack } from "tamagui"
import { AmountFigure } from "../../components/amount-figure.tsx"
import { underBarTitle } from "../../components/screen.tsx"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../components/ui/toggle-group.tsx"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney, formatMoneyParts } from "../../lib/format-money.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"

/**
 * The customer's tip step under its header: the order total, then the
 * presets, one under another or in two columns past three, each a
 * percentage over what it adds or a fixed tip over its share of the order,
 * then the custom tip and no tip. The tip step draws it, and the tips
 * settings draw the same as their preview (payment/0036), so the preview
 * is what the customer then sees.
 */
export function TipChoices({
  amount,
  currency,
  fixedAmounts,
  percentages,
  disabled = false,
  titleInBar = false,
  onTip,
  onCustom,
}: {
  readonly amount: NonNegativeInteger
  readonly currency: FiatCurrency
  readonly fixedAmounts: ReadonlyArray<number>
  readonly percentages: ReadonlyArray<number>
  readonly disabled?: boolean
  /** The screen's bar names the order total, so the amount stands alone. */
  readonly titleInBar?: boolean
  readonly onTip: (tipAmount: NonNegativeInteger) => void
  readonly onCustom: () => void
}) {
  const { t } = useTranslation()
  const locale = useLocale()

  const formatMinor = (value: number) =>
    formatMoney({ value: NonNegativeInteger(value), currency }, locale)
  const orderTotal = formatMoneyParts({ value: amount, currency }, locale)

  // A preset shows what it adds to the order, not the new total.
  const tipIncrease = (tipAmount: number) => `+${formatMinor(tipAmount)}`
  const percentageOptions = percentages.map((percentage) => {
    const tipAmount = calculatePercentageTipAmount({ amount, percentage })
    return {
      value: String(percentage),
      label: t("settings.tips.percentages.value", { value: percentage }),
      detail: tipIncrease(tipAmount),
      tipAmount,
    }
  })
  // A fixed tip, large, says its share of the order beneath.
  const percentFormat = numberFormat(locale, {
    maximumFractionDigits: 1,
  })
  const fixedOptions = fixedAmounts.map((fixed) => {
    const tipAmount = NonNegativeInteger(fixed)
    const share = calculateTipPercentage({ amount, tipAmount })
    return {
      value: String(fixed),
      label: tipIncrease(fixed),
      detail:
        share === null
          ? undefined
          : t("settings.tips.percentages.value", {
              value: percentFormat.format(share),
            }),
      tipAmount,
    }
  })
  // Up to three presets stand one under another; more take two columns.
  const presetColumns =
    percentageOptions.length + fixedOptions.length > 3 ? 2 : 1

  return (
    <>
      <YStack items="center" gap={8} mt={titleInBar ? underBarTitle : 0}>
        {titleInBar ? null : (
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            fontWeight={fontWeight.medium}
            color="muted-foreground"
          >
            {t("paymentTip.orderTotal")}
          </Text>
        )}
        <AmountFigure
          number={orderTotal.number}
          unit={orderTotal.unit}
          unitFirst={orderTotal.unitFirst}
          label={orderTotal.text}
        />
      </YStack>

      {/* Grows to fill the tip step, but keeps its own height in the
          preview, where a flex basis of 0 collapses it on the PWA. */}
      <YStack grow={1} justify="center" gap={16} py={16}>
        <Text text="center" fontWeight={fontWeight.semibold}>
          {t("paymentTip.title")}
        </Text>
        {/* One tap confirms a preset, as web: the group never holds a value. */}
        {[percentageOptions, fixedOptions].map((group) =>
          group.length === 0 ? null : (
            <ToggleGroup
              key={group === percentageOptions ? "percentages" : "fixed"}
              aria-label={t(
                group === percentageOptions
                  ? "paymentTip.percentages"
                  : "paymentTip.fixedAmounts"
              )}
              value={null}
              onValueChange={(value) => {
                const option = group.find(
                  (candidate) => candidate.value === value
                )
                if (option !== undefined) onTip(option.tipAmount)
              }}
              variant="outline"
              columns={presetColumns}
              spacing={3}
              disabled={disabled}
            >
              {group.map((option) => (
                <TipOption
                  key={option.value}
                  value={option.value}
                  label={option.label}
                  detail={option.detail}
                  prominent
                />
              ))}
            </ToggleGroup>
          )
        )}
        <ToggleGroup
          aria-label={t("paymentTip.title")}
          value={null}
          onValueChange={(value) =>
            value === "custom" ? onCustom() : onTip(NonNegativeInteger(0))
          }
          variant="outline"
          columns={2}
          spacing={3}
          disabled={disabled}
        >
          <TipOption
            value="custom"
            label={t("paymentTip.custom.label")}
            detail={t("paymentTip.custom.actionDescription")}
          />
          <TipOption
            value="none"
            label={t("paymentTip.none")}
            detail={tipIncrease(0)}
          />
        </ToggleGroup>
      </YStack>
    </>
  )
}

/**
 * Web's tip option. A preset is `prominent`: its percentage or amount large,
 * the other small beneath.
 */
function TipOption({
  value,
  label,
  detail,
  prominent = false,
}: {
  readonly value: string
  readonly label: string
  readonly detail?: string | undefined
  readonly prominent?: boolean
}) {
  return (
    <ToggleGroupItem
      value={value}
      aria-label={detail === undefined ? label : `${label} ${detail}`}
      flexDirection="column"
      h={prominent ? 88 : 72}
      gap={4}
      py={12}
    >
      <Text
        fontSize={prominent ? fontSize["3xl"] : fontSize.base}
        lineHeight={prominent ? fontSize["3xl"] : fontSize.base}
        fontWeight={prominent ? fontWeight.bold : fontWeight.semibold}
      >
        {label}
      </Text>
      {detail === undefined ? null : (
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          color="muted-foreground"
        >
          {detail}
        </Text>
      )}
    </ToggleGroupItem>
  )
}
