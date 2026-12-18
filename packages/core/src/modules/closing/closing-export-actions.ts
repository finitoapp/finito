import { err, ok, type Task } from "@evolu/common"

import type { EvoluOwnerDep } from "../../deps.ts"
import { defineError } from "../../error.ts"
import { isFeatureEnabled } from "../app-settings/app-settings-utils.ts"
import { businessActivityNamesQuery } from "../business-activity/business-activity-queries.ts"
import {
  defaultBusinessActivityFallbackName,
  defaultBusinessActivityId,
} from "../business-activity/business-activity-utils.ts"
import { toPaymentCurrencyAmount } from "../shared/claimed-amount.ts"
import { csvDay } from "../shared/csv-utils.ts"
import type { TimestampMs } from "../shared/schema.ts"
import { loadAccountDocumentFacts } from "../tax-document/tax-document-queries.ts"
import { readDocumentContent } from "../tax-document/tax-document-utils.ts"
import { type ClosingReadDeps, previewClosing } from "./closing-actions.ts"
import {
  type BitcoinStatementAccount,
  type BitcoinStatementMovement,
  type DocumentBusinessActivities,
  type ExportedClosing,
  type ExportedDocument,
  type ExportedMovement,
  formatBitcoinCsv,
  formatClosingSummaryCsv,
  formatClosingsCsv,
  formatDocumentsCsv,
  formatMovementsCsv,
} from "./closing-csv.ts"
import {
  type BitcoinMovementRow,
  bitcoinMovementsQuery,
  type ExportDocumentActivitiesRow,
  exportDocumentActivitiesQuery,
  exportDocumentsQuery,
  sparkBalancesQuery,
} from "./closing-export-queries.ts"
import {
  closingDeviceNamesQuery,
  closingEntriesQuery,
  closingSettingsQuery,
  closingsQuery,
  doubleTakeEntriesQuery,
} from "./closing-queries.ts"
import {
  closingNumberOf,
  deriveDoubleTakes,
  formattedPaymentNumberOf,
  isClosingWhole,
  readClosingContent,
  readClosingEntryContent,
} from "./closing-utils.ts"

const createNotCzechBusinessError = defineError("NotCzechBusiness")<{
  readonly country: string | null
}>()
export type NotCzechBusinessError = ReturnType<
  typeof createNotCzechBusinessError
>

export interface AccountantExportFile {
  readonly name: string
  readonly content: string
}

export interface AccountantExport {
  /** `uzaverky.csv`, `uzaverky-souhrn.csv`, `pohyby.csv`, `doklady.csv`, `bitcoin.csv`. */
  readonly files: ReadonlyArray<AccountantExportFile>
  readonly closingCount: number
  readonly documentCount: number
  /** The numbers of the period's closings whose entries have not all synced here (closing/0005). */
  readonly incompleteClosings: ReadonlyArray<string>
}

const toStatementMovement = (
  row: BitcoinMovementRow
): BitcoinStatementMovement => {
  const [payment] = row.payments
  return {
    transactionId: row.id,
    occurredAt: row.occurredAt,
    sats: row.amount,
    withdrawnSats: row.withdrawnSats,
    payment:
      payment === undefined
        ? null
        : {
            id: payment.paymentId,
            number: formattedPaymentNumberOf(payment),
            currency: payment.paymentCurrency,
            amount: toPaymentCurrencyAmount({
              accountTransactionId: row.id,
              amount: row.amount,
              currency: "BTC",
              paymentAmount: payment.paymentAmount,
              paymentCurrency: payment.paymentCurrency,
              paymentAmountSats: payment.paymentAmountSats,
            }),
            exchangeRate: payment.exchangeRate,
            exchangeRateFetchedAt: payment.exchangeRateFetchedAt,
          },
  }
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

/**
 * Everything the accountant gets for `[from, to)` as five CSV files
 * (closing/0007): the closings pressed in it with their entries, the
 * movements no closing holds yet, the documents issued in it and the
 * bitcoin statement. A Czech business's only; the caller zips the files.
 */
export const loadAccountantExport =
  ({
    from,
    to,
  }: {
    readonly from: TimestampMs
    readonly to: TimestampMs
  }): Task<
    AccountantExport,
    NotCzechBusinessError,
    ClosingReadDeps & EvoluOwnerDep
  > =>
  async (run) => {
    const { evolu } = run.deps
    const account = await run.ok(loadAccountDocumentFacts())
    const country = account.legalEntity?.country ?? null
    if (country !== "CZ") return err(createNotCzechBusinessError({ country }))

    const [fromDay, lastDay] = [csvDay(from), csvDay(to - 1)]
    // Off, `doklady.csv` is the file it always was, and nothing more is read
    // (closing/0012).
    const businessActivitiesOn = isFeatureEnabled(
      account.settings,
      "businessActivitiesEnabled"
    )
    const [
      plan,
      closingRows,
      deviceNameRows,
      [settings],
      documentRows,
      bitcoinRows,
      balances,
      businessActivityNames,
      documentActivities,
    ] = await Promise.all([
      run.ok(previewClosing()),
      evolu.loadQuery(closingsQuery),
      evolu.loadQuery(closingDeviceNamesQuery),
      evolu.loadQuery(closingSettingsQuery),
      evolu.loadQuery(exportDocumentsQuery(fromDay, lastDay)),
      evolu.loadQuery(bitcoinMovementsQuery(from, to)),
      evolu.loadQuery(sparkBalancesQuery(from)),
      businessActivitiesOn ? evolu.loadQuery(businessActivityNamesQuery) : [],
      businessActivitiesOn
        ? evolu.loadQuery(exportDocumentActivitiesQuery(fromDay, lastDay))
        : [],
    ])
    const deviceNames = new Map<string, string>(
      deviceNameRows.map(({ id, name }) => [id, name])
    )
    const closingNumbers = new Map<string, string>(
      closingRows.flatMap((closing) => {
        const number = closingNumberOf(closing)
        return number === null ? [] : [[closing.id, number]]
      })
    )
    const inPeriod = closingRows.filter(
      (closing) =>
        closing.kind === "closing" &&
        closing.cutoffAt >= from &&
        closing.cutoffAt < to
    )
    // The period's closings' payments' entries: every double take among
    // them, whichever closing keeps it (closing/0002, closing/0009).
    const surplus = deriveDoubleTakes(
      await evolu.loadQuery(
        doubleTakeEntriesQuery(inPeriod.map((closing) => closing.id))
      )
    ).flatMap((take) => take.surplus.map(({ closingId }) => closingId))

    const closings = await Promise.all(
      inPeriod
        .toReversed()
        .flatMap((closing) => {
          const content = readClosingContent(closing.contentJson)
          const number = closingNumbers.get(closing.id)
          return content === null || number === undefined
            ? []
            : [{ closing, content, number }]
        })
        .map(
          async ({ closing, content, number }): Promise<ExportedClosing> => ({
            id: closing.id,
            number,
            deviceId: closing.deviceId,
            cutoffAt: closing.cutoffAt,
            content,
            entries: (
              await evolu.loadQuery(closingEntriesQuery(closing.id))
            ).flatMap((entry) => {
              const entryContent = readClosingEntryContent(entry.contentJson)
              return entryContent === null
                ? []
                : [{ ...entry, content: entryContent }]
            }),
            whole: isClosingWhole(closing),
            takenTwice: surplus.filter((id) => id === closing.id).length,
          })
        )
    )

    // What the next press would take or hold back (closing/0004, closing/0010),
    // before the period's end, a held-back movement listed whole.
    const unclosed = plan.movements
      .filter(({ content }) => content.movedAt < to)
      .map(
        ({ heldBack, flagged: _, ...entry }): ExportedMovement => ({
          entry,
          closing: null,
          reason: heldBack ?? "nextPress",
        })
      )

    const documents = documentRows.flatMap(
      (row): ReadonlyArray<ExportedDocument> => {
        const content = readDocumentContent(row.contentJson)
        return content === null
          ? []
          : [
              {
                id: row.id,
                content,
                paymentNumber: formattedPaymentNumberOf(row),
                deviceId: row.deviceId,
                deviceName: deviceNames.get(row.deviceId) ?? null,
                closingNumbers: row.closings.flatMap((closing) => {
                  const number = closingNumberOf(closing)
                  return number === null ? [] : [number]
                }),
              },
            ]
      }
    )

    const movementsOf = Map.groupBy(bitcoinRows, (row) => row.accountId)
    const statementAccounts = [
      ...new Set([
        ...balances.map(({ accountId }) => accountId),
        ...bitcoinRows.map(({ accountId }) => accountId),
      ]),
    ].flatMap((accountId): ReadonlyArray<BitcoinStatementAccount> => {
      const rows = movementsOf.get(accountId) ?? []
      const [first] = rows
      const balance = balances.find((row) => row.accountId === accountId)
      const wallet = first?.accountKind ?? "spark"
      const name = first?.accountName ?? balance?.accountName
      return name === undefined
        ? []
        : [
            {
              accountId,
              name,
              wallet,
              openingSats: wallet === "spark" ? (balance?.sats ?? 0) : null,
              movements: rows.map(toStatementMovement),
            },
          ]
    })

    const accountCurrency = account.settings?.fiatCurrency ?? "CZK"
    return ok({
      files: [
        {
          name: "uzaverky.csv",
          content: formatClosingsCsv(closings, accountCurrency),
        },
        {
          name: "uzaverky-souhrn.csv",
          content: formatClosingSummaryCsv(closings),
        },
        {
          name: "pohyby.csv",
          content: formatMovementsCsv(
            [
              ...closings.flatMap((closing) =>
                closing.entries.map(
                  (entry): ExportedMovement => ({
                    entry,
                    closing,
                    reason: null,
                  })
                )
              ),
              ...unclosed,
            ],
            closingNumbers
          ),
        },
        {
          name: "doklady.csv",
          content: formatDocumentsCsv(
            documents,
            businessActivitiesOn
              ? toDocumentBusinessActivities(
                  businessActivityNames,
                  documentActivities
                )
              : null
          ),
        },
        {
          name: "bitcoin.csv",
          content: formatBitcoinCsv({
            from,
            to,
            bitcoinOwner: settings?.bitcoinOwner ?? "business",
            accounts: statementAccounts,
          }),
        },
      ],
      closingCount: closings.length,
      documentCount: documents.length,
      incompleteClosings: closings
        .filter(({ whole }) => !whole)
        .map(({ number }) => number),
    })
  }

/** `ucetni-2026-12-01_2026-12-31.zip`: the first and the last Prague day of `[from, to)`. */
export const accountantExportFileName = ({
  from,
  to,
}: {
  readonly from: TimestampMs
  readonly to: TimestampMs
}): string => `ucetni-${csvDay(from)}_${csvDay(to - 1)}.zip`
