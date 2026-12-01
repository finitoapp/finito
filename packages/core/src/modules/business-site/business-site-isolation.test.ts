import { existsSync, readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"

/**
 * A site connection holds the site's token, so it must stay under the app
 * owner, encrypted, and never land under a shared owner whose readonly half
 * someone else could hold: one file is its writer, and every write there
 * names the app owner. The guard is a source scan.
 */

const repoRoot = path.resolve(import.meta.dirname, "../../../../..")

const writer =
  "packages/core/src/modules/business-site/business-site-actions.ts"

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

const read = (file: string) => readFileSync(path.join(repoRoot, file), "utf8")

// `evolu.insert`, `update` or `upsert` with the table name as its first argument.
const writes = (table: string) =>
  new RegExp(String.raw`\b(?:insert|update|upsert)\(\s*["']${table}["']`, "gu")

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

const writers = (table: string) =>
  sourceFiles.filter((file) => calls(read(file), writes(table)).length > 0)

describe("the site connection table is isolated", () => {
  test("only business-site-actions.ts writes it", () => {
    expect(writers("businessSiteConnection")).toEqual([writer])
  })

  test("every write names the app owner", () => {
    const connectionWrites = calls(
      read(writer),
      writes("businessSiteConnection")
    )

    expect(connectionWrites.length).toBeGreaterThan(0)
    expect(
      connectionWrites.filter(
        (write) => !/\bowner: (?:run\.deps\.)?evoluOwner\b/u.test(write)
      )
    ).toEqual([])
  })
})
