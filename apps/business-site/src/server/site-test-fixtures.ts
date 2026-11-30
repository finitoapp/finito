import {
  createAppOwner,
  createOwnerSecret,
  createRandomBytes,
  createSharedReadonlyOwner,
  DateIso,
  err,
  sqliteTrue,
} from "@evolu/common"
import { deriveBusinessSiteOwner } from "@payky/core/modules/business-site/business-site-owner"
import {
  businessSiteId,
  SiteSlugSchema,
} from "@payky/core/modules/business-site/business-site-types"
import { NonEmptyString255 } from "@payky/core/modules/shared/schema"
import type { BusinessSiteRead } from "@payky/core/runtime/business-site-reader"
import type { SiteDeps } from "./site-deps"
import type { RegistryStore } from "./site-registry"

/** A product library that never loads, so no line has a picture. */
export const testNoProductLibrary = {
  loadProductLibrary: async () =>
    err({ type: "FetchError", error: new Error("Offline.") }),
  productLibraryBaseUrl: "https://products.test",
} satisfies Pick<SiteDeps, "loadProductLibrary" | "productLibraryBaseUrl">

/**
 * The registry's store in memory, with what it holds for the assertions.
 * Each command yields first, as a request to Redis would, so two claims
 * started together interleave their commands. Expiry is not modelled: no
 * test outlives a lock.
 */
export const createMemoryStore = () => {
  const entries = new Map<string, string>()
  const yieldFirst = () => new Promise<void>((resolve) => setTimeout(resolve))
  const store: RegistryStore = {
    get: async (key) => {
      await yieldFirst()
      return entries.get(key) ?? null
    },
    setIfAbsent: async (key, value) => {
      await yieldFirst()
      if (entries.has(key)) return false
      entries.set(key, value)
      return true
    },
    set: async (key, value) => {
      await yieldFirst()
      entries.set(key, value)
    },
    delete: async (key) => {
      await yieldFirst()
      entries.delete(key)
    },
  }
  return { store, entries }
}

/** The readonly half of a fresh account's site owner. */
export const createTestSiteOwner = () =>
  createSharedReadonlyOwner(
    deriveBusinessSiteOwner(
      createAppOwner(createOwnerSecret({ randomBytes: createRandomBytes() }))
    )
  )

export const testSlug = (slug: string) => SiteSlugSchema.parse(slug)

/** A row time `minutes` after a fixed start, for claims read in order. */
export const testUpdatedAt = (minutes = 0) =>
  DateIso.orThrow(new Date(Date.UTC(2026, 10, 29, 10, minutes)).toISOString())

export const testSiteRow = (
  values: Partial<BusinessSiteRead> = {}
): BusinessSiteRead => ({
  id: businessSiteId,
  slug: testSlug("bistro"),
  published: sqliteTrue,
  name: NonEmptyString255("Bistro Lípa"),
  description: NonEmptyString255("Polévky a chleba z vlastní pece."),
  address: NonEmptyString255("Lipová 1, Praha"),
  phone: NonEmptyString255("+420 777 123 456"),
  email: NonEmptyString255("ahoj@bistro.cz"),
  openingHours: NonEmptyString255("Po–Pá 8–18\nSo 9–12"),
  offerOwner: null,
  updatedAt: testUpdatedAt(),
  ...values,
})
