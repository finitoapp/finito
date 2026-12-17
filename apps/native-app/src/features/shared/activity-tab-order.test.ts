import { describe, expect, it } from "vitest"
import { menuTabTargets } from "../../core/menu-routes.ts"
import { accountingTabOrder, activityTabOrder } from "./activity-tab-order.ts"

describe("Activity for the day, Accounting for the month", () => {
  it("draws Sales and Statistics in Activity, opening on Sales", () => {
    expect(activityTabOrder).toEqual(["sales", "stats"])
    expect(menuTabTargets.activity.href).toBe("/activity")
  })

  it("draws Documents, Transactions and Closings in Accounting, opening on Documents", () => {
    expect(accountingTabOrder).toEqual([
      "documents",
      "transactions",
      "closings",
    ])
    expect(menuTabTargets.accounting.href).toBe("/accounting")
  })
})
