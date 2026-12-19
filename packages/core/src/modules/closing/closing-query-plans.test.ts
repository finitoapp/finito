import { type Query, sqliteQueryStringToSqliteQuery } from "@evolu/common"
import { expect, test } from "vitest"

import { createTestAppEvolu } from "../../evolu/client.ts"
import { createQuery } from "../../evolu/schema.ts"
import { setupRunWithEvoluDeps } from "../../runtime/node-evolu.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import type { RefundId } from "../refund/refund-types.ts"
import { TimestampMs } from "../shared/schema.ts"
import {
  paymentsDocumentFactsQuery,
  refundsToCorrectAmongQuery,
} from "../tax-document/tax-document-queries.ts"
import { exportDocumentsQuery } from "./closing-export-queries.ts"
import {
  type ClosingReadFor,
  type ClosingReads,
  closingDeviceNamesQuery,
  closingEntriesOfPaymentQuery,
  closingEntriesQuery,
  closingFactQueries,
  closingSettingsQuery,
  closingsForPressQuery,
  closingsQuery,
  closingsVerifiedQuery,
  doubleTakeEntriesForPressQuery,
  doubleTakeEntriesQuery,
  orphanClosingIdsForPressQuery,
  orphanClosingIdsQuery,
  paymentMovementsForPressQuery,
  paymentMovementsOfPaymentQuery,
  paymentMovementsQuery,
  refundMovementsForPressQuery,
  refundMovementsQuery,
} from "./closing-queries.ts"
import type { ClosingId } from "./closing-types.ts"

const closingIds: ReadonlyArray<ClosingId> = [
  "closing-a" as ClosingId,
  "closing-b" as ClosingId,
]
const paymentId = "payment-a" as PaymentId
const reads: ClosingReads = {
  since: TimestampMs(Date.parse("2026-06-01T00:00:00Z")),
  open: closingIds,
  unverified: closingIds,
}

/**
 * The tables that grow with the account's history — `payment`,
 * `reconciliationClaim`, `refund`, `refundLine`, `closingEntry`,
 * `taxDocument` — are read through an index only (closing/0009).
 *
 * `orphanClosingIdsQuery` walks every closing id the hints and entries
 * name, one index seek per closing (a loose index scan), never per row: the
 * preview and the press run it, no live screen keeps it loaded.
 */
test("every query a preview, a press or a live closing screen runs seeks the history, never scans it (closing/0009)", async () => {
  await using setup = await setupRunWithEvoluDeps("memory")
  await using evolu = await setup.run.ok(createTestAppEvolu())
  await evolu.loadQuery(closingSettingsQuery) // creates the schema

  const queries: Record<string, Query<never, never>> = {
    closingsQuery,
    closingsForPressQuery,
    orphanClosingIdsQuery,
    orphanClosingIdsForPressQuery,
    paymentMovementsQuery: paymentMovementsQuery(reads),
    paymentMovementsForPressQuery: paymentMovementsForPressQuery(reads),
    paymentMovementsOfPaymentQuery: paymentMovementsOfPaymentQuery(paymentId),
    refundMovementsQuery: refundMovementsQuery(reads),
    refundMovementsForPressQuery: refundMovementsForPressQuery(reads),
    doubleTakeEntriesQuery: doubleTakeEntriesQuery(closingIds),
    doubleTakeEntriesForPressQuery: doubleTakeEntriesForPressQuery(closingIds),
    closingEntriesQuery: closingEntriesQuery(closingIds[0] as ClosingId),
    closingEntriesOfPaymentQuery: closingEntriesOfPaymentQuery(paymentId),
    closingSettingsQuery,
    closingDeviceNamesQuery,
    closingsVerifiedQuery,
    paymentsDocumentFactsQuery: paymentsDocumentFactsQuery([paymentId]),
    refundsToCorrectAmongQuery: refundsToCorrectAmongQuery([
      "refund-a" as RefundId,
    ]),
  } as never

  const offendingOf = (query: Query<never, never>) => {
    const parsed = sqliteQueryStringToSqliteQuery(query)
    // A scan is fine over a query's own derived rows (the id lists, the
    // closing ids walked, JSON aggregates), the devices and this device's
    // verified marks (a row per closing, as the closings list reads); an
    // aliased history table prints its alias, so anything else counts.
    // `AUTOMATIC` means SQLite indexes a whole table on every run. A seek of
    // `taxDocument` (not its `cancel`/`replacement` aliases) by
    // `originalDocumentId` is `IS NULL`, which walks every original document.
    return setup.sqlite
      .exec({ ...parsed, sql: `explain query plan ${parsed.sql}` as never })
      .rows.map((row) => String(row.detail))
      .filter(
        (detail) =>
          detail.includes("AUTOMATIC") ||
          detail.startsWith(
            "SEARCH taxDocument USING INDEX taxDocument_originalDocumentId"
          ) ||
          (detail.startsWith("SCAN") &&
            !/^SCAN (json_each VIRTUAL TABLE|named|agg|CONSTANT ROW|device|_closingVerified|\(subquery-\d+\))\b/.test(
              detail
            ))
      )
  }

  for (const [name, query] of Object.entries(queries)) {
    expect({ name, offending: offendingOf(query) }).toEqual({
      name,
      offending: [],
    })
  }
  // The guard sees a scan.
  const everyPayment = createQuery((db) =>
    db.selectFrom("payment").select("id").where("amount", "is not", null)
  )
  expect(offendingOf(everyPayment as never)).toEqual(["SCAN payment"])
})

test("a screen, the preview's check of what it may mark verified and the press never share a query, so the press reads past every tab's cache (closing/0001)", () => {
  const read = (readFor: ClosingReadFor) => {
    const queries = closingFactQueries[readFor]
    return [
      queries.closings,
      queries.orphans,
      queries.verified,
      queries.payments(reads),
      queries.refunds(reads),
      queries.doubleTakes(closingIds),
    ] as ReadonlyArray<string>
  }
  const [screen, verify, press] = [
    read("screen"),
    read("verify"),
    read("press"),
  ]
  for (const [index, query] of press.entries()) {
    expect(query).not.toBe(screen[index])
    expect(query).not.toBe(verify[index])
    expect(verify[index]).not.toBe(screen[index])
  }
})

/**
 * The accountant's export reads a period's documents by their year through
 * `taxDocument_year_serial` (tax-document/0026), not by walking every
 * document and decoding its content.
 */
test("the accountant export seeks a period's documents by year, never walks them all", async () => {
  await using setup = await setupRunWithEvoluDeps("memory")
  await using evolu = await setup.run.ok(createTestAppEvolu())
  await evolu.loadQuery(closingSettingsQuery) // creates the schema

  const parsed = sqliteQueryStringToSqliteQuery(
    exportDocumentsQuery("2026-06-01", "2026-06-30") as never
  )
  const taxDocumentReads = setup.sqlite
    .exec({ ...parsed, sql: `explain query plan ${parsed.sql}` as never })
    .rows.map((row) => String(row.detail))
    .filter((detail) => / (taxDocument|replaced|replacement)\b/.test(detail))

  expect(taxDocumentReads).toEqual([
    "SEARCH taxDocument USING INDEX taxDocument_year_serial (year>? AND year<?)",
    // The receipt a document replaced, and the document replacing it (closing/0018).
    "SEARCH replaced USING INDEX evolu_taxDocument_id (id=?) LEFT-JOIN",
    "SEARCH replacement USING INDEX taxDocument_replacedDocumentId_isDeleted (replacedDocumentId=?)",
  ])
})
