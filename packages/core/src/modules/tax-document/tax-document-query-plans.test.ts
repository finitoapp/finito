import { type Query, sqliteQueryStringToSqliteQuery } from "@evolu/common"
import { expect, test } from "vitest"

import { createTestAppEvolu } from "../../evolu/client.ts"
import { createQuery } from "../../evolu/schema.ts"
import { setupRunWithEvoluDeps } from "../../runtime/node-evolu.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import type { RefundId } from "../refund/refund-types.ts"
import { NumberingCodeIndex, NumberingPeriod } from "../shared/numbering.ts"
import {
  documentHintsToWriteQuery,
  documentIdsOfRefundQuery,
  documentsBesideDocumentQuery,
  largestSerialQuery,
  lastSerialsInPeriodQuery,
  paymentDocumentFactsQuery,
  paymentOfDocumentFactsQuery,
  paymentReservationsQuery,
  paymentReservedNumberQuery,
  refundCorrectionFactsQuery,
  refundReservationsQuery,
  refundsToCorrectAmongQuery,
  standingDocumentIdsOfPaymentQuery,
  taxDocumentsByPaymentIdQuery,
  taxDocumentTriggerQuery,
  twiceDocumentedPaymentsQuery,
  undocumentedPaymentFactsQuery,
  undocumentedPaymentsFactsQuery,
} from "./tax-document-queries.ts"
import type { TaxDocumentId } from "./tax-document-types.ts"

const paymentId = "payment-a" as PaymentId
const refundId = "refund-a" as RefundId
const documentId = "document-a" as TaxDocumentId

/**
 * What a screen opens for one payment, document or refund, what issuing one
 * document reads, and what the issuing job's pass reads by the hints
 * (tax-document/0024) seeks the history — `payment`, `reconciliationClaim`,
 * `refund`, `taxDocument` — and never walks it, however long it grows.
 */
test("the reads of one payment, document or refund, the issuing job's trigger and what waits for a document seek the history, never walk it", async () => {
  await using setup = await setupRunWithEvoluDeps("memory")
  await using evolu = await setup.run.ok(createTestAppEvolu())
  await evolu.loadQuery(taxDocumentTriggerQuery) // creates the schema

  const offendingOf = (query: Query<never, never>) => {
    const parsed = sqliteQueryStringToSqliteQuery(query)
    // A scan is fine over a query's own derived rows (JSON aggregates). An
    // aliased history table prints its alias, so anything else counts.
    // `AUTOMATIC` means SQLite indexes a whole table on every run. A seek of
    // `taxDocument` (not its aliases) by `originalDocumentId` is `IS NULL`,
    // which walks every original document. A seek by a range alone (`IS NOT
    // NULL` prints as `>?`) and the primary key with no term (`max()` of an
    // unindexed column) walk the whole table too.
    return setup.sqlite
      .exec({ ...parsed, sql: `explain query plan ${parsed.sql}` as never })
      .rows.map((row) => String(row.detail))
      .filter(
        (detail) =>
          detail.includes("AUTOMATIC") ||
          detail.startsWith(
            "SEARCH taxDocument USING INDEX taxDocument_originalDocumentId"
          ) ||
          /USING PRIMARY KEY$/.test(detail) ||
          // The replaced documents, read from the index alone: few.
          (/^SEARCH .*\((?![^)]*=\?)[^)]*\)$/.test(detail) &&
            detail !==
              "SEARCH replacement USING COVERING INDEX taxDocument_replacedDocumentId_isDeleted (replacedDocumentId>?)") ||
          (detail.startsWith("SCAN") &&
            !/^SCAN (json_each VIRTUAL TABLE|agg|CONSTANT ROW)\b/.test(detail))
      )
  }

  const seeks: Record<string, Query<never, never>> = {
    paymentDocumentFactsQuery: paymentDocumentFactsQuery(paymentId),
    paymentOfDocumentFactsQuery: paymentOfDocumentFactsQuery(documentId),
    documentsBesideDocumentQuery: documentsBesideDocumentQuery(documentId),
    refundCorrectionFactsQuery: refundCorrectionFactsQuery(refundId),
    taxDocumentsByPaymentIdQuery: taxDocumentsByPaymentIdQuery(paymentId),
    standingDocumentIdsOfPaymentQuery:
      standingDocumentIdsOfPaymentQuery(paymentId),
    documentIdsOfRefundQuery: documentIdsOfRefundQuery(refundId),
    largestSerialQuery: largestSerialQuery(
      NumberingCodeIndex(1),
      NumberingPeriod("2026")
    ),
    undocumentedPaymentFactsQuery: undocumentedPaymentFactsQuery(paymentId),
    paymentReservationsQuery: paymentReservationsQuery(paymentId),
    paymentReservedNumberQuery: paymentReservedNumberQuery(paymentId),
    refundReservationsQuery: refundReservationsQuery(refundId),
    refundsToCorrectAmongQuery: refundsToCorrectAmongQuery([refundId]),
    undocumentedPaymentsFactsQuery,
    documentHintsToWriteQuery,
  } as never
  const names = Object.keys(seeks)
  expect(
    Object.fromEntries(
      Object.entries(seeks).map(([name, query]) => [name, offendingOf(query)])
    )
  ).toEqual(Object.fromEntries(names.map((name) => [name, []])))

  // The numbering screen walks the few live codes and seeks each one's
  // series from the index alone.
  expect(
    offendingOf(
      lastSerialsInPeriodQuery(NumberingPeriod("2026")) as never
    ).filter((detail) => detail !== "SCAN numberingCode")
  ).toEqual([])

  // Subscribed, so it runs after every write to a table it reads
  // (tax-document/0008). Its counts and its `exists` read an index alone and
  // decode no row (the confirmed payments are only those staff confirmed
  // despite a cancellation); its latest changes seek an index.
  expect(
    offendingOf(taxDocumentTriggerQuery as never).filter(
      (detail) => !/^(SCAN|SEARCH) \w+ USING COVERING INDEX /.test(detail)
    )
  ).toEqual([])

  // Over the whole history by its nature, but counted from the index alone,
  // not by walking every original document.
  expect(offendingOf(twiceDocumentedPaymentsQuery as never)).toEqual([
    "SEARCH original USING COVERING INDEX taxDocument_paymentId_originalDocumentId (paymentId>?)",
  ])

  // The guard sees a scan and a walk by a range.
  const everyPayment = createQuery((db) =>
    db.selectFrom("payment").select("id").where("amount", "is not", null)
  )
  expect(offendingOf(everyPayment as never)).toEqual(["SCAN payment"])
  const everyCreatedPayment = createQuery((db) =>
    db.selectFrom("payment").select("id").where("createdAt", "is not", null)
  )
  expect(offendingOf(everyCreatedPayment as never)).toEqual([
    "SEARCH payment USING COVERING INDEX payment_createdAt (createdAt>?)",
  ])
})
