import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { useDocumentEet } from "@payky/app-shared/use-eet-sending"
import type {
  MethodGroup,
  MethodPolicy,
} from "@payky/core/modules/method-policy/method-policy-types"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import type {
  DocumentEet,
  IssuedDocument,
} from "@payky/core/modules/tax-document/tax-document-utils"
import Check from "lucide-react-native/icons/check"
import ChevronRight from "lucide-react-native/icons/chevron-right"
import CircleHelp from "lucide-react-native/icons/circle-help"
import Clock from "lucide-react-native/icons/clock"
import Printer from "lucide-react-native/icons/printer"
import Smartphone from "lucide-react-native/icons/smartphone"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { useState } from "react"
import { ActivityIndicator } from "react-native"
import { Text, useTheme, XStack, YStack } from "tamagui"
import { Button } from "../../components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { useAccess } from "../../core/use-access.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import {
  control,
  edge,
  fontSize,
  fontWeight,
  shape,
} from "../../theme/tokens.ts"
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
import { answerHintKey } from "./paid-summary.ts"

export function PaidDocument({ paymentId }: { readonly paymentId: PaymentId }) {
  const { t } = useTranslation()
  const { view, notices, question } = usePaymentDocuments(paymentId)
  const documentPrint = usePrintDocument()

  return (
    <>
      <PaidDocumentQuestion paymentId={paymentId} question={question} />
      {question?.type === "declined" ? (
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          color="muted-foreground"
          text="center"
        >
          {t("documentQuestion.answer.withoutDocument")}
        </Text>
      ) : null}
      {view.type !== "issued" && view.type !== "none" && notices.length > 0 ? (
        <XStack
          gap={12}
          px={16}
          py={14}
          rounded={shape.card}
          bg={view.type === "notIssuedYet" ? "card" : "warning-fill"}
          {...edge("block")}
          testID={`paid-document-${view.type}`}
        >
          <Icon
            icon={view.type === "notIssuedYet" ? Smartphone : TriangleAlert}
            color={
              view.type === "notIssuedYet" ? "muted-foreground" : "warning"
            }
          />
          <YStack flex={1} gap={4}>
            {notices.map((notice) => (
              <Text
                key={notice}
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
              >
                {notice}
              </Text>
            ))}
          </YStack>
        </XStack>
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
 * One issued document's way out (document-link/0008): its number and EET
 * status as a header, then its printout, where a receipt printer is set up,
 * and its digital receipt as two tiles side by side. Both wait for the EET
 * answer (eet/0023).
 */
function PaidDocumentActions({
  issued,
  documentPrint,
}: {
  readonly issued: IssuedDocument
  readonly documentPrint: DocumentPrint | null
}) {
  const { t } = useTranslation()
  const theme = useTheme()
  const eet = useDocumentEet(issued)
  const sending = eet.type === "sending"
  return (
    <YStack gap={8} w="100%" testID={`paid-document-${issued.content.number}`}>
      <XStack justify="space-between" items="center" gap={12}>
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.bold}
          color="muted-foreground"
        >
          {t("activity.links.documentRow", { number: issued.content.number })}
        </Text>
        {eet.type === "none" ? null : (
          <XStack gap={6} items="center" aria-live="polite">
            {eet.type === "sending" ? (
              <ActivityIndicator
                size="small"
                color={theme["muted-foreground"].val}
              />
            ) : (
              <Icon
                icon={eet.type === "confirmed" ? Check : Clock}
                size={16}
                color={eet.type === "confirmed" ? "success" : "warning"}
              />
            )}
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
            >
              {t(eetStatusKeys[eet.type])}
            </Text>
          </XStack>
        )}
      </XStack>
      <XStack gap={8}>
        {documentPrint === null ? null : (
          <Button
            size="lg"
            variant="secondary"
            flex={1}
            h={80}
            flexDirection="column"
            iconStart={Printer}
            label={t("paymentDetail.taxDocument.print")}
            pending={documentPrint.isPrinting}
            disabled={sending}
            onPress={() => void documentPrint.print(issued)}
          />
        )}
        <DocumentLinkButton issued={issued} tile />
      </XStack>
      {eet.type === "waiting" ? (
        <Text
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
        >
          {t("paymentWait.eetWaitingNote")}
        </Text>
      ) : null}
    </YStack>
  )
}

const eetStatusKeys = {
  sending: "paymentDetail.taxDocument.sendingToEet",
  confirmed: "paymentWait.eetConfirmed",
  waiting: "paymentWait.eetWaiting",
} satisfies Record<Exclude<DocumentEet["type"], "none">, TranslationKey>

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
  readonly hint: TranslationKey
}> = [
  {
    policy: "ask",
    label: "documentQuestion.nextTime.ask",
    hint: "documentQuestion.nextTime.hint.ask",
  },
  {
    policy: "always",
    label: "documentQuestion.nextTime.always",
    hint: "documentQuestion.nextTime.hint.always",
  },
  {
    policy: "never",
    label: "documentQuestion.nextTime.never",
    hint: "documentQuestion.nextTime.hint.never",
  },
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
        <XStack
          gap={12}
          px={16}
          py={14}
          items="center"
          rounded={shape.card}
          bg="card"
          {...edge("block")}
          testID="paid-document-later"
        >
          <Icon icon={CircleHelp} color="warning" />
          <Text flex={1} fontSize={fontSize.sm} lineHeight={fontSize.sm}>
            {t("documentQuestion.later.notice")}
          </Text>
          <Button
            variant="outline"
            size="sm"
            label={t("documentQuestion.later.open")}
            onPress={() => setStep({ type: "question" })}
          />
        </XStack>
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
                  <ChoiceButton
                    key={choice.policy}
                    label={t(choice.label)}
                    hint={t(choice.hint)}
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
                {asked.buttons.map((button, index) => (
                  <ChoiceButton
                    key={button.label}
                    label={t(button.label)}
                    hint={t(answerHintKey(button))}
                    highlighted={index === asked.buttons.length - 1}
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

/**
 * One answer in the sheet: its label over what it does, so the cashier
 * knows before pressing; the question's last answer, the full one, stands
 * out on the accent's tint.
 */
function ChoiceButton({
  label,
  hint,
  highlighted = false,
  onPress,
}: {
  readonly label: string
  readonly hint: string
  readonly highlighted?: boolean
  readonly onPress: () => void
}) {
  return (
    <Button
      size="lg"
      variant="outline"
      w="100%"
      h="auto"
      minH={control.lg}
      justify="flex-start"
      aria-label={label}
      iconEnd={ChevronRight}
      {...(highlighted
        ? { fillColors: { rest: "accent-soft", pressed: "tile-primary-15" } }
        : {})}
      onPress={onPress}
    >
      <YStack flex={1} gap={2}>
        <Text
          fontSize={fontSize.base}
          lineHeight={fontSize.base}
          fontWeight={fontWeight.bold}
        >
          {label}
        </Text>
        <Text
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
        >
          {hint}
        </Text>
      </YStack>
    </Button>
  )
}
