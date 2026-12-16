import type { MethodPolicy } from "@payky/core/modules/method-policy/method-policy-types"
import type { Page } from "@playwright/test"

export async function readKeypadRateNames(
  page: Page,
  paymentId: string
): Promise<{
  readonly payment: string | null
  readonly setting: string | null
}> {
  const names = await page.evaluate(
    (id) => window.__e2eReadKeypadRateNames?.(id),
    paymentId
  )
  if (names === undefined) throw new Error("The e2e bridge is not mounted.")
  return names
}

export async function setUpDocuments(
  page: Page,
  options: {
    readonly vatPayer: boolean
    readonly switchOn: boolean
    /**
     * Every group's EET policy (eet/0019), with production open since 2020
     * (eet/0018); unset asks, and Payky shows no question.
     */
    readonly eetPolicy?: MethodPolicy
  }
): Promise<void> {
  await page.waitForFunction(
    () => typeof window.__e2eSetUpDocuments === "function"
  )
  await page.evaluate((setUp) => window.__e2eSetUpDocuments?.(setUp), options)
}
