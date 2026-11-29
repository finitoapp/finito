import { resolve } from "node:path"
import type { NextConfig } from "next"

const repositoryRoot = resolve(import.meta.dirname, "../..")

const nextConfig: NextConfig = {
  // Evolu's SQLite is a native addon, loaded by `@evolu/nodejs` at run time.
  serverExternalPackages: ["@evolu/nodejs"],
  // `@payky/core` resolves to its TypeScript source under the `development`
  // condition (`next dev`) and to its `dist` otherwise, which
  // `bun run build:core` emits before `next build`.
  transpilePackages: ["@payky/core"],
  // Trace and bundle from the monorepo root, where Bun keeps the packages.
  outputFileTracingRoot: repositoryRoot,
  turbopack: { root: repositoryRoot },
}

export default nextConfig
