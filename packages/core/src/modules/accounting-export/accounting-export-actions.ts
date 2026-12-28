import { err, ok, type Task } from "@evolu/common"

import { defineError } from "../../error.ts"
import type { AccountTransactionKind } from "../account-transaction/account-transaction-types.ts"
import { isFeatureEnabled } from "../app-settings/app-settings-utils.ts"
import { businessActivityNamesQuery } from "../business-activity/business-activity-queries.ts"
import {
  defaultBusinessActivityFallbackName,
  defaultBusinessActivityId,
} from "../business-activity/business-activity-utils.ts"
import { isVatPayer } from "../legal-entity/legal-entity-utils.ts"
import { csvDay } from "../shared/csv-utils.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import type { TimestampMs } from "../shared/schema.ts"
import {
  refundCorrectsNothing,
  toRefundCorrectionFacts,
} from "../tax-document/tax-document-correction-utils.ts"
import {
  loadAccountDocumentFacts,
  refundsToCorrectAmongQuery,
} from "../tax-document/tax-document-queries.ts"
import type { TaxDocumentContent } from "../tax-document/tax-document-types.ts"
import {
  type AccountDocumentFacts,
  isCorrectiveDocument,
  readDocumentContent,
} from "../tax-document/tax-document-utils.ts"
import {
  type ActivityLine,
  type DocumentBusinessActivities,
  type ExportDetail,
  type ExportedDocument,
  type ExportedSale,
  formatDocumentsCsv,
  formatSalesCsv,
} from "./accounting-export-csv.ts"
import {
  type ExportDocumentActivitiesRow,
  type ExportDocumentRow,
  exportDeviceNamesQuery,
  exportDocumentActivitiesQuery,
  exportDocumentsQuery,
  exportTableNamesQuery,
  type SalesExportPaymentRow,
  salesExportPaymentsQuery,
  salesExportRefundsQuery,
} from "./accounting-export-queries.ts"
import {
  type Movement,
  type MovementContext,
  paymentMovements,
  refundMovement,
} from "./accounting-export-utils.ts"

const createNotCzechBusinessError = defineError("NotCzechBusiness")<{
  readonly country: string | null
}>()
export type NotCzechBusinessError = ReturnType<
  typeof createNotCzechBusinessError
>

export interface AccountantExport {
  /** `doklady.csv`. */
  readonly content: string
  readonly documentCount: number
}

/**
 * The names `doklady.csv` gives each item's business activity (closing/0012),
 * resolved now, so a rename renames past exports too: an item's own, deleted
 * ones included, or else the default's, which is "Hlavní činnost" until
 * someone names it.
 */
const toDocumentBusinessActivities = (
  names: ReadonlyArray<{ readonly id: string; readonly name: string }>,
  rows: ReadonlyArray<ExportDocumentActivitiesRow>
): DocumentBusinessActivities => {
  const nameOf = new Map(names.map(({ id, name }) => [id, name]))
  const defaultName =
    nameOf.get(defaultBusinessActivityId) ?? defaultBusinessActivityFallbackName
  return {
    defaultName,
    nameOfItem: new Map(
      rows.flatMap((row) =>
        row.itemActivities.map(({ id, businessActivityId }) => [
          id,
          nameOf.get(businessActivityId) ?? defaultName,
        ])
      )
    ),
    heldLines: new Map(
      rows.flatMap((row) => {
        const original =
          row.originalContentJson === null
            ? null
            : readDocumentContent(row.originalContentJson)
        if (original === null) return []
        const earlier = row.earlierCorrections.flatMap(({ contentJson }) => {
          const content = readDocumentContent(contentJson)
          return content === null ? [] : content.lines
        })
        return [[row.id, [...original.lines, ...earlier]]]
      })
    ),
  }
}

/** The first and the last Prague day of `[from, to)`, as the documents' queries take them. */
export const exportDays = ({
  from,
  to,
}: {
  readonly from: TimestampMs
  readonly to: TimestampMs
}): { readonly fromDay: string; readonly lastDay: string } => ({
  fromDay: csvDay(from),
  lastDay: csvDay(to - 1),
})

/**
 * A sale document as the accountant books it: paid in cash once its money is
 * the cash register's, as staff's correction makes it (payment/0044). The
 * document itself, frozen at its issue, still says how it was confirmed.
 */
const asPaidNow = (
  content: TaxDocumentContent,
  settledKind: AccountTransactionKind | null
): TaxDocumentContent =>
  !isCorrectiveDocument(content) && settledKind === "cashRegister"
    ? { ...content, paymentMethod: "cash" }
    : content

/**
 * The documents of `exportDocumentsQuery` as the export reads them, with
 * what splits them by business activity while that is on. The one way from
 * the queries' rows to `doklady.csv` and to the app's summary by day
 * (closing/0020), whichever loaded them.
 */
export const composeExportedDocuments = ({
  deviceNameRows,
  documentRows,
  businessActivities,
}: {
  readonly deviceNameRows: ReadonlyArray<{
    readonly id: string
    readonly name: string
  }>
  readonly documentRows: ReadonlyArray<ExportDocumentRow>
  /** Read while business activities are on, `null` while off (closing/0012). */
  readonly businessActivities: {
    readonly names: ReadonlyArray<{
      readonly id: string
      readonly name: string
    }>
    readonly rows: ReadonlyArray<ExportDocumentActivitiesRow>
  } | null
}): {
  readonly documents: ReadonlyArray<ExportedDocument>
  readonly businessActivities: DocumentBusinessActivities | null
} => {
  const deviceNames = new Map<string, string>(
    deviceNameRows.map(({ id, name }) => [id, name])
  )
  const exported = (
    id: string,
    deviceId: string,
    contentJson: string,
    settledKind: AccountTransactionKind | null
  ): ExportedDocument | null => {
    const content = readDocumentContent(contentJson)
    return content === null
      ? null
      : {
          id,
          content: asPaidNow(content, settledKind),
          deviceId,
          deviceName: deviceNames.get(deviceId) ?? null,
        }
  }
  const documents = documentRows.flatMap(
    (row): ReadonlyArray<ExportedDocument> => {
      const document = exported(
        row.id,
        row.deviceId,
        row.contentJson,
        row.settledKind
      )
      if (document === null) return []
      const replaced =
        row.replacedId === null ||
        row.replacedDeviceId === null ||
        row.replacedContentJson === null
          ? null
          : exported(
              row.replacedId,
              row.replacedDeviceId,
              row.replacedContentJson,
              row.replacedSettledKind
            )
      return [
        {
          ...document,
          ...(replaced === null ? {} : { replaced }),
          ...(row.replacedByNumber === null
            ? {}
            : { replacedBy: row.replacedByNumber }),
        },
      ]
    }
  )
  return {
    documents,
    businessActivities:
      businessActivities === null
        ? null
        : toDocumentBusinessActivities(
            businessActivities.names,
            businessActivities.rows
          ),
  }
}

/** A period of whole Prague days and how much an export lists of it (closing/0017). */
export interface ExportRequest {
  readonly from: TimestampMs
  readonly to: TimestampMs
  readonly detail: ExportDetail
}

/**
 * The rates every summary of a VAT payer's account has columns for, in any
 * period (closing/0019): its active ones. A non-payer's has none.
 */
export const summaryRates = (
  account: Pick<AccountDocumentFacts, "legalEntity" | "taxRates">
): ReadonlyArray<number> =>
  isVatPayer(account.legalEntity)
    ? account.taxRates
        .filter(({ deactivatedAt }) => deactivatedAt === null)
        .map(({ rate }) => rate)
    : []

/**
 * The documents issued in `[from, to)` as `doklady.csv` (closing/0014),
 * summed by day or by records (closing/0017), a Czech business's only.
 */
export const loadAccountantExport =
  ({
    from,
    to,
    detail,
  }: ExportRequest): Task<AccountantExport, NotCzechBusinessError, EvoluDep> =>
  async (run) => {
    const { evolu } = run.deps
    const account = await run.ok(loadAccountDocumentFacts())
    const country = account.legalEntity?.country ?? null
    if (country !== "CZ") return err(createNotCzechBusinessError({ country }))

    const { fromDay, lastDay } = exportDays({ from, to })
    // Off, `doklady.csv` is the file it always was, and nothing more is read
    // (closing/0012).
    const businessActivitiesOn = isFeatureEnabled(
      account.settings,
      "businessActivitiesEnabled"
    )
    const [
      deviceNameRows,
      documentRows,
      businessActivityNames,
      documentActivities,
    ] = await Promise.all([
      evolu.loadQuery(exportDeviceNamesQuery),
      evolu.loadQuery(exportDocumentsQuery(fromDay, lastDay)),
      businessActivitiesOn ? evolu.loadQuery(businessActivityNamesQuery) : [],
      businessActivitiesOn
        ? evolu.loadQuery(exportDocumentActivitiesQuery(fromDay, lastDay))
        : [],
    ])
    const { documents, businessActivities } = composeExportedDocuments({
      deviceNameRows,
      documentRows,
      businessActivities: businessActivitiesOn
        ? { names: businessActivityNames, rows: documentActivities }
        : null,
    })

    return ok({
      content: formatDocumentsCsv(
        documents,
        businessActivities,
        detail,
        summaryRates(account)
      ),
      documentCount: documents.length,
    })
  }

const exportFileName = (
  name: string,
  { from, to, detail }: ExportRequest
): string =>
  `${name}${detail === "summary" ? "-souhrn" : ""}-${csvDay(from)}_${csvDay(to - 1)}.csv`

/**
 * `doklady-souhrn-2026-12-01_2026-12-31.csv` summed, `doklady-…` by records
 * (closing/0017), so the two are never mistaken for each other: the first
 * and the last Prague day of `[from, to)`.
 */
export const accountantExportFileName = (request: ExportRequest): string =>
  exportFileName("doklady", request)

export interface SalesExport {
  /** `prodeje.csv`. */
  readonly content: string
  readonly saleCount: number
  readonly refundCount: number
}

/** A sale's or a refund's line, as `ActivityLine` weighs it. */
interface WeighedLine {
  readonly taxRateId: string | null
  readonly businessActivityId: string | null
  readonly amount: number
}

/**
 * The paid sales of `[from, to)` by the day they were created, their extra
 * money, and the refunds of paid sales by the day they were paid out, as
 * `prodeje.csv` (closing/0015), summed by day or by records (closing/0017)
 * (`paymentMovements`, `refundMovement`): each with its VAT from its
 * document, or from its lines without one. A payment whose
 * money did not cover it, or that was canceled, is no sale, and neither are
 * its refunds. Any business's.
 */
export const loadSalesExport =
  ({ from, to, detail }: ExportRequest): Task<SalesExport, never, EvoluDep> =>
  async (run) => {
    const { evolu } = run.deps
    const account = await run.ok(loadAccountDocumentFacts())
    const businessActivitiesOn = isFeatureEnabled(
      account.settings,
      "businessActivitiesEnabled"
    )
    const [payments, refunds, deviceNameRows, tableRows, activityNames] =
      await Promise.all([
        evolu.loadQuery(salesExportPaymentsQuery(from, to)),
        evolu.loadQuery(salesExportRefundsQuery(from, to)),
        evolu.loadQuery(exportDeviceNamesQuery),
        evolu.loadQuery(exportTableNamesQuery),
        businessActivitiesOn ? evolu.loadQuery(businessActivityNamesQuery) : [],
      ])
    const uncorrected = await evolu.loadQuery(
      refundsToCorrectAmongQuery(refunds.map((refund) => refund.id))
    )
    const vatPayer = isVatPayer(account.legalEntity)
    const context: MovementContext = {
      vatPayer,
      taxRates: account.taxRates,
      deviceNames: new Map(deviceNameRows.map(({ id, name }) => [id, name])),
      correctsNothing: new Set(
        uncorrected
          .map(toRefundCorrectionFacts)
          .filter(refundCorrectsNothing)
          .map(({ refund }) => refund.id)
      ),
    }

    const activityNameOf = new Map<string, string>(
      activityNames.map(({ id, name }) => [id, name])
    )
    const defaultName = businessActivitiesOn
      ? (activityNameOf.get(defaultBusinessActivityId) ??
        defaultBusinessActivityFallbackName)
      : null
    const rateOf = new Map<string, number>(
      account.taxRates.map(({ id, rate }) => [id, rate])
    )
    const activityLines = (
      lines: ReadonlyArray<WeighedLine>
    ): ReadonlyArray<ActivityLine> =>
      defaultName === null
        ? []
        : lines.map((line) => ({
            businessActivity:
              (line.businessActivityId === null
                ? undefined
                : activityNameOf.get(line.businessActivityId)) ?? defaultName,
            ratePercentage:
              vatPayer && line.taxRateId !== null
                ? (rateOf.get(line.taxRateId) ?? null)
                : null,
            amount: line.amount,
          }))
    const saleLines = (payment: SalesExportPaymentRow) =>
      activityLines(
        payment.lines.map((line) => ({
          taxRateId: line.taxRateId,
          businessActivityId: line.businessActivityId,
          amount: line.totalAmount + (line.discountShare ?? 0),
        }))
      )
    const tableNameOf = new Map<string, string>(
      tableRows.map(({ id, name }) => [id, name])
    )

    const movementsOf = new Map(
      payments.map((payment) => [
        payment.id,
        paymentMovements(payment, context),
      ])
    )
    const paymentsById = new Map(
      payments.map((payment) => [payment.id, payment])
    )
    const fromIso = new Date(from).toISOString()
    const toIso = new Date(to).toISOString()
    const toSale = (
      movement: Movement,
      payment: SalesExportPaymentRow | undefined,
      own: ReadonlyArray<ActivityLine>,
      rest: ReadonlyArray<ActivityLine>
    ): ExportedSale => ({
      kind: movement.kind,
      paymentId: movement.paymentId,
      content: movement.content,
      tableName:
        payment?.tableId === null || payment?.tableId === undefined
          ? null
          : (tableNameOf.get(payment.tableId) ?? null),
      own,
      rest,
    })

    const sales = payments
      .filter(
        (payment) => fromIso <= payment.createdAt && payment.createdAt < toIso
      )
      .flatMap((payment) => {
        const lines = saleLines(payment)
        return (movementsOf.get(payment.id) ?? []).flatMap((movement) =>
          movement.kind === "sale"
            ? toSale(movement, payment, lines, lines)
            : toSale(movement, payment, [], [])
        )
      })
    const returned = refunds
      .filter((refund) =>
        (movementsOf.get(refund.paymentId) ?? []).some(
          (movement) => movement.kind === "sale"
        )
      )
      .flatMap((refund) => {
        const payment = paymentsById.get(refund.paymentId)
        const own = activityLines(
          refund.lines.map((line) => ({
            taxRateId: line.taxRateId,
            businessActivityId: line.businessActivityId,
            amount: -line.amount,
          }))
        )
        // Money back with no goods of its own goes by what the payment sold.
        const rest =
          own.length > 0 || payment === undefined ? own : saleLines(payment)
        return toSale(refundMovement(refund, context), payment, own, rest)
      })
    const rows = [...sales, ...returned].toSorted(
      (earlier, later) =>
        earlier.content.movedAt - later.content.movedAt ||
        (earlier.paymentId < later.paymentId ? -1 : 1)
    )

    return ok({
      content: formatSalesCsv(rows, defaultName, detail, summaryRates(account)),
      saleCount: sales.filter(({ kind }) => kind === "sale").length,
      refundCount: returned.length,
    })
  }

/** `prodeje-souhrn-2026-12-01_2026-12-31.csv` summed, `prodeje-…` by records (closing/0017). */
export const salesExportFileName = (request: ExportRequest): string =>
  exportFileName("prodeje", request)
