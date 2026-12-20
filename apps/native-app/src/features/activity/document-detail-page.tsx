import { paymentDocumentsQueries } from "@payky/app-shared/payment-documents"
import { useEetSending } from "@payky/app-shared/use-eet-sending"
import {
  eetReversalsByPaymentIdQuery,
  eetSalesByPaymentIdQuery,
} from "@payky/core/modules/eet/eet-queries"
import { documentImageQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { documentImageOf } from "@payky/core/modules/legal-entity/legal-entity-utils"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { paymentNumberByPaymentIdQuery } from "@payky/core/modules/payment-number/payment-number-queries"
import { formatPaymentNumber } from "@payky/core/modules/payment-number/payment-number-utils"
import { documentPrintRows } from "@payky/core/modules/tax-document/tax-document-print-rows"
import { documentsBesideDocumentQuery } from "@payky/core/modules/tax-document/tax-document-queries"
import { documentText } from "@payky/core/modules/tax-document/tax-document-text"
import { TaxDocumentId } from "@payky/core/modules/tax-document/tax-document-types"
import {
  issuedDocumentOf,
  readDocumentContent,
  type TaxDocumentOfPayment,
} from "@payky/core/modules/tax-document/tax-document-utils"
import { type Href, useLocalSearchParams } from "expo-router"
import Printer from "lucide-react-native/icons/printer"
import { Suspense } from "react"
import { Text, View, XStack, YStack } from "tamagui"
import { FadeHeader } from "../../components/fade-header.tsx"
import { LoadingView } from "../../components/loading-view.tsx"
import { NotFoundCard } from "../../components/not-found-card.tsx"
import { Screen } from "../../components/screen.tsx"
import { Button } from "../../components/ui/button.tsx"
import {
  type PressFillColors,
  pressFillClause,
  useFastTransition,
} from "../../components/ui/press-fill.tsx"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useOpenDetail } from "../../hooks/use-open-detail.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import type { ThemeColor } from "../../theme/themes.ts"
import { fontSize, fontWeight, shape } from "../../theme/tokens.ts"
import { DocumentLinkButton } from "../shared/document-link-button.tsx"
import { ReceiptPreview } from "../shared/receipt-preview.tsx"
import { usePaymentDocuments } from "../shared/use-payment-documents.ts"
import { usePrintDocument } from "../shared/use-print-document.ts"
import { DetailFooter } from "./detail-parts.tsx"
import { DocumentPrintoutButton } from "./document-printout-button.tsx"
import { documentHref } from "./documents-page.tsx"

interface BesideDocument extends TaxDocumentOfPayment {
  readonly paymentId: PaymentId
}

/** A link of the document's head: neutral, or a correction's red. */
interface DocumentChipData {
  readonly id: string
  readonly label: string
  readonly href: Href
  readonly tone: "neutral" | "destructive"
}

const chipFills = {
  neutral: {
    fill: { rest: "neutral-soft", pressed: "surface-raised" },
    color: "color",
  },
  destructive: {
    fill: { rest: "destructive-tint", pressed: "destructive-tint-pressed" },
    color: "destructive",
  },
} as const satisfies Record<
  DocumentChipData["tone"],
  { readonly fill: PressFillColors; readonly color: ThemeColor }
>

/**
 * `/accounting/documents/[documentId]`: one issued document (navigation/0020),
 * as the mockups draw it: its kind over its number, what it is tied to as
 * pills under them, each opening its own screen (the payment it was issued
 * for, the refund it corrects, the document it corrects or replaces and
 * those that correct or replace it, a correction in red), then the paper as
 * the printer prints it on a tinted ground, and printing again, sharing it
 * or its digital receipt in the footer, as tiles (document-link/0009).
 */
export function DocumentDetailPage() {
  const { t } = useTranslation()
  const { documentId } = useLocalSearchParams<{ documentId: string }>()
  const parsed = TaxDocumentId.safeParse(documentId)

  // Each branch draws its own `Screen`: the document's carries its footer.
  if (!parsed.success) return <NotFound />
  return (
    <Suspense
      fallback={
        <Screen>
          <FadeHeader title={t("activity.documents.detail.title")} />
          <LoadingView />
        </Screen>
      }
    >
      <DocumentDetail documentId={parsed.data} />
    </Suspense>
  )
}

function NotFound() {
  const { t } = useTranslation()
  return (
    <Screen>
      <FadeHeader title={t("activity.documents.detail.title")} />
      <NotFoundCard messageKey="activity.documents.detail.notFound" />
    </Screen>
  )
}

function DocumentDetail({
  documentId,
}: {
  readonly documentId: TaxDocumentId
}) {
  // Every document of its payment: this one, what it corrects or replaces
  // and what corrects or replaces it.
  const beside = useEvoluQuery(documentsBesideDocumentQuery(documentId)).data
  const document = beside.find((candidate) => candidate.id === documentId)
  if (document === undefined) return <NotFound />
  return <IssuedDocumentDetail document={document} beside={beside} />
}

function IssuedDocumentDetail({
  document,
  beside,
}: {
  readonly document: BesideDocument
  readonly beside: ReadonlyArray<BesideDocument>
}) {
  const { t } = useTranslation()
  const { paymentId } = document
  // `usePaymentDocuments` reads the payment's documents queries, the sales
  // and reversals among them.
  usePreloadEvoluQueries([
    ...paymentDocumentsQueries(paymentId),
    documentImageQuery,
    paymentNumberByPaymentIdQuery(paymentId),
  ])
  const sales = useEvoluQuery(eetSalesByPaymentIdQuery(paymentId)).data
  const reversals = useEvoluQuery(eetReversalsByPaymentIdQuery(paymentId)).data
  const [image] = useEvoluQuery(documentImageQuery).data
  const [paymentNumber] = useEvoluQuery(
    paymentNumberByPaymentIdQuery(paymentId)
  ).data
  const documentPrint = usePrintDocument()
  const { eetDue, showsEetCode } = usePaymentDocuments(paymentId)
  const issued = issuedDocumentOf({
    document,
    salesOfPayment: sales,
    reversalsOfPayment: reversals,
    eetDue,
    showsEetCode,
  })
  const sending = useEetSending(issued ?? undefined)

  if (issued === null) return <NotFound />

  const numberOf = (other: BesideDocument): string =>
    readDocumentContent(other.contentJson)?.number ?? other.id
  const documentChip = (
    other: BesideDocument,
    label: string,
    tone: DocumentChipData["tone"] = "neutral"
  ): DocumentChipData => ({
    id: `${other.id}-${label}`,
    label,
    href: documentHref(other.id),
    tone,
  })
  const original = beside.find(
    (other) => other.id === document.originalDocumentId
  )
  const replaced = beside.find(
    (other) => other.id === document.replacedDocumentId
  )
  const chips: ReadonlyArray<DocumentChipData> = [
    {
      id: "payment",
      label:
        paymentNumber === undefined
          ? t("activity.documents.detail.payment")
          : t("paymentDetail.number", {
              number: formatPaymentNumber(paymentNumber),
            }),
      href: { pathname: "/activity/[paymentId]", params: { paymentId } },
      tone: "neutral",
    },
    ...(document.refundId === null
      ? []
      : [
          {
            id: "refund",
            label: t("activity.documents.detail.refund"),
            href: {
              pathname: "/activity/[paymentId]/refunds/[refundId]",
              params: { paymentId, refundId: document.refundId },
            },
            tone: "neutral" as const,
          },
        ]),
    ...(original === undefined
      ? []
      : [
          documentChip(
            original,
            t("activity.documents.corrects", { number: numberOf(original) })
          ),
        ]),
    ...beside
      .filter((other) => other.originalDocumentId === document.id)
      .map((other) =>
        documentChip(
          other,
          t("activity.links.correctionRow", { number: numberOf(other) }),
          "destructive"
        )
      ),
    ...(replaced === undefined
      ? []
      : [
          documentChip(
            replaced,
            t("activity.documents.detail.replaces", {
              number: numberOf(replaced),
            })
          ),
        ]),
    ...beside
      .filter((other) => other.replacedDocumentId === document.id)
      .map((other) =>
        documentChip(
          other,
          t("activity.documents.detail.replacedBy", {
            number: numberOf(other),
          })
        )
      ),
  ]
  const text = documentText(issued.content, issued.eet)

  return (
    <Screen
      footer={
        // Tiles, icon over label, as on the Paid screen (document-link/0009):
        // three buttons side by side fit a phone only so.
        <DetailFooter>
          {documentPrint === null ? null : (
            <Button
              flex={1}
              h={80}
              flexDirection="column"
              size="lg"
              variant="secondary"
              iconStart={Printer}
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
          <DocumentPrintoutButton issued={issued} tile />
          <DocumentLinkButton issued={issued} tile />
        </DetailFooter>
      }
    >
      <FadeHeader title={t("activity.documents.detail.title")} />
      <YStack gap={8}>
        <Text
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
        >
          {text.taxStatus ?? text.heading}
        </Text>
        <Text
          role="heading"
          fontSize={fontSize["2xl"]}
          lineHeight={fontSize["2xl"]}
          fontWeight={fontWeight.bold}
        >
          {issued.content.number}
        </Text>
        <XStack flexWrap="wrap" gap={6} pt={2}>
          {chips.map((chip) => (
            <DocumentChip key={chip.id} chip={chip} />
          ))}
        </XStack>
      </YStack>
      <YStack bg="neutral-soft" rounded={shape.card} p={20}>
        <ReceiptPreview
          rows={documentPrintRows(
            issued.content,
            issued.eet,
            documentImageOf(image)
          )}
        />
      </YStack>
    </Screen>
  )
}

/** A link in the document's head, a pill opening what it names. */
function DocumentChip({ chip }: { readonly chip: DocumentChipData }) {
  const openDetail = useOpenDetail()
  const transition = useFastTransition()
  const colors = chipFills[chip.tone]
  return (
    <View
      px={10}
      py={5}
      rounded={shape.pill}
      bg={pressFillClause(colors.fill)}
      transition={transition}
      cursor="web:pointer"
      role="link"
      aria-label={chip.label}
      onPress={() => openDetail(chip.href)}
    >
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        fontWeight={fontWeight.semibold}
        color={colors.color}
        numberOfLines={1}
      >
        {chip.label}
      </Text>
    </View>
  )
}
