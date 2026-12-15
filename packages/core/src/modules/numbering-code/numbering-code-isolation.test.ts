import { existsSync, readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"

/**
 * A code given twice repeats numbers on two devices (device/0001), so only
 * `numbering-code-actions.ts`, under its lock, writes assignments and reservations.
 */

const repoRoot = path.resolve(import.meta.dirname, "../../../../..")
const writer =
  "packages/core/src/modules/numbering-code/numbering-code-actions.ts"

const scannedRoots = [
  "packages/core/src",
  "packages/app-shared/src",
  "apps/web-app/src",
  "apps/web-app/api",
  "apps/native-app/src",
  "apps/native-app/app",
  "apps/cli/src",
].filter((root) => existsSync(path.join(repoRoot, root)))

const sourceFiles = scannedRoots.flatMap((root) =>
  readdirSync(path.join(repoRoot, root), { recursive: true })
    .map(String)
    .filter((file) => /\.tsx?$/u.test(file))
    .map((file) => path.join(root, file).split(path.sep).join("/"))
)

const writesNumberingCodes =
  /\b(?:insert|update|upsert)\(\s*["'](?:numberingCode|usedNumberingCode)["']/u

describe("the numbering code table is isolated", () => {
  test("only numbering-code-actions.ts writes it", () => {
    expect(
      sourceFiles.filter((file) =>
        writesNumberingCodes.test(
          readFileSync(path.join(repoRoot, file), "utf8")
        )
      )
    ).toEqual([writer])
  })
})
