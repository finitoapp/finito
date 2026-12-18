import type { BillCoverageMismatchReason } from "@payky/app-shared/activity-detail"
import { formatDateTime, formatTime } from "@payky/app-shared/format-date"
import { lineQuantity } from "@payky/app-shared/unit-labels"
import { deriveBillCoverageDelta } from "@payky/core/modules/bill/bill-utils"
import type { BillLineSummary } from "@payky/core/modules/bill-line/bill-line-summary"
import { deviceByIdQuery } from "@payky/core/modules/device/device-queries"
import type { DeviceId } from "@payky/core/modules/device/device-types"
import {
  type Currency,
  Integer,
  type NonNegativeInteger,
} from "@payky/core/modules/shared/schema"
import { isSameDay } from "date-fns"
import type { LucideIcon } from "lucide-react-native"
import Copy from "lucide-react-native/icons/copy"
import Ellipsis from "lucide-react-native/icons/ellipsis"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import type { ReactNode } from "react"
import { Text, View, XStack, YStack } from "tamagui"
import { DetailRow } from "../../components/detail-row.tsx"
import { FadeHeader } from "../../components/fade-header.tsx"
import { Screen, screenPaddingX } from "../../components/screen.tsx"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "../../components/ui/alert.tsx"
import { Button } from "../../components/ui/button.tsx"
import {
  Collapsible,
  CollapsibleChevron,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../../components/ui/collapsible.tsx"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { useDetailPanel } from "../../core/master-pane.ts"
import { useCopyToClipboard } from "../../hooks/use-copy-to-clipboard.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize, fontWeight, rowRule, shape } from "../../theme/tokens.ts"

/** The building blocks of the payment and bill detail screens. */

/**
 * Header and a scrolling column; `title` is already translated. `footer`
 * stays pinned under the column (`Screen`'s), for the screen's main action.
 */
export function DetailScreen({
  title,
  endAddon,
  footer,
  children,
}: {
  readonly title: string
  /** The header's trailing control. */
  readonly endAddon?: ReactNode
  readonly footer?: ReactNode
  readonly children: ReactNode
}) {
  return (
    <Screen footer={footer}>
      <FadeHeader title={title} endAddon={endAddon} />
      {children}
    </Screen>
  )
}

/**
 * The bar pinned under the detail, holding its main actions side by side;
 * in a panel beside a table, under a rule, as the mockups' (navigation/0020).
 */
export function DetailFooter({ children }: { readonly children: ReactNode }) {
  const panel = useDetailPanel()
  return (
    <XStack
      gap={8}
      px={screenPaddingX}
      pt={12}
      pb={16}
      {...(panel ? rowRule(false) : {})}
    >
      {children}
    </XStack>
  )
}

/**
 * The header's ⋯ menu: copying the record's `id`, then the screen's own
 * items (`children`).
 */
export function DetailMenu({
  id,
  children,
}: {
  readonly id: string
  readonly children?: ReactNode
}) {
  const { t } = useTranslation()
  const copy = useCopyToClipboard()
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
            void copy(id, {
              copied: t("paymentDetail.copied"),
              failed: t("paymentDetail.copyError"),
            })
          }
        >
          {t("paymentDetail.menu.copyId")}
        </DropdownMenuItem>
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * A moment in a detail's hero or facts: "today 9:50" on `now`'s day, the
 * date and time otherwise.
 */
export function formatDetailWhen(
  value: Date,
  now: Date,
  t: ReturnType<typeof useTranslation>["t"],
  locale: string
): string {
  return isSameDay(value, now)
    ? t("paymentDetail.hero.today", { time: formatTime(value, locale) })
    : formatDateTime(value, locale)
}

/** A fact row's icon on a 32 tile in the neutral fill. */
export function FactTile({ icon }: { readonly icon: LucideIcon }) {
  return (
    <View
      w={32}
      h={32}
      shrink={0}
      rounded={shape.control}
      bg="neutral-soft"
      items="center"
      justify="center"
    >
      <Icon icon={icon} size={16} />
    </View>
  )
}

/** The device row's value: the name the device synced, or a dash until it has. */
export function DeviceFactValue({ deviceId }: { readonly deviceId: DeviceId }) {
  const { t } = useTranslation()
  const [device] = useEvoluQuery(deviceByIdQuery(deviceId)).data
  return (
    <Text
      numberOfLines={1}
      fontSize={fontSize.sm}
      lineHeight={fontSize.sm}
      color="muted-foreground"
    >
      {device?.name ?? t("paymentDetail.emptyValue")}
    </Text>
  )
}

/**
 * How much of a bill is paid: a bar and "Paid X of Y · Z left", with the
 * caller's buttons (`children`) under them.
 */
export function PaidProgress({
  paid,
  total,
  currency,
  children,
}: {
  readonly paid: NonNegativeInteger
  readonly total: Integer
  readonly currency: Currency
  readonly children?: ReactNode
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const money = (value: number) =>
    formatMoney({ value: Integer(value), currency }, locale)
  return (
    <YStack gap={12}>
      <View h={6} rounded={shape.pill} bg="neutral-soft" overflow="hidden">
        <View
          h="100%"
          w={`${Math.min(100, Math.round((paid / total) * 100))}%`}
          rounded={shape.pill}
          bg="primary"
        />
      </View>
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        color="muted-foreground"
      >
        {t("paymentDetail.billProgress.summary", {
          paid: money(paid),
          total: money(total),
          remaining: money(total - paid),
        })}
      </Text>
      {children}
    </YStack>
  )
}

/** A row that is not shown at all while its value is absent. */
export function OptionalRow({
  label,
  value,
  mono,
}: {
  readonly label: string
  readonly value: string | null
  readonly mono?: boolean
}) {
  if (value === null) return null
  return <DetailRow label={label} value={value} mono={mono === true} />
}

/**
 * Identifiers and bookkeeping staff rarely need, collapsed by default, as
 * web's `PaymentDetailTechnical`: an xs muted trigger with a chevron.
 */
export function Technical({ children }: { readonly children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <Collapsible>
      <CollapsibleTrigger self="flex-start">
        <TechnicalTriggerLabel label={t("paymentDetail.technical")} />
      </CollapsibleTrigger>
      <CollapsibleContent gap={8} pt={8}>
        {children}
      </CollapsibleContent>
    </Collapsible>
  )
}

function TechnicalTriggerLabel({ label }: { readonly label: string }) {
  return (
    <XStack items="center" gap={4}>
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        fontWeight={fontWeight.medium}
        color="muted-foreground"
      >
        {label}
      </Text>
      <CollapsibleChevron size={14} color="muted-foreground" />
    </XStack>
  )
}

/** What `BillLines` draws of a line: a bill's, or a keypad sale's. */
export type BillLinesRow = Pick<
  BillLineSummary,
  "name" | "currency" | "unit" | "unitAmount" | "quantity" | "totalAmount"
> & { readonly id: string }

export function BillLines({
  summaries,
  emptyMessage,
}: {
  readonly summaries: ReadonlyArray<BillLinesRow>
  readonly emptyMessage: string
}) {
  const { t } = useTranslation()
  const locale = useLocale()

  if (summaries.length === 0)
    return (
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        color="muted-foreground"
      >
        {emptyMessage}
      </Text>
    )

  return (
    <YStack>
      {summaries.map((summary) => (
        <XStack
          key={summary.id}
          items="center"
          justify="space-between"
          gap={8}
          py={8}
        >
          <YStack flex={1} minW={0}>
            <Text
              numberOfLines={1}
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              fontWeight={fontWeight.medium}
            >
              {summary.name}
            </Text>
            <Text
              fontSize={fontSize.xs}
              lineHeight={fontSize.xs}
              color="muted-foreground"
            >
              {`${lineQuantity(summary, t, locale)} × ${formatMoney(
                {
                  value: summary.unitAmount,
                  currency: summary.currency,
                },
                locale
              )}`}
            </Text>
          </YStack>
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            fontWeight={fontWeight.semibold}
          >
            {formatMoney(
              { value: summary.totalAmount, currency: summary.currency },
              locale
            )}
          </Text>
        </XStack>
      ))}
    </YStack>
  )
}

/** "This bill's claimed total doesn't match its line total": expected vs. paid. */
export function BillCoverageWarning({
  coverage,
  expectedAmount,
  claimedSum,
  currency,
  reason = null,
  children,
}: {
  readonly coverage: "underpaid" | "overpaid"
  readonly expectedAmount: Integer
  readonly claimedSum: NonNegativeInteger
  readonly currency: Currency
  readonly reason?: BillCoverageMismatchReason | null
  readonly children?: ReactNode
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const isUnderpaid = coverage === "underpaid"
  const delta = deriveBillCoverageDelta(expectedAmount, claimedSum)

  return (
    <Alert variant="warning" icon={TriangleAlert}>
      <AlertTitle>
        {t(
          isUnderpaid
            ? "paymentDetail.bill.coverage.underpaid.title"
            : "paymentDetail.bill.coverage.overpaid.title"
        )}
      </AlertTitle>
      <AlertDescription>
        <Text fontSize="sm" lineHeight="sm" fontWeight="600">
          {t(
            isUnderpaid
              ? "paymentDetail.bill.coverage.delta.underpaid"
              : "paymentDetail.bill.coverage.delta.overpaid",
            { amount: formatMoney({ value: delta, currency }, locale) }
          )}
        </Text>
        {reason === null
          ? t(
              isUnderpaid
                ? "paymentDetail.bill.coverage.underpaid.fact"
                : "paymentDetail.bill.coverage.overpaid.fact"
            )
          : t(
              isUnderpaid
                ? "paymentDetail.bill.coverage.underpaid.factWithReason"
                : "paymentDetail.bill.coverage.overpaid.factWithReason",
              { reason: t(`paymentDetail.bill.coverage.reason.${reason}`) }
            )}
        <DetailRow
          label={t("paymentDetail.bill.coverage.expectedAmount")}
          value={formatMoney({ value: expectedAmount, currency }, locale)}
        />
        <DetailRow
          label={t("paymentDetail.bill.coverage.paidAmount")}
          value={formatMoney({ value: claimedSum, currency }, locale)}
        />
        {children}
      </AlertDescription>
    </Alert>
  )
}
