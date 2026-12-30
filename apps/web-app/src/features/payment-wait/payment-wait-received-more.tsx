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
import { PlusIcon } from "lucide-react"
import { useId, useState } from "react"
import { Button } from "@/components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field.tsx"
import { Input } from "@/components/ui/input.tsx"
import { useConfirmLargeTip } from "@/features/payment-wait/use-confirm-large-tip.ts"
import { useLocale } from "@/hooks/use-locale.ts"
import { useTranslation } from "@/hooks/use-translation.ts"
import { formatMoney } from "@/lib/format-utils.ts"
import { cn } from "@/lib/utils.ts"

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
  const inputId = useId()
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
      action: t(keys.confirm),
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
        type="button"
        variant="outline"
        size="lg"
        disabled={disabled}
        onClick={openEmpty}
      >
        <PlusIcon />
        {t(keys.receivedMore)}
      </Button>
      <Dialog open={open && !disabled} onOpenChange={setOpen}>
        <DialogContent className="top-16 translate-y-0 sm:top-1/2 sm:-translate-y-1/2">
          <DialogHeader>
            <DialogTitle>{t(keys.receivedMore)}</DialogTitle>
          </DialogHeader>
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault()
              void submit()
            }}
          >
            <Field data-invalid={isTooLow}>
              <FieldLabel htmlFor={inputId}>{t(keys.amount)}</FieldLabel>
              <Input
                id={inputId}
                value={text}
                inputMode="decimal"
                autoComplete="off"
                autoFocus
                aria-invalid={isTooLow}
                onFocus={(event) => selectTextOnEntry(event.currentTarget)}
                onChange={(event) => setText(event.currentTarget.value)}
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
            <div
              role="status"
              className="flex items-center justify-between rounded-lg border px-3 py-2 font-medium"
            >
              <span>{t("paymentDetail.tipAmount")}</span>
              <span
                className={cn(
                  "text-lg font-semibold tabular-nums",
                  receivedAmount === null && "text-muted-foreground"
                )}
              >
                {formatMinor(receivedTipAmount)}
              </span>
            </div>
            <DialogFooter>
              <Button
                type="submit"
                size="lg"
                disabled={receivedAmount === null}
              >
                {t(keys.confirm)}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
