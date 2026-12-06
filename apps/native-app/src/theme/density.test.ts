import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"
import { control } from "./tokens"
import { withSmallerType } from "./type-scale"

/** design/0007: the kit a step denser than fazole.fit's, for a small display. */

const appDir = path.resolve(import.meta.dirname, "../..")
const srcDir = path.join(appDir, "src")

const sourceFiles = (): ReadonlyArray<string> =>
  readdirSync(srcDir, { recursive: true })
    .map(String)
    .filter((file) => /\.tsx?$/u.test(file) && !/\.test\.tsx?$/u.test(file))

const offending = (pattern: RegExp): ReadonlyArray<string> =>
  sourceFiles().flatMap((file) =>
    readFileSync(path.join(srcDir, file), "utf8")
      .split("\n")
      .flatMap((line, index) =>
        pattern.test(line) ? [`${file}:${index + 1}: ${line.trim()}`] : []
      )
  )

describe("density", () => {
  test("the kit's controls are 28, 40 and 48 high", () => {
    expect(control).toEqual({ sm: 28, md: 40, lg: 48 })
  })

  test("the type scale is a step under Tailwind's", () => {
    const font = withSmallerType({
      size: { xs: 12, sm: 14, base: 16, lg: 18, "2xl": 24, true: 16 },
      lineHeight: { xs: 16, sm: 20, base: 24 },
    })
    expect(font.size).toEqual({
      xs: 11,
      sm: 13,
      base: 15,
      lg: 17,
      "2xl": 22,
      true: 15,
    })
    expect(font.lineHeight).toEqual({ xs: 15, sm: 18, base: 22 })
  })

  test("the body and heading fonts take the smaller type scale", () => {
    const config = readFileSync(path.join(appDir, "tamagui.config.ts"), "utf8")
    expect(config).toContain("body: withSmallerType(")
    expect(config).toContain("heading: withSmallerType(")
  })

  // A skeleton standing in for something other than a control (a chat
  // bubble) keeps its own height.
  test("a control's height comes from the control tokens, not fazole's 44 or 56", () => {
    expect(
      offending(
        /^(?!.*<Skeleton).*\b(?:minH|h|height|minHeight)(?:=\{|: )(?:44|56)\b/u
      )
    ).toEqual([])
  })

  test("text sizes come from the type scale, not a number of their own", () => {
    expect(offending(/\bfontSize=\{1[1-6]\}/u)).toEqual([])
  })
})
