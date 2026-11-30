import { describe, expect, test } from "vitest"
import { bookingBadge, reservationQuickActions } from "./reservation-status.ts"

describe("a booking's state on the day list", () => {
  test("offers one step by state, and none once it is over, rejected or canceled", () => {
    expect(
      reservationQuickActions({ approval: "pending", visit: "upcoming" })
    ).toEqual(["approve", "reject"])
    expect(
      reservationQuickActions({ approval: "approved", visit: "upcoming" })
    ).toEqual(["seat", "noShow"])
    expect(
      reservationQuickActions({ approval: "approved", visit: "seated" })
    ).toEqual(["complete"])
    expect(
      reservationQuickActions({ approval: "approved", visit: "completed" })
    ).toEqual([])
    expect(
      reservationQuickActions({ approval: "approved", visit: "noShow" })
    ).toEqual([])
    expect(
      reservationQuickActions({ approval: "rejected", visit: "upcoming" })
    ).toEqual([])
    expect(
      reservationQuickActions({ approval: "canceled", visit: "upcoming" })
    ).toEqual([])
  })

  test("shows its approval until it is approved, then its visit", () => {
    expect(bookingBadge({ approval: "pending", visit: "upcoming" })).toEqual({
      labelKey: "reservations.approval.pending",
      variant: "default",
    })
    expect(bookingBadge({ approval: "canceled", visit: "upcoming" })).toEqual({
      labelKey: "reservations.approval.canceled",
      variant: "destructive",
    })
    expect(bookingBadge({ approval: "approved", visit: "seated" })).toEqual({
      labelKey: "reservations.visit.seated",
      variant: "secondary",
    })
  })
})
