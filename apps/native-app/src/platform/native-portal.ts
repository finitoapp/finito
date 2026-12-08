/**
 * Hands Tamagui's portal to `react-native-teleport`, which moves a portal's
 * native views to the root host while its React tree stays where it was
 * rendered, so sheets, dialogs and toasts keep every React context (Jotai,
 * translations, a Select's own). Without it Tamagui falls back to a JS
 * portal that renders at the root and loses them. Imported first in
 * `entry.ts`: Tamagui's dialog reads the portal setup once, when it loads.
 */
import "@tamagui/native/setup-teleport"
import { StyleSheet } from "react-native"

// `TamaguiProvider` mounts a `root` host of its own beside the one
// react-native-teleport's provider mounts, and draws it with `hostStyle`,
// which Tamagui's teleport setup leaves unset (its One setup fills the
// parent). Unstyled, that host lay 0 high below the screen, and on Android
// every portal goes to whichever `root` host registered last: after most
// cold starts the kit's sheets and dialogs opened there, open (the back
// button closed them, a field in one took the keyboard) but drawn nowhere.
const tamagui = globalThis as {
  __tamagui_teleport?: Readonly<Record<string, unknown>>
}
if (tamagui.__tamagui_teleport !== undefined)
  tamagui.__tamagui_teleport = {
    ...tamagui.__tamagui_teleport,
    hostStyle: StyleSheet.absoluteFill,
  }
