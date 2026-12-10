// The e2e builds' stand-in for every outside HTTP service (native-e2e.md
// 4.4): EET, the donation and assistant APIs, Open Food Facts, Comgate, the
// business sites' API, a product library for the flows that turn it on, and
// whatever else a flow needs.
// Each service is a handler in e2e/scripts/mocks/; the first that answers a
// request wins, anything else is a 404 (logged, so a missing mock shows).
// The build points at it through EXPO_PUBLIC_* URLs (run.ts).

import { aresMock } from "./mocks/ares.ts"
import { assistantMock } from "./mocks/assistant.ts"
import { businessSiteMock } from "./mocks/business-site.ts"
import { comgateMock } from "./mocks/comgate.ts"
import { donationMock } from "./mocks/donation.ts"
import { eetMock } from "./mocks/eet.ts"
import { lightningAddressMock } from "./mocks/lightning-address.ts"
import type { MockHandler } from "./mocks/mock-handler.ts"
import { nostrRelay } from "./mocks/nostr.ts"
import { openFactsMock } from "./mocks/open-facts.ts"
import { productLibraryMock } from "./mocks/product-library.ts"
import { qerkoMock } from "./mocks/qerko.ts"
import { yadioMock } from "./mocks/yadio.ts"

const handlers: ReadonlyArray<MockHandler> = [
  yadioMock,
  donationMock,
  lightningAddressMock,
  assistantMock,
  eetMock,
  openFactsMock,
  qerkoMock,
  comgateMock,
  businessSiteMock,
  aresMock,
  productLibraryMock,
]

export function serveMocks(port: number) {
  return Bun.serve({
    hostname: "0.0.0.0",
    port,
    // The nostr relay (mocks/nostr.ts) at /nostr.
    websocket: nostrRelay,
    async fetch(request, server) {
      const url = new URL(request.url)
      if (url.pathname === "/nostr" && server.upgrade(request)) return
      if (request.method === "OPTIONS")
        return new Response(null, { status: 204, headers: corsHeaders })
      for (const handle of handlers) {
        const response = await handle(request, url)
        if (response !== undefined) {
          for (const [key, value] of Object.entries(corsHeaders))
            response.headers.set(key, value)
          return response
        }
      }
      console.error(
        `mock-server: no mock for ${request.method} ${url.pathname}`
      )
      return new Response("no mock", { status: 404, headers: corsHeaders })
    },
  })
}

// The web build calls it cross-origin.
const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, PUT, DELETE, OPTIONS",
  "access-control-allow-headers": "*",
}

if (import.meta.main) {
  const [port = "8791"] = process.argv.slice(2)
  serveMocks(Number(port))
  console.log(`mocks on http://127.0.0.1:${port}`)
}
