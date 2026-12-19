import type {
  Permission,
  RouteAccess,
} from "@payky/core/modules/access/access-types"

export type NativeRoutePath =
  | "/"
  | "/diagnostics"
  | "/error"
  | "/e2e/:action"
  | "/onboarding"
  | "/restore-account"
  | "/bill"
  | "/payment/tip"
  | "/payment/custom-tip"
  | "/payment/:paymentId"
  | "/activity"
  | "/activity/stats"
  | "/activity/bills/:billId"
  | "/activity/:paymentId"
  | "/activity/:paymentId/refund"
  | "/activity/:paymentId/refunds/:refundId"
  | "/accounting"
  | "/accounting/transactions"
  | "/accounting/closings"
  | "/accounting/documents/:documentId"
  | "/accounting/transactions/:transactionId"
  | "/accounting/closings/new"
  | "/accounting/closings/:closingId"
  | "/withdraw"
  | "/withdraw/new"
  | "/withdraw/:withdrawalId"
  | "/cashu-withdraw"
  | "/cashu-withdraw/new"
  | "/cashu-withdraw/:withdrawalId"
  | "/settings"
  | "/settings/debug-console"
  | "/settings/support"
  | "/settings/assistant"
  | "/settings/demo-data"
  | "/settings/donations"
  | "/settings/donations-invoice"
  | "/settings/about"
  | "/settings/about/terms"
  | "/settings/about/privacy"
  | "/settings/about/updates"
  | "/settings/language"
  | "/settings/theme"
  | "/settings/printer"
  | "/notifications"
  | "/settings/home-screen"
  | "/settings/profile"
  | "/settings/profile/identity"
  | "/settings/receipts"
  | "/settings/receipts/setup"
  | "/settings/receipts/footer"
  | "/settings/receipts/image"
  | "/settings/receipts/premises"
  | "/settings/tax-rates"
  | "/settings/general-items"
  | "/settings/tips"
  | "/settings/features"
  | "/website"
  | "/website/:connectionId"
  | "/settings/opening-hours"
  | "/settings/opening-hours/seasons/new"
  | "/settings/opening-hours/seasons/:seasonId"
  | "/settings/opening-hours/exceptions/new"
  | "/settings/opening-hours/exceptions/:exceptionId"
  | "/offers"
  | "/offers/:offerId"
  | "/reservations"
  | "/reservations/new"
  | "/reservations/:reservationId"
  | "/settings/document-numbering"
  | "/settings/items"
  | "/settings/items/new"
  | "/settings/items/:catalogItemId"
  | "/settings/tables"
  | "/settings/tables/new"
  | "/settings/tables/:tableId"
  | "/settings/tables/areas/new"
  | "/settings/tables/areas/:areaId"
  | "/settings/tables/plan/:areaId"
  | "/settings/accounts"
  | "/settings/accounts/open"
  | "/settings/eet"
  | "/settings/eet/advanced"
  | "/settings/eet/certificate"
  | "/settings/eet/certificate/other-device"
  | "/settings/eet/help"
  | "/settings/eet/help/:article"
  | "/settings/eet/log"
  | "/settings/eet/log/:attemptId"
  | "/settings/eet/pending"
  | "/settings/eet/pending/:paymentId"
  | "/settings/access"
  | "/settings/access/add-device"
  | "/settings/access/turn-on"
  | "/settings/access/change-pin"
  | "/settings/access/device/:id"
  | "/settings/security"
  | "/settings/security/backup"
  | "/settings/backends"
  | "/settings/evolu-export"
  | "/settings/payment-accounts"
  | "/settings/payment-accounts/iban"
  | "/settings/payment-accounts/iban/fio-plugin"
  | "/settings/payment-accounts/iban/moneta-plugin"
  | "/settings/payment-accounts/cashu"
  | "/settings/payment-accounts/cashu/mints"
  | "/settings/payment-accounts/cashu/payment-qr"
  | "/settings/payment-accounts/cashu/mints/new"
  | "/settings/payment-accounts/cashu/mints/:mint"
  | "/settings/payment-accounts/spark"
  | "/settings/payment-accounts/card-switchio"
  | "/settings/card-closure"
  | "/settings/card-closure/:closureId"
  | "/settings/payment-accounts/qerko-terminal"
  | "/settings/payment-accounts/qerko-payment"
  | "/settings/payment-accounts/lightning-address"
  | "/settings/payment-accounts/bitcoin"

/**
 * What each Expo Router path needs (access/0003); `route-access.test.ts`
 * keeps it in step with `app/`. `/` is the terminal home and needs `sell`
 * like web's `_terminal/` index (access/0002); `/diagnostics` is
 * owner-level until R03 replaces them. No route group exists yet; when one does, add the
 * "a `free` child under a gated group fails" check to the test (access/0003).
 */
export const routeAccess = {
  "/": "sell",
  "/diagnostics": "admin",
  // Like web's /onboarding, outside the gated `_terminal` layout: a fresh
  // account has no PIN yet.
  "/onboarding": "free",
  // Like web's /restore-account, a sibling of /onboarding outside `_terminal`.
  "/restore-account": "free",
  // Like web's `_terminal/bill` (access/0002: the bill is `sell`).
  "/bill": "sell",
  // Like web's `_terminal/payment/tip`, `payment/custom-tip` and
  // `payment_/$paymentId`; the static segments stay above the id.
  "/payment/tip": "sell",
  "/payment/custom-tip": "sell",
  "/payment/:paymentId": "sell",
  // Like web's `_terminal/activity` routes (access/0002: history is `activity`).
  "/activity": "activity",
  // The bill's static segment stays above `/activity/:paymentId`.
  "/activity/bills/:billId": "activity",
  "/activity/:paymentId": "activity",
  // Like web's `_terminal/activity_/$paymentId_/refund`: every refund starts
  // on this screen, so its route asks for `refund` (access/0002, 0003).
  // `/activity/bills/:billId` stays above it: a bill's static segment wins.
  "/activity/:paymentId/refund": "refund",
  // A recorded refund's detail is history, as its payment's (refund-detail);
  // its EET resend is gated as on the payment detail.
  "/activity/:paymentId/refunds/:refundId": "activity",
  // Like web's `_terminal/activity_/stats` (access/0012), Activity's second tab.
  "/activity/stats": "stats",
  // Finito only, no web route: Accounting, the owner's tab, everything under
  // it owner-only: the documents and a document, the account transactions
  // and one of them, the closings, a closing and the press with its preview.
  "/accounting": "admin",
  "/accounting/transactions": "admin",
  "/accounting/closings": "admin",
  "/accounting/documents/:documentId": "admin",
  "/accounting/transactions/:transactionId": "admin",
  "/accounting/closings/new": "admin",
  "/accounting/closings/:closingId": "admin",
  // Like web's Spark `withdrawals` routes (access/0002: owner-only).
  "/withdraw": "admin",
  "/withdraw/new": "admin",
  "/withdraw/:withdrawalId": "admin",
  // Like web's Cashu `withdrawals` routes: the same owner-only gate (access/0002).
  "/cashu-withdraw": "admin",
  "/cashu-withdraw/new": "admin",
  "/cashu-withdraw/:withdrawalId": "admin",
  // Like web's `_terminal/settings/` index: the menu is free, each destination has its own gate.
  "/settings": "free",
  // Like web's `_terminal/settings/assistant` (access/0002: `activity`); the screen itself needs the device's consent (ai/0004).
  "/settings/assistant": "activity",
  // Like web's `_terminal/settings/support` (access/0002: `settings`).
  "/settings/support": "settings",
  // Like web's `_terminal/settings/debug-console`: logs can name owners and relays, owner-only.
  "/settings/debug-console": "admin",
  // Like web's `_terminal/settings/demo-data`: creates an account, owner-only.
  "/settings/demo-data": "admin",
  // Like web's `_terminal/settings/donations*`: donating spends no shop money, free.
  "/settings/donations": "free",
  "/settings/donations-invoice": "free",
  // About exposes only public build metadata and links to no gated feature.
  "/settings/about": "free",
  // Terms are public text, like the web About child route.
  "/settings/about/terms": "free",
  // Like web's `_terminal/settings/about/privacy`: a device consent, free (access/0002).
  "/settings/about/privacy": "free",
  // Finito only: anyone checks for and installs an update; the channel
  // switch asks for the owner itself (ota/0004).
  "/settings/about/updates": "free",
  // Like web's `_terminal/settings/language`.
  "/settings/language": "free",
  // Like web's `_terminal/settings/theme`.
  "/settings/theme": "free",
  // Finito only, no web route: this device's own printer, free like the language and theme (receipt-printer/0001).
  "/settings/printer": "free",
  // Web's `_terminal/notifications`, a tab on native (navigation/0004): nothing to protect yet (access/0012).
  "/notifications": "free",
  // Web's `_terminal/settings/home-screen`, the modes home offers (navigation/0004; access/0002: `settings`).
  "/settings/home-screen": "settings",
  // Like web's `_terminal/settings/profile`: the public profile is owner-only (access/0002).
  "/settings/profile": "admin",
  // Finito only: the company's form under Business (business-identity/0006), owner-only as Business.
  "/settings/profile/identity": "admin",
  // Finito only: what the documents print (settings/0011), a setting like the
  // document numbering it leads to; switching documents on or off there asks for
  // the owner's permission on its own.
  "/settings/receipts": "settings",
  // Finito only: the wizard switching documents on (settings/0011), owner-only as the switch.
  "/settings/receipts/setup": "admin",
  // Finito only: the parts of the paper, each on a screen of its own reached from Receipts, the same gate (settings/0011).
  "/settings/receipts/footer": "settings",
  "/settings/receipts/image": "settings",
  "/settings/receipts/premises": "settings",
  // Like web's `_terminal/settings/tax-rates` (access/0002: `settings`).
  "/settings/tax-rates": "settings",
  // Finito only, no web route: the keypad tiles, reached from Settings › Sales (payment/0041), the same gate.
  "/settings/general-items": "settings",
  // Like web's `_terminal/settings/tips` (access/0002: `settings`).
  "/settings/tips": "settings",
  // Finito only, no web route: the account's feature switches (settings/0009), settings like the tips.
  "/settings/features": "settings",
  // Finito only, no web route: the business's connected sites, a tab once switched on (business-site/0009), a setting like the tips.
  "/website": "settings",
  // One connected site's form, beside the tab's list on a wide window: the same gate.
  "/website/:connectionId": "settings",
  // Finito only, no web route: the business's opening hours under Settings once switched on (opening-hours/0004), a setting like the tips.
  "/settings/opening-hours": "settings",
  "/settings/opening-hours/seasons/new": "settings",
  "/settings/opening-hours/seasons/:seasonId": "settings",
  "/settings/opening-hours/exceptions/new": "settings",
  "/settings/opening-hours/exceptions/:exceptionId": "settings",
  // Finito only, no web route: the business's offers (its menu), a tab once switched on; set up from the catalog's items, so `catalog` like them (access/0012).
  "/offers": "catalog",
  "/offers/:offerId": "catalog",
  // Finito only, no web route: table bookings, a tab once switched on; daily work at the tables, so `sell` like the bill (reservation/0003).
  "/reservations": "sell",
  "/reservations/new": "sell",
  "/reservations/:reservationId": "sell",
  // Finito only, no web route: this device's numbering code and the document number format (device/0001, tax-document/0026), reached from Receipts, a setting like the tips.
  "/settings/document-numbering": "settings",
  // Web's `_terminal/catalog/items`, under Settings on native (navigation/0004; access/0012: `catalog`).
  "/settings/items": "catalog",
  "/settings/items/new": "catalog",
  "/settings/items/:catalogItemId": "catalog",
  // Web's `_terminal/catalog/tables`, under Settings on native (navigation/0004; access/0012: `catalog`).
  "/settings/tables": "catalog",
  "/settings/tables/new": "catalog",
  "/settings/tables/:tableId": "catalog",
  // Finito only, no web route: the areas tables are grouped into (catalog/0013), set up beside the tables, so `catalog` like them.
  "/settings/tables/areas/new": "catalog",
  "/settings/tables/areas/:areaId": "catalog",
  // Finito only, no web route: an area's floor plan editor (catalog/0014), set up beside its tables, so `catalog` like them.
  "/settings/tables/plan/:areaId": "catalog",
  // Like web's `_terminal/settings/accounts`: switching and removing accounts is owner-only.
  "/settings/accounts": "admin",
  // Adds an account the user already has (onboarding/0011); owner-only like the accounts screen.
  "/settings/accounts/open": "admin",
  // Like web's `_terminal/settings/eet`: fiscal reporting is owner-only.
  "/settings/eet": "admin",
  // Finito only, no web route: the environment and the test messages web shows on its EET settings page, owner-only as that page.
  "/settings/eet/advanced": "admin",
  // Finito only, no web route: the certificate, picked here or sent from another device (eet/0016), owner-only as the EET settings it is stored into.
  "/settings/eet/certificate": "admin",
  "/settings/eet/certificate/other-device": "admin",
  // Finito only, no web route: the guidance through the tax administration's portal, reached from the EET settings and owner-only as they are.
  "/settings/eet/help": "admin",
  "/settings/eet/help/:article": "admin",
  // Finito only, no web route: every request sent to EET and one of them (eet/0017), owner-only as the EET settings they are reached from.
  "/settings/eet/log": "admin",
  "/settings/eet/log/:attemptId": "admin",
  // Finito only, no web route: the sales waiting for EET and one's payment (eet/0028), owner-only as the EET settings they are reached from.
  "/settings/eet/pending": "admin",
  "/settings/eet/pending/:paymentId": "admin",
  // Like web's `_terminal/settings/access`: the Devices section is owner-only (access/0002).
  "/settings/access": "admin",
  // Like web's `_terminal/settings/access_/add-device`: sends the account away, owner-only.
  "/settings/access/add-device": "admin",
  // Finito only: the turn-on wizard and the PIN change, each on its own screen (access/0015), owner-only as the Devices section.
  "/settings/access/turn-on": "admin",
  "/settings/access/change-pin": "admin",
  // Finito only: one device's role and permissions, owner-only as the list (access/0015).
  "/settings/access/device/:id": "admin",
  // Like web's `_terminal/settings/security`: the recovery phrase is owner-only.
  "/settings/security": "admin",
  // Like web's `_terminal/settings/backends`: the sync relays are owner-only.
  "/settings/backends": "admin",
  // Like web's `_terminal/settings/security_/backup`: the recovery phrase is owner-only.
  "/settings/security/backup": "admin",
  // Like web's `_terminal/settings/evolu-export`: owner-only, and the export asks again before serializing.
  "/settings/evolu-export": "admin",
  // Like web's `_terminal/settings/payment-accounts` (owner-only, access/0002).
  "/settings/payment-accounts": "admin",
  // Like web's `_terminal/settings/payment-accounts/iban` (owner-only).
  "/settings/payment-accounts/iban": "admin",
  // Like web's `_terminal/settings/payment-accounts/iban/fio-plugin` (owner-only).
  "/settings/payment-accounts/iban/fio-plugin": "admin",
  // Like web's `_terminal/settings/payment-accounts/iban/moneta-plugin` (owner-only).
  "/settings/payment-accounts/iban/moneta-plugin": "admin",
  // Like web's `_terminal/settings/payment-accounts/cashu` (access/0009).
  "/settings/payment-accounts/cashu": "admin",
  // Like web's `_terminal/settings/payment-accounts/cashu/mints` (access/0009).
  "/settings/payment-accounts/cashu/mints": "admin",
  // The wallet's QR choice (settings/0003), owner-only as the wallet itself.
  "/settings/payment-accounts/cashu/payment-qr": "admin",
  // Like web's `_terminal/settings/payment-accounts/cashu/mints/new` (access/0009).
  "/settings/payment-accounts/cashu/mints/new": "admin",
  // Like web's `_terminal/settings/payment-accounts/cashu/mints/$mint` (access/0009).
  "/settings/payment-accounts/cashu/mints/:mint": "admin",
  // Like web's `_terminal/settings/payment-accounts/spark` (owner-only).
  "/settings/payment-accounts/spark": "admin",
  // Like web's `_terminal/settings/payment-accounts/card-switchio` (owner-only).
  "/settings/payment-accounts/card-switchio": "admin",
  // Finito only, no web route: closing the terminal's batch is a shift lead's task (access/0011), so it is not under the owner-only payment methods.
  "/settings/card-closure": "confirm",
  // One closure of the history, under the same gate as the list (access/0011).
  "/settings/card-closure/:closureId": "confirm",
  // Like web's `_terminal/settings/payment-accounts/qerko-terminal` (owner-only).
  "/settings/payment-accounts/qerko-terminal": "admin",
  // Like web's `_terminal/settings/payment-accounts/qerko-payment` (owner-only).
  "/settings/payment-accounts/qerko-payment": "admin",
  // Like web's `_terminal/settings/payment-accounts/lightning-address` (owner-only).
  "/settings/payment-accounts/lightning-address": "admin",
  // Finito's one Bitcoin method over the three wallets above (settings/0002): the same owner-only gate.
  "/settings/payment-accounts/bitcoin": "admin",
  // Like web's /error: a deliberate crash with no gate in front of it.
  "/error": "free",
  // The e2e bridge (src/e2e); it only redirects home outside an e2e build.
  "/e2e/:action": "free",
} satisfies Record<NativeRoutePath, RouteAccess>

const table: Readonly<Record<string, RouteAccess>> = routeAccess

/** `/payment/:paymentId` matches `/payment/abc`: a `:param` is any one segment. */
const matchesPattern = (pattern: string, pathname: string): boolean => {
  const want = pattern.split("/")
  const got = pathname.split("/")
  return (
    want.length === got.length &&
    want.every((part, i) =>
      part.startsWith(":") ? got[i] !== "" : part === got[i]
    )
  )
}

/**
 * Fail closed: a path missing from the table needs the owner permission. An
 * exact entry wins over a `:param` pattern, as Expo Router ranks a static
 * route above a dynamic one (`/payment/tip` over `/payment/:paymentId`, `/accounting/closings/new` over `/accounting/closings/:closingId`).
 */
export const resolveRouteAccess = (pathname: string): RouteAccess =>
  table[pathname] ??
  Object.entries(table).find(([pattern]) =>
    matchesPattern(pattern, pathname)
  )?.[1] ??
  "admin"

export const requiredPermission = (pathname: string): Permission | null => {
  const access = resolveRouteAccess(pathname)
  return access === "free" ? null : access
}

/**
 * The routes outside web's `_terminal` layout, and native's own
 * `/diagnostics`: the only ones an account that is not onboarded stays on.
 */
const outsideTerminal: ReadonlyArray<NativeRoutePath> = [
  "/onboarding",
  "/restore-account",
  "/error",
  "/e2e/:action",
  "/diagnostics",
]

/**
 * Whether `pathname` belongs to the terminal, which web's `_terminal` layout
 * shows only to an onboarded account. An unknown path counts as one.
 */
export const isTerminalRoute = (pathname: string): boolean =>
  !outsideTerminal.some((pattern) => matchesPattern(pattern, pathname))
