import { readdirSync } from "node:fs"
import path from "node:path"
import { type Query, sqliteQueryStringToSqliteQuery } from "@evolu/common"
import { expect, test } from "vitest"

import { setupRunWithEvoluDeps } from "../runtime/node-evolu.ts"
import { createTestAppEvolu } from "./client.ts"
import { AppSchema, createQuery } from "./schema.ts"

/**
 * Evolu runs every subscribed query again after every write, on Android on
 * the UI's thread, and SQLite plans without statistics (nothing runs
 * `ANALYZE`), so it often picks an index that matches the whole history. This
 * test plans every query the domain modules export, which on an empty
 * database is the plan a full one gets, and fails on a step that walks a
 * table growing with every sale.
 *
 * A new query it names: seek a selective column, or keep SQLite off the
 * wrong index with a unary `+`. A query whose walk is short by its nature
 * goes to `shortWalks`; `growingWalks` are the ones still to fix, and only
 * ever shrink. Both name the exact steps, so a fixed query leaves them. A
 * plan does not say how many rows wait in a queue, so one that never empties
 * passes here.
 */

const modulesRoot = path.resolve(import.meta.dirname, "../modules")

/**
 * The tables a person sets up, which stay small. Every other table counts as
 * one that gains rows with the account's sales, money or requests, a new one
 * included.
 */
const smallTables = new Set([
  "accessControl",
  "account",
  "accountCardSwitchio",
  "accountCashRegister",
  "accountCashu",
  "accountIban",
  "accountLightningAddress",
  "accountQerkoPayment",
  "accountQerkoTerminal",
  "accountSpark",
  "appSettings",
  "area",
  "areaElement",
  "businessActivity",
  "businessSiteConnection",
  "catalogCategory",
  "catalogItem",
  "device",
  "documentImage",
  "eetCertificate",
  "eetSettings",
  "establishment",
  "fioPlugin",
  "fioPluginSyncPointer",
  "fioPluginToken",
  "item",
  "legalEntity",
  "legalEntityCz",
  "methodPolicyChange",
  "monetaPlugin",
  "monetaPluginSyncPointer",
  "numberingCode",
  "offer",
  "offerLine",
  "offerSection",
  "openingHours",
  "openingHoursException",
  "openingHoursSeason",
  "qerkoPlugin",
  "sparkAccountSyncPointer",
  "table",
  "taxDocumentNumberSeries",
  "taxRate",
  "usedNumberingCode",
])

const growsWithHistory = (table: string) =>
  table === "evolu_history" || (table in AppSchema && !smallTables.has(table))

/** Columns whose one value (often null) a large part of a table shares. */
const unselectiveColumns = new Set([
  "accountId",
  "canceledAt",
  "closedAt",
  "column",
  "confirmedAt",
  "confirmedPaidAt",
  "deviceId",
  "isDeleted",
  "kind",
  "ownerId",
  "source",
  "status",
  "table",
  "tableId",
])

const id = "AAAAAAAAAAAAAAAAAAAAAA"
const now = Date.parse("2026-06-05T12:00:00.000Z")
const from = now - 86_400_000
const dayStart = "2026-06-05T00:00:00.000Z"
const dayEnd = "2026-06-06T00:00:00.000Z"
const range = [{ fromIso: dayStart, toIso: dayEnd }]
const page = [{ search: "", categoryFilter: "all", limit: 21 }]

/** The arguments of each factory that takes more than one id. */
const factoryArguments: Record<string, ReadonlyArray<unknown>> = {
  accountTransactionsByAccountQuery: [id, 21],
  accountTransactionsQuery: [null, "all", 21],
  billsAmongQuery: [[id]],
  bookedCashuOperationIdsQuery: [[id]],
  businessSiteConnectionQuery: [id, id],
  cardSwitchioClosuresOfDeviceSinceQuery: [{ deviceId: id, since: from }],
  cashuOperationChangesQuery: [[id]],
  cashuOperationCopiesByIdQuery: [[id], id],
  cashuOperationCopiesByQuoteQuery: [[id], id],
  cashuOperationCopiesQuery: [[id]],
  cashuPendingOperationIdsQuery: [[id]],
  cashuProofCopiesByIdQuery: [[id], id],
  cashuProofCopiesQuery: [[id]],
  cashuReconciliationCandidateByValuesQuery: [
    { accountId: id, quoteId: id, cashuOperationId: id, mintUrl: "mint" },
  ],
  catalogCategoriesPageQuery: page,
  catalogItemRowIdsQuery: [[id]],
  catalogItemsPageQuery: page,
  categorySalesQuery: range,
  changedCashuOperationIdsQuery: [1, 2, [id]],
  discardedSaleBillIdsQuery: [now],
  discountedBillLinesQuery: range,
  eetAttemptByIdQuery: [id, id],
  eetAttemptsByPaymentIdQuery: [id, id, 21],
  eetAttemptsExportQuery: [id, from, now, false],
  eetAttemptsQuery: [id, from, now, 21],
  eetAttemptSummaryQuery: [id, from, now],
  eetRecordAttemptsQuery: [id, { saleId: id }],
  exportDocumentActivitiesQuery: ["2026-06-01", "2026-06-30"],
  exportDocumentsQuery: ["2026-06-01", "2026-06-30"],
  ibanReconciliationCandidateByValuesQuery: [
    {
      accountId: id,
      amount: 100,
      currency: "CZK",
      variableSymbol: "1",
      specificSymbol: "2",
    },
  ],
  ibanTransactionsByBankReferenceQuery: [
    { accountId: id, bankReferences: ["1", "2"] },
  ],
  ibanTransactionsWithReconciliationCandidateQuery: [[id, id]],
  itemSalesQuery: range,
  keypadSalesQuery: range,
  largestPaymentSerialQuery: [1, "2026-06-05"],
  largestSerialQuery: [1, "2026"],
  lastOfferLineQuery: [id, id],
  lastOfferSectionQuery: [id, id],
  lastSerialsInPeriodQuery: ["2026"],
  latestBillsQuery: [21],
  latestPaymentsQuery: [21],
  linkySettingQuery: [id, "key"],
  manualPairingCandidatesQuery: ["CZK", 100, now, 21],
  offerDetailQuery: [id, id],
  offerLineSiblingsQuery: [id, id],
  offerSectionSiblingsQuery: [id, id],
  paymentIdsAwaitingMoneyQuery: [now],
  paymentLinksQuery: [[id]],
  paymentsDocumentFactsQuery: [[id]],
  paymentsOfSalesQuery: [[id], [id]],
  pendingReservationsQuery: [id, now],
  qerkoPluginQuery: ["standard"],
  recordedSparkTransfersQuery: [[id]],
  refundsQuery: range,
  refundsToCorrectAmongQuery: [[id]],
  reservationByIdQuery: [id, id],
  reservationsBetweenQuery: [id, from, now],
  saleListPageQuery: [21, null],
  salePaymentsSinceQuery: [from],
  salesByDeviceQuery: range,
  salesByHourQuery: range,
  salesByMethodQuery: range,
  salesExportPaymentsQuery: [from, now],
  salesExportRefundsQuery: [from, now],
  signalsQuery: range,
  sparkReconciliationCandidateByValuesQuery: [
    { accountId: id, amount: 100, lnInvoice: "ln", sparkInvoice: null },
  ],
  tablesPageQuery: page,
  taxDocumentsInPeriodQuery: [dayStart, dayEnd],
  taxRecapQuery: range,
  withdrawalsByAccountQuery: [id, 21],
}

/** Steps that match an unselective index term but read few rows. */
const shortWalks: Record<string, ReadonlyArray<string>> = {
  // A page in the index's order, or the first row found.
  accountTransactionsByAccountQuery: [
    "SEARCH accountTransaction USING INDEX accountTransaction_accountId_occurredAt (accountId=? AND occurredAt>?)",
  ],
  anyAccountTransactionQuery: ["SCAN accountTransaction"],
  anyTaxDocumentQuery: [
    "SCAN taxDocument USING COVERING INDEX taxDocument_replacedDocumentId_isDeleted",
  ],
  cashuShardHoldsRowsQuery: [
    "SEARCH cashuProof USING PRIMARY KEY (ownerId=?)",
    "SEARCH cashuOperation USING PRIMARY KEY (ownerId=?)",
  ],
  firstPaidPaymentQuery: ["SCAN payment"],
  lastBillDisplayNumberQuery: [
    "SEARCH bill USING COVERING INDEX bill_displayNumber (displayNumber>?)",
  ],
  latestBillsQuery: ["SEARCH bill USING INDEX bill_createdAt (createdAt>?)"],
  latestPaymentsQuery: [
    "SEARCH payment USING INDEX payment_createdAt (createdAt>?)",
  ],
  saleListPageQuery: ["SCAN bill USING INDEX bill_createdAt"],
  transactionAccountsQuery: [
    "SEARCH accountTransaction EXISTS USING INDEX accountTransaction_accountId_occurredAt (accountId=?)",
  ],
  withdrawalsByAccountQuery: [
    "SEARCH withdrawal USING INDEX withdrawal_accountId_createdAt (accountId=? AND createdAt>?)",
  ],
  // Its unpaired filter grows instead: it walks until it fills the page.
  accountTransactionsQuery: [
    "SEARCH accountTransaction USING INDEX accountTransaction_occurredAt (occurredAt>?)",
  ],
  // A window that ends now.
  cardSwitchioClosuresOfDeviceSinceQuery: [
    "SEARCH cardSwitchioClosure USING INDEX cardSwitchioClosure_deviceId_closedAt (deviceId=? AND closedAt>?)",
  ],
  discardedSaleBillIdsQuery: [
    "SEARCH bill USING INDEX bill_canceledAt_closedAt (canceledAt>?)",
  ],
  paymentIdsAwaitingMoneyQuery: [
    "SEARCH payment USING INDEX payment_createdAt (createdAt>?)",
  ],
  salePaymentsSinceQuery: [
    "SEARCH payment USING INDEX payment_createdAt (createdAt>?)",
  ],
  // A shard, which rotates once it is large, and the few replaced documents.
  cashuShardUsageQuery: [
    "SEARCH evolu_history USING INDEX evolu_history_ownerId_timestamp (ownerId=?)",
  ],
  documentHintsToWriteQuery: [
    "SEARCH replacement USING COVERING INDEX taxDocument_replacedDocumentId_isDeleted (replacedDocumentId>?)",
  ],
  undocumentedPaymentsFactsQuery: [
    "SEARCH replacement USING COVERING INDEX taxDocument_replacedDocumentId_isDeleted (replacedDocumentId>?)",
  ],
  // What is open or waits, which the null (or the value) marks.
  eetReversalsToDeliverQuery: [
    "SEARCH eetReversal USING INDEX eetReversal_confirmedAt_saleAt (confirmedAt=? AND saleAt>?)",
  ],
  eetSalesToDeliverQuery: [
    "SEARCH eetSale USING INDEX eetSale_confirmedAt_saleAt (confirmedAt=? AND saleAt>?)",
  ],
  openBillsByTableIdQuery: [
    "SEARCH bill USING INDEX bill_canceledAt_closedAt (canceledAt=? AND closedAt=?)",
  ],
  openBillsQuery: [
    "SEARCH bill USING INDEX bill_canceledAt_closedAt (canceledAt=? AND closedAt=?)",
  ],
  openCardSwitchioRefundAttemptsByDeviceIdQuery: [
    "SEARCH cardSwitchioRefundAttempt USING INDEX cardSwitchioRefundAttempt_deviceId_status (deviceId=? AND status=?)",
  ],
  openSaleBillIdsQuery: [
    "SEARCH bill USING INDEX bill_canceledAt_closedAt (canceledAt=? AND closedAt=?)",
  ],
  pendingQerkoPaymentAttemptsQuery: [
    "SEARCH qerkoPaymentAttempt USING INDEX qerkoPaymentAttempt_closedAt (closedAt=?)",
  ],
  pendingQerkoTerminalRefundAttemptsQuery: [
    "SEARCH qerkoTerminalRefundAttempt USING INDEX qerkoTerminalRefundAttempt_status (status=?)",
  ],
  pendingQerkoTerminalPaymentsQuery: [
    "SEARCH paymentQerkoTerminal USING INDEX paymentQerkoTerminal_pendingTransactionId (pendingTransactionId>?)",
  ],
  unconfirmedEetReversalsQuery: [
    "SEARCH eetReversal USING INDEX eetReversal_confirmedAt_saleAt (confirmedAt=? AND saleAt>?)",
  ],
  unconfirmedEetSalesQuery: [
    "SEARCH eetSale USING INDEX eetSale_confirmedAt_saleAt (confirmedAt=? AND saleAt>?)",
  ],
}

/** Steps whose cost does grow with the history: a list that only shrinks. */
const growingWalks: Record<string, ReadonlyArray<string>> = {
  cardSwitchioClosuresQuery: ["SCAN cardSwitchioClosure"],
  cashRegisterReconciliationCandidateByAccountTransactionIdQuery: [
    "SEARCH paymentCashRegister USING INDEX paymentCashRegister_accountId (accountId=?)",
  ],
  cashuOperationChangesQuery: [
    "SEARCH cashuOperation USING PRIMARY KEY (ownerId=?)",
  ],
  cashuOperationCopiesQuery: [
    "SEARCH cashuOperation USING PRIMARY KEY (ownerId=?)",
  ],
  cashuPaymentQuotesQuery: ["SCAN paymentCashu"],
  cashuPendingOperationIdsQuery: [
    "SEARCH cashuOperation USING PRIMARY KEY (ownerId=?)",
  ],
  cashuProofCopiesQuery: ["SEARCH cashuProof USING PRIMARY KEY (ownerId=?)"],
  cashuTokenCandidatePaymentsQuery: ["SCAN paymentCashu"],
  eetAttemptSummaryQuery: ["SEARCH eetAttempt USING PRIMARY KEY (ownerId=?)"],
  eetCreationTriggerQuery: [
    "SCAN taxDocumentInput USING COVERING INDEX evolu_taxDocumentInput_id",
    "SCAN reconciliationClaim USING COVERING INDEX evolu_reconciliationClaim_id",
    "SCAN eetSale USING COVERING INDEX evolu_eetSale_id",
    "SCAN eetSaleConfirmation USING COVERING INDEX evolu_eetSaleConfirmation_id",
    "SCAN refund USING COVERING INDEX evolu_refund_id",
  ],
  eetPaymentsToReportQuery: [
    "SEARCH reconciliationClaim USING INDEX reconciliationClaim_claimedAt (claimedAt>?)",
  ],
  eetRefundsToReverseQuery: [
    "SEARCH refund USING INDEX refund_refundedAt (refundedAt>?)",
  ],
  lastCardSwitchioClosurePerDeviceQuery: [
    "SEARCH cardSwitchioClosure USING INDEX cardSwitchioClosure_deviceId_closedAt (deviceId>?)",
    "SEARCH newer USING INDEX cardSwitchioClosure_deviceId_closedAt (deviceId=? AND closedAt>?)",
  ],
  latestEetVerificationQuery: [
    "SEARCH eetAttempt USING PRIMARY KEY (ownerId=?)",
  ],
  pendingCashuSendWithdrawalsQuery: ["SCAN withdrawal"],
  pendingLightningWithdrawalsQuery: [
    "SEARCH withdrawal USING INDEX withdrawal_accountId_createdAt (accountId=? AND createdAt>?)",
  ],
  pendingReservationsQuery: [
    "SEARCH reservation USING PRIMARY KEY (ownerId=?)",
  ],
  qerkoTerminalRefundsMissingTipQuery: ["SCAN attempt"],
  refundsToCorrectQuery: [
    "SEARCH refund USING INDEX refund_refundedAt (refundedAt>?)",
  ],
  refundSummariesQuery: ["SCAN refund"],
  reservationsBetweenQuery: [
    "SEARCH reservation USING PRIMARY KEY (ownerId=?)",
  ],
  sparkReconciliationCandidateByAccountTransactionIdQuery: [
    "SEARCH paymentBtc USING INDEX paymentBtc_accountId (accountId=?)",
  ],
  sparkReconciliationCandidateByValuesQuery: [
    "SEARCH paymentBtc USING INDEX paymentBtc_accountId (accountId=?)",
  ],
  taxDocumentTriggerQuery: [
    "SCAN taxDocument USING COVERING INDEX evolu_taxDocument_id",
    "SCAN reconciliationClaim USING COVERING INDEX evolu_reconciliationClaim_id",
    "SCAN eetSale USING COVERING INDEX evolu_eetSale_id",
    "SCAN taxDocumentInput USING COVERING INDEX evolu_taxDocumentInput_id",
    "SCAN refund USING COVERING INDEX evolu_refund_id",
    "SEARCH payment USING COVERING INDEX payment_confirmedPaidAt (confirmedPaidAt>?)",
  ],
  twiceCorrectedDocumentsQuery: [
    "SEARCH correction USING INDEX taxDocument_originalDocumentId (originalDocumentId>?)",
  ],
  twiceDocumentedPaymentsQuery: [
    "SEARCH original USING COVERING INDEX taxDocument_paymentId_originalDocumentId (paymentId>?)",
  ],
  unresolvedCardSwitchioPaymentsByDeviceIdQuery: ["SCAN paymentCardSwitchio"],
}

test("no exported query walks a table that grows with the history, but for the known ones", async () => {
  await using setup = await setupRunWithEvoluDeps("memory")
  await using evolu = await setup.run.ok(createTestAppEvolu())
  // Creates the schema.
  await evolu.loadQuery(createQuery((db) => db.selectFrom("item").select("id")))

  const walksOf = (query: Query<never, never>) => {
    const parsed = sqliteQueryStringToSqliteQuery(query)
    const aliases = new Map(
      [...parsed.sql.matchAll(/"(\w+)" as "(\w+)"/gu)].map((match) => [
        match[2],
        match[1],
      ])
    )
    return setup.sqlite
      .exec({ ...parsed, sql: `explain query plan ${parsed.sql}` as never })
      .rows.map((row) => String(row.detail))
      .filter((detail) => {
        const step = /^(SCAN|SEARCH) (\w+)(?:.*? \((.*)\))?/u.exec(detail)
        const name = step?.[2]
        if (name === undefined) return false
        if (!growsWithHistory(aliases.get(name) ?? name)) return false
        if (step?.[1] === "SCAN" || detail.includes("AUTOMATIC")) return true
        // The end of an index, for a `min()` or `max()`.
        if (step?.[3] === undefined) return detail.includes("PRIMARY KEY")
        const terms = step[3].split(" AND ")
        const seeks = terms.some(
          (term) =>
            term.endsWith("=?") &&
            !unselectiveColumns.has(term.slice(0, -"=?".length))
        )
        const isBounded =
          terms.some((term) => term.endsWith(">?")) &&
          terms.some((term) => term.endsWith("<?"))
        return !seeks && !isBounded
      })
  }

  const queries: Array<readonly [string, Query<never, never>]> = []
  for (const file of readdirSync(modulesRoot, { recursive: true }).map(
    String
  )) {
    if (!file.endsWith("-queries.ts")) continue
    const exported: Record<string, unknown> = await import(
      path.join(modulesRoot, file)
    )
    for (const [name, value] of Object.entries(exported)) {
      if (!name.endsWith("Query")) continue
      queries.push([
        name,
        (typeof value === "function"
          ? value(...(factoryArguments[name] ?? [id]))
          : value) as Query<never, never>,
      ])
    }
  }
  // The modules were found.
  expect(queries.length).toBeGreaterThan(200)

  const walks = Object.fromEntries(
    queries
      .map(([name, query]) => [name, [...new Set(walksOf(query))]] as const)
      .filter(([, steps]) => steps.length > 0)
  )
  expect(walks).toEqual({ ...shortWalks, ...growingWalks })
})
