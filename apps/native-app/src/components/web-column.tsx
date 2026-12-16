import { usePathname } from "expo-router"
import { createContext, type ReactNode, useContext } from "react"
import { Platform, useWindowDimensions, type ViewStyle } from "react-native"
import { View } from "tamagui"
import { maxWidth } from "../theme/tokens.ts"

/** Web's `lg` breakpoint, from which home and the bill use the window's width. */
export const WIDE_WINDOW_PX = 1024

/** Web's `2xl` breakpoint, from which the bill's summary panel widens. */
const EXTRA_WIDE_WINDOW_PX = 1536

/**
 * Whether the window is at least web's `lg` wide. From this width the bill
 * draws web's large-monitor layout (the summary in a side panel), on the web
 * and on a wide Android tablet alike.
 */
export function useWideWindow(): boolean {
  return useWindowDimensions().width >= WIDE_WINDOW_PX
}

/**
 * The width of the bill's summary panel on a wide window, as web's
 * `lg:w-100 2xl:w-120`: 400, or 480 from web's `2xl`.
 */
export function useBillSummaryPanelWidth(): number {
  return useWindowDimensions().width >= EXTRA_WIDE_WINDOW_PX ? 480 : 400
}

/** The empty width on each side of the column; 0 on native and at full width. */
const GutterContext = createContext(0)

/** The space between a wide window's master pane and the detail beside it. */
export const paneGap = 24

/**
 * The screens that take a wide window's whole width: home and the bill, as
 * web's `lg:max-w-none`, and the reservations' day, whose timeline and side
 * column need the room (`reservations-page.tsx`).
 */
const fullWidthPaths: ReadonlySet<string> = new Set([
  "/",
  "/bill",
  "/reservations",
  // Activity's lists, tables on a wide window (navigation/0020).
  "/activity",
  "/activity/bills",
  "/activity/documents",
  "/activity/transactions",
  "/activity/closings",
  "/activity/stats",
])

/**
 * On web, the screens in a centered column as web-app's `PhoneViewport`
 * (`max-w-xl`), except the `fullWidthPaths` on a wide window, as the
 * `lg:max-w-none` of their routes there; home's keypad and onboarding narrow
 * themselves as on web. Native screens take the device's width. Beside the
 * menu's sidebar the column centres in what the sidebar leaves. With
 * `panes` (a root screen beside its detail, navigation/0002) the column is
 * two of them, and each pane scrolls within itself, so no gutter, unless
 * `fullWidth` spreads them over the window (a detail in a dialog over its
 * root, navigation/0011, or beside a root of fixed width, navigation/0013).
 */
export function WebColumn({
  children,
  reservedWidth = 0,
  panes = false,
  fullWidth: spread = false,
}: {
  readonly children: ReactNode
  /** Window width beside the column taken by something else, the menu's sidebar. */
  readonly reservedWidth?: number
  /** Two screens side by side: twice the column, no gutters. */
  readonly panes?: boolean
  /** The window's whole width, whatever the route (`dialogDetailWidths`, `masterPaneWidths`, `fullWindowDetails`). */
  readonly fullWidth?: boolean
}) {
  const pathname = usePathname()
  const windowWidth = useWindowDimensions().width
  if (Platform.OS !== "web") return children
  const fullWidth =
    spread || (windowWidth >= WIDE_WINDOW_PX && fullWidthPaths.has(pathname))
  const columnWidth = panes ? 2 * maxWidth.xl + paneGap : maxWidth.xl
  const gutter =
    fullWidth || panes
      ? 0
      : Math.max(0, (windowWidth - reservedWidth - columnWidth) / 2)
  return (
    <View flex={1} bg="background">
      <View
        flex={1}
        w="100%"
        self="center"
        maxW={fullWidth ? undefined : columnWidth}
      >
        <GutterContext value={gutter}>{children}</GutterContext>
      </View>
    </View>
  )
}

/**
 * The width the scrollbar takes, `::-webkit-scrollbar` in
 * `platform/web-styles.web.ts` (Firefox's `thin` is a few pixels wider).
 */
const scrollbarWidth = 5

/**
 * On web, room kept for the scrollbar while there is nothing to scroll, so
 * a screen whose content grows or shrinks past the window's height (the
 * tips' customer/staff switch) does not shift sideways as the scrollbar
 * comes and goes. `both-edges` keeps the same room on the left, so the
 * content's sides stay even. React Native's style type has no
 * `scrollbarGutter`; react-native-web passes it on as CSS.
 */
const stableScrollbarGutter = {
  scrollbarGutter: "stable both-edges",
} as ViewStyle

/**
 * For a scroll view whose content is a card's body (the catalog editor's
 * list): on web its scrollbar takes room inside the view, so a card drawn
 * around the list ended its full-width rules that much short of its right
 * edge. The view reaches past its column by the scrollbar's width and keeps
 * that room, so the content spans the column and the scrollbar sits just
 * outside the card. `null` on native, whose scroll indicator takes no room.
 */
export const scrollbarOutside: ViewStyle | null =
  Platform.OS === "web"
    ? ({ scrollbarGutter: "stable", marginRight: -scrollbarWidth } as ViewStyle)
    : null

/**
 * For a screen's scroll view, which on web spans the window, as web-app's
 * page scroll does, so its scrollbar sits at the window's edge rather than
 * beside the column: `style` widens it over the gutters (and over `inset`,
 * the horizontal padding of the views around it) and keeps the scrollbar's
 * room (`stableScrollbarGutter`); `padding` is what the content's
 * horizontal padding adds to the screen's own. The scrollbar's room is
 * taken out of that padding, so the content stands as far from the edges
 * as a skeleton drawn outside the scroll view, and as on native, where it
 * changes nothing.
 */
export function useColumnScroll(inset = 0) {
  const gutter = useContext(GutterContext)
  if (Platform.OS !== "web") return { style: null, padding: 0 }
  const reach = gutter + inset
  return {
    style: { ...stableScrollbarGutter, marginHorizontal: -reach },
    padding: reach - scrollbarWidth,
  }
}
