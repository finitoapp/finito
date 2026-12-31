import { numberFormat } from "@payky/app-shared/number-format"
import {
  calculatePaymentAmounts,
  calculateTipPercentage,
  isTipAboveConfirmLimit,
  suggestRoundedTotals,
} from "@payky/core/modules/payment/payment-tip-utils"
import { minorUnitsToDecimalString } from "@payky/core/modules/shared/money"
import {
  type FiatCurrency,
  NonNegativeInteger,
} from "@payky/core/modules/shared/schema"
import { atom, type PrimitiveAtom, useAtomValue, useSetAtom } from "jotai"
import { useState } from "react"
import { Text, YStack } from "tamagui"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../components/ui/toggle-group.tsx"
import { useConfirm } from "../../hooks/use-confirm.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import {
  AmountKeypad,
  type KeypadSubmit,
  readKeypadAmount,
} from "../shared/amount-keypad.tsx"

interface StaffTipProps {
  /** The order, without the tip. */
  readonly amount: NonNegativeInteger
  readonly currency: FiatCurrency
}

/** A payment's whole amount and the tip in it. */
type PaymentAmounts = ReturnType<typeof calculatePaymentAmounts>

/** Formats minor units of the order's currency. */
const useFormatMinor = (currency: FiatCurrency) => {
  const locale = useLocale()
  return (value: number) =>
    formatMoney({ value: NonNegativeInteger(value), currency }, locale)
}

/** A tip's share of the order, as "11 %", in whole percent. */
const useFormatShare = () => {
  const { t } = useTranslation()
  const locale = useLocale()
  return (amount: NonNegativeInteger, tipAmount: NonNegativeInteger) =>
    t("settings.tips.percentages.value", {
      value: numberFormat(locale, { maximumFractionDigits: 0 }).format(
        calculateTipPercentage({ amount, tipAmount }) ?? 0
      ),
    })
}

/**
 * The tip step when the staff type the tip (payment/0036): the keypad
 * stands at the order, the staff type the total the customer says they
 * pay, or tap a rounded one, and what is above the order is the tip. A total
 * below the order is refused, and a tip above `confirmAbovePercent` of the
 * order is confirmed before it is charged, which catches a typed zero too
 * many. The total lives in an atom of this screen's own, as the custom tip's
 * does. Changing the tip of a payment that already waits (payment/0049)
 * says what it stands at (`current`) until a total is typed.
 */
export function PaymentStaffTipForm({
  amount,
  currency,
  roundUpEnabled,
  confirmAbovePercent,
  current,
  onCharge,
}: StaffTipProps & {
  readonly roundUpEnabled: boolean
  readonly confirmAbovePercent: number
  /** What the payment whose tip changes stands at, its tip included. */
  readonly current?: PaymentAmounts
  /** Resolves `true` once it left the screen, as `AmountKeypad`'s submit. */
  readonly onCharge: (amounts: PaymentAmounts) => Promise<boolean>
}) {
  const { t } = useTranslation()
  const formatMinor = useFormatMinor(currency)
  const formatShare = useFormatShare()
  const confirm = useConfirm()
  const [totalInputAtom] = useState(() => atom(""))

  const describeSubmit = (total: NonNegativeInteger): KeypadSubmit => {
    if (total < amount)
      return {
        label: t("paymentTip.staff.atLeast", { amount: formatMinor(amount) }),
        disabled: true,
      }
    return {
      label: t(
        total === amount
          ? "paymentTip.staff.chargeNoTip"
          : "paymentTip.staff.charge",
        { amount: formatMinor(total) }
      ),
      disabled: false,
    }
  }

  const handleSubmit = async (total: NonNegativeInteger) => {
    // A physical keyboard's Enter submits whatever is typed.
    if (total < amount) return false
    const tipAmount = NonNegativeInteger(total - amount)
    if (
      isTipAboveConfirmLimit({
        amount,
        tipAmount,
        percent: confirmAbovePercent,
      })
    ) {
      const confirmed = await confirm({
        title: t("paymentTip.staff.confirm.title", {
          amount: formatMinor(total),
        }),
        description: t("paymentTip.staff.confirm.description", {
          tip: formatMinor(tipAmount),
          share: formatShare(amount, tipAmount),
        }),
        confirmLabel: t("paymentTip.staff.confirm.confirm", {
          amount: formatMinor(total),
        }),
        cancelLabel: t("paymentTip.staff.confirm.cancel"),
      })
      if (!confirmed) return false
    }
    return await onCharge(calculatePaymentAmounts({ amount, tipAmount }))
  }

  return (
    <AmountKeypad
      amountInputAtom={totalInputAtom}
      currency={currency}
      emptyAmount={amount}
      submitLabel={t("paymentTip.continue")}
      describeSubmit={describeSubmit}
      onSubmit={handleSubmit}
      titleInBar
      belowAmount={
        <YStack items="center" gap={16}>
          <YStack items="center" gap={4}>
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
            >
              {t("paymentTip.custom.orderTotal", {
                amount: formatMinor(amount),
              })}
            </Text>
            <StaffTipStatus
              amount={amount}
              currency={currency}
              totalInputAtom={totalInputAtom}
              current={current}
            />
          </YStack>
          {roundUpEnabled ? (
            <RoundedTotals
              amount={amount}
              currency={currency}
              totalInputAtom={totalInputAtom}
            />
          ) : null}
        </YStack>
      }
    />
  )
}

interface TotalInputProps extends StaffTipProps {
  readonly totalInputAtom: PrimitiveAtom<string>
}

/** The tip the total leaves, and its share of the order, as it is typed. */
function StaffTipStatus({
  amount,
  currency,
  totalInputAtom,
  current,
}: TotalInputProps & { readonly current: PaymentAmounts | undefined }) {
  const { t } = useTranslation()
  const formatMinor = useFormatMinor(currency)
  const formatShare = useFormatShare()
  const amountInput = useAtomValue(totalInputAtom)
  const total = readKeypadAmount({ amountInput, currency, emptyAmount: amount })

  const below = total === null || total < amount
  const tipAmount = NonNegativeInteger(below ? 0 : total - amount)
  const text =
    current !== undefined && amountInput === ""
      ? current.tipAmount === 0
        ? t("paymentTip.change.currentNone")
        : t("paymentTip.change.current", {
            amount: formatMinor(current.amount),
            tip: formatMinor(current.tipAmount),
          })
      : below
        ? t("paymentTip.staff.belowOrder")
        : tipAmount === 0
          ? t("paymentTip.none")
          : t("paymentTip.staff.tip", {
              amount: formatMinor(tipAmount),
              share: formatShare(amount, tipAmount),
            })

  return (
    <Text
      fontSize={fontSize.sm}
      lineHeight={fontSize.sm}
      fontWeight={fontWeight.semibold}
      color={below ? "destructive" : "muted-foreground"}
    >
      {text}
    </Text>
  )
}

/** Rounded totals above the order, one tap each; the typed one is held. */
function RoundedTotals({ amount, currency, totalInputAtom }: TotalInputProps) {
  const { t } = useTranslation()
  const formatMinor = useFormatMinor(currency)
  const setTotalInput = useSetAtom(totalInputAtom)
  const total = readKeypadAmount({
    amountInput: useAtomValue(totalInputAtom),
    currency,
    emptyAmount: amount,
  })
  const totals = suggestRoundedTotals({ amount, currency })
  if (totals.length === 0) return null

  return (
    // Four long totals are cut short rather than run off a small display.
    <YStack maxW="100%">
      <ToggleGroup
        aria-label={t("paymentTip.staff.roundedTotals")}
        variant="outline"
        spacing={2}
        value={total === null ? null : String(total)}
        onValueChange={(value) =>
          setTotalInput(
            minorUnitsToDecimalString({
              value: NonNegativeInteger(Number(value)),
              currency,
            })
          )
        }
      >
        {totals.map((rounded) => (
          <ToggleGroupItem
            key={rounded}
            value={String(rounded)}
            shrink={1}
            minW={0}
            px={8}
          >
            {formatMinor(rounded)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </YStack>
  )
}
