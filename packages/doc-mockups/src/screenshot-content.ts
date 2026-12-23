import type { Language } from "@payky/app-shared/i18n/resources"

/**
 * The languages the documentation, the landing and the store listings come
 * in; Finito also speaks Vietnamese, which none of them does (brand/0007).
 */
export const documentationLanguages = [
  "en",
  "cs",
  "sk",
] as const satisfies ReadonlyArray<Language>

export type DocumentationLanguage = (typeof documentationLanguages)[number]

/**
 * The café every app's documentation screenshots show, per language: the
 * catalog, the carts, the tables and the amounts the scenarios type, so the
 * apps' screenshots and mockups tell the same story.
 */

export interface CatalogItem {
  readonly name: string
  readonly price: string
}

export interface CartItem extends CatalogItem {
  readonly quantity: number
}

/**
 * A fuller-looking catalog grid for the bill screenshot. Only the first
 * two items are actually added to the cart (2x and 1x, see
 * `billCartByLanguage`); the rest just fill out the grid. All of them are in
 * the product library under these names, so Finito shows their pictures.
 */
export const billCatalogByLanguage: Record<
  DocumentationLanguage,
  ReadonlyArray<CatalogItem>
> = {
  en: [
    { name: "Cappuccino", price: "4.5" },
    { name: "Croissant", price: "3.25" },
    { name: "Cheesecake", price: "6" },
    { name: "Orange juice", price: "3.5" },
    { name: "Brownie", price: "4" },
    { name: "Iced tea", price: "3.75" },
    { name: "Quiche", price: "7.5" },
    { name: "Avocado toast", price: "8" },
    { name: "Caesar salad", price: "9.5" },
  ],
  cs: [
    { name: "Cappuccino", price: "65" },
    { name: "Croissant", price: "55" },
    { name: "Cheesecake", price: "89" },
    { name: "Pomerančový džus", price: "45" },
    { name: "Brownie", price: "60" },
    { name: "Ledový čaj", price: "55" },
    { name: "Quiche", price: "129" },
    { name: "Avokádový toast", price: "149" },
    { name: "Caesar salát", price: "189" },
  ],
  sk: [
    { name: "Cappuccino", price: "2.5" },
    { name: "Croissant", price: "2" },
    { name: "Cheesecake", price: "3.5" },
    { name: "Pomarančový džús", price: "1.8" },
    { name: "Brownie", price: "2.2" },
    { name: "Ľadový čaj", price: "2" },
    { name: "Quiche", price: "4.5" },
    { name: "Avokádový toast", price: "5" },
    { name: "Caesar šalát", price: "7" },
  ],
}

export const billCartByLanguage: Record<
  DocumentationLanguage,
  ReadonlyArray<CartItem>
> = {
  en: [
    { name: "Cappuccino", price: "4.5", quantity: 2 },
    { name: "Croissant", price: "3.25", quantity: 1 },
  ],
  cs: [
    { name: "Cappuccino", price: "65", quantity: 2 },
    { name: "Croissant", price: "55", quantity: 1 },
  ],
  sk: [
    { name: "Cappuccino", price: "2.5", quantity: 2 },
    { name: "Croissant", price: "2", quantity: 1 },
  ],
}

export const tableNamesByLanguage: Record<
  DocumentationLanguage,
  readonly [string, string, string, string, string, string]
> = {
  en: ["Table 1", "Table 2", "Table 3", "Table 4", "Table 5", "Table 6"],
  cs: ["Stůl 1", "Stůl 2", "Stůl 3", "Stůl 4", "Stůl 5", "Stůl 6"],
  sk: ["Stôl 1", "Stôl 2", "Stôl 3", "Stôl 4", "Stôl 5", "Stôl 6"],
}

export const tablesCartItemByLanguage: Record<DocumentationLanguage, CartItem> =
  {
    en: { name: "Cappuccino", price: "4.5", quantity: 1 },
    cs: { name: "Cappuccino", price: "65", quantity: 1 },
    sk: { name: "Cappuccino", price: "2.5", quantity: 1 },
  }

/** The split screenshot moves one of each brick off a bill holding all of them. */
export const splitCartByLanguage: Record<
  DocumentationLanguage,
  ReadonlyArray<CartItem>
> = {
  en: [
    ...billCartByLanguage.en,
    { name: "Cheesecake", price: "6", quantity: 1 },
  ],
  cs: [
    ...billCartByLanguage.cs,
    { name: "Cheesecake", price: "89", quantity: 1 },
  ],
  sk: [
    ...billCartByLanguage.sk,
    { name: "Cheesecake", price: "3.5", quantity: 1 },
  ],
}

/** An item sold by weight, priced per kilogram. */
export const weighedItemByLanguage: Record<DocumentationLanguage, CatalogItem> =
  {
    en: { name: "Farm cheese", price: "389" },
    cs: { name: "Farmářský sýr", price: "389" },
    sk: { name: "Farmársky syr", price: "389" },
  }

/** A café that is a shop too: what its two business activities are called, and an item and a keypad tile of each. */
export const businessActivitiesByLanguage: Record<
  DocumentationLanguage,
  {
    readonly cafe: string
    readonly shop: string
    readonly cafeItem: CatalogItem
    readonly shopItem: CatalogItem
    readonly cafeTile: string
    readonly shopTile: string
  }
> = {
  en: {
    cafe: "Café",
    shop: "Shop",
    cafeItem: { name: "Coffee", price: "65" },
    shopItem: { name: "Ceramic mug", price: "290" },
    cafeTile: "Refreshments",
    shopTile: "Ceramics",
  },
  cs: {
    cafe: "Kavárna",
    shop: "Obchod",
    cafeItem: { name: "Káva", price: "65" },
    shopItem: { name: "Keramický hrnek", price: "290" },
    cafeTile: "Občerstvení",
    shopTile: "Keramika",
  },
  sk: {
    cafe: "Kaviareň",
    shop: "Obchod",
    cafeItem: { name: "Káva", price: "65" },
    shopItem: { name: "Keramický hrnček", price: "290" },
    cafeTile: "Občerstvenie",
    shopTile: "Keramika",
  },
}

/** Days of demo history the stats screenshot waits for: its week and a day to compare. */
export const statsHistoryDays = 8

// A koruna amount reads as a real sale; the euro and dollar defaults already do.
export const paymentAmountByLanguage: Record<DocumentationLanguage, string> = {
  en: "5.9",
  cs: "249",
  sk: "5.9",
}
