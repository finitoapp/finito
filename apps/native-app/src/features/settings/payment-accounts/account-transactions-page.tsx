import { paymentMethodLabelKey } from "@payky/app-shared/activity-labels"
import { formatRelativeDate, formatTime } from "@payky/app-shared/format-date"
import { groupByDay } from "@payky/app-shared/group-by-day"
import { accountByIdQuery } from "@payky/core/modules/account/account-queries"
import { AccountId } from "@payky/core/modules/account/account-types"
import { accountTransactionsByAccountQuery } from "@payky/core/modules/account-transaction/account-transaction-queries"
import { type Currency, Integer } from "@payky/core/modules/shared/schema"
import { useLocalSearchParams } from "expo-router"
import ArrowDownLeft from "lucide-react-native/icons/arrow-down-left"
import ArrowUpRight from "lucide-react-native/icons/arrow-up-right"
import ReceiptText from "lucide-react-native/icons/receipt-text"
import { Suspense } from "react"
import { FlatList } from "react-native"
import { Text, useTheme, View, YStack } from "tamagui"
import { EmptyState } from "../../../components/empty-state.tsx"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { ListSkeleton } from "../../../components/list-skeleton.tsx"
import { LoadingView } from "../../../components/loading-view.tsx"
import { NotFoundCard } from "../../../components/not-found-card.tsx"
import { SafeAreaView } from "../../../components/safe-area-view.tsx"
import { screenPaddingX } from "../../../components/screen.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import { VerticalNav } from "../../../components/vertical-nav.tsx"
import { useEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useInfiniteEvoluQuery } from "../../../hooks/use-infinite-evolu-query.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { formatMoney } from "../../../lib/format-money.ts"
import { fontSize, fontWeight } from "../../../theme/tokens.ts"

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

/**
 * `/settings/payment-accounts/[accountId]/transactions`: every movement on
 * one account, of any kind, newest first, a day to a card as the activity
 * and withdrawal histories; a row opens the movement's detail. Owner-only,
 * as the payment methods it is reached from.
 */
export function AccountTransactionsPage() {
  const theme = useTheme()
  const { t } = useTranslation()
  const { accountId } = useLocalSearchParams<{ accountId: string }>()
  const parsed = AccountId.safeParse(accountId)

  return (
    <SafeAreaView
      style={{
        flex: 1,
        paddingHorizontal: screenPaddingX,
        backgroundColor: theme.background.val,
      }}
    >
      {parsed.success ? (
        <Suspense
          fallback={
            <>
              <FadeHeader title={t("settings.accountTransactions.title")} />
              <LoadingView />
            </>
          }
        >
          <AccountTransactions accountId={parsed.data} />
        </Suspense>
      ) : (
        <>
          <FadeHeader title={t("settings.accountTransactions.title")} />
          <NotFoundCard messageKey="settings.accountTransactions.accountNotFound" />
        </>
      )}
    </SafeAreaView>
  )
}

function AccountTransactions({ accountId }: { readonly accountId: AccountId }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const [account] = useEvoluQuery(accountByIdQuery(accountId)).data
  const { rows, hasMore, isPending, loadMore } = useInfiniteEvoluQuery(
    [accountId],
    (limit) => accountTransactionsByAccountQuery(accountId, limit)
  )

  if (account === undefined) {
    return (
      <>
        <FadeHeader title={t("settings.accountTransactions.title")} />
        <NotFoundCard messageKey="settings.accountTransactions.accountNotFound" />
      </>
    )
  }

  const now = new Date()
  const groups = groupByDay(rows, (row) => new Date(row.occurredAt))

  return (
    <>
      <FadeHeader
        title={t("settings.accountTransactions.title")}
        subtitle={account.name}
      />
      <FlatList
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: 16, paddingBottom: 16 }}
        data={groups}
        keyExtractor={(group) => group.date.toDateString()}
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (hasMore && !isPending) loadMore()
        }}
        ListEmptyComponent={
          <VerticalNav
            items={[]}
            empty={
              <EmptyState
                icon={ReceiptText}
                title={t("settings.accountTransactions.empty.title")}
                description={t(
                  "settings.accountTransactions.empty.description"
                )}
              />
            }
          />
        }
        ListFooterComponent={
          hasMore && isPending ? <ListSkeleton rows={5} /> : undefined
        }
        renderItem={({ item: group }) => (
          <VerticalNav
            title={formatRelativeDate(group.date, now, locale)}
            items={group.items.map((row) => {
              const incoming = row.amount > 0
              const amount = formatSignedMoney(row.amount, row.currency, locale)
              const kind = t(paymentMethodLabelKey[row.kind])
              const title =
                row.note ??
                t(
                  incoming
                    ? "settings.accountTransactions.incoming"
                    : "settings.accountTransactions.outgoing"
                )
              const details = [
                formatTime(new Date(row.occurredAt), locale),
                row.isClaimed === 1
                  ? t("settings.accountTransactions.linked.payment")
                  : row.isWithdrawal === 1
                    ? t("settings.accountTransactions.linked.withdrawal")
                    : null,
              ]
                .filter((part) => part !== null)
                .join(" · ")
              return {
                id: row.id,
                kind: "link" as const,
                href: `/settings/payment-accounts/${accountId}/transactions/${row.id}`,
                accessibilityLabel: [title, amount, kind, details].join(", "),
                icon: (
                  <View p={8}>
                    <Icon
                      icon={incoming ? ArrowDownLeft : ArrowUpRight}
                      color={incoming ? "success" : "muted-foreground"}
                    />
                  </View>
                ),
                label: (
                  <YStack w="100%" gap={4} items="flex-start">
                    <Text
                      fontSize={fontSize.sm}
                      lineHeight={fontSize.sm}
                      fontWeight={fontWeight.semibold}
                      numberOfLines={1}
                    >
                      {title}
                    </Text>
                    <Text
                      fontSize={fontSize.xs}
                      lineHeight={fontSize.xs}
                      color="muted-foreground"
                    >
                      {details}
                    </Text>
                  </YStack>
                ),
                action: (
                  <YStack items="flex-end" gap={4}>
                    <Text
                      fontSize={fontSize.sm}
                      lineHeight={fontSize.sm}
                      fontWeight={fontWeight.semibold}
                      fontVariant={["tabular-nums"]}
                      color={incoming ? "success" : "color"}
                    >
                      {amount}
                    </Text>
                    <Text
                      fontSize={fontSize.xs}
                      lineHeight={fontSize.xs}
                      fontWeight={fontWeight.medium}
                      color="muted-foreground"
                    >
                      {kind}
                    </Text>
                  </YStack>
                ),
              }
            })}
          />
        )}
      />
    </>
  )
}
