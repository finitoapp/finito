import { DateIso } from "@evolu/common"
import { formatTime } from "@payky/app-shared/format-date"
import { groupByDay } from "@payky/app-shared/group-by-day"
import { formatClosingNumber } from "@payky/core/modules/closing/closing-number-utils"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { formatPaymentNumber } from "@payky/core/modules/payment-number/payment-number-utils"
import { Integer } from "@payky/core/modules/shared/schema"
import {
  type TaxDocumentInPeriodRow,
  taxDocumentsInPeriodQuery,
} from "@payky/core/modules/tax-document/tax-document-queries"
import { documentText } from "@payky/core/modules/tax-document/tax-document-text"
import type { TaxDocumentContent } from "@payky/core/modules/tax-document/tax-document-types"
import {
  documentSeriesRanges,
  documentTotal,
  isCorrectiveDocument,
  readDocumentContent,
  summarizeDocumentsVat,
} from "@payky/core/modules/tax-document/tax-document-utils"
import { taxRatePercentageToDecimalString } from "@payky/core/modules/tax-rate/tax-rate-utils"
import { addMonths, format, isValid, parse, startOfMonth } from "date-fns"
import { router, useLocalSearchParams } from "expo-router"
import ChevronLeft from "lucide-react-native/icons/chevron-left"
import ChevronRight from "lucide-react-native/icons/chevron-right"
import Download from "lucide-react-native/icons/download"
import FileMinus from "lucide-react-native/icons/file-minus"
import FileText from "lucide-react-native/icons/file-text"
import { type ReactElement, Suspense, useDeferredValue, useState } from "react"
import { Text, View, XStack, YStack } from "tamagui"
import { Button } from "../../components/ui/button.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../components/ui/toggle-group.tsx"
import { showMenuRoot } from "../../core/menu-navigation.ts"
import { useRequirePermission } from "../../core/use-access.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { edge, fontSize, fontWeight, shape } from "../../theme/tokens.ts"
import { useDocumentsOverview } from "../shared/use-documents-overview.ts"
import { ActivityFallback } from "./activity-layout.tsx"
import {
  type ActivityColumn,
  type ActivityGroup,
  ActivityList,
  type ActivityRowData,
} from "./activity-parts.tsx"
import { monthExportDays } from "./closing-view.ts"
import {
  useDaySummaryGroups,
  useDaySummaryTableColumns,
  useDocumentsDaySummary,
} from "./documents-day-summary.tsx"
import { AccountantExportDialog } from "./export-dialog.tsx"

/** Where a document's detail opens: under Accounting's Documents tab. */
export const documentHref = (documentId: string) =>
  ({
    pathname: "/accounting/documents/[documentId]",
    params: { documentId },
  }) as const

/**
 * Accounting's Documents tab (navigation/0020), under `AccountingLayout`'s
 * header and tabs: one month's documents (`?month=yyyy-MM`, this month by default),
 * as the accountant reads them. Above the list, the month's VAT per rate, what
 * it took outside the rates, and whether each series runs without a gap; the
 * list is a day to a card, newest first, each correction drawn under the
 * document it corrects; `?kind=corrective` leaves only the corrections.
 * While payments wait for their document, a button opens them in
 * Activity's sales.
 */
export function DocumentsPage() {
  return (
    <Suspense fallback={<ActivityFallback />}>
      <Documents />
    </Suspense>
  )
}

/** A document of the month, read. */
interface ListedDocument {
  readonly row: TaxDocumentInPeriodRow
  readonly content: TaxDocumentContent
  /** The day the row is listed under: its original's for a correction. */
  readonly anchorAt: string
  readonly indent: boolean
}

/** The month's documents, newest first, each correction after its original. */
const orderDocuments = (
  rows: ReadonlyArray<TaxDocumentInPeriodRow>
): ReadonlyArray<ListedDocument> => {
  const read = rows.flatMap((row) => {
    const content = readDocumentContent(row.contentJson)
    return content === null ? [] : [{ row, content }]
  })
  const listed = new Set(read.map(({ row }) => row.id))
  const underOriginal = ({ row }: (typeof read)[number]) =>
    row.originalDocumentId !== null && listed.has(row.originalDocumentId)
  const corrections = Map.groupBy(
    read.filter(underOriginal),
    ({ row }) => row.originalDocumentId
  )
  return read
    .filter((document) => !underOriginal(document))
    .flatMap((document) => [
      { ...document, anchorAt: document.row.createdAt, indent: false },
      ...(corrections.get(document.row.id) ?? []).map((correction) => ({
        ...correction,
        anchorAt: document.row.createdAt,
        indent: true,
      })),
    ])
}

const monthOf = (param: string | undefined): Date => {
  const parsed =
    param === undefined ? null : parse(param, "yyyy-MM", new Date())
  return startOfMonth(parsed !== null && isValid(parsed) ? parsed : new Date())
}

const sixDigits = (serial: number) => String(serial).padStart(6, "0")

function Documents() {
  const { t } = useTranslation()
  const locale = useLocale()
  const params = useLocalSearchParams<{ month?: string; kind?: string }>()
  const month = monthOf(params.month)
  const correctiveOnly = params.kind === "corrective"
  const summaryShown = params.kind === "summary"
  const { marks } = useDocumentsOverview()
  const waiting = [...marks.values()].filter(
    (mark) => mark === "waits" || mark === "undecided"
  ).length
  // Deferred, so another month keeps this one on screen while it loads.
  const rows = useEvoluQuery(
    useDeferredValue(
      taxDocumentsInPeriodQuery(
        DateIso.orThrow(month.toISOString()),
        DateIso.orThrow(addMonths(month, 1).toISOString())
      )
    )
  ).data

  const all = orderDocuments(rows)
  const vat = summarizeDocumentsVat(
    all.map(({ row, content }) => ({ ...row, content }))
  )
  const series = documentSeriesRanges(all.map(({ row }) => row))
  const gaps = series.reduce((sum, range) => sum + range.missing, 0)
  const listed = correctiveOnly
    ? all.filter(({ content }) => isCorrectiveDocument(content))
    : all
  const money = (value: number) =>
    formatMoney({ value: Integer(value), currency: "CZK" }, locale)

  const columns: ReadonlyArray<ActivityColumn> = [
    {
      key: "number",
      label: t("activity.columns.number"),
      flex: 1.7,
      emphasis: "strong",
    },
    { key: "time", label: t("activity.columns.issued"), flex: 0.7 },
    { key: "kind", label: t("activity.columns.kind"), flex: 2 },
    { key: "base", label: t("activity.columns.base"), flex: 1, align: "end" },
    { key: "tax", label: t("activity.columns.tax"), flex: 0.9, align: "end" },
    {
      key: "total",
      label: t("activity.columns.total"),
      flex: 1,
      align: "end",
    },
    { key: "payment", label: t("activity.columns.payment"), flex: 1.1 },
    { key: "closing", label: t("activity.columns.closing"), flex: 1.1 },
  ]

  const toRow = ({ row, content, indent }: ListedDocument): ActivityRowData => {
    const corrective = isCorrectiveDocument(content)
    const text = documentText(content, { type: "none" })
    const kind = corrective
      ? t("activity.documents.corrects", { number: content.originalNumber })
      : text.heading
    const payment =
      row.paymentSerialNumber === null
        ? "—"
        : formatPaymentNumber({
            date: row.paymentNumberDate,
            codeIndex: row.paymentCodeIndex,
            serialNumber: row.paymentSerialNumber,
          })
    const [closing] = row.closings
    const total = money(documentTotal(content))
    return {
      id: row.id,
      title: content.number,
      details: [
        formatTime(new Date(row.createdAt), locale),
        kind,
        row.paymentSerialNumber === null
          ? null
          : t("paymentHistory.paymentNumber", { number: payment }),
        closing === undefined ? null : formatClosingNumber(closing),
      ].filter((part) => part !== null),
      methodKinds: [],
      statusIcon: (
        <Icon
          icon={corrective ? FileMinus : FileText}
          color="muted-foreground"
        />
      ),
      amount: total,
      isVoid: false,
      statusLabel: text.taxStatus ?? text.heading,
      href: documentHref(row.id),
      indent,
      cells: {
        number: content.number,
        time: formatTime(new Date(row.createdAt), locale),
        kind,
        base: money(content.recap.reduce((sum, line) => sum + line.base, 0)),
        tax: money(content.recap.reduce((sum, line) => sum + line.tax, 0)),
        total: (
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            fontWeight={fontWeight.semibold}
            fontVariant={["tabular-nums"]}
          >
            {total}
          </Text>
        ),
        payment,
        closing:
          closing === undefined
            ? t("activity.documents.closingWaits")
            : formatClosingNumber(closing),
      },
    }
  }

  const groups: ReadonlyArray<ActivityGroup> = groupByDay(
    listed,
    (document) => new Date(document.anchorAt)
  ).map((group) => ({
    key: group.date.toDateString(),
    date: group.date,
    rows: group.items.map(toRow),
  }))

  const moveMonth = (by: number) =>
    router.setParams({ month: format(addMonths(month, by), "yyyy-MM") })

  const header = (
    <YStack gap={12}>
      {/* Wraps on a phone, the month and its arrows kept together, so
              the export stays on screen rather than past a sideways scroll. */}
      <XStack flexWrap="wrap" items="center" gap={8}>
        <XStack items="center" gap={8}>
          <Button
            variant="outline"
            size="icon"
            iconStart={ChevronLeft}
            aria-label={t("activity.documents.previousMonth")}
            onPress={() => moveMonth(-1)}
          />
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            fontWeight={fontWeight.semibold}
            minW={120}
            text="center"
          >
            {new Intl.DateTimeFormat(locale, {
              month: "long",
              year: "numeric",
            }).format(month)}
          </Text>
          <Button
            variant="outline"
            size="icon"
            iconStart={ChevronRight}
            aria-label={t("activity.documents.nextMonth")}
            onPress={() => moveMonth(1)}
          />
        </XStack>
        <ToggleGroup
          value={
            summaryShown ? "summary" : correctiveOnly ? "corrective" : "all"
          }
          onValueChange={(next) =>
            router.setParams({
              kind:
                next === "corrective" || next === "summary" ? next : undefined,
            })
          }
          variant="outline"
        >
          <ToggleGroupItem value="all" px={12}>
            {t("activity.documents.filter.all")}
          </ToggleGroupItem>
          <ToggleGroupItem value="corrective" px={12}>
            {t("activity.documents.filter.corrective")}
          </ToggleGroupItem>
          <ToggleGroupItem value="summary" px={12}>
            {t("activity.documents.filter.summary")}
          </ToggleGroupItem>
        </ToggleGroup>
        {waiting === 0 ? null : (
          <Button
            variant="outline"
            label={t("activity.documents.undecided", { count: waiting })}
            onPress={() =>
              showMenuRoot({
                pathname: "/activity",
                params: { filter: "missingDocument" },
              })
            }
          />
        )}
        <View flex={1} />
        <MonthExport month={month} />
      </XStack>
      {all.length === 0 ? null : (
        <XStack flexWrap="wrap" gap={8}>
          {vat.rates.map((rate) => (
            <SummaryCard
              key={rate.ratePercentage}
              label={t("activity.documents.vat.base", {
                rate: taxRatePercentageToDecimalString(rate.ratePercentage),
              })}
              value={money(rate.base)}
              note={t("activity.documents.vat.tax", {
                amount: money(rate.tax),
              })}
            />
          ))}
          {vat.outside === 0 ? null : (
            <SummaryCard
              label={t("activity.documents.vat.outside")}
              value={money(vat.outside)}
              note={t("activity.documents.vat.outsideNote")}
            />
          )}
          <SummaryCard
            label={t("activity.documents.series.title")}
            value={series
              .map(
                (range) =>
                  `${range.label}: ${sixDigits(range.first)}–${sixDigits(range.last)}`
              )
              .join("\n")}
            note={
              gaps === 0
                ? t("activity.documents.series.continuous")
                : t("activity.documents.series.gaps", { count: gaps })
            }
            warning={gaps > 0}
          />
        </XStack>
      )}
      {summaryShown ? (
        <Text
          fontSize={fontSize.xs}
          lineHeight={fontSize.sm}
          color="muted-foreground"
        >
          {t("activity.documents.summary.note")}
        </Text>
      ) : null}
    </YStack>
  )

  return summaryShown ? (
    <DaySummaryList month={month} header={header} />
  ) : (
    <ActivityList
      groups={groups}
      columns={columns}
      header={header}
      emptyListTitle={t("accounting.tabs.documents")}
      emptyTitle={t("activity.documents.empty.title")}
      emptyDescription={t("activity.documents.empty.description")}
      hasMore={false}
      isPending={false}
      loadMore={() => {}}
    />
  )
}

/**
 * The month's documents summed by day (closing/0020), under the same
 * header as the list: the days `doklady-souhrn-….csv` writes for the month.
 */
function DaySummaryList({
  month,
  header,
}: {
  readonly month: Date
  readonly header: ReactElement
}) {
  const { t } = useTranslation()
  const { days, columns } = useDocumentsDaySummary(month)
  return (
    <ActivityList
      groups={useDaySummaryGroups(days, columns)}
      columns={useDaySummaryTableColumns(columns)}
      header={header}
      emptyListTitle={t("accounting.tabs.documents")}
      emptyTitle={t("activity.documents.empty.title")}
      emptyDescription={t("activity.documents.empty.description")}
      hasMore={false}
      isPending={false}
      loadMore={() => {}}
    />
  )
}

/**
 * The export for the accountant (closing/0013) for a Czech business, behind
 * `admin`, at the end of the month's toolbar: it opens on the month shown
 * (navigation/0020).
 */
function MonthExport({ month }: { readonly month: Date }) {
  const { t } = useTranslation()
  const { require } = useRequirePermission()
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const [open, setOpen] = useState(false)
  if (legalEntity?.country !== "CZ") return null
  return (
    <>
      <Button
        variant="outline"
        iconStart={Download}
        label={t("closing.export.title")}
        onPress={async () => {
          if (await require("admin", "access.action.exportForAccountant"))
            setOpen(true)
        }}
      />
      <AccountantExportDialog
        // A month moved to opens the dialog on that month.
        key={month.toISOString()}
        open={open}
        onClose={() => setOpen(false)}
        days={monthExportDays(month, new Date())}
      />
    </>
  )
}

/** One figure of the month above the list: a rate's VAT, the series. */
function SummaryCard({
  label,
  value,
  note,
  warning = false,
}: {
  readonly label: string
  readonly value: string
  readonly note: string
  readonly warning?: boolean
}) {
  return (
    <View
      bg="card"
      {...edge("block")}
      rounded={shape.card}
      px={16}
      py={12}
      gap={4}
      minW={160}
      flex={1}
    >
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        color="muted-foreground"
      >
        {label}
      </Text>
      <Text
        fontSize={fontSize.base}
        lineHeight={fontSize.base}
        fontWeight={fontWeight.semibold}
        fontVariant={["tabular-nums"]}
      >
        {value}
      </Text>
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        color={warning ? "warning" : "muted-foreground"}
      >
        {note}
      </Text>
    </View>
  )
}
