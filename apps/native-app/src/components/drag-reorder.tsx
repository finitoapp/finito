import GripVertical from "lucide-react-native/icons/grip-vertical"
import { type ReactNode, useEffect, useRef, useState } from "react"
import {
  type AccessibilityActionEvent,
  Animated,
  Easing,
  type LayoutChangeEvent,
  PanResponder,
  type ViewStyle,
} from "react-native"
import { hapticButtonPress } from "../platform/haptics.ts"
import { control } from "../theme/tokens.ts"
import { animateTo } from "./motion.ts"
import { Icon } from "./ui/icon.tsx"

/**
 * A list reordered by dragging a row's grip, as web's `dnd-kit` lists: the
 * payment methods and a rate's general items. `useDragReorder` keeps the
 * rows' heights and offsets, a `DragRow` follows them, a `DragHandle` is the
 * grip, whose TalkBack actions move the row one place instead.
 */

/** How long the other rows take to make room for the dragged one. */
const shiftTiming = { duration: 150, easing: Easing.out(Easing.quad) }

/**
 * In the PWA a touch that starts on the grip must drag, not scroll the
 * screen: a native scroll under the responder would end it (RNW's responder
 * system). React Native Web draws any CSS property it is given; React
 * Native's types know no `touchAction`.
 */
const gripTouch = { touchAction: "none" } as unknown as ViewStyle

/**
 * The rows' part of a drag: each row's measured height and its vertical
 * offset, an `Animated.Value` on the native driver. The dragged row follows
 * the finger; the rows it passes shift by its height to make room.
 */
export interface RowDrag {
  readonly offset: Animated.Value
  readonly isDragging: boolean
  readonly onLayout: (event: LayoutChangeEvent) => void
  readonly onStart: () => void
  readonly onMove: (dy: number) => void
  readonly onEnd: () => void
}

/**
 * The drag of the rows of `order`, one key per row; a drag that ends
 * elsewhere than it started hands `onReorder` the new order.
 */
export function useDragReorder<Key extends string>(
  order: ReadonlyArray<Key>,
  onReorder: (next: ReadonlyArray<Key>) => void
): (key: Key) => RowDrag {
  const [rowHeights] = useState(() => new Map<Key, number>())
  const [rowOffsets] = useState(() => new Map<Key, Animated.Value>())
  const offsetOf = (key: Key) => {
    const known = rowOffsets.get(key)
    if (known !== undefined) return known
    const offset = new Animated.Value(0)
    rowOffsets.set(key, offset)
    return offset
  }
  const [dragging, setDragging] = useState<Key | null>(null)
  // The drag in flight: where its row started and where it would land now.
  const drag = useRef<{
    readonly key: Key
    readonly from: number
    to: number
  } | null>(null)

  /** The index the dragged row lands on after moving `dy`: a neighbour is passed once the finger crosses half of it. */
  const landingIndex = (from: number, dy: number) => {
    const step = dy < 0 ? -1 : 1
    let index = from
    let remaining = Math.abs(dy)
    let neighbour = order[index + step]
    while (neighbour !== undefined) {
      const height = rowHeights.get(neighbour) ?? 0
      if (remaining < height / 2) break
      remaining -= height
      index += step
      neighbour = order[index + step]
    }
    return index
  }

  return (key) => ({
    offset: offsetOf(key),
    isDragging: dragging === key,
    onLayout: (event) => {
      rowHeights.set(key, event.nativeEvent.layout.height)
    },
    onStart: () => {
      const from = order.indexOf(key)
      drag.current = { key, from, to: from }
      setDragging(key)
      hapticButtonPress()
    },
    onMove: (dy) => {
      const current = drag.current
      if (current === null || current.key !== key) return
      offsetOf(key).setValue(dy)
      const to = landingIndex(current.from, dy)
      if (to === current.to) return
      current.to = to
      const height = rowHeights.get(key) ?? 0
      order.forEach((other, index) => {
        if (other === key) return
        const passed =
          to < current.from
            ? index >= to && index < current.from
            : index > current.from && index <= to
        animateTo(
          offsetOf(other),
          passed ? (to < current.from ? height : -height) : 0,
          shiftTiming
        )
      })
    },
    onEnd: () => {
      const current = drag.current
      if (current === null || current.key !== key) return
      drag.current = null
      setDragging(null)
      for (const offset of rowOffsets.values()) offset.setValue(0)
      if (current.to === current.from) return
      const next = order.filter((other) => other !== key)
      next.splice(current.to, 0, key)
      onReorder(next)
    },
  })
}

/** A row that follows its drag, above the others while it is dragged. */
export function DragRow({
  drag,
  children,
}: {
  readonly drag: RowDrag
  readonly children: ReactNode
}) {
  return (
    <Animated.View
      onLayout={drag.onLayout}
      style={{
        transform: [{ translateY: drag.offset }],
        zIndex: drag.isDragging ? 1 : 0,
      }}
    >
      {children}
    </Animated.View>
  )
}

/**
 * The grip that drags its row, web's ghost icon Button with the grip icon:
 * a pan responder that takes the touch at once (so the screen's ScrollView
 * does not scroll instead) and keeps it. Its TalkBack actions move the row
 * one place, since a drag cannot be done by screen reader.
 */
export function DragHandle({
  label,
  moveUpLabel,
  moveDownLabel,
  drag,
  onMove,
}: {
  readonly label: string
  readonly moveUpLabel: string
  readonly moveDownLabel: string
  readonly drag: RowDrag
  readonly onMove: (offset: -1 | 1) => void
}) {
  // The responder is created once, so its gesture state survives the
  // re-render a drag's start causes; it reads the latest callbacks here.
  const latest = useRef(drag)
  useEffect(() => {
    latest.current = drag
  })
  const [responder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => latest.current.onStart(),
      onPanResponderMove: (_event, gesture) =>
        latest.current.onMove(gesture.dy),
      onPanResponderRelease: () => latest.current.onEnd(),
      onPanResponderTerminate: () => latest.current.onEnd(),
    })
  )
  const onAccessibilityAction = (event: AccessibilityActionEvent) => {
    if (event.nativeEvent.actionName === "increment") onMove(-1)
    if (event.nativeEvent.actionName === "decrement") onMove(1)
  }

  return (
    <Animated.View
      {...responder.panHandlers}
      accessible
      role="button"
      aria-label={label}
      accessibilityActions={[
        { name: "increment", label: moveUpLabel },
        { name: "decrement", label: moveDownLabel },
      ]}
      onAccessibilityAction={onAccessibilityAction}
      style={[
        {
          width: control.lg,
          height: control.lg,
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
        },
        gripTouch,
      ]}
    >
      <Icon icon={GripVertical} color="muted-foreground" />
    </Animated.View>
  )
}
