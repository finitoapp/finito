import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { useEetSending } from "@payky/app-shared/use-eet-sending"
import type {
  MethodGroup,
  MethodPolicy,
} from "@payky/core/modules/method-policy/method-policy-types"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import type { IssuedDocument } from "@payky/core/modules/tax-document/tax-document-utils"
import Printer from "lucide-react-native/icons/printer"
import { useState } from "react"
import { Text, YStack } from "tamagui"
import { Button } from "../../components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog.tsx"
import { useAccess } from "../../core/use-access.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { fontSize } from "../../theme/tokens.ts"
import { DocumentLinkButton } from "../shared/document-link-button.tsx"
import type {
  DocumentQuestion,
  DocumentQuestionButton,
} from "../shared/document-question.ts"
import { useAnswerDocumentQuestion } from "../shared/use-document-question.ts"
import { usePaymentDocuments } from "../shared/use-payment-documents.ts"
import {
  type DocumentPrint,
  usePrintDocument,
} from "../shared/use-print-document.ts"

export function PaidDocument({ paymentId }: { readonly paymentId: PaymentId }) {
  const { view, notices, question } = usePaymentDocuments(paymentId)
  const documentPrint = usePrintDocument()

  return (
    <>
      <PaidDocumentQuestion paymentId={paymentId} question={question} />
      {view.type === "waits" ? (
        <YStack gap={4} w="100%" testID="paid-document-waits">
          {notices.map((notice) => (
            <Text
              key={notice}
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
              text="center"
            >
              {notice}
            </Text>
          ))}
        </YStack>
      ) : null}
      {view.type === "issued"
        ? view.documents.map((issued) => (
            <PaidDocumentActions
              key={issued.id}
              issued={issued}
              documentPrint={documentPrint}
            />
          ))
        : null}
    </>
  )
}

/**
 * One issued document's way out: its printout, where a receipt printer is
 * set up, beside its digital receipt (document-link/0007). Both wait for the
 * EET answer (eet/0023), as one line instead of two disabled buttons.
 */
function PaidDocumentActions({
  issued,
  documentPrint,
}: {
  readonly issued: IssuedDocument
  readonly documentPrint: DocumentPrint | null
}) {
  const { t } = useTranslation()
  const sending = useEetSending(issued)
  return (
    <YStack gap={8} w="100%" testID={`paid-document-${issued.content.number}`}>
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        color="muted-foreground"
        text="center"
      >
        {t("activity.links.documentRow", { number: issued.content.number })}
      </Text>
      {sending ? (
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          color="muted-foreground"
          text="center"
        >
          {t("paymentDetail.taxDocument.sendingToEet")}
        </Text>
      ) : (
        <YStack gap={8} w="100%">
          {documentPrint === null ? null : (
            <Button
              size="lg"
              variant="outline"
              h={48}
              w="100%"
              iconStart={Printer}
              label={t("paymentDetail.taxDocument.print")}
              pending={documentPrint.isPrinting}
              onPress={() => void documentPrint.print(issued)}
            />
          )}
          <DocumentLinkButton issued={issued} />
        </YStack>
      )}
    </YStack>
  )
}

const nextTimeTitleKeys = {
  cash: "documentQuestion.nextTime.title.cash",
  card: "documentQuestion.nextTime.title.card",
  transfer: "documentQuestion.nextTime.title.transfer",
  bitcoin: "documentQuestion.nextTime.title.bitcoin",
  qerkoPayment: "documentQuestion.nextTime.title.qerkoPayment",
} satisfies Record<MethodGroup, TranslationKey>

const nextTimeChoices: ReadonlyArray<{
  readonly policy: MethodPolicy
  readonly label: TranslationKey
}> = [
  { policy: "ask", label: "documentQuestion.nextTime.ask" },
  { policy: "always", label: "documentQuestion.nextTime.always" },
  { policy: "never", label: "documentQuestion.nextTime.never" },
]

type Step =
  | { readonly type: "question" }
  | { readonly type: "nextTime"; readonly group: MethodGroup }
  /** Dismissed: the payment stays undecided and the screen offers it again. */
  | { readonly type: "closed" }
  | { readonly type: "answered" }

/**
 * The paid payment's one question (tax-document/0027) in a sheet, then
 * "next time?" for a group whose policy is unset, shown only to someone who
 * may change the receipt settings. It never holds checkout back: closed, the
 * payment stays undecided and the screen offers to reopen it.
 */
function PaidDocumentQuestion({
  paymentId,
  question,
}: {
  readonly paymentId: PaymentId
  readonly question: DocumentQuestion | null
}) {
  const { t } = useTranslation()
  const { effective } = useAccess()
  const { answer, saveNextTime } = useAnswerDocumentQuestion()
  const [step, setStep] = useState<Step>({ type: "question" })
  const asked = question?.type === "declined" ? null : question
  const close = () => setStep({ type: "closed" })

  // Each step moves on at the press, before the save resolves, so the
  // sheet does not close under the question the answer takes away.
  const answerWith = async ({ answer: given }: DocumentQuestionButton) => {
    if (asked === null) return
    setStep(
      asked.asksNextTime && effective.has("settings")
        ? { type: "nextTime", group: asked.group }
        : { type: "answered" }
    )
    if (!(await answer(paymentId, given))) close()
  }

  const chooseNextTime = async (group: MethodGroup, policy: MethodPolicy) => {
    setStep({ type: "answered" })
    await saveNextTime(group, policy)
  }

  return (
    <>
      {step.type === "closed" && asked !== null ? (
        <YStack gap={8} w="100%" items="center" testID="paid-document-later">
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
            text="center"
          >
            {t("documentQuestion.later.notice")}
          </Text>
          <Button
            variant="outline"
            w="100%"
            label={t("documentQuestion.later.open")}
            onPress={() => setStep({ type: "question" })}
          />
        </YStack>
      ) : null}
      <Dialog
        open={
          step.type === "nextTime" ||
          (step.type === "question" && asked !== null)
        }
        onOpenChange={(open) => {
          if (!open) close()
        }}
      >
        <DialogContent closeLabel={t("dialog.close")}>
          {step.type === "nextTime" ? (
            <>
              <DialogHeader>
                <DialogTitle>{t(nextTimeTitleKeys[step.group])}</DialogTitle>
                <DialogDescription>
                  {t("documentQuestion.nextTime.description")}
                </DialogDescription>
              </DialogHeader>
              <YStack gap={8} testID="paid-document-next-time">
                {nextTimeChoices.map((choice) => (
                  <Button
                    key={choice.policy}
                    size="lg"
                    variant="outline"
                    w="100%"
                    label={t(choice.label)}
                    onPress={() =>
                      void chooseNextTime(step.group, choice.policy)
                    }
                  />
                ))}
              </YStack>
            </>
          ) : asked === null ? null : (
            <>
              <DialogHeader>
                <DialogTitle>
                  {t(
                    asked.type === "eet"
                      ? "documentQuestion.eet.title"
                      : "documentQuestion.issue.title"
                  )}
                </DialogTitle>
                <DialogDescription>
                  {t("documentQuestion.closeNote")}
                </DialogDescription>
              </DialogHeader>
              <YStack gap={8} testID="paid-document-question">
                {asked.buttons.map((button) => (
                  <Button
                    key={button.label}
                    size="lg"
                    variant="outline"
                    w="100%"
                    label={t(button.label)}
                    onPress={() => void answerWith(button)}
                  />
                ))}
              </YStack>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
