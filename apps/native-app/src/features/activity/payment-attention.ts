import type {
  PaymentHistoryIssueFlags,
  PaymentHistoryRow,
  PaymentHistoryRowState,
} from "@payky/app-shared/activity-history"
import type { AccountTransactionKind } from "@payky/core/modules/account-transaction/account-transaction-types"
import { awaitingMoneyWindowDays } from "@payky/core/modules/payment/payment-links-queries"
import { toPaymentCurrencyAmount } from "@payky/core/modules/shared/claimed-amount"
import type { FiatCurrency } from "@payky/core/modules/shared/schema"
import type { DocumentMark } from "@payky/core/modules/tax-document/tax-document-utils"

/**
 * What a payment's row in Activity says beside its amount (navigation/0021):
 * only what is not as it should be. A paid payment with its money and its
 * document says nothing.
 */
export type PaymentAttention =
  /**
   * Its money has not come in yet, `elapsedMs` after it was asked for;
   * `stale` past the Missing money filter's window, no longer a task.
   */
  | {
      readonly type: "awaitingMoney"
      readonly elapsedMs: number
      readonly stale: boolean
    }
  /** A document is owed for it, waiting or waiting on staff's decision. */
  | { readonly type: "missingDocument" }
  | {
      readonly type: "documentMark"
      readonly mark: Exclude<DocumentMark, "waits" | "undecided">
    }
  /** A collision or its bill's coverage being off. */
  | { readonly type: "issue"; readonly issue: keyof PaymentHistoryIssueFlags }
  /** Money was given back for it: a fact, not a task. */
  | { readonly type: "refunded" }
  /** It ended without money: muted, not a task either. */
  | { readonly type: "ended"; readonly status: "expired" | "canceled" }

const issueOrder = [
  "hasCancellationCollision",
  "hasExcessSettlement",
  "billUnderpaid",
  "billOverpaid",
] as const satisfies ReadonlyArray<keyof PaymentHistoryIssueFlags>

export const paymentAttention = ({
  state,
  documentMark,
  refunded,
  createdAt,
  now,
}: {
  readonly state: PaymentHistoryRowState
  readonly documentMark: DocumentMark | undefined
  readonly refunded: boolean
  readonly createdAt: string
  readonly now: Date
}): ReadonlyArray<PaymentAttention> => {
  if (
    state.isVoid &&
    (state.status === "canceled" || state.status === "expired")
  )
    return [{ type: "ended", status: state.status }]
  const document: ReadonlyArray<PaymentAttention> =
    documentMark === undefined
      ? []
      : documentMark === "waits" || documentMark === "undecided"
        ? [{ type: "missingDocument" }]
        : [{ type: "documentMark", mark: documentMark }]
  const elapsedMs = now.getTime() - new Date(createdAt).getTime()
  return [
    ...(state.status === "pending"
      ? [
          {
            type: "awaitingMoney" as const,
            elapsedMs,
            stale: elapsedMs >= awaitingMoneyWindowDays * 86_400_000,
          },
        ]
      : []),
    ...document,
    ...issueOrder
      .filter((issue) => state.issueFlags[issue])
      .map((issue) => ({ type: "issue" as const, issue })),
    ...(refunded ? [{ type: "refunded" as const }] : []),
  ]
}

/** Whether the item asks staff to act, so its row takes the amber stripe. */
export const asksToAct = (item: PaymentAttention): boolean =>
  item.type !== "refunded" &&
  item.type !== "ended" &&
  !(item.type === "awaitingMoney" && item.stale)

type DayPayment = Pick<
  PaymentHistoryRow,
  "amount" | "currency" | "ownClaimedTransactions"
>

/** Part of a day's takings: what came in by one method in one currency. */
export interface PaymentMethodTotal {
  readonly method: AccountTransactionKind | "unknown"
  readonly currency: FiatCurrency
  readonly amount: number
}

/**
 * A paid payment's amount by the methods that settled it: all of it to its
 * one method, split in the proportion of its transactions when several
 * settled it (part cash, part transfer), the last taking what rounding
 * leaves, and to `unknown` when it was confirmed paid with no transaction.
 */
const amountByMethod = (
  payment: DayPayment
): ReadonlyArray<readonly [AccountTransactionKind | "unknown", number]> => {
  const claims = [
    ...new Map(
      payment.ownClaimedTransactions.map((claim) => [
        claim.accountTransactionId,
        claim,
      ])
    ).values(),
  ]
  const byKind = new Map<AccountTransactionKind, number>()
  for (const claim of claims)
    byKind.set(
      claim.transactionKind,
      (byKind.get(claim.transactionKind) ?? 0) + toPaymentCurrencyAmount(claim)
    )
  const kinds = [...byKind]
  const claimed = kinds.reduce((sum, [, amount]) => sum + amount, 0)
  if (kinds.length === 0) return [["unknown", payment.amount]]
  if (kinds.length === 1 || claimed === 0)
    return [[kinds[0]?.[0] ?? "unknown", payment.amount]]
  const shares = kinds.map(
    ([kind, amount]) =>
      [kind, Math.floor((payment.amount * amount) / claimed)] as const
  )
  const rest =
    payment.amount - shares.reduce((sum, [, amount]) => sum + amount, 0)
  return shares.map(([kind, amount], index) =>
    index === shares.length - 1
      ? ([kind, amount + rest] as const)
      : [kind, amount]
  )
}

/**
 * What a day's paid payments brought in by method, for the totals row
 * closing the day on Payments (navigation/0021): the newest payment's
 * currency first, then any other the day took (the setting changed that
 * day), each largest first, so they add up to the day's total.
 */
export const paidByMethod = (
  paid: ReadonlyArray<DayPayment>
): ReadonlyArray<PaymentMethodTotal> => {
  const totals = new Map<string, PaymentMethodTotal>()
  for (const payment of paid)
    for (const [method, amount] of amountByMethod(payment)) {
      const key = `${payment.currency}:${method}`
      totals.set(key, {
        method,
        currency: payment.currency,
        amount: (totals.get(key)?.amount ?? 0) + amount,
      })
    }
  const currencies = [...new Set(paid.map((payment) => payment.currency))]
  return [...totals.values()].sort(
    (a, b) =>
      currencies.indexOf(a.currency) - currencies.indexOf(b.currency) ||
      b.amount - a.amount
  )
}
