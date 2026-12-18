import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  cancelRefusal,
  chooseLineRates,
  documentInputRefusal,
  pressBehindPermission,
} from "@payky/app-shared/payment-documents"
import { askTaxRateAtom } from "@payky/app-shared/tax-rate-prompt"
import { useEetSending } from "@payky/app-shared/use-eet-sending"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import {
  cancelSurplusDocument,
  giveLineRates,
  issueTaxDocumentHere,
} from "@payky/core/modules/tax-document/tax-document-actions"
import type { LineWithoutRate } from "@payky/core/modules/tax-document/tax-document-content-utils"
import { createSeenDueDocumentsDep } from "@payky/core/modules/tax-document/tax-document-seen-due"
import {
  documentRecapColumns,
  documentText,
} from "@payky/core/modules/tax-document/tax-document-text"
import type { TaxDocumentId } from "@payky/core/modules/tax-document/tax-document-types"
import type { PaymentDocumentsView } from "@payky/core/modules/tax-document/tax-document-utils"
import {
  type IssuedDocument,
  itemsToName,
  owedDocument,
} from "@payky/core/modules/tax-document/tax-document-utils"
import { useAtomValue, useSetAtom } from "jotai"
import { Fragment, useRef, useState } from "react"
import { Text, XStack, YStack } from "tamagui"
import { accountAtom } from "../../atoms/account.ts"
import { seenDueDocumentsStore } from "../../atoms/seen-due-documents.ts"
import { DetailRow } from "../../components/detail-row.tsx"
import { Section } from "../../components/section.tsx"
import { Button } from "../../components/ui/button.tsx"
import { Card, CardContent } from "../../components/ui/card.tsx"
import { useRequirePermission } from "../../core/use-access.ts"
import { useConfirm } from "../../hooks/use-confirm.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import type { DocumentQuestion } from "../shared/document-question.ts"
import { useAnswerDocumentQuestion } from "../shared/use-document-question.ts"
import { usePaymentDocuments } from "../shared/use-payment-documents.ts"
import {
  type DocumentPrint,
  usePrintDocument,
} from "../shared/use-print-document.ts"
import { DocumentLinkButton } from "./document-link-button.tsx"
import { DocumentPrintoutButton } from "./document-printout-button.tsx"
import {
  PaymentDetailBuyer,
  PaymentDetailReceiptReplacement,
} from "./payment-detail-buyer.tsx"
import { PaymentDetailItems } from "./payment-detail-items.tsx"

const smallText = {
  fontSize: fontSize.xs,
  lineHeight: fontSize.xs,
  color: "muted-foreground",
} as const

/**
 * The payment's document in force, neither replaced nor cancelled: the one
 * its detail's footer prints, at hand without scrolling to it. A cancelled
 * one prints from its own block only.
 */
export const currentDocument = (view: PaymentDocumentsView) =>
  view.type === "issued"
    ? view.documents.find((document) => document.isStanding)
    : undefined

export function PaymentDetailDocuments({
  paymentId,
  footerPrints,
}: {
  readonly paymentId: PaymentId
  /** The screen's footer has "Print receipt" (`PaymentFooter`), not "Back to payment". */
  readonly footerPrints: boolean
}) {
  const { t } = useTranslation()
  const { view, notices, offersIssueHere, question } =
    usePaymentDocuments(paymentId)
  const documentPrint = usePrintDocument()

  if (view.type === "none") return null
  const inFooter = footerPrints ? currentDocument(view) : undefined
  const owed = owedDocument(view)
  const naming = itemsToName(owed)

  return (
    <Section title={t("paymentDetail.taxDocument.title")}>
      <Card testID="payment-detail-document">
        <CardContent gap={16}>
          {notices.map((notice) => (
            <Text
              key={notice}
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
            >
              {notice}
            </Text>
          ))}
          <DocumentQuestionButtons paymentId={paymentId} question={question} />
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
          {offersIssueHere ? <IssueHereButton paymentId={paymentId} /> : null}
          {view.type === "issued" &&
          view.receiptReplacement.type === "offered" ? (
            <PaymentDetailReceiptReplacement
              receiptId={view.receiptReplacement.receiptId}
            />
          ) : null}
          {view.type === "issued"
            ? view.documents.map((issued) => (
                <Fragment key={issued.id}>
                  <IssuedDocumentText
                    issued={issued}
                    documentPrint={documentPrint}
                    footerAction={
                      issued !== inFooter
                        ? undefined
                        : documentPrint === null
                          ? "handOut"
                          : "print"
                    }
                  />
                  {issued.replacedByNumber === null ? null : (
                    <Text
                      fontSize={fontSize.sm}
                      lineHeight={fontSize.sm}
                      color="muted-foreground"
                    >
                      {t("paymentDetail.taxDocument.replacedBy", {
                        number: issued.replacedByNumber,
                      })}
                    </Text>
                  )}
                  {issued.isCancellable ? (
                    <CancelDocumentButton
                      documentId={issued.id}
                      number={issued.content.number}
                    />
                  ) : null}
                  {issued.corrections.map((correction) => (
                    <IssuedDocumentText
                      key={correction.id}
                      issued={correction}
                      documentPrint={documentPrint}
                    />
                  ))}
                </Fragment>
              ))
            : null}
        </CardContent>
      </Card>
    </Section>
  )
}

const questionNoticeKeys = {
  document: "documentQuestion.detail.document",
  eet: "documentQuestion.detail.eet",
  declined: "documentQuestion.detail.declined",
} satisfies Record<DocumentQuestion["type"], TranslationKey>

/**
 * The paid screen's question while the payment is undecided, or "Issue a
 * document" on a declined one (tax-document/0027), behind `confirm`.
 */
function DocumentQuestionButtons({
  paymentId,
  question,
}: {
  readonly paymentId: PaymentId
  readonly question: DocumentQuestion | null
}) {
  const { t } = useTranslation()
  const { require } = useRequirePermission()
  const { answer } = useAnswerDocumentQuestion()
  if (question === null) return null

  return (
    <YStack gap={8} testID="payment-detail-document-question">
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        color="muted-foreground"
      >
        {t(questionNoticeKeys[question.type])}
      </Text>
      {question.buttons.map((button) => (
        <Button
          key={button.label}
          variant="outline"
          self="flex-start"
          label={t(button.label)}
          onPress={() =>
            void pressBehindPermission({
              permission: "confirm",
              require,
              action: "documentQuestion.accessAction",
              act: () => answer(paymentId, button.answer),
            })
          }
        />
      ))}
    </YStack>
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
      self="flex-start"
      label={t("paymentDetail.taxDocument.chooseRates")}
      onPress={() => void chooseRates()}
    />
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
      self="flex-start"
      label={t("paymentDetail.taxDocument.issueHere")}
      onPress={() => void issueHere()}
    />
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
  const confirm = useConfirm()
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
      self="flex-start"
      label={t("paymentDetail.taxDocument.cancel")}
      pending={isCancelling}
      onPress={() => void cancel()}
    />
  )
}

export function IssuedDocumentText({
  issued,
  documentPrint,
  footerAction,
}: {
  readonly issued: IssuedDocument
  readonly documentPrint: DocumentPrint | null
  /**
   * What the screen's "Print receipt" does with it (`ReceiptPrintButton`):
   * print it on the receipt printer, or print or share it as a PDF; the
   * block leaves that button out and keeps the other.
   */
  readonly footerAction?: "print" | "handOut"
}) {
  const { t } = useTranslation()
  const text = documentText(issued.content, issued.eet)
  const sending = useEetSending(issued)

  return (
    <YStack gap={12} testID={`document-${issued.content.number}`}>
      <YStack gap={2}>
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.semibold}
          color="foreground"
        >
          {text.heading}
        </Text>
        {text.taxStatus === null ? null : (
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            fontWeight={fontWeight.semibold}
            color="foreground"
          >
            {text.taxStatus}
          </Text>
        )}
        {text.seller.map((line) => (
          <Text key={line} {...smallText}>
            {line}
          </Text>
        ))}
      </YStack>
      <YStack gap={8}>
        {text.facts.map((fact) => (
          <DetailRow key={fact.label} label={fact.label} value={fact.value} />
        ))}
      </YStack>
      {text.buyer === null ? null : (
        <YStack gap={2}>
          <Text {...smallText}>{`${text.buyer.label}:`}</Text>
          {text.buyer.rows.map((row) => (
            <Text
              key={row}
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="foreground"
            >
              {row}
            </Text>
          ))}
        </YStack>
      )}
      <YStack gap={8}>
        {text.lines.map((line) => (
          <YStack key={line.id} gap={2}>
            <XStack justify="space-between" items="baseline" gap={8}>
              <Text
                flex={1}
                numberOfLines={1}
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                color="foreground"
              >
                {line.part === null
                  ? `${line.quantity}× ${line.name}`
                  : line.name}
              </Text>
              <Text
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                color="foreground"
              >
                {line.amount}
              </Text>
            </XStack>
            {line.part === null ? null : (
              <Text
                {...smallText}
              >{`${line.part.paid} ${line.part.ofTheLine}`}</Text>
            )}
            {line.unitPriceWithoutVat === null ? null : (
              <Text {...smallText}>{line.unitPriceWithoutVat}</Text>
            )}
            {line.discount === null ? null : (
              <XStack justify="space-between" gap={8}>
                <Text {...smallText}>{line.discount.label}</Text>
                <Text {...smallText}>{line.discount.value}</Text>
              </XStack>
            )}
            {line.rate === null && line.exemption === null ? null : (
              <Text {...smallText}>{line.rate ?? line.exemption}</Text>
            )}
          </YStack>
        ))}
      </YStack>
      {text.partOfPayment === null ? null : (
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          color="foreground"
        >
          {text.partOfPayment}
        </Text>
      )}
      {text.recap.length === 0 ? null : (
        <YStack gap={4}>
          {text.recap.map((row) => (
            <YStack key={row.rate} gap={2}>
              <XStack justify="space-between" gap={8}>
                <Text {...smallText}>{row.rate}</Text>
                <Text {...smallText}>{row.total}</Text>
              </XStack>
              {row.base === null || row.vat === null ? null : (
                <Text {...smallText}>
                  {`${documentRecapColumns.base} ${row.base} · ${documentRecapColumns.vat} ${row.vat}`}
                </Text>
              )}
            </YStack>
          ))}
        </YStack>
      )}
      <YStack gap={8}>
        {[
          text.total,
          ...text.belowTotal,
          ...(text.method === null ? [] : [text.method]),
          ...(text.eet === null ? [] : [text.eet]),
        ].map((row) => (
          <DetailRow key={row.label} label={row.label} value={row.value} />
        ))}
      </YStack>
      {/* The merchant's footer as the document froze it at issue
          (tax-document/0025), its blank lines kept. */}
      {text.footer.length === 0 ? null : (
        <Text {...smallText}>{text.footer.join("\n")}</Text>
      )}
      {documentPrint === null || footerAction === "print" ? null : (
        <Button
          variant="outline"
          label={t(
            sending
              ? "paymentDetail.taxDocument.sendingToEet"
              : "paymentDetail.taxDocument.print"
          )}
          disabled={sending}
          pending={documentPrint.isPrinting}
          onPress={() => void documentPrint.print(issued)}
        />
      )}
      {footerAction === "handOut" ? null : (
        <DocumentPrintoutButton issued={issued} />
      )}
      {/* Unlike the printout, also when the footer hands the document
          out: the footer has no digital receipt. */}
      <DocumentLinkButton issued={issued} />
    </YStack>
  )
}
