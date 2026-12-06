import { testCreateRun } from "@evolu/common"
import { expect, test } from "vitest"

import { createTestDateDep } from "../../testing/date-dep.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import { createAccount } from "../account/account-actions.ts"
import { SparkSecret } from "../shared/key-derivation.ts"
import {
  Integer,
  NonEmptyString255,
  NonEmptyStringSchema,
} from "../shared/schema.ts"
import { createAccountTransaction } from "./account-transaction-actions.ts"
import {
  accountTransactionDetailQuery,
  accountTransactionsByAccountQuery,
} from "./account-transaction-queries.ts"

test("an account's transaction reads back in its list and with its kind's details", async () => {
  await using testEvolu = await createEvoluTest()
  const { evolu } = testEvolu
  await using run = testCreateRun({
    ...evoluTestDeps(evolu),
    ...createTestDateDep(),
  })
  const accountId = await run.ok(
    createAccount({
      deviceId: null,
      name: NonEmptyString255("Spark account"),
      spark: { secret: SparkSecret("42373a7543db65ae0228ead6c9cbffcc") },
    })
  )
  const id = await run.ok(
    createAccountTransaction({
      accountId,
      amount: Integer(1000),
      currency: "BTC",
      occurredAt: Date.parse("2026-05-27T10:00:00.000Z"),
      note: null,
      internalTransferGroupId: null,
      source: { deviceId: null, source: "auto" },
      spark: {
        sparkTransferId: NonEmptyStringSchema.decode("spark-transfer-1"),
        lightning: {
          lnInvoice: NonEmptyStringSchema.decode("lnbc1invoice"),
          preImage: NonEmptyStringSchema.decode("preimage-1"),
          paymentHash: NonEmptyStringSchema.decode("payment-hash-1"),
        },
      },
    })
  )

  await expect
    .poll(() =>
      evolu.loadQuery(accountTransactionsByAccountQuery(accountId, 10))
    )
    .toMatchObject([
      { id, kind: "spark", amount: 1000, isClaimed: 0, isWithdrawal: 0 },
    ])

  const [detail] = await evolu.loadQuery(accountTransactionDetailQuery(id))
  expect(detail).toMatchObject({
    id,
    accountId,
    accountName: "Spark account",
    accountKind: "spark",
    kind: "spark",
    sparkTransferId: "spark-transfer-1",
    lnInvoice: "lnbc1invoice",
    paymentHash: "payment-hash-1",
    preImage: "preimage-1",
    variableSymbol: null,
    onchainAddress: null,
    withdrawalId: null,
    payments: [],
    sources: [{ source: "auto", deviceName: null }],
  })
})
