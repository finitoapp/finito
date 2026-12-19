import { describe, expect, it } from "vitest"
import {
  detailPaneWidthOf,
  dialogDetailWidthOf,
  fullWindowDialogOf,
  hrefPath,
  isDetailOf,
  isFullWindowDetail,
  masterPaneWidthOf,
} from "./master-pane.ts"

describe("master pane (navigation/0002)", () => {
  it("reads the path of a string or an object href, its params filled in", () => {
    expect(hrefPath("/settings/language")).toBe("/settings/language")
    expect(hrefPath("/bill?billId=abc")).toBe("/bill")
    expect(
      hrefPath({
        pathname: "/settings/items/[catalogItemId]",
        params: { catalogItemId: "abc" },
      })
    ).toBe("/settings/items/abc")
  })

  it("marks the row of the detail shown, and of a screen under it", () => {
    expect(isDetailOf("/settings/language", "/settings/language")).toBe(true)
    expect(
      isDetailOf(
        "/settings/payment-accounts/spark",
        "/settings/payment-accounts"
      )
    ).toBe(true)
    expect(isDetailOf("/settings/payment-accounts", "/settings/payment")).toBe(
      false
    )
    expect(isDetailOf("/settings/items/abc", "/settings/items/abd")).toBe(false)
    // The payment list keeps the payment marked while its refund screen is open.
    expect(
      isDetailOf("/activity/abc/refund", {
        pathname: "/activity/[paymentId]",
        params: { paymentId: "abc" },
      })
    ).toBe(true)
    // And while a refund's detail is (refund-detail).
    expect(
      isDetailOf("/activity/abc/refunds/def", {
        pathname: "/activity/[paymentId]",
        params: { paymentId: "abc" },
      })
    ).toBe(true)
  })
})

describe("a detail in a dialog over its root (navigation/0011)", () => {
  it("opens a reservation in a 480 px dialog over the day, every other detail in the halved column", () => {
    expect(dialogDetailWidthOf("/reservations")).toBe(480)
    expect(dialogDetailWidthOf("/offers")).toBeUndefined()
    expect(dialogDetailWidthOf("/settings")).toBeUndefined()
    expect(dialogDetailWidthOf(undefined)).toBeUndefined()
  })
})

describe("a detail over the whole width beside a narrow root (navigation/0013)", () => {
  it("keeps the list of offers 300 px wide beside an offer, every other root in the halved column", () => {
    expect(masterPaneWidthOf("/offers")).toBe(300)
    expect(masterPaneWidthOf("/reservations")).toBeUndefined()
    expect(masterPaneWidthOf("/settings")).toBeUndefined()
    expect(masterPaneWidthOf("/activity")).toBeUndefined()
    expect(masterPaneWidthOf(undefined)).toBeUndefined()
  })
})

describe("a detail over the whole window beside the rail (navigation/0014)", () => {
  it("draws the catalog editor alone, its item forms and every other detail beside their root", () => {
    expect(isFullWindowDetail("/settings/items")).toBe(true)
    expect(isFullWindowDetail("/settings/items/")).toBe(true)
    expect(isFullWindowDetail("/settings/items/new")).toBe(false)
    expect(isFullWindowDetail("/settings/items/abc")).toBe(false)
    expect(isFullWindowDetail("/settings/tables")).toBe(false)
    expect(isFullWindowDetail("/settings")).toBe(false)
  })
})

describe("the plan editor over the whole window beside the rail (navigation/0015)", () => {
  it("draws an area's plan editor alone, and no other screen of the tables", () => {
    expect(isFullWindowDetail("/settings/tables/plan/abc")).toBe(true)
    expect(isFullWindowDetail("/settings/tables/plan/abc/")).toBe(true)
    expect(isFullWindowDetail("/settings/tables/plan")).toBe(false)
    expect(isFullWindowDetail("/settings/tables/plan/abc/more")).toBe(false)
    expect(isFullWindowDetail("/settings/tables/areas/abc")).toBe(false)
    expect(isFullWindowDetail("/settings/tables/abc")).toBe(false)
    expect(fullWindowDialogOf("/settings/tables/plan/abc")).toBeUndefined()
    expect(fullWindowDialogOf("/settings/tables/plan/[areaId]")).toBeUndefined()
  })
})

describe("a detail in a dialog over a full-window one (navigation/0014)", () => {
  it("opens an item's form and the full create form in a dialog over the catalog editor, nothing else", () => {
    const overEditor = { root: "/settings/items", width: 640 }
    expect(fullWindowDialogOf("/settings/items/abc")).toEqual(overEditor)
    expect(fullWindowDialogOf("/settings/items/new")).toEqual(overEditor)
    expect(fullWindowDialogOf("/settings/items/[catalogItemId]")).toEqual(
      overEditor
    )
    expect(fullWindowDialogOf("/settings/items")).toBeUndefined()
    expect(fullWindowDialogOf("/settings/items/index")).toBeUndefined()
    expect(fullWindowDialogOf("/settings/tables/abc")).toBeUndefined()
    expect(fullWindowDialogOf("/settings/items/abc/more")).toBeUndefined()
    expect(fullWindowDialogOf("/reservations/abc")).toBeUndefined()
  })
})

describe("the sales waiting for EET (eet/0028)", () => {
  it("draws them over the whole window and a payment in a dialog over them", () => {
    expect(isFullWindowDetail("/settings/eet/pending")).toBe(true)
    expect(isFullWindowDetail("/settings/eet")).toBe(false)
    expect(isFullWindowDetail("/settings/eet/log")).toBe(false)
    const overPending = { root: "/settings/eet/pending", width: 520 }
    expect(fullWindowDialogOf("/settings/eet/pending/abc")).toEqual(overPending)
    expect(fullWindowDialogOf("/settings/eet/pending/[paymentId]")).toEqual(
      overPending
    )
    expect(fullWindowDialogOf("/settings/eet/pending")).toBeUndefined()
    expect(fullWindowDialogOf("/settings/eet/pending/index")).toBeUndefined()
    expect(fullWindowDialogOf("/settings/eet/log/abc")).toBeUndefined()
  })
})

describe("Activity's and Accounting's tables beside a fixed-width detail (navigation/0020)", () => {
  it("keeps the detail of each list a fixed panel and halves the rest", () => {
    expect(detailPaneWidthOf("/activity")).toBe(460)
    expect(detailPaneWidthOf("/accounting")).toBe(440)
    expect(detailPaneWidthOf("/accounting/transactions")).toBe(420)
    expect(detailPaneWidthOf("/accounting/closings")).toBe(460)
    expect(detailPaneWidthOf("/settings")).toBeUndefined()
    expect(detailPaneWidthOf(undefined)).toBeUndefined()
  })
})
