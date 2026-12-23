import { expect, test } from "vitest"
import {
  createEetTestContext,
  createTestPayment,
} from "../eet/eet-test-fixtures.ts"
import { latestPaymentsQuery, paymentsOfSalesQuery } from "./payment-queries.ts"

test("payment history keeps its limit and its chosen payments apart when switching filters", async () => {
  await using context = await createEetTestContext()
  const { evolu } = context.deps
  const first = await createTestPayment(context)
  const second = await createTestPayment(context)

  const latest = await evolu.loadQuery(latestPaymentsQuery(1))
  const other = latest[0]?.id === first ? second : first
  expect(latest).toHaveLength(1)
  expect(
    await evolu.loadQuery(paymentsOfSalesQuery([other], []))
  ).toMatchObject([{ id: other }])
  expect(await evolu.loadQuery(paymentsOfSalesQuery([], []))).toEqual([])
  expect(await evolu.loadQuery(latestPaymentsQuery(2))).toHaveLength(2)
  expect(await evolu.loadQuery(latestPaymentsQuery(1))).toEqual(latest)
})
