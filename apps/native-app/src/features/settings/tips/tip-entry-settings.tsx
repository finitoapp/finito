import type { AppSettingsRow } from "@payky/core/modules/app-settings/app-settings"
import { updateTipEntrySettings } from "@payky/core/modules/app-settings/app-settings-actions"
import {
  readTipEntrySettings,
  tipConfirmAbovePercentOptions,
} from "@payky/core/modules/app-settings/app-settings-tips"
import type { TipEntry } from "@payky/core/modules/app-settings/app-settings-types"
import { suggestRoundedTotals } from "@payky/core/modules/payment/payment-tip-utils"
import {
  currencyFractionDigits,
  minorUnitsToDecimalString,
} from "@payky/core/modules/shared/money"
import {
  type FiatCurrency,
  NonNegativeInteger,
} from "@payky/core/modules/shared/schema"
import type { LucideIcon } from "lucide-react-native"
import ArrowRight from "lucide-react-native/icons/arrow-right"
import ConciergeBell from "lucide-react-native/icons/concierge-bell"
import UserRound from "lucide-react-native/icons/user-round"
import { Text, View, XStack, YStack } from "tamagui"
import { SwitchRow } from "../../../components/switch-row.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldTitle,
} from "../../../components/ui/field.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import {
  RadioGroup,
  RadioGroupItem,
} from "../../../components/ui/radio-group.tsx"
import { Separator } from "../../../components/ui/separator.tsx"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../../components/ui/toggle-group.tsx"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { formatMoney } from "../../../lib/format-money.ts"
import { edge, fontSize, fontWeight, shape } from "../../../theme/tokens.ts"
import { TipChoices } from "../../shared/tip-choices.tsx"

/** `major` whole units of the currency, in minor units. */
const wholeUnits = (major: number, currency: FiatCurrency) =>
  NonNegativeInteger(major * 10 ** currencyFractionDigits[currency])

/** The order the examples on this screen tip on: 180 of the currency. */
const exampleOrder = (currency: FiatCurrency) => wholeUnits(180, currency)

const useFormatMinor = (currency: FiatCurrency) => {
  const locale = useLocale()
  return (value: number) =>
    formatMoney({ value: NonNegativeInteger(value), currency }, locale)
}

/** A small muted heading over a block, as the mockup's section labels. */
function SectionLabel({ children }: { readonly children: string }) {
  return (
    <Text
      px={4}
      fontSize={fontSize.sm}
      lineHeight={fontSize.sm}
      fontWeight={fontWeight.semibold}
      color="muted-foreground"
    >
      {children}
    </Text>
  )
}

/**
 * Who types the tip (payment/0036) as two choice cards side by side, and,
 * while the staff do, how it works on an example order and how they type:
 * rounded totals to tap and the share of the order above which a tip is
 * confirmed. Each control saves its own column the moment it is touched.
 */
export function TipEntrySettings({
  settings,
}: {
  readonly settings: Pick<
    AppSettingsRow,
    "fiatCurrency" | "tipEntry" | "tipRoundUpEnabled" | "tipConfirmAbovePercent"
  >
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const formatMinor = useFormatMinor(settings.fiatCurrency)
  const stored = readTipEntrySettings(settings)
  const save = (task: ReturnType<typeof updateTipEntrySettings>) =>
    runToast(async (run) => {
      await run.ok(task)
    })

  const entry = useInlineChoice<TipEntry>(stored.entry, (next) =>
    save(updateTipEntrySettings({ entry: next }))
  )
  const roundUp = useInlineChoice(stored.roundUpEnabled, (next) =>
    save(updateTipEntrySettings({ roundUpEnabled: next }))
  )
  const confirmAbove = useInlineChoice(
    String(stored.confirmAbovePercent),
    (next) =>
      save(
        updateTipEntrySettings({
          confirmAbovePercent: NonNegativeInteger(Number(next)),
        })
      )
  )

  const order = exampleOrder(settings.fiatCurrency)
  // "180", "make it 200": the total the staff type in the example.
  const said = wholeUnits(200, settings.fiatCurrency)
  const exampleTotals = suggestRoundedTotals({
    amount: order,
    currency: settings.fiatCurrency,
  })
  const entryOptions: ReadonlyArray<{
    readonly value: TipEntry
    readonly icon: LucideIcon
    readonly title: string
    readonly description: string
  }> = [
    {
      value: "customer",
      icon: UserRound,
      title: t("settings.tips.entry.customer.label"),
      description: t("settings.tips.entry.customer.description"),
    },
    {
      value: "staff",
      icon: ConciergeBell,
      title: t("settings.tips.entry.staff.label"),
      description: t("settings.tips.entry.staff.description"),
    },
  ]

  return (
    <YStack gap={20}>
      <YStack gap={10}>
        <SectionLabel>{t("settings.tips.entry.label")}</SectionLabel>
        <RadioGroup<TipEntry>
          aria-label={t("settings.tips.entry.label")}
          value={entry.value}
          disabled={entry.saving}
          onValueChange={(next) => void entry.choose(next)}
        >
          <XStack gap={12} items="stretch">
            {entryOptions.map((option) => (
              <YStack key={option.value} flex={1} flexBasis={0}>
                <FieldLabel>
                  {/* Grows with the card, so a shorter text stays at its top. */}
                  <Field
                    orientation="horizontal"
                    items="flex-start"
                    gap={8}
                    grow={1}
                  >
                    <FieldContent gap={8} py={4}>
                      <View
                        w={40}
                        h={40}
                        rounded={shape.pill}
                        bg="neutral-soft"
                        items="center"
                        justify="center"
                      >
                        <Icon icon={option.icon} />
                      </View>
                      <FieldTitle
                        fontSize={fontSize.base}
                        lineHeight={fontSize.base}
                        fontWeight={fontWeight.bold}
                      >
                        {option.title}
                      </FieldTitle>
                      <FieldDescription>{option.description}</FieldDescription>
                    </FieldContent>
                    <RadioGroupItem value={option.value} />
                  </Field>
                </FieldLabel>
              </YStack>
            ))}
          </XStack>
        </RadioGroup>
      </YStack>

      {entry.value === "staff" ? (
        <>
          <Card size="sm">
            <CardContent gap={12}>
              <SectionLabel>{t("settings.tips.staff.howItWorks")}</SectionLabel>
              <XStack items="center" gap={6}>
                <ExampleStep
                  label={t("settings.tips.staff.example.order")}
                  value={formatMinor(order)}
                />
                <Icon icon={ArrowRight} size={16} color="muted-foreground" />
                <ExampleStep
                  label={t("settings.tips.staff.example.said", {
                    amount: minorUnitsToDecimalString({
                      value: said,
                      currency: settings.fiatCurrency,
                    }),
                  })}
                  value={formatMinor(said)}
                />
                <Icon icon={ArrowRight} size={16} color="muted-foreground" />
                <ExampleStep
                  label={t("settings.tips.staff.example.tip")}
                  value={formatMinor(said - order)}
                  highlighted
                />
              </XStack>
              <Text
                fontSize={fontSize.xs}
                lineHeight={fontSize.xs}
                color="muted-foreground"
              >
                {t("settings.tips.staff.explanation")}
              </Text>
            </CardContent>
          </Card>

          <YStack gap={10}>
            <SectionLabel>{t("settings.tips.staff.section")}</SectionLabel>
            <Card size="sm">
              <CardContent gap={12}>
                <SwitchRow
                  label={t("settings.tips.staff.roundUp.label")}
                  description={t("settings.tips.staff.roundUp.description", {
                    totals: exampleTotals.map(formatMinor).join(", "),
                  })}
                  checked={roundUp.value}
                  disabled={roundUp.saving}
                  onCheckedChange={(next) => void roundUp.choose(next)}
                />
                <Separator />
                <Field>
                  <FieldTitle fontWeight={fontWeight.semibold}>
                    {t("settings.tips.staff.confirm.label")}
                  </FieldTitle>
                  <FieldDescription>
                    {t("settings.tips.staff.confirm.description")}
                  </FieldDescription>
                  <ToggleGroup
                    variant="outline"
                    spacing={0}
                    value={confirmAbove.value}
                    disabled={confirmAbove.saving}
                    onValueChange={(next) => void confirmAbove.choose(next)}
                    aria-label={t("settings.tips.staff.confirm.label")}
                  >
                    {tipConfirmAbovePercentOptions.map((percent) => (
                      <ToggleGroupItem
                        key={percent}
                        value={String(percent)}
                        flex={1}
                        // The kit's outline pick is a faint grey; the gold
                        // tint marks it, as on the payment's rounded totals.
                        {...(confirmAbove.value === String(percent)
                          ? { bg: "primary-15" }
                          : {})}
                      >
                        {percent === 0
                          ? t("settings.tips.staff.confirm.never")
                          : t("settings.tips.percentages.value", {
                              value: percent,
                            })}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </Field>
              </CardContent>
            </Card>
          </YStack>
        </>
      ) : null}
    </YStack>
  )
}

/** One step of the example: a small label over an amount. */
function ExampleStep({
  label,
  value,
  highlighted = false,
}: {
  readonly label: string
  readonly value: string
  readonly highlighted?: boolean
}) {
  return (
    <YStack
      flex={1}
      flexBasis={0}
      items="center"
      gap={2}
      py={6}
      rounded={shape.control}
      bg={highlighted ? "primary-15" : "transparent"}
    >
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        color="muted-foreground"
        numberOfLines={1}
      >
        {label}
      </Text>
      <Text
        fontSize={fontSize.base}
        lineHeight={fontSize.base}
        fontWeight={fontWeight.bold}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
    </YStack>
  )
}

/**
 * What the customer's tip step will show on an example order: the step's
 * own `TipChoices`, drawn on the page's background inside the card and
 * inert, so the preview cannot drift from the screen it shows.
 */
export function TipCustomerPreview({
  currency,
  percentages,
  fixedAmounts,
}: {
  readonly currency: FiatCurrency
  readonly percentages: ReadonlyArray<number>
  readonly fixedAmounts: ReadonlyArray<number>
}) {
  const { t } = useTranslation()

  return (
    <Card size="sm">
      <CardContent gap={12}>
        <SectionLabel>{t("settings.tips.preview.title")}</SectionLabel>
        <View
          px={12}
          pt={16}
          rounded={shape.control}
          bg="background"
          {...edge("control")}
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          <TipChoices
            amount={exampleOrder(currency)}
            currency={currency}
            percentages={percentages}
            fixedAmounts={fixedAmounts}
            onTip={() => undefined}
            onCustom={() => undefined}
          />
        </View>
      </CardContent>
    </Card>
  )
}
