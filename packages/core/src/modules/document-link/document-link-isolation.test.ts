import { existsSync, readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"

/**
 * Whoever holds a digital receipt's link reads every value its row ever
 * held, and the row must not outlive its publish. The guard is a source
 * scan: only `document-link-actions.ts` writes or reads the `documentLink`
 * table (tests aside), and every write there names an owner (Evolu writes
 * under the app owner when none is given).
 */

const repoRoot = path.resolve(import.meta.dirname, "../../../../..")
const writer =
  "packages/core/src/modules/document-link/document-link-actions.ts"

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
  "apps/document-link/src",
  "bin",
].filter((root) => existsSync(path.join(repoRoot, root)))

const sourceFiles = scannedRoots.flatMap((root) =>
  readdirSync(path.join(repoRoot, root), { recursive: true })
    .map(String)
    .filter((file) => /\.tsx?$/u.test(file))
    .map((file) => path.join(root, file).split(path.sep).join("/"))
)

const writesDocumentLink =
  /\b(?:insert|update|upsert)\(\s*["']documentLink["']/gu
const readsDocumentLink = /\bselectFrom\(\s*["']documentLink["']/u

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

describe("the documentLink table is isolated", () => {
  test("only document-link-actions.ts writes it", () => {
    expect(
      sourceFiles.filter(
        (file) => calls(read(file), writesDocumentLink).length > 0
      )
    ).toEqual([writer])
  })

  test("only document-link-actions.ts reads it, tests aside", () => {
    expect(
      sourceFiles.filter(
        (file) =>
          !file.endsWith(".test.ts") && readsDocumentLink.test(read(file))
      )
    ).toEqual([writer])
  })

  test("every write names an owner", () => {
    const writes = calls(read(writer), writesDocumentLink)

    expect(writes.length).toBeGreaterThan(0)
    expect(writes.filter((write) => !/\bowner\b/u.test(write))).toEqual([])
  })
})
