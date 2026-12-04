import { createIdFromString } from "@evolu/common"
import { describe, expect, test } from "vitest"

import type { PaymentId } from "../payment/payment-types.ts"
import { TimestampMs } from "../shared/schema.ts"
import { createSeenDueDocumentsStore } from "./tax-document-seen-due.ts"

const payment = (name: string) =>
  createIdFromString<"Payment">(name) as PaymentId

describe("createSeenDueDocumentsStore", () => {
  test("keeps the moment a document was first seen due and forgets one that is no longer due", () => {
    const store = createSeenDueDocumentsStore()

    store.see([payment("rest")], TimestampMs(1_000))
    store.see([payment("rest"), payment("cli")], TimestampMs(2_000))
    expect(store.getSnapshot()).toEqual(
      new Map([
        [payment("rest"), 1_000],
        [payment("cli"), 2_000],
      ])
    )

    store.see([payment("cli")], TimestampMs(3_000))
    store.see([payment("rest"), payment("cli")], TimestampMs(4_000))
    expect(store.getSnapshot()).toEqual(
      new Map([
        [payment("cli"), 2_000],
        [payment("rest"), 4_000],
      ])
    )
  })

  test("tells its listeners when what it saw changes, and keeps its snapshot otherwise", () => {
    const store = createSeenDueDocumentsStore()
    let told = 0
    const unsubscribe = store.subscribe(() => {
      told += 1
    })

    store.see([payment("rest")], TimestampMs(1_000))
    const snapshot = store.getSnapshot()
    store.see([payment("rest")], TimestampMs(2_000))
    expect(store.getSnapshot()).toBe(snapshot)

    unsubscribe()
    store.see([], TimestampMs(3_000))
    expect(told).toBe(1)
  })
})
