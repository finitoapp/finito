import {
  View as NativeView,
  type PressableProps,
  StyleSheet,
} from "react-native"
import { Text, useTheme, View, YStack } from "tamagui"
import { LibraryPictureFill } from "../../components/library-picture.tsx"
import { fontSize, fontWeight } from "../../theme/tokens.ts"

/**
 * What a brick of the bill shows of its item, drawn alike by the grid's
 * `ItemBrick` and the favorites' editor: the library picture under a scrim,
 * the name and price at the bottom, and how its press behaves.
 */

/**
 * What a brick that is React Native's `Pressable` takes to press as the
 * kit's buttons do. On Android `focusable` makes the view natively
 * clickable, and a hardware scan's closing Enter, which JS cannot stop there
 * (`useHardwareScanner`), would click a brick in focus and sell the item once
 * more. In the PWA the browser clicks the button, so its keyboard works
 * either way. Nor does a press play Android's touch sound.
 */
export const brickPress = {
  focusable: false,
  android_disableSound: true,
} as const satisfies PressableProps

/** Its library picture filling the brick, dimmed; nothing without one. */
export function BrickPicture({ url }: { readonly url: string | undefined }) {
  return url === undefined ? null : (
    <>
      <LibraryPictureFill url={url} />
      <View
        position="absolute"
        t={0}
        r={0}
        b={0}
        l={0}
        bg="photo-dim"
        pointerEvents="none"
      />
      <PhotoScrim />
    </>
  )
}

/** The item's name and price at the brick's bottom. */
export function BrickLabel({
  name,
  price,
  pictured,
}: {
  readonly name: string
  readonly price: string
  readonly pictured: boolean
}) {
  return pictured ? (
    <YStack
      position="absolute"
      l={10}
      r={10}
      b={10}
      gap={2}
      pointerEvents="none"
    >
      <Text
        numberOfLines={2}
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={fontWeight.semibold}
        color="photo-foreground"
        textShadowColor="photo-shadow"
        textShadowOffset={{ width: 0, height: 1 }}
        textShadowRadius={2}
      >
        {name}
      </Text>
      <Text
        numberOfLines={1}
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={fontWeight.semibold}
        fontVariant={["tabular-nums"]}
        color="photo-foreground-85"
        textShadowColor="photo-shadow"
        textShadowOffset={{ width: 0, height: 1 }}
        textShadowRadius={2}
      >
        {price}
      </Text>
    </YStack>
  ) : (
    <YStack
      position="absolute"
      l={12}
      r={10}
      b={10}
      gap={2}
      pointerEvents="none"
    >
      <Text
        numberOfLines={2}
        fontSize={fontSize.base}
        lineHeight={fontSize.base}
        fontWeight={fontWeight.semibold}
      >
        {name}
      </Text>
      <Text
        numberOfLines={1}
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={fontWeight.semibold}
        fontVariant={["tabular-nums"]}
        color="muted-foreground"
      >
        {price}
      </Text>
    </YStack>
  )
}

/**
 * The dark scrim a pictured tile's name and price sit on, rising from its
 * bottom: 0.82 at the edge, 0.55 at 28 %, gone by 58 % of its height. Drawn
 * as React Native's own `backgroundImage` gradient, which Android draws
 * natively and react-native-web hands to the browser as CSS, so no native
 * module is needed for it.
 */
function PhotoScrim() {
  const theme = useTheme()
  const stops = [
    `${theme["photo-scrim"]?.val} 0%`,
    `${theme["photo-scrim-55"]?.val} 28%`,
    `${theme["photo-scrim-0"]?.val} 58%`,
  ]
  return (
    <NativeView
      style={[
        StyleSheet.absoluteFill,
        {
          pointerEvents: "none",
          backgroundImage: `linear-gradient(to top, ${stops.join(", ")})`,
        },
      ]}
    />
  )
}
