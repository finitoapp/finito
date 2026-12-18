import { documentLinkOrigins } from "@payky/core/modules/document-link/document-link-utils"
import { createEnv } from "@t3-oss/env-core"
import { z } from "zod"
import { appBrand } from "./app-brand.ts"

/** Expo's dev server and the debug APK; undefined in Vitest. */
const isDevBuild = typeof __DEV__ !== "undefined" && __DEV__

// Mirrors the web app's VITE_* client variables (apps/web-app/src/core/app-env.ts)
// that native needs. Expo inlines only static `process.env.EXPO_PUBLIC_X`
// references, so each one is listed explicitly in `runtimeEnv`.
export const nativeEnv = createEnv({
  clientPrefix: "EXPO_PUBLIC_",
  client: {
    // The brand's production API: the Android app has no origin of its own,
    // and its web export is served beside it.
    EXPO_PUBLIC_PAYKY_API_BASE_URL: z.url().default(appBrand.apiBaseUrl),
    // EET 2.0's production endpoint (`EetEndpoint.production` of
    // `@finitoapp/eet-client`), so every build can report for real; the e2e
    // builds point it at the mock server.
    EXPO_PUBLIC_PAYKY_EET_PRODUCTION_URL: z
      .url()
      .default("https://trzbyeet.gov.cz/eet/services/EETServiceSOAP/v4"),
    EXPO_PUBLIC_PAYKY_ARES_URL: z.url().optional(),
    // Set by the e2e builds to the mock server; default is Yadio itself.
    EXPO_PUBLIC_PAYKY_YADIO_URL: z.url().optional(),
    // The `Pos-Id` header of every Qerko POS API call (see web's
    // `VITE_PAYKY_QERKO_POS_ID`).
    EXPO_PUBLIC_PAYKY_QERKO_POS_ID: z.string().default("payky"),
    // Set by the e2e builds to the mock server; unset, the environment picked
    // when pairing decides the host.
    EXPO_PUBLIC_PAYKY_QERKO_BASE_URL: z.url().optional(),
    // Set only by the e2e builds: the mock server stands in for EET's playground.
    EXPO_PUBLIC_PAYKY_EET_PLAYGROUND_URL: z.url().optional(),
    EXPO_PUBLIC_PAYKY_DONATE_LUD16_ADDRESS: z
      .string()
      .default(appBrand.donateLightningAddress),
    EXPO_PUBLIC_PAYKY_NOSTR_RELAYS: z
      .string()
      .transform((value) => value.split(",").map((url) => url.trim()))
      .pipe(z.array(z.url({ protocol: /^wss?$/u })).min(1))
      .default([
        "wss://nostr.linky.fit",
        "wss://relay.damus.io",
        "wss://nos.lol",
      ]),
    EXPO_PUBLIC_LINKY_RELAYS_URL: z
      .url()
      .default("https://linky.fit/recommended-relays"),
    EXPO_PUBLIC_LINKY_EVOLU_RELAYS: z
      .string()
      .transform((value) => value.split(",").map((url) => url.trim()))
      .pipe(z.array(z.url({ protocol: /^wss$/u })).min(1))
      .default(["wss://evolu.eu.freedomrelay.dev", "wss://evolu.linky.fit"]),
    EXPO_PUBLIC_SENTRY_DSN: z.string().optional(),
    // The product library's host (github.com/finitoapp/product-library, its
    // own Vercel project), which serves `v1/library.json` and the pictures:
    // the production library unless a build points it elsewhere. The e2e
    // builds point it at the mock server (e2e/scripts/point-at-mocks.ts),
    // whose 404 leaves them without the library: while it cannot be loaded
    // the app offers no suggestions and shows no pictures, exactly as before
    // the library.
    EXPO_PUBLIC_PRODUCT_LIBRARY_BASE_URL: z
      .url()
      .default("https://products.finito.fit"),
    // The business site's API (apps/business-site), which checks and
    // registers a site's address, and serves each site at `<this>/<slug>`.
    EXPO_PUBLIC_FINITO_SITES_URL: z.url().default("https://sites.finito.fit"),
    // The digital receipt viewer the app's links open (document-link/0001):
    // edge's for a dev build, production's otherwise. The web export sets it
    // per channel (scripts/build-web.ts), so finito-edge links to edge.
    EXPO_PUBLIC_FINITO_DOCUMENT_LINK_URL: z
      .url()
      .transform((url) => new URL(url).origin)
      .default(
        isDevBuild ? documentLinkOrigins.edge : documentLinkOrigins.production
      ),
    // Set only by the e2e builds (e2e/scripts); turns on the e2e bridge route.
    EXPO_PUBLIC_PAYKY_E2E: z.stringbool().default(false),
  },
  runtimeEnv: {
    EXPO_PUBLIC_PAYKY_API_BASE_URL: process.env.EXPO_PUBLIC_PAYKY_API_BASE_URL,
    EXPO_PUBLIC_PAYKY_EET_PRODUCTION_URL:
      process.env.EXPO_PUBLIC_PAYKY_EET_PRODUCTION_URL,
    EXPO_PUBLIC_PAYKY_ARES_URL: process.env.EXPO_PUBLIC_PAYKY_ARES_URL,
    EXPO_PUBLIC_PAYKY_YADIO_URL: process.env.EXPO_PUBLIC_PAYKY_YADIO_URL,
    EXPO_PUBLIC_PAYKY_QERKO_POS_ID: process.env.EXPO_PUBLIC_PAYKY_QERKO_POS_ID,
    EXPO_PUBLIC_PAYKY_QERKO_BASE_URL:
      process.env.EXPO_PUBLIC_PAYKY_QERKO_BASE_URL,
    EXPO_PUBLIC_PAYKY_EET_PLAYGROUND_URL:
      process.env.EXPO_PUBLIC_PAYKY_EET_PLAYGROUND_URL,
    EXPO_PUBLIC_PAYKY_DONATE_LUD16_ADDRESS:
      process.env.EXPO_PUBLIC_PAYKY_DONATE_LUD16_ADDRESS,
    EXPO_PUBLIC_PAYKY_NOSTR_RELAYS: process.env.EXPO_PUBLIC_PAYKY_NOSTR_RELAYS,
    EXPO_PUBLIC_LINKY_RELAYS_URL: process.env.EXPO_PUBLIC_LINKY_RELAYS_URL,
    EXPO_PUBLIC_LINKY_EVOLU_RELAYS: process.env.EXPO_PUBLIC_LINKY_EVOLU_RELAYS,
    EXPO_PUBLIC_SENTRY_DSN: process.env.EXPO_PUBLIC_SENTRY_DSN,
    EXPO_PUBLIC_PRODUCT_LIBRARY_BASE_URL:
      process.env.EXPO_PUBLIC_PRODUCT_LIBRARY_BASE_URL,
    EXPO_PUBLIC_FINITO_SITES_URL: process.env.EXPO_PUBLIC_FINITO_SITES_URL,
    EXPO_PUBLIC_FINITO_DOCUMENT_LINK_URL:
      process.env.EXPO_PUBLIC_FINITO_DOCUMENT_LINK_URL,
    EXPO_PUBLIC_PAYKY_E2E: process.env.EXPO_PUBLIC_PAYKY_E2E,
  },
  emptyStringAsUndefined: true,
})

/** An absolute URL of `path` on the app's API. */
export const apiUrl = (path: string): string =>
  new URL(path, nativeEnv.EXPO_PUBLIC_PAYKY_API_BASE_URL).toString()
