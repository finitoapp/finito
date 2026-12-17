import type { InferRow } from "@evolu/common"
import { paymentMethodLabelKey } from "@payky/app-shared/activity-labels"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type { createTranslate } from "@payky/app-shared/i18n/translate"
import type { AccountTransactionPurpose } from "@payky/core/modules/account-transaction/account-transaction"
import type { accountTransactionsQuery } from "@payky/core/modules/account-transaction/account-transaction-queries"
import { formatPaymentNumber } from "@payky/core/modules/payment-number/payment-number-utils"
import { format } from "date-fns"
import type { ActivityPill } from "./activity-parts.tsx"

/** What money that is no sale was marked as (account/0014). */
export const purposeLabelKeys = {
  deposit: "activity.transactions.purpose.deposit",
  depositReturn: "activity.transactions.purpose.depositReturn",
  other: "activity.transactions.purpose.other",
} as const satisfies Record<AccountTransactionPurpose, TranslationKey>

type Translate = ReturnType<typeof createTranslate>

type TransactionRow = InferRow<ReturnType<typeof accountTransactionsQuery>>

/**
 * A movement's title and the muted line under it (navigation/0021): what
 * the bank says of it (its counterparty and message), else the method it
 * moved by; under it that method, when every account's are listed and the
 * title does not already name it, and the IBAN symbols it has. Neither says
 * which way the money went: the signed amount does. An account's own name is
 * never shown: the app names every account itself, in English
 * (`account-actions.ts`), so the method in the user's language says more.
 */
export const transactionLines = (
  row: Pick<
    TransactionRow,
    "kind" | "note" | "variableSymbol" | "specificSymbol"
  >,
  showAccount: boolean,
  t: Translate
): { readonly title: string; readonly details: ReadonlyArray<string> } => {
  const method = t(paymentMethodLabelKey[row.kind])
  const title = row.note ?? method
  return {
    title,
    details: [
      showAccount && method !== title ? method : null,
      row.variableSymbol === null
        ? null
        : t("activity.transactions.variableSymbol", {
            symbol: row.variableSymbol,
          }),
      row.specificSymbol === null
        ? null
        : t("activity.transactions.specificSymbol", {
            symbol: row.specificSymbol,
          }),
    ].filter((part) => part !== null),
  }
}

/**
 * What a movement is paired with (navigation/0020, navigation/0021): its
 * payment and whether staff or a job paired it, the refund that took it
 * out (refund/0016), a withdrawal, a transfer, or money marked as no sale,
 * each as muted text; incoming money no payment claims yet as an attention
 * pill, the one state that asks staff to act; nothing for outgoing money
 * nothing explains. A payment's number leaves out the date when it is the
 * movement's own day, which the day's tab already names.
 */
export const pairingOf = (
  row: Pick<
    TransactionRow,
    | "amount"
    | "occurredAt"
    | "claims"
    | "purpose"
    | "isWithdrawal"
    | "internalTransferGroupId"
    | "refundId"
    | "refundPaymentSerialNumber"
    | "refundPaymentCodeIndex"
    | "refundPaymentNumberDate"
  >,
  t: Translate
): ActivityPill | null => {
  const day = format(new Date(row.occurredAt), "yyyy-MM-dd")
  const number = (fields: Parameters<typeof formatPaymentNumber>[0]) =>
    formatPaymentNumber({
      ...fields,
      date: fields.date === day ? null : fields.date,
    }) ?? t("paymentHistory.payment")
  const muted = (label: string): ActivityPill => ({
    id: "pairing",
    label,
    tone: "muted",
  })
  const [claim] = row.claims
  if (claim !== undefined)
    return muted(
      t(
        claim.source === "manual"
          ? "activity.transactions.pairing.manual"
          : "activity.transactions.pairing.auto",
        {
          payment: number({
            date: claim.paymentNumberDate,
            codeIndex: claim.paymentCodeIndex,
            serialNumber: claim.paymentSerialNumber,
          }),
        }
      )
    )
  if (row.refundId !== null)
    return muted(
      t("activity.transactions.pairing.refund", {
        payment: number({
          date: row.refundPaymentNumberDate,
          codeIndex: row.refundPaymentCodeIndex,
          serialNumber: row.refundPaymentSerialNumber,
        }),
      })
    )
  if (row.purpose !== null)
    return muted(
      t("activity.transactions.pairing.notSale", {
        purpose: t(purposeLabelKeys[row.purpose]),
      })
    )
  if (row.isWithdrawal === 1)
    return muted(t("settings.accountTransactions.linked.withdrawal"))
  if (row.internalTransferGroupId !== null)
    return muted(t("activity.transactions.pairing.transfer"))
  return row.amount > 0
    ? {
        id: "pairing",
        label: t("activity.transactions.unclaimed"),
        tone: "attention",
      }
    : null
}
