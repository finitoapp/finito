import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import {
  menuDetailRootOf,
  menuPositionOf,
  menuRootPaths,
  menuTabOrder,
  menuTabTargets,
  showsAccounting,
  visibleMenuTabs,
} from "./menu-routes.ts"
import { resolveRouteAccess } from "./route-access.ts"

const appDir = join(import.meta.dirname, "../../app")

/**
 * `app/x/index.tsx` is `/x`, `[id]` is `:id`, and a group such as `(tabs)`
 * adds nothing to the path, as in `route-access.test.ts`.
 */
const routePaths = (readdirSync(appDir, { recursive: true }) as string[])
  .filter(
    (file) =>
      file.endsWith(".tsx") &&
      !file.split("/").some((part) => part.startsWith("+")) &&
      !file.endsWith("_layout.tsx")
  )
  .map(
    (file) =>
      `/${file
        .replace(/\.tsx$/, "")
        .replace(/\([^/]+\)\//g, "")
        .replace(/(^|\/)index$/, "")
        .replace(/\[(\w+)\]/g, ":$1")}`.replace(/\/$/u, "") || "/"
  )

/** The route files under `app/(menu)`, the menu's tabs navigator, as paths. */
const menuGroupPaths = (
  readdirSync(join(appDir, "(menu)"), { recursive: true }) as string[]
)
  .filter((file) => file.endsWith(".tsx") && !file.endsWith("_layout.tsx"))
  .map(
    (file) =>
      `/${file
        .replace(/\.tsx$/, "")
        .replace(/\([^/]+\)\//g, "")
        .replace(/(^|\/)index$/, "")}`.replace(/\/$/u, "") || "/"
  )

const menuLayoutSource = readFileSync(
  join(appDir, "(menu)/_layout.tsx"),
  "utf8"
)

const placed = Object.fromEntries(
  routePaths.map((path) => [path, menuPositionOf(path)?.tab ?? null])
)

describe("menu section (navigation/0001)", () => {
  it("draws the tabs in web's order, after the terminal", () => {
    expect(visibleMenuTabs({})).toEqual([
      "terminal",
      "activity",
      "notifications",
      "settings",
    ])
  })

  it("opens each tab on one of its root screens, which needs the permission the table names", () => {
    const mismatches = menuTabOrder.filter((tab) => {
      const { href, permission } = menuTabTargets[tab]
      const position = menuPositionOf(href)
      return (
        position?.tab !== tab ||
        !position.root ||
        resolveRouteAccess(href) !== permission
      )
    })
    expect(mismatches).toEqual([])
  })

  it("has a route file for every root screen", () => {
    const paths = new Set(routePaths)
    expect([...menuRootPaths].filter((path) => !paths.has(path))).toEqual([])
  })

  it("puts every route of the section in its tab and leaves the rest out", () => {
    expect(placed["/activity/:paymentId"]).toBe("activity")
    expect(placed["/activity/:paymentId/refund"]).toBe("activity")
    expect(placed["/activity/:paymentId/refunds/:refundId"]).toBe("activity")
    expect(placed["/settings/items/:catalogItemId"]).toBe("settings")
    expect(placed["/settings/language"]).toBe("settings")
    expect(placed["/withdraw/new"]).toBe("settings")
    expect(placed["/activity/stats"]).toBe("activity")
    expect(placed["/onboarding"]).toBeNull()
    expect(placed["/settings/accounts/open"]).toBe("settings")
    expect(placed["/e2e/:action"]).toBeNull()
  })

  it("marks only the roots, with or without a trailing slash", () => {
    expect(menuPositionOf("/settings")).toEqual({ tab: "settings", root: true })
    expect(menuPositionOf("/settings/")).toEqual({
      tab: "settings",
      root: true,
    })
    expect(menuPositionOf("/settings/language")).toEqual({
      tab: "settings",
      root: false,
    })
    expect(menuPositionOf("/catalog")).toBeUndefined()
    expect(menuPositionOf("/activity/stats")).toEqual({
      tab: "activity",
      root: true,
    })
    expect(menuPositionOf("/activityx")).toBeUndefined()
  })
})

describe("the terminal, home's modes, notifications and nesting (navigation/0004)", () => {
  it("gives the terminal its own tab, with home, the bill and the payment steps", () => {
    expect(placed["/"]).toBe("terminal")
    expect(placed["/bill"]).toBe("terminal")
    expect(placed["/payment/:paymentId"]).toBe("terminal")
    expect(placed["/payment/tip"]).toBe("terminal")
    expect(menuPositionOf("/")).toEqual({ tab: "terminal", root: true })
    expect(menuPositionOf("/bill")).toEqual({ tab: "terminal", root: false })
  })

  it("keeps the tables grid a mode of home, with no Sales tab or route", () => {
    expect(routePaths.filter((path) => path.startsWith("/catalog"))).toEqual([])
    expect(
      [...menuRootPaths].filter((path) => path.startsWith("/catalog"))
    ).toEqual([])
  })

  it("sets up items, tables and home's modes under Settings", () => {
    expect(placed["/settings/items"]).toBe("settings")
    expect(placed["/settings/items/new"]).toBe("settings")
    expect(placed["/settings/tables/:tableId"]).toBe("settings")
    expect(placed["/settings/home-screen"]).toBe("settings")
    expect(routePaths.some((path) => path.includes("categories"))).toBe(false)
  })

  it("gives notifications a tab of their own, which anyone can open", () => {
    expect(menuTabTargets.notifications).toEqual({
      href: "/notifications",
      permission: "free",
    })
    expect(menuPositionOf("/notifications")).toEqual({
      tab: "notifications",
      root: true,
    })
    expect(routePaths).not.toContain("/settings/notifications")
  })

  it("nests a detail under the longest root above it, or its tab's root", () => {
    expect(menuDetailRootOf("/settings/language")).toBe("/settings")
    expect(menuDetailRootOf("/settings/payment-accounts/spark")).toBe(
      "/settings"
    )
    expect(menuDetailRootOf("/withdraw/new")).toBe("/settings")
    expect(menuDetailRootOf("/activity/abc")).toBe("/activity")
    // The refund screen takes the payment's place beside the list (refund-flow).
    expect(menuDetailRootOf("/activity/abc/refund")).toBe("/activity")
    // So does a refund's detail (refund-detail), the list staying beside it.
    expect(menuDetailRootOf("/activity/abc/refunds/def")).toBe("/activity")
    expect(menuDetailRootOf("/activity/bills/abc")).toBe("/activity")
    expect(menuDetailRootOf("/accounting/closings/abc")).toBe(
      "/accounting/closings"
    )
    expect(menuDetailRootOf("/accounting/closings/new")).toBe(
      "/accounting/closings"
    )
    expect(menuDetailRootOf("/settings/items/new")).toBe("/settings")
    expect(menuDetailRootOf("/settings/tables/abc/")).toBe("/settings")
    expect(menuDetailRootOf("/settings/card-closure")).toBe("/settings")
    expect(menuDetailRootOf("/settings/card-closure/abc")).toBe("/settings")
  })

  it("nests nothing under a root screen, the terminal, the bill or outside the tabs", () => {
    expect(menuDetailRootOf("/settings")).toBeUndefined()
    expect(menuDetailRootOf("/activity/stats")).toBeUndefined()
    expect(menuDetailRootOf("/")).toBeUndefined()
    expect(menuDetailRootOf("/bill")).toBeUndefined()
    expect(menuDetailRootOf("/payment/abc")).toBeUndefined()
    expect(menuDetailRootOf("/onboarding")).toBeUndefined()
  })
})

describe("Activity for the day, Accounting for the month", () => {
  it("keeps Sales and Statistics in Activity, a bill's detail beside Sales", () => {
    expect(menuPositionOf("/activity")).toEqual({ tab: "activity", root: true })
    expect(menuPositionOf("/activity/stats")).toEqual({
      tab: "activity",
      root: true,
    })
    expect(placed["/activity/bills/:billId"]).toBe("activity")
    expect(menuDetailRootOf("/activity/bills/abc")).toBe("/activity")
    expect(routePaths).not.toContain("/activity/bills")
  })

  it("makes Accounting an owner's tab after Activity, its documents, transactions and closings its roots", () => {
    expect(menuTabTargets.accounting).toEqual({
      href: "/accounting",
      permission: "admin",
    })
    expect(menuTabOrder.indexOf("accounting")).toBe(
      menuTabOrder.indexOf("activity") + 1
    )
    for (const root of [
      "/accounting",
      "/accounting/transactions",
      "/accounting/closings",
    ])
      expect(menuPositionOf(root)).toEqual({ tab: "accounting", root: true })
    expect(menuDetailRootOf("/accounting/documents/abc")).toBe("/accounting")
    expect(menuDetailRootOf("/accounting/transactions/abc")).toBe(
      "/accounting/transactions"
    )
    expect(
      routePaths.filter((path) =>
        /^\/activity\/(documents|transactions|closings)/u.test(path)
      )
    ).toEqual([])
  })

  it("shows Accounting only to the owner of a business with something to account for", () => {
    const nothing = {
      admin: true,
      issuesDocuments: false,
      hasTransactions: false,
      hasClosings: false,
      hasDocuments: false,
    }
    expect(showsAccounting(nothing)).toBe(false)
    expect(showsAccounting({ ...nothing, issuesDocuments: true })).toBe(true)
    expect(showsAccounting({ ...nothing, hasTransactions: true })).toBe(true)
    expect(showsAccounting({ ...nothing, hasClosings: true })).toBe(true)
    // Documents issued before they were switched off still need accounting.
    expect(showsAccounting({ ...nothing, hasDocuments: true })).toBe(true)
    expect(
      showsAccounting({
        admin: false,
        issuesDocuments: true,
        hasTransactions: true,
        hasClosings: true,
        hasDocuments: true,
      })
    ).toBe(false)
    expect(visibleMenuTabs({}, true)).toEqual([
      "terminal",
      "activity",
      "accounting",
      "notifications",
      "settings",
    ])
    expect(visibleMenuTabs({})).not.toContain("accounting")
  })
})

describe("the website's tab (navigation/0007)", () => {
  it("draws Website between Activity and Notifications only while it is switched on", () => {
    expect(visibleMenuTabs({ websiteEnabled: true })).toEqual([
      "terminal",
      "activity",
      "website",
      "notifications",
      "settings",
    ])
    expect(visibleMenuTabs({ websiteEnabled: false })).not.toContain("website")
  })

  it("makes /website the root of its tab, with its details beside it", () => {
    expect(menuTabTargets.website).toEqual({
      href: "/website",
      permission: "settings",
    })
    expect(placed["/website"]).toBe("website")
    expect(placed["/website/:connectionId"]).toBe("website")
    expect(menuPositionOf("/website")).toEqual({ tab: "website", root: true })
    expect(menuPositionOf("/website/x")).toEqual({
      tab: "website",
      root: false,
    })
    expect(menuDetailRootOf("/website/x")).toBe("/website")
    expect(resolveRouteAccess("/website/x")).toBe("settings")
    expect(routePaths).not.toContain("/settings/website")
  })
})

describe("the offers' tab", () => {
  it("draws Offers after Website only while it is switched on, each by its own switch", () => {
    expect(visibleMenuTabs({ offerEnabled: true })).toEqual([
      "terminal",
      "activity",
      "offers",
      "notifications",
      "settings",
    ])
    expect(
      visibleMenuTabs({ websiteEnabled: true, offerEnabled: true })
    ).toEqual([
      "terminal",
      "activity",
      "website",
      "offers",
      "notifications",
      "settings",
    ])
    expect(
      visibleMenuTabs({ websiteEnabled: true, offerEnabled: false })
    ).not.toContain("offers")
  })

  it("makes /offers the root of its tab under the catalog permission, an offer beside it", () => {
    expect(menuTabTargets.offers).toEqual({
      href: "/offers",
      permission: "catalog",
    })
    expect(placed["/offers"]).toBe("offers")
    expect(placed["/offers/:offerId"]).toBe("offers")
    expect(menuPositionOf("/offers")).toEqual({ tab: "offers", root: true })
    expect(menuPositionOf("/offers/abc")).toEqual({
      tab: "offers",
      root: false,
    })
    expect(menuDetailRootOf("/offers/abc")).toBe("/offers")
    expect(resolveRouteAccess("/offers/abc")).toBe("catalog")
  })
})

describe("the reservations' tab (navigation/0009)", () => {
  it("draws Reservations after Activity only while it is switched on, before Website and Offers", () => {
    expect(visibleMenuTabs({ reservationEnabled: true })).toEqual([
      "terminal",
      "activity",
      "reservations",
      "notifications",
      "settings",
    ])
    expect(
      visibleMenuTabs({
        reservationEnabled: true,
        websiteEnabled: true,
        offerEnabled: true,
      })
    ).toEqual([
      "terminal",
      "activity",
      "reservations",
      "website",
      "offers",
      "notifications",
      "settings",
    ])
    expect(
      visibleMenuTabs({ reservationEnabled: false, websiteEnabled: true })
    ).not.toContain("reservations")
  })

  it("makes /reservations the root of its tab under the sell permission, a reservation beside it", () => {
    expect(menuTabTargets.reservations).toEqual({
      href: "/reservations",
      permission: "sell",
    })
    expect(placed["/reservations"]).toBe("reservations")
    expect(placed["/reservations/new"]).toBe("reservations")
    expect(placed["/reservations/:reservationId"]).toBe("reservations")
    expect(menuPositionOf("/reservations")).toEqual({
      tab: "reservations",
      root: true,
    })
    expect(menuDetailRootOf("/reservations/abc")).toBe("/reservations")
    expect(menuDetailRootOf("/reservations/new")).toBe("/reservations")
    expect(resolveRouteAccess("/reservations/new")).toBe("sell")
    expect(resolveRouteAccess("/reservations/abc")).toBe("sell")
  })
})

describe("the tabs' root screens stay mounted (navigation/0006)", () => {
  it("keeps every root screen in the menu's tabs navigator and nothing else", () => {
    expect([...menuGroupPaths].sort()).toEqual([...menuRootPaths].sort())
  })

  it("orders the navigator's screens as the tabs, home first, where Back returns", () => {
    const screens = [
      ...menuLayoutSource.matchAll(/<Tabs\.Screen name="([^"]+)"/g),
    ]
      .map((match) => match[1])
      .map((name) =>
        `/${name?.replace(/\([^/]+\)$/u, "").replace(/^index$/u, "")}`.replace(
          /(.)\/$/u,
          "$1"
        )
      )
    expect(screens).toEqual(menuTabOrder.map((tab) => menuTabTargets[tab].href))
    expect(menuLayoutSource).toContain('backBehavior="firstRoute"')
  })

  it("hides a tab under React's Activity and switches tabs without a transition", () => {
    expect(menuLayoutSource).toMatch(/^\s+activityEnabled$/mu)
    expect(menuLayoutSource).toContain('animation: "none"')
    expect(menuLayoutSource).not.toMatch(/lazy: false/u)
  })

  it("builds every tab again with the app Evolu client", () => {
    expect(menuLayoutSource).toContain("useAtomValue(evoluCounterAtom)")
    expect(menuLayoutSource).toContain("<Fragment key={accountVersion}>")
    expect(menuLayoutSource).toContain("screenLayout={screenLayout}")
  })
})
