import { sqliteQueryStringToSqliteQuery } from "@evolu/common"
import { expect, test } from "vitest"

import { createTestAppEvolu } from "../../evolu/client.ts"
import { setupRunWithEvoluDeps } from "../../runtime/node-evolu.ts"
import {
  exportDocumentsQuery,
  exportTableNamesQuery,
} from "./accounting-export-queries.ts"

/**
 * The accountant's export reads a period's documents by their year through
 * `taxDocument_year_serial` (tax-document/0026), not by walking every
 * document and decoding its content.
 */
test("the accountant export seeks a period's documents by year, never walks them all", async () => {
  await using setup = await setupRunWithEvoluDeps("memory")
  await using evolu = await setup.run.ok(createTestAppEvolu())
  await evolu.loadQuery(exportTableNamesQuery) // creates the schema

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
