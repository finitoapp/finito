import X from "lucide-react-native/icons/x"
import {
  type ComponentProps,
  createContext,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
  useContext,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useState,
} from "react"
import {
  BackHandler,
  Platform,
  ScrollView,
  type ScrollViewProps,
  useWindowDimensions,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { styled, Text, View } from "tamagui"
import { Sheet, Dialog as TamaguiDialog } from "tamagui/unstyled"
import { isReduceMotionEnabled } from "../../platform/reduce-motion.ts"
import { edge, fontSize, fontWeight, shape } from "../../theme/tokens.ts"
import { Button } from "./button.tsx"
import { CardContext } from "./card.tsx"
import { useKitTransition } from "./press-fill.tsx"
import { SheetSettledContext } from "./sheet-settled.ts"

/**
 * Web `apps/web-app/src/components/ui/dialog.tsx`: `Dialog`,
 * `DialogContent`, `DialogHeader`, `DialogFooter`, `DialogTitle`,
 * `DialogDescription`.
 *
 * Tailwind mirrored: content `gap-4 bg-popover p-4`; a ghost `icon-sm`
 * close button `top-2 right-2`; header `flex-col gap-2`; title `text-base
 * font-medium`; description `text-sm text-muted-foreground`; footer `-mx-4
 * -mb-4 flex-col-reverse gap-2 bg-muted/50 p-4` (the phone layout), without
 * web's top rule.
 *
 * Native difference: below a wide window, a bottom sheet, not web's
 * centered card — Tamagui `Sheet` sized to its content
 * (`snapPointsMode="fit"`), 24-round top corners and a grabber, dragged
 * down or the overlay tapped to dismiss, moving up with the keyboard.
 * From `cardMinWindowWidth`, where the menu's rail replaces its bar, web's
 * centered card instead — Tamagui `Dialog`: at most web's `sm:max-w-sm`
 * wide, 24-round as `ui/alert-dialog`, fading and growing in over the
 * overlay as it does, the overlay tapped or Escape pressed to dismiss.
 * `ui/select` and `ui/combobox` open their lists in it too. Either is set
 * off by the kit's block edge (`tokens.ts`'s `edge`, design/0003), the
 * sheet on all but its foot.
 *
 * Base: a modal `Sheet`, portalled to the root over `react-native-teleport`
 * (`platform/native-portal.ts`), which keeps the React contexts the content
 * reads. It is mounted from opening until it has slid out, so a reopened
 * dialog starts afresh. The hardware back button calls
 * `onOpenChange(false)` (`useCloseOnBackButton`); `dismissOnOverlayPress={false}`
 * also turns off dragging it away. The close button shows only when
 * `closeLabel` (the translated "Close") is given: the kit has no
 * translations of its own.
 *
 * A dialog holding a list (a price list) takes two native props where web
 * styles its `DialogContent` with classes: `size="wide"` draws the centered
 * card 640 wide, web's `sm:max-w-2xl`; `scroll="body"` scrolls only the
 * `DialogBody` among its children, the header above it and the footer under
 * it staying in place, as web composes an `overflow-y-auto` `div` between
 * `DialogHeader` and `DialogFooter`. Without them the whole content scrolls,
 * the close button over it.
 */

interface DialogContextValue {
  readonly onOpenChange: (open: boolean) => void
}

/**
 * From this window width a dialog is a centered card, not a bottom sheet:
 * Linky's `wide` breakpoint, the menu's (`menuSidebarMinWidth`), which the
 * kit cannot import.
 */
export const cardMinWindowWidth = 961

/** Web's `sm:max-w-sm`, the centered card's width at most. */
const cardMaxWidth = 384

/** Web's `sm:max-w-2xl`, a `size="wide"` card's width at most. */
const wideCardMaxWidth = 640

/** How the enclosing dialog is drawn, for `DialogContent`. */
const DialogLayoutContext = createContext<"sheet" | "card">("sheet")

/** Widens the enclosing card, for a `DialogContent` of `size="wide"`. */
const DialogWideContext = createContext<Dispatch<SetStateAction<boolean>>>(
  () => {}
)

/** Provided by `Dialog` and `AlertDialog` for the parts that close them. */
export const DialogContext = createContext<DialogContextValue>({
  onOpenChange: () => {},
})

/** The enclosing dialog's `onOpenChange`, for parts that close it. */
export const useDialog = () => useContext(DialogContext)

export interface DialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly children: ReactNode
  /** False while the dialog must not be dismissed by a tap or a drag. */
  readonly dismissOnOverlayPress?: boolean
}

const sheetSpring = {
  type: "spring",
  damping: 20,
  mass: 1.2,
  stiffness: 250,
} as const
const noMotion = { type: "timing", duration: 0 } as const

/**
 * Longest a closed sheet waits to report it has slid out before it is
 * unmounted anyway, so its content cannot outlive it into the next opening.
 */
const CLOSE_FALLBACK_MS = 1000

/**
 * Android's back button calls `close` while `open`, as an RN `Modal`'s
 * `onRequestClose` did. Registered on opening only, so the newest open
 * dialog (an alert over a sheet) is the first to hear it.
 */
export function useCloseOnBackButton(open: boolean, close: () => void) {
  const onBack = useEffectEvent(() => {
    close()
    return true
  })
  useEffect(() => {
    // react-native-web's BackHandler only warns that it is unsupported.
    if (!open || Platform.OS === "web") return
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      onBack
    )
    return () => subscription.remove()
  }, [open])
}

export function Dialog(props: DialogProps) {
  const wide = useWindowDimensions().width >= cardMinWindowWidth
  // Its own surface: cards in it are cards again under a dialog that draws
  // its screen's flat (`CardContext`), whose context the portal keeps.
  const children = (
    <CardContext.Provider flat={false}>{props.children}</CardContext.Provider>
  )
  return wide ? (
    <CardDialog {...props}>{children}</CardDialog>
  ) : (
    <SheetDialog {...props}>{children}</SheetDialog>
  )
}

/** A wide window's dialog: web's centered card, as `ui/alert-dialog` draws it. */
function CardDialog({
  open,
  onOpenChange,
  children,
  dismissOnOverlayPress = true,
}: DialogProps) {
  const transition = useKitTransition("fast")
  const [wideCard, setWideCard] = useState(false)
  useCloseOnBackButton(open, () => onOpenChange(false))
  const keepOpen = (event: { readonly cancel: () => void }) => {
    if (!dismissOnOverlayPress) event.cancel()
  }
  return (
    <DialogContext value={{ onOpenChange }}>
      <DialogLayoutContext value="card">
        <DialogWideContext value={setWideCard}>
          <TamaguiDialog modal open={open} onOpenChange={onOpenChange}>
            <TamaguiDialog.Portal p={16}>
              <TamaguiDialog.Overlay
                key="overlay"
                position="absolute"
                t={0}
                r={0}
                b={0}
                l={0}
                bg="rgba(0,0,0,0.5)"
                opacity="1 enter:0 exit:0"
                transition={transition}
                onPress={
                  dismissOnOverlayPress ? () => onOpenChange(false) : undefined
                }
              />
              <TamaguiDialog.Content
                key="content"
                w="100%"
                maxW={wideCard ? wideCardMaxWidth : cardMaxWidth}
                rounded={shape.sheet}
                overflow="hidden"
                bg="popover"
                {...edge("block")}
                opacity="1 enter:0 exit:0"
                scale="1 enter:0.95 exit:0.95"
                transition={transition}
                aria-modal
                onPointerDownOutside={keepOpen}
                onEscapeKeyDown={keepOpen}
              >
                {children}
              </TamaguiDialog.Content>
            </TamaguiDialog.Portal>
          </TamaguiDialog>
        </DialogWideContext>
      </DialogLayoutContext>
    </DialogContext>
  )
}

/** A phone's dialog, and a narrow window's: a bottom sheet. */
function SheetDialog({
  open,
  onOpenChange,
  children,
  dismissOnOverlayPress = true,
}: DialogProps) {
  const insets = useSafeAreaInsets()
  const [mounted, setMounted] = useState(open)
  if (open && !mounted) setMounted(true)
  const [settled, setSettled] = useState(false)
  if (!open && settled) setSettled(false)
  // Read once per mount, as `ui/switch`: the React Native driver ignores
  // the system's reduce-motion setting.
  const [reduceMotion] = useState(isReduceMotionEnabled)

  useEffect(() => {
    if (open) return
    const timer = setTimeout(() => setMounted(false), CLOSE_FALLBACK_MS)
    return () => clearTimeout(timer)
  }, [open])

  useCloseOnBackButton(open, () => onOpenChange(false))

  if (!mounted) return null
  return (
    <DialogContext value={{ onOpenChange }}>
      <SheetSettledContext value={settled}>
        <Sheet
          modal
          open={open}
          onOpenChange={onOpenChange}
          snapPointsMode="fit"
          dismissOnSnapToBottom
          dismissOnOverlayPress={dismissOnOverlayPress}
          disableDrag={!dismissOnOverlayPress}
          moveOnKeyboardChange
          transitionConfig={reduceMotion ? noMotion : sheetSpring}
          onTransition={(event) => {
            if (event.phase !== "end" || event.finished === false) return
            if (event.cause === "open") setSettled(true)
            if (event.cause === "close") setMounted(false)
          }}
        >
          <Sheet.Overlay
            bg="rgba(0,0,0,0.5)"
            opacity="1 enter:0 exit:0"
            transition={reduceMotion ? undefined : "fast"}
          />
          <Sheet.Container
            w="100%"
            maxW={640}
            self="center"
            bg="popover"
            {...edge("block")}
            // The sheet's foot is the screen's bottom edge.
            borderBottomWidth={0}
            borderTopLeftRadius={shape.sheet}
            borderTopRightRadius={shape.sheet}
            pb={insets.bottom}
            aria-modal
          >
            <View
              self="center"
              mt={8}
              w={36}
              h={4}
              rounded={2}
              bg="muted-foreground"
              opacity={0.4}
            />
            {children}
          </Sheet.Container>
        </Sheet>
      </SheetSettledContext>
    </DialogContext>
  )
}

export function DialogContent({
  children,
  closeLabel,
  size = "default",
  scroll = "content",
}: {
  readonly children: ReactNode
  readonly closeLabel?: string
  /** `wide`: a centered card 640 wide, for a list (web's `sm:max-w-2xl`). */
  readonly size?: "default" | "wide"
  /**
   * `body`: only the `DialogBody` among the children scrolls, the rest
   * pinned above and under it; `content`: everything scrolls.
   */
  readonly scroll?: "content" | "body"
}) {
  const { onOpenChange } = useDialog()
  const layout = useContext(DialogLayoutContext)
  const setWideCard = useContext(DialogWideContext)
  const { height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  useLayoutEffect(() => {
    if (size !== "wide") return
    setWideCard(true)
    return () => setWideCard(false)
  }, [size, setWideCard])
  // A sheet leaves the status bar and a strip of the screen above it.
  const maxHeight = layout === "card" ? height * 0.9 : height * 0.9 - insets.top
  const close =
    closeLabel === undefined ? null : (
      <View position="absolute" t={8} r={8}>
        <Button
          variant="ghost"
          size="icon-sm"
          iconStart={X}
          aria-label={closeLabel}
          onPress={() => onOpenChange(false)}
        />
      </View>
    )
  return (
    <>
      {scroll === "body" ? (
        <View maxH={maxHeight} p={16} gap={16}>
          {children}
        </View>
      ) : layout === "card" ? (
        <ScrollView
          style={{ maxHeight }}
          contentContainerStyle={{ padding: 16, gap: 16 }}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <Sheet.ScrollView
          maxH={maxHeight}
          contentContainerStyle={{ padding: 16 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* The sheet wraps its content in a view of its own to measure
              it, so the gap goes on this one. */}
          <View gap={16}>{children}</View>
        </Sheet.ScrollView>
      )}
      {close}
    </>
  )
}

/**
 * The part of a `scroll="body"` `DialogContent` that scrolls (a list),
 * reaching its side edges so the scrollbar sits at the dialog's edge.
 */
export function DialogBody({ children }: { readonly children: ReactNode }) {
  const layout = useContext(DialogLayoutContext)
  return layout === "card" ? (
    <ScrollView
      style={{ flexGrow: 0, flexShrink: 1, marginHorizontal: -16 }}
      contentContainerStyle={{ paddingHorizontal: 16 }}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  ) : (
    <Sheet.ScrollView
      grow={0}
      shrink={1}
      mx={-16}
      contentContainerStyle={{ paddingHorizontal: 16 }}
      keyboardShouldPersistTaps="handled"
    >
      <View>{children}</View>
    </Sheet.ScrollView>
  )
}

/**
 * The scroll view of a virtualized list that takes `DialogBody`'s place in a
 * `scroll="body"` `DialogContent`, passed as its `renderScrollComponent`: a
 * list inside `DialogBody` would render every row. In a sheet it is the
 * sheet's own, as `DialogBody`'s, so a pull at the list's top drags the
 * sheet, any other scrolls the list, and the last rows clear the keyboard.
 * The list gives itself a height (with `flexShrink: 1`), as it cannot be
 * sized by rows it has not drawn.
 */
export function DialogListScroll(props: ScrollViewProps) {
  // `props` carries the list's `ref` too, which React 19 passes as a prop.
  return useContext(DialogLayoutContext) === "card" ? (
    <ScrollView {...props} />
  ) : (
    // Typed for the web, whose events differ; the list's props suit both.
    <Sheet.ScrollView {...(props as ComponentProps<typeof Sheet.ScrollView>)} />
  )
}

export const DialogHeader = styled(View, { name: "DialogHeader", gap: 8 })

export const DialogTitle = styled(Text, {
  name: "DialogTitle",
  role: "heading",
  fontSize: fontSize.base,
  lineHeight: fontSize.base,
  fontWeight: fontWeight.medium,
  color: "popover-foreground",
})

export const DialogDescription = styled(Text, {
  name: "DialogDescription",
  fontSize: fontSize.sm,
  lineHeight: fontSize.sm,
  color: "muted-foreground",
})

export const DialogFooter = styled(View, {
  name: "DialogFooter",
  flexDirection: "column-reverse",
  gap: 8,
  mx: -16,
  mb: -16,
  p: 16,
  bg: "muted-50",
})
