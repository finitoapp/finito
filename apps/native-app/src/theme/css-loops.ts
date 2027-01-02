import { Platform, StyleSheet, type ViewStyle } from "react-native"

/**
 * The PWA's looping animations as CSS keyframes, Tailwind's `animate-pulse`
 * and `animate-ping`, and the install guide's nudge; `null` on Android, which runs the same loops on
 * `Animated`'s native driver.
 *
 * On web `Animated` has only its JS driver, and react-native-web's
 * `useAnimatedProps` renders the animated component again on every frame.
 * A screen's skeletons pulsing that way interrupted, frame after frame, the
 * transition that renders the screen behind them: React threw the render
 * away and began again, so opening an Activity tab or detail took seconds
 * at random. CSS animates on the compositor and renders nothing.
 * react-native-web compiles `animationKeyframes` only in a
 * `StyleSheet.create` style, not an inline one.
 */
const styles = StyleSheet.create({
  pulse: {
    animationKeyframes: [{ "50%": { opacity: 0.5 } }],
    animationDuration: "2s",
    animationTimingFunction: "cubic-bezier(0.4, 0, 0.6, 1)",
    animationIterationCount: "infinite",
  } as ViewStyle,
  ping: {
    animationKeyframes: [
      { "75%, 100%": { transform: "scale(2)", opacity: 0 } },
    ],
    animationDuration: "1s",
    animationTimingFunction: "cubic-bezier(0, 0, 0.2, 1)",
    animationIterationCount: "infinite",
  } as ViewStyle,
  /** The install guide's pointer, nudging towards the browser's button. */
  nudge: {
    animationKeyframes: [{ "50%": { transform: "translateY(6px)" } }],
    animationDuration: "1.4s",
    animationTimingFunction: "ease-in-out",
    animationIterationCount: "infinite",
  } as ViewStyle,
})

export const cssLoops = Platform.OS === "web" ? styles : null
