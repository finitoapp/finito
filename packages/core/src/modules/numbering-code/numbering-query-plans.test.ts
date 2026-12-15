import { type Query, sqliteQueryStringToSqliteQuery } from "@evolu/common"
import { expect, test } from "vitest"

import { createTestAppEvolu } from "../../evolu/client.ts"
import { setupRunWithEvoluDeps } from "../../runtime/node-evolu.ts"
import { largestPaymentSerialQuery } from "../payment-number/payment-number-queries.ts"
import { NumberingCodeIndex } from "../shared/numbering.ts"
import { DateStringSchema } from "../shared/schema.ts"
import {
  largestNumberingCodeIndexQuery,
  numberingCodeHoldersQuery,
} from "./numbering-code-queries.ts"

/**
 * Every payment and every first number of a device reads these under a
 * lock (device/0001, payment/0039), so they read an index alone and never
 * walk the account's payments or codes.
 */
test("the reads that give a code and a payment serial seek an index, never walk the table", async () => {
  await using setup = await setupRunWithEvoluDeps("memory")
  await using evolu = await setup.run.ok(createTestAppEvolu())
  await evolu.loadQuery(largestNumberingCodeIndexQuery) // creates the schema

  const planOf = (query: Query<never, never>) => {
    const parsed = sqliteQueryStringToSqliteQuery(query)
    return setup.sqlite
      .exec({ ...parsed, sql: `explain query plan ${parsed.sql}` as never })
      .rows.map((row) => String(row.detail))
  }
  const date = DateStringSchema.decode("2026-06-05")
  const serialSeek =
    "SEARCH paymentNumber USING COVERING INDEX paymentNumber_codeIndex_date_serialNumber (codeIndex=? AND date=?)"

  expect({
    largestPaymentSerial: planOf(
      largestPaymentSerialQuery(NumberingCodeIndex(1), date) as never
    ),
    largestCodelessPaymentSerial: planOf(
      largestPaymentSerialQuery(null, date) as never
    ),
    largestNumberingCodeIndex: planOf(largestNumberingCodeIndexQuery as never),
    numberingCodeHolders: planOf(
      numberingCodeHoldersQuery(NumberingCodeIndex(1)) as never
    ),
  }).toEqual({
    largestPaymentSerial: [serialSeek],
    largestCodelessPaymentSerial: [serialSeek],
    largestNumberingCodeIndex: [
      "COMPOUND QUERY",
      "LEFT-MOST SUBQUERY",
      "SEARCH usedNumberingCode USING COVERING INDEX usedNumberingCode_codeIndex",
      "UNION ALL",
      "SEARCH numberingCode USING COVERING INDEX numberingCode_codeIndex",
    ],
    numberingCodeHolders: [
      "SEARCH numberingCode USING INDEX numberingCode_codeIndex (codeIndex=?)",
    ],
  })
})
