import { testProductLibrary } from "@payky/core/testing/product-library"
import { describe, expect, test } from "vitest"
import { initialOnboardingFormState } from "./onboarding-form-state.ts"
import {
  canFinishOnboarding,
  hasUnreadableStarterPrice,
  isPickedStarterPackUnavailable,
  isStarterProductPriceInvalid,
  offeredStarterPacks,
  offersStarterPacks,
  onboardingStarterItems,
  pickStarterPack,
  type StarterPackPricing,
  type StarterPackState,
  setStarterProductPrice,
  starterItems,
  starterPackAddCount,
  starterPackGroups,
  starterPackGroupVat,
  starterPackOffer,
} from "./starter-pack.ts"

const priced = (
  packId: string,
  prices: Readonly<Record<string, string>>
): StarterPackState =>
  Object.entries(prices).reduce(
    (state, [id, price]) => setStarterProductPrice(state, id, price),
    pickStarterPack(initialOnboardingFormState.starterPack, packId)
  )

const cafe = (prices: Readonly<Record<string, string>>) =>
  priced("cafe", prices)

const context = (starterPack: StarterPackState) =>
  ({
    library: testProductLibrary,
    accountType: "new",
    homeMode: "pos",
    starterPack,
    language: "en",
  }) as const

describe("starter packs on the last step", () => {
  test("starts with no starter pack", () => {
    const { starterPack } = initialOnboardingFormState
    expect(starterPack.source).toBeNull()
    expect(onboardingStarterItems(context(starterPack))).toEqual([])
    expect(canFinishOnboarding(context(starterPack))).toBe(true)
  })

  test("offers starter packs only to a new account selling from items once the library has loaded", () => {
    const offer = {
      library: testProductLibrary,
      accountType: "new",
      homeMode: "pos",
      language: "en",
    } as const
    expect(offersStarterPacks(offer)).toBe(true)
    expect(offersStarterPacks({ ...offer, library: undefined })).toBe(false)
    expect(offersStarterPacks({ ...offer, homeMode: "numpad" })).toBe(false)
    expect(offersStarterPacks({ ...offer, homeMode: null })).toBe(false)
    for (const accountType of [
      "restore",
      "transfer",
      "fromPayky",
      "existingMnemonic",
    ] as const) {
      expect(offersStarterPacks({ ...offer, accountType })).toBe(false)
    }
  })

  test("lists a pack's suggestable products in its order, named in the device language", () => {
    expect(
      offeredStarterPacks(testProductLibrary, "cs").map((pack) => pack.id)
    ).toEqual(["cafe", "bar"])
    expect(
      starterPackOffer(
        testProductLibrary,
        { kind: "pack", id: "bar" },
        "cs"
      ).map(({ name }) => name)
    ).toEqual(["Točené pivo 0,5 l", "Točené pivo 0,3 l", "Nealkoholické pivo"])
    // The retired Irish coffee is never offered.
    expect(
      starterPackOffer(
        testProductLibrary,
        { kind: "pack", id: "cafe" },
        "en"
      ).map(({ product }) => product.id)
    ).toEqual(["espresso", "cappuccino", "croissant"])
  })

  test("finishes with an empty catalog when no price is typed", () => {
    const starterPack = cafe({ espresso: "", cappuccino: "  " })
    expect(onboardingStarterItems(context(starterPack))).toEqual([])
    expect(canFinishOnboarding(context(starterPack))).toBe(true)
  })

  test("submits only the products with a typed price, 0 included", () => {
    const starterPack = cafe({ espresso: "0", cappuccino: "59,50" })
    expect(canFinishOnboarding(context(starterPack))).toBe(true)
    expect(onboardingStarterItems(context(starterPack))).toEqual([
      {
        name: "Espresso",
        libraryProductId: "espresso",
        unitAmount: 0,
        categoryName: "Coffee",
        taxRatePercentage: 1200,
      },
      {
        name: "Cappuccino",
        libraryProductId: "cappuccino",
        unitAmount: 5950,
        categoryName: "Coffee",
        taxRatePercentage: 1200,
      },
    ])
  })

  test("cannot finish while a typed price does not read, until it is fixed or cleared", () => {
    const valid = cafe({ espresso: "45", cappuccino: "59" })
    for (const typed of ["-5", "abc", "4.555"]) {
      const unreadable = setStarterProductPrice(valid, "croissant", typed)
      expect(isStarterProductPriceInvalid(unreadable, "croissant", "CZK")).toBe(
        true
      )
      expect(onboardingStarterItems(context(unreadable))).toBeNull()
      expect(canFinishOnboarding(context(unreadable))).toBe(false)
      for (const fixed of ["35", ""]) {
        expect(
          canFinishOnboarding(
            context(setStarterProductPrice(unreadable, "croissant", fixed))
          )
        ).toBe(true)
      }
    }
    // A blank field is skipped, not wrong.
    expect(isStarterProductPriceInvalid(cafe({}), "espresso", "CZK")).toBe(
      false
    )
  })

  test("names and categorizes the items in the device language, with the library's VAT for the account's country", () => {
    const items = onboardingStarterItems({
      ...context(priced("bar", { "draft-lager-large": "55" })),
      language: "cs",
    })
    expect(items).toEqual([
      {
        name: "Točené pivo 0,5 l",
        libraryProductId: "draft-lager-large",
        unitAmount: 5500,
        categoryName: "Pivo",
        taxRatePercentage: 2100,
      },
    ])
  })

  test("submits no starter items when selling on the keypad", () => {
    const starterPack = cafe({ espresso: "45", croissant: "abc" })
    expect(
      onboardingStarterItems({ ...context(starterPack), homeMode: "numpad" })
    ).toEqual([])
    expect(
      canFinishOnboarding({ ...context(starterPack), homeMode: "numpad" })
    ).toBe(true)
  })

  test("submits no starter items when starting empty, and keeps the prices typed", () => {
    const empty = pickStarterPack(cafe({ espresso: "45" }), null)
    expect(onboardingStarterItems(context(empty))).toEqual([])
    expect(canFinishOnboarding(context(empty))).toBe(true)
    expect(empty.prices).toEqual({ espresso: "45" })
  })

  test("submits no starter items without a library or for an account being opened", () => {
    const starterPack = cafe({ espresso: "45", cappuccino: "59" })
    expect(
      onboardingStarterItems({ ...context(starterPack), library: undefined })
    ).toEqual([])
    expect(
      onboardingStarterItems({
        ...context(starterPack),
        accountType: "existingMnemonic",
      })
    ).toEqual([])
  })

  test("cannot finish when the picked pack is no longer offered", () => {
    const starterPack = cafe({ espresso: "45" })
    const refreshed = {
      ...testProductLibrary,
      packs: testProductLibrary.packs.filter((pack) => pack.id !== "cafe"),
    }
    const stale = { ...context(starterPack), library: refreshed }
    expect(isPickedStarterPackUnavailable(stale)).toBe(true)
    expect(onboardingStarterItems(stale)).toBeNull()
    expect(canFinishOnboarding(stale)).toBe(false)
    // A library offering no pack at all blocks it the same way.
    expect(
      canFinishOnboarding({
        ...stale,
        library: { ...testProductLibrary, packs: [] },
      })
    ).toBe(false)
    // Picking another pack, or starting empty, lets it finish again.
    const empty = { ...stale, starterPack: pickStarterPack(starterPack, null) }
    expect(isPickedStarterPackUnavailable(empty)).toBe(false)
    expect(canFinishOnboarding(empty)).toBe(true)
    const bar = { ...stale, starterPack: pickStarterPack(starterPack, "bar") }
    expect(isPickedStarterPackUnavailable(bar)).toBe(false)
    expect(canFinishOnboarding(bar)).toBe(true)
  })

  test("keeps the prices typed while switching packs", () => {
    const back = pickStarterPack(
      pickStarterPack(cafe({ espresso: "45" }), "bar"),
      "cafe"
    )
    expect(
      onboardingStarterItems(context(back))?.map(({ name }) => name)
    ).toEqual(["Espresso"])
  })
})

describe("starter pack prices", () => {
  const pricing = (
    starterPack: StarterPackState,
    overrides: Partial<StarterPackPricing> = {}
  ): StarterPackPricing => ({
    library: testProductLibrary,
    starterPack,
    language: "en",
    currency: "CZK",
    country: "CZ",
    inCatalog: new Set(),
    ...overrides,
  })

  test("groups a pack's products by library category, each where the pack first lists it", () => {
    const library = {
      ...testProductLibrary,
      packs: [
        {
          id: "mixed",
          names: { cs: "Mix", sk: "Mix", en: "Mix" },
          products: ["espresso", "croissant", "cappuccino"],
        },
      ],
    }
    expect(
      starterPackGroups(library, { kind: "pack", id: "mixed" }, "en").map(
        ({ categoryName, products }) => [
          categoryName,
          products.map(({ product }) => product.id),
        ]
      )
    ).toEqual([
      ["Coffee", ["espresso", "cappuccino"]],
      ["Breakfast and pastry", ["croissant"]],
    ])
    // The items are created in the order the list shows them.
    const mixed = setStarterProductPrice(
      setStarterProductPrice(
        priced("mixed", { croissant: "35" }),
        "espresso",
        "45"
      ),
      "cappuccino",
      "59"
    )
    expect(
      starterItems(pricing(mixed, { library })).map(
        ({ libraryProductId }) => libraryProductId
      )
    ).toEqual(["espresso", "cappuccino", "croissant"])
  })

  test("heads a group with the VAT rate its products share in the account's country", () => {
    const [coffee] = starterPackGroups(
      testProductLibrary,
      { kind: "category", id: "coffee" },
      "en"
    )
    expect(coffee).toBeDefined()
    if (coffee === undefined) return
    expect(starterPackGroupVat(coffee, "CZ")).toBe(1200)
    expect(starterPackGroupVat(coffee, "SK")).toBe(1900)
    expect(starterPackGroupVat(coffee, null)).toBeUndefined()
    const [first] = coffee.products
    if (first === undefined) return
    // A product taxed apart leaves the group without one rate.
    const mixed = {
      ...coffee,
      products: [
        ...coffee.products,
        { ...first, product: { ...first.product, vat: { CZ: 2100 } } },
      ],
    }
    expect(starterPackGroupVat(mixed, "CZ")).toBeUndefined()
    expect(
      starterPackGroupVat(
        {
          ...coffee,
          products: [{ ...first, product: { ...first.product, vat: {} } }],
        },
        "CZ"
      )
    ).toBeUndefined()
  })

  test("lists a library category's products the library still suggests, for adding the whole category", () => {
    const coffee = {
      source: { kind: "category", id: "coffee" },
      prices: {},
    } as const
    expect(
      starterPackGroups(testProductLibrary, coffee.source, "en").map(
        ({ categoryName, products }) => [
          categoryName,
          products.map(({ product }) => product.id),
        ]
      )
    ).toEqual([
      [
        "Coffee",
        ["americano", "cafe-latte", "cappuccino", "espresso", "flat-white"],
      ],
    ])
    expect(
      starterItems(
        pricing(setStarterProductPrice(coffee, "flat-white", "65"), {
          inCatalog: new Set(["espresso"]),
        })
      )
    ).toEqual([
      {
        name: "Flat white",
        libraryProductId: "flat-white",
        unitAmount: 6500,
        categoryName: "Coffee",
        taxRatePercentage: 1200,
      },
    ])
  })

  test("leaves out the products the catalog already has, whatever was typed for them", () => {
    const starterPack = cafe({ espresso: "abc", cappuccino: "59" })
    const inCatalog = new Set(["espresso"])
    expect(hasUnreadableStarterPrice(pricing(starterPack))).toBe(true)
    expect(hasUnreadableStarterPrice(pricing(starterPack, { inCatalog }))).toBe(
      false
    )
    expect(
      starterItems(
        pricing(setStarterProductPrice(starterPack, "espresso", "45"), {
          inCatalog,
        })
      ).map(({ libraryProductId }) => libraryProductId)
    ).toEqual(["cappuccino"])
  })

  test("reads the prices in the account's currency, with its country's VAT", () => {
    const starterPack = cafe({ espresso: "2,50" })
    expect(
      starterItems(pricing(starterPack, { currency: "EUR", country: "SK" }))
    ).toEqual([
      expect.objectContaining({ unitAmount: 250, taxRatePercentage: 1900 }),
    ])
    expect(starterItems(pricing(starterPack, { country: null }))).toEqual([
      expect.objectContaining({ unitAmount: 250, taxRatePercentage: null }),
    ])
  })

  test("counts the products a pack adds: those with a price that reads", () => {
    expect(starterPackAddCount(pricing(cafe({})))).toBe(0)
    expect(
      starterPackAddCount(
        pricing(cafe({ espresso: "45", cappuccino: "0", croissant: "abc" }))
      )
    ).toBe(2)
    expect(
      starterPackAddCount(
        pricing(pickStarterPack(cafe({ espresso: "45" }), null))
      )
    ).toBe(0)
  })
})
