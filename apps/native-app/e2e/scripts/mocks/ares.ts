import { ARES_BASE_URL } from "@payky/core/integrations/ares/ares-client"
import { createFakeAres } from "@payky/core/integrations/ares/fake-ares"
import type { MockHandler } from "./mock-handler.ts"

const ares = createFakeAres()
const MOCK_PREFIX = "/ares/"

export const aresMock: MockHandler = async (request, url) => {
  if (!url.pathname.startsWith(MOCK_PREFIX)) return undefined
  const answer = await ares.fetch(
    `${ARES_BASE_URL}/${url.pathname.slice(MOCK_PREFIX.length)}`,
    {
      method: request.method,
      body: request.body === null ? undefined : await request.text(),
    }
  )
  return answer ?? undefined
}
