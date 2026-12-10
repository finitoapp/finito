import { comgateBaseUrl } from "@payky/core/integrations/comgate/comgate-terminal-client"
import {
  createFakeComgateTerminal,
  type FakeComgateTerminal,
} from "@payky/core/integrations/comgate/fake-comgate-terminal"
import type { MockHandler } from "./mock-handler.ts"

/**
 * Comgate's CloudPOS API under `/comgate/` (the e2e build's
 * `EXPO_PUBLIC_PAYKY_COMGATE_BASE_URL`): core's fake terminal, so the amount
 * decides a payment's outcome (`fakeComgateAmounts`: 13.00 declined, 14.00
 * pending, 15.00 its answer lost, 16.00 a reversal answering "Unknown
 * result"), and anything else is paid at its first status read.
 *
 * One terminal per login (the Basic user), so flows running at once, or one
 * after another on the same server, never share a batch: each flow types its
 * own Terminal ID. A login containing `BUSY` reports its terminal busy, which
 * refuses payments and closures alike. A lost answer is a 504 with no body
 * of Comgate's, which the app reads as an unknown outcome (comgate/0003).
 */

const terminals = new Map<string, FakeComgateTerminal>()

const terminalOf = (login: string): FakeComgateTerminal => {
  const known = terminals.get(login)
  if (known !== undefined) return known
  const terminal = createFakeComgateTerminal()
  if (login.includes("BUSY")) terminal.setTerminalStatus("BUSY")
  terminals.set(login, terminal)
  return terminal
}

const loginOf = (request: Request): string => {
  const basic = request.headers.get("authorization")?.replace(/^Basic /u, "")
  return basic === undefined ? "" : (atob(basic).split(":")[0] ?? "")
}

export const comgateMock: MockHandler = async (request, url) => {
  if (!url.pathname.startsWith("/comgate/")) return undefined
  // The fake routes by its own base URL, whatever host the app called.
  const path = url.pathname.slice("/comgate".length)
  const forwarded = new Request(`${comgateBaseUrl}${path}${url.search}`, {
    method: request.method,
    headers: request.headers,
    body: request.method === "GET" ? undefined : await request.text(),
  })
  try {
    return await terminalOf(loginOf(request)).fetch(forwarded)
  } catch {
    return new Response("answer lost", { status: 504 })
  }
}
