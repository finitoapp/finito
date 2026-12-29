import { catalogItemPrice } from "@payky/app-shared/catalog-item-price"
import type { CatalogItemRow } from "@payky/core/modules/catalog-item/catalog-item"
import { getStaffDisplayName } from "@payky/core/modules/catalog-item/catalog-item-utils"
import {
  orderFavoriteItems,
  setItemFavorite,
} from "@payky/core/modules/catalog-item/favorite-item-actions"
import { useIsFocused } from "expo-router"
import GripVertical from "lucide-react-native/icons/grip-vertical"
import Plus from "lucide-react-native/icons/plus"
import X from "lucide-react-native/icons/x"
import { type ComponentRef, useRef, useState } from "react"
import {
  type AccessibilityActionEvent,
  Animated,
  View as NativeView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  type ViewStyle,
} from "react-native"
import { Text, useTheme, View, XStack, YStack } from "tamagui"
import { Button } from "../../components/ui/button.tsx"
import { Card } from "../../components/ui/card.tsx"
import { useCloseOnBackButton } from "../../components/ui/dialog.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import {
  type PressFillColors,
  useFastTransition,
} from "../../components/ui/press-fill.tsx"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import {
  control,
  edge,
  edgeWidth,
  fontSize,
  fontWeight,
  shape,
} from "../../theme/tokens.ts"
import type { WriteQueue } from "../shared/use-write-queue.ts"
import { BrickLabel, BrickPicture, brickPress } from "./brick-face.tsx"
import {
  type BrickGrid,
  brickGrid,
  type GridPoint,
  gridHeight,
  slotPosition,
} from "./grid-drag.ts"
import { useGridCell, useGridDrag } from "./use-grid-drag.ts"

/**
 * How far a lifted brick and its shadow reach past the grid, whose
 * ScrollView would cut them off at the screen's padding.
 */
const LIFT_ROOM = 8

/**
 * In the PWA a brick held under a finger neither selects its text nor opens
 * iOS's callout, and a touch on the grip never scrolls; native's types know
 * none of the three.
 */
const webHold = {
  userSelect: "none",
  WebkitTouchCallout: "none",
} as unknown as ViewStyle
const webGrip = { ...webHold, touchAction: "none" } as unknown as ViewStyle

/**
 * Keeps a press that leaves its button. React Native measures a pressed
 * button where React laid it out, here the grid's corner, not where a native
 * animation has carried it since, and would drop any press that moves at
 * all. A scroll still takes the press. Spread, as Tamagui hands the prop on
 * but its types do not know it.
 */
const keepsPress = {
  pressRetentionOffset: { top: 9999, right: 9999, bottom: 9999, left: 9999 },
}

const removeFill = {
  rest: "photo-scrim",
  pressed: "photo-scrim-55",
} as const satisfies PressFillColors

const addFill = {
  rest: "transparent",
  pressed: "neutral-soft",
} as const satisfies PressFillColors

/**
 * The bill's favorites being edited (catalog/0023), in place of its items:
 * the same bricks in the same places, each with its number and a grip in one
 * top corner and a button taking it off in the other. A brick held or taken
 * by its grip is dragged to another place while the others make room; the
 * order is written once, when it is let go. The last tile adds more.
 *
 * ponytail: a drag does not scroll a list longer than the screen; the brick
 * is dropped, the list scrolled and the brick taken again. Scroll while it
 * is held near an edge if merchants keep that many favorites.
 */
export function FavoritesEditor({
  items,
  columns,
  aspectRatio,
  pictureUrlOf,
  enqueue,
  onAdd,
  onDone,
}: {
  /** The favorites in their order, as they are stored. */
  readonly items: ReadonlyArray<CatalogItemRow>
  readonly columns: number
  /** A brick's width over its height. */
  readonly aspectRatio: number
  readonly pictureUrlOf: (item: CatalogItemRow) => string | undefined
  /** The bill's one queue for writes of its favorites. */
  readonly enqueue: WriteQueue
  readonly onAdd: () => void
  readonly onDone: () => void
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const [width, setWidth] = useState(0)
  // Not under the tip screen, which a wide window opens over the editor.
  useCloseOnBackButton(useIsFocused(), onDone)

  const write = (action: Parameters<typeof runToast>[0]) =>
    enqueue(() => runToast(action))

  const grid = brickGrid({ width, columns, aspectRatio })
  // Apart from the rest: the React Compiler skips a component that reads a
  // render value off an object holding a ref.
  const { gridRef, ...drag } = useGridDrag({
    ids: items.map((item) => item.id),
    grid,
    write: (order) =>
      write(async (run) => {
        await run.ok(orderFavoriteItems(order))
        return undefined
      }),
  })
  // Set on the view at once, before the lift renders: until then Android's
  // ScrollView could still take the touch and drop the brick.
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)
  const allowScroll = (scrollEnabled: boolean) => {
    if (Platform.OS !== "web") scroll.current?.setNativeProps({ scrollEnabled })
  }
  const itemsById = new Map(items.map((item) => [item.id, item]))
  const heldIndex = drag.heldId === null ? -1 : drag.order.indexOf(drag.heldId)

  return (
    <YStack flex={1}>
      {/* The sides are as wide as each other, so the title is centered. */}
      <XStack minH={control.md} items="center" gap={8}>
        <View flex={1} />
        <Text
          role="heading"
          aria-level={2}
          numberOfLines={1}
          fontSize={fontSize.base}
          lineHeight={fontSize.base}
          fontWeight={fontWeight.bold}
        >
          {t("bill.favorites.chip")}
        </Text>
        <View flex={1} items="flex-end">
          <Button label={t("bill.favorites.done")} onPress={onDone} />
        </View>
      </XStack>
      <Text
        mt={8}
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        color="muted-foreground"
      >
        {t("bill.favorites.help")}
      </Text>
      <ScrollView
        ref={scroll}
        style={{ flex: 1, marginHorizontal: -LIFT_ROOM }}
        contentContainerStyle={{
          paddingHorizontal: LIFT_ROOM,
          paddingTop: 8,
          paddingBottom: 16,
        }}
        // The PWA stops the touch instead (`useGridDrag`): a scroll turned
        // off there takes its scrollbar's width with it, and the bricks
        // would change size under the finger.
        scrollEnabled={Platform.OS === "web" || drag.heldId === null}
      >
        <NativeView
          ref={gridRef}
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          style={{
            height: width === 0 ? 0 : gridHeight(grid, drag.order.length + 1),
          }}
        >
          {width === 0 ? null : (
            <>
              <AddBrick
                position={slotPosition(grid, drag.order.length)}
                grid={grid}
                onAdd={onAdd}
              />
              {heldIndex === -1 ? null : (
                <LandingSlot
                  position={slotPosition(grid, heldIndex)}
                  grid={grid}
                  place={heldIndex + 1}
                />
              )}
              {drag.layers.map((id) => {
                const item = itemsById.get(id)
                if (item === undefined) return null
                const index = drag.order.indexOf(id)
                return (
                  <FavoriteBrick
                    key={id}
                    item={item}
                    pictureUrl={pictureUrlOf(item)}
                    place={index + 1}
                    position={slotPosition(grid, index)}
                    grid={grid}
                    held={id === drag.heldId}
                    onTop={id === drag.topId}
                    onLift={() => {
                      allowScroll(false)
                      drag.lift(id)
                    }}
                    onMove={drag.move}
                    onDrop={() => {
                      allowScroll(true)
                      drag.drop()
                    }}
                    onStep={(offset) => drag.step(id, offset)}
                    onRemove={() =>
                      void write(async (run) => {
                        await run.ok(setItemFavorite({ id, favorite: false }))
                        return undefined
                      })
                    }
                  />
                )
              })}
            </>
          )}
        </NativeView>
      </ScrollView>
    </YStack>
  )
}

/**
 * A favorite as the bill's own brick (`ItemBrick`), without its sale: the
 * whole of it is held to drag it, its grip drags it at once. In the hand it
 * grows, casts a shadow and takes the gold ring of an item on the bill.
 */
function FavoriteBrick({
  item,
  pictureUrl,
  place,
  position,
  grid,
  held,
  onTop,
  onLift,
  onMove,
  onDrop,
  onStep,
  onRemove,
}: {
  readonly item: CatalogItemRow
  readonly pictureUrl: string | undefined
  /** Its number in the order, from 1. */
  readonly place: number
  readonly position: GridPoint
  readonly grid: BrickGrid
  readonly held: boolean
  readonly onTop: boolean
  readonly onLift: () => void
  readonly onMove: (corner: GridPoint) => void
  readonly onDrop: () => void
  readonly onStep: (offset: -1 | 1) => void
  readonly onRemove: () => void
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const theme = useTheme()
  const cell = useGridCell({ position, held, onLift, onMove, onDrop })
  const name = getStaffDisplayName(item)
  const onAccessibilityAction = (event: AccessibilityActionEvent) => {
    if (event.nativeEvent.actionName === "increment") onStep(-1)
    if (event.nativeEvent.actionName === "decrement") onStep(1)
  }

  return (
    <Animated.View
      style={{
        position: "absolute",
        width: grid.brickWidth,
        height: grid.brickHeight,
        borderRadius: shape.card,
        zIndex: onTop ? 1 : 0,
        boxShadow: held
          ? `0px 10px 24px ${theme["photo-shadow"]?.val}`
          : undefined,
        transform: cell.transform,
      }}
    >
      <Card
        flex={1}
        p={0}
        gap={0}
        {...(held ? { borderColor: "primary" } : {})}
      >
        <BrickPicture url={pictureUrl} />
        <BrickLabel
          name={name}
          price={catalogItemPrice(item, t, (money) =>
            formatMoney(money, locale)
          )}
          pictured={pictureUrl !== undefined}
        />
        {held ? (
          <View
            position="absolute"
            t={0}
            r={0}
            b={0}
            l={0}
            rounded={shape.card - edgeWidth}
            borderWidth={3 - edgeWidth}
            borderColor="primary"
            pointerEvents="none"
          />
        ) : null}
        <NativeView
          {...cell.hold}
          accessible
          role="button"
          aria-label={t("bill.favorites.drag.aria", {
            name,
            position: place,
          })}
          accessibilityActions={[
            { name: "increment", label: t("bill.favorites.drag.earlier") },
            { name: "decrement", label: t("bill.favorites.drag.later") },
          ]}
          onAccessibilityAction={onAccessibilityAction}
          style={[StyleSheet.absoluteFill, { cursor: "pointer" }, webHold]}
        />
        {/* The brick names the place and moves it for a screen reader. */}
        <NativeView
          {...cell.grip}
          aria-hidden
          hitSlop={{ top: 6, left: 6, right: 8, bottom: 10 }}
          style={[
            { position: "absolute", top: 6, left: 6, cursor: "pointer" },
            webGrip,
          ]}
        >
          <XStack
            h={control.sm}
            pl={5}
            pr={9}
            gap={2}
            items="center"
            rounded={shape.pill}
            bg="photo-foreground"
            {...edge("control")}
            pointerEvents="none"
          >
            <Icon icon={GripVertical} size={14} color="photo-scrim" />
            <Text
              fontSize={fontSize.xs}
              lineHeight={fontSize.xs}
              fontWeight={fontWeight.bold}
              fontVariant={["tabular-nums"]}
              color="photo-scrim"
            >
              {place}
            </Text>
          </XStack>
        </NativeView>
        <Button
          position="absolute"
          t={6}
          r={6}
          size="icon-xs"
          iconStart={X}
          fillColors={removeFill}
          labelColor="photo-foreground"
          {...keepsPress}
          aria-label={t("bill.favorites.remove.aria", { name })}
          onPress={onRemove}
        />
      </Card>
    </Animated.View>
  )
}

/** Where the dragged brick lands: a dashed gold slot with its new number. */
function LandingSlot({
  position,
  grid,
  place,
}: {
  readonly position: GridPoint
  readonly grid: BrickGrid
  readonly place: number
}) {
  return (
    <View
      position="absolute"
      l={position.x}
      t={position.y}
      w={grid.brickWidth}
      h={grid.brickHeight}
      items="center"
      justify="center"
      rounded={shape.card}
      borderWidth={2}
      borderStyle="dashed"
      borderColor="primary"
      bg="tile-primary-10"
      pointerEvents="none"
      aria-hidden
    >
      <Text
        fontSize={fontSize.xl}
        lineHeight={fontSize.xl}
        fontWeight={fontWeight.bold}
        fontVariant={["tabular-nums"]}
        color="accent-text"
      >
        {place}
      </Text>
    </View>
  )
}

/** The tile after the last favorite, which adds more. */
function AddBrick({
  position,
  grid,
  onAdd,
}: {
  readonly position: GridPoint
  readonly grid: BrickGrid
  readonly onAdd: () => void
}) {
  const { t } = useTranslation()
  const transition = useFastTransition()
  const [hovered, setHovered] = useState(false)
  return (
    // React Native's Pressable, which a keyboard reaches in the PWA.
    <Pressable
      {...brickPress}
      role="button"
      aria-label={t("bill.favorites.add")}
      style={{
        position: "absolute",
        left: position.x,
        top: position.y,
        width: grid.brickWidth,
        height: grid.brickHeight,
      }}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onPress={onAdd}
    >
      {({ pressed }) => (
        <YStack
          flex={1}
          items="center"
          justify="center"
          gap={4}
          rounded={shape.card}
          borderWidth={2}
          borderStyle="dashed"
          borderColor="muted-foreground-30"
          bg={pressed || hovered ? addFill.pressed : addFill.rest}
          transition={transition}
        >
          <Icon icon={Plus} color="muted-foreground" />
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            fontWeight={fontWeight.semibold}
            color="muted-foreground"
          >
            {t("bill.favorites.add")}
          </Text>
        </YStack>
      )}
    </Pressable>
  )
}
