import type { DeviceLanguage } from "@payky/core/evolu/device-client"
import type {
  LibraryProduct,
  ProductLibrary,
  StarterPack,
} from "@payky/core/integrations/product-library/product-library-client"
import { libraryLanguage } from "@payky/core/integrations/product-library/product-library-client"
import {
  libraryCategoryName,
  starterPackProducts,
} from "@payky/core/integrations/product-library/product-library-utils"
import type { AlreadyOnboardedError } from "@payky/core/modules/app-settings/app-settings-actions"
import type { TerminalHomeMode } from "@payky/core/modules/app-settings/app-settings-types"
import type { StarterItem } from "@payky/core/modules/catalog-item/catalog-item-types"
import type { CatalogItemPricingError } from "@payky/core/modules/catalog-item/catalog-item-utils"
import type { CountryCode } from "@payky/core/modules/legal-entity/legal-entity-types"
import { decimalPriceToMinorUnits } from "@payky/core/modules/shared/money"
import {
  type FiatCurrency,
  type NonEmptyString255,
  NonEmptyString255Schema,
  type NonNegativeInteger,
} from "@payky/core/modules/shared/schema"
import { TaxRatePercentage } from "@payky/core/modules/tax-rate/tax-rate-types"
import type { TranslationKey } from "./i18n/resources.ts"
import type { OnboardingAccountType } from "./onboarding-form-state.ts"
import { onboardingCountry, onboardingCurrency } from "./onboarding-utils.ts"

/**
 * Where a price list's products come from: a starter pack, or a library
 * category, whose products the catalog editor adds at once ("Add the whole
 * category", catalog/0011). Both are priced alike (onboarding/0017).
 */
export type StarterSource =
  | { readonly kind: "pack"; readonly id: string }
  | { readonly kind: "category"; readonly id: string }

/**
 * A starter pack being priced (onboarding/0017): "Start empty" until the
 * merchant picks a pack, and the price typed for each library product. A
 * product with a price that reads is added, a blank one is skipped. Prices
 * are kept per product while the pack is open, so switching packs back and
 * forth loses no typing; only what `starterItems` reads is ever submitted.
 */
export interface StarterPackState {
  /** What is being priced; `null` is "Start empty", the initial choice. */
  readonly source: StarterSource | null
  /** The price typed for each library product, as typed; none is prefilled. */
  readonly prices: Readonly<Record<string, string>>
}

export const initialStarterPackState: StarterPackState = {
  source: null,
  prices: {},
}

/** Picks a pack by its library id, `null` for "Start empty"; the prices typed stay. */
export const pickStarterPack = (
  state: StarterPackState,
  packId: string | null
): StarterPackState => ({
  ...state,
  source: packId === null ? null : { kind: "pack", id: packId },
})

export const setStarterProductPrice = (
  state: StarterPackState,
  productId: string,
  price: string
): StarterPackState => ({
  ...state,
  prices: { ...state.prices, [productId]: price },
})

/**
 * A typed price in `currency`, in minor units: zero included (an item may
 * be given away, catalog/0001), a sign or anything the currency cannot hold
 * refused. `null` for a blank or unreadable one.
 */
export const starterProductPrice = (
  state: StarterPackState,
  productId: string,
  currency: FiatCurrency
): NonNegativeInteger | null =>
  decimalPriceToMinorUnits({ currency, value: state.prices[productId] ?? "" })

/** Whether a typed price is one the field should flag: typed, but not a price. */
export const isStarterProductPriceInvalid = (
  state: StarterPackState,
  productId: string,
  currency: FiatCurrency
): boolean =>
  (state.prices[productId] ?? "").trim() !== "" &&
  starterProductPrice(state, productId, currency) === null

export interface StarterPackProduct {
  readonly product: LibraryProduct
  /** The product's name in the device language. */
  readonly name: NonEmptyString255
  /** Its library category's name in the device language, `null` for none. */
  readonly categoryName: NonEmptyString255 | null
}

/**
 * The products a source lists, in its order, with a name an item can carry:
 * a pack's suggestable ones (`starterPackProducts`), or those of a library
 * category the library still suggests.
 */
export const starterPackOffer = (
  library: ProductLibrary,
  source: StarterSource,
  language: DeviceLanguage
): ReadonlyArray<StarterPackProduct> =>
  (source.kind === "pack"
    ? starterPackProducts(library, source.id)
    : library.products.filter(
        (product) => !product.retired && product.category === source.id
      )
  ).flatMap((product) => {
    const name = NonEmptyString255Schema.safeParse(
      product.names[libraryLanguage(language)]
    )
    if (!name.success) return []
    const categoryName = NonEmptyString255Schema.safeParse(
      libraryCategoryName(library, product, language)
    )
    return [
      {
        product,
        name: name.data,
        categoryName: categoryName.success ? categoryName.data : null,
      },
    ]
  })

/** A pack's products of one library category, as the price list heads them. */
export interface StarterPackGroup {
  readonly categoryName: NonEmptyString255 | null
  readonly products: ReadonlyArray<StarterPackProduct>
}

/**
 * A pack's products grouped by library category, each group where its first
 * product is in the pack and the products in the pack's order within it.
 * The price list shows them so and the items are created in that order.
 */
export const starterPackGroups = (
  library: ProductLibrary,
  source: StarterSource,
  language: DeviceLanguage
): ReadonlyArray<StarterPackGroup> =>
  [
    ...Map.groupBy(
      starterPackOffer(library, source, language),
      ({ categoryName }) => categoryName
    ),
  ].map(([categoryName, products]) => ({ categoryName, products }))

/**
 * The VAT rate a price list heads a group with: the one all its products
 * take in `country`; `undefined` when they differ, one has none there, or
 * the account has no country.
 */
export const starterPackGroupVat = (
  group: StarterPackGroup,
  country: CountryCode | null
): TaxRatePercentage | undefined => {
  if (country === null) return undefined
  const rates = new Set(
    group.products.map(({ product }) => product.vat[country])
  )
  const [rate] = rates
  return rates.size === 1 && rate !== undefined
    ? TaxRatePercentage(rate)
    : undefined
}

/** The packs to offer, those with a product to list. */
export const offeredStarterPacks = (
  library: ProductLibrary,
  language: DeviceLanguage
): ReadonlyArray<StarterPack> =>
  library.packs.filter(
    (pack) =>
      starterPackOffer(library, { kind: "pack", id: pack.id }, language)
        .length > 0
  )

/** Everything the picked pack's items are read with. */
export interface StarterPackPricing {
  readonly library: ProductLibrary
  readonly starterPack: StarterPackState
  readonly language: DeviceLanguage
  /** The account's currency, which the prices are typed in. */
  readonly currency: FiatCurrency
  /** The account's country, whose VAT the library gives; `null` for none. */
  readonly country: CountryCode | null
  /**
   * The library products the catalog already has (its items'
   * `libraryProductId`s): listed without a price field and never added again.
   */
  readonly inCatalog: ReadonlySet<string>
}

/** The picked pack's products that take a price: those not in the catalog. */
const priceableProducts = ({
  library,
  starterPack,
  language,
  inCatalog,
}: StarterPackPricing): ReadonlyArray<StarterPackProduct> =>
  starterPack.source === null
    ? []
    : starterPackGroups(library, starterPack.source, language)
        .flatMap(({ products }) => products)
        .filter(({ product }) => !inCatalog.has(product.id))

/**
 * The picked pack's items to create: each product not in the catalog whose
 * typed price reads, 0 included (catalog/0001), at that price, named and
 * categorized in the device language, with the library's VAT for the
 * country; a blank price skips its product. In the order the price list
 * shows them.
 */
export const starterItems = (
  pricing: StarterPackPricing
): ReadonlyArray<StarterItem> =>
  priceableProducts(pricing).flatMap(({ product, name, categoryName }) => {
    const unitAmount = starterProductPrice(
      pricing.starterPack,
      product.id,
      pricing.currency
    )
    if (unitAmount === null) return []
    const vat =
      pricing.country === null ? undefined : product.vat[pricing.country]
    return [
      {
        name,
        // A library id is at most 255 characters, so it always parses.
        libraryProductId: NonEmptyString255Schema.parse(product.id),
        unitAmount,
        categoryName,
        taxRatePercentage: vat === undefined ? null : TaxRatePercentage(vat),
      },
    ]
  })

/**
 * Whether a product's price was typed but does not read ("abc", "-5"):
 * the pack cannot be added until it is fixed or cleared, so nothing typed
 * silently goes missing.
 */
export const hasUnreadableStarterPrice = (
  pricing: StarterPackPricing
): boolean =>
  priceableProducts(pricing).some(({ product }) =>
    isStarterProductPriceInvalid(
      pricing.starterPack,
      product.id,
      pricing.currency
    )
  )

/** How many items adding the pack creates now: one per priced product. */
export const starterPackAddCount = (pricing: StarterPackPricing): number =>
  starterItems(pricing).length

const noProducts: ReadonlySet<string> = new Set()

/**
 * A pack on onboarding's last step is priced in the onboarding currency, with
 * the VAT of the onboarding country (onboarding/0001), for an empty catalog.
 */
export const onboardingStarterPackPricing = ({
  library,
  starterPack,
  language,
}: {
  readonly library: ProductLibrary
  readonly starterPack: StarterPackState
  readonly language: DeviceLanguage
}): StarterPackPricing => ({
  library,
  starterPack,
  language,
  currency: onboardingCurrency,
  country: onboardingCountry,
  inCatalog: noProducts,
})

/**
 * Whether the last step offers starter packs: only to a new account that
 * sells from items, and only once the library has loaded with a pack to
 * offer. A restored phrase set up afresh (`existingMnemonic`) may still find
 * its catalog on a relay, so it starts empty like any opened account.
 */
export const offersStarterPacks = ({
  library,
  accountType,
  homeMode,
  language,
}: {
  readonly library: ProductLibrary | undefined
  readonly accountType: OnboardingAccountType | null
  readonly homeMode: TerminalHomeMode | null
  readonly language: DeviceLanguage
}): boolean =>
  library !== undefined &&
  (accountType ?? "new") === "new" &&
  homeMode === "pos" &&
  offeredStarterPacks(library, language).length > 0

interface OnboardingStarterPackContext {
  readonly library: ProductLibrary | undefined
  readonly accountType: OnboardingAccountType | null
  readonly homeMode: TerminalHomeMode | null
  readonly starterPack: StarterPackState
  readonly language: DeviceLanguage
}

/**
 * Whether the picked pack is gone from the packs offered to a new account
 * selling from items: a fresher library replaced the one it was picked from
 * and no longer lists it. The step then asks for another pick, and cannot
 * finish until it gets one, rather than finish with an empty catalog.
 */
export const isPickedStarterPackUnavailable = ({
  library,
  accountType,
  homeMode,
  starterPack,
  language,
}: OnboardingStarterPackContext): boolean =>
  library !== undefined &&
  starterPack.source !== null &&
  (accountType ?? "new") === "new" &&
  homeMode === "pos" &&
  !offeredStarterPacks(library, language).some(
    (pack) => pack.id === starterPack.source?.id
  )

/**
 * What finishing submits as `finishOnboarding`'s `starterItems`: none
 * without a pack offered and picked, else the pack's priced products
 * (`starterItems`). `null` while a typed price does not read
 * (`hasUnreadableStarterPrice`), and while the picked pack is no longer
 * offered (`isPickedStarterPackUnavailable`): nothing the merchant typed or
 * picked is silently dropped.
 */
export const onboardingStarterItems = (
  context: OnboardingStarterPackContext
): ReadonlyArray<StarterItem> | null => {
  if (isPickedStarterPackUnavailable(context)) return null
  const { library, starterPack, language } = context
  if (library === undefined || !offersStarterPacks(context)) return []
  const pricing = onboardingStarterPackPricing({
    library,
    starterPack,
    language,
  })
  return hasUnreadableStarterPrice(pricing) ? null : starterItems(pricing)
}

/**
 * Whether the last step can finish: a way of selling picked (onboarding/0012),
 * a picked starter pack still offered, and no typed price that does not read.
 */
export const canFinishOnboarding = (
  context: OnboardingStarterPackContext
): boolean =>
  context.homeMode !== null && onboardingStarterItems(context) !== null

/**
 * The message for each way finishing can be refused. A pricing refusal is a
 * starter product given away for 0 that the library gives no VAT rate for
 * (catalog/0001); the other two cannot happen to a new, non-negative price,
 * and read the same.
 */
export const finishOnboardingErrorKeys = {
  AlreadyOnboarded: "onboarding.alreadyOnboarded",
  ZeroPriceWithoutTaxRate: "catalog.starterPack.pricingFailed",
  DiscountWithTaxRate: "catalog.starterPack.pricingFailed",
  CatalogItemPriceSignChange: "catalog.starterPack.pricingFailed",
  ItemWithoutTaxRate: "catalog.starterPack.withoutTaxRate",
  UnitQuantityInvalid: "catalog.starterPack.pricingFailed",
  ItemWithoutPrice: "catalog.starterPack.pricingFailed",
} satisfies Record<
  AlreadyOnboardedError["type"] | CatalogItemPricingError["type"],
  TranslationKey
>
