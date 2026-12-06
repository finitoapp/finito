/**
 * The web app's Tailwind scales the native ui kit uses, in px. Spacing has no
 * token scale: Tailwind's 4 px step is written out as numbers (`p-4` → 16),
 * and each ui component's doc comment lists the classes it mirrors.
 */

/** `--radius: 0.55rem` with `rounded-sm/md/lg/xl`, plus Tailwind's fixed radii. */
export const radius = {
  xs: 2,
  sm: 4.8,
  md: 6.8,
  lg: 8.8,
  xl: 12.8,
  "2xl": 16,
  "4xl": 32,
  full: 9999,
} as const

/**
 * fazole.fit's shapes (Linky's `packages/ui/src/tokens.ts`), which the kit
 * draws since Finito took Fazole's look: a control is 12 round, a card 16, a
 * sheet 24, a chip or an icon button a pill. Surfaces separate by fill,
 * and blocks, fields and the quiet controls are set off by a 1 dp `edge`.
 */
export const shape = {
  control: 12,
  card: 16,
  sheet: 24,
  pill: 9999,
} as const

/** The width of the kit's every edge, in dp: one CSS px on the PWA. */
export const edgeWidth = 1

/**
 * The kit's one border (design/0003): a 1 dp low-contrast rim, a translucent
 * veil of the ink that composites over the fill it rims. `block` sets a block
 * off the page (a card, a list group, a sheet, a toast, the menu), `control`
 * a field or a quiet control off its block (secondary and outline buttons,
 * chips, the tabs track, outline toggles, a choice card, an unchecked
 * checkbox). Static: never in a transition or a `hover:`/`press:` clause.
 */
export const edge = (scope: "block" | "control") =>
  ({
    borderWidth: edgeWidth,
    borderColor: scope === "block" ? "border-subtle" : "border-control",
  }) as const

/**
 * A hairline rule along a row's top, splitting the rows of one block
 * (design/0005): the block edge's tone, as every rule (design/0003), and none
 * on a block's first row or on the row right under a group label.
 */
export const rowRule = (first: boolean) =>
  ({
    borderTopWidth: first ? 0 : edgeWidth,
    borderTopColor: "border-subtle",
  }) as const

/**
 * The kit's control heights, a step under fazole.fit's 32/44/56 so a small
 * display holds more (design/0007): `sm` 28 for a chip or a small action,
 * `md` 40 for a field or a button (a finger's target, 48 with its
 * `hitSlop`), `lg` 48 for a screen's main action or a list row.
 */
export const control = {
  sm: 28,
  md: 40,
  lg: 48,
} as const

/**
 * `text-xs` … `text-3xl`: the body font's tokens, whose size and line height
 * are Tailwind's (`sm` 14/20, `xs` 12/16). Tamagui takes a line height from
 * the font only when asked, so set both, as web's `text-*` does:
 * `fontSize={fontSize.sm} lineHeight={fontSize.sm}`. Never a numeric
 * `lineHeight` (Tamagui reads it as a size token).
 */
export const fontSize = {
  xs: "xs",
  sm: "sm",
  base: "base",
  lg: "lg",
  xl: "xl",
  "2xl": "2xl",
  "3xl": "3xl",
} as const

/**
 * `font-normal`/`medium`/`semibold`/`bold` on Manrope's three faces, as
 * Linky's (`regular`, `semibold`, `bold`): `medium` is the semibold face,
 * the only weights the app bundles.
 */
export const fontWeight = {
  normal: "400",
  medium: "600",
  semibold: "600",
  bold: "700",
} as const

/** `max-w-md`/`max-w-xl`: the column web lays its screens out in on a wide window. */
export const maxWidth = {
  md: 448,
  xl: 576,
} as const

/**
 * The kit's transition presets, in ms: `fast` is a fill fading between rest,
 * hover and press (`animations.ts`, `animations.web.ts`, `ui/press-fill.tsx`);
 * `slide` is Linky's `base`, the menu and tabs pill moving to the active
 * entry (ease-out cubic).
 */
export const duration = {
  fast: 150,
  slide: 220,
} as const
