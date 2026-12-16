import { router } from "expo-router"
import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from "react"
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from "react-native"
import { View } from "tamagui"
import {
  type DetailDialog,
  DetailDialogContext,
  DetailPanelContext,
} from "../../core/master-pane.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { isReduceMotionEnabled } from "../../platform/reduce-motion.ts"
import { edge, shape } from "../../theme/tokens.ts"
import { CardContext } from "../ui/card.tsx"

/** The scrim under a dialog, as the kit's sheet draws it (`ui/dialog.tsx`). */
const scrim = "rgba(0,0,0,0.5)"

/** The space a dialog leaves to the edges of the window, at least. */
const dialogMargin = 24

/**
 * The space a panel beside a table leaves to the window's edges, and to the
 * table's card (navigation/0020).
 */
export const panelMargin = 16

/** How long a dialog fades and grows in, the kit's `fast` transition. */
const enterMs = 150

/** How long a dialog waits for its screen's height before it shows anyway. */
const heightFallbackMs = 150

/**
 * The frame the root layout draws the stack in: the whole window; the right
 * pane beside a master pane (`panes`, navigation/0004); or, for a root in
 * `dialogDetailWidths`, a dialog over that root (navigation/0011): a card
 * `dialogWidth` wide, or as wide as its screen asks (`useDetailDialogWidth`),
 * as tall as the focused screen up to the window, on the popover's fill, which fades and grows in over a scrim as the kit's
 * `AlertDialog` does. A tap on the scrim, as Escape on the web, closes it to
 * `root`, and the screens inside read it (`useDetailDialog`): their header
 * closes it, their cards are drawn flat on its fill. It draws the same
 * views around the stack in every case, so the navigator inside stays
 * mounted as the route or the window changes. A fixed pane beside a table
 * (`paneWidth`, navigation/0020) is a panel: a card the screen draws on
 * (`useDetailPanel`), as the mockups' detail beside Activity's tables.
 *
 * It also frames one screen in place of the stack, a detail presented as a
 * transparent modal over the full-window screen it was opened from
 * (`fullWindowDialogWidths`, navigation/0014), which then stays drawn under
 * the scrim: `close` goes back to that screen rather than to the root.
 */
export function DetailFrame({
  panes,
  dialogWidth,
  paneWidth,
  root,
  close: closeTo,
  children,
}: {
  readonly panes: boolean
  readonly dialogWidth: number | undefined
  /** The detail pane's fixed width beside its root (`detailPaneWidths`). */
  readonly paneWidth?: number
  /** The root a dialog closes to. */
  readonly root: string | undefined
  /** How the dialog closes, when not by popping down to `root`; stable. */
  readonly close?: () => void
  readonly children: ReactNode
}) {
  const { t } = useTranslation()
  const dialog = dialogWidth !== undefined && root !== undefined
  // A fixed pane beside a table: the detail on a card of its own.
  const panel = !dialog && panes && paneWidth !== undefined
  const windowHeight = useWindowDimensions().height
  // The focused screen's height; null until it reports it.
  const [height, setHeight] = useState<number | null>(null)
  // A width the screen asks for over the root's.
  const [askedWidth, setAskedWidth] = useState<number | null>(null)
  const [shown] = useState(() => new Animated.Value(1))
  // Stable, so the screens' effects that read it run once, not per render.
  const context = useMemo<DetailDialog | null>(
    () =>
      dialog
        ? {
            // Pops down to the root as it was left, its params (the day a
            // list shows) included, which `dismissTo` would replace; with
            // nothing under the detail, as a reload leaves it, puts the
            // root in its place.
            close:
              closeTo ??
              (() => {
                if (router.canDismiss()) router.dismissAll()
                else router.dismissTo(root)
              }),
            reportHeight: setHeight,
            setWidth: setAskedWidth,
          }
        : null,
    [dialog, root, closeTo]
  )
  const close = () => context?.close()

  // Hidden from the frame a dialog opens in until its screen is measured.
  useLayoutEffect(() => {
    shown.setValue(dialog ? 0 : 1)
    if (dialog) setHeight(null)
  }, [dialog, shown])

  useEffect(() => {
    if (!dialog) return
    const timer = setTimeout(
      () => setHeight((last) => last ?? windowHeight),
      heightFallbackMs
    )
    return () => clearTimeout(timer)
  }, [dialog, windowHeight])

  const measured = height !== null
  useEffect(() => {
    if (!dialog || !measured) return
    Animated.timing(shown, {
      toValue: 1,
      duration: isReduceMotionEnabled() ? 0 : enterMs,
      easing: Easing.out(Easing.quad),
      useNativeDriver: Platform.OS !== "web",
    }).start()
  }, [dialog, measured, shown])

  useEffect(() => {
    if (!dialog || Platform.OS !== "web") return
    const onKeyDown = (event: KeyboardEvent) => {
      // Not while a sheet of the kit is open over the dialog: Escape is its.
      const modals = document.querySelectorAll('[aria-modal="true"]').length
      if (event.key === "Escape" && modals <= 1) close()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  })

  return (
    <DetailDialogContext value={context}>
      <View
        position={dialog ? "absolute" : "relative"}
        t={dialog ? 0 : undefined}
        r={dialog ? 0 : undefined}
        b={dialog ? 0 : undefined}
        l={dialog ? 0 : undefined}
        flex={
          dialog || (panes && paneWidth !== undefined)
            ? undefined
            : panes
              ? 1.12
              : 1
        }
        w={dialog || !panes ? undefined : paneWidth}
        shrink={panes && paneWidth !== undefined ? 0 : undefined}
        minW={0}
        items={dialog ? "center" : undefined}
        justify={dialog ? "center" : undefined}
        p={dialog ? dialogMargin : 0}
        pt={panel ? panelMargin : undefined}
        pr={panel ? panelMargin : undefined}
        pb={panel ? panelMargin : undefined}
      >
        {dialog ? (
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: scrim, opacity: shown },
            ]}
          >
            <Pressable
              role="button"
              aria-label={t("dialog.close")}
              onPress={close}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        ) : null}
        {/* Only opacity and scale animate here, never the card's size. */}
        <Animated.View
          style={
            dialog
              ? {
                  width: askedWidth ?? dialogWidth,
                  maxWidth: "100%",
                  height: height ?? windowHeight,
                  maxHeight: "100%",
                  opacity: shown,
                  transform: [
                    {
                      scale: shown.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.95, 1],
                      }),
                    },
                  ],
                }
              : { flex: 1, opacity: shown }
          }
        >
          <View
            flex={1}
            rounded={dialog ? shape.sheet : panel ? shape.card : 0}
            overflow={dialog || panel ? "hidden" : undefined}
            bg={dialog ? "popover" : panel ? "card" : undefined}
            {...(panel ? edge("block") : {})}
            role={dialog ? "dialog" : undefined}
            aria-modal={dialog ? true : undefined}
          >
            <DetailPanelContext value={panel}>
              <CardContext.Provider flat={dialog}>
                {children}
              </CardContext.Provider>
            </DetailPanelContext>
          </View>
        </Animated.View>
      </View>
    </DetailDialogContext>
  )
}
