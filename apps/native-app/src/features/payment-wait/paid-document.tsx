import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { pressBehindPermission } from "@payky/app-shared/payment-documents"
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
import Clock from "lucide-react-native/icons/clock"
import FileX from "lucide-react-native/icons/file-x"
import Printer from "lucide-react-native/icons/printer"
import QrCodeIcon from "lucide-react-native/icons/qr-code"
import Smartphone from "lucide-react-native/icons/smartphone"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { useEffect, useState } from "react"
import { ActivityIndicator } from "react-native"
import { Text, useTheme, XStack, YStack } from "tamagui"
import { Button } from "../../components/ui/button.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { Switch } from "../../components/ui/switch.tsx"
import { useAccess, useRequirePermission } from "../../core/use-access.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { edge, fontSize, fontWeight, shape } from "../../theme/tokens.ts"
import { DocumentLinkButton } from "../shared/document-link-button.tsx"
import type {
  DocumentAnswer,
  DocumentQuestion,
} from "../shared/document-question.ts"
import { useAnswerDocumentQuestion } from "../shared/use-document-question.ts"
import { usePaymentDocuments } from "../shared/use-payment-documents.ts"
import {
  type DocumentPrint,
  usePrintDocument,
} from "../shared/use-print-document.ts"
import { documentActionsOf } from "./paid-summary.ts"

/**
 * What a press on a document's action still owes once the answer has
 * issued it (design/0020): its printout or its digital receipt.
 */
type DocumentIntent = "print" | "link"

/** The answer just given, offered for its group from now on. */
interface NextTime {
  readonly group: MethodGroup
  readonly policy: Exclude<MethodPolicy, "ask">
}

export function PaidDocument({ paymentId }: { readonly paymentId: PaymentId }) {
  const { view, notices, question } = usePaymentDocuments(paymentId)
  const documentPrint = usePrintDocument()
  const [intent, setIntent] = useState<DocumentIntent | null>(null)
  const [nextTime, setNextTime] = useState<NextTime | null>(null)

  return (
    <>
      <PaidDocumentQuestion
        paymentId={paymentId}
        question={question}
        documentPrint={documentPrint}
        onIntent={setIntent}
        onNextTime={setNextTime}
      />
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
      {/* A document issued while EET is still asked waits under the
          question's own tiles, so the screen shows one row of them. */}
      {view.type === "issued" && question === null
        ? view.documents.map((issued, index) => (
            <PaidDocumentActions
              key={issued.id}
              issued={issued}
              documentPrint={documentPrint}
              intent={index === 0 ? intent : null}
              onIntentDone={() => setIntent(null)}
            />
          ))
        : null}
      {nextTime === null ? null : (
        <NextTimeOffer nextTime={nextTime} onDone={() => setNextTime(null)} />
      )}
    </>
  )
}

/**
 * One issued document's way out (document-link/0008): its number and EET
 * status as a header, then its printout, where a receipt printer is set up,
 * and its digital receipt as two tiles side by side. Both wait for the EET
 * answer (tax-document/0036), and so does what a press on the question's actions
 * still owes (`intent`, design/0020), which runs once and only then.
 */
function PaidDocumentActions({
  issued,
  documentPrint,
  intent,
  onIntentDone,
}: {
  readonly issued: IssuedDocument
  readonly documentPrint: DocumentPrint | null
  readonly intent: DocumentIntent | null
  readonly onIntentDone: () => void
}) {
  const { t } = useTranslation()
  const theme = useTheme()
  const eet = useDocumentEet(issued)
  const sending = eet.type === "sending"
  const due = sending ? null : intent
  useEffect(() => {
    if (due === null) return
    onIntentDone()
    if (due === "print") void documentPrint?.print(issued)
  }, [due, onIntentDone, documentPrint, issued])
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
            pending={documentPrint.isPrinting || intent === "print"}
            disabled={sending}
            onPress={() => void documentPrint.print(issued)}
          />
        )}
        <DocumentLinkButton issued={issued} tile publishNow={due === "link"} />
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

const nextTimePolicyKeys = {
  always: "documentQuestion.nextTime.alwaysWith",
  never: "documentQuestion.nextTime.alwaysWithout",
} satisfies Record<Exclude<MethodPolicy, "ask">, TranslationKey>

/**
 * The paid payment's one question (tax-document/0027) in the page, never
 * over it (design/0020): the document's own actions answer it, Print and
 * Receipt to phone going on to their action once the document is issued,
 * beside "Issue only" and "Without document"; EET is a switch while the
 * question leaves it to staff. A declined payment shows so, with "Issue a
 * document" behind `confirm` as in the payment detail. A group whose policy
 * is unset then offers the answer just given for next time, only to someone
 * who may change the receipt settings. Nothing holds checkout back: Back to
 * terminal leaves the payment undecided.
 */
function PaidDocumentQuestion({
  paymentId,
  question,
  documentPrint,
  onIntent,
  onNextTime,
}: {
  readonly paymentId: PaymentId
  readonly question: DocumentQuestion | null
  readonly documentPrint: DocumentPrint | null
  readonly onIntent: (intent: DocumentIntent | null) => void
  readonly onNextTime: (nextTime: NextTime | null) => void
}) {
  const { t } = useTranslation()
  const { effective } = useAccess()
  const { require } = useRequirePermission()
  const { answer } = useAnswerDocumentQuestion()
  // The question just answered, hidden at the press before the save
  // resolves, so a second press cannot answer it again.
  const [answered, setAnswered] = useState<DocumentQuestion["type"] | null>(
    null
  )
  const [reissuing, setReissuing] = useState(false)
  const [reportEet, setReportEet] = useState(true)
  const asked = question?.type === answered ? null : question

  const answerWith = async (
    given: DocumentAnswer,
    intent: DocumentIntent | null
  ) => {
    if (asked === null) return
    setAnswered(asked.type)
    onIntent(intent)
    if (asked.asksNextTime && effective.has("settings")) {
      onNextTime({
        group: asked.group,
        policy: given.issue === "yes" ? "always" : "never",
      })
    }
    if (!(await answer(paymentId, given))) {
      setAnswered(null)
      onIntent(null)
      onNextTime(null)
    }
  }

  return (
    <>
      {asked?.type === "declined" && !reissuing ? (
        <XStack
          gap={12}
          pl={16}
          pr={12}
          py={12}
          items="center"
          rounded={shape.card}
          bg="card"
          {...edge("block")}
          testID="paid-document-declined"
        >
          <Icon icon={FileX} color="muted-foreground" />
          <YStack flex={1} gap={2}>
            <Text
              fontSize={fontSize.base}
              lineHeight={fontSize.base}
              fontWeight={fontWeight.bold}
            >
              {t("documentQuestion.answer.withoutDocument")}
            </Text>
            <Text
              fontSize={fontSize.xs}
              lineHeight={fontSize.xs}
              color="muted-foreground"
            >
              {t("documentQuestion.hint.withoutDocument")}
            </Text>
          </YStack>
          <Button
            variant="outline"
            size="sm"
            label={t("documentQuestion.answer.issue")}
            onPress={() =>
              void pressBehindPermission({
                permission: "confirm",
                require,
                action: "documentQuestion.accessAction",
                act: async () => setReissuing(true),
              })
            }
          />
        </XStack>
      ) : asked === null ? null : (
        <DocumentQuestionActions
          question={asked}
          documentPrint={documentPrint}
          reportEet={reportEet}
          onReportEetChange={setReportEet}
          onAnswer={(given, intent) => void answerWith(given, intent)}
        />
      )}
    </>
  )
}

/**
 * "Next time?" for a group whose policy is unset (tax-document/0027): the
 * answer just given, or "Ask again" (design/0020). Leaving it changes
 * nothing.
 */
function NextTimeOffer({
  nextTime,
  onDone,
}: {
  readonly nextTime: NextTime
  readonly onDone: () => void
}) {
  const { t } = useTranslation()
  const { saveNextTime } = useAnswerDocumentQuestion()
  const choose = async (policy: MethodPolicy) => {
    onDone()
    await saveNextTime(nextTime.group, policy)
  }
  return (
    <YStack
      gap={10}
      p={12}
      pl={16}
      rounded={shape.card}
      bg="card"
      {...edge("block")}
      testID="paid-document-next-time"
    >
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={fontWeight.bold}
      >
        {t(nextTimeTitleKeys[nextTime.group])}
      </Text>
      <XStack gap={8}>
        <Button
          variant="secondary"
          flex={1}
          label={t(nextTimePolicyKeys[nextTime.policy])}
          onPress={() => void choose(nextTime.policy)}
        />
        <Button
          variant="outline"
          flex={1}
          label={t("documentQuestion.nextTime.ask")}
          onPress={() => void choose("ask")}
        />
      </XStack>
    </YStack>
  )
}

/**
 * The question as the document's actions (design/0020): its title with the
 * EET switch beside it while EET is left to staff, Print (where a receipt
 * printer is set up) and Receipt to phone as tiles, then "Issue only" and
 * "Without document" where the question has it.
 */
function DocumentQuestionActions({
  question,
  documentPrint,
  reportEet,
  onReportEetChange,
  onAnswer,
}: {
  readonly question: DocumentQuestion
  readonly documentPrint: DocumentPrint | null
  readonly reportEet: boolean
  readonly onReportEetChange: (reportEet: boolean) => void
  readonly onAnswer: (
    answer: DocumentAnswer,
    intent: DocumentIntent | null
  ) => void
}) {
  const { t } = useTranslation()
  const actions = documentActionsOf(question.buttons)
  const { issue, issueWithoutEet, withoutDocument } = actions
  if (issue === null) return null
  const issueThen = (intent: DocumentIntent | null) =>
    onAnswer(
      reportEet || issueWithoutEet === null ? issue : issueWithoutEet,
      intent
    )

  return (
    <YStack gap={8} w="100%" testID="paid-document-question">
      <XStack justify="space-between" items="center" gap={12} minH={28}>
        <Text
          flex={1}
          fontSize={fontSize.base}
          lineHeight={fontSize.base}
          fontWeight={fontWeight.bold}
          role="heading"
        >
          {t(
            question.type === "eet"
              ? "documentQuestion.eet.title"
              : "documentQuestion.issue.title"
          )}
        </Text>
        {issueWithoutEet === null ? null : (
          <XStack gap={8} items="center">
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              fontWeight={fontWeight.semibold}
            >
              {t("documentQuestion.answer.reportEet")}
            </Text>
            <Switch
              checked={reportEet}
              onCheckedChange={onReportEetChange}
              aria-label={t("documentQuestion.answer.reportEet")}
            />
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
            onPress={() => issueThen("print")}
          />
        )}
        <Button
          size="lg"
          variant="secondary"
          flex={1}
          h={80}
          flexDirection="column"
          iconStart={QrCodeIcon}
          label={t("paymentDetail.taxDocument.digitalReceipt.toPhone")}
          onPress={() => issueThen("link")}
        />
      </XStack>
      <XStack gap={8}>
        <Button
          variant="outline"
          flex={1}
          label={t(
            question.type === "eet"
              ? "documentQuestion.withoutPrint"
              : "documentQuestion.issueOnly"
          )}
          onPress={() => issueThen(null)}
        />
        {withoutDocument === null ? null : (
          <Button
            variant="outline"
            flex={1}
            label={t("documentQuestion.answer.withoutDocument")}
            onPress={() => onAnswer(withoutDocument, null)}
          />
        )}
      </XStack>
      {question.type === "eet" ? null : (
        <Text
          px={4}
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
        >
          {t("documentQuestion.actionsNote")}
        </Text>
      )}
    </YStack>
  )
}
