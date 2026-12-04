import { nativeEnv } from "../core/native-env.ts"

/**
 * The https hosts the app reaches that e2e answers from the mock server:
 * LNURL is https-only and takes its host from a Lightning address (the
 * donation's, and the merchant's own in settings), so no env
 * var can point it at the plain-http mock, and the Open Facts client has its
 * hosts built in. Web's specs get this from `page.route`.
 */
const mockedHosts = [
  "finito.fit",
  "donate.e2e.test",
  "wallet.e2e.test",
  "world.openfoodfacts.org",
  "world.openbeautyfacts.org",
]

/**
 * Whether the product library loads the mock server's fixture
 * (`e2e/scripts/mocks/product-library.ts`). Off, the library's host answers
 * 404 and the app has no library, as every flow but the library's expects;
 * the `fake` action turns it on until the app restarts.
 */
let productLibraryFixture = false

export const setE2eProductLibrary = (on: boolean): void => {
  productLibraryFixture = on
}

/** `input` itself, or its path on the mock server's `/__host/<host>` for a mocked host. */
export const e2eFetchInput = (input: RequestInfo | URL): RequestInfo | URL => {
  if (!nativeEnv.EXPO_PUBLIC_PAYKY_E2E) return input
  const raw =
    typeof input === "string" || input instanceof URL ? input : input.url
  const library = `${nativeEnv.EXPO_PUBLIC_PRODUCT_LIBRARY_BASE_URL}/v1/library.json`
  if (productLibraryFixture && raw === library)
    return new URL(
      "/product-library-fixture/v1/library.json",
      nativeEnv.EXPO_PUBLIC_PAYKY_API_BASE_URL
    ).toString()
  const url = new URL(raw)
  if (!mockedHosts.includes(url.hostname)) return input
  return new URL(
    `/__host/${url.hostname}${url.pathname}${url.search}`,
    nativeEnv.EXPO_PUBLIC_PAYKY_API_BASE_URL
  ).toString()
}
