import { createEnv } from "@t3-oss/env-core"
import { z } from "zod"

export const appEnv = createEnv({
  clientPrefix: "VITE_",
  client: {
    // The relays a receipt is read from, in order. Unset reads the relays the
    // cash register publishes to (`documentLinkRelayUrls`); a local relay for
    // development is `ws://127.0.0.1:4000/`, in Evolu's canonical spelling.
    VITE_DOCUMENT_LINK_RELAY_URLS: z
      .string()
      .transform((value) => value.split(",").map((url) => url.trim()))
      .pipe(z.array(z.url({ protocol: /^wss?$/u })).min(1))
      .optional(),
  },
  runtimeEnv: import.meta.env,
  emptyStringAsUndefined: true,
})
