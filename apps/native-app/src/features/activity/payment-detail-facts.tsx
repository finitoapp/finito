import type {
  PaymentDetailRow,
  PaymentDetailState,
  PaymentReconciliationRow,
} from "@payky/app-shared/activity-detail"
import {
  billStatusLabelKey,
  paymentMethodLabelKey,
} from "@payky/app-shared/activity-labels"
import { billByIdQuery } from "@payky/core/modules/bill/bill-queries"
import type { BillId } from "@payky/core/modules/bill/bill-types"
import { deviceByIdQuery } from "@payky/core/modules/device/device-queries"
import type { DeviceId } from "@payky/core/modules/device/device-types"
import { eetSalesByPaymentIdQuery } from "@payky/core/modules/eet/eet-queries"
import {
  paymentCardSwitchioDetailQuery,
  paymentQerkoTerminalByIdQuery,
} from "@payky/core/modules/payment/payment-queries"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { Integer } from "@payky/core/modules/shared/schema"
import { tablesQuery } from "@payky/core/modules/table/table-queries"
import type { LucideIcon } from "lucide-react-native"
import CreditCard from "lucide-react-native/icons/credit-card"
import FileCheck from "lucide-react-native/icons/file-check"
import HandCoins from "lucide-react-native/icons/hand-coins"
import Receipt from "lucide-react-native/icons/receipt"
import Smartphone from "lucide-react-native/icons/smartphone"
import { Suspense } from "react"
import { Text, View, XStack } from "tamagui"
import { Icon } from "../../components/ui/icon.tsx"
import {
  VerticalNav,
  type VerticalNavItem,
} from "../../components/vertical-nav.tsx"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize, shape } from "../../theme/tokens.ts"
import { EetSaleStatusLabel } from "../shared/eet-sale-status.tsx"
import { paymentMethodIcon } from "../shared/payment-method-display.ts"
import { useBillStatus } from "../shared/use-bill-state.ts"
import { BillStatusBadge } from "./bill-status-display.tsx"

/**
 * The account a reconciliation's money came to, by name, or nothing for the
 * cash register and the card terminal: one account each, created under a
 * fixed name (`account-actions.ts`) that tells staff nothing.
 */
export function shownAccountName(reconciliation: {
  readonly transactionKind: string
  readonly accountName: string | null
}): string | null {
  return reconciliation.transactionKind === "cashRegister" ||
    reconciliation.transactionKind === "cardSwitchio"
    ? null
    : reconciliation.accountName
}

/**
 * The payment's facts as one list card: the card it charged, each method
 * that settled it and the account the money came to, the cash taken and
 * given back, the tip, its bill, its EET sales and the device that took it.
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
  const money = (value: number) =>
    formatMoney({ value: Integer(value), currency: payment.currency }, locale)

  const cardValue =
    card === undefined
      ? null
      : [card.cardLabel, card.maskedPan?.slice(-4) ?? null]
          .filter((part) => part !== null)
          .join(" •••• ")
  const cashReceived = payment.cashReceivedAmount
  const cashChange = cashReceived === null ? 0 : cashReceived - payment.amount
  const showCash = cashReceived !== null && cashReceived !== payment.amount
  const tipBase = payment.amount - receivedTipAmount

  const methodItems = paymentMethodKinds.flatMap((kind): VerticalNavItem[] => {
    // The card's own row, and the cash row below, say more than the method's.
    if (kind === "cardSwitchio" && card !== undefined) return []
    if (kind === "cashRegister" && showCash) return []
    const reconciliation = reconciliations.find(
      (candidate) => candidate.transactionKind === kind
    )
    const value = [
      reconciliation === undefined ? null : shownAccountName(reconciliation),
      reconciliation === undefined || reconciliation.variableSymbol === null
        ? null
        : t("paymentDetail.facts.variableSymbol", {
            symbol: reconciliation.variableSymbol,
          }),
    ]
      .filter((part) => part !== null)
      .join(" · ")
    return [
      {
        id: `method-${kind}`,
        kind: "static",
        disableAction: true,
        icon: <FactTile icon={paymentMethodIcon[kind]} />,
        label:
          kind === "qerkoTerminal" && qerkoTerminalTid !== null
            ? t("paymentDetail.paymentMethod.qerkoTerminalTid", {
                tid: qerkoTerminalTid,
              })
            : t(paymentMethodLabelKey[kind]),
        value: value === "" ? undefined : value,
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
          value: [
            t("paymentDetail.facts.cashReceived", {
              amount: money(cashReceived),
            }),
            cashChange > 0
              ? t("paymentDetail.facts.cashChange", {
                  amount: money(cashChange),
                })
              : null,
          ]
            .filter((part) => part !== null)
            .join(" · "),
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
        kind: "static",
        disableAction: true,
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

/** A fact row's icon on a 32 tile in the neutral fill. */
function FactTile({ icon }: { readonly icon: LucideIcon }) {
  return (
    <View
      w={32}
      h={32}
      shrink={0}
      rounded={shape.control}
      bg="neutral-soft"
      items="center"
      justify="center"
    >
      <Icon icon={icon} size={16} />
    </View>
  )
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

/** The device row's value: the name the device synced, or a dash until it has. */
function DeviceFactValue({ deviceId }: { readonly deviceId: DeviceId }) {
  const { t } = useTranslation()
  const [device] = useEvoluQuery(deviceByIdQuery(deviceId)).data
  return (
    <Text
      numberOfLines={1}
      fontSize={fontSize.sm}
      lineHeight={fontSize.sm}
      color="muted-foreground"
    >
      {device?.name ?? t("paymentDetail.emptyValue")}
    </Text>
  )
}
