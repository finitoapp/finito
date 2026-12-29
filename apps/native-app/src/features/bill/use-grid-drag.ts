import {
  type ComponentRef,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import {
  Animated,
  Easing,
  type GestureResponderEvent,
  type View as NativeView,
  PanResponder,
  Platform,
} from "react-native"
import { animateTo } from "../../components/motion.ts"
import { hapticButtonPress } from "../../platform/haptics.ts"
import {
  type BrickGrid,
  followOrder,
  type GridPoint,
  landingIndex,
  movedOrder,
} from "./grid-drag.ts"

/**
 * A grid of bricks ordered by dragging one of them, the two-dimensional
 * counterpart of `components/drag-reorder.tsx`: `useGridDrag` keeps the order
 * shown, `useGridCell` moves one brick and reads the touches that drag it.
 */

/** How long a brick is held before it lifts. */
const HOLD_MS = 220
/** How far a finger moves before a press is a scroll, not a hold, px. */
const SLOP = 8
/** How long a brick takes to its new slot, as `drag-reorder.tsx`'s rows. */
const glide = { duration: 150, easing: Easing.out(Easing.quad) }

/** The brick picked up last. */
interface Grab<Id> {
  readonly id: Id
  /** Under the finger still, not let go. */
  readonly held: boolean
  /** The order the bricks were rendered in when it was picked up. */
  readonly layers: ReadonlyArray<Id>
}

/**
 * The order of the bricks `ids` while one is dragged and after: it changes
 * as the brick passes over the others and is handed to `write` when it is
 * let go. The new order stays until `write` resolves, by when `ids` carry it
 * or the write failed and the stored order is right; ids that come or go
 * meanwhile, from another device, come and go in it too.
 */
export function useGridDrag<Id extends string>({
  ids,
  grid,
  write,
}: {
  readonly ids: ReadonlyArray<Id>
  readonly grid: BrickGrid
  /** Resolves once the order is stored, or was not. */
  readonly write: (order: ReadonlyArray<Id>) => Promise<unknown>
}) {
  const [wanted, setWanted] = useState<ReadonlyArray<Id> | null>(null)
  const [grab, setGrab] = useState<Grab<Id> | null>(null)
  if (grab?.held === true && !ids.includes(grab.id)) {
    // Another device took the brick from under the finger.
    setGrab(null)
    setWanted(null)
  }
  const order = wanted === null ? ids : followOrder(wanted, ids)
  const held = grab?.held === true

  const latest = useRef({ ids, grid, order })
  useLayoutEffect(() => {
    latest.current = { ids, grid, order }
  })
  // The drag in flight. The touches read and move it here, as they come
  // faster than renders.
  const drag = useRef<{
    readonly id: Id
    order: ReadonlyArray<Id>
    moved: boolean
  } | null>(null)

  const place = (next: ReadonlyArray<Id>) => {
    setWanted(next)
    // Unless another drag has set a newer order meanwhile.
    void write(next).then(() =>
      setWanted((current) => (current === next ? null : current))
    )
  }

  // On the web a touch scrolls the page unless its `touchmove` is prevented,
  // which only a listener that is not passive, and stood there before the
  // touch began, can do; React's and react-native-web's are passive. The
  // wheel must not slide the grid from under a dragged brick either, and a
  // held touch or a right click opens no menu.
  const gridRef = useRef<ComponentRef<typeof NativeView>>(null)
  useEffect(() => {
    if (Platform.OS !== "web" || gridRef.current === null) return
    const element = gridRef.current as unknown as HTMLElement
    const keepStill = (event: Event) => {
      if (drag.current !== null && event.cancelable) event.preventDefault()
    }
    const noMenu = (event: Event) => event.preventDefault()
    element.addEventListener("touchmove", keepStill, { passive: false })
    element.addEventListener("wheel", keepStill, { passive: false })
    element.addEventListener("contextmenu", noMenu)
    return () => {
      element.removeEventListener("touchmove", keepStill)
      element.removeEventListener("wheel", keepStill)
      element.removeEventListener("contextmenu", noMenu)
    }
  }, [])

  return {
    order,
    /**
     * The order to render the bricks in, which stands still under a drag:
     * moving a touched view among its siblings could end the touch.
     */
    layers: held ? followOrder(grab.layers, order) : order,
    /** The brick drawn above the others: held, or gliding down since. */
    topId: grab?.id ?? null,
    heldId: held ? grab.id : null,
    /** Goes on the view that holds the bricks. */
    gridRef,
    lift: (id: Id) => {
      const shown = latest.current.order
      drag.current = { id, order: shown, moved: false }
      setGrab({ id, held: true, layers: shown })
      hapticButtonPress()
    },
    /** The held brick's top left corner is at `corner` now. */
    move: (corner: GridPoint) => {
      const current = drag.current
      if (current === null) return
      const { ids: stored, grid: slots } = latest.current
      const shown = followOrder(current.order, stored)
      const index = landingIndex(slots, corner, shown.length)
      if (!shown.includes(current.id) || shown[index] === current.id) return
      current.order = movedOrder(shown, current.id, index)
      current.moved = true
      setWanted(current.order)
    },
    drop: () => {
      const current = drag.current
      if (current === null) return
      drag.current = null
      setGrab((last) => (last === null ? null : { ...last, held: false }))
      if (current.moved && latest.current.ids.includes(current.id))
        place(current.order)
    },
    /** Moves a brick one place without a drag, for a screen reader. */
    step: (id: Id, offset: -1 | 1) => {
      const shown = latest.current.order
      const index = shown.indexOf(id) + offset
      if (index < 0 || index >= shown.length) return
      place(movedOrder(shown, id, index))
    },
  }
}

/** react-native-web's mouse moves; a touch, and native's events, are not. */
const isMouse = (event: GestureResponderEvent): boolean =>
  (event.nativeEvent as { readonly type?: string }).type === "mousemove"

/**
 * One brick: its offset from the grid's corner, an `Animated` value that
 * glides to `position` or follows the finger, and the two handlers that drag
 * it. `hold` is for the whole brick: it lifts after `HOLD_MS` under a finger
 * that stays put, and until then lets the list scroll; a mouse, which
 * scrolls nothing by dragging, lifts it by moving too. `grip` lifts it at
 * once.
 */
export function useGridCell({
  position,
  held,
  onLift,
  onMove,
  onDrop,
}: {
  /** The slot the brick's place in the order gives it. */
  readonly position: GridPoint
  readonly held: boolean
  readonly onLift: () => void
  readonly onMove: (corner: GridPoint) => void
  readonly onDrop: () => void
}) {
  const [motion] = useState(() => ({
    x: new Animated.Value(position.x),
    y: new Animated.Value(position.y),
    /** 0 in the grid, 1 in the hand. */
    lift: new Animated.Value(0),
  }))
  // The slot the brick stands in or glides to; `null` once it was lifted.
  const slot = useRef<GridPoint | null>(position)
  const { x, y } = position
  useLayoutEffect(() => {
    if (held || (slot.current?.x === x && slot.current.y === y)) return
    slot.current = { x, y }
    animateTo(motion.x, x, glide)
    animateTo(motion.y, y, glide)
  }, [held, motion, x, y])

  // The responders are created once, so a gesture survives the renders a
  // drag causes; they read the latest props here.
  const latest = useRef({ position, onLift, onMove, onDrop })
  useLayoutEffect(() => {
    latest.current = { position, onLift, onMove, onDrop }
  })
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [handlers] = useState(() => {
    // The slot the brick was lifted from; `null` while it is in the grid.
    let origin: GridPoint | null = null
    const cancelHold = () => {
      if (holdTimer.current !== null) clearTimeout(holdTimer.current)
      holdTimer.current = null
    }
    const lift = () => {
      cancelHold()
      origin = latest.current.position
      slot.current = null
      animateTo(motion.lift, 1, glide)
      latest.current.onLift()
    }
    const end = () => {
      cancelHold()
      if (origin === null) return
      origin = null
      animateTo(motion.lift, 0, glide)
      latest.current.onDrop()
    }
    const respond = (atOnce: boolean) =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        // Android's ScrollView may take a touch that only waits to be held.
        onShouldBlockNativeResponder: () => atOnce,
        onPanResponderTerminationRequest: () => origin === null,
        onPanResponderGrant: () => {
          if (atOnce) lift()
          else holdTimer.current = setTimeout(lift, HOLD_MS)
        },
        onPanResponderMove: (event, { dx, dy }) => {
          if (holdTimer.current !== null && Math.hypot(dx, dy) > SLOP) {
            if (isMouse(event)) lift()
            else cancelHold()
          }
          if (origin === null) return
          const corner = { x: origin.x + dx, y: origin.y + dy }
          motion.x.setValue(corner.x)
          motion.y.setValue(corner.y)
          latest.current.onMove(corner)
        },
        onPanResponderRelease: end,
        onPanResponderTerminate: end,
      }).panHandlers
    return { hold: respond(false), grip: respond(true) }
  })
  useEffect(
    () => () => {
      if (holdTimer.current !== null) clearTimeout(holdTimer.current)
    },
    []
  )

  return {
    ...handlers,
    transform: [
      { translateX: motion.x },
      { translateY: motion.y },
      {
        scale: motion.lift.interpolate({
          inputRange: [0, 1],
          outputRange: [1, 1.05],
        }),
      },
    ],
  }
}
