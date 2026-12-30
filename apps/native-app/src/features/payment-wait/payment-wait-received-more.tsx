import {
  type ReceivedMoneyMethod,
  readReceivedAmount,
  receivedMoneyKeys,
} from "@payky/app-shared/received-amount"
import { selectTextOnEntry } from "@payky/app-shared/select-text-on-entry"
import { calculatePaymentBaseAmount } from "@payky/core/modules/payment/payment-tip-utils"
import type {
  FiatCurrency,
  NonNegativeInteger,
} from "@payky/core/modules/shared/schema"
import Plus from "lucide-react-native/icons/plus"
import { useState } from "react"
import { isWeb, Text, XStack } from "tamagui"
import { Button } from "../../components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog.tsx"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "../../components/ui/field.tsx"
import { Input } from "../../components/ui/input.tsx"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { edge, fontSize, fontWeight, shape } from "../../theme/tokens.ts"
import { useConfirmLargeTip } from "../shared/use-confirm-large-tip.ts"

export function ReceivedMoreAction({
  method,
  amount,
  tipAmount,
  currency,
  disabled,
  onConfirm,
}: {
  readonly method: ReceivedMoneyMethod
  readonly amount: NonNegativeInteger
  readonly tipAmount: NonNegativeInteger
  readonly currency: FiatCurrency
  readonly disabled: boolean
  readonly onConfirm: (receivedAmount: NonNegativeInteger) => void
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const confirmLargeTip = useConfirmLargeTip()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState("")

  const keys = receivedMoneyKeys[method]
  const { leastAmount, receivedAmount, receivedTipAmount } = readReceivedAmount(
    { method, amount, tipAmount, currency, text }
  )
  const isTooLow = text !== "" && receivedAmount === null
  const formatMinor = (value: NonNegativeInteger) =>
    formatMoney({ value, currency }, locale)

  const openEmpty = () => {
    setText("")
    setOpen(true)
  }
  const makeWayForNextDialog = () => setOpen(false)

  const submit = async () => {
    if (receivedAmount === null) return
    makeWayForNextDialog()
    const confirmed = await confirmLargeTip({
      goodsAmount: calculatePaymentBaseAmount({ amount, tipAmount }),
      tipAmount: receivedTipAmount,
      currency,
      title: t(keys.confirm),
      confirmLabel: t(keys.confirm),
    })
    if (!confirmed) {
      setOpen(true)
      return
    }
    onConfirm(receivedAmount)
  }

  return (
    <>
      <Button
        size="lg"
        variant="secondary"
        iconStart={Plus}
        label={t(keys.receivedMore)}
        disabled={disabled}
        onPress={openEmpty}
      />
      <Dialog open={open} onOpenChange={setOpen}>
        {open ? (
          <DialogContent closeLabel={t("dialog.close")}>
            <DialogHeader>
              <DialogTitle>{t(keys.receivedMore)}</DialogTitle>
            </DialogHeader>
            <Field>
              <FieldLabel>{t(keys.amount)}</FieldLabel>
              <Input
                value={text}
                keyboardType="decimal-pad"
                autoComplete="off"
                autoFocus
                selectTextOnFocus
                onFocus={({ target }) => {
                  if (isWeb && target instanceof HTMLInputElement)
                    selectTextOnEntry(target)
                }}
                aria-label={t(keys.amount)}
                invalid={isTooLow}
                onChangeText={setText}
                onSubmitEditing={() => void submit()}
              />
              {keys.amountHint === null ? null : (
                <FieldDescription>{t(keys.amountHint)}</FieldDescription>
              )}
              {isTooLow ? (
                <FieldError>
                  {t("paymentWait.received.tooLow", {
                    amount: formatMinor(leastAmount),
                  })}
                </FieldError>
              ) : null}
            </Field>
            <XStack
              items="center"
              justify="space-between"
              gap={12}
              px={16}
              py={14}
              rounded={shape.card}
              bg="card"
              {...edge("block")}
              aria-live="polite"
            >
              <Text
                fontSize={fontSize.base}
                lineHeight={fontSize.base}
                fontWeight={fontWeight.semibold}
              >
                {t("paymentDetail.tipAmount")}
              </Text>
              <Text
                fontSize={fontSize.xl}
                lineHeight={fontSize.xl}
                fontWeight={fontWeight.bold}
                color={receivedAmount === null ? "muted-foreground" : "color"}
              >
                {formatMinor(receivedTipAmount)}
              </Text>
            </XStack>
            <DialogFooter>
              <Button
                size="lg"
                label={t(keys.confirm)}
                disabled={receivedAmount === null}
                onPress={() => void submit()}
              />
            </DialogFooter>
          </DialogContent>
        ) : null}
      </Dialog>
    </>
  )
}
