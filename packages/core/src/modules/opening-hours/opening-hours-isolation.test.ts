import { existsSync, readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"

/**
 * Whoever holds the opening hours owner's readonly half reads its whole
 * history, every earlier and deleted value included, so nothing that is not
 * meant to be public may ever be written there (opening-hours/0005). The
 * actions write only under the owner their type demands; the guard is a
 * source scan that no other file writes the three tables.
 */

const repoRoot = path.resolve(import.meta.dirname, "../../../../..")

const writer =
  "packages/core/src/modules/opening-hours/opening-hours-actions.ts"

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

// `evolu.insert`, `update` or `upsert` with one of the table names as its first argument.
const writesOpeningHours =
  /\b(?:insert|update|upsert)\(\s*["']openingHours(?:Season|Exception)?["']/u

const writers = () =>
  sourceFiles.filter((file) =>
    writesOpeningHours.test(readFileSync(path.join(repoRoot, file), "utf8"))
  )

describe("the opening hours tables are isolated", () => {
  test("only opening-hours-actions.ts writes them", () => {
    expect(writers()).toEqual([writer])
  })
})
