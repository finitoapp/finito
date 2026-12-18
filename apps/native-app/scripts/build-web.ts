import { readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { documentLinkOrigins } from "@payky/core/modules/document-link/document-link-utils"
import { createEnv } from "@t3-oss/env-core"
import { $ } from "bun"
import { generateSW } from "workbox-build"
import { z } from "zod"
import { getAppVersion, readRepoSnapshot } from "../../../bin/app-build.ts"
import appConfig from "../app.config.ts"
import { appChannels, appTitle } from "../src/core/app-title.cjs"
import {
  retitleIndexHtml,
  retitleWebManifest,
} from "../src/core/web-export-title.ts"

/**
 * The Finito PWA as the `finito` and `finito-edge` Vercel projects serve it
 * (docs/finito-deployment.md): Expo's web export, stamped with the build's
 * version, named after its channel (brand/0005), and the repository snapshot
 * the assistant reads (ai/0003), which the Android app fetches from the same
 * origin. Last, the service worker that precaches the export
 * (`src/platform/service-worker.web.ts`).
 */
const buildEnv = createEnv({
  server: {
    // Set per Vercel project and environment. Unset, a build is `dev`, so
    // plain "Finito" is only ever shipped on purpose.
    PAYKY_APP_CHANNEL: z.enum(appChannels).default("dev"),
    EXPO_PUBLIC_FINITO_DOCUMENT_LINK_URL: z.url().optional(),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
})

const appDir = path.resolve(import.meta.dirname, "..")
const outDir = path.join(appDir, "dist")

const rewrite = (file: string, change: (text: string) => string): void => {
  const filePath = path.join(outDir, file)
  writeFileSync(filePath, change(readFileSync(filePath, "utf8")))
}

// `--clear`: Metro caches the inlined app config, version included.
await $`bun x expo export --platform web --clear --output-dir ${outDir}`
  .cwd(appDir)
  .env({
    ...process.env,
    PAYKY_APP_VERSION: getAppVersion(),
    // A production build's receipt links open production's viewer, every
    // other channel's edge's (document-link/0001), unless the project names one.
    EXPO_PUBLIC_FINITO_DOCUMENT_LINK_URL:
      buildEnv.EXPO_PUBLIC_FINITO_DOCUMENT_LINK_URL ??
      (buildEnv.PAYKY_APP_CHANNEL === "production"
        ? documentLinkOrigins.production
        : documentLinkOrigins.edge),
  })
const title = appTitle(appConfig.name, buildEnv.PAYKY_APP_CHANNEL)
rewrite("index.html", (html) => retitleIndexHtml(html, title))
rewrite("manifest.webmanifest", (text) => retitleWebManifest(text, title))
writeFileSync(path.join(outDir, "repo-snapshot.json"), readRepoSnapshot())

// After every rewrite: a file's revision in the precache is its final content.
const { count, size, warnings } = await generateSW({
  globDirectory: outDir,
  swDest: path.join(outDir, "sw.js"),
  // Everything the app loads from its own origin, so it starts offline: the
  // SQLite binary the Db worker fetches, and the fonts the text and the
  // `LucideGlyph` icons are drawn in. Not `repo-snapshot.json` (12 MB, read
  // only by the assistant, which needs the network anyway).
  // Metro emits the packages' assets (the SQLite binary, Manrope) under
  // `assets/__node_modules/.bun/…/node_modules/`: the glob skips a dot
  // directory it is not given by name, and Workbox's default ignores
  // `**/node_modules/**`.
  globPatterns: [
    "**/*.{css,html,js,png,svg,ttf,wasm,webmanifest,woff2}",
    "**/.bun/**/*.{css,js,png,svg,ttf,wasm,woff2}",
  ],
  globIgnores: [],
  // The Spark SDK's chunk is ~7 MB; a file over the limit would be left out
  // with only a warning, which fails the build below.
  maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
  // vercel.json's SPA rewrite: a path without a dot is the app.
  navigateFallback: "/index.html",
  navigateFallbackDenylist: [/^\/(?:api|\.well-known)\//u, /\/[^/]+\.[^/]+$/u],
  cleanupOutdatedCaches: true,
})
if (warnings.length > 0) {
  throw new Error(
    `The service worker would not work offline:\n${warnings.join("\n")}`
  )
}
console.log(
  `sw.js precaches ${count} files (${(size / 1024 / 1024).toFixed(1)} MB)`
)
