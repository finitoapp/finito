import { existsSync, readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"

/**
 * A closing is frozen at its press (closing/0005): its rows and entries are
 * written once and never again, so only `closing-actions.ts` writes the
 * three closing tables, and every write there names the owner. The guard is
 * a source scan, as the offer tables' is.
 */

const repoRoot = path.resolve(import.meta.dirname, "../../../../..")
const writer = "packages/core/src/modules/closing/closing-actions.ts"

const read = (file: string) => readFileSync(path.join(repoRoot, file), "utf8")

const scannedRoots = [
  "packages/core/src",
  "packages/app-shared/src",
  "apps/web-app/src",
  "apps/web-app/api",
  "apps/native-app/src",
  "apps/native-app/app",
  "apps/cli/src",
  "apps/business-site/src",
  "bin",
].filter((root) => existsSync(path.join(repoRoot, root)))

const sourceFiles = scannedRoots.flatMap((root) =>
  readdirSync(path.join(repoRoot, root), { recursive: true })
    .map(String)
    .filter((file) => /\.tsx?$/u.test(file))
    .map((file) => path.join(root, file).split(path.sep).join("/"))
)

// `evolu.insert`, `update` or `upsert` with a closing table as its first argument.
const writesClosings =
  /\b(?:insert|update|upsert)\(\s*["'](?:closing|closingEntry|closingSettings)["']/gu

/** The text of each call `pattern` starts, up to its closing parenthesis. */
const calls = (source: string, pattern: RegExp): ReadonlyArray<string> =>
  [...source.matchAll(pattern)].map(({ index }) => {
    let depth = 0
    for (let end = source.indexOf("(", index); end < source.length; end++) {
      if (source[end] === "(") depth++
      if (source[end] === ")" && --depth === 0)
        return source.slice(index, end + 1)
    }
    return source.slice(index)
  })

describe("the closing tables are isolated", () => {
  test("only closing-actions.ts writes them", () => {
    expect(
      sourceFiles.filter((file) => calls(read(file), writesClosings).length > 0)
    ).toEqual([writer])
  })

  test("every write names an owner", () => {
    const writes = calls(read(writer), writesClosings)

    expect(writes.length).toBeGreaterThan(0)
    expect(writes.filter((write) => !/\bowner\b/u.test(write))).toEqual([])
  })
})
