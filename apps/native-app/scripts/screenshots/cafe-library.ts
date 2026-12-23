import { join } from "node:path"
import type { ProductLibrary } from "@payky/core/integrations/product-library/product-library-client"
import { createTestLibraryProduct } from "@payky/core/testing/product-library"
import type { Page } from "@playwright/test"

const picturesDirectory = join(import.meta.dirname, "library")

/**
 * What the product library publishes of the café's items
 * (`billCatalogByLanguage` in `@payky/doc-mockups/screenshot-content`), each
 * named as there. The pictures beside this file are copies of the published
 * ones, so a run depends on no live library; the names carry their hash.
 */
const cafeLibrary: ProductLibrary = {
  version: "26.11.1",
  imageSizes: [512],
  // Broader than the published ones: a bill lists its items by category, so
  // these fill three rows of three.
  categories: [
    { id: "drinks", names: { cs: "Nápoje", sk: "Nápoje", en: "Drinks" } },
    { id: "sweets", names: { cs: "Sladké", sk: "Sladké", en: "Sweets" } },
    { id: "food", names: { cs: "Jídla", sk: "Jedlá", en: "Food" } },
  ],
  products: [
    createTestLibraryProduct({
      id: "cappuccino",
      category: "drinks",
      names: { cs: "Cappuccino", sk: "Cappuccino", en: "Cappuccino" },
      image: "cappuccino.8d3e1daa",
    }),
    createTestLibraryProduct({
      id: "croissant",
      category: "sweets",
      names: { cs: "Croissant", sk: "Croissant", en: "Croissant" },
      image: "croissant.7d809e9f",
    }),
    createTestLibraryProduct({
      id: "cheesecake",
      category: "sweets",
      names: { cs: "Cheesecake", sk: "Cheesecake", en: "Cheesecake" },
      image: "cheesecake.4890960d",
    }),
    createTestLibraryProduct({
      id: "orange-juice",
      category: "drinks",
      names: {
        cs: "Pomerančový džus",
        sk: "Pomarančový džús",
        en: "Orange juice",
      },
      image: "orange-juice.ae948542",
    }),
    createTestLibraryProduct({
      id: "brownie",
      category: "sweets",
      names: { cs: "Brownie", sk: "Brownie", en: "Brownie" },
      image: "brownie.027060ea",
    }),
    createTestLibraryProduct({
      id: "iced-tea",
      category: "drinks",
      names: { cs: "Ledový čaj", sk: "Ľadový čaj", en: "Iced tea" },
      image: "iced-tea.097a5c63",
    }),
    createTestLibraryProduct({
      id: "quiche",
      category: "food",
      names: { cs: "Quiche", sk: "Quiche", en: "Quiche" },
      image: "quiche.25407845",
    }),
    createTestLibraryProduct({
      id: "avocado-toast",
      category: "food",
      names: {
        cs: "Avokádový toast",
        sk: "Avokádový toast",
        en: "Avocado toast",
      },
      image: "avocado-toast.5470255d",
    }),
    createTestLibraryProduct({
      id: "caesar-salad",
      category: "food",
      names: { cs: "Caesar salát", sk: "Caesar šalát", en: "Caesar salad" },
      image: "caesar-salad.3c27d099",
    }),
  ],
  packs: [],
}

/**
 * Serves the café's products to the app, whose library host otherwise
 * answers 404: run it before the app loads, then pick them with
 * `addCatalogItem`'s `fromLibrary`.
 */
export async function serveCafeLibrary(page: Page): Promise<void> {
  await page.route("**/product-library/v1/library.json", (route) =>
    route.fulfill({ json: cafeLibrary })
  )
  await page.route("**/product-library/v1/img/*", (route) =>
    route.fulfill({
      path: join(
        picturesDirectory,
        new URL(route.request().url()).pathname.split("/").at(-1) ?? ""
      ),
    })
  )
}
