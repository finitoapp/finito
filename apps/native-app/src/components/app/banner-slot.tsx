import { type ReactNode, useMemo, useState } from "react"
import { View } from "react-native"
import {
  SafeAreaInsetsContext,
  useSafeAreaInsets,
} from "react-native-safe-area-context"

/**
 * Lays the banners (EET's playground, a waiting update) out above the
 * screens and takes the window's top inset once for all of them. While one
 * shows, the screens under it see no top inset: they start below the status
 * bar already, and padding it again left an empty strip the height of the
 * status bar under the banner in the APK. The web has no top inset in a
 * browser, so it never showed there.
 */
export function BannerSlot({
  banner,
  children,
}: {
  readonly banner: ReactNode
  readonly children: ReactNode
}) {
  const insets = useSafeAreaInsets()
  const [shown, setShown] = useState(false)
  const below = useMemo(
    () => (shown ? { ...insets, top: 0 } : insets),
    [shown, insets]
  )
  return (
    <>
      <View style={{ paddingTop: shown ? insets.top : 0 }}>
        <View onLayout={(e) => setShown(e.nativeEvent.layout.height > 0)}>
          {banner}
        </View>
      </View>
      {/* Always this provider, so a banner coming or going never remounts the screens. */}
      <SafeAreaInsetsContext value={below}>{children}</SafeAreaInsetsContext>
    </>
  )
}
