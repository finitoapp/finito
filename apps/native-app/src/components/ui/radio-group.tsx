import { createContext, type ReactNode, useContext } from "react"
import { styled, View } from "tamagui"
import {
  RadioGroupContext,
  RadioGroup as TamaguiRadioGroup,
} from "tamagui/unstyled"
import { control, edge, edgeWidth, shape } from "../../theme/tokens.ts"
import {
  type PressFillColors,
  pressFillClause,
  useFastTransition,
} from "./press-fill.tsx"

/**
 * Web `apps/web-app/src/components/ui/radio-group.tsx`: `RadioGroup` (`grid
 * w-full gap-2`) of `RadioGroupItem`s, a `size-4 rounded-full border
 * border-input` circle, checked `bg-primary` with a `size-2`
 * `primary-foreground` dot, `disabled:opacity-50`.
 *
 * Native differences: the circle is 20, Linky's control size, its ring the
 * radio itself in `muted-foreground` (the control's shape, as web's is, not
 * the kit's edge); checked, an 8 dot in its ring, both the ink on a light
 * page and web's filled `primary` round a `primary-foreground` dot on a dark
 * one (the `radio-*` theme keys, design/0005). A plain `value`/`onValueChange` as `ui/toggle-group`, and an item
 * selected stays selected when pressed again. The item alone reaches 48
 * through `hitSlop`.
 *
 * Choice card: web's `FieldLabel` around a `Field` is a `<label>` the whole
 * of which presses the item inside it. Here the card is the item itself,
 * `RadioGroupItemCard`, which `ui/field`'s `FieldLabel` renders for a
 * `Field` holding a `RadioGroupItem`, and the `RadioGroupItem` inside it
 * draws only the circle. One element then carries the radio's press, role,
 * checked state and arrow keys for the whole card. The circle comes last in
 * its `Field`, at the card's end, as in shadcn's choice card (design/0019).
 *
 * Base: Tamagui `RadioGroup`, controlled through `value` (`""` for none,
 * which no item carries), its `RadioGroup.Item` a `<button>` on web with
 * the browser's border cleared, the dot its `RadioGroup.Indicator`. Never
 * put an item under a pressable of its own: on web Tamagui 3.3.3 renders a
 * hidden `<input>` beside each item that bubbles a click whenever the item
 * is checked or unchecked, and a pressable ancestor would take it for a
 * press.
 */

export interface RadioGroupProps<Value extends string> {
  readonly value: Value | null
  readonly onValueChange: (value: Value) => void
  /** Translated group name announced by screen readers. */
  readonly "aria-label"?: string
  readonly disabled?: boolean
  /**
   * `horizontal` lays the items in a row with no gap, each in the cell its
   * caller gives it (a row of a policy matrix), and arrows move sideways.
   */
  readonly orientation?: "vertical" | "horizontal"
  readonly children: ReactNode
}

export function RadioGroup<Value extends string>({
  value,
  onValueChange,
  "aria-label": ariaLabel,
  disabled = false,
  orientation = "vertical",
  children,
}: RadioGroupProps<Value>) {
  return (
    <TamaguiRadioGroup
      value={value ?? ""}
      // Items carry plain strings; every one of them is a `Value`.
      onValueChange={(next) => onValueChange(next as Value)}
      disabled={disabled}
      aria-label={ariaLabel}
      orientation={orientation}
      flexDirection={orientation === "horizontal" ? "row" : "column"}
      gap={orientation === "horizontal" ? 0 : 8}
    >
      {children}
    </TamaguiRadioGroup>
  )
}

/** Whether the item is drawn by the card around it. */
const InCardContext = createContext(false)

/** Whether a choice card is the head of a `RadioGroupItemCardPanel`. */
const InPanelContext = createContext(false)

const RadioGroupItemFrame = styled(TamaguiRadioGroup.Item, {
  name: "RadioGroupItem",
  w: 20,
  h: 20,
  p: 0,
  shrink: 0,
  rounded: shape.pill,
  // At rest too, so enabling fades back (`useKitTransition`).
  opacity: 1,

  variants: {
    checked: {
      true: {
        bg: "radio-checked-fill",
        borderWidth: 2,
        borderColor: "radio-checked-ring",
      },
      false: {
        bg: "transparent",
        borderWidth: 2,
        borderColor: "muted-foreground",
      },
    },
    inactive: { true: { opacity: 0.5 } },
  } as const,
})

/** The item's circle inside a card, which is the item. */
const RadioGroupItemCircle = styled(View, {
  name: "RadioGroupItemCircle",
  w: 20,
  h: 20,
  shrink: 0,
  items: "center",
  justify: "center",
  rounded: shape.pill,

  variants: {
    checked: {
      true: {
        bg: "radio-checked-fill",
        borderWidth: 2,
        borderColor: "radio-checked-ring",
      },
      false: {
        bg: "transparent",
        borderWidth: 2,
        borderColor: "muted-foreground",
      },
    },
  } as const,
})

export interface RadioGroupItemProps {
  readonly value: string
  /** Disables this item alone, as web's item `disabled`. */
  readonly disabled?: boolean
  /** Already translated; unneeded inside a choice card, which reads its text. */
  readonly "aria-label"?: string
}

export function RadioGroupItem({
  value,
  disabled = false,
  "aria-label": ariaLabel,
}: RadioGroupItemProps) {
  const group = useContext(RadioGroupContext)
  const checked = group.value === value
  const dot = (
    <TamaguiRadioGroup.Indicator
      w={8}
      h={8}
      rounded={shape.pill}
      bg="radio-dot"
    />
  )
  if (useContext(InCardContext))
    return <RadioGroupItemCircle checked={checked}>{dot}</RadioGroupItemCircle>
  const inactive = group.disabled === true || disabled
  return (
    <RadioGroupItemFrame
      value={value}
      disabled={inactive}
      checked={checked}
      inactive={inactive}
      aria-label={ariaLabel}
      hitSlop={14}
      cursor="web:pointer"
    >
      {dot}
    </RadioGroupItemFrame>
  )
}

const RadioGroupItemCardFrame = styled(TamaguiRadioGroup.Item, {
  name: "RadioGroupItemCard",
  minH: control.lg,
  // Fills what its parent gives it, so cards side by side take the height
  // of the tallest (the tips' customer/staff choice); in a list of cards
  // one under another there is nothing to fill.
  grow: 1,
  // Tamagui's item frame centers its content, a card stretches it.
  items: "stretch",
  justify: "center",
  px: 12,
  py: 10,
  ...edge("control"),
  rounded: shape.control,
  cursor: "web:pointer",
  // At rest too, so enabling fades back (`useKitTransition`).
  opacity: 1,

  variants: {
    inactive: { true: { opacity: 0.5 } },
  } as const,
})

/**
 * The card's fill at rest and pressed (or hovered, on web), faded by the
 * kit's `fast` transition (`press-fill.tsx`). Web draws `rounded-lg border
 * p-2.5`, checked `bg-primary/5 border-primary/30`; here a `surface-raised`
 * fill, checked the `primary-10` tint, both set off by the kit's control
 * edge (`tokens.ts`'s `edge`, design/0003), and checked ringed in gold by a
 * `ChoiceSelectedRim` (design/0005).
 */
const cardFills = {
  unchecked: { rest: "surface-raised", pressed: "neutral-soft" },
  checked: { rest: "primary-10", pressed: "primary-15" },
} as const satisfies Record<string, PressFillColors>

/**
 * A choice card that is the radio item `value` (see the doc comment above);
 * `ui/field`'s `FieldLabel` renders it, never a feature.
 */
export function RadioGroupItemCard({
  value,
  disabled = false,
  children,
}: {
  readonly value: string
  readonly disabled?: boolean
  readonly children: ReactNode
}) {
  const group = useContext(RadioGroupContext)
  const checked = group.value === value
  const inactive = group.disabled === true || disabled
  const transition = useFastTransition()
  if (useContext(InPanelContext))
    return (
      <RadioGroupItemCardFrame
        value={value}
        disabled={inactive}
        inactive={inactive}
        borderWidth={0}
        bg="transparent"
      >
        <InCardContext value={true}>{children}</InCardContext>
      </RadioGroupItemCardFrame>
    )
  return (
    <RadioGroupItemCardFrame
      value={value}
      disabled={inactive}
      inactive={inactive}
      bg={pressFillClause(cardFills[checked ? "checked" : "unchecked"])}
      transition={transition}
    >
      {checked ? <ChoiceSelectedRim /> : null}
      <InCardContext value={true}>{children}</InCardContext>
    </RadioGroupItemCardFrame>
  )
}

/**
 * A choice card with more under it while selected (a policy's matrix): the
 * panel draws the card, its fill, edge and rim, around `item`, a `FieldLabel`
 * choice card that then draws none of its own, and `children` under it. Only
 * the head is the radio item, so `children` may hold controls of their own,
 * which a card that is the item cannot (see the doc comment above).
 */
export function RadioGroupItemCardPanel({
  value,
  item,
  children,
}: {
  readonly value: string
  readonly item: ReactNode
  readonly children?: ReactNode
}) {
  const group = useContext(RadioGroupContext)
  const checked = group.value === value
  return (
    <View
      position="relative"
      rounded={shape.control}
      {...edge("control")}
      bg={checked ? "primary-10" : "surface-raised"}
    >
      {checked ? <ChoiceSelectedRim /> : null}
      <InPanelContext value={true}>{item}</InPanelContext>
      {children === undefined ? null : (
        <View px={12} pb={10}>
          {children}
        </View>
      )}
    </View>
  )
}

/**
 * A selected choice's 2 dp gold rim (design/0005), laid over the control edge
 * of the 12-round choice it is put in (`position: relative`), so a selection
 * moves nothing and the rim takes no part in the fill's transition: a
 * `RadioGroupItemCard`'s, an `OptionToggleGroup` item's.
 */
export function ChoiceSelectedRim() {
  return (
    <View
      position="absolute"
      t={-edgeWidth}
      l={-edgeWidth}
      r={-edgeWidth}
      b={-edgeWidth}
      rounded={shape.control}
      borderWidth={2}
      borderColor="primary"
      pointerEvents="none"
    />
  )
}
