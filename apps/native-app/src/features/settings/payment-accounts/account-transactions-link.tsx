import type { AccountId } from "@payky/core/modules/account/account-types"
import { router } from "expo-router"
import ReceiptText from "lucide-react-native/icons/receipt-text"
import { Icon } from "../../../components/ui/icon.tsx"
import {
  VerticalNav,
  type VerticalNavItem,
} from "../../../components/vertical-nav.tsx"
import { useTranslation } from "../../../hooks/use-translation.ts"

/**
 * The row a payment account's screen opens the account's transactions with:
 * Accounting's Transactions tab narrowed to the account (navigation/0020).
 */
export const accountTransactionsNavItem = (
  accountId: AccountId,
  label: string
) =>
  ({
    // A tab's screen, reached from a screen above Settings' root by
    // dismissing to it, never by a push that would build the tabs again.
    kind: "button",
    onPress: () =>
      router.dismissTo({
        pathname: "/accounting/transactions",
        params: { account: accountId },
      }),
    icon: <Icon icon={ReceiptText} color="muted-foreground" />,
    label,
  }) satisfies VerticalNavItem

/** That row on its own, for a screen with no list to add it to; nothing before the account exists. */
export function AccountTransactionsLink({
  accountId,
}: {
  readonly accountId: AccountId | undefined
}) {
  const { t } = useTranslation()
  if (accountId === undefined) return null
  return (
    <VerticalNav
      items={[
        accountTransactionsNavItem(
          accountId,
          t("settings.accountTransactions.title")
        ),
      ]}
    />
  )
}
