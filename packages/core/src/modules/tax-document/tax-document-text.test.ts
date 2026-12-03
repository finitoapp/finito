import { describe, expect, test } from "vitest"

import {
  testDocumentContent,
  testNonPayerDocumentContent,
} from "../../testing/tax-documents.ts"
import { documentText } from "./tax-document-text.ts"
import type { TaxDocumentContent } from "./tax-document-types.ts"

const espressoAndCroissants = testDocumentContent()

const text = (document: TaxDocumentContent, eetCode: string | null = null) =>
  documentText(document, eetCode)

describe("documentText", () => {
  test("reads a VAT payer's document in Czech, every amount in crowns with haléře", () => {
    expect(text(espressoAndCroissants)).toEqual({
      heading: "Zjednodušený daňový doklad",
      seller: [
        "Kavárna U Lípy",
        "Lípa Gastro s.r.o.",
        "Lipová 12, 602 00 Brno",
        "IČO: 25596641",
        "DIČ: CZ25596641",
        "C 123456 vedená u Městského soudu v Praze",
      ],
      facts: [
        { label: "Číslo", value: "K7QM-2027-000042" },
        { label: "Vystaveno", value: "15. 3. 2027 9:05" },
      ],
      lines: [
        {
          id: "espresso",
          name: "Espresso",
          quantity: "1",
          unitPrice: "65,00",
          amount: "65,00",
          rate: "21 %",
          exemption: null,
          discount: null,
        },
        {
          id: "croissant",
          name: "Croissant",
          quantity: "2",
          unitPrice: "45,00",
          amount: "90,00",
          rate: "12 %",
          exemption: null,
          discount: null,
        },
      ],
      recap: [
        { rate: "21 %", base: "53,72", vat: "11,28", total: "65,00" },
        { rate: "12 %", base: "80,36", vat: "9,64", total: "90,00" },
      ],
      totals: [
        { label: "Celkem", value: "155,00 Kč" },
        { label: "Zaplaceno", value: "155,00 Kč" },
      ],
      paymentMethod: { label: "Platba", value: "kartou" },
      eetCode: null,
    })
  })

  test("a non-payer's receipt says so and states no rate and no recap", () => {
    const receipt = text(testNonPayerDocumentContent())

    expect(receipt.heading).toBe("Doklad o zaplacení")
    expect(receipt.seller).toContain("Neplátce DPH")
    expect(receipt.seller.join(" ")).not.toContain("DIČ")
    expect(receipt.lines.map((line) => line.rate)).toEqual([null, null])
    expect(receipt.recap).toEqual([])
  })

  test("a line at the zero rate is exempt, on a recap row with its total alone", () => {
    const withBook = text({
      ...espressoAndCroissants,
      lines: [
        {
          itemId: "book",
          catalogItemId: null,
          name: "Kniha",
          quantity: 1,
          unitAmount: 30_000,
          amount: 30_000,
          discount: 0,
          ratePercentage: 0,
          rateName: "Nulová",
        },
      ],
      recap: [
        {
          ratePercentage: 0,
          rateName: "Nulová",
          base: 30_000,
          tax: 0,
          total: 30_000,
        },
      ],
    })

    expect(withBook.lines[0]).toMatchObject({
      rate: null,
      exemption: "osvobozeno od DPH",
    })
    expect(withBook.recap).toEqual([
      { rate: "Osvobozeno od DPH", base: null, vat: null, total: "300,00" },
    ])
  })

  test("shows a discount under its line, and below the total only the rows that are not zero", () => {
    const cashWithTip = text({
      ...espressoAndCroissants,
      lines: [
        {
          itemId: "espresso",
          catalogItemId: null,
          name: "Espresso",
          quantity: 2,
          unitAmount: 6_500,
          amount: 13_000,
          discount: -1_300,
          ratePercentage: 2100,
          rateName: "Základní",
        },
      ],
      goodsTotal: 7_890,
      rounding: 10,
      tip: 1_000,
      overpayment: 0,
      paid: 8_900,
      paymentMethod: "cash",
    })

    expect(cashWithTip.lines[0]).toMatchObject({
      amount: "130,00",
      discount: { label: "Sleva", value: "-13,00" },
    })
    expect(cashWithTip.totals).toEqual([
      { label: "Celkem", value: "78,90 Kč" },
      { label: "Zaokrouhlení", value: "0,10 Kč" },
      { label: "Spropitné", value: "10,00 Kč" },
      { label: "Zaplaceno", value: "89,00 Kč" },
    ])
    expect(cashWithTip.paymentMethod).toEqual({
      label: "Platba",
      value: "hotově",
    })
  })

  test("holds the day of the supply, the dodatek, the establishment and money above the goods when the document has them", () => {
    const transfer = text({
      ...espressoAndCroissants,
      suppliedOn: "2027-03-14",
      seller: {
        ...espressoAndCroissants.seller,
        publicName: null,
        legalName: "Jana Lípová",
        legalNameAddition: "kavárna",
        establishmentAddress: "Náměstí 3, Brno",
      },
      overpayment: 4_500,
      paid: 20_000,
      paymentMethod: "transfer",
    })

    expect(transfer.seller).toEqual([
      "Jana Lípová, kavárna",
      "Lipová 12, 602 00 Brno",
      "IČO: 25596641",
      "DIČ: CZ25596641",
      "C 123456 vedená u Městského soudu v Praze",
      "Provozovna: Náměstí 3, Brno",
    ])
    expect(transfer.facts).toContainEqual({
      label: "DUZP",
      value: "14. 3. 2027",
    })
    expect(transfer.totals).toEqual([
      { label: "Celkem", value: "155,00 Kč" },
      { label: "Přeplatek", value: "45,00 Kč" },
      { label: "Zaplaceno", value: "200,00 Kč" },
    ])
    expect(transfer.paymentMethod.value).toBe("převodem")
  })

  test("names Qerko and bitcoin, and ends with the EET code once there is one", () => {
    expect(
      text({ ...espressoAndCroissants, paymentMethod: "qerko" }).paymentMethod
        .value
    ).toBe("Qerko")
    expect(
      text({ ...espressoAndCroissants, paymentMethod: "bitcoin" }, "abc-123")
    ).toMatchObject({
      paymentMethod: { label: "Platba", value: "bitcoinem" },
      eetCode: { label: "EET POK", value: "abc-123" },
    })
  })
})
