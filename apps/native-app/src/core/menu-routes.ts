import type { RouteAccess } from "@payky/core/modules/access/access-types"
import type { FeatureToggle } from "@payky/core/modules/app-settings/app-settings-types"

/**
 * A tab of the rail and the bar (navigation/0001, navigation/0004): the
 * terminal, then the menu section's Activity, Accounting, Reservations,
 * Website, Offers, Notifications and Settings. The terminal is the rail's first entry on a
 * wide window and the bar's Home on a phone, where its root screen keeps the
 * hamburger instead of the bar. The tables grid is a mode of home, not a
 * tab. Reservations, Website and Offers show only while the account's
 * switch for each is on (navigation/0007, navigation/0009), Accounting only
 * to the owner of a business with something to account for
 * (`showsAccounting`, `visibleMenuTabs`).
 */
export type MenuTab =
  | "terminal"
  | "activity"
  | "accounting"
  | "reservations"
  | "website"
  | "offers"
  | "notifications"
  | "settings"

/**
 * Each tab's root screen, the one it opens on, and the permission that
 * screen needs, in the order the bar and the sidebar draw them. Web routes
 * declare `staticData.menu`; Expo Router has no per-route data, so the tab
 * a path belongs to comes from `menuTabPrefixes`. Notifications protect
 * nothing yet (access/0012); items and tables are set up under Settings
 * (navigation/0004); Reservations need `sell`, as the tables they seat
 * guests at (reservation/0003); Accounting, the documents and the account
 * transactions, is the owner's (`admin`); Website needs the settings
 * permission its screen had under Settings (business-site/0009), and Offers the catalog
 * one, as the items they are copied from (access/0012).
 */
export const menuTabTargets = {
  terminal: { href: "/", permission: "sell" },
  activity: { href: "/activity", permission: "activity" },
  accounting: { href: "/accounting", permission: "admin" },
  reservations: { href: "/reservations", permission: "sell" },
  website: { href: "/website", permission: "settings" },
  offers: { href: "/offers", permission: "catalog" },
  notifications: { href: "/notifications", permission: "free" },
  settings: { href: "/settings", permission: "free" },
} as const satisfies Record<
  MenuTab,
  { readonly href: string; readonly permission: RouteAccess }
>

export const menuTabOrder = Object.keys(
  menuTabTargets
) as ReadonlyArray<MenuTab>

/** The tabs a switch of the account's (settings/0009) adds to the others. */
const menuTabFeatures: Partial<Record<MenuTab, FeatureToggle>> = {
  reservations: "reservationEnabled",
  website: "websiteEnabled",
  offers: "offerEnabled",
}

/**
 * Whether the menu shows Accounting: only to a device whose access allows
 * `admin`, a staff device never seeing the entry, and only for a business
 * with something to account for, one that issues documents, has an account
 * with transactions or has issued a document before,
 * even with documents switched off since.
 */
export const showsAccounting = ({
  admin,
  issuesDocuments,
  hasTransactions,
  hasDocuments,
}: {
  readonly admin: boolean
  readonly issuesDocuments: boolean
  readonly hasTransactions: boolean
  readonly hasDocuments: boolean
}): boolean => admin && (issuesDocuments || hasTransactions || hasDocuments)

/**
 * The tabs the bar and the rail draw: every tab but the switched ones,
 * Reservations, Website and Offers, each of which joins them while the
 * account's switch for it is on (navigation/0007), and Accounting, which
 * joins them while `accounting` is (`showsAccounting`).
 */
export const visibleMenuTabs = (
  enabled: Readonly<Partial<Record<FeatureToggle, boolean>>>,
  accounting = false
): ReadonlyArray<MenuTab> =>
  menuTabOrder.filter((tab) => {
    if (tab === "accounting") return accounting
    const feature = menuTabFeatures[tab]
    return feature === undefined || enabled[feature] === true
  })

/**
 * The paths each tab owns. The terminal owns home, the bill (opened from
 * home's tables grid or by a scan there) and the payment steps; settings
 * also owns the withdrawal screens, which web keeps under
 * `/settings/payment-accounts/*` and native at the top. `/` matches itself
 * alone, the other prefixes their subtree too.
 */
const menuTabPrefixes = {
  terminal: ["/", "/payment", "/bill"],
  activity: ["/activity"],
  accounting: ["/accounting"],
  reservations: ["/reservations"],
  website: ["/website"],
  offers: ["/offers"],
  notifications: ["/notifications"],
  settings: ["/settings", "/withdraw", "/cashu-withdraw"],
} as const satisfies Record<MenuTab, ReadonlyArray<string>>

/**
 * The screens that draw the phone's bottom bar, with its Home, and no Back.
 * Home itself is a root too, for the rail: on a phone it keeps the
 * hamburger instead of the bar.
 */
export const menuRootPaths: ReadonlySet<string> = new Set([
  "/",
  "/activity",
  "/activity/stats",
  "/accounting",
  "/accounting/transactions",
  "/reservations",
  "/website",
  "/offers",
  "/notifications",
  "/settings",
])

/**
 * The roots of a pane that are no tab's root: a detail screen that a wide
 * window draws beside its own details, the sales for EET (eet/0033).
 */
const nestedPaneRoots: ReadonlyArray<string> = ["/settings/eet/sales"]

export interface MenuPosition {
  readonly tab: MenuTab
  readonly root: boolean
}

const normalizePath = (pathname: string): string =>
  pathname.length > 1 ? pathname.replace(/\/+$/u, "") : pathname

const underPrefix = (path: string, prefix: string): boolean =>
  prefix === "/"
    ? path === "/"
    : path === prefix || path.startsWith(`${prefix}/`)

/** Where `pathname` sits in the tabs; `undefined` outside them (onboarding, pairing). */
export const menuPositionOf = (pathname: string): MenuPosition | undefined => {
  const path = normalizePath(pathname)
  const tab = menuTabOrder.find((candidate) =>
    menuTabPrefixes[candidate].some((prefix) => underPrefix(path, prefix))
  )
  return tab === undefined ? undefined : { tab, root: menuRootPaths.has(path) }
}

/**
 * The root screen a detail screen nests under on a wide window
 * (navigation/0002): the longest root of its tab above it
 * (`/accounting/transactions` for a transaction), or of `nestedPaneRoots`, or the tab's own root when none is
 * (`/activity` for a bill's detail, `/settings` for an item's form or a
 * withdrawal). `undefined` for a root screen itself,
 * for the terminal's payment steps and for the bill, which take the whole
 * width.
 */
export const menuDetailRootOf = (pathname: string): string | undefined => {
  const path = normalizePath(pathname)
  const position = menuPositionOf(path)
  if (
    position === undefined ||
    position.root ||
    position.tab === "terminal" ||
    path === "/bill"
  )
    return undefined
  const above = [...menuRootPaths, ...nestedPaneRoots]
    .filter((root) => root !== "/" && path.startsWith(`${root}/`))
    .sort((a, b) => b.length - a.length)
  return above[0] ?? menuTabTargets[position.tab].href
}
