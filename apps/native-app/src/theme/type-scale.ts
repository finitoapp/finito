/**
 * The type scale the kit's text takes, set a step smaller than Tailwind's
 * and Tamagui's so a small display holds more (design/0007): 12/14/16
 * become 11/13/15, their line heights 16/20/24 become 15/18/22. Every size
 * shrinks, Tamagui's numbered ones too, so a `Text` with no `fontSize`,
 * which takes the font's default (16), is 15 like `base`.
 */
export const typeScale = 0.92

const smallerScale = <T extends object>(scale: T): T =>
  Object.fromEntries(
    Object.entries(scale).map(([key, value]) => [
      key,
      typeof value === "number" ? Math.round(value * typeScale) : value,
    ])
  ) as T

/** `font` with its sizes and line heights scaled by `typeScale`. */
export const withSmallerType = <
  F extends { readonly size: object; readonly lineHeight: object },
>(
  font: F
): F => ({
  ...font,
  size: smallerScale(font.size),
  lineHeight: smallerScale(font.lineHeight),
})
