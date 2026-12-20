// @vitest-environment jsdom
import { sqliteTrue } from "@evolu/common"
import { refundDocumentsQueries } from "@payky/app-shared/payment-documents"
import {
  testCorrectiveDocumentContent,
  testDocumentContent,
  testEetReport,
  testIssuedDocumentRow,
  testPhone,
  testRefundCorrectionFactsRow,
  testTill,
} from "@payky/core/testing/tax-documents"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { RefundDetailDocuments } from "./refund-detail-documents.tsx"

const croissantRefund = testRefundCorrectionFactsRow()
const [factsQuery, reversalQuery, devicesQuery, , settingsQuery] =
  refundDocumentsQueries(croissantRefund.id, croissantRefund.paymentId)

const state = vi.hoisted(() => ({
  rows: new Map<unknown, ReadonlyArray<unknown>>(),
  account: { device: { id: "" }, demo: null as string | null },
  seenDue: new Map<string, number>(),
  now: new Date(0),
  asked: [] as string[],
  actions: 0,
}))

vi.mock("jotai", () => ({
  useAtomValue: () => state.account,
  useSetAtom: () => () => undefined,
}))
vi.mock("@/hooks/use-access.ts", () => ({
  useRequirePermission: () => ({
    require: async (permission: string, action: string) => {
      state.asked.push(`${permission} ${action}`)
      return false
    },
  }),
}))
vi.mock("@/hooks/use-run-toast.ts", () => ({
  useRunToast: () => async () => {
    state.actions += 1
    return true
  },
}))
vi.mock("@/hooks/use-confirm-dialog.ts", () => ({
  useConfirmDialog: () => async () => true,
}))
vi.mock("@/hooks/use-app-run.ts", () => ({ useAppRun: () => () => undefined }))
vi.mock("@/atoms/account.ts", () => ({ accountAtom: {} }))
vi.mock("@payky/app-shared/tax-rate-prompt", () => ({ askTaxRateAtom: {} }))
vi.mock("@/hooks/use-locale.ts", () => ({ useLocale: () => "cs-CZ" }))
vi.mock("@/hooks/use-translation.ts", () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, string>) =>
      params === undefined ? key : `${key} ${Object.values(params).join(" ")}`,
  }),
}))
vi.mock("@/hooks/use-evolu-query.ts", () => ({
  useEvoluQuery: (query: unknown) => ({ data: state.rows.get(query) ?? [] }),
}))
vi.mock("@/hooks/use-seen-due-documents.ts", () => ({
  useSeenDueDocuments: () => state.seenDue,
}))
vi.mock("@/atoms/seen-due-documents.ts", () => ({ seenDueDocumentsStore: {} }))
vi.mock("@payky/app-shared/use-now", () => ({ useNow: () => state.now }))

const show = ({
  refund = croissantRefund,
  reversal,
}: {
  readonly refund?: ReturnType<typeof testRefundCorrectionFactsRow>
  readonly reversal?: { readonly refundId: string; readonly pok: string }
} = {}): string => {
  state.rows = new Map<unknown, ReadonlyArray<unknown>>([
    [factsQuery, [refund]],
    [
      reversalQuery,
      reversal === undefined ? [] : [{ ...testEetReport(), ...reversal }],
    ],
    [devicesQuery, [{ id: testPhone, name: "Bar tablet" }]],
    [settingsQuery, [{ documentShowsEetCode: sqliteTrue }]],
  ])
  return renderToStaticMarkup(
    <RefundDetailDocuments
      paymentId={croissantRefund.paymentId}
      refundId={croissantRefund.id}
    />
  ).replace(/[  ]/gu, " ")
}

const original = testIssuedDocumentRow(testDocumentContent())
const corrected = testRefundCorrectionFactsRow({
  documentsOfPayment: [
    original,
    testIssuedDocumentRow(testCorrectiveDocumentContent(), testPhone, {
      refundId: croissantRefund.id,
      originalDocumentId: original.id,
    }),
  ],
})

describe("RefundDetailDocuments", () => {
  beforeEach(() => {
    state.account = { device: { id: testTill }, demo: null }
    state.seenDue = new Map()
    state.now = new Date(0)
    state.asked = []
    state.actions = 0
    ;(
      globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true
  })

  const press = async (label: string) => {
    const container = document.body.appendChild(document.createElement("div"))
    const root = createRoot(container)
    await act(async () => {
      root.render(
        <RefundDetailDocuments
          paymentId={croissantRefund.paymentId}
          refundId={croissantRefund.id}
        />
      )
    })
    const button = [...container.querySelectorAll("button")].find(
      (element) => element.textContent === label
    )
    if (button === undefined) throw new Error(`No ${label} to press.`)
    await act(async () => {
      button.click()
    })
    await act(async () => {
      root.unmount()
    })
  }

  it("shows a refund's corrective document with its own number, the original's and the reversal's EET code", () => {
    const card = show({
      refund: corrected,
      reversal: { refundId: croissantRefund.id, pok: "pok-of-the-reversal" },
    })

    for (const text of [
      "refundDetail.correction.title",
      "Opravný daňový doklad",
      "K7QM-2027-000045",
      "K dokladu",
      "K7QM-2027-000042",
      "Důvod",
      "Vrácení platby",
      "-1× Croissant",
      "-45,00",
      "Rozdíl celkem",
      "Vráceno",
      "hotově",
      "pok-of-the-reversal",
    ]) {
      expect(card).toContain(text)
    }
    expect(card).not.toContain("refundDetail.correction.issue")
  })

  it("offers the browser print of a refund's corrective document", () => {
    const card = show({ refund: corrected })

    expect(card).toContain("paymentDetail.taxDocument.printInBrowser")
  })

  it("shows nothing for a refund without a corrective document to show, offer or wait for", () => {
    expect(
      show({ refund: testRefundCorrectionFactsRow({ isTip: sqliteTrue }) })
    ).toBe("")
    expect(
      show({ refund: testRefundCorrectionFactsRow({ documentsOfPayment: [] }) })
    ).toBe("")
  })

  it("offers to issue the corrective document of a refund an older app recorded", () => {
    const card = show({
      refund: testRefundCorrectionFactsRow({ issuesCorrection: null }),
    })

    expect(card).toContain("refundDetail.correction.offered")
    expect(card).toContain("refundDetail.correction.issue")
    expect(card).not.toContain("Opravný daňový doklad")
  })

  it("names the device that issues a refund's corrective document, and offers to issue it here once both waits passed", () => {
    expect(show()).toContain(
      "refundDetail.correction.issuedBy.device Bar tablet"
    )
    expect(show()).not.toContain("paymentDetail.taxDocument.issueHere")

    state.seenDue = new Map([[croissantRefund.id, 0]])
    state.now = new Date(croissantRefund.refundedAt + 10 * 60 * 1000)

    const card = show()
    expect(card).toContain(
      "refundDetail.correction.notIssuedBy.device Bar tablet"
    )
    expect(card).toContain("paymentDetail.taxDocument.issueHere")
  })

  it("shows nothing on a demo account", () => {
    state.account = { device: { id: testTill }, demo: "cafe" }

    expect(show({ refund: corrected })).toBe("")
  })

  it("the offer for a refund an older app recorded asks for the refund permission before it issues", async () => {
    show({ refund: testRefundCorrectionFactsRow({ issuesCorrection: null }) })

    await press("refundDetail.correction.issue")

    expect(state.asked).toEqual([
      "refund access.action.issueCorrectiveDocument",
    ])
    expect(state.actions).toBe(0)
  })

  it("issue here of a refund's corrective document asks for the confirm permission before it issues", async () => {
    state.seenDue = new Map([[croissantRefund.id, 0]])
    state.now = new Date(croissantRefund.refundedAt + 10 * 60 * 1000)
    show()

    await press("paymentDetail.taxDocument.issueHere")

    expect(state.asked).toEqual(["confirm access.action.issueDocumentHere"])
    expect(state.actions).toBe(0)
  })
})
