import {
  documentInputRefusal,
  pressBehindPermission,
  replaceReceiptRefusal,
} from "@payky/app-shared/payment-documents"
import {
  type BuyerFormValues,
  buyerLookupLine,
  buyerToSave,
  useBuyerForm,
} from "@payky/app-shared/use-buyer-form"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import {
  giveBuyer,
  issueWithoutBuyer,
  replaceReceiptWithTaxDocument,
} from "@payky/core/modules/tax-document/tax-document-actions"
import type { TaxDocumentId } from "@payky/core/modules/tax-document/tax-document-types"
import { useAtomValue } from "jotai"
import { useRef, useState } from "react"
import { Text, YStack } from "tamagui"
import { accountAtom } from "../../atoms/account.ts"
import { Button } from "../../components/ui/button.tsx"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "../../components/ui/field.tsx"
import { Input } from "../../components/ui/input.tsx"
import { useRequirePermission } from "../../core/use-access.ts"
import { useAppRun } from "../../hooks/use-app-run.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { fontSize } from "../../theme/tokens.ts"

function BuyerFields({
  form,
}: {
  readonly form: ReturnType<typeof useBuyerForm>
}) {
  const { t } = useTranslation()
  const lookupLine = buyerLookupLine(form, t)

  const valueField = (value: keyof BuyerFormValues, label: string) => (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <Input
        value={form.values[value]}
        onChangeText={(text) => form.changeValue(value, text)}
      />
    </Field>
  )

  return (
    <FieldSet>
      <FieldLegend>{t("paymentDetail.taxDocument.buyer.title")}</FieldLegend>
      <FieldGroup>
        <Field>
          <FieldLabel>
            {t("paymentDetail.taxDocument.buyer.registrationNumber")}
          </FieldLabel>
          <Input
            keyboardType="number-pad"
            value={form.registrationNumberText}
            onChangeText={form.changeRegistrationNumber}
          />
          <FieldDescription>
            {lookupLine ??
              t(
                "paymentDetail.taxDocument.buyer.registrationNumberDescription"
              )}
          </FieldDescription>
        </Field>
        {valueField("name", t("paymentDetail.taxDocument.buyer.name"))}
        {valueField("address", t("paymentDetail.taxDocument.buyer.address"))}
        {valueField(
          "vatNumber",
          t("paymentDetail.taxDocument.buyer.vatNumber")
        )}
      </FieldGroup>
    </FieldSet>
  )
}

export function PaymentDetailBuyer({
  paymentId,
}: {
  readonly paymentId: PaymentId
}) {
  const { t } = useTranslation()
  const account = useAtomValue(accountAtom)
  const { require } = useRequirePermission()
  const runToast = useRunToast()
  const form = useBuyerForm({ appRun: useAppRun() })
  const buyer = buyerToSave(form.values)

  const save = () =>
    buyer === null
      ? undefined
      : pressBehindPermission({
          permission: "confirm",
          require,
          action: "access.action.giveDocumentBuyer",
          act: () =>
            runToast(async (run) => {
              await using giving = run.create({
                ...run.deps,
                deviceId: account.device.id,
                deviceAccountId: account.id,
              })
              return documentInputRefusal(
                await giving(giveBuyer({ paymentId, buyer }))
              )
            }),
        })

  const issueWithout = () =>
    pressBehindPermission({
      permission: "confirm",
      require,
      action: "access.action.issueWithoutBuyer",
      act: () =>
        runToast(async (run) => {
          await using issuing = run.create({
            ...run.deps,
            deviceId: account.device.id,
            deviceAccountId: account.id,
          })
          return documentInputRefusal(
            await issuing(issueWithoutBuyer(paymentId))
          )
        }),
    })

  return (
    <YStack gap={16}>
      <BuyerFields form={form} />
      <Button
        self="flex-start"
        disabled={buyer === null}
        label={t("paymentDetail.taxDocument.buyer.save")}
        onPress={() => void save()}
      />
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        color="muted-foreground"
      >
        {t("paymentDetail.taxDocument.withoutBuyer.warning")}
      </Text>
      <Button
        variant="outline"
        self="flex-start"
        label={t("paymentDetail.taxDocument.withoutBuyer.issue")}
        onPress={() => void issueWithout()}
      />
    </YStack>
  )
}

export function PaymentDetailReceiptReplacement({
  receiptId,
}: {
  readonly receiptId: TaxDocumentId
}) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)

  return isOpen ? (
    <TaxDocumentBuyerForm receiptId={receiptId} />
  ) : (
    <Button
      variant="outline"
      self="flex-start"
      label={t("paymentDetail.taxDocument.afterReceipt.issue")}
      onPress={() => setIsOpen(true)}
    />
  )
}

function TaxDocumentBuyerForm({
  receiptId,
}: {
  readonly receiptId: TaxDocumentId
}) {
  const { t } = useTranslation()
  const account = useAtomValue(accountAtom)
  const { require } = useRequirePermission()
  const runToast = useRunToast()
  const form = useBuyerForm({ appRun: useAppRun() })
  const buyer = buyerToSave(form.values)
  const [isIssuing, setIsIssuing] = useState(false)
  const inFlight = useRef(false)

  const release = () => {
    inFlight.current = false
    setIsIssuing(false)
  }

  const issue = async () => {
    if (buyer === null || inFlight.current) return
    inFlight.current = true
    setIsIssuing(true)
    try {
      const issued = await pressBehindPermission({
        permission: "confirm",
        require,
        action: "access.action.giveDocumentBuyer",
        act: () =>
          runToast(async (run) => {
            await using issuing = run.create({
              ...run.deps,
              deviceId: account.device.id,
              deviceAccountId: account.id,
            })
            return replaceReceiptRefusal(
              await issuing(replaceReceiptWithTaxDocument({ receiptId, buyer }))
            )
          }),
      })
      if (issued !== true) release()
    } catch (error) {
      release()
      throw error
    }
  }

  return (
    <YStack gap={16}>
      <BuyerFields form={form} />
      <Button
        self="flex-start"
        disabled={buyer === null}
        pending={isIssuing}
        label={t("paymentDetail.taxDocument.buyer.save")}
        onPress={() => void issue()}
      />
    </YStack>
  )
}
