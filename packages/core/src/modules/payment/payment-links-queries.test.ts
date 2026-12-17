import { sqliteQueryStringToSqliteQuery } from "@evolu/common"
import { expect, test } from "vitest"
import { createTestAppEvolu } from "../../evolu/client.ts"
import { setupRunWithEvoluDeps } from "../../runtime/node-evolu.ts"
import { TimestampMs } from "../shared/schema.ts"
import {
  awaitingMoneyWindowDays,
  paymentIdsAwaitingMoneyQuery,
} from "./payment-links-queries.ts"

const day = 86_400_000

test("money still missing is looked for in the last 40 days only, by a seek of the window", async () => {
  await using setup = await setupRunWithEvoluDeps("memory")
  await using evolu = await setup.run.ok(createTestAppEvolu())
  const now = Date.UTC(2026, 11, 17, 12)
  const query = paymentIdsAwaitingMoneyQuery(TimestampMs(now))
  await evolu.loadQuery(query) // creates the schema

  // Two payments nothing paid, no expiry (a transfer, cash not yet taken):
  // one inside the window, one a day older than it.
  for (const [id, age] of [
    ["recent", (awaitingMoneyWindowDays - 1) * day],
    ["old", (awaitingMoneyWindowDays + 1) * day],
  ] as const) {
    const createdAt = new Date(now - age).toISOString()
    setup.sqlite.exec({
      sql: `insert into payment (id, createdAt, updatedAt, ownerId, amount, currency) values (?, ?, ?, 'owner', 100, 'CZK')` as never,
      parameters: [id, createdAt, createdAt] as never,
    })
  }

  const parsed = sqliteQueryStringToSqliteQuery(query)
  expect(setup.sqlite.exec(parsed).rows.map((row) => row.id)).toEqual([
    "recent",
  ])
  expect(
    setup.sqlite
      .exec({ ...parsed, sql: `explain query plan ${parsed.sql}` as never })
      .rows.map((row) => String(row.detail))[0]
  ).toBe("SEARCH payment USING INDEX payment_createdAt (createdAt>?)")
})
