import {
  derivePaymentDetailState,
  type PaymentDetailRow,
  type PaymentDetailState,
} from "@payky/app-shared/activity-detail"
import {
  paymentMethodLabelKey,
  paymentStatusLabelKey,
} from "@payky/app-shared/activity-labels"
import { formatDateTime, formatTime } from "@payky/app-shared/format-date"
import { useNow } from "@payky/app-shared/use-now"
import {
  paymentDetailQuery,
  paymentReconciliationsQuery,
} from "@payky/core/modules/payment/payment-queries"
import { PaymentId } from "@payky/core/modules/payment/payment-types"
import { paymentNumberByPaymentIdQuery } from "@payky/core/modules/payment-number/payment-number-queries"
import {
  type NonNegativeInteger,
  TimestampMs,
} from "@payky/core/modules/shared/schema"
import { isSameDay } from "date-fns"
import { router, useLocalSearchParams } from "expo-router"
import Copy from "lucide-react-native/icons/copy"
import Ellipsis from "lucide-react-native/icons/ellipsis"
import Trash2 from "lucide-react-native/icons/trash-2"
import Undo2 from "lucide-react-native/icons/undo-2"
import { type ReactNode, Suspense, useMemo } from "react"
import { Text, XStack, YStack } from "tamagui"
import { AmountFigure } from "../../components/amount-figure.tsx"
import { CollisionAlert } from "../../components/collision-alert.tsx"
import { NotFoundCard } from "../../components/not-found-card.tsx"
import { screenPaddingX } from "../../components/screen.tsx"
import { Button } from "../../components/ui/button.tsx"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu.tsx"
import { Skeleton } from "../../components/ui/skeleton.tsx"
import { useCopyToClipboard } from "../../hooks/use-copy-to-clipboard.ts"
import { useEetLogOwnerId } from "../../hooks/use-eet-log-owner-id.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { usePreloadPaymentWait } from "../../hooks/use-preload-payment-wait.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney, formatMoneyParts } from "../../lib/format-money.ts"
import { fontSize, radius } from "../../theme/tokens.ts"
import { DetailScreen } from "./detail-parts.tsx"
import { PaymentClosing } from "./payment-closing.tsx"
import { usePaymentDelete } from "./payment-delete-button.tsx"
import {
  PaymentBillProgress,
  PaymentPaidLines,
} from "./payment-detail-bill.tsx"
import { PaymentDetailDocuments } from "./payment-detail-documents.tsx"
import { PaymentEetCards } from "./payment-detail-eet.tsx"
import { PaymentFacts } from "./payment-detail-facts.tsx"
import { PaymentHistory, PaymentTechnical } from "./payment-detail-history.tsx"
import { PaymentEetAttempts } from "./payment-eet-attempts.tsx"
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
  const preloadPaymentWait = usePreloadPaymentWait()
  // Nothing writes a row when a payment expires; see `useNow`.
  const now = useNow([payment?.expiresAt ?? null])

  const title =
    paymentNumber === undefined
      ? t("paymentDetail.title")
      : t("paymentDetail.number", { number: paymentNumber.serialNumber })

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

  const footer =
    status === "pending" ? (
      <PaymentFooter>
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
      </PaymentFooter>
    ) : status === "paid" &&
      !hasCancellationCollision &&
      !hasExcessSettlementCollision ? (
      <Suspense fallback={null}>
        <PaymentRefundFooter
          payment={payment}
          excess={excess}
          paymentMethodKinds={paymentMethodKinds}
        />
      </Suspense>
    ) : undefined

  return (
    <DetailScreen
      title={title}
      endAddon={<PaymentMenu paymentId={paymentId} />}
      footer={footer}
    >
      <YStack gap={16}>
        <PaymentHero payment={payment} state={state} />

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
            description={t("paymentDetail.excessCollision.description")}
          >
            <Button
              size="lg"
              label={t("paymentDetail.excessCollision.acknowledge")}
              pending={collision.excessResolvePending}
              onPress={() => void collision.acknowledgeExcess()}
            />
            <Button
              size="lg"
              variant="outline"
              label={t("paymentDetail.collision.refund")}
              onPress={collision.refund}
            />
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
        <PaymentDetailDocuments paymentId={paymentId} />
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
        <PaymentClosing
          paymentId={paymentId}
          withMoney={status === "paid" || reconciliations.length > 0}
        />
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
  const now = useNow(
    pendingExpiry === null
      ? []
      : [
          pendingExpiry,
          TimestampMs((Math.floor(Date.now() / 60_000) + 1) * 60_000),
        ]
  )
  const headline = formatMoneyParts(
    { value: payment.amount, currency: payment.currency },
    locale
  )
  const when = (value: Date) =>
    isSameDay(value, now)
      ? t("paymentDetail.hero.today", { time: formatTime(value, locale) })
      : formatDateTime(value, locale)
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

/** The header's ⋯ menu: copying the payment's id, and deleting the payment while it may be. */
function PaymentMenu({ paymentId }: { readonly paymentId: PaymentId }) {
  const { t } = useTranslation()
  const copy = useCopyToClipboard()
  const { canDelete, remove } = usePaymentDelete(paymentId)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            iconStart={Ellipsis}
            aria-label={t("paymentDetail.menu.more")}
          />
        }
      />
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          icon={Copy}
          onPress={() =>
            void copy(paymentId, {
              copied: t("paymentDetail.copied"),
              failed: t("paymentDetail.copyError"),
            })
          }
        >
          {t("paymentDetail.menu.copyId")}
        </DropdownMenuItem>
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
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The bar pinned under the detail, holding its one main action. */
function PaymentFooter({ children }: { readonly children: ReactNode }) {
  return (
    <YStack px={screenPaddingX} pt={12} pb={16}>
      {children}
    </YStack>
  )
}

/** "Refund money" in the footer, while the refund screen has anything to start. */
function PaymentRefundFooter({
  payment,
  excess,
  paymentMethodKinds,
}: {
  readonly payment: PaymentDetailRow
  readonly excess: NonNegativeInteger
  readonly paymentMethodKinds: ReadonlyArray<string>
}) {
  const { t } = useTranslation()
  const canStartRefund = usePaymentCanStartRefund({
    payment,
    excess,
    paymentMethodKinds,
  })
  if (!canStartRefund) return null
  return (
    <PaymentFooter>
      <Button
        size="lg"
        w="100%"
        variant="outline"
        iconStart={Undo2}
        label={t("paymentDetail.refunds.action")}
        onPress={() =>
          router.push({
            pathname: "/activity/[paymentId]/refund",
            params: { paymentId: payment.id },
          })
        }
      />
    </PaymentFooter>
  )
}
