import {
  derivePaymentDetailState,
  type PaymentDetailRow,
  type PaymentDetailState,
} from "@payky/app-shared/activity-detail"
import {
  paymentMethodLabelKey,
  paymentStatusLabelKey,
} from "@payky/app-shared/activity-labels"
import { formatTime } from "@payky/app-shared/format-date"
import { useEetSending } from "@payky/app-shared/use-eet-sending"
import { nextMinute, useNow } from "@payky/app-shared/use-now"
import { eetSalesByPaymentIdQuery } from "@payky/core/modules/eet/eet-queries"
import { isPaymentReportedTwice } from "@payky/core/modules/eet/eet-utils"
import {
  paymentDetailQuery,
  paymentReconciliationsQuery,
} from "@payky/core/modules/payment/payment-queries"
import { PaymentId } from "@payky/core/modules/payment/payment-types"
import { paymentNumberByPaymentIdQuery } from "@payky/core/modules/payment-number/payment-number-queries"
import { formatPaymentNumber } from "@payky/core/modules/payment-number/payment-number-utils"
import { repeatedTransferOf } from "@payky/core/modules/reconciliation-claim/reconciliation-claim-utils"
import type { NonNegativeInteger } from "@payky/core/modules/shared/schema"
import type { IssuedDocument } from "@payky/core/modules/tax-document/tax-document-utils"
import { router, useLocalSearchParams } from "expo-router"
import Banknote from "lucide-react-native/icons/banknote"
import Merge from "lucide-react-native/icons/merge"
import Printer from "lucide-react-native/icons/printer"
import Trash2 from "lucide-react-native/icons/trash-2"
import Undo2 from "lucide-react-native/icons/undo-2"
import { Suspense, useMemo } from "react"
import { Text, XStack, YStack } from "tamagui"
import { AmountFigure } from "../../components/amount-figure.tsx"
import { CollisionAlert } from "../../components/collision-alert.tsx"
import { NotFoundCard } from "../../components/not-found-card.tsx"
import { Button } from "../../components/ui/button.tsx"
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "../../components/ui/dropdown-menu.tsx"
import { Skeleton } from "../../components/ui/skeleton.tsx"
import { useEetLogOwnerId } from "../../hooks/use-eet-log-owner-id.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { usePreloadPaymentWait } from "../../hooks/use-preload-payment-wait.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney, formatMoneyParts } from "../../lib/format-money.ts"
import { fontSize, radius } from "../../theme/tokens.ts"
import { formatDetailWhen } from "../shared/format-detail-when.ts"
import { useHandOutDocument } from "../shared/use-hand-out-document.ts"
import { usePaymentDocuments } from "../shared/use-payment-documents.ts"
import { usePrintDocument } from "../shared/use-print-document.ts"
import {
  CashCorrectionDialog,
  useCashCorrection,
} from "./cash-correction-dialog.tsx"
import { DetailFooter, DetailMenu, DetailScreen } from "./detail-parts.tsx"
import { usePaymentDelete } from "./payment-delete-button.tsx"
import {
  PaymentBillProgress,
  PaymentPaidLines,
} from "./payment-detail-bill.tsx"
import {
  currentDocument,
  PaymentDetailDocuments,
} from "./payment-detail-documents.tsx"
import { PaymentEetCards } from "./payment-detail-eet.tsx"
import { PaymentFacts } from "./payment-detail-facts.tsx"
import { PaymentHistory, PaymentTechnical } from "./payment-detail-history.tsx"
import { PaymentEetAttempts } from "./payment-eet-attempts.tsx"
import { PaymentLinks } from "./payment-links.tsx"
import { PaymentRefunds, usePaymentCanStartRefund } from "./payment-refunds.tsx"
import { PaymentStatusBadge } from "./payment-status-display.tsx"
import { usePaymentCollisionActions } from "./use-payment-collision-actions.ts"
import {
  paymentBillCardQueries,
  paymentDetailQueries,
} from "./use-preload-payment-detail.ts"

/** `/activity/[paymentId]`: one payment, read-only. */
export function PaymentDetailPage() {
  const { t } = useTranslation()
  const { paymentId } = useLocalSearchParams<{ paymentId: string }>()
  const parsed = PaymentId.safeParse(paymentId)

  if (!parsed.success)
    return (
      <DetailScreen title={t("paymentDetail.title")}>
        <NotFoundCard messageKey="paymentDetail.invalidId" />
      </DetailScreen>
    )

  return (
    <Suspense
      fallback={
        <DetailScreen title={t("paymentDetail.title")}>
          <PaymentDetailSkeleton />
        </DetailScreen>
      }
    >
      <PaymentDetail paymentId={parsed.data} />
    </Suspense>
  )
}

/** The payment detail's outline while it loads: the hero and one card. */
export function PaymentDetailSkeleton() {
  return (
    <YStack gap={16}>
      <YStack items="center" gap={12} py={8}>
        <Skeleton w={72} h={22} rounded={radius.full} />
        <Skeleton w={180} h={52} rounded={radius.lg} />
        <Skeleton w={200} h={14} rounded={radius.sm} />
      </YStack>
      <Skeleton w="100%" h={160} rounded={radius.xl} />
    </YStack>
  )
}

function PaymentDetail({ paymentId }: { readonly paymentId: PaymentId }) {
  // The queries of this screen and of the blocks below that need only the
  // payment's id.
  const eetLogOwnerId = useEetLogOwnerId()
  usePreloadEvoluQueries(
    useMemo(
      () => paymentDetailQueries(paymentId, eetLogOwnerId),
      [paymentId, eetLogOwnerId]
    )
  )
  const { t } = useTranslation()
  const [payment] = useEvoluQuery(paymentDetailQuery(paymentId)).data
  const reconciliations = useEvoluQuery(
    paymentReconciliationsQuery(paymentId)
  ).data
  const eetSales = useEvoluQuery(eetSalesByPaymentIdQuery(paymentId)).data
  const [paymentNumber] = useEvoluQuery(
    paymentNumberByPaymentIdQuery(paymentId)
  ).data
  // The bill's blocks start together once the payment names its bill.
  const billId = payment?.billId ?? null
  usePreloadEvoluQueries(
    useMemo(
      () => (billId === null ? [] : paymentBillCardQueries(billId, paymentId)),
      [billId, paymentId]
    )
  )
  const collision = usePaymentCollisionActions(paymentId)
  const cashCorrection = useCashCorrection(paymentId, payment)
  const preloadPaymentWait = usePreloadPaymentWait()
  // Nothing writes a row when a payment expires; see `useNow`.
  const now = useNow([payment?.expiresAt ?? null])

  const title =
    paymentNumber === undefined
      ? t("paymentDetail.title")
      : t("paymentDetail.number", {
          number: formatPaymentNumber(paymentNumber),
        })

  // A deleted or never-synced id: the same page, not an error.
  if (payment === undefined)
    return (
      <DetailScreen title={title}>
        <NotFoundCard messageKey="paymentDetail.notFound" />
      </DetailScreen>
    )

  const state = derivePaymentDetailState({ payment, reconciliations, now })
  const {
    status,
    hasCancellationCollision,
    hasExcessSettlementCollision,
    excess,
    receivedTipAmount,
    paymentMethodKinds,
  } = state
  const isTransferRepeated = repeatedTransferOf(reconciliations) !== null
  // Merging would leave both sales in EET, which only a refund reverses
  // (payment/0048).
  const isReportedTwice = isTransferRepeated && isPaymentReportedTwice(eetSales)
  const canMergeTransfer = isTransferRepeated && !isReportedTwice
  const refundsFirst = isReportedTwice && !collision.isRefunded
  const refundButton = (
    <Button
      size="lg"
      variant={refundsFirst ? "default" : "outline"}
      label={t("paymentDetail.collision.refund")}
      onPress={collision.refund}
    />
  )

  const footer =
    status === "pending" ? (
      <DetailFooter>
        <Button
          size="lg"
          w="100%"
          label={t("paymentDetail.backToPayment")}
          onPress={() => {
            preloadPaymentWait(paymentId)
            router.push({
              pathname: "/payment/[paymentId]",
              params: { paymentId },
            })
          }}
        />
      </DetailFooter>
    ) : (
      <Suspense fallback={null}>
        <PaymentFooter
          payment={payment}
          excess={excess}
          paymentMethodKinds={paymentMethodKinds}
          refundable={
            status === "paid" &&
            !hasCancellationCollision &&
            !hasExcessSettlementCollision
          }
        />
      </Suspense>
    )

  return (
    <DetailScreen
      title={title}
      endAddon={
        <PaymentMenu
          paymentId={paymentId}
          onCorrectToCash={
            cashCorrection.canCorrect
              ? () => void cashCorrection.start()
              : undefined
          }
          onMergeTransfer={
            // The alert offers it until the excess is marked as resolved.
            canMergeTransfer && !hasExcessSettlementCollision
              ? () => void collision.mergeTransfer()
              : undefined
          }
        />
      }
      footer={footer}
    >
      <CashCorrectionDialog
        payment={payment}
        fromKind={cashCorrection.fromKind}
        onClose={cashCorrection.close}
      />
      <YStack gap={16}>
        <PaymentHero payment={payment} state={state} />
        <Suspense fallback={null}>
          <PaymentLinks
            paymentId={paymentId}
            billId={payment.billId}
            status={status}
            reconciliations={reconciliations}
          />
        </Suspense>

        {hasCancellationCollision ? (
          <CollisionAlert
            title={t("paymentDetail.collision.title")}
            description={t("paymentDetail.collision.description")}
          >
            <Button
              size="lg"
              label={t("paymentDetail.collision.markPaid")}
              pending={collision.resolvePending}
              onPress={() => void collision.confirmPaid()}
            />
            <Button
              size="lg"
              variant="outline"
              label={t("paymentDetail.collision.refund")}
              onPress={collision.refund}
            />
          </CollisionAlert>
        ) : null}
        {hasExcessSettlementCollision ? (
          <CollisionAlert
            title={t("paymentDetail.excessCollision.title")}
            description={t(
              isReportedTwice
                ? "paymentDetail.repeatedTransfer.reportedTwice"
                : isTransferRepeated
                  ? "paymentDetail.repeatedTransfer.description"
                  : "paymentDetail.excessCollision.description"
            )}
          >
            {refundsFirst ? refundButton : null}
            {canMergeTransfer ? (
              <Button
                size="lg"
                label={t("paymentDetail.repeatedTransfer.merge")}
                onPress={() => void collision.mergeTransfer()}
              />
            ) : null}
            <Button
              size="lg"
              variant={canMergeTransfer || refundsFirst ? "outline" : "default"}
              label={t("paymentDetail.excessCollision.acknowledge")}
              pending={collision.excessResolvePending}
              onPress={() => void collision.acknowledgeExcess()}
            />
            {refundsFirst ? null : refundButton}
          </CollisionAlert>
        ) : null}

        {/* Each block that reads queries of its own waits alone, not with the screen. */}
        {payment.billId === null ? null : (
          <Suspense fallback={null}>
            <PaymentBillProgress
              billId={payment.billId}
              paymentId={paymentId}
            />
          </Suspense>
        )}
        <Suspense fallback={null}>
          <PaymentFacts
            paymentId={paymentId}
            payment={payment}
            reconciliations={reconciliations}
            paymentMethodKinds={paymentMethodKinds}
            receivedTipAmount={receivedTipAmount}
          />
        </Suspense>
        <Suspense fallback={null}>
          <PaymentPaidLines
            paymentId={paymentId}
            billId={payment.billId}
            tipAmount={payment.tipAmount}
            amount={payment.amount}
            currency={payment.currency}
          />
        </Suspense>
        <PaymentRefunds
          payment={payment}
          excess={excess}
          isPaid={status === "paid"}
          paymentMethodKinds={paymentMethodKinds}
        />
        <PaymentDetailDocuments
          paymentId={paymentId}
          footerPrints={status !== "pending"}
        />
        <Suspense fallback={null}>
          <PaymentEetCards paymentId={paymentId} />
        </Suspense>
        <Suspense fallback={null}>
          <PaymentHistory
            paymentId={paymentId}
            payment={payment}
            reconciliations={reconciliations}
          />
        </Suspense>
        <PaymentEetAttempts paymentId={paymentId} />
        <Suspense fallback={null}>
          <PaymentTechnical
            paymentId={paymentId}
            payment={payment}
            reconciliations={reconciliations}
          />
        </Suspense>
      </YStack>
    </DetailScreen>
  )
}

/**
 * The payment at a glance, centered and on no card: its status as a pill,
 * its amount, and one muted line of how, when and what else (the tip, the
 * expiry of a pending payment, the cancel).
 */
function PaymentHero({
  payment,
  state,
}: {
  readonly payment: PaymentDetailRow
  readonly state: PaymentDetailState
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const { status, receivedTipAmount, paymentMethodKinds } = state
  const pendingExpiry =
    status === "pending" && payment.expiresAt !== null
      ? payment.expiresAt
      : null
  // Ticks each minute while pending, so "in N min" counts down.
  const now = useNow((at) =>
    pendingExpiry === null ? [] : [pendingExpiry, nextMinute(at)]
  )
  const headline = formatMoneyParts(
    { value: payment.amount, currency: payment.currency },
    locale
  )
  const when = (value: Date) => formatDetailWhen(value, now, t, locale)
  const money = (value: NonNegativeInteger) =>
    formatMoney({ value, currency: payment.currency }, locale)

  const subline = [
    ...paymentMethodKinds.map((kind) => t(paymentMethodLabelKey[kind])),
    when(new Date(payment.createdAt)),
    receivedTipAmount > 0
      ? t("paymentDetail.hero.tipIncluded", {
          amount: money(receivedTipAmount),
        })
      : null,
    ...(pendingExpiry === null
      ? []
      : [
          t("paymentDetail.hero.expires", {
            time: formatTime(new Date(pendingExpiry), locale),
          }),
          t("paymentDetail.hero.expiresIn", {
            minutes: Math.max(
              1,
              Math.ceil((pendingExpiry - now.getTime()) / 60_000)
            ),
          }),
        ]),
    payment.canceledAt === null
      ? null
      : t("paymentDetail.hero.canceled", {
          time: when(new Date(payment.canceledAt)),
        }),
  ]
    .filter((part) => part !== null)
    .join(" · ")

  return (
    <YStack items="center" gap={12} py={8}>
      {/* A row centers the badge, which aligns itself to the start. */}
      <XStack justify="center">
        <PaymentStatusBadge
          status={status}
          label={t(paymentStatusLabelKey[status])}
        />
      </XStack>
      <AmountFigure
        size="xl"
        align="center"
        number={headline.number}
        unit={headline.unit}
        unitFirst={headline.unitFirst}
        label={headline.text}
      />
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        color="muted-foreground"
        text="center"
      >
        {subline}
      </Text>
    </YStack>
  )
}

/**
 * The header's ⋯ menu: copying the payment's id, correcting a payment
 * confirmed by hand to cash (payment/0044) and saying that its two transfers
 * are one (payment/0047), kept here as they are rare, and deleting the
 * payment while it may be.
 */
function PaymentMenu({
  paymentId,
  onCorrectToCash,
  onMergeTransfer,
}: {
  readonly paymentId: PaymentId
  /** Left out for a payment that cannot be corrected. */
  readonly onCorrectToCash?: () => void
  /** Left out for a payment without a transfer recorded twice. */
  readonly onMergeTransfer?: () => void
}) {
  const { t } = useTranslation()
  const { canDelete, remove } = usePaymentDelete(paymentId)
  return (
    <DetailMenu id={paymentId}>
      {onCorrectToCash !== undefined ? (
        <DropdownMenuItem icon={Banknote} onPress={onCorrectToCash}>
          {t("paymentDetail.menu.correctToCash")}
        </DropdownMenuItem>
      ) : null}
      {onMergeTransfer !== undefined ? (
        <DropdownMenuItem icon={Merge} onPress={onMergeTransfer}>
          {t("paymentDetail.repeatedTransfer.merge")}
        </DropdownMenuItem>
      ) : null}
      {canDelete ? <DropdownMenuSeparator /> : null}
      {canDelete ? (
        <DropdownMenuItem
          variant="destructive"
          icon={Trash2}
          onPress={() => void remove()}
        >
          {t("paymentDetail.delete")}
        </DropdownMenuItem>
      ) : null}
    </DetailMenu>
  )
}

/**
 * "Print receipt": the payment's document on the receipt printer when one is
 * set up, or else printed or saved as a PDF from the browser (shared as a PDF
 * on a phone). The document's block keeps the other way.
 */
function ReceiptPrintButton({ issued }: { readonly issued: IssuedDocument }) {
  const { t } = useTranslation()
  const documentPrint = usePrintDocument()
  const documentHandOut = useHandOutDocument()
  const sending = useEetSending(issued)
  return (
    <Button
      flex={1}
      size="lg"
      variant="secondary"
      iconStart={Printer}
      label={t(
        sending
          ? "paymentDetail.taxDocument.sendingToEet"
          : "paymentDetail.taxDocument.printReceipt"
      )}
      disabled={sending}
      pending={
        documentPrint === null
          ? documentHandOut.isHandingOut
          : documentPrint.isPrinting
      }
      onPress={() =>
        void (documentPrint === null
          ? documentHandOut.handOut(issued)
          : documentPrint.print(issued))
      }
    />
  )
}

/**
 * The footer of a payment that waits for nothing: "Print receipt" for its
 * document, at hand without scrolling to it, and "Refund money" while the
 * refund screen has anything to start.
 */
function PaymentFooter({
  payment,
  excess,
  paymentMethodKinds,
  refundable,
}: {
  readonly payment: PaymentDetailRow
  readonly excess: NonNegativeInteger
  readonly paymentMethodKinds: ReadonlyArray<string>
  /** Paid, with no collision to settle first. */
  readonly refundable: boolean
}) {
  const { t } = useTranslation()
  const { view } = usePaymentDocuments(payment.id)
  const document = currentDocument(view)
  const canStartRefund = usePaymentCanStartRefund({
    payment,
    excess,
    paymentMethodKinds,
  })
  const refund = refundable && canStartRefund
  if (!refund && document === undefined) return null
  return (
    <DetailFooter>
      {document === undefined ? null : <ReceiptPrintButton issued={document} />}
      {refund ? (
        <Button
          flex={1}
          size="lg"
          variant="secondary"
          iconStart={Undo2}
          label={t("paymentDetail.refunds.action")}
          onPress={() =>
            router.push({
              pathname: "/activity/[paymentId]/refund",
              params: { paymentId: payment.id },
            })
          }
        />
      ) : null}
    </DetailFooter>
  )
}
