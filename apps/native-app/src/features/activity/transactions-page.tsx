import type { InferRow } from "@evolu/common"
import { paymentMethodLabelKey } from "@payky/app-shared/activity-labels"
import { formatRelativeDate, formatTime } from "@payky/app-shared/format-date"
import { groupByDay } from "@payky/app-shared/group-by-day"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type { createTranslate } from "@payky/app-shared/i18n/translate"
import { AccountId } from "@payky/core/modules/account/account-types"
import type { AccountTransactionPurpose } from "@payky/core/modules/account-transaction/account-transaction"
import {
  type AccountTransactionsFilter,
  accountTransactionsQuery,
  transactionAccountsQuery,
} from "@payky/core/modules/account-transaction/account-transaction-queries"
import { formatPaymentNumber } from "@payky/core/modules/payment-number/payment-number-utils"
import { type Currency, Integer } from "@payky/core/modules/shared/schema"
import { router, useLocalSearchParams } from "expo-router"
import ArrowDownLeft from "lucide-react-native/icons/arrow-down-left"
import ArrowUpRight from "lucide-react-native/icons/arrow-up-right"
import { Suspense } from "react"
import { ScrollView } from "react-native"
import { Text, YStack } from "tamagui"
import { Icon } from "../../components/ui/icon.tsx"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../components/ui/toggle-group.tsx"
import { VerticalNav } from "../../components/vertical-nav.tsx"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useInfiniteEvoluQuery } from "../../hooks/use-infinite-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import { ActivityFallback } from "./activity-layout.tsx"
import {
  type ActivityColumn,
  type ActivityGroup,
  ActivityList,
  LinkPill,
} from "./activity-parts.tsx"

/** "+1 200 Kč" / "−5 000 sats": a movement's amount with its direction. */
export const formatSignedMoney = (
  amount: Integer,
  currency: Currency,
  locale: string
): string =>
  `${amount > 0 ? "+" : "−"}${formatMoney(
    { value: Integer(Math.abs(amount)), currency },
    locale
  )}`

/** Where a movement's detail opens: under Activity's Transactions tab. */
export const transactionHref = (transactionId: string) =>
  ({
    pathname: "/activity/transactions/[transactionId]",
    params: { transactionId },
  }) as const

/** What money that is no sale was marked as (account/0014). */
export const purposeLabelKeys = {
  deposit: "activity.transactions.purpose.deposit",
  depositReturn: "activity.transactions.purpose.depositReturn",
  other: "activity.transactions.purpose.other",
} as const satisfies Record<AccountTransactionPurpose, TranslationKey>

type Translate = ReturnType<typeof createTranslate>

type TransactionRow = InferRow<ReturnType<typeof accountTransactionsQuery>>

/**
 * What a movement is paired with (navigation/0020): its payment and whether
 * staff or a job paired it, the refund that took it out (refund/0016), a
 * withdrawal, a transfer, money marked as no
 * sale, or nothing yet: incoming money no payment claims.
 */
export const pairingOf = (
  row: Pick<
    TransactionRow,
    | "amount"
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
): { readonly label: string; readonly unpaired: boolean } => {
  const [claim] = row.claims
  if (claim !== undefined)
    return {
      label: t(
        claim.source === "manual"
          ? "activity.transactions.pairing.manual"
          : "activity.transactions.pairing.auto",
        {
          payment:
            claim.paymentSerialNumber === null
              ? t("paymentHistory.payment")
              : formatPaymentNumber({
                  date: claim.paymentNumberDate,
                  codeIndex: claim.paymentCodeIndex,
                  serialNumber: claim.paymentSerialNumber,
                }),
        }
      ),
      unpaired: false,
    }
  if (row.refundId !== null)
    return {
      label: t("activity.transactions.pairing.refund", {
        payment:
          row.refundPaymentSerialNumber === null
            ? t("paymentHistory.payment")
            : formatPaymentNumber({
                date: row.refundPaymentNumberDate,
                codeIndex: row.refundPaymentCodeIndex,
                serialNumber: row.refundPaymentSerialNumber,
              }),
      }),
      unpaired: false,
    }
  if (row.purpose !== null)
    return {
      label: t("activity.transactions.pairing.notSale", {
        purpose: t(purposeLabelKeys[row.purpose]),
      }),
      unpaired: false,
    }
  if (row.isWithdrawal === 1)
    return {
      label: t("settings.accountTransactions.linked.withdrawal"),
      unpaired: false,
    }
  if (row.internalTransferGroupId !== null)
    return {
      label: t("activity.transactions.pairing.transfer"),
      unpaired: false,
    }
  return row.amount > 0
    ? { label: t("activity.transactions.unclaimed"), unpaired: true }
    : { label: "—", unpaired: false }
}

const transactionFilters = [
  "all",
  "unpaired",
  "incoming",
  "outgoing",
] as const satisfies ReadonlyArray<AccountTransactionsFilter>

const transactionFilterLabelKeys = {
  all: "activity.transactions.filter.all",
  unpaired: "activity.transactions.filter.unclaimed",
  incoming: "activity.transactions.filter.incoming",
  outgoing: "activity.transactions.filter.outgoing",
} as const satisfies Record<AccountTransactionsFilter, TranslationKey>

/**
 * Activity's Transactions tab (navigation/0020), under `ActivityLayout`'s
 * header and tabs: the money that moved on the account's payment methods,
 * every account's or one's (`?account=`, chosen in a rail beside a wide
 * table, as chips above a narrow list), each account with how much of its
 * incoming money no payment claims yet; all of it, only that unpaired money
 * (`?filter=unpaired`), or only what came in or went out, newest first and
 * a day to a card or, on a wide list, a table with what each movement is
 * paired with; a row opens the movement, where such money is paired by hand.
 * Owner-only, as the payment methods it was once reached from.
 */
export function TransactionsPage() {
  return (
    <Suspense fallback={<ActivityFallback />}>
      <Transactions />
    </Suspense>
  )
}

function Transactions() {
  const { t } = useTranslation()
  const locale = useLocale()
  const params = useLocalSearchParams<{ account?: string; filter?: string }>()
  const accounts = useEvoluQuery(transactionAccountsQuery).data
  const parsedAccount = AccountId.safeParse(params.account)
  const accountId =
    parsedAccount.success &&
    accounts.some((account) => account.id === parsedAccount.data)
      ? parsedAccount.data
      : null
  const filter =
    transactionFilters.find(
      (value) =>
        value === (params.filter === "unclaimed" ? "unpaired" : params.filter)
    ) ?? "all"
  const unpairedCount = accounts
    .filter((account) => accountId === null || account.id === accountId)
    .reduce((sum, account) => sum + account.unpairedCount, 0)
  const { rows, hasMore, isPending, loadMore } = useInfiniteEvoluQuery(
    [accountId, filter],
    (limit) => accountTransactionsQuery(accountId, filter, limit)
  )

  const columns: ReadonlyArray<ActivityColumn> = [
    { key: "time", label: t("activity.columns.time"), flex: 0.7 },
    { key: "counterparty", label: t("activity.columns.counterparty"), flex: 3 },
    { key: "symbols", label: t("activity.columns.symbols"), flex: 1.6 },
    {
      key: "amount",
      label: t("activity.columns.amount"),
      flex: 1.2,
      align: "end",
    },
    { key: "pairing", label: t("activity.columns.pairing"), flex: 2 },
  ]

  const now = new Date()
  const groups: ReadonlyArray<ActivityGroup> = groupByDay(
    rows,
    (row) => new Date(row.occurredAt)
  ).map((group) => ({
    key: group.date.toDateString(),
    title: formatRelativeDate(group.date, now, locale),
    rows: group.items.map((row) => {
      const incoming = row.amount > 0
      const pairing = pairingOf(row, t)
      const title =
        row.note ??
        t(
          incoming
            ? "settings.accountTransactions.incoming"
            : "settings.accountTransactions.outgoing"
        )
      const amount = formatSignedMoney(row.amount, row.currency, locale)
      return {
        id: row.id,
        title,
        details: [
          formatTime(new Date(row.occurredAt), locale),
          accountId === null ? row.accountName : null,
          pairing.unpaired ? null : pairing.label,
        ].filter((part) => part !== null),
        methodKinds: [],
        issues: pairing.unpaired ? [pairing.label] : [],
        statusIcon: (
          <Icon
            icon={incoming ? ArrowDownLeft : ArrowUpRight}
            color={incoming ? "success" : "muted-foreground"}
          />
        ),
        amount,
        isVoid: false,
        statusLabel: t(paymentMethodLabelKey[row.kind]),
        href: transactionHref(row.id),
        cells: {
          time: formatTime(new Date(row.occurredAt), locale),
          counterparty:
            accountId === null ? `${row.accountName} · ${title}` : title,
          symbols: `${row.variableSymbol ?? "—"} / ${row.specificSymbol ?? "—"}`,
          amount: (
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              fontWeight={fontWeight.semibold}
              fontVariant={["tabular-nums"]}
              color={incoming ? "success" : "color"}
            >
              {amount}
            </Text>
          ),
          pairing: (
            <Text
              numberOfLines={1}
              fontSize={fontSize.xs}
              lineHeight={fontSize.xs}
              fontWeight={fontWeight.medium}
              color={pairing.unpaired ? "warning" : "muted-foreground"}
            >
              {pairing.label}
            </Text>
          ),
        },
      }
    }),
  }))

  const chooseAccount = (next: string) => {
    router.setParams({
      account: next === "all" || next === "" ? undefined : next,
    })
  }

  return (
    <ActivityList
      groups={groups}
      columns={columns}
      rail={
        accounts.length < 2 ? undefined : (
          <VerticalNav
            title={t("activity.transactions.railTitle")}
            items={[
              {
                id: "all",
                kind: "button" as const,
                label: t("activity.transactions.allAccounts"),
                active: accountId === null,
                onPress: () => chooseAccount("all"),
                disableAction: true,
              },
              ...accounts.map((account) => ({
                id: account.id,
                kind: "button" as const,
                label: (
                  <YStack gap={2}>
                    <Text
                      numberOfLines={1}
                      fontSize={fontSize.sm}
                      lineHeight={fontSize.sm}
                      fontWeight={fontWeight.semibold}
                    >
                      {account.name ?? ""}
                    </Text>
                    <Text
                      numberOfLines={1}
                      fontSize={fontSize.xs}
                      lineHeight={fontSize.xs}
                      color="muted-foreground"
                    >
                      {t(paymentMethodLabelKey[account.kind])}
                    </Text>
                  </YStack>
                ),
                accessibilityLabel: account.name ?? "",
                active: account.id === accountId,
                onPress: () => chooseAccount(account.id),
                action:
                  account.unpairedCount === 0 ? undefined : (
                    <LinkPill
                      label={String(account.unpairedCount)}
                      tone="missing"
                    />
                  ),
                disableAction: account.unpairedCount === 0,
              })),
            ]}
          />
        )
      }
      withoutRail={
        accounts.length < 2 ? undefined : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0 }}
          >
            <ToggleGroup
              value={accountId ?? "all"}
              onValueChange={chooseAccount}
              variant="outline"
            >
              <ToggleGroupItem value="all" px={12}>
                {t("activity.transactions.allAccounts")}
              </ToggleGroupItem>
              {accounts.map((account) => (
                <ToggleGroupItem key={account.id} value={account.id} px={12}>
                  {account.unpairedCount === 0
                    ? (account.name ?? "")
                    : t("activity.transactions.accountUnpaired", {
                        name: account.name ?? "",
                        count: account.unpairedCount,
                      })}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </ScrollView>
        )
      }
      header={
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
        >
          <ToggleGroup
            value={filter}
            onValueChange={(next) => {
              router.setParams({
                filter: next === "all" ? undefined : next,
              })
            }}
            variant="outline"
          >
            {transactionFilters.map((value) => (
              <ToggleGroupItem
                key={value}
                value={value}
                attention={value === "unpaired" && unpairedCount > 0}
                px={12}
              >
                {t(transactionFilterLabelKeys[value], {
                  count: unpairedCount,
                })}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </ScrollView>
      }
      emptyListTitle={t("activity.tabs.transactions")}
      emptyTitle={
        filter === "unpaired"
          ? t("activity.transactions.unclaimedEmpty.title")
          : t("settings.accountTransactions.empty.title")
      }
      emptyDescription={
        filter === "unpaired"
          ? t("activity.transactions.unclaimedEmpty.description")
          : t("settings.accountTransactions.empty.description")
      }
      hasMore={hasMore}
      isPending={isPending}
      loadMore={loadMore}
    />
  )
}
