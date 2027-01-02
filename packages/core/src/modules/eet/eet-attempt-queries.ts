import {
  type KyselyNotNull,
  kyselySql,
  type OwnerId,
  type SqliteBoolean,
  sqliteTrue,
} from "@evolu/common"

import { createQuery } from "../../evolu/schema.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import { cacheQuery } from "../shared/evolu-utils.ts"
import type { TimestampMs } from "../shared/schema.ts"
import type {
  EetAttemptId,
  EetReversalId,
  EetSaleId,
  EetXml,
} from "./eet-types.ts"

/*
 * The EET log (eet/0017). Every query here names the log owner it reads,
 * `deriveEetLogOwner(appOwner).id` (`eet-attempt-isolation.test.ts`). Lists
 * never read the request and response, which make up most of a row; only
 * `eetAttemptByIdQuery` and an export asking for them do.
 *
 * A row's payment, bill, device and sale live under the app owner and are
 * joined by id. A row is titled as the Activity list titles its payment
 * (`resolvePaymentTitle` over `billLabel`, `billDisplayNumber`,
 * `paymentSerialNumber`). An extra money sale's attempt is a `sale` whose
 * `saleExtraFrom` is not `null`.
 */

/** The log's live rows with the app owner's rows that describe them. */
const fromEetAttempts = (
  db: Parameters<Parameters<typeof createQuery>[0]>[0],
  ownerId: OwnerId
) =>
  db
    .selectFrom("eetAttempt")
    .leftJoin("payment", "payment.id", "eetAttempt.paymentId")
    .leftJoin("bill", (join) =>
      join
        .onRef("bill.id", "=", "payment.billId")
        .on("bill.isDeleted", "is not", sqliteTrue)
    )
    .leftJoin("paymentNumber", (join) =>
      join
        .onRef("paymentNumber.id", "=", "eetAttempt.paymentId")
        .on("paymentNumber.isDeleted", "is not", sqliteTrue)
    )
    // A removed device still names the requests it sent.
    .leftJoin("device", "device.id", "eetAttempt.deviceId")
    .leftJoin("eetSale", "eetSale.id", "eetAttempt.saleId")
    .where("eetAttempt.ownerId", "=", ownerId)
    .where("eetAttempt.isDeleted", "is not", sqliteTrue)
    .where("eetAttempt.kind", "is not", null)
    .where("eetAttempt.startedAt", "is not", null)
    .where("eetAttempt.deviceId", "is not", null)
    .where("eetAttempt.amount", "is not", null)
    .where("eetAttempt.currency", "is not", null)
    .where("eetAttempt.environment", "is not", null)
    .where("eetAttempt.firstSubmission", "is not", null)

/** What `fromEetAttempts` keeps only rows with, for `$narrowType`. */
type EetAttemptRequiredColumns = {
  kind: KyselyNotNull
  startedAt: KyselyNotNull
  deviceId: KyselyNotNull
  amount: KyselyNotNull
  currency: KyselyNotNull
  environment: KyselyNotNull
  firstSubmission: KyselyNotNull
}

const eetAttemptContextColumns = [
  "bill.label as billLabel",
  "bill.displayNumber as billDisplayNumber",
  "paymentNumber.serialNumber as paymentSerialNumber",
  "paymentNumber.codeIndex as paymentCodeIndex",
  "paymentNumber.date as paymentNumberDate",
  "device.name as deviceName",
  "eetSale.extraFrom as saleExtraFrom",
] as const

/**
 * What a list row shows: no XML, only whether a request left at all
 * (`hasRequest`), which tells an attempt that failed before sending apart
 * from one whose answer never came (`deriveEetAttemptState`).
 */
const eetAttemptListColumns = [
  "eetAttempt.id",
  "eetAttempt.kind",
  "eetAttempt.outcome",
  "eetAttempt.unanswered",
  "eetAttempt.startedAt",
  "eetAttempt.finishedAt",
  "eetAttempt.amount",
  "eetAttempt.currency",
  "eetAttempt.environment",
  "eetAttempt.firstSubmission",
  "eetAttempt.errorType",
  "eetAttempt.errorCode",
  "eetAttempt.paymentId",
  "eetAttempt.saleId",
  "eetAttempt.reversalId",
  "eetAttempt.refundId",
  "eetAttempt.deviceId",
  kyselySql<SqliteBoolean>`"eetAttempt"."requestXml" is not null`.as(
    "hasRequest"
  ),
  ...eetAttemptContextColumns,
] as const

/**
 * The requests sent in `[from, to)`, newest first, `limit` of them, for
 * `useInfiniteEvoluQuery` (`(limit) => eetAttemptsQuery(ownerId, from, to, limit)`).
 */
export const eetAttemptsQuery = cacheQuery(
  (ownerId: OwnerId, from: TimestampMs, to: TimestampMs, limit: number) =>
    createQuery((db) =>
      fromEetAttempts(db, ownerId)
        .select(eetAttemptListColumns)
        .where("eetAttempt.startedAt", ">=", from)
        .where("eetAttempt.startedAt", "<", to)
        .orderBy("eetAttempt.startedAt", "desc")
        .orderBy("eetAttempt.id", "desc")
        .limit(limit)
        .$narrowType<EetAttemptRequiredColumns>()
    )
)

/**
 * Every request about one payment, its sales' and its reversals', newest
 * first, `limit` of them: the payment detail's card and the log opened from it.
 */
export const eetAttemptsByPaymentIdQuery = cacheQuery(
  (ownerId: OwnerId, paymentId: PaymentId, limit: number) =>
    createQuery((db) =>
      fromEetAttempts(db, ownerId)
        .select(eetAttemptListColumns)
        .where("eetAttempt.paymentId", "=", paymentId)
        .orderBy("eetAttempt.startedAt", "desc")
        .orderBy("eetAttempt.id", "desc")
        .limit(limit)
        .$narrowType<EetAttemptRequiredColumns>()
    )
)

/**
 * How many requests `[from, to)` holds, and how many EET confirmed (accepted,
 * or a verification it answered); the rest were refused, unanswered or
 * never finished. Always one row, counting exactly the rows the list and
 * the export show.
 */
export const eetAttemptSummaryQuery = cacheQuery(
  (ownerId: OwnerId, from: TimestampMs, to: TimestampMs) =>
    createQuery((db) =>
      fromEetAttempts(db, ownerId)
        .select((eb) => [
          eb.fn.countAll<number>().as("total"),
          kyselySql<number>`coalesce(sum(case when "eetAttempt"."outcome" in ('accepted', 'verified') then 1 else 0 end), 0)`.as(
            "confirmed"
          ),
          kyselySql<number>`coalesce(sum(case when "eetAttempt"."outcome" in ('accepted', 'verified') then 0 else 1 end), 0)`.as(
            "unconfirmed"
          ),
        ])
        .where("eetAttempt.startedAt", ">=", from)
        .where("eetAttempt.startedAt", "<", to)
    )
)

/**
 * One request, the request and response XML included, with its payment's
 * title, the sending device's name and the refund a reversal reports.
 */
export const eetAttemptByIdQuery = cacheQuery(
  (ownerId: OwnerId, id: EetAttemptId) =>
    createQuery((db) =>
      fromEetAttempts(db, ownerId)
        .leftJoin("refund", "refund.id", "eetAttempt.refundId")
        .selectAll("eetAttempt")
        .select([
          ...eetAttemptContextColumns,
          "refund.amount as refundAmount",
          "refund.refundedAt as refundRefundedAt",
          "refund.isTip as refundIsTip",
        ])
        .where("eetAttempt.id", "=", id)
        .$narrowType<EetAttemptRequiredColumns>()
    )
)

/**
 * Every attempt to deliver one sale or one reversal, oldest first, so a
 * detail links the attempt before and after its own, each with what its
 * state is derived from (`deriveEetAttemptState`).
 */
export const eetRecordAttemptsQuery = cacheQuery(
  (
    ownerId: OwnerId,
    record:
      | { readonly saleId: EetSaleId }
      | { readonly reversalId: EetReversalId }
  ) =>
    createQuery((db) => {
      const attempts = db
        .selectFrom("eetAttempt")
        .select([
          "eetAttempt.id",
          "eetAttempt.startedAt",
          "eetAttempt.outcome",
          "eetAttempt.unanswered",
          "eetAttempt.firstSubmission",
          "eetAttempt.errorType",
          "eetAttempt.errorCode",
          kyselySql<SqliteBoolean>`"eetAttempt"."requestXml" is not null`.as(
            "hasRequest"
          ),
        ])
        .where("eetAttempt.ownerId", "=", ownerId)
        .where("eetAttempt.isDeleted", "is not", sqliteTrue)
        .where("eetAttempt.startedAt", "is not", null)
        .orderBy("eetAttempt.startedAt")
        .orderBy("eetAttempt.id")
        .where("eetAttempt.firstSubmission", "is not", null)
        .$narrowType<{
          startedAt: KyselyNotNull
          firstSubmission: KyselyNotNull
        }>()
      // A reversal's attempts name its sale too, so a sale's are its own kind.
      return "reversalId" in record
        ? attempts.where("eetAttempt.reversalId", "=", record.reversalId)
        : attempts
            .where("eetAttempt.kind", "=", "sale")
            .where("eetAttempt.saleId", "=", record.saleId)
    })
)

/**
 * The requests of `[from, to)` oldest first, as `formatEetAttemptsCsv` writes
 * them; the XML is read only `withXml`, `null` otherwise.
 */
export const eetAttemptsExportQuery = cacheQuery(
  (ownerId: OwnerId, from: TimestampMs, to: TimestampMs, withXml: boolean) =>
    createQuery((db) =>
      fromEetAttempts(db, ownerId)
        .select([
          "eetAttempt.id",
          "eetAttempt.kind",
          "eetAttempt.outcome",
          "eetAttempt.unanswered",
          "eetAttempt.startedAt",
          "eetAttempt.finishedAt",
          "eetAttempt.paymentId",
          "eetAttempt.refundId",
          "eetAttempt.deviceId",
          "eetAttempt.environment",
          "eetAttempt.firstSubmission",
          "eetAttempt.totalAmount",
          "eetAttempt.currency",
          "eetAttempt.saleAt",
          "eetAttempt.eic",
          "eetAttempt.establishmentId",
          "eetAttempt.cashRegisterId",
          "eetAttempt.sequenceNumber",
          "eetAttempt.messageUuid",
          "eetAttempt.pok",
          "eetAttempt.receivedAt",
          "eetAttempt.isTest",
          "eetAttempt.errorType",
          "eetAttempt.errorCode",
          "eetAttempt.errorMessage",
          "eetAttempt.warningsJson",
          "paymentNumber.serialNumber as paymentSerialNumber",
          "paymentNumber.codeIndex as paymentCodeIndex",
          "paymentNumber.date as paymentNumberDate",
          "device.name as deviceName",
        ])
        .select((eb) =>
          withXml
            ? [
                eb.ref("eetAttempt.requestXml").as("requestXml"),
                eb.ref("eetAttempt.responseXml").as("responseXml"),
              ]
            : [
                kyselySql<EetXml | null>`null`.as("requestXml"),
                kyselySql<EetXml | null>`null`.as("responseXml"),
              ]
        )
        .where("eetAttempt.startedAt", ">=", from)
        .where("eetAttempt.startedAt", "<", to)
        .orderBy("eetAttempt.startedAt")
        .orderBy("eetAttempt.id")
        .$narrowType<EetAttemptRequiredColumns>()
    )
)

/**
 * The latest verification message EET answered, at most one row, for
 * `deriveEetVerificationFailure` (eet/0028): one without an answer is no
 * verdict, so it never hides the one before it. Only the device that sent it
 * has it unless the log syncs (eet/0017).
 */
// ponytail: walks `eetAttempt_startedAt` back past every sale to the last
// verification; a `kind` index if a long log makes the EET screen slow.
export const latestEetVerificationQuery = cacheQuery((ownerId: OwnerId) =>
  createQuery((db) =>
    db
      .selectFrom("eetAttempt")
      .select([
        "eetAttempt.id",
        "eetAttempt.outcome",
        "eetAttempt.environment",
        "eetAttempt.startedAt",
        "eetAttempt.eic",
        "eetAttempt.establishmentId",
        "eetAttempt.certificateId",
        "eetAttempt.errorCode",
        "eetAttempt.errorMessage",
        "eetAttempt.warningsJson",
      ])
      .where("eetAttempt.ownerId", "=", ownerId)
      .where("eetAttempt.isDeleted", "is not", sqliteTrue)
      .where("eetAttempt.kind", "=", "verification")
      .where("eetAttempt.outcome", "!=", "retry")
      .where("eetAttempt.environment", "is not", null)
      .where("eetAttempt.startedAt", "is not", null)
      .where("eetAttempt.eic", "is not", null)
      .where("eetAttempt.establishmentId", "is not", null)
      .orderBy("eetAttempt.startedAt", "desc")
      .orderBy("eetAttempt.id", "desc")
      .limit(1)
      .$narrowType<{
        outcome: KyselyNotNull
        environment: KyselyNotNull
        startedAt: KyselyNotNull
        eic: KyselyNotNull
        establishmentId: KyselyNotNull
      }>()
  )
)
