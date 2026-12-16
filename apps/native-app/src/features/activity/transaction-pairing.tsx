import { resolvePaymentTitle } from "@payky/app-shared/activity-history"
import { formatDateTime } from "@payky/app-shared/format-date"
import type { AccountTransactionPurpose } from "@payky/core/modules/account-transaction/account-transaction"
import { setAccountTransactionPurpose } from "@payky/core/modules/account-transaction/account-transaction-actions"
import type { AccountTransactionId } from "@payky/core/modules/account-transaction/account-transaction-types"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { claimManualReconciliation } from "@payky/core/modules/reconciliation-claim/reconciliation-claim-actions"
import { manualPairingCandidatesQuery } from "@payky/core/modules/reconciliation-claim/reconciliation-claim-queries"
import {
  type FiatCurrency,
  Integer,
  type TimestampMs,
} from "@payky/core/modules/shared/schema"
import { useAtomValue } from "jotai"
import { Text, XStack, YStack } from "tamagui"
import { accountAtom } from "../../atoms/account.ts"
import { Button } from "../../components/ui/button.tsx"
import { VerticalNav } from "../../components/vertical-nav.tsx"
import { useConfirm } from "../../hooks/use-confirm.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import { purposeLabelKeys } from "./transactions-page.tsx"

/** How many payments the pairing offers. */
const candidateLimit = 8

/** A payment the money may be, as the pairing lists it. */
interface Candidate {
  readonly id: PaymentId
  readonly title: string
  readonly amount: Integer
  readonly createdAt: string
}

/**
 * Which payment incoming money no payment claims is (navigation/0020): the
 * payments nearest its amount, each saying whether its amount is the same
 * or by how much it differs, and a button that pairs the money with the
 * first when its amount is the same. A pairing asks, then claims the money
 * for that payment as staff's own claim (`source: "manual"`), which makes
 * it paid and closes its bill once covered, as a claim the sync jobs write
 * does. Fiat money only (`currency` null for bitcoin, which is claimed
 * against a quote by the jobs alone, so only the mark below is offered for
 * it). Money that is no sale (a deposit, a returned deposit, anything
 * else) is marked so instead (account/0014), which takes it off the
 * unpaired money, and the mark can be taken back.
 */
export function TransactionPairing({
  transactionId,
  amount,
  currency,
  occurredAt,
  purpose,
}: {
  readonly transactionId: AccountTransactionId
  readonly amount: Integer
  /** Null for bitcoin: nothing to pair it with by hand. */
  readonly currency: FiatCurrency | null
  readonly occurredAt: TimestampMs
  readonly purpose: AccountTransactionPurpose | null
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const markPurpose = (next: AccountTransactionPurpose | null) =>
    runToast(async (run) => {
      await run.ok(
        setAccountTransactionPurpose({
          accountTransactionId: transactionId,
          purpose: next,
        })
      )
    })

  if (purpose !== null)
    return (
      <VerticalNav
        title={t("activity.transactions.pairing.title")}
        items={[
          {
            kind: "static",
            label: t("activity.transactions.pairing.notSale", {
              purpose: t(purposeLabelKeys[purpose]),
            }),
            action: (
              <Button
                size="sm"
                variant="outline"
                label={t("activity.transactions.purpose.undo")}
                onPress={() => void markPurpose(null)}
              />
            ),
          },
        ]}
      />
    )

  return (
    <YStack gap={16}>
      {currency === null ? null : (
        <Candidates
          transactionId={transactionId}
          amount={amount}
          currency={currency}
          occurredAt={occurredAt}
        />
      )}
      <YStack gap={8}>
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.semibold}
        >
          {t("activity.transactions.purpose.title")}
        </Text>
        <XStack flexWrap="wrap" gap={8}>
          {(["deposit", "depositReturn", "other"] as const).map((value) => (
            <Button
              key={value}
              variant="secondary"
              label={t(purposeLabelKeys[value])}
              onPress={() => void markPurpose(value)}
            />
          ))}
        </XStack>
      </YStack>
    </YStack>
  )
}

function Candidates({
  transactionId,
  amount,
  currency,
  occurredAt,
}: {
  readonly transactionId: AccountTransactionId
  readonly amount: Integer
  readonly currency: FiatCurrency
  readonly occurredAt: TimestampMs
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const account = useAtomValue(accountAtom)
  const confirm = useConfirm()
  const runToast = useRunToast()
  const nearest = useEvoluQuery(
    manualPairingCandidatesQuery(currency, amount, occurredAt, candidateLimit)
  ).data
  const candidates: ReadonlyArray<Candidate> = nearest.map((payment) => ({
    id: payment.id,
    title: resolvePaymentTitle(payment, t),
    amount: payment.amount,
    createdAt: payment.createdAt,
  }))
  const money = (value: Integer) => formatMoney({ value, currency }, locale)
  const [best] = candidates

  const pair = async (candidate: Candidate) => {
    const confirmed = await confirm({
      title: t("activity.transactions.pairing.confirm.title"),
      description: t("activity.transactions.pairing.confirm.description", {
        money: money(amount),
        payment: candidate.title,
        amount: money(candidate.amount),
      }),
      confirmLabel: t("activity.transactions.pairing.confirm.confirm"),
      cancelLabel: t("activity.transactions.pairing.confirm.cancel"),
    })
    if (!confirmed) return
    await runToast(async (run) => {
      await run.ok(
        claimManualReconciliation({
          paymentId: candidate.id,
          accountTransactionId: transactionId,
          deviceId: account.device.id,
        })
      )
    })
  }

  return (
    <YStack gap={8}>
      <VerticalNav
        title={t("activity.transactions.pairing.title")}
        items={candidates.map((candidate) => {
          const difference = amount - candidate.amount
          const match =
            difference === 0
              ? t("activity.transactions.pairing.sameAmount")
              : t("activity.transactions.pairing.difference", {
                  amount: `${difference > 0 ? "+" : "−"}${money(Integer(Math.abs(difference)))}`,
                })
          return {
            id: candidate.id,
            kind: "button" as const,
            accessibilityLabel: `${candidate.title}, ${money(candidate.amount)}, ${match}`,
            label: (
              <YStack gap={4}>
                <Text
                  numberOfLines={1}
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                  fontWeight={fontWeight.semibold}
                >
                  {candidate.title}
                </Text>
                <Text
                  numberOfLines={1}
                  fontSize={fontSize.xs}
                  lineHeight={fontSize.xs}
                  color={difference === 0 ? "success" : "muted-foreground"}
                >
                  {`${formatDateTime(new Date(candidate.createdAt), locale)} · ${match}`}
                </Text>
              </YStack>
            ),
            action: (
              <Text
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                fontWeight={fontWeight.semibold}
                fontVariant={["tabular-nums"]}
              >
                {money(candidate.amount)}
              </Text>
            ),
            onPress: () => void pair(candidate),
          }
        })}
        empty={
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
          >
            {t("activity.transactions.pairing.empty")}
          </Text>
        }
      />
      {best === undefined || best.amount !== amount ? null : (
        <Button
          size="lg"
          label={t("activity.transactions.pairing.pairWith", {
            payment: best.title,
          })}
          onPress={() => void pair(best)}
        />
      )}
    </YStack>
  )
}
