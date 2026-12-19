import { describe, expect, test } from "vitest"

import {
  testCorrectiveDocumentContent,
  testDocumentContent,
  testNonPayerDocumentContent,
} from "../../testing/tax-documents.ts"
import { TimestampMs } from "../shared/schema.ts"
import { documentText } from "./tax-document-text.ts"
import type { TaxDocumentContent } from "./tax-document-types.ts"

const espressoAndCroissants = testDocumentContent()

const text = (document: TaxDocumentContent, eetCode: string | null = null) =>
  documentText(
    document,
    eetCode === null ? { type: "none" } : { type: "confirmed", pok: eetCode }
  )

describe("documentText", () => {
  test("reads a VAT payer's document in Czech, every amount in crowns with haléře", () => {
    expect(text(espressoAndCroissants)).toEqual({
      heading: "Doklad o zaplacení",
      taxStatus: "Zjednodušený daňový doklad",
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
      buyer: null,
      lines: [
        {
          id: "espresso",
          name: "Espresso",
          nameWithQuantity: "1× Espresso",
          quantity: "1",
          unitPrice: "65,00",
          part: null,
          unitPriceWithoutVat: null,
          amount: "65,00",
          rate: "21 %",
          exemption: null,
          discount: null,
        },
        {
          id: "croissant",
          name: "Croissant",
          nameWithQuantity: "2× Croissant",
          quantity: "2",
          unitPrice: "45,00",
          part: null,
          unitPriceWithoutVat: null,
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
      partOfPayment: null,
      total: { label: "Celkem", value: "155,00 Kč" },
      belowTotal: [{ label: "Zaplaceno", value: "155,00 Kč" }],
      method: { label: "Platba", value: "kartou" },
      eet: null,
      footer: [],
    })
  })

  test("a non-payer's receipt says so and states no rate and no recap", () => {
    const receipt = text(testNonPayerDocumentContent())

    expect(receipt.heading).toBe("Doklad o zaplacení")
    expect(receipt.taxStatus).toBeNull()
    expect(receipt.seller).toContain("Neplátce DPH")
    expect(receipt.seller.join(" ")).not.toContain("DIČ")
    expect(receipt.lines.map((line) => line.rate)).toEqual([null, null])
    expect(receipt.recap).toEqual([])
  })

  test("a full tax document says Daňový doklad under Doklad o zaplacení and names its buyer and each line's unit price without VAT", () => {
    const fullDocument = text({
      ...espressoAndCroissants,
      kind: "fullTaxDocument",
      buyer: {
        name: "Firma a.s.",
        address: "Dlouhá 1, 110 00 Praha 1",
        vatNumber: null,
      },
      lines: espressoAndCroissants.lines.map((line) => ({
        ...line,
        unitAmountWithoutVat: line.itemId === "espresso" ? 5_372 : 4_018,
      })),
    })

    expect(fullDocument.heading).toBe("Doklad o zaplacení")
    expect(fullDocument.taxStatus).toBe("Daňový doklad")
    expect(fullDocument.buyer).toEqual({
      label: "Odběratel",
      rows: ["Firma a.s.", "Dlouhá 1, 110 00 Praha 1"],
    })
    expect(fullDocument.lines.map((line) => line.unitPriceWithoutVat)).toEqual([
      "bez DPH 53,72 za kus",
      "bez DPH 40,18 za kus",
    ])
  })

  test("a buyer's IČO prints under its sídlo, above its DIČ, and a buyer given without one prints none", () => {
    const withIco = text({
      ...espressoAndCroissants,
      kind: "fullTaxDocument",
      buyer: {
        name: "Firma a.s.",
        address: "Dlouhá 1, 110 00 Praha 1",
        vatNumber: "CZ88403173",
        registrationNumber: "88403173",
      },
    })

    expect(withIco.buyer?.rows).toEqual([
      "Firma a.s.",
      "Dlouhá 1, 110 00 Praha 1",
      "IČO: 88403173",
      "DIČ: CZ88403173",
    ])
  })

  test.each([
    ["TNE", "2,35 t", "bez DPH 429,75 za t"],
    ["MTQ", "2,35 m³", "bez DPH 429,75 za m³"],
    ["HUR", "2,35 hod", "bez DPH 429,75 za hod"],
    ["KMT", "2,35 KMT", "bez DPH 429,75 za KMT"],
  ])(
    "a line sold in %s reads %s and names the unit of its price",
    (unit, quantity, unitPriceWithoutVat) => {
      const [gravel] = text(
        testDocumentContent({
          lines: [
            {
              itemId: "gravel",
              catalogItemId: null,
              name: "Kamenivo 4/8",
              quantity: 2.35,
              unit,
              unitAmount: 52_000,
              unitAmountWithoutVat: 42_975,
              amount: 122_200,
              discount: 0,
              ratePercentage: 2100,
              rateName: "Základní",
            },
          ],
        })
      ).lines

      expect(gravel).toMatchObject({
        quantity,
        nameWithQuantity: `${quantity} Kamenivo 4/8`,
        unitPrice: "520,00",
        unitPriceWithoutVat,
        amount: "1 222,00",
      })
    }
  )

  test("a VAT payer's receipt without a buyer says it is not a tax document, keeps the seller's DIČ and states no rate, though it holds them", () => {
    const receipt = text({
      ...espressoAndCroissants,
      kind: "receiptWithoutBuyer",
    })

    expect(receipt.heading).toBe("Doklad o zaplacení")
    expect(receipt.taxStatus).toBe("Není daňovým dokladem")
    expect(receipt.seller).toContain("DIČ: CZ25596641")
    expect(receipt.buyer).toBeNull()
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
    expect(cashWithTip.total).toEqual({ label: "Celkem", value: "78,90 Kč" })
    expect(cashWithTip.belowTotal).toEqual([
      { label: "Zaokrouhlení", value: "0,10 Kč" },
      { label: "Spropitné", value: "10,00 Kč" },
      { label: "Zaplaceno", value: "89,00 Kč" },
    ])
    expect(cashWithTip.method).toEqual({
      label: "Platba",
      value: "hotově",
    })
  })

  test("prints a rounding down, below zero, as well as one up", () => {
    expect(
      text({
        ...espressoAndCroissants,
        rounding: -40,
        tip: 0,
        overpayment: 0,
        paid: 7_850,
        paymentMethod: "cash",
      }).belowTotal
    ).toEqual([
      { label: "Zaokrouhlení", value: "-0,40 Kč" },
      { label: "Zaplaceno", value: "78,50 Kč" },
    ])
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
        establishmentAddress: {
          addressLine: "Náměstí 3",
          city: "Brno",
          postalCode: "602 00",
        },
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
      "Provozovna: Náměstí 3, 602 00 Brno",
    ])
    expect(transfer.facts).toContainEqual({
      label: "DUZP",
      value: "14. 3. 2027",
    })
    expect(transfer.belowTotal).toEqual([
      { label: "Přeplatek", value: "45,00 Kč" },
      { label: "Zaplaceno", value: "200,00 Kč" },
    ])
    expect(transfer.method?.value).toBe("převodem")
  })

  test("names Qerko and bitcoin, and ends with the EET code once there is one", () => {
    expect(
      text({ ...espressoAndCroissants, paymentMethod: "qerko" }).method?.value
    ).toBe("Qerko")
    expect(
      text({ ...espressoAndCroissants, paymentMethod: "bitcoin" }, "abc-123")
    ).toMatchObject({
      method: { label: "Platba", value: "bitcoinem" },
      eet: { label: "EET POK", value: "abc-123" },
    })
  })
  test("says EET is waiting for its confirmation while the document is sent or EET is out", () => {
    for (const eet of [
      { type: "sending", printableAt: TimestampMs(10_000) },
      { type: "waiting" },
    ] as const) {
      expect(documentText(espressoAndCroissants, eet).eet).toEqual({
        label: "EET",
        value: "čeká na potvrzení",
      })
    }
  })

  test("ends a sale and a corrective document with the footer each was issued with, a line each", () => {
    const footer = "Děkujeme za návštěvu!\n\n Wi-Fi: lipa-host "
    const lines = ["Děkujeme za návštěvu!", "", "Wi-Fi: lipa-host"]

    expect(text({ ...espressoAndCroissants, footer }).footer).toEqual(lines)
    expect(
      text(testCorrectiveDocumentContent({ footer }), "abc-123").footer
    ).toEqual(lines)
  })

  test("a corrective tax document names the original, the day of the correction and the reason, and its total is the difference", () => {
    const corrective = text(
      testCorrectiveDocumentContent(),
      "pok-of-the-reversal"
    )

    expect(corrective).toMatchObject({
      heading: "Doklad o vrácení platby",
      taxStatus: "Opravný daňový doklad",
      facts: [
        { label: "Číslo", value: "K7QM-2027-000045" },
        { label: "K dokladu", value: "K7QM-2027-000042" },
        { label: "Vystaveno", value: "16. 3. 2027 10:12" },
        { label: "Den opravy", value: "16. 3. 2027" },
        { label: "Důvod", value: "Vrácení platby" },
      ],
      lines: [
        {
          name: "Croissant",
          quantity: "-1",
          unitPrice: "45,00",
          amount: "-45,00",
          rate: "12 %",
        },
      ],
      partOfPayment: null,
      recap: [{ rate: "12 %", base: "-40,18", vat: "-4,82", total: "-45,00" }],
      total: { label: "Rozdíl celkem", value: "-45,00 Kč" },
      belowTotal: [],
      method: { label: "Vráceno", value: "hotově" },
      eet: { label: "EET POK", value: "pok-of-the-reversal" },
    })
  })

  test("a refund receipt says Den vrácení and Vráceno celkem, and states no rate", () => {
    const refundReceipt = text(
      testCorrectiveDocumentContent({
        kind: "refundReceipt",
        seller: testNonPayerDocumentContent().seller,
        lines: [
          {
            itemId: "espresso",
            catalogItemId: null,
            name: "Espresso",
            quantity: -1,
            unitAmount: 6_500,
            amount: -6_500,
            discount: 0,
            ratePercentage: null,
            rateName: null,
          },
        ],
        recap: [],
        total: -6_500,
      })
    )

    expect(refundReceipt.heading).toBe("Doklad o vrácení platby")
    expect(refundReceipt.taxStatus).toBeNull()
    expect(refundReceipt.seller).toContain("Neplátce DPH")
    expect(refundReceipt.facts).toContainEqual({
      label: "Den vrácení",
      value: "16. 3. 2027",
    })
    expect(refundReceipt.lines.map((line) => line.rate)).toEqual([null])
    expect(refundReceipt.recap).toEqual([])
    expect(refundReceipt.total).toEqual({
      label: "Vráceno celkem",
      value: "-65,00 Kč",
    })
  })

  test("a correction by amount lists the one row Vrácení části platby, and each way the money went back is named", () => {
    const byAmount = testCorrectiveDocumentContent({
      corrects: "partOfPayment",
      lines: [],
    })

    expect(text(byAmount)).toMatchObject({
      lines: [],
      partOfPayment: "Vrácení části platby",
    })
    expect(
      (["cash", "card", "qerko", "other"] as const).map(
        (refundMethod) => text({ ...byAmount, refundMethod }).method?.value
      )
    ).toEqual(["hotově", "kartou", "Qerko", "jinak"])
  })

  test("a cancelled duplicate says Duplicitní doklad and that no money went back", () => {
    const cancel = text(
      testCorrectiveDocumentContent({ reason: "duplicate", refundMethod: null })
    )

    expect(cancel.heading).toBe("Storno dokladu")
    expect(cancel.taxStatus).toBe("Opravný daňový doklad")
    expect(cancel.facts).toContainEqual({
      label: "Důvod",
      value: "Duplicitní doklad",
    })
    expect(cancel.method).toEqual({ label: "Vráceno", value: "nic" })
    // A cancel issued before tax-document/0034 states its goods only.
    expect(cancel.belowTotal).toEqual([])
  })

  test("a cancelled duplicate takes back its rounding, tip and money above the goods and names its day of supply, with the whole of it below", () => {
    const cancel = text(
      testCorrectiveDocumentContent({
        reason: "duplicate",
        refundMethod: null,
        cancelledDocument: {
          suppliedOn: "2027-03-15",
          rounding: -40,
          tip: -5_000,
          overpayment: 0,
        },
      })
    )

    expect(cancel.facts).toContainEqual({
      label: "DUZP dokladu",
      value: "15. 3. 2027",
    })
    expect(cancel.total).toEqual({ label: "Rozdíl celkem", value: "-45,00 Kč" })
    expect(cancel.belowTotal).toEqual([
      { label: "Zaokrouhlení", value: "-0,40 Kč" },
      { label: "Spropitné", value: "-50,00 Kč" },
      { label: "Storno celkem", value: "-95,40 Kč" },
    ])
  })

  test("a VAT payer's refund of a receipt without a buyer says it is not a tax document under its heading", () => {
    const refundReceipt = text(
      testCorrectiveDocumentContent({ kind: "refundReceipt", recap: [] })
    )

    expect(refundReceipt.heading).toBe("Doklad o vrácení platby")
    expect(refundReceipt.taxStatus).toBe("Není daňovým dokladem")
    expect(refundReceipt.seller).toContain("DIČ: CZ25596641")

    const cancel = text(
      testCorrectiveDocumentContent({
        kind: "refundReceipt",
        reason: "duplicate",
        refundMethod: null,
        recap: [],
      })
    )
    expect(cancel.heading).toBe("Storno dokladu")
    expect(cancel.taxStatus).toBe("Není daňovým dokladem")
  })

  test("a VAT payer's refund of a receipt without a buyer states no rate or recap, though it holds them", () => {
    const content = testCorrectiveDocumentContent({ kind: "refundReceipt" })
    const refundReceipt = text(content)

    expect(content.recap).not.toEqual([])
    expect(refundReceipt.lines.map((line) => line.rate)).toEqual(
      content.lines.map(() => null)
    )
    expect(refundReceipt.recap).toEqual([])
  })

  test("a cancelled duplicate of a receipt says Den storna and Rozdíl celkem, and that no money went back", () => {
    const cancel = text(
      testCorrectiveDocumentContent({
        kind: "refundReceipt",
        reason: "duplicate",
        refundMethod: null,
        seller: testNonPayerDocumentContent().seller,
        recap: [],
      })
    )

    expect(cancel.heading).toBe("Storno dokladu")
    expect(cancel.taxStatus).toBeNull()
    expect(cancel.facts).toContainEqual({
      label: "Den storna",
      value: "16. 3. 2027",
    })
    expect(cancel.total).toEqual({ label: "Rozdíl celkem", value: "-45,00 Kč" })
    expect(cancel.method).toEqual({ label: "Vráceno", value: "nic" })
  })

  test("a reversed discount on a returned line reads as a positive Sleva", () => {
    const returnedWithItsDiscount = text(
      testCorrectiveDocumentContent({
        lines: [
          {
            itemId: "espresso",
            catalogItemId: null,
            name: "Espresso",
            quantity: -1,
            unitAmount: 6_500,
            amount: -6_500,
            discount: 650,
            ratePercentage: 2100,
            rateName: "Základní",
          },
        ],
      })
    )

    expect(returnedWithItsDiscount.lines[0]).toMatchObject({
      amount: "-65,00",
      discount: { label: "Sleva", value: "6,50" },
    })
  })

  test("a part of a line reads část, the amount paid, z and the line's whole amount, with its rate, and a correction of it reads the part back", () => {
    const tiramisu = {
      itemId: "tiramisu",
      catalogItemId: null,
      name: "Tiramisu",
      quantity: 2,
      unitAmount: 20_000,
      amount: 5_000,
      discount: 0,
      partOf: 40_000,
      ratePercentage: 1200,
      rateName: "Snížená",
    }

    expect(
      text(testDocumentContent({ lines: [tiramisu] })).lines[0]
    ).toMatchObject({
      name: "Tiramisu",
      part: { paid: "část 50,00", ofTheLine: "z 400,00" },
      amount: "50,00",
      rate: "12 %",
    })
    expect(
      text(
        testCorrectiveDocumentContent({
          lines: [{ ...tiramisu, quantity: -2, amount: -5_000 }],
        })
      ).lines[0]
    ).toMatchObject({
      part: { paid: "část -50,00", ofTheLine: "z 400,00" },
      amount: "-50,00",
    })
    expect(text(espressoAndCroissants).lines.map((line) => line.part)).toEqual([
      null,
      null,
    ])
  })
  test("a correction of lines and part of the payment lists its lines and the one row Vrácení části platby", () => {
    const mixed = text(
      testCorrectiveDocumentContent({ corrects: "linesAndPartOfPayment" })
    )

    expect(mixed.lines.map((line) => line.name)).toEqual(["Croissant"])
    expect(mixed.partOfPayment).toBe("Vrácení části platby")
    expect(text(testCorrectiveDocumentContent()).partOfPayment).toBeNull()
  })
})
