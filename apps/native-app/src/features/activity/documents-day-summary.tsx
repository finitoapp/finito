import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  composeExportedDocuments,
  exportDays,
  summaryRates,
} from "@payky/core/modules/accounting-export/accounting-export-actions"
import {
  type DocumentKind,
  type DocumentMethod,
  type DocumentSummaryFacts,
  describeSummaryRow,
  type RateMap,
  summarizeDocuments,
} from "@payky/core/modules/accounting-export/accounting-export-csv"
import {
  type DaySummaryColumns,
  type DocumentDaySummary,
  daySummaryColumns,
  type PeriodSums,
  summarizeByDay,
  summarizeMonth,
} from "@payky/core/modules/accounting-export/accounting-export-day-summary"
import {
  exportDeviceNamesQuery,
  exportDocumentActivitiesQuery,
  exportDocumentsQuery,
} from "@payky/core/modules/accounting-export/accounting-export-queries"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { isFeatureEnabled } from "@payky/core/modules/app-settings/app-settings-utils"
import { businessActivityNamesQuery } from "@payky/core/modules/business-activity/business-activity-queries"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import type { Currency } from "@payky/core/modules/shared/schema"
import { Integer } from "@payky/core/modules/shared/schema"
import { taxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
import { taxRatePercentageToDecimalString } from "@payky/core/modules/tax-rate/tax-rate-utils"
import { parseISO } from "date-fns"
import { Text, View, XStack, YStack } from "tamagui"
import {
  Collapsible,
  CollapsibleChevron,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../../components/ui/collapsible.tsx"
import {
  useEvoluQuery,
  useOptionalEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import {
  edge,
  fontSize,
  fontWeight,
  rowRule,
  shape,
} from "../../theme/tokens.ts"
import {
  type ActivityColumn,
  type ActivityGroup,
  type ActivityPill,
  ActivityPills,
  ActivityTableColumns,
  Cell,
} from "./activity-parts.tsx"
import { exportRange, monthExportDays } from "./export-view.ts"

/*
 * Accounting's documents summed by day (closing/0020): the rows of the
 * accountant export's summary (closing/0017) for the month shown, read by
 * the export's own queries for the export's own days, composed by
 * `composeExportedDocuments`, summed by `summarizeDocuments` and read by
 * `describeSummaryRow`, as `loadAccountantExport` does, so a day here is
 * that day of `doklady-souhrn-….csv`. Only the split of a day into its
 * takings, its invoices and its money by way of payment is the screen's
 * (`summarizeByDay`).
 */

const kindKeys = {
  simplifiedTaxDocument:
    "activity.documents.summary.kind.simplifiedTaxDocument",
  fullTaxDocument: "activity.documents.summary.kind.fullTaxDocument",
  receipt: "activity.documents.summary.kind.receipt",
  receiptWithoutBuyer: "activity.documents.summary.kind.receiptWithoutBuyer",
  correctiveTaxDocument:
    "activity.documents.summary.kind.correctiveTaxDocument",
  cancel: "activity.documents.summary.kind.cancel",
  refundReceipt: "activity.documents.summary.kind.refundReceipt",
  takenBack: "activity.documents.summary.kind.takenBack",
} satisfies Record<DocumentKind | "takenBack", TranslationKey>

const methodKeys = {
  cash: "activity.documents.summary.method.cash",
  card: "activity.documents.summary.method.card",
  transfer: "activity.documents.summary.method.transfer",
  qerko: "activity.documents.summary.method.qerko",
  bitcoin: "activity.documents.summary.method.bitcoin",
  other: "activity.documents.summary.method.other",
} satisfies Record<DocumentMethod, TranslationKey>

/** A cancel pays nothing back: its row names no way of payment. */
const methodKey = (method: DocumentMethod | null): TranslationKey =>
  method === null
    ? "activity.documents.summary.method.none"
    : methodKeys[method]

/**
 * The month's days of `doklady-souhrn-….csv`, as the export sheet opened
 * on the month would write them (`monthExportDays`), and the columns they
 * need.
 */
export const useDocumentsDaySummary = (
  month: Date,
  now: Date
): {
  readonly days: ReadonlyArray<DocumentDaySummary>
  readonly columns: DaySummaryColumns
} => {
  const { fromDay, lastDay } = exportDays(
    exportRange(monthExportDays(month, now))
  )
  const [settings] = useEvoluQuery(settingsQuery).data
  // As the export reads them (closing/0012): nothing more while off.
  const businessActivitiesOn = isFeatureEnabled(
    settings,
    "businessActivitiesEnabled"
  )
  const activityNamesQuery = businessActivitiesOn
    ? businessActivityNamesQuery
    : null
  const activitiesQuery = businessActivitiesOn
    ? exportDocumentActivitiesQuery(fromDay, lastDay)
    : null
  usePreloadEvoluQueries([
    legalEntityQuery,
    taxRatesQuery,
    exportDeviceNamesQuery,
    exportDocumentsQuery(fromDay, lastDay),
    activityNamesQuery,
    activitiesQuery,
  ])
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const taxRates = useEvoluQuery(taxRatesQuery).data
  const deviceNameRows = useEvoluQuery(exportDeviceNamesQuery).data
  const documentRows = useEvoluQuery(
    exportDocumentsQuery(fromDay, lastDay)
  ).data
  const activityNames = useOptionalEvoluQuery(activityNamesQuery).data
  const activityRows = useOptionalEvoluQuery(activitiesQuery).data

  const { documents, businessActivities } = composeExportedDocuments({
    deviceNameRows,
    documentRows,
    businessActivities: businessActivitiesOn
      ? { names: activityNames, rows: activityRows }
      : null,
  })
  const days = summarizeByDay(
    summarizeDocuments(documents, businessActivities).map(describeSummaryRow),
    fromDay
  )
  return {
    days,
    columns: daySummaryColumns(days, summaryRates({ legalEntity, taxRates })),
  }
}

/** A row's group of the summary: what tells it from its day's other rows. */
const rowKey = (row: DocumentSummaryFacts) =>
  [row.kind, row.method, row.currency, row.numbers, row.businessActivity].join(
    "|"
  )

/** The amounts a row or a day's sum shows, in the summary's columns. */
interface Amounts {
  readonly rates: RateMap
  readonly tip: number
  readonly rounding: number
  readonly overpayment: number
  readonly total: number
}

/** A table column's amount of `amounts`, by the column's key. */
const amountOf = (amounts: Amounts, key: string): number | null => {
  const [part, rate] = key.split(":")
  if (part === "base" || part === "tax") {
    const sums = amounts.rates.get(Number(rate))
    return sums === undefined ? null : sums[part]
  }
  if (part === "exempt") return amounts.rates.get(0)?.total ?? null
  if (part === "outside") return amounts.rates.get(null)?.total ?? null
  if (part === "tip") return amounts.tip
  if (part === "rounding") return amounts.rounding
  if (part === "overpayment") return amounts.overpayment
  if (part === "total") return amounts.total
  return null
}

const amountKeys = (columns: DaySummaryColumns): ReadonlyArray<string> => [
  ...columns.rates.flatMap((rate) => [`base:${rate}`, `tax:${rate}`]),
  ...(columns.exempt ? ["exempt"] : []),
  ...(columns.outside ? ["outside"] : []),
  ...(columns.tip ? ["tip"] : []),
  ...(columns.rounding ? ["rounding"] : []),
  ...(columns.overpayment ? ["overpayment"] : []),
  "total",
]

const useSummaryFormat = () => {
  const { t } = useTranslation()
  const locale = useLocale()
  const money = (value: number, currency: Currency) =>
    formatMoney({ value: Integer(value), currency }, locale)
  const dayMonth = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "numeric",
  })
  const shortDay = (day: string) => dayMonth.format(parseISO(day))
  const kindOf = (row: DocumentSummaryFacts) => t(kindKeys[row.kind])
  const methodOf = (row: DocumentSummaryFacts) =>
    row.method === null ? "—" : t(methodKeys[row.method])
  /** What a row says beyond its numbers (closing/0020). */
  const pillsOf = (row: DocumentSummaryFacts): ReadonlyArray<ActivityPill> => [
    ...(row.kind === "takenBack" && row.issuedOn !== null
      ? [
          {
            id: "bookOn",
            label: t("activity.documents.summary.bookOn", {
              day: shortDay(row.issuedOn),
            }),
            tone: "neutral" as const,
          },
        ]
      : row.issuedOnDays.some((day) => day !== row.suppliedOn)
        ? [
            {
              id: "issuedOn",
              label: t("activity.documents.summary.issuedOn", {
                days: row.issuedOnDays.map(shortDay).join(", "),
              }),
              tone: "neutral" as const,
            },
          ]
        : []),
    ...(row.kind === "cancel" && row.method === null
      ? [
          {
            id: "nothingReturned",
            label: t("activity.documents.summary.nothingReturned"),
            tone: "neutral" as const,
          },
        ]
      : []),
  ]
  const numbersOf = (row: DocumentSummaryFacts) =>
    row.takenBack === null
      ? row.numbers
      : t("activity.documents.summary.replaced", row.takenBack)
  return { t, money, kindOf, methodOf, pillsOf, numbersOf }
}

/** The table's columns: the document, how it was paid, then the amounts. */
export const useDaySummaryTableColumns = (
  columns: DaySummaryColumns
): ReadonlyArray<ActivityColumn> => {
  const { t } = useTranslation()
  const labelOf = (key: string): string => {
    const [part, rate] = key.split(":")
    const percent = taxRatePercentageToDecimalString(Number(rate))
    if (part === "base")
      return t("activity.documents.vat.base", { rate: percent })
    if (part === "tax")
      return t("activity.documents.summary.column.tax", { rate: percent })
    if (part === "exempt") return t("activity.documents.summary.column.exempt")
    if (part === "outside")
      return t("activity.documents.summary.column.outside")
    if (part === "tip") return t("activity.documents.summary.column.tip")
    if (part === "rounding")
      return t("activity.documents.summary.column.rounding")
    if (part === "overpayment")
      return t("activity.documents.summary.column.overpayment")
    return t("activity.columns.total")
  }
  return [
    {
      key: "document",
      label: t("activity.documents.summary.column.document"),
      flex: 2.6,
    },
    {
      key: "method",
      label: t("activity.documents.summary.column.method"),
      flex: 1,
    },
    ...amountKeys(columns).map(
      (key): ActivityColumn => ({
        key,
        label: labelOf(key),
        flex: key === "total" ? 1.1 : 1,
        align: "end",
        emphasis: key === "total" ? "strong" : undefined,
      })
    ),
  ]
}

/**
 * The month's days as `ActivityList`'s groups: each day's tab names its
 * takings, its card is `DaySummaryCard`; the first day before the month
 * takes a heading (closing/0020).
 */
export const useDaySummaryGroups = (
  days: ReadonlyArray<DocumentDaySummary>,
  columns: DaySummaryColumns
): ReadonlyArray<ActivityGroup> => {
  const { t, money } = useSummaryFormat()
  return days.map((day, index) => ({
    key: `summary:${day.day}:${day.currency}`,
    date: parseISO(day.day),
    summary: {
      label: [
        t("activity.documents.summary.documents", { count: day.takingsCount }),
        ...(day.invoiceCount === 0
          ? []
          : [
              t("activity.documents.summary.invoices", {
                count: day.invoiceCount,
              }),
            ]),
      ].join(" · "),
      total: t("activity.documents.summary.takingsAmount", {
        amount: money(day.takingsSums.total, day.currency),
      }),
    },
    rows: [],
    heading:
      day.earlier && days[index - 1]?.earlier !== true ? (
        <EarlierHeading />
      ) : undefined,
    content: (table) => (
      <DaySummaryCard day={day} columns={columns} table={table} />
    ),
  }))
}

function EarlierHeading() {
  const { t } = useTranslation()
  return (
    <YStack gap={4} pt={8} {...rowRule(false)}>
      <Text
        pt={12}
        fontSize={fontSize.base}
        lineHeight={fontSize.base}
        fontWeight={fontWeight.bold}
      >
        {t("activity.documents.summary.earlier")}
      </Text>
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.sm}
        color="muted-foreground"
      >
        {t("activity.documents.summary.earlierNote")}
      </Text>
    </YStack>
  )
}

/**
 * A day of the summary (closing/0020): its takings with their sum, its
 * invoices apart, and all its money by way of payment; a table on a wide
 * list, rows that open their amounts on a phone.
 */
function DaySummaryCard({
  day,
  columns,
  table,
}: {
  readonly day: DocumentDaySummary
  readonly columns: DaySummaryColumns
  readonly table: ReadonlyArray<ActivityColumn> | undefined
}) {
  const { t } = useTranslation()
  const Row = table === undefined ? PhoneRow : TableRow
  return (
    <>
      {table === undefined ? null : <ActivityTableColumns columns={table} />}
      {day.takings.map((row, index) => (
        <Row
          key={rowKey(row)}
          row={row}
          columns={columns}
          table={table}
          first={table === undefined && index === 0}
        />
      ))}
      <SumRow day={day} columns={columns} table={table} />
      {day.invoices.length === 0 ? null : (
        <>
          <Text
            px={16}
            pt={16}
            pb={8}
            {...rowRule(false)}
            fontSize={fontSize.xs}
            lineHeight={fontSize.xs}
            fontWeight={fontWeight.semibold}
            textTransform="uppercase"
            color="muted-foreground"
          >
            {t("activity.documents.summary.invoicesTitle")}
          </Text>
          {day.invoices.map((row) => (
            <Row
              key={rowKey(row)}
              row={row}
              columns={columns}
              table={table}
              first={false}
            />
          ))}
        </>
      )}
      <ByMethod day={day} wide={table !== undefined} />
    </>
  )
}

interface RowProps {
  readonly row: DocumentSummaryFacts
  readonly columns: DaySummaryColumns
  readonly table: ReadonlyArray<ActivityColumn> | undefined
  readonly first: boolean
}

function TableRow({ row, table }: RowProps) {
  const { money, kindOf, methodOf, pillsOf, numbersOf } = useSummaryFormat()
  const amount = (key: string) => {
    // Celkem as the CSV writes it: the group's, on its first row only.
    const value = key === "total" ? row.groupTotal : amountOf(row, key)
    return value === null || value === 0 ? "—" : money(value, row.currency)
  }
  return (
    <XStack
      w="100%"
      gap={12}
      px={16}
      py={12}
      items="flex-start"
      {...rowRule(false)}
    >
      {(table ?? []).map((column) => (
        <Cell key={column.key} column={column} kind="body">
          {column.key === "document" ? (
            <YStack gap={4} items="flex-start">
              <Text
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                fontWeight={fontWeight.semibold}
              >
                {kindOf(row)}
              </Text>
              <Text
                fontSize={fontSize.xs}
                lineHeight={fontSize.sm}
                color="muted-foreground"
              >
                {[numbersOf(row), row.buyer?.name ?? null, row.businessActivity]
                  .filter((part) => part !== null)
                  .join(" · ")}
              </Text>
              <ActivityPills pills={pillsOf(row)} />
            </YStack>
          ) : column.key === "method" ? (
            methodOf(row)
          ) : (
            amount(column.key)
          )}
        </Cell>
      ))}
    </XStack>
  )
}

/** A phone's row: the document, how it was paid and its total; pressed, its amounts. */
function PhoneRow({ row, columns, first }: RowProps) {
  const { t, money, kindOf, methodOf, pillsOf, numbersOf } = useSummaryFormat()
  return (
    <Collapsible>
      <CollapsibleTrigger px={16} py={12} gap={4} {...rowRule(first)}>
        <XStack items="center" gap={8}>
          <Text
            flex={1}
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            fontWeight={fontWeight.semibold}
          >
            {kindOf(row)}
          </Text>
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            fontWeight={fontWeight.semibold}
            fontVariant={["tabular-nums"]}
          >
            {row.groupTotal === null
              ? null
              : money(row.groupTotal, row.currency)}
          </Text>
          <CollapsibleChevron size={16} color="muted-foreground" />
        </XStack>
        <Text
          fontSize={fontSize.xs}
          lineHeight={fontSize.sm}
          color="muted-foreground"
        >
          {[
            methodOf(row),
            !row.first || row.count === null
              ? null
              : t("activity.documents.summary.documents", { count: row.count }),
            row.buyer?.name ?? null,
            row.businessActivity,
          ]
            .filter((part) => part !== null)
            .join(" · ")}
        </Text>
        <ActivityPills pills={pillsOf(row)} />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <YStack mx={16} mb={12} p={12} gap={6} rounded={12} bg="neutral-soft">
          <Text
            fontSize={fontSize.xs}
            lineHeight={fontSize.sm}
            color="muted-foreground"
          >
            {numbersOf(row)}
          </Text>
          <AmountLines
            amounts={row}
            columns={columns}
            currency={row.currency}
          />
        </YStack>
      </CollapsibleContent>
    </Collapsible>
  )
}

/** A phone's amounts: a line per rate and per amount beyond the goods. */
function AmountLines({
  amounts,
  columns,
  currency,
}: {
  readonly amounts: Amounts
  readonly columns: DaySummaryColumns
  readonly currency: Currency
}) {
  const { t, money } = useSummaryFormat()
  const lines = [
    ...columns.rates.flatMap((rate) => {
      const sums = amounts.rates.get(rate)
      if (sums === undefined) return []
      const percent = taxRatePercentageToDecimalString(rate)
      return [
        [
          t("activity.documents.vat.base", { rate: percent }),
          money(sums.base, currency),
        ],
        [
          t("activity.documents.summary.column.tax", { rate: percent }),
          money(sums.tax, currency),
        ],
      ] as const
    }),
    ...(
      [
        ["exempt", t("activity.documents.summary.column.exempt")],
        ["outside", t("activity.documents.summary.column.outside")],
        ["tip", t("activity.documents.summary.column.tip")],
        ["rounding", t("activity.documents.summary.column.rounding")],
        ["overpayment", t("activity.documents.summary.column.overpayment")],
      ] as const
    ).flatMap(([key, label]) => {
      const value = amountOf(amounts, key)
      return value === null || value === 0
        ? []
        : [[label, money(value, currency)] as const]
    }),
  ]
  return lines.map(([label, value]) => (
    <XStack key={label} gap={8}>
      <Text flex={1} fontSize={fontSize.xs} lineHeight={fontSize.sm}>
        {label}
      </Text>
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.sm}
        fontVariant={["tabular-nums"]}
      >
        {value}
      </Text>
    </XStack>
  ))
}

/** The day's takings summed: one summary document of the day. */
function SumRow({
  day,
  columns,
  table,
}: {
  readonly day: DocumentDaySummary
  readonly columns: DaySummaryColumns
  readonly table: ReadonlyArray<ActivityColumn> | undefined
}) {
  const { t, money } = useSummaryFormat()
  const sums = day.takingsSums
  if (table === undefined)
    return (
      <YStack px={16} py={12} gap={6} bg="neutral-soft" {...rowRule(false)}>
        <XStack items="baseline" gap={8}>
          <Text
            flex={1}
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            fontWeight={fontWeight.semibold}
          >
            {t("activity.documents.summary.takings")}
          </Text>
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            fontWeight={fontWeight.bold}
            fontVariant={["tabular-nums"]}
          >
            {money(sums.total, day.currency)}
          </Text>
        </XStack>
        <AmountLines amounts={sums} columns={columns} currency={day.currency} />
      </YStack>
    )
  return (
    <XStack
      w="100%"
      gap={12}
      px={16}
      py={14}
      items="flex-start"
      bg="neutral-soft"
      {...rowRule(false)}
    >
      {table.map((column) => (
        <Cell key={column.key} column={column} kind="total">
          {column.key === "document"
            ? t("activity.documents.summary.takings")
            : column.key === "method"
              ? t("activity.documents.summary.takingsNote")
              : (() => {
                  const value = amountOf(sums, column.key)
                  return value === null || value === 0
                    ? "—"
                    : money(value, day.currency)
                })()}
        </Cell>
      ))}
    </XStack>
  )
}

/** All the day's money by way of payment, the invoices' and refunds' too. */
function ByMethod({
  day,
  wide,
}: {
  readonly day: DocumentDaySummary
  readonly wide: boolean
}) {
  const { t, money } = useSummaryFormat()
  return (
    <View
      px={16}
      py={12}
      gap={wide ? 20 : 6}
      flexDirection={wide ? "row" : "column"}
      flexWrap="wrap"
      {...rowRule(false)}
    >
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={fontWeight.semibold}
      >
        {t("activity.documents.summary.byMethod")}
      </Text>
      {day.byMethod.length === 0 ? (
        <Text
          fontSize={fontSize.xs}
          lineHeight={fontSize.sm}
          color="muted-foreground"
        >
          {t("activity.documents.summary.nothingMoved")}
        </Text>
      ) : (
        day.byMethod.map(({ method, total }) => (
          <XStack key={method} gap={8} items="baseline">
            <Text
              flex={wide ? undefined : 1}
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
            >
              {t(methodKey(method))}
            </Text>
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              fontWeight={fontWeight.semibold}
              fontVariant={["tabular-nums"]}
            >
              {money(total, day.currency)}
            </Text>
          </XStack>
        ))
      )}
    </View>
  )
}

/**
 * The month's figures above accounting's documents (closing/0022), summed
 * from the summary's days (`summarizeMonth`): the VAT by rate, the goods
 * outside the rates, the money by way of payment, and the tips, rounding
 * and overpayment apart; a day of supply before the month on a card of its
 * own.
 */
export function MonthSummaryCards({
  days,
  columns,
}: {
  readonly days: ReadonlyArray<DocumentDaySummary>
  readonly columns: DaySummaryColumns
}) {
  const { t, money } = useSummaryFormat()
  const { month, earlier } = summarizeMonth(days)
  const percent = taxRatePercentageToDecimalString
  const monthCards = ({ currency, sums, byMethod }: PeriodSums) => {
    const amount = (key: string, label: string) => {
      const value = amountOf(sums, key)
      return value === null || value === 0 ? null : (
        <SummaryCard
          key={`${currency}:${key}`}
          label={label}
          value={money(value, currency)}
        />
      )
    }
    return [
      ...columns.rates.flatMap((rate) => {
        const rateSums = sums.rates.get(rate)
        return rateSums === undefined ||
          (rateSums.base === 0 && rateSums.tax === 0)
          ? []
          : [
              <SummaryCard
                key={`${currency}:base:${rate}`}
                label={t("activity.documents.vat.base", {
                  rate: percent(rate),
                })}
                value={money(rateSums.base, currency)}
                note={t("activity.documents.vat.tax", {
                  amount: money(rateSums.tax, currency),
                })}
              />,
            ]
      }),
      amount("exempt", t("activity.documents.summary.column.exempt")),
      amount("outside", t("activity.documents.summary.column.outside")),
      <SummaryCard
        key={`${currency}:total`}
        label={t("activity.documents.month.total")}
        value={money(sums.total, currency)}
        note={byMethod
          .filter(({ total }) => total !== 0)
          .map(
            ({ method, total }) =>
              `${t(methodKey(method))} ${money(total, currency)}`
          )
          .join("\n")}
      />,
      amount("tip", t("activity.documents.summary.column.tip")),
      amount("rounding", t("activity.documents.summary.column.rounding")),
      amount("overpayment", t("activity.documents.summary.column.overpayment")),
    ]
  }
  return (
    <>
      {month.flatMap(monthCards)}
      {earlier.map(({ currency, sums }) => (
        <SummaryCard
          key={`${currency}:earlier`}
          label={t("activity.documents.month.earlier")}
          value={money(sums.total, currency)}
          note={columns.rates
            .flatMap((rate) => {
              const tax = sums.rates.get(rate)?.tax ?? 0
              return tax === 0
                ? []
                : [
                    `${t("activity.documents.summary.column.tax", {
                      rate: percent(rate),
                    })} ${money(tax, currency)}`,
                  ]
            })
            .join("\n")}
        />
      ))}
    </>
  )
}

/** One figure of the month above the list: a rate's VAT, the series. */
export function SummaryCard({
  label,
  value,
  note,
  warning = false,
}: {
  readonly label: string
  readonly value: string
  readonly note?: string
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
      {note === undefined || note === "" ? null : (
        <Text
          fontSize={fontSize.xs}
          lineHeight={fontSize.sm}
          color={warning ? "warning" : "muted-foreground"}
        >
          {note}
        </Text>
      )}
    </View>
  )
}
