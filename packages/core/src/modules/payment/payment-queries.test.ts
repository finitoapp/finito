import { expect, test } from "vitest"
import {
  createEetTestContext,
  createTestPayment,
} from "../eet/eet-test-fixtures.ts"
import {
  latestPaymentsAmongQuery,
  latestPaymentsQuery,
} from "./payment-queries.ts"

test("payment history limits each selection independently when switching filters", async () => {
  await using context = await createEetTestContext()
  const { evolu } = context.deps
  const first = await createTestPayment(context)
  const second = await createTestPayment(context)

  const latest = await evolu.loadQuery(latestPaymentsQuery(1))
  const other = latest[0]?.id === first ? second : first
  expect(latest).toHaveLength(1)
  expect(
    await evolu.loadQuery(latestPaymentsAmongQuery([other], 1))
  ).toMatchObject([{ id: other }])
  expect(await evolu.loadQuery(latestPaymentsAmongQuery([], 1))).toEqual([])
  expect(await evolu.loadQuery(latestPaymentsQuery(2))).toHaveLength(2)
  expect(await evolu.loadQuery(latestPaymentsQuery(1))).toEqual(latest)
})
