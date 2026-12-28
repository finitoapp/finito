import { testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"

import { createTestDeviceAccountDep } from "../../testing/background-jobs.ts"
import { billOfCatalogItems, issueDocuments } from "../../testing/documents.ts"
import { setFeatureEnabled } from "../app-settings/app-settings-actions.ts"
import {
  deleteBusinessActivity,
  findOrCreateBusinessActivity,
} from "../business-activity/business-activity-actions.ts"
import {
  confirmTransferByHand,
  correctToCash,
  createEetTestContext,
  createTestPayment,
  settleByCard,
  settleInCash,
} from "../eet/eet-test-fixtures.ts"
import { setLegalEntity } from "../legal-entity/legal-entity-actions.ts"
import { refundPayment } from "../refund/refund-actions.ts"
import { refundablePaymentLinesQuery } from "../refund/refund-queries.ts"
import {
  NonEmptyString255,
  NonNegativeInteger,
  PositiveNumber,
  TimestampMs,
} from "../shared/schema.ts"
import {
  issueCorrectiveDocument,
  issueTaxDocument,
  issueWithoutBuyer,
  replaceReceiptWithTaxDocument,
} from "../tax-document/tax-document-actions.ts"
import { taxDocumentsByPaymentIdQuery } from "../tax-document/tax-document-queries.ts"
import { archiveTaxRate, createTaxRate } from "../tax-rate/tax-rate-actions.ts"
import { TaxRatePercentage } from "../tax-rate/tax-rate-types.ts"
import {
  accountantExportFileName,
  loadAccountantExport,
  loadSalesExport,
  salesExportFileName,
} from "./accounting-export-actions.ts"

const minute = 60 * 1000
const june = {
  from: TimestampMs(Date.parse("2026-05-31T22:00:00Z")),
  to: TimestampMs(Date.parse("2026-06-30T22:00:00Z")),
}

/** The rows of a CSV whose fields hold no `;`, by header. */
const table = (csv: string): ReadonlyArray<Record<string, string>> => {
  const [header = "", ...lines] = csv.slice(1).split("\r\n").slice(0, -1)
  const names = header.split(";")
  return lines.map((line) =>
    Object.fromEntries(
      line.split(";").map((value, index) => [names[index] ?? "", value])
    )
  )
}

describe("loadAccountantExport", () => {
  test("lists every document issued in the period and nothing else", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps = {
      ...context.deps,
      ...device.deviceAccount,
      deviceId: context.deviceId,
      evoluOwner: context.deps.evolu.appOwner,
    }
    await using run = testCreateRun(deps)
    await issueDocuments(run, { vatPayer: false })

    const sale = await createTestPayment(context, { amount: 25_000 })
    await settleInCash(context, sale)
    await run.ok(issueTaxDocument(sale))
    context.clock.advance(minute)
    const refundId = await run.orThrow(
      refundPayment({
        paymentId: sale,
        method: "cashRegister",
        deviceId: context.deviceId,
        amount: NonNegativeInteger(5_000),
      })
    )
    await run.ok(issueCorrectiveDocument(refundId))
    context.clock.advance(minute)
    // A sale with no document is not the accountant's list's.
    const undocumented = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, undocumented)

    const result = await run(
      loadAccountantExport({ ...june, detail: "records" })
    )
    if (!result.ok) throw new Error(result.error.type)
    expect(result.value.documentCount).toBe(2)
    expect(
      table(result.value.content).map((row) => [
        row["Číslo dokladu"],
        row.Druh,
        row["Celkem dokladu"],
        row["Způsob platby"],
      ])
    ).toEqual([
      ["2026-A-000001", "doklad o zaplacení", "250,00", "hotově"],
      ["2026-A-000002", "doklad o vrácení platby", "-50,00", "hotově"],
    ])
    // The accountant learns neither the closing nor the payment (closing/0014).
    expect(result.value.content).not.toContain("Uzávěrka")
    expect(result.value.content).not.toContain("Číslo platby")
    expect(result.value.content).not.toContain("260605-A-1")
  })

  test.each([
    { name: "card", settle: settleByCard, frozen: "card", said: "kartou" },
    {
      name: "bank transfer",
      settle: confirmTransferByHand,
      frozen: "transfer",
      said: "převodem",
    },
  ])(
    "lists a $name corrected to cash as cash, though its document still says $frozen (payment/0044)",
    async ({ settle, frozen, said }) => {
      await using context = await createEetTestContext()
      await using device = await createTestDeviceAccountDep()
      await using run = testCreateRun({
        ...context.deps,
        ...device.deviceAccount,
        deviceId: context.deviceId,
        evoluOwner: context.deps.evolu.appOwner,
      })
      await issueDocuments(run, { vatPayer: false })
      const corrected = await createTestPayment(context, { amount: 25_000 })
      await settle(context, corrected)
      await run.ok(issueTaxDocument(corrected))
      context.clock.advance(minute)
      const byCard = await createTestPayment(context, { amount: 6_500 })
      await settleByCard(context, byCard)
      await run.ok(issueTaxDocument(byCard))

      const methods = async () => {
        const result = await run(
          loadAccountantExport({ ...june, detail: "records" })
        )
        if (!result.ok) throw new Error(result.error.type)
        return table(result.value.content).map((row) => row["Způsob platby"])
      }
      await expect(methods()).resolves.toEqual([said, "kartou"])

      await correctToCash(context, corrected)

      await expect(methods()).resolves.toEqual(["hotově", "kartou"])
      const [document] = await context.deps.evolu.loadQuery(
        taxDocumentsByPaymentIdQuery(corrected)
      )
      expect(document?.contentJson).toContain(`"paymentMethod":"${frozen}"`)
    }
  )

  test("splits doklady.csv by business activity only while the switch is on, under the names it has now", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps = {
      ...context.deps,
      ...device.deviceAccount,
      deviceId: context.deviceId,
      evoluOwner: context.deps.evolu.appOwner,
    }
    await using run = testCreateRun(deps)
    await issueDocuments(run, { vatPayer: false })
    const shop = await run.ok(
      findOrCreateBusinessActivity(NonEmptyString255("Obchod"))
    )
    const bar = await run.ok(
      findOrCreateBusinessActivity(NonEmptyString255("Bar"))
    )
    const billId = await billOfCatalogItems(run, [
      { name: "Espresso", unitAmount: 5_000, quantity: 2, taxRateId: null },
      {
        name: "Hrnek",
        unitAmount: 20_000,
        quantity: 1,
        taxRateId: null,
        businessActivityId: shop,
      },
      {
        name: "Pivo",
        unitAmount: 6_000,
        quantity: 1,
        taxRateId: null,
        businessActivityId: bar,
      },
    ])
    const sale = await createTestPayment(context, { billId, amount: 36_000 })
    await settleInCash(context, sale)
    await run.ok(issueTaxDocument(sale))
    context.clock.advance(minute)
    // Money back with no goods: a correction of part of the payment.
    const refundId = await run.orThrow(
      refundPayment({
        paymentId: sale,
        method: "cashRegister",
        deviceId: context.deviceId,
        amount: NonNegativeInteger(6_000),
      })
    )
    await run.ok(issueCorrectiveDocument(refundId))
    await run.ok(deleteBusinessActivity(bar))

    const documentsFile = async () => {
      const result = await run(
        loadAccountantExport({ ...june, detail: "records" })
      )
      if (!result.ok) throw new Error(result.error.type)
      return result.value.content
    }
    const rows = (csv: string) =>
      table(csv).map((row) => [
        row["Číslo dokladu"],
        row["Celkem za sazbu"],
        row.Činnost,
      ])

    const off = await documentsFile()
    expect(off).not.toContain("Činnost")
    expect(rows(off)).toEqual([
      ["2026-A-000001", "360,00", undefined],
      ["2026-A-000002", "-60,00", undefined],
    ])

    await run.ok(setFeatureEnabled("businessActivitiesEnabled", true))
    const on = await documentsFile()
    // The default was never named; Bar was deleted after it sold.
    expect(rows(on)).toEqual([
      ["2026-A-000001", "100,00", "Hlavní činnost"],
      ["2026-A-000001", "60,00", "Bar"],
      ["2026-A-000001", "200,00", "Obchod"],
      ["2026-A-000002", "-16,67", "Hlavní činnost"],
      ["2026-A-000002", "-10,00", "Bar"],
      ["2026-A-000002", "-33,33", "Obchod"],
    ])
    expect(await documentsFile()).toBe(on)
  }, 15_000)

  test("weighs a correction of part of a payment by what its document still held after earlier corrections", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps = {
      ...context.deps,
      ...device.deviceAccount,
      deviceId: context.deviceId,
      evoluOwner: context.deps.evolu.appOwner,
    }
    await using run = testCreateRun(deps)
    await issueDocuments(run, { vatPayer: false })
    await run.ok(setFeatureEnabled("businessActivitiesEnabled", true))
    const shop = await run.ok(
      findOrCreateBusinessActivity(NonEmptyString255("Obchod"))
    )
    const bar = await run.ok(
      findOrCreateBusinessActivity(NonEmptyString255("Bar"))
    )
    const billId = await billOfCatalogItems(run, [
      {
        name: "Hrnek",
        unitAmount: 10_000,
        quantity: 1,
        taxRateId: null,
        businessActivityId: shop,
      },
      {
        name: "Pivo",
        unitAmount: 10_000,
        quantity: 1,
        taxRateId: null,
        businessActivityId: bar,
      },
    ])
    const sale = await createTestPayment(context, { billId, amount: 20_000 })
    await settleInCash(context, sale)
    await run.ok(issueTaxDocument(sale))
    const mug = (
      await context.deps.evolu.loadQuery(refundablePaymentLinesQuery(sale))
    ).find(({ name }) => name === "Hrnek")
    if (mug === undefined) throw new Error("Expected the mug's line.")
    // The mug comes back first, then the rest of the money with no goods,
    // which can only be the beer's.
    context.clock.advance(minute)
    const mugBack = await run.orThrow(
      refundPayment({
        paymentId: sale,
        method: "cashRegister",
        deviceId: context.deviceId,
        lines: [{ paymentLineId: mug.id, quantity: PositiveNumber(1) }],
      })
    )
    await run.ok(issueCorrectiveDocument(mugBack))
    context.clock.advance(minute)
    const restBack = await run.orThrow(
      refundPayment({
        paymentId: sale,
        method: "cashRegister",
        deviceId: context.deviceId,
        amount: NonNegativeInteger(10_000),
      })
    )
    await run.ok(issueCorrectiveDocument(restBack))

    const result = await run(
      loadAccountantExport({ ...june, detail: "records" })
    )
    if (!result.ok) throw new Error(result.error.type)
    const csv = result.value.content
    expect(
      table(csv).map((row) => [
        row["Číslo dokladu"],
        row["Celkem za sazbu"],
        row.Činnost,
      ])
    ).toEqual([
      ["2026-A-000001", "100,00", "Bar"],
      ["2026-A-000001", "100,00", "Obchod"],
      ["2026-A-000002", "-100,00", "Obchod"],
      ["2026-A-000003", "-100,00", "Bar"],
    ])
  }, 15_000)

  test("takes back a receipt in the summary of the export that holds the tax document replacing it, and names the replacement by records (closing/0018)", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps = {
      ...context.deps,
      ...device.deviceAccount,
      deviceId: context.deviceId,
      evoluOwner: context.deps.evolu.appOwner,
    }
    await using run = testCreateRun(deps)
    await issueDocuments(run, { vatPayer: true })
    const standard = await run.ok(
      createTaxRate({
        name: NonEmptyString255("Základní"),
        rate: TaxRatePercentage(2100),
        isDefault: true,
      })
    )
    const billId = await billOfCatalogItems(run, [
      {
        name: "Svatební menu",
        unitAmount: 125_000,
        quantity: 20,
        taxRateId: standard,
      },
    ])
    const sale = await createTestPayment(context, {
      billId,
      amount: 2_500_000,
    })
    await settleInCash(context, sale)
    const receiptId = await run.orThrow(issueWithoutBuyer(sale))
    if (receiptId === null) throw new Error("No receipt.")
    context.clock.advance(minute)
    await run.orThrow(
      replaceReceiptWithTaxDocument({
        receiptId,
        buyer: {
          name: "Firma a.s.",
          address: "Dlouhá 1, 110 00 Praha 1",
          vatNumber: "CZ12345678",
        },
      })
    )

    const summary = await run(
      loadAccountantExport({ ...june, detail: "summary" })
    )
    if (!summary.ok) throw new Error(summary.error.type)
    expect(
      table(summary.value.content).map((row) => [
        row.Druh,
        row["DPH 21 %"],
        row.Celkem,
      ])
    ).toEqual([
      ["doklad o zaplacení (není daňovým dokladem)", "4338,84", "25000,00"],
      ["oprava tržby – nahrazeno daňovým dokladem", "-4338,84", "-25000,00"],
      ["daňový doklad", "4338,84", "25000,00"],
    ])

    const records = await run(
      loadAccountantExport({ ...june, detail: "records" })
    )
    if (!records.ok) throw new Error(records.error.type)
    const [receipt, taxDocument] = table(records.value.content)
    expect(receipt?.["Nahrazen dokladem"]).toBe(taxDocument?.["Číslo dokladu"])
    expect(taxDocument?.["Nahrazuje doklad"]).toBe(receipt?.["Číslo dokladu"])
  })

  test("refuses a business that is not Czech", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    await using run = testCreateRun({
      ...context.deps,
      ...device.deviceAccount,
      deviceId: context.deviceId,
    })

    expect(
      await run(loadAccountantExport({ ...june, detail: "records" }))
    ).toEqual({
      ok: false,
      error: { type: "NotCzechBusiness", country: null },
    })
  })
})

/**
 * From the test clock's June, where refunds and payment numbers fall, to
 * after now, where Evolu dates a payment's `createdAt`.
 */
const salesPeriod = () =>
  ({
    from: june.from,
    to: TimestampMs(Date.now() + 24 * 60 * minute),
    detail: "records",
  }) as const

describe("loadSalesExport", () => {
  test("lists the paid sales by rate and their refunds below zero, a sale without a document too, and no unpaid payment", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps = {
      ...context.deps,
      ...device.deviceAccount,
      deviceId: context.deviceId,
      evoluOwner: context.deps.evolu.appOwner,
    }
    await using run = testCreateRun(deps)
    await issueDocuments(run, { vatPayer: false })

    const sale = await createTestPayment(context, { amount: 25_000 })
    await settleInCash(context, sale)
    await run.ok(issueTaxDocument(sale))
    context.clock.advance(minute)
    const refundId = await run.orThrow(
      refundPayment({
        paymentId: sale,
        method: "cashRegister",
        deviceId: context.deviceId,
        amount: NonNegativeInteger(5_000),
      })
    )
    await run.ok(issueCorrectiveDocument(refundId))
    context.clock.advance(minute)
    const undocumented = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, undocumented)
    context.clock.advance(minute)
    // Never paid: no sale.
    await createTestPayment(context, { amount: 9_900 })

    const result = await run(loadSalesExport(salesPeriod()))
    if (!result.ok) throw new Error("Expected the sales export.")
    expect(result.value.saleCount).toBe(2)
    expect(result.value.refundCount).toBe(1)
    expect(
      table(result.value.content).map((row) => [
        row["Číslo platby"],
        row.Druh,
        row["Název sazby"],
        row["Celkem za sazbu"],
        row["Celkem platby"],
        row["Způsob platby"],
        row["Číslo dokladu"],
      ])
    ).toEqual([
      [
        "260605-A-1",
        "prodej",
        "bez sazby",
        "250,00",
        "250,00",
        "hotovost",
        "2026-A-000001",
      ],
      [
        "260605-A-1",
        "vrácení",
        "bez sazby",
        "-50,00",
        "-50,00",
        "hotovost",
        "2026-A-000002",
      ],
      ["260605-A-2", "prodej", "bez sazby", "65,00", "65,00", "hotovost", ""],
    ])
    expect(result.value.content).not.toContain("Činnost")
  })

  test("sums the sales of a day by kind and way of payment, refunds apart, counting the payments (closing/0017)", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps = {
      ...context.deps,
      ...device.deviceAccount,
      deviceId: context.deviceId,
      evoluOwner: context.deps.evolu.appOwner,
    }
    await using run = testCreateRun(deps)
    await issueDocuments(run, { vatPayer: false })

    const sale = await createTestPayment(context, { amount: 25_000 })
    await settleInCash(context, sale)
    context.clock.advance(minute)
    const refundId = await run.orThrow(
      refundPayment({
        paymentId: sale,
        method: "cashRegister",
        deviceId: context.deviceId,
        amount: NonNegativeInteger(5_000),
      })
    )
    expect(refundId).toBeDefined()
    context.clock.advance(minute)
    const another = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, another)

    const result = await run(
      loadSalesExport({ ...salesPeriod(), detail: "summary" })
    )
    if (!result.ok) throw new Error("Expected the sales export.")
    expect(result.value.saleCount).toBe(2)
    // A sale's day is its row's createdAt, which Evolu stamps by the real
    // clock, a refund's the test clock's: compare the rows apart from it.
    const rows = table(result.value.content)
    expect(rows).toHaveLength(2)
    expect(
      rows.map((row) => [
        row.Druh,
        row["Způsob platby"],
        row["Počet plateb"],
        row["Bez DPH"],
        row.Celkem,
      ])
    ).toEqual(
      expect.arrayContaining([
        ["prodej", "hotovost", "2", "315,00", "315,00"],
        ["vrácení", "hotovost", "1", "-50,00", "-50,00"],
      ])
    )
  })

  test("gives a VAT payer's summary a column for each active rate of the account, sold at or not, and a non-payer's none (closing/0019)", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps = {
      ...context.deps,
      ...device.deviceAccount,
      deviceId: context.deviceId,
      evoluOwner: context.deps.evolu.appOwner,
    }
    await using run = testCreateRun(deps)
    await issueDocuments(run, { vatPayer: true })
    const rate = (name: string, percentage: number) =>
      run.ok(
        createTaxRate({
          name: NonEmptyString255(name),
          rate: TaxRatePercentage(percentage),
          isDefault: false,
        })
      )
    const reduced = await rate("Snížená", 1200)
    await rate("Základní", 2100)
    await run.ok(archiveTaxRate(await rate("Stará", 1500)))
    const billId = await billOfCatalogItems(run, [
      { name: "Chléb", unitAmount: 5_600, quantity: 1, taxRateId: reduced },
    ])
    await settleInCash(
      context,
      await createTestPayment(context, { billId, amount: 5_600 })
    )

    const header = async () => {
      const result = await run(
        loadSalesExport({ ...salesPeriod(), detail: "summary" })
      )
      if (!result.ok) throw new Error("Expected the sales export.")
      return Object.keys(table(result.value.content)[0] ?? {}).filter(
        (name) => name.startsWith("Základ") || name.startsWith("DPH")
      )
    }
    expect(await header()).toEqual([
      "Základ 21 %",
      "DPH 21 %",
      "Základ 12 %",
      "DPH 12 %",
    ])

    await run.ok(setLegalEntity({ country: "CZ", vatPayer: false }))
    expect(await header()).toEqual([])
  })

  test("splits each sale and refund by business activity while the switch is on, money back with no goods by what the payment sold", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps = {
      ...context.deps,
      ...device.deviceAccount,
      deviceId: context.deviceId,
      evoluOwner: context.deps.evolu.appOwner,
    }
    await using run = testCreateRun(deps)
    await issueDocuments(run, { vatPayer: false })
    await run.ok(setFeatureEnabled("businessActivitiesEnabled", true))
    const shop = await run.ok(
      findOrCreateBusinessActivity(NonEmptyString255("Obchod"))
    )
    const bar = await run.ok(
      findOrCreateBusinessActivity(NonEmptyString255("Bar"))
    )
    const billId = await billOfCatalogItems(run, [
      { name: "Espresso", unitAmount: 5_000, quantity: 2, taxRateId: null },
      {
        name: "Hrnek",
        unitAmount: 20_000,
        quantity: 1,
        taxRateId: null,
        businessActivityId: shop,
      },
      {
        name: "Pivo",
        unitAmount: 6_000,
        quantity: 1,
        taxRateId: null,
        businessActivityId: bar,
      },
    ])
    const sale = await createTestPayment(context, { billId, amount: 36_000 })
    await settleInCash(context, sale)
    context.clock.advance(minute)
    await run.orThrow(
      refundPayment({
        paymentId: sale,
        method: "cashRegister",
        deviceId: context.deviceId,
        amount: NonNegativeInteger(6_000),
      })
    )

    const result = await run(loadSalesExport(salesPeriod()))
    if (!result.ok) throw new Error("Expected the sales export.")
    expect(
      table(result.value.content).map((row) => [
        row.Druh,
        row["Celkem za sazbu"],
        row["Celkem platby"],
        row.Činnost,
      ])
    ).toEqual([
      ["prodej", "100,00", "360,00", "Hlavní činnost"],
      ["prodej", "60,00", "", "Bar"],
      ["prodej", "200,00", "", "Obchod"],
      ["vrácení", "-16,67", "-60,00", "Hlavní činnost"],
      ["vrácení", "-10,00", "", "Bar"],
      ["vrácení", "-33,33", "", "Obchod"],
    ])
  }, 15_000)

  test("lists a business of any country", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    await using run = testCreateRun({
      ...context.deps,
      ...device.deviceAccount,
      deviceId: context.deviceId,
    })
    const sale = await createTestPayment(context, { amount: 4_200 })
    await settleInCash(context, sale)

    const result = await run(loadSalesExport(salesPeriod()))
    expect(result.ok && result.value.saleCount).toBe(1)
  })
})

describe("salesExportFileName", () => {
  test("names the first and the last day of the period, and a summary as such", () => {
    expect(salesExportFileName({ ...june, detail: "records" })).toBe(
      "prodeje-2026-06-01_2026-06-30.csv"
    )
    expect(salesExportFileName({ ...june, detail: "summary" })).toBe(
      "prodeje-souhrn-2026-06-01_2026-06-30.csv"
    )
  })
})

describe("accountantExportFileName", () => {
  test("names the first and the last day of the period, and a summary as such", () => {
    expect(accountantExportFileName({ ...june, detail: "records" })).toBe(
      "doklady-2026-06-01_2026-06-30.csv"
    )
    expect(accountantExportFileName({ ...june, detail: "summary" })).toBe(
      "doklady-souhrn-2026-06-01_2026-06-30.csv"
    )
  })
})
