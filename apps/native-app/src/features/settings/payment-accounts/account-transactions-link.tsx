import type { AccountId } from "@payky/core/modules/account/account-types"
import ReceiptText from "lucide-react-native/icons/receipt-text"
import { Icon } from "../../../components/ui/icon.tsx"
import {
  VerticalNav,
  type VerticalNavItem,
} from "../../../components/vertical-nav.tsx"
import { useTranslation } from "../../../hooks/use-translation.ts"

/** The row a payment account's screen opens the account's transactions with. */
export const accountTransactionsNavItem = (
  accountId: AccountId,
  label: string
) =>
  ({
    kind: "link",
    href: `/settings/payment-accounts/${accountId}/transactions`,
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
