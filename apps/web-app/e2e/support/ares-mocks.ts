import { ARES_BASE_URL } from "@payky/core/integrations/ares/ares-client"
import {
  createFakeAres,
  type FakeAres,
} from "@payky/core/integrations/ares/fake-ares"
import type { Page } from "@playwright/test"

export const fakeAresUrl = "https://ares.invalid/ekonomicke-subjekty-v-be/rest"

const aresRequests = `${fakeAresUrl}/**`
const realAresRequests = `${ARES_BASE_URL}/**`

async function keepRealAresOut(page: Page): Promise<void> {
  await page.route(realAresRequests, (route) => route.abort())
}

export async function routeFakeAres(page: Page): Promise<FakeAres> {
  await keepRealAresOut(page)
  const ares = createFakeAres({ baseUrl: fakeAresUrl })
  await page.route(aresRequests, async (route) => {
    const request = route.request()
    const response = await ares.fetch(request.url(), {
      method: request.method(),
      body: request.postData() ?? undefined,
    })
    if (response === null) {
      await route.abort()
      return
    }
    await route.fulfill({
      status: response.status,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: await response.text(),
    })
  })
  return ares
}

export async function cutOffAres(page: Page): Promise<void> {
  await keepRealAresOut(page)
  await page.unroute(aresRequests)
  await page.route(aresRequests, (route) => route.abort())
}
