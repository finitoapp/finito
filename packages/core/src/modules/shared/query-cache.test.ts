import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { expect, test } from "vitest"

/**
 * A query factory that takes arguments goes through `cacheQuery`, or every
 * render that calls it compiles its SQL again (evolu-utils.ts). The guard is
 * a source scan for a module-level `const x = (args) => createQuery(` or
 * `createDeviceQuery(`, the shape a new factory is written in.
 */

const repoRoot = path.resolve(import.meta.dirname, "../../../../..")

const scannedRoots = [
  "packages/core/src",
  "apps/web-app/src",
  "apps/native-app/src",
  "apps/native-app/app",
  "apps/cli/src",
]

const uncachedFactory =
  /^(?:export )?const \w+ = \([^)]+\)(?:: [^=]+)? =>\s*create(?:Device)?Query\(/gmu

test("every query factory that takes arguments is cached", () => {
  const uncached = scannedRoots.flatMap((root) =>
    readdirSync(path.join(repoRoot, root), { recursive: true })
      .map(String)
      // Tests and their fixtures build queries for one run.
      .filter(
        (file) =>
          /\.tsx?$/u.test(file) &&
          !/(?:\.test\.tsx?|test-fixtures\.ts)$|(?:^|\/)testing\//u.test(file)
      )
      .flatMap((file) => {
        const source = readFileSync(path.join(repoRoot, root, file), "utf8")
        return [...source.matchAll(uncachedFactory)].map(
          (match) => `${root}/${file}: ${match[0].split(" =")[0]}`
        )
      })
  )

  expect(uncached).toEqual([])
})
