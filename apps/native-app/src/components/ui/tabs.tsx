import { createContext, type ReactNode, useContext, useState } from "react"
import type { LayoutRectangle } from "react-native"
import { type GetProps, styled, Text, View } from "tamagui"
import {
  control,
  edge,
  edgeWidth,
  fontSize,
  fontWeight,
  shape,
} from "../../theme/tokens.ts"
import {
  type PressFillColors,
  pressFillClause,
  useFastTransition,
  useKitTransition,
} from "./press-fill.tsx"

/**
 * Web `apps/web-app/src/components/ui/tabs.tsx`, horizontal, in its
 * `default` and `line` variants (vertical tabs have no user and are not
 * ported). `line` is a row of text tabs over a rule, the selected one's
 * label in the ink and underlined, as Activity's (navigation/0020): web's
 * `data-[variant=line]` classes, the underline in the gold rather than
 * web's `bg-foreground`, sliding as the pill does.
 *
 * Tailwind mirrored: `Tabs` `flex-col gap-2`; `TabsList` `h-8 rounded-lg
 * p-[3px] bg-muted`; `TabsTrigger` `flex-1 rounded-md border
 * border-transparent px-1.5 py-0.5 text-sm font-medium text-foreground/60`
 * (dark `text-muted-foreground`); `TabsContent` `flex-1`. The list is a
 * control's height (40, web's `h-8` a step up, as the kit's buttons and
 * fields), a pill as fazole.fit's segmented control. The active
 * trigger sits on a raised thumb, web's `bg-background` as a `tabs-thumb`
 * block (white on the light page, a grey a step above the track on the
 * dark one) rimmed by the block edge, as a white block on the page is,
 * under a semibold label in the ink (design/0015); the gold pill is the
 * menu's alone (design/0013). The thumb
 * is one view under the triggers that slides to the active one (web's
 * `ActivityTabs` slides Base UI's indicator the same way), on the menu
 * pill's 220 ms ease-out; reduced motion moves it at once. It slides by
 * `translateX` on the native driver, so a screen mounting on the JS thread
 * at the same moment (a tab that is its own route) cannot stall it; the
 * triggers share the list equally, so it takes the active one's width as
 * it is rather than animating it. A list mounted
 * anew (a tab that is its own route) places it without sliding, so a pill
 * that should travel needs its list to stay mounted, as `ActivityLayout`
 * keeps Activity's.
 *
 * The list's track, the `neutral-soft` fill, draws no edge: the thumb's
 * block edge (`tokens.ts`'s `edge`, design/0003) is what sets the choice
 * off; the triggers draw none.
 *
 * Base: Tamagui `View`s with the tab roles, as the menu bar's entries, not
 * Tamagui's `Tabs`: its roving focus group, slots and providers made a
 * switch of the payment screen's methods render ~70 components on a PAX
 * A920Pro, the list three times over as the pill's target came back through
 * `onInteraction`. Each trigger reports its layout when it lays out; the
 * list keeps them and places the pill from the active one's in the same
 * render as the switch, so only a trigger that lays out anew (the payment
 * methods', whose active one takes its name) renders the list again. A pointer cannot move
 * between triggers by arrow key, as Tamagui's roving focus allowed; Tab
 * and Enter still reach and select each.
 *
 * An inactive trigger's hover and press fill is a flat clause on its frame,
 * faded by the kit's `fast` transition (`press-fill.tsx`).
 *
 * Controlled (`value` + `onValueChange`) or not (`defaultValue`), as web.
 * A trigger with its own `onPress` (web's `render={<Link />}`, a tab that is
 * a route) still selects its value.
 */

interface TabsContextValue {
  readonly value: string
  readonly select: (value: string) => void
}

const TabsContext = createContext<TabsContextValue | undefined>(undefined)

const useTabs = (): TabsContextValue => {
  const context = useContext(TabsContext)
  if (context === undefined) throw new Error("Tabs parts must be inside Tabs")
  return context
}

type TabsProps<Value extends string> = {
  readonly children: ReactNode
} & (
  | {
      readonly value: Value
      readonly onValueChange?: (value: Value) => void
      readonly defaultValue?: never
    }
  | {
      readonly defaultValue: Value
      readonly value?: never
      readonly onValueChange?: never
    }
)

export function Tabs<Value extends string>(props: TabsProps<Value>) {
  const [uncontrolled, setUncontrolled] = useState<string>(
    props.defaultValue ?? ""
  )
  const value = props.value ?? uncontrolled
  const select = (next: string) => {
    if (props.value === undefined) setUncontrolled(next)
    // Triggers carry plain strings; every one of them is a `Value`.
    else props.onValueChange?.(next as Value)
  }
  return (
    <TabsContext value={{ value, select }}>
      <View gap={8}>{props.children}</View>
    </TabsContext>
  )
}

const ListFrame = styled(View, {
  name: "TabsList",
  flexDirection: "row",
  items: "center",
  justify: "center",
  h: control.md,
  p: 3,
  rounded: shape.pill,
  bg: "neutral-soft",

  variants: {
    variant: {
      default: {},
      line: {
        justify: "flex-start",
        h: 40,
        p: 0,
        gap: 4,
        rounded: 0,
        bg: "transparent",
        borderBottomWidth: edgeWidth,
        borderBottomColor: "border-subtle",
      },
    },
  } as const,
})

type TabsVariant = "default" | "line"

/** The list's variant, which its triggers draw by. */
const VariantContext = createContext<TabsVariant>("default")

/** Where the selected trigger sits in its list, for the pill. */
/** A trigger's report of where it laid out, for the pill. */
const TriggerLayoutContext = createContext<
  ((value: string, layout: LayoutRectangle) => void) | undefined
>(undefined)

const sameLayout = (a: LayoutRectangle, b: LayoutRectangle | undefined) =>
  b !== undefined &&
  a.x === b.x &&
  a.y === b.y &&
  a.width === b.width &&
  a.height === b.height

/**
 * The pill under the selected trigger, sliding to it on the kit's `slide`
 * transition: the gold `primary` (the menu's, design/0013), or the `thumb`,
 * Tabs' raised block (design/0015). Its size sits on a still frame and only the inner
 * view moves, by `x` alone: a transition covering a width would take the
 * node off the native driver. A pill mounted anew (its first measure, a
 * list that is its own route) is placed without sliding.
 */
export function SlidingPill({
  layout,
  rounded,
  tone = "primary",
}: {
  readonly layout: LayoutRectangle
  readonly rounded: number
  readonly tone?: "primary" | "thumb"
}) {
  const transition = useKitTransition("slide")
  return (
    <View
      pointerEvents="none"
      aria-hidden
      position="absolute"
      t={layout.y}
      l={0}
      w={layout.width}
      h={layout.height}
    >
      <View
        position="absolute"
        t={0}
        r={0}
        b={0}
        l={0}
        rounded={rounded}
        x={layout.x}
        {...(tone === "thumb" ? edge("block") : { bg: "primary" })}
        transition={transition}
      >
        {tone === "thumb" ? (
          // The thumb's fill inside its edge, so the edge composites over
          // the track rather than the thumb's own white, where the block
          // edge matched the track's grey and vanished.
          <View
            position="absolute"
            t={0}
            r={0}
            b={0}
            l={0}
            rounded={rounded - edgeWidth}
            bg="tabs-thumb"
          />
        ) : null}
      </View>
    </View>
  )
}

export interface TabsListProps
  extends Omit<GetProps<typeof ListFrame>, "variant"> {
  readonly variant?: TabsVariant
}

/** The line variant's underline: the bottom 2 dp of the selected trigger. */
const underlineOf = (layout: LayoutRectangle): LayoutRectangle => ({
  ...layout,
  y: layout.y + layout.height - 2,
  height: 2,
})

export function TabsList({
  children,
  variant = "default",
  ...frameProps
}: TabsListProps) {
  const tabs = useTabs()
  // Every trigger's last layout, so a switch places the pill at once.
  const [layouts, setLayouts] = useState<ReadonlyMap<string, LayoutRectangle>>(
    new Map()
  )
  const report = (value: string, layout: LayoutRectangle) =>
    setLayouts((current) =>
      sameLayout(layout, current.get(value))
        ? current
        : new Map(current).set(value, layout)
    )
  const target = layouts.get(tabs.value)
  return (
    <ListFrame role="tablist" variant={variant} {...frameProps}>
      {target === undefined ? null : variant === "line" ? (
        <SlidingPill layout={underlineOf(target)} rounded={1} />
      ) : (
        <SlidingPill layout={target} rounded={shape.pill} tone="thumb" />
      )}
      <VariantContext value={variant}>
        <TriggerLayoutContext value={report}>{children}</TriggerLayoutContext>
      </VariantContext>
    </ListFrame>
  )
}

const TriggerFrame = styled(View, {
  name: "TabsTrigger",
  // An equal share of the list, written as its longhands: Yoga reads an
  // explicit `flexBasis: "auto"` as no basis at all, so under the `flex: 1`
  // shorthand a trigger sized by its content (the payment screen's methods)
  // still started from a zero basis on Android and lost its label.
  grow: 1,
  flexBasis: 0,
  self: "stretch",
  flexDirection: "row",
  items: "center",
  justify: "center",
  gap: 6,
  px: 6,
  // fazole.fit's segmented control: pills, the active one raised.
  rounded: shape.pill,
  hitSlop: { top: 8, bottom: 8 },
  cursor: "web:pointer",
  // At rest too, so enabling fades back (`useKitTransition`).
  opacity: 1,

  variants: {
    disabled: { true: { opacity: 0.5, pointerEvents: "none" } },
  } as const,
})

/**
 * Web's `hover:text-foreground` as a fill a step above the list's, which
 * fades in; the active trigger takes none, so it never covers the pill.
 */
const triggerFill = {
  rest: "transparent",
  pressed: "button-outline-pressed",
} as const satisfies PressFillColors

/**
 * A trigger's label; exported for a trigger drawing more than its text (a
 * count beside it), which passes `active` and `line` itself.
 */
export const TabsTriggerText = styled(Text, {
  name: "TabsTriggerText",
  fontSize: fontSize.sm,
  lineHeight: fontSize.sm,
  fontWeight: fontWeight.medium,
  color: "tabs-trigger",

  variants: {
    active: { true: { color: "color", fontWeight: fontWeight.semibold } },
    // After `active`, so a selected line tab takes the bold.
    line: { true: { fontWeight: fontWeight.semibold } },
    lineActive: { true: { color: "color", fontWeight: fontWeight.bold } },
  } as const,
})

export interface TabsTriggerProps
  extends Omit<
    GetProps<typeof TriggerFrame>,
    "children" | "rounded" | "bg" | "backgroundColor"
  > {
  readonly value: string
  /** Already translated text, or custom content. */
  readonly children: ReactNode
  readonly disabled?: boolean
  readonly onPress?: () => void
}

export function TabsTrigger({
  value,
  children,
  disabled = false,
  onPress,
  ...frameProps
}: TabsTriggerProps) {
  const tabs = useTabs()
  const report = useContext(TriggerLayoutContext)
  const line = useContext(VariantContext) === "line"
  const active = tabs.value === value
  const transition = useFastTransition()
  return (
    <TriggerFrame
      disabled={disabled}
      rounded={line ? 8 : shape.pill}
      bg={active ? "transparent" : pressFillClause(triggerFill)}
      transition={transition}
      onLayout={(event) => report?.(value, event.nativeEvent.layout)}
      onPress={
        disabled
          ? undefined
          : () => {
              tabs.select(value)
              onPress?.()
            }
      }
      accessible
      role="tab"
      aria-selected={active}
      aria-disabled={disabled || undefined}
      // A line tab is as wide as its label, the row starting at the left.
      {...(line ? { grow: 0, flexBasis: "auto", shrink: 0, px: 14 } : {})}
      {...frameProps}
    >
      {typeof children === "string" ? (
        <TabsTriggerText
          active={active && !line}
          line={line}
          lineActive={active && line}
          numberOfLines={1}
        >
          {children}
        </TabsTriggerText>
      ) : (
        children
      )}
    </TriggerFrame>
  )
}

/** Renders its children only while its tab is selected. */
export function TabsContent({
  value,
  children,
}: {
  readonly value: string
  readonly children: ReactNode
}) {
  const tabs = useTabs()
  if (tabs.value !== value) return null
  return (
    // web's `flex-1`, but grown from its content: React Native's `flex: 1`
    // starts from nothing and shrank the panel to nothing in a column of no
    // set height (the statistics' columns on a desk).
    <View role="tabpanel" grow={1}>
      {children}
    </View>
  )
}
