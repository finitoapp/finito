import { createIdFromString, sqliteFalse, sqliteTrue } from "@evolu/common"
import { afterEach, describe, expect, test, vi } from "vitest"
import type {
  AccountTransactionId,
  AccountTransactionKind,
} from "../account-transaction/account-transaction-types.ts"
import { DefaultPaymentMethodSchema } from "../app-settings/app-settings-types.ts"
import type { ItemId } from "../item/item-types.ts"
import { Ico, VatNumber } from "../legal-entity/legal-entity-types.ts"
import {
  NonEmptyString255,
  NonNegativeInteger,
  TimestampMs,
} from "../shared/schema.ts"
import {
  type TaxRateId,
  TaxRatePercentage,
} from "../tax-rate/tax-rate-types.ts"
import {
  draftDocument,
  issueDraft,
  type SellerEstablishment,
} from "./tax-document-content-utils.ts"
import {
  lineKeypadPaymentPaid,
  type PaidLines,
} from "./tax-document-line-utils.ts"
import type { Settlement } from "./tax-document-settlement-utils.ts"
import type { GivenBuyer } from "./tax-document-types.ts"

const standard = createIdFromString<"TaxRate">("standard") as TaxRateId
const reduced = createIdFromString<"TaxRate">("reduced") as TaxRateId
const zero = createIdFromString<"TaxRate">("zero") as TaxRateId

const taxRates = [
  {
    id: standard,
    name: NonEmptyString255("Základní"),
    rate: TaxRatePercentage(2100),
  },
  {
    id: reduced,
    name: NonEmptyString255("Snížená"),
    rate: TaxRatePercentage(1200),
  },
  { id: zero, name: NonEmptyString255("Nulová"), rate: TaxRatePercentage(0) },
]

const payer = {
  publicName: NonEmptyString255("Kavárna U Lípy"),
  legalName: NonEmptyString255("Lípa Gastro s.r.o."),
  legalNameAddition: null,
  addressLine: NonEmptyString255("Lipová 12"),
  city: NonEmptyString255("Brno"),
  postalCode: NonEmptyString255("602 00"),
  registrationNumber: Ico("25596641"),
  vatNumber: VatNumber("CZ25596641"),
  registerEntry: NonEmptyString255("C 123456 vedená u Městského soudu v Praze"),
  vatPayer: sqliteTrue,
} as const

const nonPayer = { ...payer, vatPayer: sqliteFalse, vatNumber: null } as const

const goodsLine = (
  name: string,
  quantity: number,
  amount: number,
  taxRateId: TaxRateId | null,
  discount = 0
): PaidLines["goods"][number] => ({
  itemId: createIdFromString<"Item">(name) as ItemId,
  catalogItemId: null,
  name,
  unitAmount: Math.round(amount / quantity),
  quantity,
  amount,
  discount,
  taxRateId,
})

const espresso = goodsLine("Espresso", 1, 6_500, standard)
const twoCroissants = goodsLine("Croissant", 2, 9_000, reduced)

const settledBy = (
  kind: AccountTransactionKind,
  brought: number
): Settlement => ({
  claim: {
    accountTransactionId: createIdFromString<"AccountTransaction">(
      "settling"
    ) as AccountTransactionId,
    recordedTransactionId: createIdFromString<"AccountTransaction">(
      "settling"
    ) as AccountTransactionId,
    deviceId: null,
    claimedAt: TimestampMs(1_000),
    kind,
    correctedFrom: null,
    money: brought,
  },
  coveredTransactionIds: [
    createIdFromString<"AccountTransaction">(
      "settling"
    ) as AccountTransactionId,
  ],
  settledAt: TimestampMs(1_000),
  brought,
})

const draft = ({
  goods = [espresso, twoCroissants],
  tips = [],
  amount,
  tipAmount = 0,
  kind = "cardSwitchio",
  brought,
  cashReceivedAmount = null,
  identity = payer,
  establishment,
  buyer,
}: {
  readonly goods?: PaidLines["goods"]
  readonly tips?: PaidLines["tips"]
  readonly amount: number
  readonly tipAmount?: number
  readonly kind?: AccountTransactionKind
  readonly brought?: number
  readonly cashReceivedAmount?: number | null
  readonly identity?: typeof payer | typeof nonPayer
  readonly establishment?: SellerEstablishment
  readonly buyer?: GivenBuyer
}) =>
  draftDocument({
    payment: {
      amount: NonNegativeInteger(amount),
      tipAmount: NonNegativeInteger(tipAmount),
      currency: "CZK",
    },
    covered: settledBy(kind, brought ?? amount),
    cashReceivedAmount:
      cashReceivedAmount === null
        ? null
        : NonNegativeInteger(cashReceivedAmount),
    lines: { goods, tips },
    identity,
    establishment,
    taxRates,
    buyer,
  })

const drafted = (...input: Parameters<typeof draft>) => {
  const result = draft(...input)
  if (!result.ok) throw new Error(`The document waits: ${result.error.reason}`)
  return result.value
}

describe("draftDocument for a VAT payer", () => {
  test("splits 155 Kč into a recap row per rate", () => {
    const document = drafted({ amount: 15_500 })

    expect(document.kind).toBe("simplifiedTaxDocument")
    expect(document.goodsTotal).toBe(15_500)
    expect(document.recap).toEqual([
      {
        ratePercentage: 2100,
        rateName: "Základní",
        base: 5_372,
        tax: 1_128,
        total: 6_500,
      },
      {
        ratePercentage: 1200,
        rateName: "Snížená",
        base: 8_036,
        tax: 964,
        total: 9_000,
      },
    ])
    expect(document.lines).toMatchObject([
      { name: "Espresso", quantity: 1, amount: 6_500, ratePercentage: 2100 },
      { name: "Croissant", quantity: 2, amount: 9_000, ratePercentage: 1200 },
    ])
  })

  test("splits a discounted line on what is left after its discount", () => {
    const document = drafted({
      goods: [goodsLine("Espresso", 2, 13_000, standard, -1_300)],
      amount: 11_700,
    })

    expect(document.lines).toMatchObject([{ amount: 13_000, discount: -1_300 }])
    expect(document.recap).toEqual([
      {
        ratePercentage: 2100,
        rateName: "Základní",
        base: 9_669,
        tax: 2_031,
        total: 11_700,
      },
    ])
  })

  test("splits a part of a line from the amount paid at the line's rate, and keeps the line's whole amount", () => {
    const document = drafted({
      goods: [
        goodsLine("Pizza", 1, 25_000, standard),
        { ...goodsLine("Tiramisu", 2, 5_000, reduced), partOf: 40_000 },
      ],
      amount: 30_000,
    })

    expect(document.lines).toMatchObject([
      { name: "Pizza", amount: 25_000 },
      { name: "Tiramisu", amount: 5_000, partOf: 40_000, ratePercentage: 1200 },
    ])
    expect(document.recap).toEqual([
      {
        ratePercentage: 2100,
        rateName: "Základní",
        base: 20_661,
        tax: 4_339,
        total: 25_000,
      },
      {
        ratePercentage: 1200,
        rateName: "Snížená",
        base: 4_464,
        tax: 536,
        total: 5_000,
      },
    ])
  })

  test("rounds the base and leaves the rest as the VAT", () => {
    const document = drafted({
      goods: [goodsLine("Bageta", 1, 4_214, reduced)],
      amount: 4_214,
    })

    expect(document.recap).toMatchObject([{ base: 3_763, tax: 451 }])
  })

  test("keeps a line at the zero rate on a recap row of its own with no VAT", () => {
    const document = drafted({
      goods: [goodsLine("Kniha", 1, 30_000, zero), espresso],
      amount: 36_500,
    })

    expect(document.recap).toEqual([
      {
        ratePercentage: 2100,
        rateName: "Základní",
        base: 5_372,
        tax: 1_128,
        total: 6_500,
      },
      {
        ratePercentage: 0,
        rateName: "Nulová",
        base: 30_000,
        tax: 0,
        total: 30_000,
      },
    ])
  })

  test("sums two rates of one percentage on one recap row", () => {
    const alsoReduced = createIdFromString<"TaxRate">(
      "alsoReduced"
    ) as TaxRateId
    const document = draftDocument({
      payment: {
        amount: NonNegativeInteger(13_500),
        tipAmount: NonNegativeInteger(0),
        currency: "CZK",
      },
      covered: settledBy("cardSwitchio", 13_500),
      cashReceivedAmount: null,
      lines: {
        goods: [twoCroissants, goodsLine("Bageta", 1, 4_500, alsoReduced)],
        tips: [],
      },
      identity: payer,
      establishment: undefined,
      taxRates: [
        ...taxRates,
        {
          id: alsoReduced,
          name: NonEmptyString255("Snížená s sebou"),
          rate: TaxRatePercentage(1200),
        },
      ],
      buyer: undefined,
    })

    expect(document.ok && document.value.recap).toEqual([
      {
        ratePercentage: 1200,
        rateName: "Snížená",
        base: 12_054,
        tax: 1_446,
        total: 13_500,
      },
    ])
  })

  test("stays a simplified document for goods of 9 950 Kč beside a 100 Kč tip line", () => {
    const tip = {
      itemId: createIdFromString<"Item">("tip") as ItemId,
      quantity: 1,
      amount: 10_000,
    }

    const document = drafted({
      goods: [goodsLine("Hostina", 1, 995_000, standard)],
      tips: [tip],
      amount: 1_005_000,
    })

    expect(document.kind).toBe("simplifiedTaxDocument")
    expect(document.goodsTotal).toBe(995_000)
    expect(document.tip).toBe(10_000)
  })

  test("waits for its buyer above 10 000 Kč of goods", () => {
    expect(
      draft({
        goods: [goodsLine("Hostina", 1, 1_240_000, standard)],
        amount: 1_240_000,
      })
    ).toEqual({ ok: false, error: { reason: "buyer" } })
  })

  test("waits for the rate of a line that has none and names the line", () => {
    const delivery = goodsLine("Dovoz", 1, 9_000, null)

    expect(draft({ goods: [espresso, delivery], amount: 15_500 })).toEqual({
      ok: false,
      error: {
        reason: "lineWithoutRate",
        lines: [{ itemId: delivery.itemId, name: "Dovoz" }],
      },
    })
  })

  test("waits for the identity while a value is missing", () => {
    expect(
      draft({
        amount: 15_500,
        identity: { ...payer, registrationNumber: null } as never,
      })
    ).toEqual({
      ok: false,
      error: { reason: "identity", missing: ["registrationNumber"] },
    })
  })

  test("leads with the public name only where it differs from the registered one", () => {
    expect(drafted({ amount: 15_500 }).seller).toMatchObject({
      publicName: "Kavárna U Lípy",
      legalName: "Lípa Gastro s.r.o.",
      vatNumber: "CZ25596641",
    })
    expect(
      drafted({
        amount: 15_500,
        identity: { ...payer, publicName: payer.legalName } as never,
      }).seller.publicName
    ).toBeNull()
  })

  test("lists a keypad sale without an item as one line at the rate staff gave", () => {
    const document = drafted({
      goods: lineKeypadPaymentPaid(12_000).goods.map((line) => ({
        ...line,
        taxRateId: standard,
      })),
      amount: 12_000,
    })

    expect(document.lines).toEqual([
      {
        itemId: null,
        catalogItemId: null,
        name: "Zboží a služby",
        unitAmount: 12_000,
        quantity: 1,
        amount: 12_000,
        discount: 0,
        ratePercentage: 2100,
        rateName: "Základní",
      },
    ])
  })
})

describe("the seller's establishment on a document", () => {
  const premises = {
    addressLine: NonEmptyString255("Náměstí 3"),
    city: NonEmptyString255("Brno"),
    postalCode: NonEmptyString255("602 00"),
    printOnDocuments: sqliteTrue,
  } as const
  const establishmentOf = (establishment: SellerEstablishment) => {
    const document = draft({ amount: 15_500, establishment })
    return document.ok ? document.value.seller.establishmentAddress : undefined
  }

  test("names the premises where they differ from the registered office", () => {
    expect(establishmentOf(premises)).toEqual({
      addressLine: "Náměstí 3",
      city: "Brno",
      postalCode: "602 00",
    })
  })

  test("names none for premises at the registered office or not fully stated", () => {
    expect(
      establishmentOf({
        addressLine: payer.addressLine,
        city: payer.city,
        postalCode: payer.postalCode,
        printOnDocuments: sqliteTrue,
      })
    ).toBeNull()
    expect(establishmentOf({ ...premises, city: null })).toBeNull()
  })

  test("names none while printing the premises is switched off", () => {
    expect(establishmentOf({ ...premises, printOnDocuments: null })).toBeNull()
  })
})

describe("draftDocument for a VAT payer above 10 000 Kč", () => {
  const firma = {
    name: "Firma a.s.",
    address: "Dlouhá 1, 110 00 Praha 1",
    vatNumber: "CZ12345678",
  }
  const degustationDinner = goodsLine("Degustační menu", 8, 1_240_000, standard)
  const weddingParty = goodsLine("Svatební menu", 20, 2_500_000, standard)

  test("names the buyer staff entered on a full tax document, with each line's unit price without VAT", () => {
    const document = drafted({
      goods: [degustationDinner],
      amount: 1_240_000,
      buyer: firma,
    })

    expect(document.kind).toBe("fullTaxDocument")
    expect(document.buyer).toEqual(firma)
    expect(document.lines).toMatchObject([
      {
        name: "Degustační menu",
        quantity: 8,
        unitAmount: 155_000,
        unitAmountWithoutVat: 128_099,
        amount: 1_240_000,
        ratePercentage: 2100,
      },
    ])
    expect(document.recap).toEqual([
      {
        ratePercentage: 2100,
        rateName: "Základní",
        base: 1_024_793,
        tax: 215_207,
        total: 1_240_000,
      },
    ])
    expect(document.goodsTotal).toBe(1_240_000)
  })

  test("is a receipt that keeps each line's rate and the VAT recap for a guest who names no buyer, and keeps the seller's DIČ", () => {
    const document = drafted({
      goods: [weddingParty],
      amount: 2_500_000,
      buyer: "none",
    })

    expect(document.kind).toBe("receiptWithoutBuyer")
    expect(document.buyer).toBeUndefined()
    expect(document.lines).toEqual([
      {
        itemId: weddingParty.itemId,
        catalogItemId: null,
        name: "Svatební menu",
        unitAmount: 125_000,
        quantity: 20,
        amount: 2_500_000,
        discount: 0,
        ratePercentage: 2100,
        rateName: "Základní",
      },
    ])
    expect(document.recap).toEqual([
      {
        ratePercentage: 2100,
        rateName: "Základní",
        base: 2_066_116,
        tax: 433_884,
        total: 2_500_000,
      },
    ])
    expect(document.seller.vatNumber).toBe("CZ25596641")
  })

  test("waits for the rate of a line before it asks for the buyer", () => {
    expect(
      draft({
        goods: [goodsLine("Hostina", 1, 1_240_000, null)],
        amount: 1_240_000,
        buyer: "none",
      })
    ).toMatchObject({ ok: false, error: { reason: "lineWithoutRate" } })
  })

  test("stays a simplified document for goods of exactly 10 000,00 Kč and waits for the buyer from 10 000,01 Kč", () => {
    expect(
      drafted({
        goods: [goodsLine("Hostina", 1, 1_000_000, standard)],
        amount: 1_000_000,
      }).kind
    ).toBe("simplifiedTaxDocument")
    expect(
      draft({
        goods: [goodsLine("Hostina", 1, 1_000_001, standard)],
        amount: 1_000_001,
      })
    ).toEqual({ ok: false, error: { reason: "buyer" } })
  })

  test("splits each line of a full tax document per unit at its own rate, beside a reduced and an exempt line", () => {
    const document = drafted({
      goods: [
        degustationDinner,
        goodsLine("Minerální voda", 4, 24_000, reduced),
        goodsLine("Kniha", 1, 30_000, zero),
      ],
      amount: 1_294_000,
      buyer: firma,
    })

    expect(document.kind).toBe("fullTaxDocument")
    expect(
      document.lines.map((line) => [
        line.name,
        line.unitAmount,
        line.unitAmountWithoutVat,
        line.ratePercentage,
      ])
    ).toEqual([
      ["Degustační menu", 155_000, 128_099, 2100],
      ["Minerální voda", 6_000, 5_357, 1200],
      ["Kniha", 30_000, 30_000, 0],
    ])
    expect(document.recap).toEqual([
      {
        ratePercentage: 2100,
        rateName: "Základní",
        base: 1_024_793,
        tax: 215_207,
        total: 1_240_000,
      },
      {
        ratePercentage: 1200,
        rateName: "Snížená",
        base: 21_429,
        tax: 2_571,
        total: 24_000,
      },
      {
        ratePercentage: 0,
        rateName: "Nulová",
        base: 30_000,
        tax: 0,
        total: 30_000,
      },
    ])
  })
})

describe("draftDocument for a non-payer", () => {
  test("is a receipt with no rate, no recap and no DIČ", () => {
    const document = drafted({
      goods: [espresso],
      amount: 6_500,
      identity: nonPayer,
    })

    expect(document.kind).toBe("receipt")
    expect(document.recap).toEqual([])
    expect(document.lines).toMatchObject([
      { name: "Espresso", ratePercentage: null, rateName: null },
    ])
    expect(document.seller.vatNumber).toBeNull()
  })

  test("is issued above 10 000 Kč and for a line without a rate", () => {
    expect(
      draft({
        goods: [goodsLine("Hostina", 1, 1_240_000, null)],
        amount: 1_240_000,
        identity: nonPayer,
      }).ok
    ).toBe(true)
  })
})

describe("the rows below the goods total", () => {
  const cashBill = [goodsLine("Oběd", 1, 7_890, reduced)]

  test("cash with a tip rounds the goods and keeps the tip outside the recap", () => {
    const document = drafted({
      goods: cashBill,
      amount: 8_890,
      tipAmount: 1_000,
      kind: "cashRegister",
      cashReceivedAmount: 8_900,
    })

    expect(document.recap).toMatchObject([{ total: 7_890 }])
    expect(document).toMatchObject({
      rounding: 10,
      tip: 1_000,
      overpayment: 0,
      paid: 8_900,
    })
  })

  test("the change left on a cash payment with a tip joins the tip", () => {
    expect(
      drafted({
        goods: cashBill,
        amount: 8_890,
        tipAmount: 1_000,
        kind: "cashRegister",
        cashReceivedAmount: 9_000,
      })
    ).toMatchObject({ rounding: 10, tip: 1_100, overpayment: 0, paid: 9_000 })
  })

  test("the change left on a cash payment without a tip is a tip", () => {
    expect(
      drafted({
        goods: cashBill,
        amount: 7_890,
        kind: "cashRegister",
        cashReceivedAmount: 8_000,
      })
    ).toMatchObject({ rounding: 10, tip: 100, overpayment: 0, paid: 8_000 })
  })

  test("cash with no amount typed in is paid as charged and rounded", () => {
    expect(
      drafted({ goods: cashBill, amount: 7_890, kind: "cashRegister" })
    ).toMatchObject({ rounding: 10, tip: 0, overpayment: 0, paid: 7_900 })
  })

  test("a tip line of the cart is a tip beside the goods total", () => {
    const tip = {
      itemId: createIdFromString<"Item">("tip") as ItemId,
      quantity: 1,
      amount: 2_000,
    }

    const document = drafted({ goods: [espresso], tips: [tip], amount: 8_500 })

    expect(document.lines).toHaveLength(1)
    expect(document).toMatchObject({
      goodsTotal: 6_500,
      tip: 2_000,
      overpayment: 0,
      paid: 8_500,
    })
  })

  test("a transfer larger than the payment shows what it brought above the goods", () => {
    expect(
      drafted({ amount: 15_500, kind: "iban", brought: 20_000 })
    ).toMatchObject({
      goodsTotal: 15_500,
      rounding: 0,
      tip: 0,
      overpayment: 4_500,
      paid: 20_000,
    })
  })
})

describe("the payment method on a document", () => {
  const labels = {
    cashRegister: "cash",
    cardSwitchio: "card",
    qerkoTerminal: "card",
    iban: "transfer",
    qerkoPayment: "qerko",
    spark: "bitcoin",
    cashu: "bitcoin",
    lightningAddress: "bitcoin",
  } as const

  test.each(DefaultPaymentMethodSchema.options)(
    "names a payment settled through %s",
    (method) => {
      expect(drafted({ amount: 15_500, kind: method }).paymentMethod).toBe(
        labels[method]
      )
    }
  )
})

describe("issueDraft", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  const issue = (
    issuedAt: string,
    paymentCreatedAt: string,
    footer: string | null = null
  ) =>
    issueDraft(drafted({ amount: 15_500 }), {
      number: "K7QM-2027-000042",
      issuedAt: new Date(issuedAt),
      paymentCreatedAt: new Date(paymentCreatedAt),
      footer,
    })

  test("freezes the account's footer at issue, and holds none when the account has none", () => {
    const at = "2027-03-15T08:10:00+01:00"
    expect(issue(at, at, "Děkujeme za návštěvu!\nWi-Fi: lipa")).toMatchObject({
      footer: "Děkujeme za návštěvu!\nWi-Fi: lipa",
    })
    expect(issue(at, at)).not.toHaveProperty("footer")
  })

  test("holds the day of the supply only when it differs from the day of issue", () => {
    expect(
      issue("2027-03-15T08:10:00+01:00", "2027-03-14T22:40:00+01:00")
    ).toMatchObject({
      number: "K7QM-2027-000042",
      issuedOn: "2027-03-15",
      issuedAtTime: "08:10",
      suppliedOn: "2027-03-14",
    })
    expect(
      issue("2027-03-15T08:10:00+01:00", "2027-03-15T08:05:00+01:00").suppliedOn
    ).toBeNull()
  })

  test("reads Czech time on a device set to London time", () => {
    vi.stubEnv("TZ", "Europe/London")
    expect(new Date("2027-03-14T23:30:00+00:00").getHours()).toBe(23)

    expect(
      issue("2027-03-14T23:30:00+00:00", "2027-03-14T23:20:00+00:00")
    ).toMatchObject({
      issuedOn: "2027-03-15",
      issuedAtTime: "00:30",
      suppliedOn: null,
    })
  })
})
