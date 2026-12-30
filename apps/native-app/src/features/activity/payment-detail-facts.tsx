import type {
  PaymentDetailRow,
  PaymentDetailState,
  PaymentReconciliationRow,
} from "@payky/app-shared/activity-detail"
import {
  billStatusLabelKey,
  paymentMethodLabelKey,
} from "@payky/app-shared/activity-labels"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type { CashCorrectableKind } from "@payky/core/modules/account-transaction/account-transaction-types"
import { billByIdQuery } from "@payky/core/modules/bill/bill-queries"
import type { BillId } from "@payky/core/modules/bill/bill-types"
import { eetSalesByPaymentIdQuery } from "@payky/core/modules/eet/eet-queries"
import {
  paymentCardSwitchioDetailQuery,
  paymentQerkoTerminalByIdQuery,
} from "@payky/core/modules/payment/payment-queries"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { cashCorrectedKind } from "@payky/core/modules/reconciliation-claim/reconciliation-claim-utils"
import { Integer } from "@payky/core/modules/shared/schema"
import { tablesQuery } from "@payky/core/modules/table/table-queries"
import CreditCard from "lucide-react-native/icons/credit-card"
import FileCheck from "lucide-react-native/icons/file-check"
import HandCoins from "lucide-react-native/icons/hand-coins"
import Receipt from "lucide-react-native/icons/receipt"
import Smartphone from "lucide-react-native/icons/smartphone"
import { Suspense } from "react"
import { Text, XStack } from "tamagui"
import {
  VerticalNav,
  type VerticalNavItem,
} from "../../components/vertical-nav.tsx"
import { useAccess } from "../../core/use-access.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize } from "../../theme/tokens.ts"
import { EetSaleStatusLabel } from "../shared/eet-sale-status.tsx"
import { paymentMethodIcon } from "../shared/payment-method-display.ts"
import { useBillStatus } from "../shared/use-bill-state.ts"
import { BillStatusBadge } from "./bill-status-display.tsx"
import { DeviceFactValue, FactTile } from "./detail-parts.tsx"
import { transactionHref } from "./transactions-page.tsx"

const correctedFromKeys = {
  cardSwitchio: "paymentDetail.facts.correctedFromCard",
  iban: "paymentDetail.facts.correctedFromTransfer",
} satisfies Record<CashCorrectableKind, TranslationKey>

/**
 * The payment's facts as one list card: the card it charged, each method
 * that settled it and the account the money came to (opening the movement), the cash taken, the tip, its bill, its EET sales and the device that took it.
 * A row shows only when its fact exists, and the card not at all without one.
 */
export function PaymentFacts({
  paymentId,
  payment,
  reconciliations,
  paymentMethodKinds,
  receivedTipAmount,
}: {
  readonly paymentId: PaymentId
  readonly payment: PaymentDetailRow
  readonly reconciliations: ReadonlyArray<PaymentReconciliationRow>
  readonly paymentMethodKinds: PaymentDetailState["paymentMethodKinds"]
  readonly receivedTipAmount: PaymentDetailState["receivedTipAmount"]
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const [card] = useEvoluQuery(paymentCardSwitchioDetailQuery(paymentId)).data
  // The terminal's TID tells staff which one took the card (qerko/0006).
  const qerkoTerminalTid =
    useEvoluQuery(paymentQerkoTerminalByIdQuery(paymentId)).data[0]
      ?.terminalTid ?? null
  const eetSales = useEvoluQuery(eetSalesByPaymentIdQuery(paymentId)).data
  // A movement opens in Accounting, the owner's (navigation/0023).
  const admin = useAccess().effective.has("admin")
  const money = (value: number) =>
    formatMoney({ value: Integer(value), currency: payment.currency }, locale)

  const cardValue =
    card === undefined
      ? null
      : [card.cardLabel, card.maskedPan?.slice(-4) ?? null]
          .filter((part) => part !== null)
          .join(" •••• ")
  const cashReceived = payment.cashReceivedAmount
  const showCash = cashReceived !== null && cashReceived !== payment.amount
  const tipBase = (cashReceived ?? payment.amount) - receivedTipAmount

  const methodItems = paymentMethodKinds.flatMap((kind): VerticalNavItem[] => {
    // The card's own row, and the cash row below, say more than the method's.
    if (kind === "cardSwitchio" && card !== undefined) return []
    if (kind === "cashRegister" && showCash) return []
    const reconciliation = reconciliations.find(
      (candidate) => candidate.transactionKind === kind
    )
    // Not the account's name: the app names every account itself, in
    // English (`account-actions.ts`), and the row already names the method.
    const value =
      reconciliation === undefined || reconciliation.variableSymbol === null
        ? ""
        : t("paymentDetail.facts.variableSymbol", {
            symbol: reconciliation.variableSymbol,
          })
    const correctedFrom =
      kind === "cashRegister" && reconciliation !== undefined
        ? cashCorrectedKind(reconciliation)
        : null
    // The money that settled it opens its movement (navigation/0020) on a
    // device that may open Accounting.
    const transactionId = admin
      ? (reconciliation?.accountTransactionId ?? null)
      : null
    return [
      {
        id: `method-${kind}`,
        ...(transactionId === null
          ? { kind: "static" as const, disableAction: true }
          : { kind: "link" as const, href: transactionHref(transactionId) }),
        icon: <FactTile icon={paymentMethodIcon[kind]} />,
        label:
          kind === "qerkoTerminal" && qerkoTerminalTid !== null
            ? t("paymentDetail.paymentMethod.qerkoTerminalTid", {
                tid: qerkoTerminalTid,
              })
            : t(paymentMethodLabelKey[kind]),
        value: correctedFrom
          ? t(correctedFromKeys[correctedFrom])
          : value === ""
            ? undefined
            : value,
      },
    ]
  })

  const items: ReadonlyArray<VerticalNavItem | null> = [
    cardValue === null
      ? null
      : {
          id: "card",
          kind: "static",
          disableAction: true,
          testID: "payment-detail-card",
          icon: <FactTile icon={CreditCard} />,
          label: t("paymentDetail.card.brand"),
          value: cardValue === "" ? undefined : cardValue,
        },
    ...methodItems,
    !showCash
      ? null
      : {
          id: "cash",
          kind: "static",
          disableAction: true,
          icon: <FactTile icon={paymentMethodIcon.cashRegister} />,
          label: t("paymentDetail.paymentMethod.cash"),
          value: t("paymentDetail.facts.cashReceived", {
            amount: money(cashReceived),
          }),
        },
    receivedTipAmount > 0
      ? {
          id: "tip",
          kind: "static",
          disableAction: true,
          icon: <FactTile icon={HandCoins} />,
          label: t("paymentDetail.tipAmount"),
          value: [
            money(receivedTipAmount),
            tipBase > 0
              ? new Intl.NumberFormat(locale, {
                  style: "percent",
                  maximumFractionDigits: 0,
                }).format(receivedTipAmount / tipBase)
              : null,
          ]
            .filter((part) => part !== null)
            .join(" · "),
        }
      : null,
    payment.billId === null
      ? null
      : {
          id: "bill",
          kind: "link",
          href: {
            pathname: "/activity/bills/[billId]",
            params: { billId: payment.billId },
          },
          icon: <FactTile icon={Receipt} />,
          label: t("paymentDetail.bill.title"),
          value: (
            <Suspense fallback={null}>
              <BillFactValue billId={payment.billId} />
            </Suspense>
          ),
        },
    ...eetSales.map(
      (sale): VerticalNavItem => ({
        id: `eet-${sale.id}`,
        // What it sent to EET and got back, the owner's as well (eet/0033).
        ...(admin
          ? {
              kind: "link" as const,
              href: {
                pathname: "/settings/eet/sales/[recordId]" as const,
                params: { recordId: sale.id },
              },
            }
          : { kind: "static" as const, disableAction: true }),
        icon: <FactTile icon={FileCheck} />,
        label:
          sale.extraFrom === null
            ? t("paymentDetail.eet.title")
            : t("paymentDetail.eet.extra.title", {
                amount: formatMoney(
                  { value: sale.amount, currency: sale.currency },
                  locale
                ),
              }),
        value: <EetSaleStatusLabel sale={sale} />,
      })
    ),
    payment.deviceId === null
      ? null
      : {
          id: "device",
          kind: "static",
          disableAction: true,
          icon: <FactTile icon={Smartphone} />,
          label: t("paymentDetail.deviceId"),
          value: (
            <Suspense fallback={null}>
              <DeviceFactValue deviceId={payment.deviceId} />
            </Suspense>
          ),
        },
  ]
  const shown = items.filter((item) => item !== null)
  if (shown.length === 0) return null
  return <VerticalNav items={shown} />
}

/** The bill row's value: its table, its name and its status. */
function BillFactValue({ billId }: { readonly billId: BillId }) {
  const { t } = useTranslation()
  const [bill] = useEvoluQuery(billByIdQuery(billId)).data
  const tables = useEvoluQuery(tablesQuery).data
  const billStatus = useBillStatus(billId)
  // The bill row is gone or still syncing: the row still opens it.
  if (bill === undefined) return null
  const table =
    bill.tableId === null
      ? null
      : tables.find((candidate) => candidate.id === bill.tableId)
  const text = [
    table === null
      ? t("paymentDetail.bill.noTable")
      : (table?.name ?? t("paymentDetail.emptyValue")),
    bill.label ?? t("bill.list.label", { number: bill.displayNumber }),
  ].join(" · ")
  return (
    <XStack items="center" gap={8} minW={0}>
      <Text
        shrink={1}
        numberOfLines={1}
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        color="muted-foreground"
      >
        {text}
      </Text>
      {billStatus === undefined ? null : (
        <BillStatusBadge
          status={billStatus.status}
          label={t(billStatusLabelKey[billStatus.status])}
        />
      )}
    </XStack>
  )
}
