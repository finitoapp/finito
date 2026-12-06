/**
 * The Tailwind type scale (`xs` … `9xl`) the kit's text takes, set a step
 * smaller than Tailwind's so a small display holds more (design/0007):
 * 12/14/16 become 11/13/15, their line heights 16/20/24 become 15/18/22.
 * Tamagui's numbered sizes (`$1` …) stay as they are.
 */
export const typeScale = 0.92

const tailwindKey = /^(?:xs|sm|base|lg|\d?xl)$/u

const smallerScale = <T extends object>(scale: T): T =>
  Object.fromEntries(
    Object.entries(scale).map(([key, value]) => [
      key,
      typeof value === "number" && tailwindKey.test(key)
        ? Math.round(value * typeScale)
        : value,
    ])
  ) as T

/** `font` with its Tailwind sizes and line heights scaled by `typeScale`. */
export const withSmallerType = <
  F extends { readonly size: object; readonly lineHeight: object },
>(
  font: F
): F => ({
  ...font,
  size: smallerScale(font.size),
  lineHeight: smallerScale(font.lineHeight),
})
