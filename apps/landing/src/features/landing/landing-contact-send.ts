import { installPolyfills } from "@evolu/common/polyfills"
import { createRun } from "@evolu/web"
import type { FetchDep } from "@payky/core/deps"
import type { ContactMessage } from "@payky/core/modules/contact/contact-message"
import { z } from "zod"
import { sendContactMessage } from "@/core/integrations/contact/contact-client.ts"

/*
 * What the contact form needs only once it is sent, loaded then: Zod, Evolu's
 * run and the API client would otherwise weigh on every visit of the home
 * page, where few send it.
 */

// `createRun` and its `await using` need them in older browsers.
installPolyfills()

export const isEmail = (value: string): boolean =>
  z.email().safeParse(value).success

/**
 * Runs its one Task on a run of its own: the landing page loads no account,
 * so `useAppRun` and the app's toaster are not there (landing/0002).
 * `apiBaseUrl` is the API's origin, `null` for the page's own.
 */
export async function sendContact(
  apiBaseUrl: string | null,
  message: ContactMessage
): Promise<boolean> {
  await using run = createRun<FetchDep>({
    // Called through the global, as a method of the deps it would throw.
    fetch: (...args) => globalThis.fetch(...args),
  })
  const result = await run(sendContactMessage(apiBaseUrl, message))
  return result.ok
}
