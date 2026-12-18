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
import { Text, YStack } from "tamagui"
import { accountAtom } from "../../atoms/account.ts"
import { Button } from "../../components/ui/button.tsx"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "../../components/ui/field.tsx"
import { Input } from "../../components/ui/input.tsx"
import { useRequirePermission } from "../../core/use-access.ts"
import { useConfirm } from "../../hooks/use-confirm.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize } from "../../theme/tokens.ts"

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
  const confirm = useConfirm()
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
    <YStack gap={16}>
      <FieldSet>
        <FieldLegend>
          {t("paymentDetail.taxDocument.items.title", {
            amount: crowns(naming.goods),
          })}
        </FieldLegend>
        {naming.left.map((line) => (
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
                <FieldLabel>
                  {t("paymentDetail.taxDocument.items.pieces", {
                    name: line.name,
                  })}
                </FieldLabel>
                <Input
                  keyboardType={
                    line.unit === undefined ? "number-pad" : "decimal-pad"
                  }
                  value={form.piecesOf(line)}
                  onChangeText={(text) => form.changePieces(line, text)}
                />
              </Field>
            ) : null}
            <Field>
              <FieldLabel>
                {t("paymentDetail.taxDocument.items.amount", {
                  name: line.name,
                })}
              </FieldLabel>
              <Input
                keyboardType="decimal-pad"
                value={form.amountOf(line)}
                onChangeText={(text) => form.changeAmount(line, text)}
              />
            </Field>
            {lineErrorOf(line)}
          </FieldGroup>
        ))}
      </FieldSet>
      <Text fontSize={fontSize.sm} lineHeight={fontSize.sm} color="foreground">
        {form.stillToName >= 0
          ? t("paymentDetail.taxDocument.items.stillToName", {
              amount: crowns(form.stillToName),
            })
          : t("paymentDetail.taxDocument.items.namedTooMuch", {
              amount: crowns(-form.stillToName),
            })}
      </Text>
      <Button
        self="flex-start"
        disabled={!form.canSave}
        pending={isSaving}
        label={t("paymentDetail.taxDocument.items.save")}
        onPress={() => void save()}
      />
    </YStack>
  )
}
