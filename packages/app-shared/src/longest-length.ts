export const longestLength = (texts: ReadonlyArray<string>): number =>
  Math.max(0, ...texts.map((text) => text.length))
