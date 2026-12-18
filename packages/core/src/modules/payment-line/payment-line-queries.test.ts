import { testCreateRun } from "@evolu/common"
import { expect, test } from "vitest"

import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import type { BillId } from "../bill/bill-types.ts"
import type { ItemRow } from "../item/item.ts"
import { createOrReuseItemSnapshot } from "../item/item-actions.ts"
import { createStandaloneItemSnapshot } from "../item/item-utils.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import { runMutationWithCompletion } from "../shared/evolu-utils.ts"
import type { TaxRateId } from "../tax-rate/tax-rate-types.ts"
import { insertPaymentLineRows } from "./payment-line-actions.ts"
import {
  keypadSaleLinesByPaymentIdQuery,
  paymentLinesByPaymentIdQuery,
} from "./payment-line-queries.ts"

const snapshot = (name: string, unitAmount: number): ItemRow =>
  createStandaloneItemSnapshot({
    catalogItemId: null,
    name,
    description: null,
    currency: "CZK",
    unitAmount,
    taxRateId: "reduced" as TaxRateId,
  } as Omit<ItemRow, "id">)

test("keypadSaleLinesByPaymentIdQuery reads a keypad sale's lines, not a bill's", async () => {
  await using testEvolu = await createEvoluTest()
  const { evolu } = testEvolu
  await using run = testCreateRun(evoluTestDeps(evolu))

  const keypadPayment = "payment-keypad" as PaymentId
  const billPayment = "payment-bill" as PaymentId
  const food = snapshot("Jídlo", 45_000)
  const drinks = snapshot("Nealkoholické nápoje", 8_500)
  await run.ok(createOrReuseItemSnapshot(food))
  await run.ok(createOrReuseItemSnapshot(drinks))
  const paymentLine = (
    paymentId: PaymentId,
    billId: BillId | null,
    item: ItemRow
  ) =>
    ({
      paymentId,
      billId,
      catalogItemId: null,
      itemId: item.id,
      type: "manualAmount",
      quantity: 1,
      totalAmount: item.unitAmount,
      discountShare: null,
    }) as Parameters<typeof insertPaymentLineRows>[1][number]
  await runMutationWithCompletion((options) =>
    insertPaymentLineRows(
      evolu,
      [
        paymentLine(keypadPayment, null, food),
        paymentLine(keypadPayment, null, drinks),
        paymentLine(billPayment, "bill-1" as BillId, food),
      ],
      { ...options, owner: evolu.appOwner }
    )
  )

  await expect(
    evolu.loadQuery(keypadSaleLinesByPaymentIdQuery(keypadPayment))
  ).resolves.toEqual([
    expect.objectContaining({
      name: "Jídlo",
      currency: "CZK",
      unit: null,
      unitAmount: 45_000,
      taxRateId: "reduced",
      quantity: 1,
      totalAmount: 45_000,
    }),
    expect.objectContaining({
      name: "Nealkoholické nápoje",
      totalAmount: 8_500,
    }),
  ])
  await expect(
    evolu.loadQuery(keypadSaleLinesByPaymentIdQuery(billPayment))
  ).resolves.toEqual([])
  // The bill's snapshot query keeps leaving a keypad sale out.
  await expect(
    evolu.loadQuery(paymentLinesByPaymentIdQuery(keypadPayment))
  ).resolves.toEqual([])
}, 15_000)
