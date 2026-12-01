import { createIdFromString, DateIso, err } from "@evolu/common"
import {
  type PublicOffer,
  PublicOfferSchema,
  type PublicOpeningHours,
  PublicOpeningHoursSchema,
  type SiteContent,
} from "@payky/core/integrations/business-site/site-template-contract"
import { SiteSlugSchema } from "@payky/core/modules/business-site/business-site-types"
import { vi } from "vitest"
import type { z } from "zod"
import type { SiteValues } from "../templates/site-template"
import type { SiteDeps } from "./site-deps"
import { createMemoryStore, createSiteStore } from "./site-store"

export const testSlug = (slug: string) => SiteSlugSchema.parse(slug)

/** A content version `minutes` after a fixed start, for pushes in order. */
export const testVersion = (minutes = 0) =>
  DateIso.orThrow(new Date(Date.UTC(2026, 10, 29, 10, minutes)).toISOString())

/** A push's versions: each part's, and so their latest, `testVersion(minutes)`. */
export const testVersionsAt = (minutes: number) => ({
  version: testVersion(minutes),
  versions: {
    connection: testVersion(minutes),
    offers: testVersion(minutes),
    openingHours: testVersion(minutes),
  },
})

export const testAdminToken = "test-admin-token-0123456789abcdef"

/** A product library that never loads, so no line has a picture. */
export const testNoProductLibrary = {
  loadProductLibrary: async () =>
    err({ type: "FetchError", error: new Error("Offline.") }),
  productLibraryBaseUrl: "https://products.test",
} satisfies Pick<SiteDeps, "loadProductLibrary" | "productLibraryBaseUrl">

/**
 * Deps of a production deployment over a store in memory, with what the
 * store holds and the paths revalidated, for the assertions.
 */
export const createTestDeps = (overrides: Partial<SiteDeps> = {}) => {
  const { store, entries } = createMemoryStore()
  const revalidatePath = vi.fn<(path: string) => void>()
  const deps: SiteDeps = {
    store: createSiteStore(store),
    adminToken: testAdminToken,
    isProduction: true,
    ...testNoProductLibrary,
    revalidatePath,
    corsOrigins: new Set(["https://app.finito.fit"]),
    ...overrides,
  }
  return { deps, entries, revalidatePath }
}

/** A push of `values`, published, at `testVersionsAt(0)`. */
export const testContent = (
  values: SiteValues,
  overrides: Partial<Omit<SiteContent, "values">> = {}
): SiteContent => ({
  contract: 1,
  ...testVersionsAt(0),
  published: true,
  values,
  ...overrides,
})

/**
 * A `basic` site at `slug`, with `content` pushed when given, written
 * straight into the store as the APIs would.
 */
export const seedSite = async (
  { store }: Pick<SiteDeps, "store">,
  slug: string,
  content?: SiteContent
) => {
  if (store === null) throw new Error("No store.")
  await store.createSite(testSlug(slug), {
    template: "basic",
    tokenHash: null,
    createdAt: testVersion(),
  })
  if (content !== undefined) await store.writeContent(testSlug(slug), content)
}

/** Wednesday 2 December 2026, 11:30 in Prague. */
export const testNow = Date.UTC(2026, 11, 2, 10, 30)

/** An instant on `day` of `month` 2026 at `hour` UTC. */
const at = (day: number, hour: number, month = 11) =>
  Date.UTC(2026, month, day, hour)

/**
 * Today's lunch menu, 11:00–14:00 in Prague: a sold-out soup with a picture
 * in the library, a soup without, a hidden bread, a main in euros, and a
 * dessert section left with hidden lines only.
 */
export const testOffer = (
  values: Partial<z.input<typeof PublicOfferSchema>> = {}
): PublicOffer =>
  PublicOfferSchema.parse({
    name: "Polední <b>menu</b>",
    status: "published",
    validFrom: at(2, 10),
    validTo: at(2, 13),
    sections: [
      {
        name: "Polévky",
        lines: [
          {
            name: "Vývar",
            description: "S nudlemi",
            currency: "CZK",
            unitAmount: 5900,
            availability: "soldOut",
            libraryProductId: "broth",
          },
          {
            name: "Gulášovka",
            description: null,
            currency: "CZK",
            unitAmount: 6950,
            availability: null,
            libraryProductId: "goulash-soup",
          },
          {
            name: "Chléb",
            description: null,
            currency: "CZK",
            unitAmount: 1500,
            availability: "hidden",
            libraryProductId: null,
          },
        ],
      },
      {
        name: "Hlavní jídla",
        lines: [
          {
            name: "Řízek <i>s kaší</i>",
            description: null,
            currency: "EUR",
            unitAmount: 1490,
            availability: null,
            libraryProductId: null,
          },
        ],
      },
      {
        name: "Dezerty",
        lines: [
          {
            name: "Štrúdl",
            description: null,
            currency: "CZK",
            unitAmount: 6500,
            availability: "hidden",
            libraryProductId: null,
          },
        ],
      },
    ],
    ...values,
  })

const open = (opens: string, closes: string) => [{ opens, closes }]

/**
 * Weekdays 8–18, Saturday 9–12, closed on Sunday and on Czech public
 * holidays, with shorter hours on 23 December.
 */
export const testOpeningHours: PublicOpeningHours =
  PublicOpeningHoursSchema.parse({
    week: {
      monday: open("08:00", "18:00"),
      tuesday: open("08:00", "18:00"),
      wednesday: open("08:00", "18:00"),
      thursday: open("08:00", "18:00"),
      friday: open("08:00", "18:00"),
      saturday: open("09:00", "12:00"),
      sunday: [],
    },
    publicHolidaysCountry: "CZ",
    seasons: [],
    exceptions: [
      {
        id: createIdFromString("before-christmas"),
        dateFrom: "2026-12-23",
        dateTo: "2026-12-23",
        intervals: open("08:00", "12:00"),
        note: "Jen dopoledne",
      },
    ],
  })

/** Every field of the `basic` template filled. */
export const testBasicValues: SiteValues = {
  name: "Bistro Lípa",
  tagline: "Polévky a chleba",
  about: "Polévky a chleba z vlastní pece.\nOd roku 2019.",
  address: "Lipová 1, Praha",
  showMap: true,
  phone: "+420 777 123 456",
  email: "ahoj@bistro.cz",
  instagram: "https://instagram.com/bistro",
  facebook: "https://facebook.com/bistro",
  hours: testOpeningHours,
  menu: testOffer(),
  colorScheme: "auto",
}
