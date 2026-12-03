import { createEnv } from "@t3-oss/env-core"
import { z } from "zod"

export const appEnv = createEnv({
  clientPrefix: "VITE_",
  // Which app the landing presents (landing/0013), inlined at build time
  // (`envPrefix` in vite.config.ts) so the prerender and the hydration agree.
  shared: {
    PAYKY_LANDING_BRAND: z.enum(["payky", "finito"]).default("payky"),
  },
  client: {
    // The app's origin, its API's included; unset, Payky's landing calls the
    // origin it is served from and Finito's app.finito.fit.
    VITE_PAYKY_API_BASE_URL: z.url().optional(),
    // The relays the EET certificate handoff talks over (eet/0016), the
    // apps' own defaults, so the phone that scans the QR reaches them too.
    VITE_PAYKY_NOSTR_RELAYS: z
      .string()
      .transform((value) => value.split(",").map((url) => url.trim()))
      .pipe(z.array(z.url({ protocol: /^wss?$/u })).min(1))
      .default([
        "wss://nostr.linky.fit",
        "wss://relay.damus.io",
        "wss://nos.lol",
      ]),
  },
  runtimeEnv: import.meta.env,
  emptyStringAsUndefined: true,
})
