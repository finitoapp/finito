import {
  evoluJsonArrayFrom,
  type InferRow,
  type KyselyNotNull,
  kyselySql,
  sqliteTrue,
} from "@evolu/common"
import type { SqlBool } from "kysely"

import { createQuery } from "../../evolu/schema.ts"
import { cacheQuery } from "../shared/evolu-utils.ts"

const issuedOnSql = kyselySql`json_extract("taxDocument"."contentJson", '$.issuedOn')`

/**
 * Issued from `fromDay` to `lastDay` (Prague days, both included). The year
 * narrows the scan through its own index (`taxDocument_year_serial`): a
 * document's year is the Prague year of its issue.
 */
const issuedBetweenSql = (fromDay: string, lastDay: string) =>
  kyselySql<SqlBool>`"taxDocument"."year" between ${Number(fromDay.slice(0, 4))} and ${Number(lastDay.slice(0, 4))} and ${issuedOnSql} between ${fromDay} and ${lastDay}`

/**
 * The documents issued from `fromDay` to `lastDay` (`issuedBetweenSql`),
 * naming no payment (closing/0014), each with the receipt it replaced and
 * the number of the document that replaced it, if any (closing/0018).
 */
export const exportDocumentsQuery = cacheQuery(
  (fromDay: string, lastDay: string) =>
    createQuery((db) =>
      db
        .selectFrom("taxDocument")
        .leftJoin("taxDocument as replaced", (join) =>
          join
            .onRef("replaced.id", "=", "taxDocument.replacedDocumentId")
            .on("replaced.isDeleted", "is not", sqliteTrue)
        )
        .select([
          "taxDocument.id",
          "taxDocument.deviceId",
          "taxDocument.contentJson",
          "replaced.id as replacedId",
          "replaced.deviceId as replacedDeviceId",
          "replaced.contentJson as replacedContentJson",
        ])
        .select((expression) =>
          expression
            .selectFrom("taxDocument as replacement")
            .select(
              kyselySql<string>`json_extract("replacement"."contentJson", '$.number')`.as(
                "number"
              )
            )
            .whereRef("replacement.replacedDocumentId", "=", "taxDocument.id")
            .where("replacement.isDeleted", "is not", sqliteTrue)
            .where("replacement.contentJson", "is not", null)
            .limit(1)
            .as("replacedByNumber")
        )
        .where("taxDocument.isDeleted", "is not", sqliteTrue)
        .where("taxDocument.deviceId", "is not", null)
        .where("taxDocument.contentJson", "is not", null)
        .where(issuedBetweenSql(fromDay, lastDay))
        .orderBy(issuedOnSql)
        .orderBy(
          kyselySql`json_extract("taxDocument"."contentJson", '$.issuedAtTime')`
        )
        .orderBy(
          kyselySql`json_extract("taxDocument"."contentJson", '$.number')`
        )
        .orderBy("taxDocument.id")
        .$narrowType<{
          deviceId: KyselyNotNull
          contentJson: KyselyNotNull
        }>()
    )
)
export type ExportDocumentRow = InferRow<
  ReturnType<typeof exportDocumentsQuery>
>

/**
 * What splits the documents of `exportDocumentsQuery` by business activity
 * (closing/0012): the business activity of each item their lines name, and
 * for a correction of part of a payment (`partOfPayment`, or
 * `linesAndPartOfPayment` beside its own lines), whose part beyond the lines
 * names no item, its original's content, whose lines weigh that part and
 * whose items are the ones listed. An item of the default (`null`) is left
 * out.
 */
export const exportDocumentActivitiesQuery = cacheQuery(
  (fromDay: string, lastDay: string) =>
    createQuery((db) =>
      db
        .selectFrom("taxDocument")
        .leftJoin("taxDocument as original", (join) =>
          join
            .onRef("original.id", "=", "taxDocument.originalDocumentId")
            .on("original.isDeleted", "is not", sqliteTrue)
            .on(
              kyselySql<SqlBool>`json_extract("taxDocument"."contentJson", '$.corrects') in ('partOfPayment', 'linesAndPartOfPayment')`
            )
        )
        .select([
          "taxDocument.id",
          "original.contentJson as originalContentJson",
        ])
        .select((expression) => [
          // The original's corrections issued before this one, as
          // `issuedFirst` orders documents.
          evoluJsonArrayFrom(
            expression
              .selectFrom("taxDocument as sibling")
              .select("sibling.contentJson")
              .whereRef("sibling.originalDocumentId", "=", "original.id")
              .whereRef("sibling.id", "!=", "taxDocument.id")
              .where("sibling.isDeleted", "is not", sqliteTrue)
              .where("sibling.contentJson", "is not", null)
              .where(
                kyselySql<SqlBool>`(json_extract("sibling"."contentJson", '$.issuedOn'), json_extract("sibling"."contentJson", '$.issuedAtTime'), json_extract("sibling"."contentJson", '$.number')) < (json_extract("taxDocument"."contentJson", '$.issuedOn'), json_extract("taxDocument"."contentJson", '$.issuedAtTime'), json_extract("taxDocument"."contentJson", '$.number'))`
              )
              .$narrowType<{ contentJson: KyselyNotNull }>()
          ).as("earlierCorrections"),
          evoluJsonArrayFrom(
            expression
              .selectFrom("item")
              .select(["item.id", "item.businessActivityId"])
              .where(
                kyselySql<SqlBool>`"item"."id" in (select json_extract("line"."value", '$.itemId') from json_each(coalesce("original"."contentJson", "taxDocument"."contentJson"), '$.lines') as "line")`
              )
              .where("item.businessActivityId", "is not", null)
              .$narrowType<{ businessActivityId: KyselyNotNull }>()
          ).as("itemActivities"),
        ])
        .where("taxDocument.isDeleted", "is not", sqliteTrue)
        .where("taxDocument.contentJson", "is not", null)
        .where(issuedBetweenSql(fromDay, lastDay))
    )
)
export type ExportDocumentActivitiesRow = InferRow<
  ReturnType<typeof exportDocumentActivitiesQuery>
>

/** Every table's name, a deleted one's too, for the sales export (closing/0015). */
export const exportTableNamesQuery = createQuery((db) =>
  db
    .selectFrom("table")
    .select(["id", "name"])
    .where("name", "is not", null)
    .$narrowType<{ name: KyselyNotNull }>()
)
