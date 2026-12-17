import { formatActivityDayTotal } from "@payky/app-shared/activity-history"
import { paymentMethodLabelKey } from "@payky/app-shared/activity-labels"
import { formatTime } from "@payky/app-shared/format-date"
import { groupByDay } from "@payky/app-shared/group-by-day"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { AccountId } from "@payky/core/modules/account/account-types"
import {
  type AccountTransactionsFilter,
  accountTransactionsQuery,
  transactionAccountsQuery,
} from "@payky/core/modules/account-transaction/account-transaction-queries"
import { type Currency, Integer } from "@payky/core/modules/shared/schema"
import { router, useLocalSearchParams } from "expo-router"
import { Suspense } from "react"
import { ScrollView } from "react-native"
import { Text, YStack } from "tamagui"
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
  ActivityPills,
  type ActivityRowData,
} from "./activity-parts.tsx"
import { pairingOf, transactionLines } from "./transaction-row.ts"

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
 * a day to a card (navigation/0021) or, on a wide list, a table with what
 * each movement is paired with; a row opens the movement, where such money
 * is paired by hand.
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
    {
      key: "time",
      label: t("activity.columns.time"),
      flex: 0.6,
      emphasis: "muted",
    },
    {
      key: "counterparty",
      label: t("activity.columns.counterparty"),
      flex: 2.2,
    },
    {
      key: "amount",
      label: t("activity.columns.amount"),
      flex: 1,
      align: "end",
    },
    { key: "pairing", label: t("activity.columns.pairing"), flex: 2 },
  ]

  const dayGroups = groupByDay(rows, (row) => new Date(row.occurredAt))
  const groups: ReadonlyArray<ActivityGroup> = dayGroups.map(
    (group, groupIndex) => {
      // The last group may continue on the next page, so it says nothing it
      // cannot say whole.
      const isComplete = !hasMore || groupIndex < dayGroups.length - 1
      // Beside the count, what came in: a day's outgoing money is a
      // withdrawal or a refund, rare enough not to net against it.
      const incoming =
        formatActivityDayTotal({
          amounts: group.items
            .filter((row) => row.amount > 0)
            .map((row) => ({ value: row.amount, currency: row.currency })),
          isComplete,
          format: (money) => formatMoney(money, locale),
        }) ?? undefined
      return {
        key: group.date.toDateString(),
        date: group.date,
        summary: isComplete
          ? {
              label: t("activity.day.movements", {
                count: group.items.length,
              }),
              total: incoming,
            }
          : undefined,
        rows: group.items.map((row): ActivityRowData => {
          const pairing = pairingOf(row, t)
          const { title, details } = transactionLines(
            row,
            accountId === null,
            t
          )
          const time = formatTime(new Date(row.occurredAt), locale)
          const amount = formatSignedMoney(row.amount, row.currency, locale)
          return {
            id: row.id,
            title,
            time,
            details,
            methodKinds: [],
            pills: pairing === null ? [] : [pairing],
            amount,
            amountColor: row.amount > 0 ? "success" : undefined,
            isVoid: false,
            href: transactionHref(row.id),
            cells: {
              time,
              counterparty: (
                <YStack gap={4} minW={0}>
                  <Text
                    numberOfLines={1}
                    fontSize={fontSize.sm}
                    lineHeight={fontSize.sm}
                    fontWeight={fontWeight.semibold}
                  >
                    {title}
                  </Text>
                  {details.length === 0 ? null : (
                    <Text
                      numberOfLines={1}
                      fontSize={fontSize.xs}
                      lineHeight={fontSize.xs}
                      color="muted-foreground"
                    >
                      {details.join(" · ")}
                    </Text>
                  )}
                </YStack>
              ),
              amount: (
                <Text
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                  fontWeight={fontWeight.bold}
                  fontVariant={["tabular-nums"]}
                  color={row.amount > 0 ? "success" : "color"}
                >
                  {amount}
                </Text>
              ),
              pairing: (
                <ActivityPills pills={pairing === null ? [] : [pairing]} />
              ),
            },
          }
        }),
      }
    }
  )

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
                    <ActivityPills
                      pills={[
                        {
                          id: "unpaired",
                          label: String(account.unpairedCount),
                          tone: "attention",
                        },
                      ]}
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
