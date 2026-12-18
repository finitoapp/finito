import {
  namedItemsRefusal,
  pressBehindPermission,
} from "@payky/app-shared/payment-documents"
import { quantityWithUnit } from "@payky/app-shared/unit-labels"
import { lineKey, useItemChoices } from "@payky/app-shared/use-item-choices"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { Integer } from "@payky/core/modules/shared/schema"
import { nameItems } from "@payky/core/modules/tax-document/tax-document-actions"
import type { ItemNaming } from "@payky/core/modules/tax-document/tax-document-line-utils"
import { useAtomValue } from "jotai"
import { useRef, useState } from "react"
import { accountAtom } from "@/atoms/account.ts"
import { Button } from "@/components/ui/button.tsx"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field.tsx"
import { Input } from "@/components/ui/input.tsx"
import { useRequirePermission } from "@/hooks/use-access.ts"
import { useConfirmDialog } from "@/hooks/use-confirm-dialog.ts"
import { useLocale } from "@/hooks/use-locale.ts"
import { useRunToast } from "@/hooks/use-run-toast.ts"
import { useTranslation } from "@/hooks/use-translation.ts"
import { formatMoney } from "@/lib/format-utils.ts"

export function PaymentDetailItems({
  paymentId,
  naming,
}: {
  readonly paymentId: PaymentId
  readonly naming: ItemNaming
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const account = useAtomValue(accountAtom)
  const { require } = useRequirePermission()
  const confirm = useConfirmDialog()
  const runToast = useRunToast()
  const form = useItemChoices(naming)
  const [isSaving, setIsSaving] = useState(false)
  const inFlight = useRef(false)
  const crowns = (value: number) =>
    formatMoney({ value: Integer(value), currency: "CZK" }, locale)

  const release = () => {
    inFlight.current = false
    setIsSaving(false)
  }

  const save = async () => {
    if (inFlight.current) return
    inFlight.current = true
    setIsSaving(true)
    try {
      const saved = await pressBehindPermission({
        permission: "confirm",
        require,
        action: "access.action.nameDocumentItems",
        act: async () =>
          (await confirm({
            title: t("paymentDetail.taxDocument.items.confirm.title"),
            description: t(
              "paymentDetail.taxDocument.items.confirm.description",
              { amount: crowns(naming.goods) }
            ),
            confirmLabel: t("paymentDetail.taxDocument.items.confirm.confirm"),
            cancelLabel: t("paymentDetail.taxDocument.items.confirm.cancel"),
          })) &&
          (await runToast(async (run) => {
            await using giving = run.create({
              ...run.deps,
              deviceId: account.device.id,
              deviceAccountId: account.id,
            })
            return namedItemsRefusal(
              await giving(nameItems({ paymentId, choices: form.choices }))
            )
          })),
      })
      if (saved !== true) release()
    } catch (error) {
      release()
      throw error
    }
  }

  const lineErrorOf = (line: ItemNaming["left"][number]) => {
    const error = form.lineError(line)
    return error === null ? null : (
      <FieldError>{t(error, { name: line.name })}</FieldError>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <FieldSet>
        <FieldLegend>
          {t("paymentDetail.taxDocument.items.title", {
            amount: crowns(naming.goods),
          })}
        </FieldLegend>
        {naming.left.map((line, index) => (
          <FieldGroup key={lineKey(line)}>
            <FieldDescription>
              {line.partOf === undefined
                ? t("paymentDetail.taxDocument.items.leftPieces", {
                    name: line.name,
                    quantity: quantityWithUnit(
                      { quantity: line.quantity, unit: line.unit ?? null },
                      t,
                      locale
                    ),
                    amount: crowns(line.amount + line.discount),
                  })
                : t("paymentDetail.taxDocument.items.leftAmount", {
                    name: line.name,
                    amount: crowns(line.amount),
                    whole: crowns(line.partOf),
                  })}
            </FieldDescription>
            {line.partOf === undefined ? (
              <Field>
                <FieldLabel htmlFor={`document-items-${index}-pieces`}>
                  {t("paymentDetail.taxDocument.items.pieces", {
                    name: line.name,
                  })}
                </FieldLabel>
                <Input
                  id={`document-items-${index}-pieces`}
                  inputMode={line.unit === undefined ? "numeric" : "decimal"}
                  value={form.piecesOf(line)}
                  onChange={(event) =>
                    form.changePieces(line, event.target.value)
                  }
                />
              </Field>
            ) : null}
            <Field>
              <FieldLabel htmlFor={`document-items-${index}-amount`}>
                {t("paymentDetail.taxDocument.items.amount", {
                  name: line.name,
                })}
              </FieldLabel>
              <Input
                id={`document-items-${index}-amount`}
                inputMode="decimal"
                value={form.amountOf(line)}
                onChange={(event) =>
                  form.changeAmount(line, event.target.value)
                }
              />
            </Field>
            {lineErrorOf(line)}
          </FieldGroup>
        ))}
      </FieldSet>
      <p className="text-sm">
        {form.stillToName >= 0
          ? t("paymentDetail.taxDocument.items.stillToName", {
              amount: crowns(form.stillToName),
            })
          : t("paymentDetail.taxDocument.items.namedTooMuch", {
              amount: crowns(-form.stillToName),
            })}
      </p>
      <Button
        className="self-start"
        disabled={!form.canSave || isSaving}
        onClick={() => void save()}
      >
        {t("paymentDetail.taxDocument.items.save")}
      </Button>
    </div>
  )
}
