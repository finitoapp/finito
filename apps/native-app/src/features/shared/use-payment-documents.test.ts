import { createIdFromString } from "@evolu/common"
import { paymentDocumentsQueries } from "@payky/app-shared/payment-documents"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { expect, test, vi } from "vitest"

const read = vi.hoisted(() => [] as Array<unknown>)

vi.mock("jotai", () => ({
  useAtomValue: () => ({ demo: null, device: { id: "device" } }),
}))
vi.mock("../../atoms/account.ts", () => ({ accountAtom: {} }))
vi.mock("../../hooks/use-evolu-query.ts", () => ({
  useEvoluQuery: (query: unknown) => {
    read.push(query)
    return { data: [] }
  },
}))
vi.mock("../../hooks/use-seen-due-documents.ts", () => ({
  useSeenDueDocuments: () => new Map(),
}))
vi.mock("../../hooks/use-translation.ts", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
  useLocale: () => "en",
}))
vi.mock("@payky/app-shared/use-now", () => ({ useNow: () => new Date(0) }))

const { usePaymentDocuments } = await import("./use-payment-documents.ts")

const paymentId = createIdFromString<"Payment">("payment") as PaymentId

test("the documents and their question read each query once, all from the shared list", () => {
  expect(usePaymentDocuments(paymentId)).toEqual({
    view: { type: "none" },
    notices: [],
    offersIssueHere: false,
    question: null,
    eetDue: false,
    showsEetCode: false,
    cashCorrectionNotices: [],
  })
  expect(new Set(read).size).toBe(read.length)
  expect(new Set(read)).toEqual(new Set(paymentDocumentsQueries(paymentId)))
})
