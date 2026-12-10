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
import { accountAtom } from "@/atoms/account.ts"
import { Button } from "@/components/ui/button.tsx"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field.tsx"
import { Input } from "@/components/ui/input.tsx"
import { useRequirePermission } from "@/hooks/use-access.ts"
import { useAppRun } from "@/hooks/use-app-run.ts"
import { useRunToast } from "@/hooks/use-run-toast.ts"
import { useTranslation } from "@/hooks/use-translation.ts"

function BuyerFields({
  form,
}: {
  readonly form: ReturnType<typeof useBuyerForm>
}) {
  const { t } = useTranslation()
  const lookupLine = buyerLookupLine(form, t)

  const valueField = (value: keyof BuyerFormValues, label: string) => (
    <Field>
      <FieldLabel htmlFor={`document-buyer-${value}`}>{label}</FieldLabel>
      <Input
        id={`document-buyer-${value}`}
        value={form.values[value]}
        onChange={(event) => form.changeValue(value, event.target.value)}
      />
    </Field>
  )

  return (
    <FieldSet>
      <FieldLegend>{t("paymentDetail.taxDocument.buyer.title")}</FieldLegend>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="document-buyer-registration-number">
            {t("paymentDetail.taxDocument.buyer.registrationNumber")}
          </FieldLabel>
          <Input
            id="document-buyer-registration-number"
            inputMode="numeric"
            value={form.registrationNumberText}
            onChange={(event) =>
              form.changeRegistrationNumber(event.target.value)
            }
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
    <div className="flex flex-col gap-4">
      <BuyerFields form={form} />
      <Button
        className="self-start"
        disabled={buyer === null}
        onClick={() => void save()}
      >
        {t("paymentDetail.taxDocument.buyer.save")}
      </Button>
      <p className="text-sm text-muted-foreground">
        {t("paymentDetail.taxDocument.withoutBuyer.warning")}
      </p>
      <Button
        variant="outline"
        className="self-start"
        onClick={() => void issueWithout()}
      >
        {t("paymentDetail.taxDocument.withoutBuyer.issue")}
      </Button>
    </div>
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
      className="self-start"
      onClick={() => setIsOpen(true)}
    >
      {t("paymentDetail.taxDocument.afterReceipt.issue")}
    </Button>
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
    <div className="flex flex-col gap-4">
      <BuyerFields form={form} />
      <Button
        className="self-start"
        disabled={buyer === null || isIssuing}
        onClick={() => void issue()}
      >
        {t("paymentDetail.taxDocument.buyer.save")}
      </Button>
    </div>
  )
}
