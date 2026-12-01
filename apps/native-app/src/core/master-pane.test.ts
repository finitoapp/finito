import { describe, expect, it } from "vitest"
import { dialogDetailWidthOf, hrefPath, isDetailOf } from "./master-pane.ts"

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
