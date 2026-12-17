import { type ReactNode, useEffect, useState } from "react"
import { Animated } from "react-native"
import { useTheme, View } from "tamagui"
import { SafeAreaView } from "./safe-area-view.tsx"
import {
  FixedHeaderInsetContext,
  ScreenScrollContext,
  ScrollEdge,
  screenPaddingX,
} from "./screen.tsx"

/** The space between the header and the content under it, web's `gap-6` below a page's tabs. */
const headerGap = 16

/**
 * A header shared by sibling screens that swap below it, such as a page's
 * header and tabs over the screens the tabs switch between: mounted once,
 * so it keeps its state and its animations across the switch, and standing
 * still above whichever screen is under it, as a `Screen`'s own bar does
 * (design/0011).
 *
 * The scroll below (a `Screen`, or a list that reads `useFixedHeaderInset`
 * for its top padding) reports its offset through `ScreenScrollContext`,
 * which shows `ScrollEdge` under the header once anything has scrolled
 * under it. `resetKey` is the screen below: a new one starts at the top, so
 * the edge goes with it. `footer` stays fixed under the content, as
 * `Screen`'s does.
 */
export function FixedHeader({
  header,
  resetKey,
  children,
  footer,
}: {
  readonly header: ReactNode
  readonly resetKey: string
  readonly children: ReactNode
  readonly footer?: ReactNode
}) {
  const theme = useTheme()
  const [scrollY] = useState(() => new Animated.Value(0))

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new screen below is what resets it.
  useEffect(() => {
    scrollY.setValue(0)
  }, [resetKey, scrollY])

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background.val }}>
      <ScreenScrollContext value={scrollY}>
        {/* As far from the top as a `Screen`'s bar. */}
        <View pt={6} px={screenPaddingX}>
          {header}
        </View>
        <ScrollEdge scrollY={scrollY} />
        <View flex={1}>
          <FixedHeaderInsetContext value={headerGap}>
            {children}
          </FixedHeaderInsetContext>
        </View>
        {footer}
      </ScreenScrollContext>
    </SafeAreaView>
  )
}
