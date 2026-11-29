import { existsSync, readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"

/**
 * Whoever holds the site owner's readonly half reads its whole history, every
 * earlier and deleted value included, so nothing that is not meant to be
 * public may ever be written there. `saveBusinessSite` writes only what the
 * page shows, and only under the site owner its type demands; the guard is a
 * source scan that no other file writes the table.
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

// `evolu.insert`, `update` or `upsert` with the table name as its first argument.
const writesBusinessSite =
  /\b(?:insert|update|upsert)\(\s*["']businessSite["']/u

const writers = () =>
  sourceFiles.filter((file) =>
    writesBusinessSite.test(readFileSync(path.join(repoRoot, file), "utf8"))
  )

describe("the business site table is isolated", () => {
  test("only business-site-actions.ts writes it", () => {
    expect(writers()).toEqual([writer])
  })
})
