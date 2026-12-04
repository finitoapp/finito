/**
 * Tamagui's native style runtime (tamagui.dev/docs/core/native): a theme or
 * media change commits styles straight to the Fabric shadow tree instead of
 * re-rendering, and the compiler's `nativeFastPath` output (tamagui.build.ts)
 * links its flattened views to it. Set before the first Tamagui render, which
 * is why `entry.ts` imports it second; without the Nitro module Tamagui
 * renders as before.
 */
import * as nativeRegistry from "@tamagui/native-registry"
import { setNativeStyleEngine } from "tamagui"

if (nativeRegistry.isAvailable()) setNativeStyleEngine(nativeRegistry)
