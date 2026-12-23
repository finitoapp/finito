import { resolve } from "node:path"
import { createEnv } from "@t3-oss/env-core"
import type { NextConfig } from "next"
import { PHASE_DEVELOPMENT_SERVER } from "next/constants"
import { z } from "zod"

const repositoryRoot = resolve(import.meta.dirname, "../..")

/**
 * The brand the build presents (landing/0013), as `src/core/app-env.ts`
 * reads it for the pages; the other variables are only handed on to them.
 */
const buildEnv = createEnv({
  server: {
    PAYKY_LANDING_BRAND: z.enum(["payky", "finito"]).default("payky"),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
})

const finito = buildEnv.PAYKY_LANDING_BRAND === "finito"

export default function landingConfig(phase: string): NextConfig {
  return {
    // Every document is prerendered to a file of its own (landing/0002); the
    // projects host the files (`vercel.json`), there is no server.
    output: "export",
    // The 404 page, `src/app/global-not-found.tsx` (landing/0024): with a root
    // layout per language, no layout holds an address that matches no route.
    experimental: { globalNotFound: true },
    // Payky's landing lives under /landing on payky.me, Finito's at the root
    // of finito.fit, as `landingSites` in `src/core/landing-sites.ts` has it.
    ...(finito ? {} : { basePath: "/landing" }),
    // Finito's own documents exist only in its build (landing/0015, eet/0016,
    // landing/0018, landing/0021): their routes are `page.finito.tsx`.
    pageExtensions: finito ? ["finito.tsx", "tsx", "ts"] : ["tsx", "ts"],
    // Inlined into the client too, under the names the Vercel projects set.
    env: {
      PAYKY_LANDING_BRAND: buildEnv.PAYKY_LANDING_BRAND,
      VITE_PAYKY_API_BASE_URL: process.env.VITE_PAYKY_API_BASE_URL ?? "",
      VITE_PAYKY_NOSTR_RELAYS: process.env.VITE_PAYKY_NOSTR_RELAYS ?? "",
    },
    images: { unoptimized: true },
    // The repository's own AGENTS.md is the agents' guide; `next dev` would
    // write one of its own here.
    agentRules: false,
    // The workspaces ship TypeScript source; `@payky/core` its `dist` outside
    // `next dev`, which `bun run build:core` emits first.
    transpilePackages: [
      "@payky/core",
      "@payky/app-shared",
      "@payky/web-shared",
      "@payky/doc-mockups",
    ],
    // The mockups come from the apps' docs, outside this workspace.
    outputFileTracingRoot: repositoryRoot,
    turbopack: {
      root: repositoryRoot,
      // The font files the head preloads (`landing-font-preloads.ts`).
      rules: { "*.woff2": { condition: { query: "?url" }, type: "asset" } },
    },
    // Finito's pages sit at the root and its public files under /landing,
    // which `vercel.json` maps to the build's root; `next dev` does the same.
    ...(finito && phase === PHASE_DEVELOPMENT_SERVER
      ? {
          rewrites: async () => [
            { source: "/landing/:path*", destination: "/:path*" },
          ],
        }
      : {}),
  }
}
