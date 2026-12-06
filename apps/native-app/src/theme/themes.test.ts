import { readFileSync } from "node:fs"
import path from "node:path"
import { expect, test } from "vitest"
import { palette } from "./palette"
import { appThemes } from "./themes"

/**
 * The splash (`app.config.ts`), the PWA shell (`public/index.html`) and the
 * installed PWA's manifest paint the page and the system bar before the app
 * does, with the theme's `background` written out as a literal; this keeps
 * them on it when the theme moves. Once running, the app sets the bar itself
 * (`src/platform/browser-theme-color.web.ts`).
 */

const appDir = path.resolve(import.meta.dirname, "../..")
const read = (file: string) => readFileSync(path.join(appDir, file), "utf8")

test("the splash paints each theme's background", () => {
  const config = read("app.config.ts")
  expect(config).toContain(`backgroundColor: "${appThemes.light.background}"`)
  expect(config).toContain(
    `dark: { image: "./assets/app-icon.png", backgroundColor: "${appThemes.dark.background}" }`
  )
})

test("the PWA shell paints each theme's background", () => {
  const html = read("public/index.html")
  for (const [mode, theme] of Object.entries(appThemes)) {
    expect(html).toContain(
      `<meta name="theme-color" content="${theme.background}" media="(prefers-color-scheme: ${mode})" />`
    )
    expect(html).toContain(`background: ${theme.background};`)
  }
})

test("the installed PWA's manifest paints the dark page", () => {
  // A manifest takes one color, not one per scheme, so it takes the dark
  // page: the launch splash and the bar until the shell's `theme-color`
  // takes over.
  const manifest = JSON.parse(read("public/manifest.webmanifest"))
  expect(manifest.background_color).toBe(appThemes.dark.background)
  expect(manifest.theme_color).toBe(appThemes.dark.background)
})

/** `#rrggbb(aa)` as rgba channels. */
const channels = (hex: string) =>
  [0, 1, 2, 3].map((index) =>
    index === 3 && hex.length === 7
      ? 255
      : Number.parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16)
  )
// A `#rrggbb(aa)` laid on an opaque rgb.
const over = (hex: string, base: ReadonlyArray<number>) => {
  const [r = 0, g = 0, b = 0, a = 255] = channels(hex)
  return [r, g, b].map(
    (channel, index) => (channel * a) / 255 + (base[index] ?? 0) * (1 - a / 255)
  )
}
const luminance = (rgb: ReadonlyArray<number>) => {
  const [r = 0, g = 0, b = 0] = rgb.map((channel) => {
    const value = channel / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: ReadonlyArray<number>, b: ReadonlyArray<number>) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return ((high ?? 0) + 0.05) / ((low ?? 0) + 0.05)
}

/**
 * The kit's edges (design/0003) are decorative: a rim a little off the fill
 * it sits on, about one step of the theme's fills, never a line a block is
 * drawn with. The band holds "unobtrusive" as a number; web's `border`
 * (`border-color`) is 2.77:1 on a dark card, far outside it.
 */
test("an edge stays mild on the fills it rims, in both themes", () => {
  for (const [mode, theme] of Object.entries(appThemes)) {
    const page = over(theme.background, [0, 0, 0])
    const card = over(theme.card, page)
    const fills = {
      card,
      "input-bg": over(theme["input-bg"], card),
      "surface-raised": over(theme["surface-raised"], card),
    }
    for (const edge of ["border-subtle", "border-control"] as const)
      for (const [name, fill] of Object.entries(fills)) {
        const ratio = contrast(over(theme[edge], fill), fill)
        expect(ratio, `${mode} ${edge} on ${name}`).toBeGreaterThanOrEqual(1.1)
        expect(ratio, `${mode} ${edge} on ${name}`).toBeLessThanOrEqual(1.6)
      }
  }
})

/**
 * design/0005: on a light page the switch's checked thumb and the radio's
 * checked ring and dot are the ink, the unchecked track an ink veil; the dark
 * page keeps web's switch and radio exactly.
 */
test("a light switch and radio draw the ink; the dark page keeps web's", () => {
  const { light, dark } = appThemes
  expect(light["switch-thumb-on"]).toBe(light.foreground)
  expect(light["switch-thumb-off"]).toBe("#ffffff")
  expect(light["switch-track-off"]).toMatch(/^#[0-9a-f]{6}2e$/u)
  expect(light["radio-checked-ring"]).toBe(light.foreground)
  expect(light["radio-dot"]).toBe(light.foreground)
  expect(light["radio-checked-fill"]).toMatch(/00$/u)
  // Web's `.dark` primary-foreground, under the gold override.
  expect(dark["switch-thumb-on"]).toBe(palette.dark["primary-foreground"])
  expect(dark["switch-thumb-off"]).toBe(dark.foreground)
  expect(dark["switch-track-off"]).toBe(dark["input-80"])
  expect(dark["radio-checked-fill"]).toBe(dark.primary)
  expect(dark["radio-checked-ring"]).toBe(dark.primary)
  expect(dark["radio-dot"]).toBe(dark["primary-foreground"])
})

/**
 * design/0006: the light page is a barely warm off-white, its secondary text
 * meets WCAG AA on the page and on a card, and a white card still stands off
 * the page; the dark page keeps web's secondary text.
 */
test("light secondary text meets AA and a card stands off the page", () => {
  const { light, dark } = appThemes
  const page = over(light.background, [0, 0, 0])
  const card = over(light.card, page)
  const text = over(light["muted-foreground"], card)
  expect(contrast(text, page)).toBeGreaterThanOrEqual(4.5)
  expect(contrast(text, card)).toBeGreaterThanOrEqual(4.5)
  expect(contrast(card, page)).toBeGreaterThanOrEqual(1.1)
  const [r = 0, , b = 0] = page
  expect(r, "the page leans warm").toBeGreaterThan(b)
  expect(dark["muted-foreground"]).toBe(palette.dark["muted-foreground"])
})

/**
 * design/0008: on the light page a status color or the gold drawn as text
 * meets WCAG AA on a card and on its own tint; the dark page keeps web's
 * status colors.
 */
test("light status colors and the gold ink meet AA as text on a card and their tint", () => {
  const { light, dark } = appThemes
  const page = over(light.background, [0, 0, 0])
  const card = over(light.card, page)
  for (const [text, tint] of [
    ["warning", "warning-10"],
    ["success", "success-10"],
    ["info", "info-10"],
    ["destructive", "destructive-10"],
    ["accent-text", "accent"],
  ] as const) {
    const ink = over(light[text], card)
    expect(contrast(ink, card), text).toBeGreaterThanOrEqual(4.5)
    expect(contrast(ink, over(light[tint], card)), text).toBeGreaterThanOrEqual(
      4.5
    )
  }
  for (const status of ["warning", "success", "info"] as const) {
    expect(dark[status]).toBe(palette.dark[status])
    expect(light[`${status}-fill`], "a fill keeps web's").toBe(
      palette.light[status]
    )
  }
})

/**
 * navigation/0016: an occupied table is the tile spec's pale gold on the
 * light page, and on an occupied or a paying tile its name, its secondary
 * text, a reservation's "in N min" (reservation/0008) and a payment badge
 * read at AA in both themes, a long or forgotten bill's time (bold) at
 * 3.9:1 or more. The grid lays a tile on the page; an area's plan
 * (navigation/0018) lays a table on the room's card, a free one in the
 * neutral fill.
 */
test("a table's tile fills keep its text readable, in both themes", () => {
  expect(appThemes.light.occupied).toBe("#fbe7a6")
  for (const [mode, theme] of Object.entries(appThemes)) {
    const page = over(theme.background, [0, 0, 0])
    const card = over(theme.card, page)
    const tiles = [
      ["free on the page", page],
      ["occupied on the page", over(theme.occupied, page)],
      ["paying on the page", over(theme.paying, page)],
      ["free on the plan", over(theme["neutral-soft"], card)],
      ["occupied on the plan", over(theme.occupied, card)],
      ["paying on the plan", over(theme.paying, card)],
    ] as const
    const minimums = [
      ["color", 4.5],
      ["muted-foreground", 4.5],
      ["accent-text", 4.5],
      ["warning", 3.9],
      ["overdue", 3.9],
    ] as const
    const unreadable = tiles.flatMap(([where, tile]) =>
      minimums.flatMap(([text, minimum]) => {
        const ratio = contrast(over(theme[text], tile), tile)
        return ratio < minimum
          ? [`${mode} ${text}, ${where}: ${ratio.toFixed(2)}`]
          : []
      })
    )
    expect(unreadable).toEqual([])
    const badge = over(theme.info, page)
    expect(
      contrast(over(theme["on-info"], badge), badge),
      `${mode} badge`
    ).toBeGreaterThanOrEqual(4.5)
  }
})
