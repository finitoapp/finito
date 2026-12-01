import { createEnv } from "@t3-oss/env-core"
import { z } from "zod"

/**
 * Replaces `createEnv`'s default, which logs every issue: the env holds the
 * admin token and Upstash's, and an issue may quote the value.
 */
const throwInvalidSiteEnv = (): never => {
  throw new Error("Invalid business site environment.")
}

/**
 * The site's server environment, read per request rather than once at import
 * (as `loadServerEnv` in `apps/web-app/src/server/server-env.ts` does): an
 * invalid value fails that request, not the function's cold start, and tests
 * set the env per case.
 */
export const loadSiteEnv = () =>
  createEnv({
    server: {
      /** Upstash Redis's REST API, under the names Vercel's integration injects. */
      KV_REST_API_URL: z.url().optional(),
      KV_REST_API_TOKEN: z.string().optional(),
      /** The admin API's bearer token; unset, the admin API refuses everyone. */
      BUSINESS_SITE_ADMIN_TOKEN: z.string().min(32).optional(),
      /** The product library the menu's pictures come from (offer/0005). */
      PRODUCT_LIBRARY_BASE_URL: z.url().default("https://products.finito.fit"),
      /** Comma-separated origins allowed to call the site API from a browser: the PWA and its edge channel. */
      BUSINESS_SITE_CORS_ORIGINS: z
        .string()
        .default("https://app.finito.fit,https://edge.app.finito.fit")
        .transform(
          (origins): ReadonlySet<string> =>
            new Set(
              origins
                .split(",")
                .map((origin) => origin.trim())
                .filter((origin) => origin !== "")
            )
        ),
    },
    runtimeEnv: process.env,
    emptyStringAsUndefined: true,
    onValidationError: throwInvalidSiteEnv,
  })

/** What the proxy reads: Vercel sets `VERCEL_ENV`, a local `next start` does not. */
export const loadHostEnv = () =>
  createEnv({
    server: {
      VERCEL_ENV: z.enum(["production", "preview", "development"]).optional(),
    },
    runtimeEnv: process.env,
    emptyStringAsUndefined: true,
    onValidationError: throwInvalidSiteEnv,
  })
