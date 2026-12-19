import { oklchToHex } from "./oklch.ts"
import { palette } from "./palette.ts"

type Palette = (typeof palette)["light" | "dark"]

/**
 * Tones web picks with a `dark:` class, which a Tamagui variant cannot
 * express: each is one theme key with a light and a dark value. The first
 * two are fazole.fit's fills (`tokens.ts`'s `shape`), on web's palette.
 */
type Tones = Record<
  | "surface-raised"
  | "neutral-soft"
  | "card"
  | "accent-text"
  | "button-outline"
  | "button-outline-pressed"
  | "button-ghost-pressed"
  | "destructive-tint"
  | "destructive-tint-pressed"
  | "input-bg"
  | "input-disabled"
  | "switch-track-off"
  | "switch-thumb-on"
  | "switch-thumb-off"
  | "radio-checked-fill"
  | "radio-checked-ring"
  | "radio-dot"
  | "tabs-trigger"
  | "tabs-thumb"
  | "track"
  | "tile"
  | "tile-primary-10"
  | "tile-primary-15"
  | "tile-info-10"
  | "tile-accent"
  | "accent-soft"
  | "nav-bar"
  | "border-subtle"
  | "border-control"
  | StatusFill
  | TableTone
  | PhotoTone,
  string
>

/**
 * The home's table tiles (navigation/0016): an occupied table in the gold,
 * one being paid in the info tone, each with its fill under the finger; the
 * ink of a badge drawn in `info`; and `overdue`, a bill open 12 hours, which
 * on the dark page's gold reads 2.9:1 in `destructive`. Stronger than
 * `tile-primary-10`, which on the dark page read as a muddy olive beside a
 * free table's bare edge.
 */
type TableTone =
  | "occupied"
  | "occupied-pressed"
  | "paying"
  | "paying-pressed"
  | "on-info"
  | "overdue"

/**
 * A status color as a fill (a row's stripe, a dot, the paid screen's disc):
 * web's own 500s on both pages, which `lightStatus` deepens only for text
 * and icons (design/0008).
 */
type StatusFill = "warning-fill" | "success-fill" | "info-fill"

const statusFills = (colors: Palette): Record<StatusFill, string> => ({
  "warning-fill": colors.warning,
  "success-fill": colors.success,
  "info-fill": colors.info,
})

/**
 * What is drawn over a library picture filling a tile (the bill's item
 * grid): white text on a dark scrim, whatever the page, and the picture
 * dimmed a little on the dark page, where a bright photo would glare.
 */
type PhotoTone =
  | "photo-foreground"
  | "photo-foreground-85"
  | "photo-shadow"
  | "photo-scrim"
  | "photo-scrim-55"
  | "photo-scrim-0"
  | "photo-dim"
  | "photo-pressed"
  | "photo-control"
  | "photo-control-pressed"

/** `#rrggbb` at `alpha`, as `#rrggbbaa`. */
const withAlpha = (hex: string, alpha: number): string =>
  `${hex}${Math.round(alpha * 255)
    .toString(16)
    .padStart(2, "0")}`

/**
 * The picture tones: the same on both pages but for `dim`, the black veil
 * that takes a picture down to about 82 % brightness on the dark page. The
 * scrim is a near-black of the dark page's hue, from 0.82 at the tile's
 * bottom through 0.55 to nothing (`ItemBrick` lays out the stops); a
 * pressed picture darkens under the finger rather than taking `card-ring`;
 * a control on it is a translucent white disc.
 */
const photoTones = (dim: number): Record<PhotoTone, string> => {
  const scrim = "#0e1012"
  return {
    "photo-foreground": white,
    "photo-foreground-85": withAlpha(white, 0.85),
    "photo-shadow": withAlpha("#000000", 0.35),
    "photo-scrim": withAlpha(scrim, 0.82),
    "photo-scrim-55": withAlpha(scrim, 0.55),
    "photo-scrim-0": withAlpha(scrim, 0),
    "photo-dim": withAlpha("#000000", dim),
    "photo-pressed": withAlpha(scrim, 0.15),
    "photo-control": withAlpha(white, 0.22),
    "photo-control-pressed": withAlpha(white, 0.34),
  }
}

/**
 * The light page: a barely warm off-white a step below web's `:root`
 * background (`#fbfaf7`, L 0.985), under white blocks, as Linky's light
 * theme lays its `surface` on `slate100`. Two rules make it one system:
 *
 * - One faint warmth. The page and `muted` lean to the gold's hue (95, the
 *   accent's 88 rounded off) at a chroma too low to read as beige, the warmth
 *   of the landing and web's page; the ink, its veils and the edges stay the
 *   cool `#1c232c` and mostly lie inside white blocks, where the warm page
 *   cannot muddy them. The dark page keeps its cool hue: the two are never
 *   seen side by side (design/0006).
 * - One direction. A block on the page — a card, a tile, a panel — is lifted
 *   above it, lighter, as on the dark page; a field, a chip or a secondary
 *   button sinks into the block. The `tile*` keys are a block that is not a
 *   `Card`: white here, the neutral fill on the dark page.
 *
 * The page sits at L 0.96 rather than the devices prototype's 0.97, so a
 * white card still stands off it on a cheap terminal's screen in daylight.
 * `app.config.ts`'s splash and `public/index.html` paint the same page
 * before the app does (`themes.test.ts`).
 */
const lightPage = { l: 0.96, c: 0.005, h: 95 } as const
const white = "#ffffff"
/** An occupied table on the light page, the tile spec's `#FBE7A6`. */
const lightOccupied = "#fbe7a6"
/** A table being paid on the light page: web's violet at 18 % over white. */
const lightPaying = (colors: Palette) =>
  opaqueOver(withAlpha(colors.info, 0.18), white)
const lightMuted = { ...lightPage, l: 0.975 } as const

/**
 * Secondary text on the light page: web's `#6e757e` reads 4.1:1 there, under
 * WCAG AA; this deeper slate of the same hue reads 5.3:1 (`themes.test.ts`).
 */
const lightMutedForeground = "#5f666f"

/** Web's light neutrals, on Finito's page. */
const lightSurfaces = {
  popover: white,
  "muted-foreground": lightMutedForeground,
  "muted-foreground-30": withAlpha(lightMutedForeground, 0.3),
  muted: oklchToHex({ ...lightMuted, alpha: 1 }),
  "muted-50": oklchToHex({ ...lightMuted, alpha: 0.5 }),
  "muted-20": oklchToHex({ ...lightMuted, alpha: 0.2 }),
} as const satisfies Partial<Record<keyof Palette, string>>

/**
 * The status colors as text and icons on a light page (design/0008): web's
 * Tailwind 500s (`yellow`, `emerald`, `violet`) read 1.9, 2.5 and 4.4:1 on
 * white, so a "paid twice" badge or an open bill's icon washed out. The
 * light page takes the same families' 700s, AA on white and on their own
 * `-10` tints, which stay the 500s'; the dark page keeps web's.
 */
const lightStatus = {
  warning: "#a65f00",
  success: "#007a55",
  info: "#7008e7",
} as const satisfies Partial<Record<keyof Palette, string>>

/**
 * A translucent `#rrggbbaa` tone laid on `base`, as one opaque color: a tint
 * on a white tile, which over the page would read as beige.
 */
const opaqueOver = (tone: string, base: string): string => {
  const channel = (hex: string, index: number) =>
    Number.parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16)
  const alpha = tone.length === 9 ? channel(tone, 3) / 255 : 1
  return `#${[0, 1, 2]
    .map((index) =>
      Math.round(
        channel(tone, index) * alpha + channel(base, index) * (1 - alpha)
      )
        .toString(16)
        .padStart(2, "0")
    )
    .join("")}`
}

/**
 * The light page's fills inside the cards and on the page: one veil of the
 * ink, in the dark page's order — `neutral-soft` < `surface-raised` <
 * pressed — so a secondary button stays louder than a field. The steps are
 * about 40 % of the dark page's, which loses its near-black differences on a
 * phone where a light one does not.
 */
const lightVeil = (alpha: number) =>
  oklchToHex({ l: 0.2, c: 0.02, h: 260, alpha })

const lightTones = (colors: Palette): Tones => ({
  // fazole.fit's `surfaceRaised` (a secondary button, a list's raised tile)
  // and `neutralSoft` (a field, an outline button, a pressed ghost): fills
  // where web draws a border.
  "surface-raised": lightVeil(0.075),
  "neutral-soft": lightVeil(0.06),
  // A sheet above the page.
  card: white,
  // The gold as text or an icon on a light page: the landing's
  // `--landing-ink` and the flyer's gold text.
  "accent-text": oklchToHex(lightInk),
  // ui/button outline: fazole has no outline; it is the neutral fill.
  "button-outline": lightVeil(0.06),
  "button-outline-pressed": lightVeil(0.105),
  // ui/button ghost: pressed, the neutral fill
  "button-ghost-pressed": lightVeil(0.06),
  // ui/button and ui/badge destructive: `bg-destructive/10`, button `hover:bg-destructive/20`
  "destructive-tint": colors["destructive-10"],
  "destructive-tint-pressed": colors["destructive-20"],
  // ui/input: fazole's filled field, `neutralSoft`; disabled dims it
  "input-bg": lightVeil(0.06),
  "input-disabled": lightVeil(0.06),
  // ui/switch (design/0005): off, an ink veil under a white thumb; on, the
  // gold under an ink thumb, which a white one would wash out
  "switch-track-off": lightVeil(0.18),
  "switch-thumb-on": colors.foreground,
  "switch-thumb-off": white,
  // ui/radio-group checked (design/0005): an ink ring round an ink dot,
  // on whatever fill it sits on
  "radio-checked-fill": withAlpha(white, 0),
  "radio-checked-ring": colors.foreground,
  "radio-dot": colors.foreground,
  // ui/tabs trigger: `text-foreground/60`; the active one is ink on the
  // raised thumb, a white block on the track (design/0015)
  "tabs-trigger": colors["foreground-60"],
  "tabs-thumb": white,
  // The empty part of a chart's bar, a heatmap cell or a stepper's line:
  // web's `bg-muted`, which on a light page is paler than the card it sits on.
  track: lightVeil(0.085),
  // A block that is not a `Card` (a table tile, a panel on the page) and
  // its tints, laid on white.
  tile: white,
  "tile-primary-10": opaqueOver(lightAccent["primary-10"], white),
  "tile-primary-15": opaqueOver(lightAccent["primary-15"], white),
  "tile-info-10": opaqueOver(colors["info-10"], white),
  "tile-accent": opaqueOver(lightAccent.accent, white),
  // A row marked inside a card (the catalog editor's queued and just saved
  // rows): the gold at half the accent's strength, so several in a row stay
  // rows rather than a block of their own.
  "accent-soft": oklchToHex({ ...gold, alpha: 0.07 }),
  // The menu's fill, the bottom tab bar (a block like Linky's `TabBar` on
  // `surface`) and the wide window's rail alike.
  "nav-bar": white,
  // The kit's edges (design/0003, `tokens.ts`'s `edge`): a veil of the ink
  // that composites over whatever fill it rims, a block's on the page and a
  // field's or quiet control's inside a block.
  "border-subtle": lightVeil(0.12),
  "border-control": lightVeil(0.08),
  // The tile spec's pale gold, and the info tone a little under a fifth
  // over white, where secondary text still reads at AA.
  occupied: lightOccupied,
  "occupied-pressed": opaqueOver(lightVeil(0.08), lightOccupied),
  paying: lightPaying(colors),
  "paying-pressed": opaqueOver(lightVeil(0.08), lightPaying(colors)),
  "on-info": white,
  overdue: colors.destructive,
  ...photoTones(0),
  ...statusFills(colors),
})

/**
 * The dark page, a step below web's `.dark` background (`#101214`, L 0.18),
 * so the blocks on it stand further off: the fills keep their shade and only
 * the page sinks. Not black: an OLED smears pure black when the page scrolls.
 * `app.config.ts`'s dark splash and `public/index.html` paint the same color
 * before the app does (`themes.test.ts`).
 */
const darkPage = { l: 0.15, c: 0.005, h: 248 } as const

/** Each mode's page and the overlays derived from it, over web's. */
const pageColors = (page: { l: number; c: number; h: number }) =>
  ({
    background: oklchToHex({ ...page, alpha: 1 }),
    "background-60": oklchToHex({ ...page, alpha: 0.6 }),
    "background-70": oklchToHex({ ...page, alpha: 0.7 }),
  }) as const satisfies Partial<Record<keyof Palette, string>>

/**
 * The dark page's fills: one veil of the light ink over the background, in
 * light's order — `card` < `neutral-soft` < `surface-raised` < pressed — so a
 * secondary button stays louder than a field, as on a light page. The steps
 * are well over light's, more than Linky's dark theme takes: on a phone a
 * dark page loses its near-black differences to glass glare and low
 * brightness. The alphas are set over `darkPage`; a darker page needs
 * stronger veils for the same shade.
 */
const darkVeil = (alpha: number) =>
  oklchToHex({ l: 0.95, c: 0.005, h: 260, alpha })

const darkTones = (colors: Palette): Tones => ({
  "surface-raised": darkVeil(0.13),
  "neutral-soft": darkVeil(0.105),
  card: darkVeil(0.085),
  "accent-text": oklchToHex({ l: 0.86, c: 0.15, h: 88, alpha: 1 }),
  "button-outline": darkVeil(0.105),
  "button-outline-pressed": darkVeil(0.165),
  "button-ghost-pressed": darkVeil(0.105),
  // `dark:bg-destructive/20 dark:hover:bg-destructive/30`
  "destructive-tint": colors["destructive-20"],
  "destructive-tint-pressed": colors["destructive-30"],
  "input-bg": darkVeil(0.105),
  "input-disabled": colors["input-80"],
  // `dark:data-unchecked:bg-input/80`, thumb `dark:data-checked:bg-primary-foreground
  // dark:data-unchecked:bg-foreground`
  "switch-track-off": colors["input-80"],
  "switch-thumb-on": colors["primary-foreground"],
  "switch-thumb-off": colors.foreground,
  // ui/radio-group checked: web's `bg-primary` circle with a
  // `primary-foreground` dot (the ring is the fill's own color)
  "radio-checked-fill": darkAccent.primary,
  "radio-checked-ring": darkAccent.primary,
  "radio-dot": darkAccent["primary-foreground"],
  // `dark:bg-input/30`
  // `dark:text-muted-foreground`; the thumb a grey a step above the track
  "tabs-trigger": colors["muted-foreground"],
  "tabs-thumb": colors.muted,
  track: colors.muted,
  tile: darkVeil(0.105),
  "tile-primary-10": darkAccent["primary-10"],
  "tile-primary-15": darkAccent["primary-15"],
  "tile-info-10": colors["info-10"],
  "tile-accent": darkAccent.accent,
  "accent-soft": oklchToHex({ ...gold, alpha: 0.07 }),
  "nav-bar": darkVeil(0.13),
  "border-subtle": darkVeil(0.08),
  "border-control": darkVeil(0.06),
  // No more gold than a long bill's time in `warning` still reads on at
  // 3.9:1 where it is lightest: over the plan's card (navigation/0018).
  occupied: oklchToHex({ ...gold, alpha: 0.17 }),
  "occupied-pressed": oklchToHex({ ...gold, alpha: 0.3 }),
  paying: withAlpha(colors.info, 0.22),
  "paying-pressed": withAlpha(colors.info, 0.3),
  // The dark page's own near-black on web's light blue.
  "on-info": oklchToHex({ ...darkPage, alpha: 1 }),
  // The tile spec's light red.
  overdue: "#ff6b78",
  ...photoTones(0.18),
  ...statusFills(colors),
})

/**
 * Finito's accent: the gold of the logo's rim, as finito.fit's landing
 * (`apps/landing/src/features/landing/landing.css`, `.landing`) and the
 * printed flyer draw their buttons, the same oklch values. It replaces web's
 * orange `primary` and everything derived from it; `palette.ts` keeps web's
 * palette for the `palette.test.ts` derivation, and the override is applied
 * here.
 *
 * Both pages take the same yellow under the same dark ink (10:1), as the
 * landing does: a gold deep enough to carry a white label turns brown. Where
 * the gold itself is the text or an icon on a light page it deepens to
 * `lightInk`, an olive gold that holds its hue and meets AA as text on white
 * and on the accent's tint (about 6:1, design/0008), and on a table's gold
 * and info fills, where a near reservation reads in it (reservation/0008);
 * the flyer's lighter mustard (3.1:1) washed out under a selected toggle's
 * label.
 */
const gold = { l: 0.83, c: 0.16, h: 88, alpha: 1 } as const
const lightInk = { l: 0.5, c: 0.12, h: 88, alpha: 1 } as const

const brandAccent = (
  tone: typeof gold,
  foreground: { l: number; c: number; h: number }
) =>
  ({
    primary: oklchToHex(tone),
    "primary-foreground": oklchToHex({ ...foreground, alpha: 1 }),
    ring: oklchToHex(tone),
    accent: oklchToHex({ ...tone, alpha: 0.14 }),
    "primary-pressed": oklchToHex({ ...tone, alpha: 0.8 }),
    "primary-5": oklchToHex({ ...tone, alpha: 0.05 }),
    "primary-10": oklchToHex({ ...tone, alpha: 0.1 }),
    "primary-15": oklchToHex({ ...tone, alpha: 0.15 }),
    "primary-20": oklchToHex({ ...tone, alpha: 0.2 }),
    "primary-30": oklchToHex({ ...tone, alpha: 0.3 }),
    "primary-foreground-70": oklchToHex({ ...foreground, alpha: 0.7 }),
  }) as const satisfies Partial<Record<keyof Palette, string>>

const goldInk = { l: 0.22, c: 0.02, h: 80 } as const
const lightAccent = brandAccent(gold, goldInk)
const darkAccent = brandAccent(gold, goldInk)

/**
 * Finito's statistics read in the gold alone: one ramp of it for every
 * series, from the full accent to its palest tint, so a chart carries no
 * second hue. Light pages lead a step deeper than the accent, which is a
 * little pale to lead on white, and dark pages run down from it; both keep
 * the accent's hue, so no series turns brown.
 */
const goldRamp = (mode: "light" | "dark") => {
  const lightness =
    mode === "light"
      ? [0.72, 0.79, 0.85, 0.89, 0.92, 0.95]
      : [0.83, 0.74, 0.65, 0.56, 0.47, 0.39]
  const chroma =
    mode === "light"
      ? [0.15, 0.16, 0.15, 0.12, 0.09, 0.06]
      : [0.16, 0.15, 0.14, 0.12, 0.1, 0.08]
  return Object.fromEntries(
    lightness.map((l, index) => [
      `chart-${index + 1}`,
      oklchToHex({ l, c: chroma[index] ?? 0.1, h: gold.h, alpha: 1 }),
    ])
  ) as Record<`chart-${1 | 2 | 3 | 4 | 5 | 6}`, string>
}

/**
 * The web palette as Tamagui theme keys, with Finito's gold over its
 * primary and its own pages. Tamagui `Text` reads `color`, so
 * `foreground` is exposed under both names; `border` would clash with the
 * shorthand, so it becomes `border-color`.
 */
const appTheme = (
  { foreground, border, ...colors }: Palette,
  tones: Tones,
  mode: "light" | "dark"
) => ({
  ...colors,
  ...(mode === "dark"
    ? pageColors(darkPage)
    : { ...pageColors(lightPage), ...lightSurfaces, ...lightStatus }),
  ...(mode === "dark" ? darkAccent : lightAccent),
  ...goldRamp(mode),
  foreground,
  color: foreground,
  "border-color": border,
  ...tones,
})

export const appThemes = {
  light: appTheme(palette.light, lightTones(palette.light), "light"),
  dark: appTheme(palette.dark, darkTones(palette.dark), "dark"),
}

/** A theme key a native color prop accepts. */
export type ThemeColor = keyof (typeof appThemes)["dark"]
