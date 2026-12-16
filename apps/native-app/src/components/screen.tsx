import { useIsFocused } from "expo-router"
import ArrowDown from "lucide-react-native/icons/arrow-down"
import {
  type ComponentRef,
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  View as RNView,
  type ScrollView,
} from "react-native"
import { useTheme, View, XStack } from "tamagui"
import {
  type DetailDialog,
  useDetailDialog,
  useDetailPanel,
} from "../core/master-pane.ts"
import { useTranslation } from "../hooks/use-translation.ts"
import { radius } from "../theme/tokens.ts"
import { SafeAreaView } from "./safe-area-view.tsx"
import { Button } from "./ui/button.tsx"
import { useColumnScroll } from "./web-column.tsx"

/** `Screen`'s vertical content padding. */
export const screenPadding = 12

/** A screen's side padding, web's `px-3` (`_terminal.tsx`'s viewport). */
export const screenPaddingX = 12

/** A screen's side padding in a dialog, as the kit's `AlertDialog`'s `p-6`. */
const dialogPaddingX = 24

/** The space between a `Screen`'s children, web's PhoneViewport `gap-6`. */
const screenGap = 16

/** `Screen`'s gap, for `FadeHeader`; `null` outside a `Screen`. */
export const ScreenGapContext = createContext<number | null>(null)

/**
 * The scroll offset `FadeHeader` follows. `Screen` provides it; a screen that
 * scrolls a list of its own (activity) provides its list's instead.
 */
export const ScreenScrollContext = createContext<Animated.Value | null>(null)

/** The screen's vertical scroll offset, for `FadeHeader`; `null` outside a `Screen`. */
export const useScreenScroll = () => useContext(ScreenScrollContext)

/**
 * The height `ScrollAwayHeader` draws over the top of the scroll below it,
 * which that scroll leaves free in place of its top padding; `null` outside
 * one. Inside one, the scroll reports its offset to the header's
 * `ScreenScrollContext` and sits in the header's safe area.
 */
export const ScrollAwayHeaderInsetContext = createContext<number | null>(null)

/** `ScrollAwayHeaderInsetContext`'s height, or `null` outside a `ScrollAwayHeader`. */
export const useScrollAwayHeaderInset = () =>
  useContext(ScrollAwayHeaderInsetContext)

/**
 * In a dialog over a root (navigation/0011), puts a screen's header or its
 * actions outside its scrolling content, above and under it; `null`
 * elsewhere.
 */
const DialogHeaderSlotContext = createContext<
  ((header: ReactNode) => void) | null
>(null)
const DialogFooterSlotContext = createContext<
  ((footer: ReactNode) => void) | null
>(null)

/** Draws `node` in `slot` while mounted, and nothing in place. */
function useLiftInto(
  slot: ((node: ReactNode) => void) | null,
  node: ReactNode
) {
  useLayoutEffect(() => {
    slot?.(node)
  })
  useLayoutEffect(() => {
    if (slot === null) return
    return () => slot(null)
  }, [slot])
}

/**
 * The header of a screen drawn in a dialog over a root (navigation/0011):
 * still above its scrolling content, as a dialog's is. `FadeHeader` draws its
 * bar here in a dialog; outside one it draws its children in place.
 */
export function ScreenDialogHeader({
  children,
}: {
  readonly children: ReactNode
}) {
  const slot = useContext(DialogHeaderSlotContext)
  useLiftInto(slot, children)
  return slot === null ? children : null
}

/**
 * A screen's actions, pinned under its scrolling content at the bottom of
 * the dialog it is drawn in over a root (navigation/0011), in a dialog's
 * footer; nothing outside one, where a screen draws its actions in its
 * content (`useDetailDialog() === null`).
 */
export function ScreenDialogFooter({
  children,
}: {
  readonly children: ReactNode
}) {
  useLiftInto(useContext(DialogFooterSlotContext), children)
  return null
}

/** Puts a `ScreenKeyboardBar`'s content right above the keyboard; `null` outside a `Screen`. */
const ScreenKeyboardBarContext = createContext<
  ((bar: ReactNode) => void) | null
>(null)

/**
 * Draws its children under the scrolling content of the `Screen` around it,
 * above `footer`, so with the keyboard up they sit right on top of it, as the
 * keyboard's own suggestion strip does. Taps there keep the focused field's
 * keyboard open: no scroll view sits under them to dismiss it. Outside a
 * `Screen`, and on the web, where the layout does not follow the keyboard,
 * it draws them in place.
 */
export function ScreenKeyboardBar({
  children,
}: {
  readonly children: ReactNode
}) {
  const setBar = useContext(ScreenKeyboardBarContext)
  const inPlace = setBar === null || Platform.OS === "web"
  useLayoutEffect(() => {
    if (!inPlace) setBar(children)
  })
  useLayoutEffect(() => {
    if (inPlace) return
    return () => setBar(null)
  }, [inPlace, setBar])
  return inPlace ? children : null
}

interface ScrollEvent {
  readonly nativeEvent: {
    readonly contentOffset: { readonly y: number }
    readonly contentSize: { readonly height: number }
    readonly layoutMeasurement: { readonly height: number }
  }
}

/** How close to the bottom still counts as reading the newest messages. */
const STICK_TO_BOTTOM_PX = 80

/**
 * Keyboard-safe, scrollable, themed screen; taps outside fields reach
 * buttons. `footer` stays fixed under the scrolling content, for a bottom
 * panel or the page's main buttons, and a `ScreenKeyboardBar` from the
 * content sits above it.
 *
 * `followKey` (any value but `undefined`) makes it a chat, as web's
 * `ChatScrollArea`: it follows the newest content (a new message, a reply
 * streaming in, the keyboard or composer shrinking the view) while the
 * reader is at the bottom, leaves them be once they scroll up, with a button
 * back to the latest, and jumps down whenever a non-null key changes, as for
 * the reader's own new message.
 *
 * Under a `ScrollAwayHeader` it starts below the header and drives it with
 * its scroll, inside the header's safe area rather than one of its own.
 *
 * `header` is a screen's own top bar pinned above the scrolling content,
 * which scrolls under it, for a screen that draws one in place of a
 * `FadeHeader` (an offer's, whose name and actions stay at hand); it takes
 * the side padding the content does, there or in a dialog.
 *
 * In a dialog over a root (`useDetailDialog`, navigation/0011) it draws on
 * the dialog's fill, the popover's, with its header (`ScreenDialogHeader`)
 * still above the scrolling content and its actions (`ScreenDialogFooter`)
 * pinned under it, and, while focused, tells the dialog how tall it is, so
 * the dialog fits it.
 */
export function Screen({
  children,
  header,
  footer,
  followKey,
  paddingEnd,
}: {
  readonly children: ReactNode
  readonly header?: ReactNode
  /**
   * The content's padding on its end side, in place of the screen's own,
   * for a screen whose scrollbar must sit apart from what stands beside it
   * (an offer's, before its catalog panel).
   */
  readonly paddingEnd?: number
  readonly footer?: ReactNode
  readonly followKey?: string | null
}) {
  const theme = useTheme()
  const { t } = useTranslation()
  const column = useColumnScroll()
  const headerInset = useScrollAwayHeaderInset()
  const headerScroll = useScreenScroll()
  const [ownScrollY] = useState(() => new Animated.Value(0))
  const scrollY =
    headerInset !== null && headerScroll !== null ? headerScroll : ownScrollY
  const SafeArea = headerInset === null ? SafeAreaView : RNView
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null)
  const chat = followKey !== undefined
  // A ref for following, state only for the button.
  const stickToBottom = useRef(true)
  const [awayFromBottom, setAwayFromBottom] = useState(false)
  const [keyboardBar, setKeyboardBar] = useState<ReactNode>(null)
  const detailDialog = useDetailDialog()
  const detailPanel = useDetailPanel()
  const [contentHeight, setContentHeight] = useState<number | null>(null)
  const [dialogHeader, setDialogHeader] = useState<ReactNode>(null)
  const [dialogFooter, setDialogFooter] = useState<ReactNode>(null)
  const [headerHeight, setHeaderHeight] = useState(0)
  const [pinnedHeight, setPinnedHeight] = useState(0)
  const paddingX = detailDialog === null ? screenPaddingX : dialogPaddingX
  const [footerHeight, setFooterHeight] = useState(0)
  const follow = () => {
    if (chat && stickToBottom.current) scrollRef.current?.scrollToEnd()
  }
  useEffect(() => {
    if (followKey === undefined || followKey === null) return
    stickToBottom.current = true
    scrollRef.current?.scrollToEnd()
  }, [followKey])
  return (
    <SafeArea
      style={{
        flex: 1,
        backgroundColor:
          detailDialog !== null
            ? theme.popover.val
            : detailPanel
              ? theme.card.val
              : theme.background.val,
      }}
    >
      {header === undefined ? null : (
        <View
          pl={paddingX}
          pr={paddingEnd ?? paddingX}
          // The screen's top padding, which the content below it keeps too,
          // so the bar sits as a screen's first row does (reservations).
          pt={screenPadding}
          onLayout={(event) => setPinnedHeight(event.nativeEvent.layout.height)}
        >
          {header}
        </View>
      )}
      {dialogHeader === null ? null : (
        <View
          onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.height)}
        >
          {dialogHeader}
        </View>
      )}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScreenScrollContext value={scrollY}>
          <View flex={1}>
            <Animated.ScrollView
              ref={scrollRef}
              style={column.style}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                // In a dialog its own height, which the dialog takes.
                flexGrow: detailDialog === null ? 1 : 0,
                padding: screenPadding,
                paddingTop:
                  headerInset ?? (dialogHeader === null ? screenPadding : 4),
                paddingLeft: paddingX + column.padding,
                paddingRight: (paddingEnd ?? paddingX) + column.padding,
                gap: screenGap,
              }}
              scrollEventThrottle={16}
              onScroll={Animated.event(
                [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                {
                  useNativeDriver: true,
                  listener: chat
                    ? ({ nativeEvent }: ScrollEvent) => {
                        stickToBottom.current =
                          nativeEvent.contentSize.height -
                            nativeEvent.contentOffset.y -
                            nativeEvent.layoutMeasurement.height <
                          STICK_TO_BOTTOM_PX
                        setAwayFromBottom(!stickToBottom.current)
                      }
                    : undefined,
                }
              )}
              onContentSizeChange={(_, height) => {
                follow()
                if (detailDialog !== null) setContentHeight(height)
              }}
              onLayout={follow}
            >
              <ScreenGapContext value={screenGap}>
                <ScreenKeyboardBarContext value={setKeyboardBar}>
                  <DialogHeaderSlotContext
                    value={detailDialog === null ? null : setDialogHeader}
                  >
                    <DialogFooterSlotContext
                      value={detailDialog === null ? null : setDialogFooter}
                    >
                      {children}
                    </DialogFooterSlotContext>
                  </DialogHeaderSlotContext>
                </ScreenKeyboardBarContext>
              </ScreenGapContext>
            </Animated.ScrollView>
            {chat && awayFromBottom ? (
              <View position="absolute" b={12} l={0} r={0} items="center">
                <Button
                  variant="secondary"
                  size="icon"
                  rounded={radius.full}
                  iconStart={ArrowDown}
                  aria-label={t("settings.chat.scrollToLatest")}
                  onPress={() => scrollRef.current?.scrollToEnd()}
                />
              </View>
            ) : null}
          </View>
        </ScreenScrollContext>
        {keyboardBar}
        {dialogFooter === null ? null : (
          // A dialog's footer, as the kit's `DialogFooter` draws it.
          <XStack
            items="center"
            gap={8}
            px={dialogPaddingX}
            py={16}
            bg="muted-50"
            onLayout={(event) =>
              setFooterHeight(event.nativeEvent.layout.height)
            }
          >
            {dialogFooter}
          </XStack>
        )}
        {footer}
      </KeyboardAvoidingView>
      {detailDialog === null || contentHeight === null ? null : (
        <ReportDialogHeight
          dialog={detailDialog}
          height={
            contentHeight +
            (header === undefined ? 0 : pinnedHeight) +
            (dialogHeader === null ? 0 : headerHeight) +
            (dialogFooter === null ? 0 : footerHeight)
          }
        />
      )}
    </SafeArea>
  )
}

/**
 * Tells the dialog around a screen its content's height while the screen is
 * focused; the root's screen under the detail, in the same stack, does not.
 * Its own component, as only a screen in a dialog is surely in a navigator.
 */
function ReportDialogHeight({
  dialog,
  height,
}: {
  readonly dialog: DetailDialog
  readonly height: number
}) {
  const focused = useIsFocused()
  useEffect(() => {
    if (focused) dialog.reportHeight(height)
  }, [dialog, focused, height])
  return null
}
