import { router } from "expo-router"
import { type ReactNode, useEffect } from "react"
import { Platform, Pressable, StyleSheet } from "react-native"
import { View } from "tamagui"
import { useTranslation } from "../../hooks/use-translation.ts"
import { shape } from "../../theme/tokens.ts"

/** The scrim under a dialog, as the kit's sheet draws it (`ui/dialog.tsx`). */
const scrim = "rgba(0,0,0,0.5)"

/** The space a dialog leaves to the edges of the window, at least. */
const dialogMargin = 24

/** A dialog's height at most; a longer screen scrolls inside it. */
const dialogMaxHeight = 880

/**
 * The frame the root layout draws the stack in: the whole window; the right
 * pane beside a master pane (`panes`, navigation/0004); or, for a root in
 * `dialogDetailWidths`, a dialog over that root (navigation/0011), a card
 * `dialogWidth` wide under a scrim which, as Escape on the web, closes it to
 * `root`. It draws the same two views around the stack in every case, so the
 * navigator inside stays mounted as the route or the window changes.
 */
export function DetailFrame({
  panes,
  dialogWidth,
  root,
  children,
}: {
  readonly panes: boolean
  readonly dialogWidth: number | undefined
  /** The root a dialog closes to. */
  readonly root: string | undefined
  readonly children: ReactNode
}) {
  const { t } = useTranslation()
  const dialog = dialogWidth !== undefined && root !== undefined

  useEffect(() => {
    if (!dialog || Platform.OS !== "web") return
    const onKeyDown = (event: KeyboardEvent) => {
      // Not while a sheet of the kit is open over the dialog: Escape is its.
      const modals = document.querySelectorAll('[aria-modal="true"]').length
      if (event.key === "Escape" && modals <= 1) router.dismissTo(root)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [dialog, root])

  return (
    <View
      position={dialog ? "absolute" : "relative"}
      t={dialog ? 0 : undefined}
      r={dialog ? 0 : undefined}
      b={dialog ? 0 : undefined}
      l={dialog ? 0 : undefined}
      flex={dialog ? undefined : panes ? 1.12 : 1}
      minW={0}
      items={dialog ? "center" : undefined}
      justify={dialog ? "center" : undefined}
      p={dialog ? dialogMargin : 0}
    >
      {dialog ? (
        <Pressable
          role="button"
          aria-label={t("dialog.close")}
          onPress={() => router.dismissTo(root)}
          style={[StyleSheet.absoluteFill, { backgroundColor: scrim }]}
        />
      ) : null}
      <View
        flex={dialog ? undefined : 1}
        w={dialog ? dialogWidth : undefined}
        maxW={dialog ? "100%" : undefined}
        h={dialog ? "100%" : undefined}
        maxH={dialog ? dialogMaxHeight : undefined}
        rounded={dialog ? shape.sheet : 0}
        overflow={dialog ? "hidden" : undefined}
        bg={dialog ? "background" : undefined}
        role={dialog ? "dialog" : undefined}
        aria-modal={dialog ? true : undefined}
      >
        {children}
      </View>
    </View>
  )
}
