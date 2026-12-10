import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { dirname, join, relative, resolve } from "node:path"
import { describe, expect, test } from "vitest"

const sourceRoot = import.meta.dirname

const sourceFiles = (directory: string): ReadonlyArray<string> =>
  readdirSync(directory).flatMap((name) => {
    const path = join(directory, name)
    return statSync(path).isDirectory()
      ? sourceFiles(path)
      : /\.tsx?$/u.test(name)
        ? [path]
        : []
  })

const isClientModule = (path: string) =>
  /^\s*["']use client["']/u.test(readFileSync(path, "utf8"))

/**
 * What a client component must not pull into the browser: the copy (all of
 * it, in every language), the help guides' content, and this landing's site
 * module, which builds the copy. The server renders with them and hands a
 * client component the strings it shows.
 */
const forbidden = (target: string): boolean => {
  const path = relative(sourceRoot, target)
  return (
    path.startsWith("i18n/") ||
    path.startsWith("features/help/guides/") ||
    path === "features/help/help-guides.ts" ||
    path === "core/landing-copy.ts" ||
    path === "core/landing-site.ts" ||
    path === "core/landing-sites.ts" ||
    (target.includes("app-shared/src/i18n/") &&
      !target.endsWith("language-schema.ts"))
  )
}

// `import type` and `export type` leave nothing behind; any other import,
// even one naming only types inline, stays (`verbatimModuleSyntax`).
const importPattern =
  /(?:^|\n)\s*(?:import|export)\s+(?!type\s)(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/gu

const resolveImport = (from: string, specifier: string): string | undefined => {
  if (specifier.startsWith("@payky/app-shared/i18n/")) {
    return specifier.replace("@payky/app-shared/", "/app-shared/src/")
  }
  const base = specifier.startsWith("@/")
    ? join(sourceRoot, specifier.slice(2))
    : specifier.startsWith(".")
      ? resolve(dirname(from), specifier)
      : undefined
  if (base === undefined) return undefined
  return [base, `${base}.ts`, `${base}.tsx`].find(
    (candidate) => existsSync(candidate) && statSync(candidate).isFile()
  )
}

/** Every module `root` brings into the browser, and the forbidden ones. */
const forbiddenImportsOf = (root: string): ReadonlyArray<string> => {
  const seen = new Set<string>([root])
  const queue = [root]
  const found: string[] = []
  for (let path = queue.shift(); path !== undefined; path = queue.shift()) {
    const source = readFileSync(path, "utf8")
    for (const match of source.matchAll(importPattern)) {
      const specifier = match[1] ?? match[2]
      if (specifier === undefined) continue
      const target = resolveImport(path, specifier)
      if (target === undefined || seen.has(target)) continue
      seen.add(target)
      if (forbidden(target)) {
        found.push(`${relative(sourceRoot, path)} -> ${specifier}`)
      } else if (target.startsWith(sourceRoot)) {
        queue.push(target)
      }
    }
  }
  return found
}

describe("client components", () => {
  const clientModules = sourceFiles(sourceRoot).filter(
    (path) => !path.includes(".test.") && isClientModule(path)
  )

  test("are there to check", () => {
    expect(clientModules.map((path) => relative(sourceRoot, path))).toContain(
      "features/landing/landing-header-menus.tsx"
    )
  })

  // landing/0002: the content renders on the server; an island gets the
  // strings it shows as props, so the copy never ships as JavaScript.
  test.each(clientModules.map((path) => relative(sourceRoot, path)))(
    "%s imports no copy, guide or site resources",
    (path) => {
      expect(forbiddenImportsOf(join(sourceRoot, path))).toEqual([])
    }
  )

  // A server component gets a reference for whatever it imports from a
  // client module, which renders only as a component: an object, a function
  // or a constant from there arrives undefined in the browser.
  test("are imported from the server as components only", () => {
    const serverModules = sourceFiles(sourceRoot).filter(
      (path) => !path.includes(".test.") && !isClientModule(path)
    )
    const valueImport =
      /(?:^|\n)import\s+(?!type\s)\{([^}]*)\}\s+from\s+["']([^"']+)["']/gu
    const misuses = serverModules.flatMap((path) =>
      [...readFileSync(path, "utf8").matchAll(valueImport)].flatMap(
        ([, names = "", specifier = ""]) => {
          const target = resolveImport(path, specifier)
          if (
            target === undefined ||
            !target.startsWith(sourceRoot) ||
            !isClientModule(target)
          ) {
            return []
          }
          return names
            .split(",")
            .map((name) => name.trim())
            .filter((name) => name !== "" && !name.startsWith("type "))
            .filter((name) => !/^[A-Z]/u.test(name))
            .map((name) => `${relative(sourceRoot, path)}: ${name}`)
        }
      )
    )
    expect(misuses).toEqual([])
  })
})

// landing/0022: a link between the landing's documents is a plain `<a>`,
// a document load the browser prerenders on intent; Next's client router,
// which moves by fetching the next page's payload and scripts in a row,
// was slower on a slow phone.
test("links between documents are document loads: nothing imports next/link", () => {
  const importers = sourceFiles(sourceRoot).filter((path) =>
    [...readFileSync(path, "utf8").matchAll(importPattern)].some(
      (match) => (match[1] ?? match[2]) === "next/link"
    )
  )
  expect(importers.map((path) => relative(sourceRoot, path))).toEqual([])
})
