import { formatDate, formatDateTime } from "@payky/app-shared/format-date"
import type { ClosingListRow } from "@payky/core/modules/closing/closing-queries"
import type {
  ClosingContent,
  ClosingEntryContent,
  HeldBackMovement,
  MovementKind,
} from "@payky/core/modules/closing/closing-types"
import {
  type ClosingTotals,
  closingNumberOf,
} from "@payky/core/modules/closing/closing-utils"
import { type Currency, Integer } from "@payky/core/modules/shared/schema"
import { taxRatePercentageToDecimalString } from "@payky/core/modules/tax-rate/tax-rate-utils"
import { parseISO } from "date-fns"
import type { ReactNode } from "react"
import { Text, XStack, YStack } from "tamagui"
import { DetailRow } from "../../components/detail-row.tsx"
import { Section } from "../../components/section.tsx"
import { Badge } from "../../components/ui/badge.tsx"
import { Card, CardContent } from "../../components/ui/card.tsx"
import { Separator } from "../../components/ui/separator.tsx"
import {
  VerticalNav,
  type VerticalNavItem,
} from "../../components/vertical-nav.tsx"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import {
  closingMethodLabelKey,
  movementKindLabelKey,
  paymentHref,
  type UnclosedMovement,
  unclosedReasonLabelKey,
} from "./closing-view.ts"

/** The building blocks of the Closings tab, the press and a closing's detail (closing/0008). */

export function useClosingMoney(): (
  amount: number,
  currency: Currency
) => string {
  const locale = useLocale()
  return (amount, currency) =>
    formatMoney({ value: Integer(amount), currency }, locale)
}

/** A list row's text: a title over an `xs` muted detail line. */
export function RowText({
  title,
  detail,
}: {
  readonly title: string
  readonly detail?: string
}) {
  return (
    <YStack gap={2}>
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={fontWeight.semibold}
        numberOfLines={1}
      >
        {title}
      </Text>
      {detail === undefined ? null : (
        <Text
          color="muted-foreground"
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          numberOfLines={1}
        >
          {detail}
        </Text>
      )}
    </YStack>
  )
}

/** A list row's trailing amount, after an optional badge. */
export function RowAmount({
  amount,
  badge,
}: {
  readonly amount: string
  readonly badge?: ReactNode
}) {
  return (
    <XStack items="center" gap={8}>
      {badge}
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={fontWeight.semibold}
      >
        {amount}
      </Text>
    </XStack>
  )
}

/** A movement as a row opening its payment: its kind, when, why and its money. */
export function useMovementItem(): (
  movement: Pick<
    UnclosedMovement,
    "movementKey" | "kind" | "paymentId" | "movedAt" | "currency" | "amount"
  > & { readonly reason?: UnclosedMovement["reason"] },
  badge?: ReactNode
) => VerticalNavItem {
  const { t } = useTranslation()
  const locale = useLocale()
  const money = useClosingMoney()
  return (movement, badge) => ({
    id: movement.movementKey,
    kind: "link",
    href: paymentHref(movement.paymentId),
    label: (
      <RowText
        title={t(movementKindLabelKey[movement.kind])}
        detail={[
          formatDateTime(new Date(movement.movedAt), locale),
          movement.reason === undefined
            ? null
            : t(unclosedReasonLabelKey[movement.reason]),
        ]
          .filter((part): part is string => part !== null)
          .join(" · ")}
      />
    ),
    action: (
      <RowAmount
        amount={money(movement.amount, movement.currency)}
        badge={badge}
      />
    ),
  })
}

/** What a press held back, with why (closing/0004). */
export function HeldBackList({
  heldBack,
}: {
  readonly heldBack: ReadonlyArray<HeldBackMovement>
}) {
  const { t } = useTranslation()
  const movementItem = useMovementItem()
  if (heldBack.length === 0) return null
  return (
    <VerticalNav
      title={t("closing.heldBack.title")}
      items={heldBack.map((movement) => movementItem(movement))}
    />
  )
}

/** The negative entries that take a double take back out, each naming the closing that took it twice (closing/0002). */
export function CorrectionList({
  entries,
  closings,
}: {
  readonly entries: ReadonlyArray<{
    readonly movementKey: string
    readonly kind: MovementKind
    readonly paymentId: string
    readonly correctsClosingId: string | null
    readonly content: ClosingEntryContent
  }>
  readonly closings: ReadonlyArray<ClosingListRow>
}) {
  const { t } = useTranslation()
  const movementItem = useMovementItem()
  const numbers = new Map<string, string | null>(
    closings.map((closing) => [closing.id, closingNumberOf(closing)])
  )
  const corrections = entries.filter((entry) => entry.kind === "correction")
  if (corrections.length === 0) return null
  return (
    <VerticalNav
      title={t("closing.corrections.title")}
      items={corrections.map((entry) => {
        const number =
          entry.correctsClosingId === null
            ? null
            : (numbers.get(entry.correctsClosingId) ?? null)
        return movementItem(
          { ...entry, ...entry.content },
          number === null ? undefined : (
            <Badge variant="outline" label={number} />
          )
        )
      })}
    />
  )
}

/**
 * A closing's totals, computed from its entries (`closingTotals`), and the
 * facts it froze: per currency the takings by kind and method, then VAT by
 * rate and day of supply, the devices, the cash and the owner's deposit
 * for bitcoin (closing/0006), and the documents it names. The same for the
 * press's preview and a closing made.
 */
export function ClosingSummary({
  totals,
  content,
}: {
  readonly totals: ClosingTotals
  readonly content: Pick<ClosingContent, "cashMovement" | "ownerDeposits">
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const money = useClosingMoney()
  const several = totals.currencies.length > 1
  const vatRows = totals.currencies.flatMap((currency) =>
    currency.vat.map((row) => ({ ...row, currency: currency.currency }))
  )
  const devices = totals.currencies.flatMap((currency) =>
    currency.byDevice.map((row) => ({ ...row, currency: currency.currency }))
  )

  return (
    <>
      {totals.currencies.length === 0 ? (
        <Section title={t("closing.totals.title")}>
          <Card>
            <CardContent>
              <Text
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                color="muted-foreground"
              >
                {t("closing.totals.empty")}
              </Text>
            </CardContent>
          </Card>
        </Section>
      ) : (
        totals.currencies.map((currency) => (
          <Section
            key={currency.currency}
            title={
              several
                ? `${t("closing.totals.title")} · ${currency.currency}`
                : t("closing.totals.title")
            }
          >
            <Card>
              <CardContent gap={12}>
                <DetailRow
                  label={t("closing.totals.total")}
                  value={money(currency.amount, currency.currency)}
                  emphasize
                />
                {currency.byKind.map((row) => (
                  <DetailRow
                    key={row.kind}
                    label={t(movementKindLabelKey[row.kind])}
                    value={t("closing.countAndAmount", {
                      count: String(row.count),
                      amount: money(row.amount, currency.currency),
                    })}
                  />
                ))}
                <Separator />
                {currency.byMethod.map((row) => (
                  <DetailRow
                    key={row.method}
                    label={t(closingMethodLabelKey[row.method])}
                    value={money(row.amount, currency.currency)}
                  />
                ))}
                <Separator />
                <DetailRow
                  label={t("closing.totals.goods")}
                  value={money(currency.goods, currency.currency)}
                />
                {(
                  [
                    ["closing.totals.tips", currency.tip],
                    ["closing.totals.rounding", currency.rounding],
                    ["closing.totals.overpayment", currency.overpayment],
                  ] as const
                ).map(([label, amount]) =>
                  amount === 0 ? null : (
                    <DetailRow
                      key={label}
                      label={t(label)}
                      value={money(amount, currency.currency)}
                    />
                  )
                )}
                {currency.lateCount === 0 ? null : (
                  <DetailRow
                    label={t("closing.totals.late")}
                    value={String(currency.lateCount)}
                  />
                )}
              </CardContent>
            </Card>
          </Section>
        ))
      )}

      {vatRows.length === 0 ? null : (
        <Section title={t("closing.vat.title")}>
          <Card>
            <CardContent gap={12}>
              {vatRows.map((row) => (
                <DetailRow
                  key={`${row.currency}|${row.suppliedOn}|${row.ratePercentage}`}
                  label={[
                    row.ratePercentage === null
                      ? t("closing.vat.noRate")
                      : t("closing.vat.rate", {
                          rate: taxRatePercentageToDecimalString(
                            row.ratePercentage
                          ),
                        }),
                    formatDate(parseISO(row.suppliedOn), locale),
                  ].join(" · ")}
                  value={t("closing.vat.value", {
                    total: money(row.total, row.currency),
                    tax: money(row.tax, row.currency),
                  })}
                />
              ))}
            </CardContent>
          </Card>
        </Section>
      )}

      {devices.length === 0 ? null : (
        <Section title={t("closing.devices.title")}>
          <Card>
            <CardContent gap={12}>
              {devices.map((row) => (
                <DetailRow
                  key={`${row.currency}|${row.deviceId}`}
                  label={
                    row.deviceName ??
                    t(
                      row.deviceId === null
                        ? "closing.devices.app"
                        : "closing.devices.unknown"
                    )
                  }
                  value={t("closing.countAndAmount", {
                    count: String(row.count),
                    amount: money(row.amount, row.currency),
                  })}
                />
              ))}
            </CardContent>
          </Card>
        </Section>
      )}

      <Section title={t("closing.cash.title")}>
        <Card>
          <CardContent gap={12}>
            {content.cashMovement.length === 0 ? (
              <DetailRow
                label={t("closing.cash.movement")}
                value={t("closing.cash.none")}
              />
            ) : (
              content.cashMovement.map((row) => (
                <DetailRow
                  key={row.currency}
                  label={t("closing.cash.movement")}
                  value={money(row.amount, row.currency)}
                  emphasize
                />
              ))
            )}
            {content.ownerDeposits.map((deposit) => (
              <YStack key={deposit.currency} gap={4}>
                <DetailRow
                  label={t("closing.ownerDeposit.title")}
                  value={money(
                    deposit.bitcoin + deposit.carried,
                    deposit.currency
                  )}
                />
                <Text
                  fontSize={fontSize.xs}
                  lineHeight={fontSize.xs}
                  color={deposit.confirmed ? "muted-foreground" : "warning"}
                >
                  {[
                    t(
                      deposit.confirmed
                        ? "closing.ownerDeposit.confirmed"
                        : "closing.ownerDeposit.owed"
                    ),
                    deposit.carried === 0
                      ? null
                      : t("closing.ownerDeposit.carried", {
                          amount: money(deposit.carried, deposit.currency),
                        }),
                  ]
                    .filter((part): part is string => part !== null)
                    .join(" · ")}
                </Text>
              </YStack>
            ))}
            {totals.documentNumbers === null ? null : (
              <DetailRow
                label={t("closing.documents")}
                value={`${totals.documentNumbers.first} – ${totals.documentNumbers.last}`}
              />
            )}
          </CardContent>
        </Card>
      </Section>
    </>
  )
}
