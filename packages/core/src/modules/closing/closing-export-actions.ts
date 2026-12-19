import { err, ok, type Task } from "@evolu/common"

import { defineError } from "../../error.ts"
import { isFeatureEnabled } from "../app-settings/app-settings-utils.ts"
import { businessActivityNamesQuery } from "../business-activity/business-activity-queries.ts"
import {
  defaultBusinessActivityFallbackName,
  defaultBusinessActivityId,
} from "../business-activity/business-activity-utils.ts"
import { csvDay } from "../shared/csv-utils.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import type { TimestampMs } from "../shared/schema.ts"
import { loadAccountDocumentFacts } from "../tax-document/tax-document-queries.ts"
import { readDocumentContent } from "../tax-document/tax-document-utils.ts"
import {
  type DocumentBusinessActivities,
  type ExportedDocument,
  formatDocumentsCsv,
} from "./closing-csv.ts"
import {
  type ExportDocumentActivitiesRow,
  exportDocumentActivitiesQuery,
  exportDocumentsQuery,
} from "./closing-export-queries.ts"
import { closingDeviceNamesQuery } from "./closing-queries.ts"
import { formattedPaymentNumberOf } from "./closing-utils.ts"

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

/**
 * The documents issued in `[from, to)` as `doklady.csv` (closing/0013), a
 * Czech business's only.
 */
export const loadAccountantExport =
  ({
    from,
    to,
  }: {
    readonly from: TimestampMs
    readonly to: TimestampMs
  }): Task<AccountantExport, NotCzechBusinessError, EvoluDep> =>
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
      deviceNameRows,
      documentRows,
      businessActivityNames,
      documentActivities,
    ] = await Promise.all([
      evolu.loadQuery(closingDeviceNamesQuery),
      evolu.loadQuery(exportDocumentsQuery(fromDay, lastDay)),
      businessActivitiesOn ? evolu.loadQuery(businessActivityNamesQuery) : [],
      businessActivitiesOn
        ? evolu.loadQuery(exportDocumentActivitiesQuery(fromDay, lastDay))
        : [],
    ])
    const deviceNames = new Map<string, string>(
      deviceNameRows.map(({ id, name }) => [id, name])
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
              },
            ]
      }
    )

    return ok({
      content: formatDocumentsCsv(
        documents,
        businessActivitiesOn
          ? toDocumentBusinessActivities(
              businessActivityNames,
              documentActivities
            )
          : null
      ),
      documentCount: documents.length,
    })
  }

/** `doklady-2026-12-01_2026-12-31.csv`: the first and the last Prague day of `[from, to)`. */
export const accountantExportFileName = ({
  from,
  to,
}: {
  readonly from: TimestampMs
  readonly to: TimestampMs
}): string => `doklady-${csvDay(from)}_${csvDay(to - 1)}.csv`
