import { existsSync, readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"

/**
 * The reservation owner is private (reservation/0001): guests' names, phones
 * and e-mails go under it and nowhere else, and nothing of it may land under
 * the app owner or a public one. The guard is a source scan, as
 * `offer-isolation.test.ts`'s: only `reservation-actions.ts` writes the
 * table, every write there names an owner (Evolu writes under the app owner
 * when none is given), and every query in `reservation-queries.ts` filters by
 * the owner it is handed.
 */

const repoRoot = path.resolve(import.meta.dirname, "../../../../..")
const moduleDir = "packages/core/src/modules/reservation"
const writer = `${moduleDir}/reservation-actions.ts`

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

// `evolu.insert`, `update` or `upsert` with the reservation table as its first argument.
const writesReservations =
  /\b(?:insert|update|upsert)\(\s*["']reservation["']/gu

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

describe("the reservation table is isolated", () => {
  test("only reservation-actions.ts writes it", () => {
    expect(
      sourceFiles.filter(
        (file) => calls(read(file), writesReservations).length > 0
      )
    ).toEqual([writer])
  })

  test("every write names an owner", () => {
    const writes = calls(read(writer), writesReservations)

    expect(writes.length).toBeGreaterThan(0)
    expect(writes.filter((write) => !/\bowner\b/u.test(write))).toEqual([])
  })

  test("every query filters by the owner it is handed", () => {
    const queries = read(`${moduleDir}/reservation-queries.ts`)
    const factories = calls(
      queries,
      /\bexport const \w+ = (?:cacheQuery\(\s*)?\(/gu
    )
    const selects = queries.match(/\bselectFrom\(/gu) ?? []
    const ownerFilters =
      queries.match(
        /\.where\(\s*"(?:\w+\.)?ownerId",\s*"=",\s*ownerId\s*\)/gu
      ) ?? []

    expect(factories.length).toBeGreaterThan(0)
    expect(
      factories.filter(
        (factory) => !/^[^(]*\((?:\s*\()?\s*ownerId: OwnerId\b/u.test(factory)
      )
    ).toEqual([])
    expect(ownerFilters.length).toBe(selects.length)
  })
})
