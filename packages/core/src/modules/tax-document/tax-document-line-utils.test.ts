import { createIdFromString, err, ok } from "@evolu/common"
import { describe, expect, test } from "vitest"

import type { ItemId } from "../item/item-types.ts"
import { TimestampMs } from "../shared/schema.ts"
import {
  type TaxRateId,
  TaxRatePercentage,
} from "../tax-rate/tax-rate-types.ts"
import {
  choicesAreWellFormed,
  editableGeneralItems,
  type FrozenLine,
  itemNaming,
  joinGeneralItemNames,
  lineKeypadPaymentPaid,
  linesBillPaymentPaid,
  nameChoice,
  namedItemsFit,
  namedLines,
  netOfNamedItems,
  offeredGeneralItems,
  type PaidLines,
  paidLinesAddUpTo,
  withGivenRates,
} from "./tax-document-line-utils.ts"
import type { ItemChoice, NamedItem } from "./tax-document-types.ts"

const standard = createIdFromString<"TaxRate">("standard") as TaxRateId
const reduced = createIdFromString<"TaxRate">("reduced") as TaxRateId

const frozen = (
  name: string,
  quantity: number,
  totalAmount: number,
  overrides: Partial<FrozenLine> = {}
): FrozenLine => ({
  itemId: createIdFromString<"Item">(name) as ItemId,
  catalogItemId: null,
  type: "catalogItem",
  name,
  unit: null,
  unitAmount: Math.round(totalAmount / quantity),
  quantity,
  totalAmount,
  discountShare: null,
  taxRateId: reduced,
  ...overrides,
})

const espresso = frozen("Espresso", 1, 6_500, { taxRateId: standard })
const twoCroissants = frozen("Croissant", 2, 9_000)

const documented = (paid: PaidLines) => ({
  lines: paid.goods.map(({ taxRateId: _, ...line }) => ({
    ...line,
    ratePercentage: 1200,
    rateName: "Reduced",
  })),
  tipLines: [...paid.tips],
})

describe("linesBillPaymentPaid", () => {
  test("a payment of the whole bill paid every frozen line", () => {
    const paid = linesBillPaymentPaid([espresso, twoCroissants], [])

    expect(paid.goods).toMatchObject([
      { name: "Espresso", quantity: 1, amount: 6_500, discount: 0 },
      { name: "Croissant", quantity: 2, amount: 9_000, discount: 0 },
    ])
    expect(paidLinesAddUpTo(paid, 15_500)).toBe(true)
  })

  test("the rest after an added item paid that item alone", () => {
    const first = linesBillPaymentPaid([espresso, twoCroissants], [])
    const cake = frozen("Dort", 1, 8_000)

    const rest = linesBillPaymentPaid(
      [espresso, twoCroissants, cake],
      [documented(first)]
    )

    expect(rest.goods).toMatchObject([
      { name: "Dort", quantity: 1, amount: 8_000 },
    ])
    expect(paidLinesAddUpTo(rest, 8_000)).toBe(true)
  })

  test("a third croissant after two were documented is one croissant", () => {
    const first = linesBillPaymentPaid([twoCroissants], [])

    const rest = linesBillPaymentPaid(
      [frozen("Croissant", 3, 13_500)],
      [documented(first)]
    )

    expect(rest.goods).toMatchObject([
      { name: "Croissant", quantity: 1, amount: 4_500, discount: 0 },
    ])
    expect(paidLinesAddUpTo(rest, 4_500)).toBe(true)
  })

  test("the rest after money that has no document does not add up", () => {
    const paid = linesBillPaymentPaid([frozen("Menu", 1, 100_000)], [])

    expect(paidLinesAddUpTo(paid, 60_000)).toBe(false)
  })

  test("a second payment of a bill already documented paid nothing that is left", () => {
    const first = linesBillPaymentPaid([espresso, twoCroissants], [])

    const second = linesBillPaymentPaid(
      [espresso, twoCroissants],
      [documented(first)]
    )

    expect(second.goods).toEqual([])
    expect(paidLinesAddUpTo(second, 15_500)).toBe(false)
  })

  test("a discount added between two payments leaves lines that do not add up", () => {
    const first = linesBillPaymentPaid([espresso], [])
    const cake = frozen("Dort", 1, 8_000, { discountShare: -400 })
    const discountedEspresso = { ...espresso, discountShare: -325 }
    const discount = frozen("Sleva", 1, -725, { taxRateId: null })

    const rest = linesBillPaymentPaid(
      [discountedEspresso, cake, discount],
      [documented(first)]
    )

    expect(paidLinesAddUpTo(rest, 7_275)).toBe(false)
  })

  test("a discounted line keeps its share of the discount", () => {
    const paid = linesBillPaymentPaid(
      [
        frozen("Espresso", 2, 13_000, { discountShare: -1_300 }),
        frozen("Sleva", 1, -1_300, { taxRateId: null }),
      ],
      []
    )

    expect(paid.goods).toMatchObject([
      { name: "Espresso", quantity: 2, amount: 13_000, discount: -1_300 },
    ])
    expect(paidLinesAddUpTo(paid, 11_700)).toBe(true)
  })

  test("a tip line is kept apart from the goods and still counts towards what the payment paid", () => {
    const tip = frozen("Spropitné", 1, 2_000, { type: "tip", taxRateId: null })

    const paid = linesBillPaymentPaid([espresso, tip], [])

    expect(paid.goods).toHaveLength(1)
    expect(paid.tips).toMatchObject([{ quantity: 1, amount: 2_000 }])
    expect(paidLinesAddUpTo(paid, 8_500)).toBe(true)
  })

  test("a tip line an earlier document holds is not paid twice", () => {
    const tip = frozen("Spropitné", 1, 2_000, { type: "tip", taxRateId: null })
    const first = linesBillPaymentPaid([espresso, tip], [])

    const rest = linesBillPaymentPaid(
      [espresso, tip, frozen("Dort", 1, 8_000)],
      [documented(first)]
    )

    expect(rest.tips).toEqual([])
    expect(paidLinesAddUpTo(rest, 8_000)).toBe(true)
  })
})

describe("named items", () => {
  const pizzas = frozen("Pizza", 2, 50_000, { taxRateId: standard })
  const beers = frozen("Pivo", 5, 30_000, { taxRateId: standard })
  const tiramisus = frozen("Tiramisu", 2, 40_000)
  const bill = [pizzas, beers, tiramisus]
  const whole = linesBillPaymentPaid(bill, [])

  const paidBy = (
    named: ReadonlyArray<NamedItem>,
    frozenLines: ReadonlyArray<FrozenLine> = bill
  ) => {
    const paid = namedLines(linesBillPaymentPaid(frozenLines, []).goods, named)
    return { lines: paid.goods, tipLines: paid.tips }
  }

  const namingFor = (
    goods: number,
    frozenLines: ReadonlyArray<FrozenLine>,
    paidElsewhere: ReadonlyArray<ReadonlyArray<NamedItem>> = []
  ) => {
    const naming = itemNaming(goods, {
      whole: linesBillPaymentPaid(frozenLines, []),
      left: linesBillPaymentPaid(
        frozenLines,
        paidElsewhere.map((named) => paidBy(named, frozenLines))
      ),
    })
    if (naming === null) throw new Error("Nothing to name.")
    return naming
  }

  const onePizzaAndFiftyOfTheTiramisu: ReadonlyArray<NamedItem> = [
    {
      by: "pieces",
      itemId: pizzas.itemId,
      quantity: 1,
      amount: 25_000,
      discount: 0,
    },
    { by: "amount", itemId: tiramisus.itemId, amount: 5_000 },
  ]

  test("a named amount of a line is a part of the line, of the line's whole amount", () => {
    expect(namedLines(whole.goods, onePizzaAndFiftyOfTheTiramisu)).toEqual({
      goods: [
        { ...whole.goods[0], quantity: 1, amount: 25_000, discount: 0 },
        { ...whole.goods[2], amount: 5_000, discount: 0, partOf: 40_000 },
      ],
      tips: [],
    })
  })

  test("the rest after a payment named 1× Pizza and 50 Kč of the Tiramisu is 1× Pizza, 5× Pivo and 350 Kč of the Tiramisu", () => {
    const rest = linesBillPaymentPaid(bill, [
      paidBy(onePizzaAndFiftyOfTheTiramisu),
    ])

    expect(rest.goods).toMatchObject([
      { name: "Pizza", quantity: 1, amount: 25_000, discount: 0 },
      { name: "Pivo", quantity: 5, amount: 30_000, discount: 0 },
      { name: "Tiramisu", quantity: 2, amount: 35_000, partOf: 40_000 },
    ])
    expect(rest.goods[0]?.partOf).toBeUndefined()
    expect(paidLinesAddUpTo(rest, 90_000)).toBe(true)
  })

  test("values pieces as a refund of items does: each share rounded and the last pieces take the rest, so the pieces of a line add up to it", () => {
    const coffees = frozen("Káva", 3, 12_000, { discountShare: -2_000 })
    const onePiece: ItemChoice = {
      by: "pieces",
      itemId: coffees.itemId,
      quantity: 1,
    }
    const named: NamedItem[] = []
    for (const _ of [1, 2, 3]) {
      const piece = nameChoice(namingFor(3_333, [coffees], [named]), onePiece)
      if (piece === null) throw new Error("The piece is not left.")
      named.push(piece)
    }

    expect(named).toEqual([
      { ...onePiece, amount: 4_000, discount: -667 },
      { ...onePiece, amount: 4_000, discount: -667 },
      { ...onePiece, amount: 4_000, discount: -666 },
    ])
    expect(named.map((item) => netOfNamedItems([item]))).toEqual([
      3_333, 3_333, 3_334,
    ])
  })

  test("names a choice only when it takes no more than is left of its line, so no choice is valued that does not fit", () => {
    const left = namingFor(90_000, bill, [onePizzaAndFiftyOfTheTiramisu])
    const pieces = (line: FrozenLine, quantity: number): ItemChoice => ({
      by: "pieces",
      itemId: line.itemId,
      quantity,
    })
    const amountOf = (line: FrozenLine, amount: number): ItemChoice => ({
      by: "amount",
      itemId: line.itemId,
      amount,
    })

    expect(nameChoice(left, pieces(beers, 5))).toEqual({
      ...pieces(beers, 5),
      amount: 30_000,
      discount: 0,
    })
    expect(nameChoice(left, amountOf(tiramisus, 35_000))).toEqual(
      amountOf(tiramisus, 35_000)
    )
    expect(nameChoice(left, pieces(beers, 6))).toBeNull()
    expect(nameChoice(left, pieces(pizzas, 2))).toBeNull()
    expect(nameChoice(left, amountOf(tiramisus, 35_001))).toBeNull()
    expect(nameChoice(left, pieces(tiramisus, 1))).toBeNull()
    expect(
      nameChoice(
        namingFor(30_000, bill, [
          [{ ...pieces(pizzas, 2), amount: 50_000, discount: 0 }],
        ]),
        pieces(pizzas, 1)
      )
    ).toBeNull()
  })

  test("takes whole positive pieces or a positive amount, and each line once", () => {
    const naming = namingFor(30_000, bill, [])
    const pizza = (quantity: number): ItemChoice => ({
      by: "pieces",
      itemId: pizzas.itemId,
      quantity,
    })
    const ofTheTiramisu = (amount: number): ItemChoice => ({
      by: "amount",
      itemId: tiramisus.itemId,
      amount,
    })

    expect(choicesAreWellFormed(naming, [pizza(1), ofTheTiramisu(5_000)])).toBe(
      true
    )
    for (const choices of [
      [pizza(0.5)],
      [pizza(0)],
      [ofTheTiramisu(-20_000)],
      [ofTheTiramisu(0.5)],
      [pizza(1), pizza(1)],
    ]) {
      expect(choicesAreWellFormed(naming, choices)).toBe(false)
    }
  })

  test("takes a part of a weighed line to the thousandth, valued at the line's price", () => {
    const gravel = frozen("Kamenivo", 2.35, 122_200, { unit: "TNE" })
    const naming = namingFor(18_200, [gravel], [])
    const taken = (quantity: number): ItemChoice => ({
      by: "pieces",
      itemId: gravel.itemId,
      quantity,
    })

    expect(choicesAreWellFormed(naming, [taken(0.35)])).toBe(true)
    expect(choicesAreWellFormed(naming, [taken(0.3501)])).toBe(false)
    expect(nameChoice(naming, taken(0.35))).toMatchObject({ amount: 18_200 })
  })

  test("fit only what is left of a line: never an item another payment paid, more pieces or more money than is left, pieces of a line paid by amount, or a line named twice", () => {
    const left = namingFor(30_000, bill, [onePizzaAndFiftyOfTheTiramisu])
    const pizza = (quantity: number): NamedItem => ({
      by: "pieces",
      itemId: pizzas.itemId,
      quantity,
      amount: 25_000 * quantity,
      discount: 0,
    })
    const ofTheTiramisu = (amount: number): NamedItem => ({
      by: "amount",
      itemId: tiramisus.itemId,
      amount,
    })

    expect(namedItemsFit(left, [pizza(1), ofTheTiramisu(5_000)])).toBe(true)
    expect(namedItemsFit(left, [ofTheTiramisu(35_000)])).toBe(true)
    expect(namedItemsFit(left, [pizza(2)])).toBe(false)
    expect(namedItemsFit(left, [ofTheTiramisu(35_001)])).toBe(false)
    expect(
      namedItemsFit(left, [
        { ...pizza(1), itemId: tiramisus.itemId, amount: 20_000 },
      ])
    ).toBe(false)
    expect(namedItemsFit(left, [pizza(1), pizza(1)])).toBe(false)
    expect(
      namedItemsFit(namingFor(30_000, bill, [[pizza(2)]]), [pizza(1)])
    ).toBe(false)
  })
})

describe("lineKeypadPaymentPaid", () => {
  test("is one line of goods and services without a rate", () => {
    const paid = lineKeypadPaymentPaid(12_000)

    expect(paid.goods).toEqual([
      {
        itemId: null,
        catalogItemId: null,
        name: "Zboží a služby",
        unitAmount: 12_000,
        quantity: 1,
        amount: 12_000,
        discount: 0,
        taxRateId: null,
      },
    ])
    expect(paidLinesAddUpTo(paid, 12_000)).toBe(true)
  })
})

describe("withGivenRates", () => {
  test("gives a line without a rate the rate staff gave and keeps the rate a line was sold at", () => {
    const delivery = frozen("Dovoz", 1, 9_000, { taxRateId: null })
    const paid = linesBillPaymentPaid([espresso, delivery], [])

    expect(
      withGivenRates(paid, [
        { itemId: espresso.itemId, taxRateId: reduced },
        { itemId: delivery.itemId, taxRateId: standard },
      ]).goods
    ).toMatchObject([
      { name: "Espresso", taxRateId: standard },
      { name: "Dovoz", taxRateId: standard },
    ])
  })

  test("gives a keypad sale without a rate the rate staff gave", () => {
    const paid = lineKeypadPaymentPaid(5_000)

    expect(
      withGivenRates(paid, [{ itemId: null, taxRateId: reduced }]).goods
    ).toMatchObject([{ name: "Zboží a služby", taxRateId: reduced }])
    expect(withGivenRates(paid, []).goods).toMatchObject([{ taxRateId: null }])
  })
})

describe("offeredGeneralItems", () => {
  test("offers a general item only while the account has an active rate of its percentage", () => {
    const rate = (id: TaxRateId, percentage: number, active = true) => ({
      id,
      rate: TaxRatePercentage(percentage),
      deactivatedAt: active ? null : TimestampMs(1),
      generalItemNames: null,
    })

    expect(
      offeredGeneralItems([rate(reduced, 1200), rate(standard, 2100)])
    ).toMatchObject([
      { name: "Jídlo", taxRateId: reduced },
      { name: "Nealkoholické nápoje", taxRateId: reduced },
      { name: "Alkoholické nápoje", taxRateId: standard },
    ])
    expect(
      offeredGeneralItems([rate(reduced, 1200, false), rate(standard, 2100)])
    ).toMatchObject([{ name: "Alkoholické nápoje", taxRateId: standard }])
    expect(offeredGeneralItems([rate(standard, 1000)])).toEqual([])
    expect(
      offeredGeneralItems([rate(reduced, 1200), rate(standard, 1200)])
    ).toMatchObject([
      { name: "Jídlo", taxRateId: reduced },
      { name: "Nealkoholické nápoje", taxRateId: reduced },
    ])
  })

  test("offers the names typed for a rate in place of its defaults, lowest rate first, and none for a blank or archived one", () => {
    const rate = (id: TaxRateId, percentage: number, names: string | null) => ({
      id,
      rate: TaxRatePercentage(percentage),
      deactivatedAt: null,
      generalItemNames: names,
    })

    expect(
      offeredGeneralItems([
        rate(standard, 2100, null),
        rate(reduced, 1200, "Káva, Limonáda 0,5 l ,"),
      ])
    ).toMatchObject([
      { name: "Káva", taxRateId: reduced, rate: 1200 },
      { name: "Limonáda 0,5 l", taxRateId: reduced, rate: 1200 },
      { name: "Alkoholické nápoje", taxRateId: standard },
    ])
    expect(
      offeredGeneralItems([rate(standard, 2100, ""), rate(reduced, 2100, null)])
    ).toEqual([])
    expect(
      offeredGeneralItems([
        { ...rate(reduced, 1200, "Káva"), deactivatedAt: TimestampMs(1) },
      ])
    ).toEqual([])
  })
})

describe("editableGeneralItems", () => {
  const rate = (
    id: TaxRateId,
    percentage: number,
    names: string | null,
    active = true
  ) => ({
    id,
    rate: TaxRatePercentage(percentage),
    deactivatedAt: active ? null : TimestampMs(1),
    generalItemNames: names,
  })

  test("resolves the defaults of a rate never set and keeps typed names in order", () => {
    expect(
      editableGeneralItems([
        rate(standard, 2100, "Pivo, Víno, Limonáda 0,5 l"),
        rate(reduced, 1200, null),
      ])
    ).toEqual([
      {
        taxRateId: reduced,
        rate: 1200,
        names: ["Jídlo", "Nealkoholické nápoje"],
        isDefault: true,
      },
      {
        taxRateId: standard,
        rate: 2100,
        names: ["Pivo", "Víno", "Limonáda 0,5 l"],
        isDefault: false,
      },
    ])
  })

  test("skips archived rates", () => {
    expect(
      editableGeneralItems([
        rate(reduced, 1200, "Káva", false),
        rate(standard, 2100, ""),
      ])
    ).toEqual([
      { taxRateId: standard, rate: 2100, names: [], isDefault: false },
    ])
  })
})

describe("joinGeneralItemNames", () => {
  test("joins the names as the rate keeps them, a comma before a digit kept in its name", () => {
    expect(joinGeneralItemNames([" Káva ", "Limonáda 0,5 l"])).toEqual(
      ok("Káva, Limonáda 0,5 l")
    )
    expect(joinGeneralItemNames([])).toEqual(ok(""))
  })

  test("refuses a name that would not read back as typed", () => {
    expect(joinGeneralItemNames(["Pivo, víno"])).toEqual(err({ type: "comma" }))
    expect(joinGeneralItemNames(["Káva", " "])).toEqual(err({ type: "empty" }))
    expect(joinGeneralItemNames(["Káva", " káva"])).toEqual(
      err({ type: "duplicate" })
    )
    expect(joinGeneralItemNames(["a".repeat(200), "b".repeat(54)])).toEqual(
      err({ type: "tooLong" })
    )
    expect(joinGeneralItemNames(["a".repeat(200), "b".repeat(53)])).toEqual(
      ok(`${"a".repeat(200)}, ${"b".repeat(53)}`)
    )
  })
})
