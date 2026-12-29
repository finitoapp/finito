import {
  cancelRefusal,
  chooseLineRates,
  documentInputRefusal,
  paymentDocumentNotices,
  paymentDocumentsViewOf,
  pressBehindPermission,
} from "@payky/app-shared/payment-documents"
import { askTaxRateAtom } from "@payky/app-shared/tax-rate-prompt"
import { useNow } from "@payky/app-shared/use-now"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { documentShowsEetCode } from "@payky/core/modules/app-settings/app-settings-utils"
import { devicesQuery } from "@payky/core/modules/device/device-queries"
import {
  eetReversalsByPaymentIdQuery,
  eetSalesByPaymentIdQuery,
  eetSettingsQuery,
} from "@payky/core/modules/eet/eet-queries"
import { establishmentQuery } from "@payky/core/modules/establishment/establishment-queries"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { methodPolicyChangesQuery } from "@payky/core/modules/method-policy/method-policy-queries"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import {
  cancelSurplusDocument,
  giveLineRates,
  issueTaxDocumentHere,
} from "@payky/core/modules/tax-document/tax-document-actions"
import type { LineWithoutRate } from "@payky/core/modules/tax-document/tax-document-content-utils"
import {
  paymentDocumentFactsQuery,
  paymentReservedNumberQuery,
  taxDocumentsByPaymentIdQuery,
} from "@payky/core/modules/tax-document/tax-document-queries"
import { createSeenDueDocumentsDep } from "@payky/core/modules/tax-document/tax-document-seen-due"
import {
  documentRecapColumns,
  documentText,
} from "@payky/core/modules/tax-document/tax-document-text"
import type { TaxDocumentId } from "@payky/core/modules/tax-document/tax-document-types"
import {
  type IssuedDocument,
  itemsToName,
  offersIssueHere,
  owedDocument,
} from "@payky/core/modules/tax-document/tax-document-utils"
import { taxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
import { useAtomValue, useSetAtom } from "jotai"
import { Fragment, useRef, useState } from "react"
import { accountAtom } from "@/atoms/account.ts"
import { seenDueDocumentsStore } from "@/atoms/seen-due-documents.ts"
import { DetailRow } from "@/components/detail-row.tsx"
import { Button } from "@/components/ui/button.tsx"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.tsx"
import {
  PaymentDetailBuyer,
  PaymentDetailReceiptReplacement,
} from "@/features/activity/payment-detail-buyer.tsx"
import { PaymentDetailItems } from "@/features/activity/payment-detail-items.tsx"
import { useRequirePermission } from "@/hooks/use-access.ts"
import { useConfirmDialog } from "@/hooks/use-confirm-dialog.ts"
import { useEvoluQuery } from "@/hooks/use-evolu-query.ts"
import { useLocale } from "@/hooks/use-locale.ts"
import { useRunToast } from "@/hooks/use-run-toast.ts"
import { useSeenDueDocuments } from "@/hooks/use-seen-due-documents.ts"
import { useTranslation } from "@/hooks/use-translation.ts"
import { formatMoney } from "@/lib/format-utils.ts"
import { DocumentPrintoutButton } from "./document-printout-button.tsx"

export function PaymentDetailDocuments({
  paymentId,
}: {
  readonly paymentId: PaymentId
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const account = useAtomValue(accountAtom)
  const documents = useEvoluQuery(taxDocumentsByPaymentIdQuery(paymentId)).data
  const [payment] = useEvoluQuery(paymentDocumentFactsQuery(paymentId)).data
  const [reserved] = useEvoluQuery(paymentReservedNumberQuery(paymentId)).data
  const salesOfPayment = useEvoluQuery(eetSalesByPaymentIdQuery(paymentId)).data
  const reversalsOfPayment = useEvoluQuery(
    eetReversalsByPaymentIdQuery(paymentId)
  ).data
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const documentPolicies = useEvoluQuery(
    methodPolicyChangesQuery("document")
  ).data
  const [establishment] = useEvoluQuery(establishmentQuery).data
  const [settings] = useEvoluQuery(settingsQuery).data
  const taxRates = useEvoluQuery(taxRatesQuery).data
  const devices = useEvoluQuery(devicesQuery).data
  const eetPolicies = useEvoluQuery(methodPolicyChangesQuery("eet")).data
  const [eet] = useEvoluQuery(eetSettingsQuery).data
  const seenDue = useSeenDueDocuments()

  const view = paymentDocumentsViewOf({
    documents,
    payment,
    salesOfPayment,
    reversalsOfPayment,
    account: {
      legalEntity,
      documentPolicies,
      establishment,
      settings,
      taxRates,
    },
    eet:
      eet === undefined
        ? undefined
        : { enabledAt: eet.enabledAt, policies: eetPolicies },
    showsEetCode: documentShowsEetCode(settings),
    seenDueAt: seenDue.get(paymentId),
  })
  const owed = owedDocument(view)
  const naming = itemsToName(owed)
  const now = useNow([owed.type === "notIssuedYet" ? owed.issueHereFrom : null])
  if (view.type === "none" || account.demo !== null) return null

  const notices = paymentDocumentNotices({
    view,
    reservedNumber: reserved?.number ?? null,
    now,
    thisDevice: account.device.id,
    deviceNames: new Map(devices.map((device) => [device.id, device.name])),
    t,
    formatMoney: (money) => formatMoney(money, locale),
  })

  return (
    <Card data-testid="payment-detail-document">
      <CardHeader>
        <CardTitle>{t("paymentDetail.taxDocument.title")}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {notices.map((notice) => (
          <p key={notice} className="text-sm text-muted-foreground">
            {notice}
          </p>
        ))}
        {naming === null ? null : (
          <PaymentDetailItems paymentId={paymentId} naming={naming} />
        )}
        {owed.type === "waits" && owed.wait.reason === "lineWithoutRate" ? (
          <ChooseLineRatesButton
            paymentId={paymentId}
            lines={owed.wait.lines}
          />
        ) : null}
        {owed.type === "waits" && owed.wait.reason === "buyer" ? (
          <PaymentDetailBuyer paymentId={paymentId} />
        ) : null}
        {owed.type === "notIssuedYet" &&
        offersIssueHere(owed.issueHereFrom, now) ? (
          <IssueHereButton paymentId={paymentId} />
        ) : null}
        {view.type === "issued" &&
        view.receiptReplacement.type === "offered" ? (
          <PaymentDetailReceiptReplacement
            receiptId={view.receiptReplacement.receiptId}
          />
        ) : null}
        {view.type === "issued"
          ? view.documents.map((issued) => (
              <Fragment key={issued.id}>
                <IssuedDocumentText issued={issued} />
                {issued.replacedByNumber === null ? null : (
                  <p className="text-sm text-muted-foreground">
                    {t("paymentDetail.taxDocument.replacedBy", {
                      number: issued.replacedByNumber,
                    })}
                  </p>
                )}
                {issued.isCancellable ? (
                  <CancelDocumentButton
                    documentId={issued.id}
                    number={issued.content.number}
                  />
                ) : null}
                {issued.corrections.map((correction) => (
                  <IssuedDocumentText key={correction.id} issued={correction} />
                ))}
              </Fragment>
            ))
          : null}
      </CardContent>
    </Card>
  )
}

function ChooseLineRatesButton({
  paymentId,
  lines,
}: {
  readonly paymentId: PaymentId
  readonly lines: ReadonlyArray<LineWithoutRate>
}) {
  const { t } = useTranslation()
  const account = useAtomValue(accountAtom)
  const { require } = useRequirePermission()
  const askTaxRate = useSetAtom(askTaxRateAtom)
  const runToast = useRunToast()

  const chooseRates = async () => {
    const lineRates = await chooseLineRates({ lines, require, askTaxRate, t })
    if (lineRates === null) return
    await runToast(async (run) => {
      await using giving = run.create({
        ...run.deps,
        deviceId: account.device.id,
        deviceAccountId: account.id,
      })
      return documentInputRefusal(
        await giving(giveLineRates({ paymentId, lineRates }))
      )
    })
  }

  return (
    <Button
      variant="outline"
      className="self-start"
      onClick={() => void chooseRates()}
    >
      {t("paymentDetail.taxDocument.chooseRates")}
    </Button>
  )
}

function IssueHereButton({ paymentId }: { readonly paymentId: PaymentId }) {
  const { t } = useTranslation()
  const account = useAtomValue(accountAtom)
  const { require } = useRequirePermission()
  const runToast = useRunToast()

  const issueHere = () =>
    pressBehindPermission({
      permission: "confirm",
      require,
      action: "access.action.issueDocumentHere",
      act: () =>
        runToast(async (run) => {
          await using issuing = run.create({
            ...run.deps,
            deviceId: account.device.id,
            deviceAccountId: account.id,
            ...createSeenDueDocumentsDep(seenDueDocumentsStore),
          })
          await issuing.ok(issueTaxDocumentHere(paymentId))
        }),
    })

  return (
    <Button
      variant="outline"
      className="self-start"
      onClick={() => void issueHere()}
    >
      {t("paymentDetail.taxDocument.issueHere")}
    </Button>
  )
}

function CancelDocumentButton({
  documentId,
  number,
}: {
  readonly documentId: TaxDocumentId
  readonly number: string
}) {
  const { t } = useTranslation()
  const account = useAtomValue(accountAtom)
  const { require } = useRequirePermission()
  const confirm = useConfirmDialog()
  const runToast = useRunToast()
  const [isCancelling, setIsCancelling] = useState(false)
  const inFlight = useRef(false)

  const release = () => {
    inFlight.current = false
    setIsCancelling(false)
  }

  const cancel = async () => {
    if (inFlight.current) return
    inFlight.current = true
    setIsCancelling(true)
    try {
      const cancelled = await pressBehindPermission({
        permission: "refund",
        require,
        action: "access.action.cancelSurplusDocument",
        act: async () =>
          (await confirm({
            title: t("paymentDetail.taxDocument.cancelConfirm.title"),
            description: t(
              "paymentDetail.taxDocument.cancelConfirm.description",
              {
                number,
              }
            ),
            confirmLabel: t("paymentDetail.taxDocument.cancelConfirm.confirm"),
            cancelLabel: t("paymentDetail.taxDocument.cancelConfirm.cancel"),
            variant: "destructive",
          })) &&
          (await runToast(async (run) => {
            await using cancelling = run.create({
              ...run.deps,
              deviceId: account.device.id,
              deviceAccountId: account.id,
            })
            return cancelRefusal(
              await cancelling(cancelSurplusDocument(documentId))
            )
          })),
      })
      if (cancelled !== true) release()
    } catch (error) {
      release()
      throw error
    }
  }

  return (
    <Button
      variant="outline"
      className="self-start"
      disabled={isCancelling}
      onClick={() => void cancel()}
    >
      {t("paymentDetail.taxDocument.cancel")}
    </Button>
  )
}

export function IssuedDocumentText({
  issued,
}: {
  readonly issued: IssuedDocument
}) {
  const text = documentText(issued.content, issued.eet)

  return (
    <>
      <section
        lang="cs"
        aria-label={`${text.heading} ${issued.content.number}`}
        className="flex flex-col gap-3 border-t pt-4 first:border-t-0 first:pt-0"
      >
        <div className="flex flex-col gap-0.5">
          <h3 className="text-sm font-semibold">{text.heading}</h3>
          {text.taxStatus === null ? null : (
            <p className="text-sm font-semibold">{text.taxStatus}</p>
          )}
          {text.seller.map((line) => (
            <p key={line} className="text-xs text-muted-foreground">
              {line}
            </p>
          ))}
        </div>
        <div className="flex flex-col gap-2">
          {text.facts.map((fact) => (
            <DetailRow key={fact.label} label={fact.label} value={fact.value} />
          ))}
        </div>
        {text.buyer === null ? null : (
          <div className="flex flex-col gap-0.5">
            <p className="text-xs text-muted-foreground">{`${text.buyer.label}:`}</p>
            {text.buyer.rows.map((row) => (
              <p key={row} className="text-sm">
                {row}
              </p>
            ))}
          </div>
        )}
        <ul className="flex flex-col divide-y">
          {text.lines.map((line) => (
            <li key={line.id} className="flex flex-col gap-0.5 py-2 text-sm">
              <div className="flex items-baseline justify-between gap-2">
                <span className="min-w-0 wrap-break-word">
                  {line.part === null ? line.nameWithQuantity : line.name}
                </span>
                <span className="shrink-0 tabular-nums">{line.amount}</span>
              </div>
              {line.part === null ? null : (
                <span className="text-xs text-muted-foreground tabular-nums">
                  {`${line.part.paid} ${line.part.ofTheLine}`}
                </span>
              )}
              {line.unitPriceWithoutVat === null ? null : (
                <span className="text-xs text-muted-foreground tabular-nums">
                  {line.unitPriceWithoutVat}
                </span>
              )}
              {line.discount === null ? null : (
                <div className="flex items-baseline justify-between gap-2 text-xs text-muted-foreground">
                  <span>{line.discount.label}</span>
                  <span className="shrink-0 tabular-nums">
                    {line.discount.value}
                  </span>
                </div>
              )}
              {line.rate === null && line.exemption === null ? null : (
                <span className="text-xs text-muted-foreground">
                  {line.rate ?? line.exemption}
                </span>
              )}
            </li>
          ))}
        </ul>
        {text.partOfPayment === null ? null : (
          <p className="text-sm">{text.partOfPayment}</p>
        )}
        {text.recap.length === 0 ? null : (
          <table className="w-full text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr>
                <th className="text-left font-normal">
                  {documentRecapColumns.rate}
                </th>
                <th className="text-right font-normal">
                  {documentRecapColumns.base}
                </th>
                <th className="text-right font-normal">
                  {documentRecapColumns.vat}
                </th>
                <th className="text-right font-normal">
                  {documentRecapColumns.total}
                </th>
              </tr>
            </thead>
            <tbody>
              {text.recap.map((row) => (
                <tr key={row.rate}>
                  <td className="text-left">{row.rate}</td>
                  <td className="text-right">{row.base}</td>
                  <td className="text-right">{row.vat}</td>
                  <td className="text-right">{row.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="flex flex-col gap-2">
          {[
            text.total,
            ...text.belowTotal,
            ...(text.method === null ? [] : [text.method]),
            ...(text.eet === null ? [] : [text.eet]),
          ].map((row) => (
            <DetailRow key={row.label} label={row.label} value={row.value} />
          ))}
        </div>
      </section>
      <DocumentPrintoutButton issued={issued} />
    </>
  )
}
