import { testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"

import { createTestDeviceAccountDep } from "../../testing/background-jobs.ts"
import { billOfCatalogItems, issueDocuments } from "../../testing/documents.ts"
import { createAccount } from "../account/account-actions.ts"
import type { AccountId } from "../account/account-types.ts"
import { createAccountTransaction } from "../account-transaction/account-transaction-actions.ts"
import { setFeatureEnabled } from "../app-settings/app-settings-actions.ts"
import {
  deleteBusinessActivity,
  findOrCreateBusinessActivity,
} from "../business-activity/business-activity-actions.ts"
import {
  createEetTestContext,
  createTestPayment,
  type EetTestContext,
  settleInCash,
} from "../eet/eet-test-fixtures.ts"
import { createPayment } from "../payment/payment-actions.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import { claimManualReconciliation } from "../reconciliation-claim/reconciliation-claim-actions.ts"
import { refundPayment } from "../refund/refund-actions.ts"
import { refundablePaymentLinesQuery } from "../refund/refund-queries.ts"
import {
  createRowId,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import { SparkSecret } from "../shared/key-derivation.ts"
import {
  BitcoinAddress,
  Integer,
  NonEmptyString255,
  NonEmptyStringSchema,
  NonNegativeInteger,
  PositiveInteger,
  PositiveNumber,
  TimestampMs,
} from "../shared/schema.ts"
import {
  issueCorrectiveDocument,
  issueTaxDocument,
} from "../tax-document/tax-document-actions.ts"
import { confirmOnchainWithdrawalSent } from "../withdraw/withdraw-actions.ts"
import { type ClosingDeps, closeNow } from "./closing-actions.ts"
import {
  accountantExportFileName,
  loadAccountantExport,
} from "./closing-export-actions.ts"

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

const createSparkAccount = async (deps: ClosingDeps): Promise<AccountId> => {
  await using run = testCreateRun(deps)
  const accountId = await run.ok(
    createAccount({
      deviceId: null,
      name: NonEmptyString255("Spark wallet"),
      spark: { secret: SparkSecret("42373a7543db65ae0228ead6c9cbffcc") },
    })
  )
  await run.ok(
    createAccountTransaction({
      accountId,
      amount: Integer(40_000),
      currency: "BTC",
      occurredAt: TimestampMs(Date.parse("2026-05-20T10:00:00Z")),
      note: null,
      internalTransferGroupId: null,
      source: { deviceId: null, source: "auto" },
      spark: { sparkTransferId: NonEmptyStringSchema.decode("transfer-may") },
    })
  )
  return accountId
}

const paidWithSpark = async (
  context: EetTestContext,
  deps: ClosingDeps,
  sparkAccountId: AccountId
): Promise<PaymentId> => {
  await using run = testCreateRun(deps)
  const now = TimestampMs(context.clock.date.now().getTime())
  const paymentId = await run.orThrow(
    createPayment({
      deviceId: context.deviceId,
      billId: null,
      tableId: null,
      amount: NonNegativeInteger(25_000),
      currency: "CZK",
      tipAmount: NonNegativeInteger(0),
      canceledAt: null,
      expiresAt: null,
      spark: {
        accountId: sparkAccountId,
        amountSats: NonNegativeInteger(16_000),
        exchangeRate: PositiveNumber(1_550_000),
        exchangeRateSource: "yadio",
        exchangeRateFetchedAt: now,
        lightning: {
          lnInvoice: NonEmptyStringSchema.decode("lnbc1test"),
          lightningReceiveRequestId: null,
          paymentHash: null,
          paymentPreimage: null,
        },
      },
    })
  )
  const accountTransactionId = await run.ok(
    createAccountTransaction({
      accountId: sparkAccountId,
      amount: Integer(16_000),
      currency: "BTC",
      occurredAt: now,
      note: null,
      internalTransferGroupId: null,
      source: { deviceId: null, source: "auto" },
      spark: {
        sparkTransferId: NonEmptyStringSchema.decode(`transfer-${paymentId}`),
      },
    })
  )
  await run.ok(
    claimManualReconciliation({
      paymentId,
      accountTransactionId,
      deviceId: context.deviceId,
    })
  )
  return paymentId
}

/** An on-chain withdrawal of 5 000 sats and a fee of 250 that left the wallet. */
const withdrawOnchain = async (
  deps: ClosingDeps,
  accountId: AccountId
): Promise<void> => {
  const { evolu } = deps
  const id = createRowId<"Withdrawal">()
  await runMutationWithCompletion((options) => {
    const owned = { ...options, owner: evolu.appOwner }
    evolu.upsert(
      "withdrawal",
      {
        id,
        accountId,
        deviceId: null,
        amountSats: PositiveInteger(5_000),
        accountTransactionId: createRowId<"AccountTransaction">(),
        failedAt: null,
        failureReason: null,
      },
      owned
    )
    evolu.upsert(
      "withdrawalOnchain",
      {
        id,
        onchainAddress: BitcoinAddress(
          "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq"
        ),
        exitSpeed: "slow",
        feeSats: NonNegativeInteger(250),
      },
      owned
    )
  })
  await using run = testCreateRun(deps)
  await run.orThrow(
    confirmOnchainWithdrawalSent({ withdrawalId: id, deviceId: null })
  )
}

describe("loadAccountantExport", () => {
  test("gives the five files of the closings, movements, documents and bitcoin of the period", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps: ClosingDeps = {
      ...context.deps,
      ...device.deviceAccount,
      deviceId: context.deviceId,
      evoluOwner: context.deps.evolu.appOwner,
    }
    await using run = testCreateRun(deps)
    await issueDocuments(run, { vatPayer: false })
    const sparkAccountId = await createSparkAccount(deps)

    const cashSale = await createTestPayment(context, { amount: 25_000 })
    await settleInCash(context, cashSale)
    await run.ok(issueTaxDocument(cashSale))
    context.clock.advance(minute)
    const refundId = await run.orThrow(
      refundPayment({
        paymentId: cashSale,
        method: "cashRegister",
        deviceId: context.deviceId,
        amount: NonNegativeInteger(5_000),
      })
    )
    await run.ok(issueCorrectiveDocument(refundId))
    context.clock.advance(minute)
    const bitcoinSale = await paidWithSpark(context, deps, sparkAccountId)
    await run.ok(issueTaxDocument(bitcoinSale))
    context.clock.advance(minute)
    await withdrawOnchain(deps, sparkAccountId)
    context.clock.advance(minute)
    expect(await run(closeNow())).toMatchObject({ ok: true })
    context.clock.advance(minute)
    const waiting = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, waiting)
    context.clock.advance(minute)

    const result = await run(loadAccountantExport(june))
    if (!result.ok) throw new Error(result.error.type)
    const { files, ...counts } = result.value
    const file = (name: string) =>
      table(files.find((candidate) => candidate.name === name)?.content ?? "")

    expect(counts).toEqual({
      closingCount: 1,
      documentCount: 3,
      incompleteClosings: [],
    })
    expect(files.map(({ name }) => name)).toEqual([
      "uzaverky.csv",
      "uzaverky-souhrn.csv",
      "pohyby.csv",
      "doklady.csv",
      "bitcoin.csv",
    ])
    expect(file("uzaverky.csv")).toEqual([
      expect.objectContaining({
        Uzávěrka: "Z-2026-0001",
        "Prodeje (počet)": "2",
        "Vrácení (počet)": "1",
        Tržby: "500,00",
        Vráceno: "-50,00",
        "Pohyb hotovosti": "200,00",
        "Bitcoin patří": "podniku",
        "Doklady od": "2026-A-000001",
        "Doklady do": "2026-A-000003",
      }),
    ])
    // A sale's day of supply is its payment's Evolu `createdAt`, which the
    // test clock does not set, so the lines are compared in no order.
    expect(
      file("uzaverky-souhrn.csv")
        .map((row) =>
          [row.Pohyb, row["Způsob platby"], row["Sazba DPH"], row.Celkem].join(
            "|"
          )
        )
        .toSorted()
    ).toEqual([
      "prodej|bitcoin (Spark)|bez sazby|250,00",
      "prodej|hotovost|bez sazby|250,00",
      "vrácení|hotovost|bez sazby|-50,00",
    ])
    expect(
      file("pohyby.csv").map((row) => [
        row.Stav,
        row.Důvod,
        row.Uzávěrka,
        row.Pohyb,
        row.Celkem,
        row.Doklady,
        row.Sats,
      ])
    ).toEqual([
      [
        "v uzávěrce",
        "",
        "Z-2026-0001",
        "prodej",
        "250,00",
        "2026-A-000001",
        "",
      ],
      [
        "v uzávěrce",
        "",
        "Z-2026-0001",
        "vrácení",
        "-50,00",
        "2026-A-000002",
        "",
      ],
      [
        "v uzávěrce",
        "",
        "Z-2026-0001",
        "prodej",
        "250,00",
        "2026-A-000003",
        "16000",
      ],
      ["neuzavřeno", "čeká na doklad", "", "prodej", "65,00", "", ""],
    ])
    expect(
      file("doklady.csv").map((row) => [
        row["Číslo dokladu"],
        row.Druh,
        row["Celkem dokladu"],
        row["Způsob platby"],
        row.Uzávěrka,
      ])
    ).toEqual([
      [
        "2026-A-000001",
        "doklad o zaplacení",
        "250,00",
        "hotově",
        "Z-2026-0001",
      ],
      [
        "2026-A-000002",
        "doklad o vrácení platby",
        "-50,00",
        "hotově",
        "Z-2026-0001",
      ],
      [
        "2026-A-000003",
        "doklad o zaplacení",
        "250,00",
        "bitcoinem",
        "Z-2026-0001",
      ],
    ])
    expect(
      file("bitcoin.csv").map((row) => [
        row.Řádek,
        row.Sats,
        row["Číslo platby"],
        row.Částka,
      ])
    ).toEqual([
      ["počáteční stav", "40000", "", ""],
      ["příjem za platbu", "16000", "260605-A-2", "250,00"],
      ["výběr", "-5000", "", ""],
      ["poplatek za výběr", "-250", "", ""],
      ["konečný stav", "50750", "", ""],
    ])
  })

  test("splits doklady.csv by business activity only while the switch is on, under the names it has now", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    const deps: ClosingDeps = {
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
      const result = await run(loadAccountantExport(june))
      if (!result.ok) throw new Error(result.error.type)
      return (
        result.value.files.find(({ name }) => name === "doklady.csv")
          ?.content ?? ""
      )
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
    const deps: ClosingDeps = {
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

    const result = await run(loadAccountantExport(june))
    if (!result.ok) throw new Error(result.error.type)
    const csv =
      result.value.files.find(({ name }) => name === "doklady.csv")?.content ??
      ""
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

  test("refuses a business that is not Czech", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    await using run = testCreateRun({
      ...context.deps,
      ...device.deviceAccount,
      deviceId: context.deviceId,
    })

    expect(await run(loadAccountantExport(june))).toEqual({
      ok: false,
      error: { type: "NotCzechBusiness", country: null },
    })
  })
})

describe("accountantExportFileName", () => {
  test("names the first and the last day of the period", () => {
    expect(accountantExportFileName(june)).toBe(
      "ucetni-2026-06-01_2026-06-30.zip"
    )
  })
})
