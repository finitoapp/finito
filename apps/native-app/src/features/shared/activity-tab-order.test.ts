import { describe, expect, it } from "vitest"
import { menuTabTargets } from "../../core/menu-routes.ts"
import { activityTabOrder } from "./activity-tab-order.ts"

describe("Activity opens on Payments, Documents beside them (navigation/0020)", () => {
  it("draws Payments first, Documents second, and opens Activity on Payments", () => {
    expect(activityTabOrder.slice(0, 2)).toEqual(["payments", "documents"])
    expect(menuTabTargets.activity.href).toBe("/activity")
  })
})
