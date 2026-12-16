import type { Href } from "expo-router"
import { createContext, useContext, useLayoutEffect } from "react"

/**
 * The root screen a wide window draws beside a detail screen
 * (navigation/0002), as Linky's desktop split view: the root layout
 * renders that root's page a second time, left of the stack, under this
 * context carrying its path. A list rendered there marks the row the
 * detail belongs to, opens another detail in place of the current one
 * (`useOpenDetail`), and leaves hardware scans to the screen on the right.
 * `null` everywhere else, the stack included.
 */
export const MasterPaneContext = createContext<string | null>(null)

/** The root path of the master pane this renders in, or `null` outside one. */
export const useMasterPane = (): string | null => useContext(MasterPaneContext)

/**
 * The dialog a detail is drawn in over its root (navigation/0011), for the
 * screens inside it: `close` dismisses it to the root, the focused screen
 * reports its height, which the dialog takes up to the window's, and a
 * screen laid out wider than the root's dialog widens it (`setWidth`,
 * through `useDetailDialogWidth`). `null` outside one.
 */
export interface DetailDialog {
  readonly close: () => void
  readonly reportHeight: (height: number) => void
  readonly setWidth: (width: number | null) => void
}

export const DetailDialogContext = createContext<DetailDialog | null>(null)

/**
 * Whether this screen is drawn in a panel beside its root's table, a card
 * with the detail on its fill (`detailPaneWidths`, navigation/0020): the
 * screen then draws on the card's fill and its footer under a rule.
 */
export const DetailPanelContext = createContext(false)

/** Whether this screen is drawn in a panel beside its root's table. */
export const useDetailPanel = (): boolean => useContext(DetailPanelContext)

/** The dialog around this screen, or `null` outside one. */
export const useDetailDialog = (): DetailDialog | null =>
  useContext(DetailDialogContext)

/**
 * Draws the dialog around this screen `width` wide while the screen is
 * mounted, before it is measured or shown; `null`, or outside a dialog,
 * changes nothing.
 */
export const useDetailDialogWidth = (width: number | null): void => {
  const dialog = useDetailDialog()
  useLayoutEffect(() => {
    if (dialog === null || width === null) return
    dialog.setWidth(width)
    return () => dialog.setWidth(null)
  }, [dialog, width])
}

/**
 * The path an expo-router `Href` leads to, its search left out: a string
 * as is, an object with its `[param]` segments filled in.
 */
export const hrefPath = (href: Href): string => {
  if (typeof href === "string") return href.split("?")[0] ?? href
  const params: Record<string, unknown> = href.params ?? {}
  return Object.entries(params).reduce(
    (path, [name, value]) => path.replace(`[${name}]`, String(value)),
    href.pathname
  )
}

/** Whether the screen at `pathname` is `href` or one of its descendants. */
export const isDetailOf = (pathname: string, href: Href): boolean => {
  const target = hrefPath(href)
  return pathname === target || pathname.startsWith(`${target}/`)
}

/**
 * The roots whose detail opens on a wide window in a dialog over them
 * (navigation/0011), a card of this width under a scrim, instead of beside
 * them in web's column halved (navigation/0002): the root keeps the whole
 * window and its own wide layout under the dialog, and the detail is still
 * its own route, so a link, Back and a phone, where it is a screen of its
 * own, work as for any detail.
 */
export const dialogDetailWidths = { "/reservations": 480 } as const

const dialogDetailWidthByRoot: Readonly<Record<string, number | undefined>> =
  dialogDetailWidths

/** The dialog a detail of `root` opens in, or `undefined` for a halved column. */
export const dialogDetailWidthOf = (
  root: string | undefined
): number | undefined =>
  root === undefined ? undefined : dialogDetailWidthByRoot[root]

/**
 * The roots whose master pane keeps a fixed width on a wide window, with
 * the detail beside it taking the rest of the window, on the web too past
 * the two-pane column (navigation/0013): an offer's editor needs the room
 * for its catalog beside its lines, and the list of offers only needs to
 * be read. Every other root shares a halved column with its detail
 * (navigation/0002).
 */
export const masterPaneWidths = { "/offers": 300 } as const

const masterPaneWidthByRoot: Readonly<Record<string, number | undefined>> =
  masterPaneWidths

/** The fixed width of `root`'s master pane, or `undefined` for a halved column. */
export const masterPaneWidthOf = (
  root: string | undefined
): number | undefined =>
  root === undefined ? undefined : masterPaneWidthByRoot[root]

/**
 * The roots whose detail keeps a fixed width on a wide window, the root
 * taking the rest of the window beside it, past web's two-pane column
 * (navigation/0020): Activity's lists are tables whose columns need the
 * room, and a payment's, a document's or a movement's detail reads as a
 * panel beside them.
 */
export const detailPaneWidths = {
  "/activity": 460,
  "/activity/bills": 460,
  "/activity/documents": 440,
  "/activity/transactions": 420,
  "/activity/closings": 460,
} as const

const detailPaneWidthByRoot: Readonly<Record<string, number | undefined>> =
  detailPaneWidths

/** The fixed width of the detail beside `root`, or `undefined` for a halved column. */
export const detailPaneWidthOf = (
  root: string | undefined
): number | undefined =>
  root === undefined ? undefined : detailPaneWidthByRoot[root]

/**
 * The details a wide window draws over the whole window beside the rail,
 * with no root beside them (navigation/0014): the catalog editor sets up
 * every category and item in one table, and the settings list beside it
 * would take the room its columns need; an area's plan editor draws the
 * room between its palette and its inspector (navigation/0015). Their own
 * details open in a dialog over them (`fullWindowDialogWidths`). A route's
 * `[param]` segment matches any one segment.
 */
export const fullWindowDetails: ReadonlySet<string> = new Set([
  "/settings/items",
  "/settings/tables/plan/[areaId]",
])

const matchesRoute = (route: string, path: string): boolean => {
  const want = route.split("/")
  const got = path.split("/")
  return (
    want.length === got.length &&
    want.every((part, index) =>
      /^\[[^\]]+\]$/u.test(part) ? got[index] !== "" : part === got[index]
    )
  )
}

/** Whether the screen at `pathname` takes the whole window beside the rail. */
export const isFullWindowDetail = (pathname: string): boolean => {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/u, "") : pathname
  return [...fullWindowDetails].some((route) => matchesRoute(route, path))
}

/**
 * The screens one level under a full-window detail that a wide window draws
 * in a dialog of this width over it (navigation/0014), as a reservation over
 * the day (navigation/0011): an item's form and the full create form over
 * the catalog editor. The stack presents them as transparent modals, so the
 * editor stays mounted and drawn under the scrim, its queued rows and
 * scroll kept, and nothing removes it to ask about them; each is still its
 * own route, a screen of its own on a phone. Keyed by the screen under them.
 */
export const fullWindowDialogWidths = { "/settings/items": 640 } as const

const fullWindowDialogWidthByDetail: Readonly<
  Record<string, number | undefined>
> = fullWindowDialogWidths

/**
 * The dialog `pathname` opens in over its full-window parent, `undefined`
 * for any other screen; a route's name works too
 * (`/settings/items/[catalogItemId]`, and `/settings/items/index` for the
 * editor itself).
 */
export const fullWindowDialogOf = (
  pathname: string
): { readonly root: string; readonly width: number } | undefined => {
  const path = pathname.replace(/\/+$/u, "").replace(/\/index$/u, "")
  const root = path.slice(0, path.lastIndexOf("/"))
  const width = fullWindowDialogWidthByDetail[root]
  return width === undefined || root === "" ? undefined : { root, width }
}
