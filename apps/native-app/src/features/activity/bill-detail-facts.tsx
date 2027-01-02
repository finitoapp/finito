import type { InferRow } from "@evolu/common"
import { sqliteTrue } from "@evolu/common"
import { formatElapsed } from "@payky/app-shared/format-elapsed"
import { nextMinute, useNow } from "@payky/app-shared/use-now"
import type { billByIdQuery } from "@payky/core/modules/bill/bill-queries"
import type { BillId } from "@payky/core/modules/bill/bill-types"
import { eetSalesByBillIdQuery } from "@payky/core/modules/eet/eet-queries"
import { deriveEetSaleStatus } from "@payky/core/modules/eet/eet-utils"
import { refundSummariesByBillIdQuery } from "@payky/core/modules/refund/refund-queries"
import { Integer } from "@payky/core/modules/shared/schema"
import { tablesQuery } from "@payky/core/modules/table/table-queries"
import Ban from "lucide-react-native/icons/ban"
import CircleCheck from "lucide-react-native/icons/circle-check"
import Clock from "lucide-react-native/icons/clock"
import FileCheck from "lucide-react-native/icons/file-check"
import Smartphone from "lucide-react-native/icons/smartphone"
import Table2 from "lucide-react-native/icons/table-2"
import Undo2 from "lucide-react-native/icons/undo-2"
import { Suspense } from "react"
import {
  VerticalNav,
  type VerticalNavItem,
} from "../../components/vertical-nav.tsx"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { EetSaleStatusLabel } from "../shared/eet-sale-status.tsx"
import { formatDetailWhen } from "../shared/format-detail-when.ts"
import type { useBillStatus } from "../shared/use-bill-state.ts"
import { DeviceFactValue, FactTile } from "./detail-parts.tsx"

type BillRow = InferRow<ReturnType<typeof billByIdQuery>>

/**
 * The bill's facts as one list card, as the payment's: its table, when it
 * opened (and for how long, while open), closed or was canceled, the device
 * that opened it, its EET sales and what was given back.
 */
export function BillFacts({
  billId,
  bill,
  billStatus,
}: {
  readonly billId: BillId
  readonly bill: BillRow
  readonly billStatus: NonNullable<ReturnType<typeof useBillStatus>>
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const isOpen = billStatus.status === "open"
  // Ticks each minute while open, so the duration counts up.
  const now = useNow((at) => (isOpen ? [nextMinute(at)] : []))
  const tables = useEvoluQuery(tablesQuery).data
  const eetSales = useEvoluQuery(eetSalesByBillIdQuery(billId)).data
  const refunds = useEvoluQuery(refundSummariesByBillIdQuery(billId)).data
  const when = (value: string | number) =>
    formatDetailWhen(new Date(value), now, t, locale)

  const refunded = refunds.reduce((sum, refund) => sum + refund.amount, 0)
  const confirmedSales = eetSales.filter((sale) => {
    const status = deriveEetSaleStatus({
      confirmation:
        sale.pok === null ? null : { isTest: sale.isTest === sqliteTrue },
      environment: sale.environment,
      unsupportedReason: sale.unsupportedReason,
      lastAttemptResult: sale.lastAttemptResult,
    })
    return status === "confirmed" || status === "testConfirmed"
  }).length
  const [onlySale] = eetSales
  const endedAt =
    billStatus.status === "closed"
      ? bill.closedAt
      : billStatus.status === "canceled"
        ? bill.canceledAt
        : null

  const items: ReadonlyArray<VerticalNavItem | null> = [
    {
      id: "table",
      kind: "static",
      disableAction: true,
      icon: <FactTile icon={Table2} />,
      label: t("billDetail.table"),
      value:
        bill.tableId === null
          ? t("billDetail.noTable")
          : (tables.find((candidate) => candidate.id === bill.tableId)?.name ??
            t("billDetail.emptyValue")),
    },
    {
      id: "opened",
      kind: "static",
      disableAction: true,
      icon: <FactTile icon={Clock} />,
      label: t("billDetail.facts.opened"),
      value: [
        when(bill.createdAt),
        // Under a minute says nothing the time beside it does not.
        isOpen && now.getTime() - new Date(bill.createdAt).getTime() >= 60_000
          ? formatElapsed(
              now.getTime() - new Date(bill.createdAt).getTime(),
              locale
            )
          : null,
      ]
        .filter((part) => part !== null)
        .join(" · "),
    },
    endedAt === null
      ? null
      : {
          id: "ended",
          kind: "static",
          disableAction: true,
          icon: (
            <FactTile
              icon={billStatus.status === "canceled" ? Ban : CircleCheck}
            />
          ),
          label: t(
            billStatus.status === "canceled"
              ? "billDetail.facts.canceled"
              : "billDetail.facts.closed"
          ),
          value: when(endedAt),
        },
    bill.deviceId === null
      ? null
      : {
          id: "device",
          kind: "static",
          disableAction: true,
          icon: <FactTile icon={Smartphone} />,
          label: t("paymentDetail.deviceId"),
          value: (
            <Suspense fallback={null}>
              <DeviceFactValue deviceId={bill.deviceId} />
            </Suspense>
          ),
        },
    onlySale === undefined
      ? null
      : {
          id: "eet",
          kind: "static",
          disableAction: true,
          icon: <FactTile icon={FileCheck} />,
          label: t("paymentDetail.eet.title"),
          // One sale says its own status; several, how many are confirmed.
          value:
            eetSales.length === 1 ? (
              <EetSaleStatusLabel sale={onlySale} />
            ) : (
              t("billDetail.facts.eet", {
                confirmed: confirmedSales,
                total: eetSales.length,
              })
            ),
        },
    refunded === 0
      ? null
      : {
          id: "refunded",
          kind: "static",
          disableAction: true,
          icon: <FactTile icon={Undo2} />,
          label: t("billDetail.facts.refunded"),
          value: formatMoney(
            { value: Integer(refunded), currency: bill.currency },
            locale
          ),
        },
  ]
  return <VerticalNav items={items.filter((item) => item !== null)} />
}
