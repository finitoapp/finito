import {
  createIdFromString,
  err,
  type LockManagerDep,
  ok,
  type Run,
  sqliteTrue,
  testCreateRun,
} from "@evolu/common"

import { describe, expect, test, vi } from "vitest"
import type { DateDep, EvoluOwnerDep, FetchDep } from "../../deps.ts"
import { createQuery } from "../../evolu/schema.ts"
import {
  createYadioApiDep,
  type YadioApiDep,
} from "../../integrations/yadio/yadio-client.ts"
import type { SparkWalletDep } from "../../spark/spark-wallet.ts"
import { createFakeSparkWallet } from "../../spark/spark-wallet-test-fixtures.ts"
import {
  createSwitchioLaunchRefusedError,
  createSwitchioUnavailableError,
  interpretSwitchioPaymentResult,
  type SwitchioPaymentLookup,
  type SwitchioPaymentLookupDep,
  type SwitchioTerminalDep,
} from "../../switchio.ts"
import { createTestDateDep, testFixedDate } from "../../testing/date-dep.ts"
import { issueDocuments, offerDocuments } from "../../testing/documents.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import {
  saveCardSwitchioAccount,
  saveCashRegisterAccount,
  setCardSwitchioManualConfirm,
} from "../account/account-actions.ts"
import { cashRegisterAccountByIdQuery } from "../account/account-queries.ts"
import {
  createCardSwitchioAccountId,
  createCashRegisterAccountId,
} from "../account/account-utils.ts"
import {
  createAccountTransaction,
  deleteAccountTransaction,
} from "../account-transaction/account-transaction-actions.ts"
import { setKeypadTaxRate } from "../app-settings/app-settings-actions.ts"
import {
  addCatalogItemToBill,
  addManualAmountToBill,
  addTipToBill,
  appendGuardedBillLines,
  appendRemoveBillLine,
  cancelBill,
  closeZeroBill,
  confirmBillClosedDespiteCancellation,
  createBill,
  splitBill,
} from "../bill/bill-actions.ts"
import { loadBillCoverage, loadBillStatus } from "../bill/bill-guards.ts"
import { billByIdQuery } from "../bill/bill-queries.ts"
import type { BillId } from "../bill/bill-types.ts"
import {
  insertBillLineRows,
  loadCalculatedBillLineSummaries,
} from "../bill-line/bill-line-actions.ts"
import { calculateTaxRecap } from "../bill-line/bill-line-tax-utils.ts"
import { deriveBillLineSummaryDiff } from "../bill-line/bill-line-utils.ts"
import { findOrCreateBusinessActivity } from "../business-activity/business-activity-actions.ts"
import type { BusinessActivityId } from "../business-activity/business-activity-types.ts"
import {
  createCatalogItem,
  deleteCatalogItem,
  updateCatalogItem,
} from "../catalog-item/catalog-item-actions.ts"
import type { CatalogItemId } from "../catalog-item/catalog-item-types.ts"
import { upsertItemSnapshot } from "../item/item-actions.ts"
import { itemsByPaymentIdQuery } from "../item/item-queries.ts"
import { createStandaloneItemSnapshot } from "../item/item-utils.ts"
import {
  keypadSaleLinesByPaymentIdQuery,
  paymentLinesByPaymentIdQuery,
  paymentLinesToCopyQuery,
} from "../payment-line/payment-line-queries.ts"
import { paymentLinesToBillLineSummaries } from "../payment-line/payment-line-utils.ts"
import { paymentNumberByPaymentIdQuery } from "../payment-number/payment-number-queries.ts"
import { claimManualReconciliation } from "../reconciliation-claim/reconciliation-claim-actions.ts"
import { activeReconciliationClaimsByPaymentIdQuery } from "../reconciliation-claim/reconciliation-claim-queries.ts"
import { refundPayment } from "../refund/refund-actions.ts"
import type { DeviceAccountDep, EvoluDep } from "../shared/evolu-deps.ts"
import {
  createRowId,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import {
  type FiatCurrency,
  Integer,
  NonEmptyString255,
  NonEmptyStringSchema,
  NonNegativeInteger,
  PositiveInteger,
  PositiveNumber,
  SpecificSymbol,
  TimestampMs,
  TimestampMsSchema,
  VariableSymbol,
} from "../shared/schema.ts"
import { createTaxRate } from "../tax-rate/tax-rate-actions.ts"
import {
  type TaxRateId,
  TaxRatePercentage,
} from "../tax-rate/tax-rate-types.ts"
import {
  acknowledgePaymentExcessSettlement,
  cancelPayment,
  changePaymentTip,
  confirmPaymentPaidDespiteCancellation,
  correctPaymentToCash,
  createPayment,
  deletePayment,
  deleteUnpaidPayment,
  loadPayment,
  markPaymentPaid,
  markPaymentPaidCard,
  markPaymentPaidCash,
  markPaymentPaidIban,
  payPaymentWithBoltCard,
  payPaymentWithSwitchioCard,
  resolveSwitchioCardPayment,
  settleRestoredSwitchioCardPayment,
  updatePayment,
} from "./payment-actions.ts"
import {
  createCashRegisterAccountNotFoundError,
  createKeypadTileStaleError,
} from "./payment-errors.ts"
import { preparePaymentMethod } from "./payment-preparation-actions.ts"
import {
  paymentByIdQuery,
  paymentCardSwitchioDetailQuery,
  paymentReconciliationsQuery,
  paymentsWithClaimsByBillIdQuery,
} from "./payment-queries.ts"
import {
  accountTransactionSourcesByPaymentIdQuery,
  accountTransactionsByPaymentIdQuery,
  createPaymentAccounts,
  paymentWithDetailsByIdQuery,
  reconciliationClaimsByPaymentIdQuery,
} from "./payment-test-fixtures.ts"
import type { PaymentId } from "./payment-types.ts"

/** The manual-amount line most of these tests charge for. */
const addDinner = (billId: BillId, amount: number) =>
  addManualAmountToBill({
    billId,
    deviceId: null,
    name: NonEmptyString255("Dinner"),
    currency: "CZK",
    totalAmount: NonNegativeInteger(amount),
  })

/** Writes a bill line past the editing lock, as a device that was offline does. */
const addExtraLineFromAnotherDevice = (
  { evolu, evoluOwner }: EvoluDep & EvoluOwnerDep,
  billId: BillId
) => {
  const extraSnapshot = createStandaloneItemSnapshot({
    catalogItemId: null,
    name: NonEmptyString255("Extra"),
    description: null,
    currency: "CZK",
    unitAmount: NonNegativeInteger(300),
    taxRateId: null,
  })
  return runMutationWithCompletion((options) => {
    upsertItemSnapshot(evolu, extraSnapshot, { ...options, owner: evoluOwner })
    insertBillLineRows(
      evolu,
      [
        {
          billId,
          deviceId: null,
          catalogItemId: null,
          itemId: extraSnapshot.id,
          type: "manualAmount",
          kind: "add",
          quantity: PositiveNumber(1),
          totalAmount: NonNegativeInteger(300),
        },
      ],
      { ...options, owner: evoluOwner }
    )
  })
}

const paymentCardSwitchioByPaymentIdQuery = (id: PaymentId) =>
  createQuery((db) =>
    db.selectFrom("paymentCardSwitchio").selectAll().where("id", "=", id)
  )

describe("keypad payment's VAT rate", () => {
  const createRates = async (run: Run<EvoluDep & EvoluOwnerDep>) => ({
    standard: await run.ok(
      createTaxRate({
        name: NonEmptyString255("Standard"),
        rate: TaxRatePercentage(2100),
        isDefault: true,
      })
    ),
    reduced: await run.ok(
      createTaxRate({
        name: NonEmptyString255("Reduced"),
        rate: TaxRatePercentage(1200),
        isDefault: false,
      })
    ),
  })

  const keypadPayment = {
    deviceId: null,
    billId: null,
    tableId: null,
    amount: NonNegativeInteger(12_000),
    currency: "CZK",
    tipAmount: NonNegativeInteger(0),
    canceledAt: null,
    expiresAt: null,
  } as const

  const linesOfPaymentQuery = (paymentId: PaymentId) =>
    createQuery((db) =>
      db
        .selectFrom("paymentLine")
        .selectAll()
        .where("paymentId", "=", paymentId)
    )

  test("keeps the name and rate of the general item it was sold as, whatever the keypad's rate", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)
    await issueDocuments(run, { vatPayer: true })
    const { standard, reduced } = await createRates(run)
    await run.ok(setKeypadTaxRate(standard))

    const id = await run.orThrow(
      createPayment({
        ...keypadPayment,
        keypadLines: [
          {
            kind: "builtIn",
            name: "Jídlo",
            taxRateId: reduced,
            amount: PositiveInteger(12_000),
          },
        ],
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )

    await expect(
      evolu.loadQuery(itemsByPaymentIdQuery(id))
    ).resolves.toMatchObject([
      { name: "Jídlo", unitAmount: 12_000, taxRateId: reduced },
    ])
    await expect(
      evolu.loadQuery(linesOfPaymentQuery(id))
    ).resolves.toMatchObject([
      { billId: null, type: "manualAmount", quantity: 1, totalAmount: 12_000 },
    ])
  }, 15_000)

  test("keeps no item for a keypad payment sold as no general item", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)
    await issueDocuments(run, { vatPayer: true })
    const { standard } = await createRates(run)
    await run.ok(setKeypadTaxRate(standard))

    const id = await run.orThrow(
      createPayment({
        ...keypadPayment,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )

    await expect(evolu.loadQuery(linesOfPaymentQuery(id))).resolves.toEqual([])
  }, 15_000)

  test("keeps no item for a non-payer's keypad sale of a built-in tile", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)
    await issueDocuments(run, { vatPayer: false })
    const { standard } = await createRates(run)
    await run.ok(setKeypadTaxRate(standard))

    const id = await run.orThrow(
      createPayment({
        ...keypadPayment,
        keypadLines: [
          {
            kind: "builtIn",
            name: "Jídlo",
            taxRateId: standard,
            amount: PositiveInteger(12_000),
          },
        ],
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )

    await expect(evolu.loadQuery(linesOfPaymentQuery(id))).resolves.toEqual([])
  }, 15_000)

  test("keeps no general item on a payment of a bill", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)
    await issueDocuments(run, { vatPayer: true })
    const { standard } = await createRates(run)
    await run.ok(setKeypadTaxRate(standard))
    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(addDinner(billId, 12_000))

    const id = await run.orThrow(
      createPayment({
        ...keypadPayment,
        billId,
        keypadLines: [
          {
            kind: "builtIn",
            name: "Jídlo",
            taxRateId: standard,
            amount: PositiveInteger(12_000),
          },
        ],
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )

    await expect(
      evolu.loadQuery(itemsByPaymentIdQuery(id))
    ).resolves.toMatchObject([{ name: "Dinner", taxRateId: null }])
  }, 15_000)

  test("keeps one item and line per keypad line", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)
    await issueDocuments(run, { vatPayer: true })
    const { standard, reduced } = await createRates(run)

    const id = await run.orThrow(
      createPayment({
        ...keypadPayment,
        amount: NonNegativeInteger(65_500),
        keypadLines: [
          {
            kind: "builtIn",
            name: "Jídlo",
            taxRateId: reduced,
            amount: PositiveInteger(45_000),
          },
          {
            kind: "builtIn",
            name: "Nealkoholické nápoje",
            taxRateId: reduced,
            amount: PositiveInteger(8_500),
          },
          {
            kind: "builtIn",
            name: "Alkoholické nápoje",
            taxRateId: standard,
            amount: PositiveInteger(12_000),
          },
        ],
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )

    const items = await evolu.loadQuery(itemsByPaymentIdQuery(id))
    expect(
      items
        .map(({ name, taxRateId, unitAmount }) => ({
          name,
          taxRateId,
          unitAmount,
        }))
        .toSorted((one, other) => other.unitAmount - one.unitAmount)
    ).toEqual([
      { name: "Jídlo", taxRateId: reduced, unitAmount: 45_000 },
      { name: "Alkoholické nápoje", taxRateId: standard, unitAmount: 12_000 },
      { name: "Nealkoholické nápoje", taxRateId: reduced, unitAmount: 8_500 },
    ])
    const lines = await evolu.loadQuery(linesOfPaymentQuery(id))
    expect(
      lines
        .map((line) => ({
          itemName: items.find((item) => item.id === line.itemId)?.name,
          billId: line.billId,
          type: line.type,
          quantity: line.quantity,
          totalAmount: line.totalAmount,
          discountShare: line.discountShare,
        }))
        .toSorted(
          (one, other) => (other.totalAmount ?? 0) - (one.totalAmount ?? 0)
        )
    ).toEqual([
      {
        itemName: "Jídlo",
        billId: null,
        type: "manualAmount",
        quantity: 1,
        totalAmount: 45_000,
        discountShare: null,
      },
      {
        itemName: "Alkoholické nápoje",
        billId: null,
        type: "manualAmount",
        quantity: 1,
        totalAmount: 12_000,
        discountShare: null,
      },
      {
        itemName: "Nealkoholické nápoje",
        billId: null,
        type: "manualAmount",
        quantity: 1,
        totalAmount: 8_500,
        discountShare: null,
      },
    ])
  }, 15_000)

  test("throws on keypad lines that do not add up to the goods", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)
    await issueDocuments(run, { vatPayer: true })
    const { reduced } = await createRates(run)

    await expect(
      run(
        createPayment({
          ...keypadPayment,
          amount: NonNegativeInteger(12_500),
          tipAmount: NonNegativeInteger(500),
          keypadLines: [
            {
              kind: "builtIn",
              name: "Jídlo",
              taxRateId: reduced,
              amount: PositiveInteger(12_500),
            },
          ],
          cashRegister: { accountId: cashRegisterAccountId },
        })
      )
    ).rejects.toMatchObject({
      type: "AbortError",
      reason: {
        defect: {
          message: expect.stringContaining("adding up to the payment's goods"),
        },
      },
    })
    await expect(
      evolu.loadQuery(
        createQuery((db) => db.selectFrom("payment").select("id"))
      )
    ).resolves.toEqual([])
  }, 15_000)
})

describe("keypad tiles (payment/0041)", () => {
  const keypadPayment = {
    deviceId: null,
    billId: null,
    tableId: null,
    currency: "CZK",
    tipAmount: NonNegativeInteger(0),
    canceledAt: null,
    expiresAt: null,
  } as const

  const setUp = async (
    run: Run<EvoluDep & EvoluOwnerDep & DateDep>,
    account: "documents" | "payerWithoutDocuments" | "nonPayer"
  ) => {
    if (account === "documents") await issueDocuments(run, { vatPayer: true })
    else await offerDocuments(run, { vatPayer: account !== "nonPayer" })
    return {
      reduced: await run.ok(
        createTaxRate({
          name: NonEmptyString255("Reduced"),
          rate: TaxRatePercentage(1200),
          isDefault: true,
        })
      ),
    }
  }

  const createTileItem = (
    run: Run<EvoluDep & EvoluOwnerDep>,
    {
      name,
      taxRateId,
      businessActivityId = null,
      currency = "CZK",
    }: {
      readonly name: string
      readonly taxRateId: TaxRateId | null
      readonly businessActivityId?: BusinessActivityId | null
      readonly currency?: FiatCurrency
    }
  ) =>
    run.orThrow(
      createCatalogItem({
        deviceId: null,
        categoryId: null,
        name: NonEmptyString255(name),
        description: null,
        currency,
        unitAmount: Integer(9_000),
        customPrice: sqliteTrue,
        sortOrder: NonNegativeInteger(0),
        scanCode: null,
        taxRateId,
        businessActivityId,
        keypadSortOrder: NonNegativeInteger(0),
      })
    )

  test("sells a catalog item's tile at the amount typed, freezing its rate and business activity", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)
    const { reduced } = await setUp(run, "documents")
    const shop = await run.ok(
      findOrCreateBusinessActivity(NonEmptyString255("Shop"))
    )
    const cake = await createTileItem(run, {
      name: "Dort",
      taxRateId: reduced,
      businessActivityId: shop,
    })

    const id = await run.orThrow(
      createPayment({
        ...keypadPayment,
        amount: NonNegativeInteger(15_000),
        keypadLines: [
          {
            kind: "catalogItem",
            catalogItemId: cake,
            amount: PositiveInteger(12_000),
          },
          {
            kind: "builtIn",
            name: "Jídlo",
            taxRateId: reduced,
            amount: PositiveInteger(3_000),
          },
        ],
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )

    const items = await evolu.loadQuery(itemsByPaymentIdQuery(id))
    const cakeItem = items.find((item) => item.catalogItemId === cake)
    expect(cakeItem).toMatchObject({
      name: "Dort",
      unitAmount: 12_000,
      taxRateId: reduced,
      businessActivityId: shop,
    })
    const lines = await evolu.loadQuery(
      createQuery((db) =>
        db
          .selectFrom("paymentLine")
          .select([
            "itemId",
            "catalogItemId",
            "type",
            "quantity",
            "totalAmount",
          ])
          .where("paymentId", "=", id)
          .orderBy("totalAmount", "desc")
      )
    )
    expect(lines).toEqual([
      {
        itemId: cakeItem?.id,
        catalogItemId: cake,
        type: "catalogItem",
        quantity: 1,
        totalAmount: 12_000,
      },
      {
        itemId: items.find((item) => item.catalogItemId === null)?.id,
        catalogItemId: null,
        type: "manualAmount",
        quantity: 1,
        totalAmount: 3_000,
      },
    ])
  }, 15_000)

  test("refuses a tile whose item is gone, in another currency or can no longer be a tile, and writes no payment", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)
    const { reduced } = await setUp(run, "documents")
    const deleted = await createTileItem(run, {
      name: "Gone",
      taxRateId: reduced,
    })
    await run.ok(deleteCatalogItem(deleted))
    const priced = await createTileItem(run, {
      name: "Priced",
      taxRateId: reduced,
    })
    await run.orThrow(updateCatalogItem({ id: priced, customPrice: null }))
    const euro = await createTileItem(run, {
      name: "Euro",
      taxRateId: reduced,
      currency: "EUR",
    })

    for (const catalogItemId of [deleted, priced, euro]) {
      await expect(
        run(
          createPayment({
            ...keypadPayment,
            amount: NonNegativeInteger(12_000),
            keypadLines: [
              {
                kind: "catalogItem",
                catalogItemId,
                amount: PositiveInteger(12_000),
              },
            ],
            cashRegister: { accountId: cashRegisterAccountId },
          })
        )
      ).resolves.toEqual(err(createKeypadTileStaleError({ catalogItemId })))
    }
    await expect(
      evolu.loadQuery(
        createQuery((db) => db.selectFrom("payment").select("id"))
      )
    ).resolves.toEqual([])
  }, 15_000)

  test("sells a non-payer's custom tile as its item", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)
    await setUp(run, "nonPayer")
    const goods = await createTileItem(run, {
      name: "Zboží",
      taxRateId: null,
    })

    const id = await run.orThrow(
      createPayment({
        ...keypadPayment,
        amount: NonNegativeInteger(12_000),
        keypadLines: [
          {
            kind: "catalogItem",
            catalogItemId: goods,
            amount: PositiveInteger(12_000),
          },
        ],
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )

    await expect(
      evolu.loadQuery(itemsByPaymentIdQuery(id))
    ).resolves.toMatchObject([
      {
        catalogItemId: goods,
        name: "Zboží",
        unitAmount: 12_000,
        taxRateId: null,
      },
    ])
  }, 15_000)

  test("keeps a built-in tile's item for a VAT payer that issues no documents", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)
    const { reduced } = await setUp(run, "payerWithoutDocuments")

    const id = await run.orThrow(
      createPayment({
        ...keypadPayment,
        amount: NonNegativeInteger(12_000),
        keypadLines: [
          {
            kind: "builtIn",
            name: "Jídlo",
            taxRateId: reduced,
            amount: PositiveInteger(12_000),
          },
        ],
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )

    await expect(
      evolu.loadQuery(itemsByPaymentIdQuery(id))
    ).resolves.toMatchObject([
      { name: "Jídlo", unitAmount: 12_000, taxRateId: reduced },
    ])
  }, 15_000)
})

describe("payment numbers through createPayment", () => {
  test("two tabs of one device creating payments at once take two serials (payment/0039)", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)
    await using firstTab = testCreateRun(deps)
    await using secondTab = testCreateRun(deps)
    const deviceId = createRowId<"Device">()
    const create = (run: typeof firstTab) =>
      run.orThrow(
        createPayment({
          deviceId,
          billId: null,
          tableId: null,
          amount: NonNegativeInteger(12_000),
          currency: "CZK",
          tipAmount: NonNegativeInteger(0),
          canceledAt: null,
          expiresAt: null,
          cashRegister: { accountId: cashRegisterAccountId },
        })
      )

    const ids = await Promise.all([create(firstTab), create(secondTab)])

    const serials = await Promise.all(
      ids.map(async (id) => {
        const [row] = await evolu.loadQuery(paymentNumberByPaymentIdQuery(id))
        return row?.serialNumber
      })
    )
    expect(serials.sort()).toEqual([1, 2])
  }, 15_000)
})

describe("payment actions", () => {
  test("creates and loads a payment with payment option details through real Evolu", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId, sparkAccountId, ibanAccountId } =
      await createPaymentAccounts(deps)

    const id = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(12_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(1_000),
        canceledAt: null,
        expiresAt: null,
        cashRegister: {
          accountId: cashRegisterAccountId,
        },
        spark: {
          accountId: sparkAccountId,
          amountSats: NonNegativeInteger(20_000),
          exchangeRate: PositiveNumber(1_500_000),
          exchangeRateSource: "yadio",
          exchangeRateFetchedAt: TimestampMs(1_700_000_000_000),
          lightning: {
            lnInvoice: NonEmptyStringSchema.decode("lnbc200u1test"),
            lightningReceiveRequestId: null,
            paymentHash: NonEmptyStringSchema.decode("abc"),
            paymentPreimage: null,
          },
          sparkInvoice: {
            sparkInvoice: NonEmptyStringSchema.decode("spark-invoice-test"),
          },
        },
        iban: {
          accountId: ibanAccountId,
          variableSymbol: VariableSymbol("1234567890"),
          specificSymbol: SpecificSymbol("9876543210"),
        },
      })
    )

    await expect
      .poll(() => evolu.loadQuery(paymentWithDetailsByIdQuery(id)))
      .toMatchObject([
        {
          id,
          deviceId: null,
          billId: null,
          tableId: null,
          amount: 12_900,
          currency: "CZK",
          tipAmount: 1_000,
          canceledAt: null,
          cashRegister: {
            id,
            accountId: cashRegisterAccountId,
          },
          spark: {
            id,
            accountId: sparkAccountId,
            amountSats: 20_000,
            exchangeRate: 1_500_000,
            exchangeRateSource: "yadio",
            exchangeRateFetchedAt: 1_700_000_000_000,
            lnInvoice: "lnbc200u1test",
            sparkInvoice: "spark-invoice-test",
            paymentHash: "abc",
          },
          iban: {
            id,
            accountId: ibanAccountId,
            variableSymbol: "1234567890",
            specificSymbol: "9876543210",
          },
        },
      ])

    await expect
      .poll(() =>
        evolu.loadQuery(
          createQuery((db) =>
            db.selectFrom("paymentNumber").selectAll().where("id", "=", id)
          )
        )
      )
      .toMatchObject([
        {
          id,
          serialNumber: 1,
          date: "2026-06-05",
        },
      ])

    await expect(run(loadPayment(id))).resolves.toMatchObject({
      ok: true,
      value: {
        id,
        amount: 12_900,
        currency: "CZK",
        tipAmount: 1_000,
      },
    })

    // No bill — nothing to snapshot.
    await expect(
      evolu.loadQuery(paymentLinesByPaymentIdQuery(id))
    ).resolves.toEqual([])
  }, 15_000)

  test("diffs a payment's frozen snapshot against the live bill through the real producers", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    // A manual amount and a tip with the same name and amount: one shared
    // `item` snapshot, two separate lines — the collision that made the diff
    // key on something unique.
    await run.orThrow(
      addManualAmountToBill({
        billId,
        deviceId: null,
        name: NonEmptyString255("Tip"),
        currency: "CZK",
        totalAmount: NonNegativeInteger(500),
      })
    )
    await run.orThrow(
      addTipToBill({
        billId,
        deviceId: null,
        name: NonEmptyString255("Tip"),
        currency: "CZK",
        totalAmount: NonNegativeInteger(500),
      })
    )

    const paymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(1_000),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
      })
    )

    const loadDiff = async () => {
      const [paymentLines, itemRows, current] = await Promise.all([
        evolu.loadQuery(paymentLinesByPaymentIdQuery(paymentId)),
        evolu.loadQuery(itemsByPaymentIdQuery(paymentId)),
        run.ok(loadCalculatedBillLineSummaries(billId)),
      ])

      return deriveBillLineSummaryDiff(
        paymentLinesToBillLineSummaries(paymentLines, itemRows),
        current
      )
    }

    // Nothing has moved yet. This is the property the diff's whole first pass
    // rests on: `paymentLinesToBillLineSummaries` and
    // `calculateBillLineSummaries` must derive the *same* summary ids for the
    // same line, or an untouched bill would read as every line removed and
    // re-added. The unit tests around `deriveBillLineSummaryDiff` build both
    // sides by hand and cannot catch that.
    await expect.poll(loadDiff).toEqual({
      added: [],
      removed: [],
      changed: [],
    })
  }, 15_000)

  test("snapshots the bill's line-item summaries as paymentLine rows when the payment is tied to a bill", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(addDinner(billId, 1_000))
    const expectedSummaries = await run.ok(
      loadCalculatedBillLineSummaries(billId)
    )

    const paymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(1_000),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
      })
    )

    await expect
      .poll(() => evolu.loadQuery(paymentLinesByPaymentIdQuery(paymentId)))
      .toMatchObject(
        expectedSummaries.map((summary) => ({
          paymentId,
          billId,
          catalogItemId: summary.catalogItemId,
          itemId: summary.itemId,
          type: summary.type,
          quantity: summary.quantity,
          totalAmount: summary.totalAmount,
        }))
      )

    // Simulates another (still offline) device adding an item to the same
    // bill after this payment was created — a direct, unguarded write, the
    // same way the e2e bridge simulates it, since `addManualAmountToBill`'s
    // own editing lock correctly refuses this on this device (a pending
    // payment locks the bill). Must not retroactively change the frozen
    // snapshot — that's the whole point of it.
    await addExtraLineFromAnotherDevice(deps, billId)

    const snapshotRows = await evolu.loadQuery(
      paymentLinesByPaymentIdQuery(paymentId)
    )
    expect(snapshotRows).toHaveLength(expectedSummaries.length)
  }, 15_000)

  test("marks a payment paid in cash by creating a cash account transaction", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)
    const occurredAt = TimestampMsSchema.decode(1_700_000_000_000)
    const note = NonEmptyStringSchema.decode("Paid in cash")

    const id = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(12_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: {
          accountId: cashRegisterAccountId,
        },
      })
    )

    await expect(
      run(
        markPaymentPaidCash({
          paymentId: id,
          accountId: cashRegisterAccountId,
          occurredAt,
          note,
        })
      )
    ).resolves.toEqual({
      ok: true,
      value: id,
    })

    await expect
      .poll(() => evolu.loadQuery(accountTransactionsByPaymentIdQuery(id)))
      .toMatchObject([
        {
          accountId: cashRegisterAccountId,
          kind: "cashRegister",
          amount: 12_900,
          currency: "CZK",
          occurredAt,
          note,
          internalTransferGroupId: null,
        },
      ])

    const [accountTransaction] = await evolu.loadQuery(
      accountTransactionsByPaymentIdQuery(id)
    )
    await expect
      .poll(() => evolu.loadQuery(reconciliationClaimsByPaymentIdQuery(id)))
      .toMatchObject([
        {
          paymentId: id,
          accountTransactionId: accountTransaction?.id,
          source: "manual",
        },
      ])
    // Staff took the cash: a manual confirmation (payment/0010).
    await expect(
      evolu.loadQuery(accountTransactionSourcesByPaymentIdQuery(id))
    ).resolves.toEqual([{ source: "manual" }])
  }, 15_000)

  test("marking a payment paid in cash twice to the same account does not duplicate the transaction or claim", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)
    const occurredAt = TimestampMsSchema.decode(1_700_000_000_000)
    const note = NonEmptyStringSchema.decode("Paid in cash")

    const id = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(12_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: {
          accountId: cashRegisterAccountId,
        },
      })
    )

    await expect(
      run(
        markPaymentPaidCash({
          paymentId: id,
          accountId: cashRegisterAccountId,
          occurredAt,
          note,
        })
      )
    ).resolves.toEqual({ ok: true, value: id })

    await expect
      .poll(() => evolu.loadQuery(reconciliationClaimsByPaymentIdQuery(id)))
      .toHaveLength(1)

    await expect(
      run(
        markPaymentPaidCash({
          paymentId: id,
          accountId: cashRegisterAccountId,
          occurredAt,
          note,
        })
      )
    ).resolves.toEqual({ ok: true, value: id })

    const claims = await evolu.loadQuery(
      reconciliationClaimsByPaymentIdQuery(id)
    )
    expect(claims).toHaveLength(1)

    const transactions = await evolu.loadQuery(
      accountTransactionsByPaymentIdQuery(id)
    )
    expect(transactions).toHaveLength(1)
  }, 15_000)

  test("marking a payment paid in cash to two different accounts creates two transactions and two claims", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)
    // A cash register's id derives from its currency, so `createAccount`
    // cannot make a second CZK one — only data from before derived ids can
    // hold two, which is the shape seeded here.
    const secondCashRegisterAccountId = createRowId<"Account">()
    await runMutationWithCompletion((options) => {
      const mutationOptions = { ...options, owner: evolu.appOwner }

      evolu.upsert(
        "accountCashRegister",
        { id: secondCashRegisterAccountId, currency: "CZK" },
        mutationOptions
      )
      evolu.upsert(
        "account",
        {
          id: secondCashRegisterAccountId,
          deviceId: null,
          name: NonEmptyString255("Second cash register"),
          kind: "cashRegister",
        },
        mutationOptions
      )
    })
    const occurredAt = TimestampMsSchema.decode(1_700_000_000_000)

    const id = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(12_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: {
          accountId: cashRegisterAccountId,
        },
      })
    )

    await expect(
      run(
        markPaymentPaidCash({
          paymentId: id,
          accountId: cashRegisterAccountId,
          occurredAt,
        })
      )
    ).resolves.toEqual({ ok: true, value: id })

    await expect(
      run(
        markPaymentPaidCash({
          paymentId: id,
          accountId: secondCashRegisterAccountId,
          occurredAt,
        })
      )
    ).resolves.toEqual({ ok: true, value: id })

    await expect
      .poll(() => evolu.loadQuery(reconciliationClaimsByPaymentIdQuery(id)))
      .toHaveLength(2)

    const transactions = await evolu.loadQuery(
      accountTransactionsByPaymentIdQuery(id)
    )
    expect(transactions).toHaveLength(2)
    expect(transactions.map((t) => t.accountId).toSorted()).toEqual(
      [cashRegisterAccountId, secondCashRegisterAccountId].toSorted()
    )
  }, 15_000)

  test("cancels a payment", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { ibanAccountId } = await createPaymentAccounts(deps)

    const id = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(12_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        iban: {
          accountId: ibanAccountId,
          variableSymbol: undefined,
          specificSymbol: null,
        },
      })
    )

    await expect(run(cancelPayment(id))).resolves.toEqual({
      ok: true,
      value: id,
    })

    await expect
      .poll(() => evolu.loadQuery(paymentByIdQuery(id)))
      .toMatchObject([
        {
          id,
        },
      ])
    await expect
      .poll(() => evolu.loadQuery(paymentByIdQuery(id)))
      .toSatisfy((rows) => rows[0]?.canceledAt !== null)
  }, 15_000)

  test("rejects canceling a payment that already has an active claim", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)

    const id = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(12_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: {
          accountId: cashRegisterAccountId,
        },
      })
    )

    await expect(
      run(
        markPaymentPaidCash({
          paymentId: id,
          accountId: cashRegisterAccountId,
        })
      )
    ).resolves.toMatchObject({ ok: true })

    await expect(run(cancelPayment(id))).resolves.toMatchObject({
      ok: false,
      error: { type: "PaymentAlreadyPaid", id },
    })

    await expect
      .poll(() => evolu.loadQuery(paymentByIdQuery(id)))
      .toMatchObject([{ id, canceledAt: null }])
  }, 15_000)

  // A claim whose transaction was deleted is not money that arrived: every
  // screen shows the payment as pending and locks its bill, so cancelling it
  // has to work, or nothing ever unlocks the bill.
  test("cancels a payment whose claimed transaction was deleted", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)

    const id = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(12_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )
    await run.orThrow(
      markPaymentPaidCash({ paymentId: id, accountId: cashRegisterAccountId })
    )
    const [transaction] = await evolu.loadQuery(
      createQuery((db) => db.selectFrom("accountTransaction").select(["id"]))
    )
    if (transaction === undefined) throw new Error("no account transaction")
    await run.ok(deleteAccountTransaction(transaction.id))

    await expect(run(cancelPayment(id))).resolves.toMatchObject({
      ok: true,
      value: id,
    })
    await expect
      .poll(() => evolu.loadQuery(paymentByIdQuery(id)))
      .toSatisfy((rows) => rows[0]?.canceledAt !== null)
  }, 15_000)

  test("refuses to mark a canceled payment paid by hand", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId, ibanAccountId } =
      await createPaymentAccounts(deps)

    const id = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(12_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
        iban: {
          accountId: ibanAccountId,
          variableSymbol: undefined,
          specificSymbol: null,
        },
      })
    )
    await run.orThrow(cancelPayment(id))

    const refused = {
      ok: false,
      error: { type: "PaymentCanceled", id },
    }
    await expect(
      run(
        markPaymentPaidCash({ paymentId: id, accountId: cashRegisterAccountId })
      )
    ).resolves.toEqual(refused)
    await expect(
      run(markPaymentPaidIban({ paymentId: id, accountId: ibanAccountId }))
    ).resolves.toEqual(refused)
    await expect(
      evolu.loadQuery(reconciliationClaimsByPaymentIdQuery(id))
    ).resolves.toEqual([])
  }, 15_000)

  test("resolves a canceled+claimed collision back to paid via confirmPaymentPaidDespiteCancellation", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)

    const id = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(12_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )

    await expect(
      run(
        markPaymentPaidCash({
          paymentId: id,
          accountId: cashRegisterAccountId,
        })
      )
    ).resolves.toMatchObject({ ok: true })

    // `cancelPayment` itself refuses to cancel an already-claimed payment
    // (see "rejects canceling a payment that already has an active claim"
    // above), so simulate the CRDT merge race the same way "a payment
    // canceled after being claimed" does further down this file.
    evolu.update("payment", {
      id,
      canceledAt: TimestampMsSchema.decode(deps.date.now().getTime()),
    })
    await expect
      .poll(() => evolu.loadQuery(paymentByIdQuery(id)))
      .toSatisfy((rows) => rows[0]?.canceledAt !== null)

    await expect(
      run(confirmPaymentPaidDespiteCancellation(id))
    ).resolves.toEqual({ ok: true, value: id })

    await expect
      .poll(() => evolu.loadQuery(paymentByIdQuery(id)))
      .toSatisfy((rows) => rows[0]?.confirmedPaidAt !== null)

    // Calling it again on an already-resolved payment is an idempotent
    // no-op, not a rejection — `canceledAt` and the claim are both still
    // there, exactly what the guard requires.
    await expect(
      run(confirmPaymentPaidDespiteCancellation(id))
    ).resolves.toEqual({ ok: true, value: id })
  }, 15_000)

  test("rejects confirmPaymentPaidDespiteCancellation on a payment that isn't canceled", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)

    const id = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(12_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )

    await expect(
      run(
        markPaymentPaidCash({
          paymentId: id,
          accountId: cashRegisterAccountId,
        })
      )
    ).resolves.toMatchObject({ ok: true })

    await expect(
      run(confirmPaymentPaidDespiteCancellation(id))
    ).resolves.toMatchObject({
      ok: false,
      error: { type: "PaymentNotCanceled", id },
    })
  }, 15_000)

  test("rejects confirmPaymentPaidDespiteCancellation on a canceled payment with no active claim", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { ibanAccountId } = await createPaymentAccounts(deps)

    const id = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(12_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        iban: {
          accountId: ibanAccountId,
          variableSymbol: undefined,
          specificSymbol: null,
        },
      })
    )

    await expect(run(cancelPayment(id))).resolves.toMatchObject({ ok: true })

    await expect(
      run(confirmPaymentPaidDespiteCancellation(id))
    ).resolves.toMatchObject({
      ok: false,
      error: { type: "PaymentNotClaimed", id },
    })
  }, 15_000)

  test("resolves a duplicate-settlement collision via acknowledgePaymentExcessSettlement", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId, ibanAccountId } =
      await createPaymentAccounts(deps)

    // A payment prepared with both cash and IBAN as offered methods — the
    // same multi-method design `preparePaymentMethod` supports for a real
    // payment attempt.
    const id = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(12_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
        iban: {
          accountId: ibanAccountId,
          variableSymbol: VariableSymbol("123456"),
          specificSymbol: SpecificSymbol("260605"),
        },
      })
    )

    await expect(
      run(
        markPaymentPaidCash({
          paymentId: id,
          accountId: cashRegisterAccountId,
        })
      )
    ).resolves.toMatchObject({ ok: true })

    // Simulate a second offline device independently settling the *same*
    // payment through the other prepared method — a real, distinct incoming
    // bank transaction, manually reconciled (the automatic IBAN matcher
    // would claim it the same way, as it claims a paid payment when no
    // unpaid one matches; payment/0007). See docs/bill-payment-states.md.
    const secondTransactionId = await run.ok(
      createAccountTransaction({
        accountId: ibanAccountId,
        amount: Integer(12_900),
        currency: "CZK",
        occurredAt: TimestampMsSchema.decode(deps.date.now().getTime()),
        note: null,
        internalTransferGroupId: null,
        source: { deviceId: null, source: "auto" },
        iban: {
          variableSymbol: VariableSymbol("123456"),
          constantSymbol: null,
          specificSymbol: SpecificSymbol("260605"),
          bankReference: NonEmptyString255("123456789"),
        },
      })
    )
    await expect(
      run(
        claimManualReconciliation({
          paymentId: id,
          accountTransactionId: secondTransactionId,
          deviceId: null,
        })
      )
    ).resolves.toMatchObject({ ok: true })

    await expect(run(acknowledgePaymentExcessSettlement(id))).resolves.toEqual({
      ok: true,
      value: id,
    })

    await expect
      .poll(() => evolu.loadQuery(paymentByIdQuery(id)))
      .toSatisfy((rows) => rows[0]?.excessAcknowledgedAt !== null)

    // Idempotent: still claimed for more than its amount, so re-resolving is
    // a no-op, not a rejection.
    await expect(run(acknowledgePaymentExcessSettlement(id))).resolves.toEqual({
      ok: true,
      value: id,
    })
  }, 15_000)

  test("rejects acknowledgePaymentExcessSettlement on a payment that isn't overpaid", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)

    const id = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(12_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )

    await expect(
      run(
        markPaymentPaidCash({
          paymentId: id,
          accountId: cashRegisterAccountId,
        })
      )
    ).resolves.toMatchObject({ ok: true })

    await expect(
      run(acknowledgePaymentExcessSettlement(id))
    ).resolves.toMatchObject({
      ok: false,
      error: { type: "PaymentNotOverpaid", id },
    })
  }, 15_000)

  test("resolving a payment's canceled+claimed collision never changes its bill's coverage or status", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(addDinner(billId, 1_000))
    const paymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(1_000),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )
    await expect(
      run(
        markPaymentPaidCash({
          paymentId,
          accountId: cashRegisterAccountId,
        })
      )
    ).resolves.toMatchObject({ ok: true })
    await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("closed")

    // Simulate the CRDT merge race (same as "a payment canceled after being
    // claimed" below): the payment ends up canceled+claimed, independent of
    // whatever its bill is doing.
    evolu.update("payment", {
      id: paymentId,
      canceledAt: TimestampMsSchema.decode(deps.date.now().getTime()),
    })
    await expect
      .poll(() => evolu.loadQuery(paymentByIdQuery(paymentId)))
      .toSatisfy((rows) => rows[0]?.canceledAt !== null)

    // The bill is still closed/paid throughout — a payment's own display
    // collision never touches bill coverage either way.
    await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("closed")
    const coverageBeforeResolve = await run.ok(loadBillCoverage(billId))

    await expect(
      run(confirmPaymentPaidDespiteCancellation(paymentId))
    ).resolves.toMatchObject({ ok: true })

    await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("closed")
    await expect(run.ok(loadBillCoverage(billId))).resolves.toEqual(
      coverageBeforeResolve
    )
  }, 15_000)

  test("updates a payment's amount and its cashRegister/spark/iban details", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId, sparkAccountId, ibanAccountId } =
      await createPaymentAccounts(deps)

    const id = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(12_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(1_000),
        canceledAt: null,
        expiresAt: null,
        cashRegister: {
          accountId: cashRegisterAccountId,
        },
        spark: {
          accountId: sparkAccountId,
          amountSats: NonNegativeInteger(20_000),
          exchangeRate: PositiveNumber(1_500_000),
          exchangeRateSource: "yadio",
          exchangeRateFetchedAt: TimestampMs(1_700_000_000_000),
          lightning: {
            lnInvoice: NonEmptyStringSchema.decode("lnbc200u1test"),
            lightningReceiveRequestId: null,
            paymentHash: NonEmptyStringSchema.decode("abc"),
            paymentPreimage: null,
          },
          sparkInvoice: {
            sparkInvoice: NonEmptyStringSchema.decode("spark-invoice-test"),
          },
        },
        iban: {
          accountId: ibanAccountId,
          variableSymbol: VariableSymbol("1234567890"),
          specificSymbol: SpecificSymbol("9876543210"),
        },
      })
    )

    await expect(
      run.ok(
        updatePayment({
          id,
          deviceId: undefined,
          tableId: undefined,
          amount: NonNegativeInteger(15_000),
          currency: undefined,
          tipAmount: NonNegativeInteger(2_000),
          canceledAt: undefined,
          cashRegister: {
            accountId: cashRegisterAccountId,
          },
          spark: {
            amountSats: NonNegativeInteger(25_000),
            exchangeRate: PositiveNumber(1_600_000),
            lightning: {
              lnInvoice: NonEmptyStringSchema.decode("lnbc300u1test"),
            },
            sparkInvoice: {
              sparkInvoice: NonEmptyStringSchema.decode(
                "spark-invoice-updated"
              ),
            },
          },
          iban: {
            variableSymbol: VariableSymbol("1111111111"),
            specificSymbol: SpecificSymbol("2222222222"),
          },
        })
      )
    ).resolves.toBe(id)

    await expect
      .poll(() => evolu.loadQuery(paymentWithDetailsByIdQuery(id)))
      .toMatchObject([
        {
          id,
          amount: 15_000,
          tipAmount: 2_000,
          spark: {
            amountSats: 25_000,
            exchangeRate: 1_600_000,
            lnInvoice: "lnbc300u1test",
            sparkInvoice: "spark-invoice-updated",
          },
          iban: {
            variableSymbol: "1111111111",
            specificSymbol: "2222222222",
          },
        },
      ])
  }, 15_000)

  test("deletes a payment by soft-deleting it", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { ibanAccountId } = await createPaymentAccounts(deps)

    const id = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(12_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        iban: {
          accountId: ibanAccountId,
          variableSymbol: undefined,
          specificSymbol: null,
        },
      })
    )

    await expect(run.ok(deletePayment(id))).resolves.toBe(id)

    await expect
      .poll(() => evolu.loadQuery(paymentWithDetailsByIdQuery(id)))
      .toMatchObject([
        {
          id,
          isDeleted: sqliteTrue,
        },
      ])
    // Gone for every action that loads it, recording cash included.
    expect(await run(loadPayment(id))).toEqual({
      ok: false,
      error: { type: "PaymentNotFound", id },
    })
  }, 15_000)

  const setUpUnpaid = async () => {
    const testEvolu = await createEvoluTest()
    const deps = {
      ...evoluTestDeps(testEvolu.evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    const run = testCreateRun(deps)
    return {
      deps,
      evolu: testEvolu.evolu,
      run,
      ...(await createPaymentAccounts(deps)),
      [Symbol.asyncDispose]: async () => {
        await run[Symbol.asyncDispose]()
        await testEvolu[Symbol.asyncDispose]()
      },
    }
  }

  describe("changing the tip of an unpaid payment (payment/0049)", () => {
    const setUp = async () => {
      const ctx = await setUpUnpaid()
      return {
        ...ctx,
        change: (paymentId: PaymentId, tipAmount: number) =>
          ctx.run(
            changePaymentTip({
              paymentId,
              tipAmount: NonNegativeInteger(tipAmount),
              deviceId: null,
              cardTerminalLinked: false,
            })
          ),
      }
    }
    const keypadPayment = {
      deviceId: null,
      billId: null,
      tableId: null,
      amount: NonNegativeInteger(20_000),
      currency: "CZK",
      tipAmount: NonNegativeInteger(2_000),
      canceledAt: null,
      expiresAt: null,
    } as const

    test("cancels the payment and charges the same goods with the new tip", async () => {
      await using ctx = await setUp()
      await offerDocuments(ctx.run, { vatPayer: true })
      const taxRateId = await ctx.run.ok(
        createTaxRate({
          name: NonEmptyString255("Reduced"),
          rate: TaxRatePercentage(1200),
          isDefault: true,
        })
      )
      const id = await ctx.run.orThrow(
        createPayment({
          ...keypadPayment,
          keypadLines: [
            {
              kind: "builtIn",
              name: "Jídlo",
              taxRateId,
              amount: PositiveInteger(18_000),
            },
          ],
        })
      )

      const result = await ctx.change(id, 4_000)
      if (!result.ok) throw new Error(result.error.type)

      expect(result.value).not.toBe(id)
      expect(await ctx.run.orThrow(loadPayment(result.value))).toMatchObject({
        amount: 22_000,
        tipAmount: 4_000,
        billId: null,
        canceledAt: null,
        replacedByPaymentId: null,
      })
      const replaced = await ctx.run.orThrow(loadPayment(id))
      expect(replaced).toMatchObject({
        amount: 20_000,
        tipAmount: 2_000,
        replacedByPaymentId: result.value,
      })
      expect(replaced.canceledAt).not.toBeNull()
      expect(
        await ctx.evolu.loadQuery(keypadSaleLinesByPaymentIdQuery(result.value))
      ).toMatchObject([{ name: "Jídlo", taxRateId, totalAmount: 18_000 }])
    }, 15_000)

    test("keeps the lines the bill had when it was first charged", async () => {
      await using ctx = await setUp()
      const billId = await createDiscountedBill(ctx.deps, -300)
      const id = await ctx.run.orThrow(
        createPayment({
          ...keypadPayment,
          billId,
          amount: NonNegativeInteger(900),
          tipAmount: NonNegativeInteger(200),
        })
      )
      await addExtraLineFromAnotherDevice(ctx.deps, billId)

      const result = await ctx.change(id, 0)
      if (!result.ok) throw new Error(result.error.type)

      expect(await ctx.run.orThrow(loadPayment(result.value))).toMatchObject({
        billId,
        amount: 700,
        tipAmount: 0,
      })
      const loadLines = async (paymentId: PaymentId) =>
        (
          await ctx.evolu.loadQuery(paymentLinesToCopyQuery(paymentId))
        ).toSorted((one, other) => other.totalAmount - one.totalAmount)
      const lines = await loadLines(result.value)
      expect(lines).toMatchObject([
        { billId, totalAmount: 1_000, discountShare: -300 },
        { billId, totalAmount: -300, discountShare: null },
      ])
      expect(lines).toEqual(await loadLines(id))
    }, 15_000)

    test("keeps the payment when the tip stays the same", async () => {
      await using ctx = await setUp()
      const id = await ctx.run.orThrow(createPayment(keypadPayment))

      await expect(ctx.change(id, 2_000)).resolves.toEqual(ok(id))

      expect((await ctx.run.orThrow(loadPayment(id))).canceledAt).toBeNull()
    }, 15_000)

    test("charges an expired payment again and locks its bill", async () => {
      await using ctx = await setUp()
      const billId = await createDiscountedBill(ctx.deps, -300)
      const id = await ctx.run.orThrow(
        createPayment({
          ...keypadPayment,
          billId,
          amount: NonNegativeInteger(700),
          tipAmount: NonNegativeInteger(0),
          expiresAt: TimestampMs(1),
        })
      )
      await ctx.run.orThrow(addDinner(billId, 500))

      const result = await ctx.change(id, 100)
      if (!result.ok) throw new Error(result.error.type)

      expect(await ctx.run.orThrow(loadPayment(result.value))).toMatchObject({
        amount: 800,
        tipAmount: 100,
        expiresAt: null,
      })
      await expect(ctx.run(addDinner(billId, 500))).resolves.toMatchObject({
        ok: false,
        error: { type: "BillLocked" },
      })
    }, 15_000)

    test("refuses a paid, a canceled and a charging payment", async () => {
      await using ctx = await setUp()
      const paid = await ctx.run.orThrow(createPayment(keypadPayment))
      await ctx.run.orThrow(
        markPaymentPaidCash({
          paymentId: paid,
          accountId: ctx.cashRegisterAccountId,
        })
      )
      await expect(ctx.change(paid, 0)).resolves.toEqual(
        err({ type: "PaymentAlreadyPaid", id: paid })
      )

      const canceled = await ctx.run.orThrow(createPayment(keypadPayment))
      await ctx.run.orThrow(cancelPayment(canceled))
      await expect(ctx.change(canceled, 0)).resolves.toEqual(
        err({ type: "PaymentCanceled", id: canceled })
      )

      const charging = await ctx.run.orThrow(createPayment(keypadPayment))
      ctx.evolu.upsert("paymentQerkoTerminal", {
        id: charging,
        accountId: ctx.cashRegisterAccountId,
        pendingTransactionId: NonEmptyString255("1"),
      })
      await expect(ctx.change(charging, 0)).resolves.toEqual(
        err({ type: "PaymentAttemptOpen", id: charging })
      )
      expect(
        (await ctx.run.orThrow(loadPayment(charging))).canceledAt
      ).toBeNull()
    }, 15_000)
  })

  describe("deleting an unpaid payment (payment/0029)", () => {
    const setUp = async () => {
      const ctx = await setUpUnpaid()
      return {
        ...ctx,
        create: (expiresAt: TimestampMs | null = null) =>
          ctx.run.orThrow(
            createPayment({
              deviceId: null,
              billId: null,
              tableId: null,
              amount: NonNegativeInteger(12_900),
              currency: "CZK",
              tipAmount: NonNegativeInteger(0),
              canceledAt: null,
              expiresAt,
            })
          ),
      }
    }

    test("a pending payment is deleted, and canceled with it", async () => {
      await using ctx = await setUp()
      const id = await ctx.create()

      await expect(ctx.run(deleteUnpaidPayment(id))).resolves.toEqual({
        ok: true,
        value: id,
      })

      expect(await ctx.run(loadPayment(id))).toEqual({
        ok: false,
        error: { type: "PaymentNotFound", id },
      })
      const [row] = await ctx.evolu.loadQuery(paymentWithDetailsByIdQuery(id))
      expect(row?.canceledAt).not.toBeNull()
    }, 15_000)

    test("a canceled payment is deleted", async () => {
      await using ctx = await setUp()
      const id = await ctx.create()
      await ctx.run.orThrow(cancelPayment(id))

      await ctx.run.orThrow(deleteUnpaidPayment(id))

      expect((await ctx.run(loadPayment(id))).ok).toBe(false)
    }, 15_000)

    test("a payment money arrived for is refused, canceled or not", async () => {
      await using ctx = await setUp()
      const id = await ctx.create()
      await ctx.run.orThrow(
        markPaymentPaidCash({
          paymentId: id,
          accountId: ctx.cashRegisterAccountId,
        })
      )
      const refused = {
        ok: false,
        error: { type: "PaymentAlreadyPaid", id },
      }
      await expect(ctx.run(deleteUnpaidPayment(id))).resolves.toEqual(refused)

      // Canceled by a merge from another device.
      await ctx.run.ok(updatePayment({ id, canceledAt: TimestampMs(1_000) }))
      await expect(ctx.run(deleteUnpaidPayment(id))).resolves.toEqual(refused)
    }, 15_000)

    test("an expired payment is deleted, and not counted as canceled", async () => {
      await using ctx = await setUp()
      const id = await ctx.create(TimestampMs(1))

      await ctx.run.orThrow(deleteUnpaidPayment(id))

      expect((await ctx.run(loadPayment(id))).ok).toBe(false)
      const [row] = await ctx.evolu.loadQuery(paymentWithDetailsByIdQuery(id))
      expect(row?.canceledAt).toBeNull()
    }, 15_000)

    test("a payment confirmed as paid is refused without a claim too", async () => {
      await using ctx = await setUp()
      const id = await ctx.create()
      await runMutationWithCompletion((options) =>
        ctx.evolu.update(
          "payment",
          { id, confirmedPaidAt: TimestampMs(1_000) },
          options
        )
      )

      await expect(ctx.run(deleteUnpaidPayment(id))).resolves.toEqual({
        ok: false,
        error: { type: "PaymentNotDeletable", id },
      })
    }, 15_000)
  })

  test("creating a payment for a bill neither closes nor unlocks it, and a second/split payment is still accepted", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )

    await run.orThrow(addDinner(billId, 12_900))
    const firstPaymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(12_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
      })
    )

    await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("open")

    // A second/split payment attempt while the first is still pending and
    // unresolved is deliberately allowed — only editing the bill's lines is
    // locked while a payment is pending, not creating another payment.
    const secondPaymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(1_000),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
      })
    )
    expect(secondPaymentId).not.toBe(firstPaymentId)

    await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("open")
  }, 15_000)

  test("a pending payment locks its bill against edits; canceling the payment unlocks it again", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(addDinner(billId, 12_900))
    const paymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(12_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
      })
    )

    await expect(
      run(
        addManualAmountToBill({
          billId,
          deviceId: null,
          name: NonEmptyString255("Late addition"),
          currency: "CZK",
          totalAmount: NonNegativeInteger(500),
        })
      )
    ).resolves.toMatchObject({ ok: false, error: { type: "BillLocked" } })

    await run.orThrow(cancelPayment(paymentId))

    await expect(
      run(
        addManualAmountToBill({
          billId,
          deviceId: null,
          name: NonEmptyString255("Late addition"),
          currency: "CZK",
          totalAmount: NonNegativeInteger(500),
        })
      )
    ).resolves.toMatchObject({ ok: true })
  }, 15_000)

  test("a pending payment with an expiry unlocks its bill once that expiry passes, with no cancellation needed", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const clock = createTestDateDep()
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...clock,
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(addDinner(billId, 12_900))
    await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(12_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: TimestampMsSchema.decode(
          deps.date.now().getTime() + 900_000
        ),
      })
    )

    await expect(
      run(
        addManualAmountToBill({
          billId,
          deviceId: null,
          name: NonEmptyString255("Late addition"),
          currency: "CZK",
          totalAmount: NonNegativeInteger(500),
        })
      )
    ).resolves.toMatchObject({ ok: false, error: { type: "BillLocked" } })

    // The clock advances past the payment's own expiry — no cancellation
    // and no other explicit action at all. docs/bill-payment-states.md:
    // Lightning has a natural resolution path via `expiresAt` (unlike cash
    // and IBAN, which need the manual "Cancel payment" escape hatch) — an
    // abandoned invoice recovers its bill purely from time passing.
    clock.advance(900_001)

    await expect(
      run(
        addManualAmountToBill({
          billId,
          deviceId: null,
          name: NonEmptyString255("Late addition"),
          currency: "CZK",
          totalAmount: NonNegativeInteger(500),
        })
      )
    ).resolves.toMatchObject({ ok: true })
  }, 15_000)

  test("confirming a payment that fully covers the bill closes it", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(addDinner(billId, 1_000))
    const paymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(1_000),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )

    await expect(
      run(markPaymentPaidCash({ paymentId, accountId: cashRegisterAccountId }))
    ).resolves.toMatchObject({ ok: true })

    await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("closed")
  }, 15_000)

  test("records the account transaction, claim, and bill closing in one mutation batch", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(addDinner(billId, 1_000))
    const paymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(1_000),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )

    // Regression guard for the crash window this closed: recording the money
    // and claiming it used to be two separately-awaited mutation batches, so
    // a crash (or a failed second batch) between them could leave the account
    // transaction committed with nothing claiming it. Every write
    // `markPaymentPaidCash` makes below — the account transaction, its source
    // row, the claim, and the bill's `closedAt` cache — must share one
    // batch's `onComplete`, proving they commit together or not at all.
    const upsertSpy = vi.spyOn(evolu, "upsert")
    const updateSpy = vi.spyOn(evolu, "update")

    await run.orThrow(
      markPaymentPaidCash({ paymentId, accountId: cashRegisterAccountId })
    )

    const writeCalls = [...upsertSpy.mock.calls, ...updateSpy.mock.calls]
    const completions = new Set(writeCalls.map((call) => call[2]?.onComplete))
    upsertSpy.mockRestore()
    updateSpy.mockRestore()

    expect(writeCalls.length).toBeGreaterThanOrEqual(4)
    expect(completions.size).toBe(1)
  }, 15_000)

  test.each([
    ["a larger tip", 1_500],
    ["no tip", 0],
  ])(
    "a charged tip replaces the payment's own in the batch that records the money, and its bill closes paid: %s",
    async (_case, chargedTip) => {
      await using testEvolu = await createEvoluTest()
      const { evolu } = testEvolu
      const deps = {
        ...evoluTestDeps(evolu),
        ...testEvolu.deviceAccount,
        ...createTestDateDep(),
      } satisfies EvoluDep & EvoluOwnerDep & DateDep
      await using run = testCreateRun(deps)
      const { cashRegisterAccountId } = await createPaymentAccounts(deps)

      const billId = await run.ok(
        createBill({
          deviceId: null,
          displayNumber: PositiveInteger(1),
          label: null,
          tableId: null,
          currency: "CZK",
        })
      )
      await run.orThrow(addDinner(billId, 10_000))
      const paymentId = await run.orThrow(
        createPayment({
          deviceId: null,
          billId,
          tableId: null,
          amount: NonNegativeInteger(11_000),
          currency: "CZK",
          tipAmount: NonNegativeInteger(1_000),
          canceledAt: null,
          expiresAt: null,
        })
      )
      const upsertSpy = vi.spyOn(evolu, "upsert")
      const updateSpy = vi.spyOn(evolu, "update")

      await run.orThrow(
        markPaymentPaid({
          paymentId,
          accountId: cashRegisterAccountId,
          chargedAmount: NonNegativeInteger(10_000 + chargedTip),
          chargedTipAmount: NonNegativeInteger(chargedTip),
          accountKind: "cashRegister",
          source: "auto",
          accountQuery: cashRegisterAccountByIdQuery,
          notFoundError: createCashRegisterAccountNotFoundError({
            id: cashRegisterAccountId,
          }),
        })
      )

      const writeCalls = [...upsertSpy.mock.calls, ...updateSpy.mock.calls]
      upsertSpy.mockRestore()
      updateSpy.mockRestore()
      // The payment's rewrite commits with the money and the bill's closing.
      expect(new Set(writeCalls.map((call) => call[2]?.onComplete)).size).toBe(
        1
      )
      expect(writeCalls.map((call) => call[0])).toContain("payment")

      expect(await evolu.loadQuery(paymentByIdQuery(paymentId))).toMatchObject([
        { amount: 10_000 + chargedTip, tipAmount: chargedTip },
      ])
      expect(
        await evolu.loadQuery(accountTransactionsByPaymentIdQuery(paymentId))
      ).toMatchObject([{ amount: 10_000 + chargedTip }])
      await expect(run.ok(loadBillCoverage(billId))).resolves.toEqual({
        billTotal: 10_000,
        claimedSum: 10_000,
        coverage: "paid",
      })
      await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("closed")
      expect(
        (await evolu.loadQuery(billByIdQuery(billId)))[0]?.closedAt
      ).not.toBeNull()
    },
    15_000
  )

  test("a charged tip equal to the payment's own leaves the payment as it is", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)
    const paymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(11_000),
        currency: "CZK",
        tipAmount: NonNegativeInteger(1_000),
        canceledAt: null,
        expiresAt: null,
      })
    )
    const updateSpy = vi.spyOn(evolu, "update")

    await run.orThrow(
      markPaymentPaid({
        paymentId,
        accountId: cashRegisterAccountId,
        chargedTipAmount: NonNegativeInteger(1_000),
        accountKind: "cashRegister",
        source: "auto",
        accountQuery: cashRegisterAccountByIdQuery,
        notFoundError: createCashRegisterAccountNotFoundError({
          id: cashRegisterAccountId,
        }),
      })
    )

    const updatedTables = updateSpy.mock.calls.map((call) => call[0])
    updateSpy.mockRestore()
    expect(updatedTables).not.toContain("payment")
    expect(
      await evolu.loadQuery(accountTransactionsByPaymentIdQuery(paymentId))
    ).toMatchObject([{ amount: 11_000 }])
  }, 15_000)

  test.each([
    { charge: 75_000, tip: 0, received: 80_000, paid: 80_000, paidTip: 5_000 },
    {
      charge: 80_000,
      tip: 5_000,
      received: 100_000,
      paid: 100_000,
      paidTip: 25_000,
    },
    { charge: 7_890, tip: 0, received: 8_050, paid: 8_050, paidTip: 160 },
    { charge: 75_000, tip: 0, received: 75_000, paid: 75_000, paidTip: 0 },
    {
      charge: 80_000,
      tip: 5_000,
      received: undefined,
      paid: 80_000,
      paidTip: 5_000,
    },
  ])(
    "a transfer of $received for a charge of $charge with a tip of $tip pays $paid with a tip of $paidTip",
    async ({ charge, tip, received, paid, paidTip }) => {
      await using testEvolu = await createEvoluTest()
      const { evolu } = testEvolu
      const deps = {
        ...evoluTestDeps(evolu),
        ...testEvolu.deviceAccount,
        ...createTestDateDep(),
      } satisfies EvoluDep & EvoluOwnerDep & DateDep
      await using run = testCreateRun(deps)
      const { ibanAccountId } = await createPaymentAccounts(deps)
      const billId = await run.ok(
        createBill({
          deviceId: null,
          displayNumber: PositiveInteger(1),
          label: null,
          tableId: null,
          currency: "CZK",
        })
      )
      const goods = charge - tip
      await run.orThrow(addDinner(billId, goods))
      const paymentId = await run.orThrow(
        createPayment({
          deviceId: null,
          billId,
          tableId: null,
          amount: NonNegativeInteger(charge),
          currency: "CZK",
          tipAmount: NonNegativeInteger(tip),
          canceledAt: null,
          expiresAt: null,
        })
      )

      await run.orThrow(
        markPaymentPaidIban({
          paymentId,
          accountId: ibanAccountId,
          receivedAmount:
            received === undefined ? undefined : NonNegativeInteger(received),
        })
      )

      expect(await evolu.loadQuery(paymentByIdQuery(paymentId))).toMatchObject([
        { amount: paid, tipAmount: paidTip },
      ])
      expect(
        await evolu.loadQuery(accountTransactionsByPaymentIdQuery(paymentId))
      ).toMatchObject([{ amount: paid }])
      await expect(run.ok(loadBillCoverage(billId))).resolves.toEqual({
        billTotal: goods,
        claimedSum: goods,
        coverage: "paid",
      })
      await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("closed")
    },
    15_000
  )

  test("refuses a transfer smaller than the charge", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { ibanAccountId } = await createPaymentAccounts(deps)
    const paymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(75_000),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
      })
    )

    await expect(
      run(
        markPaymentPaidIban({
          paymentId,
          accountId: ibanAccountId,
          receivedAmount: NonNegativeInteger(70_000),
        })
      )
    ).resolves.toEqual({
      ok: false,
      error: {
        type: "TransferReceivedBelowCharge",
        receivedAmount: 70_000,
        leastReceivedAmount: 75_000,
      },
    })
    expect(
      await evolu.loadQuery(accountTransactionsByPaymentIdQuery(paymentId))
    ).toEqual([])
  }, 15_000)

  test("stops counting a claim once the transaction behind it is deleted", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(addDinner(billId, 1_000))
    const paymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(1_000),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )
    await run.orThrow(
      markPaymentPaidCash({ paymentId, accountId: cashRegisterAccountId })
    )

    await expect
      .poll(() => evolu.loadQuery(paymentsWithClaimsByBillIdQuery(billId)))
      .toMatchObject([
        { id: paymentId, claimedTransactions: [{ kind: "cashRegister" }] },
      ])

    const [transaction] = await evolu.loadQuery(
      createQuery((db) => db.selectFrom("accountTransaction").select(["id"]))
    )
    if (transaction === undefined) throw new Error("no account transaction")
    await run.ok(deleteAccountTransaction(transaction.id))

    // `claimedTransactions` feeds `derivePaymentStatus`'s `hasActiveClaim` on the bill
    // detail page. A claim whose transaction is gone is not money that
    // arrived — the bill's own coverage already ignores it — so counting it
    // would keep displaying the payment as paid while it funds nothing.
    await expect
      .poll(() => evolu.loadQuery(paymentsWithClaimsByBillIdQuery(billId)))
      .toMatchObject([{ id: paymentId, claimedTransactions: [] }])
  }, 15_000)

  test("marks a payment paid against a cash register or an IBAN account, each under its own deterministic transaction id", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId, ibanAccountId } =
      await createPaymentAccounts(deps)

    const createCzkPayment = () =>
      run.orThrow(
        createPayment({
          deviceId: null,
          billId: null,
          tableId: null,
          amount: NonNegativeInteger(1_000),
          currency: "CZK",
          tipAmount: NonNegativeInteger(0),
          canceledAt: null,
          expiresAt: null,
        })
      )
    const cashPaymentId = await createCzkPayment()
    const ibanPaymentId = await createCzkPayment()

    await expect(
      run(
        markPaymentPaidCash({
          paymentId: cashPaymentId,
          accountId: cashRegisterAccountId,
        })
      )
    ).resolves.toEqual({ ok: true, value: cashPaymentId })
    // `markPaymentPaidIban` had no coverage at all before this.
    await expect(
      run(
        markPaymentPaidIban({
          paymentId: ibanPaymentId,
          accountId: ibanAccountId,
        })
      )
    ).resolves.toEqual({ ok: true, value: ibanPaymentId })

    // The transaction ids are content-derived so a retried confirmation
    // re-uses the row instead of recording the money twice. The two prefixes
    // are *not* symmetrical — the IBAN one carries a `manual` segment and the
    // cash one does not — so they are pinned verbatim: changing either would
    // silently duplicate a settlement for every payment already confirmed.
    // Looked up by id rather than compared as an ordered list: account ids are
    // random base64url, and SQLite's binary collation does not agree with
    // JS string ordering on them.
    const transactionById = (id: string) =>
      evolu.loadQuery(
        createQuery((db) =>
          db
            .selectFrom("accountTransaction")
            .select(["id", "accountId", "amount", "kind"])
            .where("id", "=", id as never)
        )
      )

    await expect
      .poll(() =>
        transactionById(
          createIdFromString<"AccountTransaction">(
            `accountTransaction:cashRegister:payment:${cashPaymentId}:${cashRegisterAccountId}`
          )
        )
      )
      .toMatchObject([
        {
          accountId: cashRegisterAccountId,
          amount: 1_000,
          kind: "cashRegister",
        },
      ])
    await expect
      .poll(() =>
        transactionById(
          createIdFromString<"AccountTransaction">(
            `accountTransaction:iban:manual:payment:${ibanPaymentId}:${ibanAccountId}`
          )
        )
      )
      // Recorded as the transfer it is, not as cash: Activity's "Paid by"
      // and the sales statistics read the method from this kind.
      .toMatchObject([
        { accountId: ibanAccountId, amount: 1_000, kind: "iban" },
      ])

    // And exactly those two rows — no stray settlement under another id.
    await expect(
      evolu.loadQuery(
        createQuery((db) => db.selectFrom("accountTransaction").select(["id"]))
      )
    ).resolves.toHaveLength(2)

    // Each path also claims its transaction against the payment — that claim
    // is what makes the payment read as paid.
    await expect
      .poll(() =>
        evolu.loadQuery(
          activeReconciliationClaimsByPaymentIdQuery(cashPaymentId)
        )
      )
      .toHaveLength(1)
    await expect
      .poll(() =>
        evolu.loadQuery(
          activeReconciliationClaimsByPaymentIdQuery(ibanPaymentId)
        )
      )
      .toHaveLength(1)
  }, 15_000)

  test("refuses to mark a payment paid against a missing or wrong-currency account", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId, ibanAccountId } =
      await createPaymentAccounts(deps)

    // Both accounts above hold CZK, so a EUR payment mismatches each of them.
    const eurPaymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(1_000),
        currency: "EUR",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
      })
    )

    await expect(
      run(
        markPaymentPaidCash({
          paymentId: eurPaymentId,
          accountId: cashRegisterAccountId,
        })
      )
    ).resolves.toMatchObject({
      ok: false,
      error: {
        type: "AccountCurrencyMismatch",
        accountKind: "cashRegister",
        accountCurrency: "CZK",
        paymentCurrency: "EUR",
      },
    })
    await expect(
      run(
        markPaymentPaidIban({
          paymentId: eurPaymentId,
          accountId: ibanAccountId,
        })
      )
    ).resolves.toMatchObject({
      ok: false,
      error: {
        type: "AccountCurrencyMismatch",
        accountKind: "iban",
        accountCurrency: "CZK",
        paymentCurrency: "EUR",
      },
    })

    // A cash register is not an IBAN account and vice versa: each path only
    // accepts its own kind, and reports its own not-found error.
    const czkPaymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(1_000),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
      })
    )
    await expect(
      run(
        markPaymentPaidCash({
          paymentId: czkPaymentId,
          accountId: ibanAccountId,
        })
      )
    ).resolves.toMatchObject({
      ok: false,
      error: { type: "CashRegisterAccountNotFound", id: ibanAccountId },
    })
    await expect(
      run(
        markPaymentPaidIban({
          paymentId: czkPaymentId,
          accountId: cashRegisterAccountId,
        })
      )
    ).resolves.toMatchObject({
      ok: false,
      error: { type: "IbanAccountNotFound", id: cashRegisterAccountId },
    })

    // Nothing was recorded for any of the refusals.
    await expect(
      evolu.loadQuery(
        createQuery((db) => db.selectFrom("accountTransaction").select(["id"]))
      )
    ).resolves.toEqual([])
  }, 15_000)

  test("confirming a payment that only partially covers the bill leaves it open and unlocked", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(addDinner(billId, 1_000))
    const paymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(400),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )

    await expect(
      run(markPaymentPaidCash({ paymentId, accountId: cashRegisterAccountId }))
    ).resolves.toMatchObject({ ok: true })

    await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("open")

    // The confirmed payment is no longer pending (it's paid), so the bill
    // is open *and* editable again — only a live/pending payment locks it.
    await expect(
      run(
        addManualAmountToBill({
          billId,
          deviceId: null,
          name: NonEmptyString255("Dessert"),
          currency: "CZK",
          totalAmount: NonNegativeInteger(200),
        })
      )
    ).resolves.toMatchObject({ ok: true })
  }, 15_000)

  test("rejects creating a payment for a canceled bill", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(cancelBill(billId))

    await expect(
      run(
        createPayment({
          deviceId: null,
          billId,
          tableId: null,
          amount: NonNegativeInteger(12_900),
          currency: "CZK",
          tipAmount: NonNegativeInteger(0),
          canceledAt: null,
          expiresAt: null,
        })
      )
    ).resolves.toMatchObject({
      ok: false,
      error: { type: "BillStatusNotAllowed", status: "canceled" },
    })
  }, 15_000)

  test("rejects creating a payment for an already-closed bill", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(addDinner(billId, 1_000))
    const paymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(1_000),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )
    await run.orThrow(
      markPaymentPaidCash({ paymentId, accountId: cashRegisterAccountId })
    )
    await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("closed")

    await expect(
      run(
        createPayment({
          deviceId: null,
          billId,
          tableId: null,
          amount: NonNegativeInteger(500),
          currency: "CZK",
          tipAmount: NonNegativeInteger(0),
          canceledAt: null,
          expiresAt: null,
        })
      )
    ).resolves.toMatchObject({
      ok: false,
      error: { type: "BillStatusNotAllowed", status: "closed" },
    })
  }, 15_000)

  test("rejects creating a payment for a bill resolved via confirmBillClosedDespiteCancellation", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(addDinner(billId, 1_000))
    const paymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(1_000),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )
    await run.orThrow(cancelBill(billId))
    await run.orThrow(
      markPaymentPaidCash({ paymentId, accountId: cashRegisterAccountId })
    )
    await run.orThrow(confirmBillClosedDespiteCancellation(billId))
    await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("closed")

    // Once resolved, the bill is just as final as an ordinarily-closed one
    // — a new payment attempt is rejected the same way.
    await expect(
      run(
        createPayment({
          deviceId: null,
          billId,
          tableId: null,
          amount: NonNegativeInteger(500),
          currency: "CZK",
          tipAmount: NonNegativeInteger(0),
          canceledAt: null,
          expiresAt: null,
        })
      )
    ).resolves.toMatchObject({
      ok: false,
      error: { type: "BillStatusNotAllowed", status: "closed" },
    })
  }, 15_000)

  test("canceling a bill with a pending payment leaves it canceled even after that payment is later confirmed", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(addDinner(billId, 1_000))
    const paymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(1_000),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )

    // `cancelBill` does not check the editing lock, so discarding a cart
    // with a still-pending payment attached is allowed — the UI hides this
    // path (the bill page shows the "locked" message instead of the cart
    // once a payment is pending), but the domain guard doesn't forbid it,
    // matching a real cross-device race (one device cancels while another
    // is mid-payment on a different terminal). See docs/bill-payment-states.md.
    await run.orThrow(cancelBill(billId))
    await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("canceled")

    await expect(
      run(markPaymentPaidCash({ paymentId, accountId: cashRegisterAccountId }))
    ).resolves.toMatchObject({ ok: true })

    // The claim still landed and still counts toward coverage, but the
    // cancellation is never overridden — the bill stays `canceled`, not
    // force-closed.
    await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("canceled")
    await expect(run.ok(loadBillCoverage(billId))).resolves.toMatchObject({
      billTotal: 1_000,
      claimedSum: 1_000,
      coverage: "paid",
    })
  }, 15_000)

  test("a payment canceled after being claimed (a CRDT merge race) still counts toward bill coverage", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(addDinner(billId, 1_000))
    const paymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(1_000),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )
    await expect(
      run(markPaymentPaidCash({ paymentId, accountId: cashRegisterAccountId }))
    ).resolves.toMatchObject({ ok: true })

    // `cancelPayment` itself refuses to cancel an already-claimed payment
    // (see the "rejects canceling a payment that already has an active
    // claim" test), so this state can only be reached the way a real
    // multi-device merge would produce it: a concurrent cancellation write
    // that lands after the claim already did. Simulate that merged state
    // directly rather than going through `cancelPayment`.
    evolu.update("payment", {
      id: paymentId,
      canceledAt: TimestampMsSchema.decode(deps.date.now().getTime()),
    })
    await expect
      .poll(() => evolu.loadQuery(paymentByIdQuery(paymentId)))
      .toSatisfy((rows) => rows[0]?.canceledAt !== null)

    // The payment now displays as canceled, but the money it already
    // claimed still counts — the bill it closed stays `closed`/`paid`, not
    // reverted.
    await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("closed")
    await expect(run.ok(loadBillCoverage(billId))).resolves.toMatchObject({
      billTotal: 1_000,
      claimedSum: 1_000,
      coverage: "paid",
    })
  }, 15_000)

  test("the editing lock rejects addCatalogItemToBill, addTipToBill, appendRemoveBillLine, and splitBill the same way it rejects addManualAmountToBill", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    const existingLine = await run.orThrow(
      addManualAmountToBill({
        billId,
        deviceId: null,
        name: NonEmptyString255("Starter"),
        currency: "CZK",
        totalAmount: NonNegativeInteger(500),
      })
    )
    await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(500),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
      })
    )

    await expect(
      run(
        addCatalogItemToBill({
          billId,
          deviceId: null,
          catalogItemId: "catalog-item-1" as CatalogItemId,
          quantity: PositiveNumber(1),
          expectedDiscount: null,
        })
      )
    ).resolves.toMatchObject({ ok: false, error: { type: "BillLocked" } })

    await expect(
      run(
        addTipToBill({
          billId,
          deviceId: null,
          name: NonEmptyString255("Tip"),
          currency: "CZK",
          totalAmount: NonNegativeInteger(100),
        })
      )
    ).resolves.toMatchObject({ ok: false, error: { type: "BillLocked" } })

    await expect(
      run(
        appendRemoveBillLine({
          billId,
          deviceId: null,
          lineSummary: existingLine,
          quantity: PositiveNumber(1),
        })
      )
    ).resolves.toMatchObject({ ok: false, error: { type: "BillLocked" } })

    const otherBillId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(2),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await expect(
      run(
        splitBill({
          sourceBillId: billId,
          targetBillId: otherBillId,
          items: [existingLine],
        })
      )
    ).resolves.toMatchObject({ ok: false, error: { type: "BillLocked" } })
  }, 15_000)

  test("appendGuardedBillLines rejects a locked bill, unlike the unguarded appendBillLines it replaced in cart undo/redo/clear", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    const lineSummary = await run.orThrow(
      addManualAmountToBill({
        billId,
        deviceId: null,
        name: NonEmptyString255("Starter"),
        currency: "CZK",
        totalAmount: NonNegativeInteger(500),
      })
    )
    const line = {
      billId,
      deviceId: null,
      catalogItemId: lineSummary.catalogItemId,
      itemId: lineSummary.itemId,
      type: lineSummary.type,
      kind: "remove" as const,
      quantity: lineSummary.quantity,
      totalAmount: lineSummary.totalAmount,
    }

    await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(500),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
      })
    )

    await expect(
      run(appendGuardedBillLines(billId, [line]))
    ).resolves.toMatchObject({ ok: false, error: { type: "BillLocked" } })
    await expect
      .poll(() => run.ok(loadCalculatedBillLineSummaries(billId)))
      .toMatchObject([{ id: lineSummary.id, totalAmount: 500 }])
  }, 15_000)

  test("splitBill rejects a locked target bill even when the source bill is open", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)

    const sourceBillId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    const lineSummary = await run.orThrow(
      addManualAmountToBill({
        billId: sourceBillId,
        deviceId: null,
        name: NonEmptyString255("Shared dish"),
        currency: "CZK",
        totalAmount: NonNegativeInteger(500),
      })
    )

    const targetBillId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(2),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(addDinner(targetBillId, 1_000))
    await run.orThrow(
      createPayment({
        deviceId: null,
        billId: targetBillId,
        tableId: null,
        amount: NonNegativeInteger(1_000),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
      })
    )

    await expect(
      run(
        splitBill({
          sourceBillId,
          targetBillId,
          items: [lineSummary],
        })
      )
    ).resolves.toMatchObject({ ok: false, error: { type: "BillLocked" } })
  }, 15_000)

  test("confirming a payment whose amount exceeds the bill total closes it as overpaid", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(addDinner(billId, 1_000))
    const paymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(1_500),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )

    await expect(
      run(markPaymentPaidCash({ paymentId, accountId: cashRegisterAccountId }))
    ).resolves.toMatchObject({ ok: true })

    await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("closed")
    await expect(run.ok(loadBillCoverage(billId))).resolves.toMatchObject({
      billTotal: 1_000,
      claimedSum: 1_500,
      coverage: "overpaid",
    })
  }, 15_000)

  test("a payment's tip amount does not count toward bill coverage", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(addDinner(billId, 1_000))
    const paymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(1_200),
        currency: "CZK",
        tipAmount: NonNegativeInteger(200),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )

    await expect(
      run(markPaymentPaidCash({ paymentId, accountId: cashRegisterAccountId }))
    ).resolves.toMatchObject({ ok: true })

    await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("closed")
    await expect(run.ok(loadBillCoverage(billId))).resolves.toMatchObject({
      billTotal: 1_000,
      claimedSum: 1_000,
      coverage: "paid",
    })
  }, 15_000)

  test("a second confirmed split payment re-closes an already-closed bill and updates its coverage", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(addDinner(billId, 1_000))
    const firstPaymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(1_000),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )
    // A second/split payment created while the bill is still open, and
    // still confirmed after the bill has already closed from the first one.
    const secondPaymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(500),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )

    await expect(
      run(
        markPaymentPaidCash({
          paymentId: firstPaymentId,
          accountId: cashRegisterAccountId,
        })
      )
    ).resolves.toMatchObject({ ok: true })
    await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("closed")

    // Confirming the second payment must not be rejected just because the
    // bill already reads `closed` — status is derived live from coverage,
    // not gated by any stored "already closed" field, so a second covering
    // claim is just as welcome as the first (and refreshes the `closedAt`
    // cache idempotently via `loadBillClosedAtIfCovered`).
    await expect(
      run(
        markPaymentPaidCash({
          paymentId: secondPaymentId,
          accountId: cashRegisterAccountId,
        })
      )
    ).resolves.toMatchObject({ ok: true })

    await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("closed")
    await expect(run.ok(loadBillCoverage(billId))).resolves.toMatchObject({
      billTotal: 1_000,
      claimedSum: 1_500,
      coverage: "overpaid",
    })
  }, 15_000)

  test("preserves a bill's original closedAt across a later re-close instead of overwriting it", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const clock = createTestDateDep()
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...clock,
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(addDinner(billId, 1_000))
    const firstPaymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(1_000),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )
    // Created while the bill is still `open` — `createPayment` would
    // reject a second payment once the bill is `closed`, so this one must
    // be created *before* the first payment below is confirmed.
    const secondPaymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(200),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )

    await expect(
      run(
        markPaymentPaidCash({
          paymentId: firstPaymentId,
          accountId: cashRegisterAccountId,
        })
      )
    ).resolves.toMatchObject({ ok: true })

    const [firstClose] = await evolu.loadQuery(billByIdQuery(billId))
    const firstClosedAt = firstClose?.closedAt
    expect(firstClosedAt).not.toBeNull()

    // The clock advances, and the second (overpaying) payment is confirmed
    // afterward — re-closing the already-`closed` bill idempotently.
    clock.advance(60_000)
    await expect(
      run(
        markPaymentPaidCash({
          paymentId: secondPaymentId,
          accountId: cashRegisterAccountId,
        })
      )
    ).resolves.toMatchObject({ ok: true })

    // Still closed, but `closedAt` must stay the *first* close time, not
    // get bumped to the second claim's time.
    await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("closed")
    await expect
      .poll(() => evolu.loadQuery(billByIdQuery(billId)))
      .toMatchObject([{ id: billId, closedAt: firstClosedAt }])
  }, 15_000)

  test("concurrently confirming two payments that together cover a bill still closes it correctly", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(addDinner(billId, 1_000))
    const firstPaymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(600),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )
    const secondPaymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(400),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )

    // Neither payment alone covers the bill, so if the two claims are
    // written concurrently, each write's own pre-write coverage check may
    // only see itself and skip refreshing the `closedAt` cache. That no
    // longer matters for correctness: `loadBillStatus` derives status live
    // from whatever claims exist by the time it's called, not from that
    // cache, so the bill still reads `closed` regardless of which write
    // "saw" the other first. See docs/bill-payment-states.md's "`closedAt`
    // is a cache, not a status".
    const [firstResult, secondResult] = await Promise.all([
      run(
        markPaymentPaidCash({
          paymentId: firstPaymentId,
          accountId: cashRegisterAccountId,
        })
      ),
      run(
        markPaymentPaidCash({
          paymentId: secondPaymentId,
          accountId: cashRegisterAccountId,
        })
      ),
    ])
    expect(firstResult.ok).toBe(true)
    expect(secondResult.ok).toBe(true)

    await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("closed")
    await expect(run.ok(loadBillCoverage(billId))).resolves.toMatchObject({
      billTotal: 1_000,
      claimedSum: 1_000,
      coverage: "paid",
    })
  }, 15_000)

  test("a bill whose goods come to zero cannot be paid through any method, and is finished instead", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(
      addManualAmountToBill({
        billId,
        deviceId: null,
        name: NonEmptyString255("Bread basket"),
        currency: "CZK",
        totalAmount: NonNegativeInteger(0),
      })
    )
    const zeroPayment = {
      deviceId: null,
      billId,
      tableId: null,
      amount: NonNegativeInteger(0),
      currency: "CZK",
      tipAmount: NonNegativeInteger(0),
      canceledAt: null,
      expiresAt: null,
    } as const

    // Neither in cash nor before a method is picked, which is how a card,
    // bank or bitcoin payment is created.
    await expect(
      run(
        createPayment({
          ...zeroPayment,
          cashRegister: { accountId: cashRegisterAccountId },
        })
      )
    ).resolves.toEqual({
      ok: false,
      error: { type: "BillTotalNotPositive", id: billId, goodsTotal: 0 },
    })
    await expect(run(createPayment(zeroPayment))).resolves.toEqual({
      ok: false,
      error: { type: "BillTotalNotPositive", id: billId, goodsTotal: 0 },
    })
    await expect
      .poll(() => evolu.loadQuery(paymentsWithClaimsByBillIdQuery(billId)))
      .toEqual([])

    // "Finish" closes it without a payment (payment/0013).
    await run.orThrow(closeZeroBill(billId))
    await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("closed")
    await expect(run.ok(loadBillCoverage(billId))).resolves.toMatchObject({
      billTotal: 0,
      claimedSum: 0,
      coverage: "paid",
    })
  }, 15_000)

  test("a CZK bill of 0.40 cannot be paid in cash, but can by card", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(
      addManualAmountToBill({
        billId,
        deviceId: null,
        name: NonEmptyString255("Sugar"),
        currency: "CZK",
        totalAmount: NonNegativeInteger(40),
      })
    )
    const payment = {
      deviceId: null,
      billId,
      tableId: null,
      amount: NonNegativeInteger(40),
      currency: "CZK",
      tipAmount: NonNegativeInteger(0),
      canceledAt: null,
      expiresAt: null,
    } as const

    // In cash it rounds to no crowns at all (payment/0002).
    await expect(
      run(
        createPayment({
          ...payment,
          cashRegister: { accountId: cashRegisterAccountId },
        })
      )
    ).resolves.toEqual({
      ok: false,
      error: {
        type: "NoPayableMethod",
        goodsTotal: 40,
        currency: "CZK",
        methods: ["cashRegister"],
      },
    })
    // Created without a method's details, as the apps create it, it offers
    // every method turned on, and the bank QR and Lightning take 0.40.
    await expect(run(createPayment(payment))).resolves.toMatchObject({
      ok: true,
    })
  }, 15_000)

  test("a payment cash rounds to nothing is not created where cash is the only method turned on, bill or keypad", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    await run.ok(saveCashRegisterAccount({ enabled: true, currency: "CZK" }))
    // A card terminal in another currency is not offered for a CZK payment.
    await run.ok(saveCardSwitchioAccount({ enabled: true, currency: "EUR" }))

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(
      addManualAmountToBill({
        billId,
        deviceId: null,
        name: NonEmptyString255("Sugar"),
        currency: "CZK",
        totalAmount: NonNegativeInteger(40),
      })
    )
    const payment = {
      deviceId: null,
      billId,
      tableId: null,
      amount: NonNegativeInteger(40),
      currency: "CZK",
      tipAmount: NonNegativeInteger(0),
      canceledAt: null,
      expiresAt: null,
    } as const
    const refused = {
      ok: false,
      error: {
        type: "NoPayableMethod",
        goodsTotal: 40,
        currency: "CZK",
        methods: ["cashRegister"],
      },
    }

    // Created as the apps create it, without a method's details.
    await expect(run(createPayment(payment))).resolves.toEqual(refused)
    // A keypad payment, which has no bill, is judged by its own amount.
    await expect(
      run(createPayment({ ...payment, billId: null }))
    ).resolves.toEqual(refused)
    // A tip does not lift the goods: 0.40 of goods and 50 of tip.
    await expect(
      run(
        createPayment({
          ...payment,
          billId: null,
          amount: NonNegativeInteger(5_040),
          tipAmount: NonNegativeInteger(5_000),
        })
      )
    ).resolves.toEqual(refused)
    await expect
      .poll(() => evolu.loadQuery(paymentsWithClaimsByBillIdQuery(billId)))
      .toEqual([])

    // 0.50 rounds up to a whole crown.
    await expect(
      run(
        createPayment({
          ...payment,
          billId: null,
          amount: NonNegativeInteger(50),
        })
      )
    ).resolves.toMatchObject({ ok: true })
  }, 15_000)

  test("a payment cash rounds to nothing is created where a card or a QR method is turned on too, bill or keypad", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    await run.ok(saveCashRegisterAccount({ enabled: true, currency: "CZK" }))
    await run.ok(saveCardSwitchioAccount({ enabled: true, currency: "CZK" }))

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(
      addManualAmountToBill({
        billId,
        deviceId: null,
        name: NonEmptyString255("Sugar"),
        currency: "CZK",
        totalAmount: NonNegativeInteger(40),
      })
    )
    const payment = {
      deviceId: null,
      billId,
      tableId: null,
      amount: NonNegativeInteger(40),
      currency: "CZK",
      tipAmount: NonNegativeInteger(0),
      canceledAt: null,
      expiresAt: null,
      // The native app, which shows the card tab.
      cardTerminalLinked: true,
    } as const

    await expect(run(createPayment(payment))).resolves.toMatchObject({
      ok: true,
    })
    await expect(
      run(createPayment({ ...payment, billId: null }))
    ).resolves.toMatchObject({ ok: true })
  }, 15_000)

  test("a payment cash rounds to nothing is not created where the card terminal is turned on but this device cannot show it", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    await run.ok(saveCashRegisterAccount({ enabled: true, currency: "CZK" }))
    await run.ok(saveCardSwitchioAccount({ enabled: true, currency: "CZK" }))

    // A browser or the PWA: the payment screen offers no card tab there, and
    // cash cannot settle 0.40, so nothing on screen could take the payment.
    await expect(
      run(
        createPayment({
          deviceId: null,
          billId: null,
          tableId: null,
          amount: NonNegativeInteger(40),
          currency: "CZK",
          tipAmount: NonNegativeInteger(0),
          canceledAt: null,
          expiresAt: null,
          cardTerminalLinked: false,
        })
      )
    ).resolves.toMatchObject({
      ok: false,
      error: { type: "NoPayableMethod", methods: ["cashRegister"] },
    })
  }, 15_000)

  test("a bill payment is judged by its own amount, which is what settling it in cash judges", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    await run.ok(saveCashRegisterAccount({ enabled: true, currency: "CZK" }))

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(
      addManualAmountToBill({
        billId,
        deviceId: null,
        name: NonEmptyString255("Lunch"),
        currency: "CZK",
        totalAmount: NonNegativeInteger(10_000),
      })
    )
    const payment = {
      deviceId: null,
      billId,
      tableId: null,
      currency: "CZK",
      tipAmount: NonNegativeInteger(0),
      canceledAt: null,
      expiresAt: null,
    } as const

    // 0.40 of a 100 CZK bill: the bill's goods are payable in cash, the
    // payment's are not, and cash is the only method on.
    await expect(
      run(createPayment({ ...payment, amount: NonNegativeInteger(40) }))
    ).resolves.toMatchObject({
      ok: false,
      error: { type: "NoPayableMethod", goodsTotal: 40 },
    })
    await expect(
      run(createPayment({ ...payment, amount: NonNegativeInteger(4_000) }))
    ).resolves.toMatchObject({ ok: true })
  }, 15_000)

  test("a tip does not lift a bill whose goods come to zero into one that can be paid", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(
      addManualAmountToBill({
        billId,
        deviceId: null,
        name: NonEmptyString255("Bread basket"),
        currency: "CZK",
        totalAmount: NonNegativeInteger(0),
      })
    )
    await run.orThrow(
      addTipToBill({
        billId,
        deviceId: null,
        name: NonEmptyString255("Tip"),
        currency: "CZK",
        totalAmount: NonNegativeInteger(5_000),
      })
    )

    await expect(
      run(
        createPayment({
          deviceId: null,
          billId,
          tableId: null,
          amount: NonNegativeInteger(5_000),
          currency: "CZK",
          tipAmount: NonNegativeInteger(5_000),
          canceledAt: null,
          expiresAt: null,
        })
      )
    ).resolves.toMatchObject({
      ok: false,
      error: { type: "BillTotalNotPositive", goodsTotal: 0 },
    })
  }, 15_000)

  /**
   * A bill of a 1 000 coffee and a discount of `discount` (catalog/0002),
   * written through the core, which takes a negative price as it stands.
   */
  const createDiscountedBill = async (
    deps: EvoluDep & EvoluOwnerDep & DateDep,
    discount: number
  ): Promise<BillId> => {
    await using run = testCreateRun(deps)
    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    await run.orThrow(
      addManualAmountToBill({
        billId,
        deviceId: null,
        name: NonEmptyString255("Coffee"),
        currency: "CZK",
        totalAmount: NonNegativeInteger(1_000),
      })
    )
    const discountId = await run.orThrow(
      createCatalogItem({
        deviceId: null,
        categoryId: null,
        name: NonEmptyString255("Discount"),
        description: null,
        currency: "CZK",
        unitAmount: Integer(discount),
        sortOrder: NonNegativeInteger(0),
        scanCode: null,
      })
    )
    await run.orThrow(
      addCatalogItemToBill({
        billId,
        deviceId: null,
        catalogItemId: discountId,
        quantity: PositiveNumber(1),
        expectedDiscount: null,
      })
    )
    return billId
  }

  test("a bill a discount takes below zero is not overpaid and cannot be paid through any method", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)
    const billId = await createDiscountedBill(deps, -1_500)

    await expect(run.ok(loadBillCoverage(billId))).resolves.toEqual({
      billTotal: -500,
      claimedSum: 0,
      coverage: "paid",
    })
    await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("open")

    const payment = {
      deviceId: null,
      billId,
      tableId: null,
      amount: NonNegativeInteger(0),
      currency: "CZK",
      tipAmount: NonNegativeInteger(0),
      canceledAt: null,
      expiresAt: null,
    } as const
    await expect(
      run(
        createPayment({
          ...payment,
          cashRegister: { accountId: cashRegisterAccountId },
        })
      )
    ).resolves.toEqual({
      ok: false,
      error: { type: "BillTotalNotPositive", id: billId, goodsTotal: -500 },
    })
    // Without a method's details, as the apps create it.
    await expect(
      run(createPayment({ ...payment, amount: NonNegativeInteger(500) }))
    ).resolves.toEqual({
      ok: false,
      error: { type: "BillTotalNotPositive", id: billId, goodsTotal: -500 },
    })
    await expect
      .poll(() => evolu.loadQuery(paymentsWithClaimsByBillIdQuery(billId)))
      .toEqual([])

    // It can only be discarded (payment/0015).
    await expect(run(closeZeroBill(billId))).resolves.toMatchObject({
      ok: false,
      error: { type: "BillNotZero", reason: "totalNotZero" },
    })
    await run.orThrow(cancelBill(billId))
    await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("canceled")
  }, 15_000)

  test("freezes each goods line's share of the discount with the payment, which its VAT recap reads", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)
    const billId = await createDiscountedBill(deps, -300)

    const paymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(700),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )

    const loadFrozen = async () =>
      paymentLinesToBillLineSummaries(
        await evolu.loadQuery(paymentLinesByPaymentIdQuery(paymentId)),
        await evolu.loadQuery(itemsByPaymentIdQuery(paymentId))
      )
    // The coffee bears the whole discount; the discount line is kept as it
    // stands, for the payment detail to show, and bears no share itself.
    await expect
      .poll(async () =>
        (await loadFrozen()).map(({ name, totalAmount, discountShare }) => ({
          name,
          totalAmount,
          discountShare,
        }))
      )
      .toEqual(
        expect.arrayContaining([
          { name: "Coffee", totalAmount: 1_000, discountShare: -300 },
          { name: "Discount", totalAmount: -300, discountShare: null },
        ])
      )
    // What the payment detail and the Qerko receipt count VAT from: the
    // coffee at its net 700, and no row for the discount.
    expect(calculateTaxRecap(await loadFrozen(), [])).toEqual([
      {
        taxRateId: null,
        name: null,
        ratePercentage: null,
        baseAmount: 700,
        taxAmount: 0,
        grossAmount: 700,
      },
    ])
  }, 15_000)

  test("a tip does not lift a bill whose goods come to less than zero into one that can be paid", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const billId = await createDiscountedBill(deps, -1_500)
    await run.orThrow(
      addTipToBill({
        billId,
        deviceId: null,
        name: NonEmptyString255("Tip"),
        currency: "CZK",
        totalAmount: NonNegativeInteger(5_000),
      })
    )
    await expect(run.ok(loadBillCoverage(billId))).resolves.toMatchObject({
      billTotal: 4_500,
    })

    await expect(
      run(
        createPayment({
          deviceId: null,
          billId,
          tableId: null,
          amount: NonNegativeInteger(4_500),
          currency: "CZK",
          tipAmount: NonNegativeInteger(5_000),
          canceledAt: null,
          expiresAt: null,
        })
      )
    ).resolves.toMatchObject({
      ok: false,
      error: { type: "BillTotalNotPositive", goodsTotal: -500 },
    })
  }, 15_000)

  test("a bill with a free item and a positive total is paid as any other", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    const { cashRegisterAccountId } = await createPaymentAccounts(deps)

    const billId = await run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(1),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
    for (const [name, amount] of [
      ["Bread basket", 0],
      ["Soup", 8_900],
    ] as const) {
      await run.orThrow(
        addManualAmountToBill({
          billId,
          deviceId: null,
          name: NonEmptyString255(name),
          currency: "CZK",
          totalAmount: NonNegativeInteger(amount),
        })
      )
    }
    const paymentId = await run.orThrow(
      createPayment({
        deviceId: null,
        billId,
        tableId: null,
        amount: NonNegativeInteger(8_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
        cashRegister: { accountId: cashRegisterAccountId },
      })
    )
    await run.orThrow(
      markPaymentPaidCash({ paymentId, accountId: cashRegisterAccountId })
    )

    await expect(run.orThrow(loadBillStatus(billId))).resolves.toBe("closed")
  }, 15_000)

  test("takes a card payment on the terminal and settles it", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const requests: Array<{ readonly transactionId: string }> = []
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
      switchioTerminal: {
        pay: async (request) => {
          requests.push(request)
          return ok({
            responseCode: "OK",
            authCode: "114546",
            sequenceNumber: "001001614",
            maskedPan: "970348******3910",
            cardLabel: "Air Bank",
            terminalId: "M1TNEXGO01",
            terminalDateTime: "Jul 16, 2020 14:39:37",
            refundId: "123456789012345678",
          })
        },
      },
      // `preparePaymentMethod` declares the Spark/rate deps for its other
      // branches; the card branch never reaches them.
      fetch: async () => new Response("{}"),
      sparkWallet: { create: async () => createFakeSparkWallet({}) },
      ...createYadioApiDep(),
    } satisfies EvoluDep &
      EvoluOwnerDep &
      DateDep &
      SwitchioTerminalDep &
      SparkWalletDep &
      FetchDep &
      YadioApiDep
    await using run = testCreateRun(deps)
    await run.ok(saveCardSwitchioAccount({ enabled: true, currency: "CZK" }))
    const cardAccountId = createCardSwitchioAccountId("CZK")

    const id = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(12_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(1_000),
        canceledAt: null,
        expiresAt: null,
      })
    )
    await run.orThrow(
      preparePaymentMethod({
        paymentId: id,
        card: { accountId: cardAccountId },
      })
    )

    await expect(
      run(
        payPaymentWithSwitchioCard({ paymentId: id, accountId: cardAccountId })
      )
    ).resolves.toEqual({ ok: true, value: id })

    // ECR adds `tipAmount` to the `amount` it is given, so the terminal
    // must be asked for the total *minus* the tip: 11_900 + 1_000 is the
    // 12_900 the customer owes, not 13_900.
    expect(requests).toMatchObject([
      {
        amount: 11_900,
        tipAmount: 1_000,
        currencyCode: 203,
      },
    ])
    expect(requests[0]?.transactionId).toContain(id)

    await expect
      .poll(() => evolu.loadQuery(accountTransactionsByPaymentIdQuery(id)))
      .toMatchObject([
        {
          accountId: cardAccountId,
          kind: "cardSwitchio",
          amount: 12_900,
          currency: "CZK",
        },
      ])

    await expect
      .poll(() => evolu.loadQuery(reconciliationClaimsByPaymentIdQuery(id)))
      .toHaveLength(1)

    await expect
      .poll(() => evolu.loadQuery(paymentCardSwitchioByPaymentIdQuery(id)))
      .toMatchObject([
        {
          accountId: cardAccountId,
          transactionId: requests[0]?.transactionId,
          responseCode: "OK",
          authCode: "114546",
          sequenceNumber: "001001614",
          maskedPan: "970348******3910",
          cardLabel: "Air Bank",
          terminalId: "M1TNEXGO01",
          terminalDateTime: "Jul 16, 2020 14:39:37",
          refundId: "123456789012345678",
        },
      ])
  }, 15_000)

  test("a declined card leaves the payment unsettled but keeps the terminal request id", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
      switchioTerminal: {
        pay: async () =>
          interpretSwitchioPaymentResult({
            resultCode: 0,
            transactionResult: JSON.stringify({
              responseCode: "DECLINED",
              responseMessage: "zamitnuto",
            }),
          }),
      },
    } satisfies EvoluDep & EvoluOwnerDep & DateDep & SwitchioTerminalDep
    await using run = testCreateRun(deps)
    await run.ok(saveCardSwitchioAccount({ enabled: true, currency: "CZK" }))
    const cardAccountId = createCardSwitchioAccountId("CZK")

    const id = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(12_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
      })
    )

    const result = await run(
      payPaymentWithSwitchioCard({ paymentId: id, accountId: cardAccountId })
    )

    expect(result.ok).toBe(false)
    expect(!result.ok && result.error).toMatchObject({
      type: "SwitchioPaymentFailed",
      responseCode: "DECLINED",
    })

    // No money arrived, so nothing may claim the payment...
    expect(
      await evolu.loadQuery(reconciliationClaimsByPaymentIdQuery(id))
    ).toHaveLength(0)
    // ...but the ECR request id written before the intent left is still
    // there, which is what makes a lost result traceable.
    const [cardRow] = await evolu.loadQuery(
      paymentCardSwitchioByPaymentIdQuery(id)
    )
    expect(cardRow?.transactionId).toContain(id)
    expect(cardRow?.responseCode).toBe(null)
    // A decline is a definite answer, so the attempt is not left unresolved.
    expect(cardRow?.unresolvedTransactionId).toBe(null)
  }, 15_000)

  test("refuses a card account whose currency differs from the payment", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...testEvolu.deviceAccount,
      ...createTestDateDep(),
      switchioTerminal: {
        pay: async () => {
          throw new Error("The terminal must not be asked to pay.")
        },
      },
    } satisfies EvoluDep & EvoluOwnerDep & DateDep & SwitchioTerminalDep
    await using run = testCreateRun(deps)
    await run.ok(saveCardSwitchioAccount({ enabled: true, currency: "EUR" }))
    const cardAccountId = createCardSwitchioAccountId("EUR")

    const id = await run.orThrow(
      createPayment({
        deviceId: null,
        billId: null,
        tableId: null,
        amount: NonNegativeInteger(12_900),
        currency: "CZK",
        tipAmount: NonNegativeInteger(0),
        canceledAt: null,
        expiresAt: null,
      })
    )

    const result = await run(
      payPaymentWithSwitchioCard({ paymentId: id, accountId: cardAccountId })
    )

    expect(result.ok).toBe(false)
    expect(!result.ok && result.error).toMatchObject({
      type: "AccountCurrencyMismatch",
      accountKind: "cardSwitchio",
    })
  }, 15_000)

  describe("card payment attempts", () => {
    const approvedResult = {
      responseCode: "OK",
      authCode: "114546",
      sequenceNumber: null,
      maskedPan: null,
      cardLabel: null,
      terminalId: null,
      terminalDateTime: null,
      refundId: "123456789012345678",
    }
    const approved = ok(approvedResult)

    const setUp = async (
      pay: SwitchioTerminalDep["switchioTerminal"]["pay"],
      lookup: (
        transactionId: string
      ) => Promise<SwitchioPaymentLookup> = async () => ({ type: "unknown" })
    ) => {
      const testEvolu = await createEvoluTest()
      const { evolu } = testEvolu
      const requests: Array<{ readonly transactionId: string }> = []
      const lookups: Array<string> = []
      const dateDep = createTestDateDep()
      const deps = {
        ...evoluTestDeps(evolu),
        ...testEvolu.deviceAccount,
        ...dateDep,
        switchioTerminal: {
          pay: async (request) => {
            requests.push(request)
            return pay(request)
          },
        },
        switchioPaymentLookup: {
          lookup: async (transactionId) => {
            lookups.push(transactionId)
            return lookup(transactionId)
          },
        },
      } satisfies EvoluDep &
        EvoluOwnerDep &
        DateDep &
        SwitchioTerminalDep &
        SwitchioPaymentLookupDep
      const run = testCreateRun(deps)
      await run.ok(saveCardSwitchioAccount({ enabled: true, currency: "CZK" }))
      const accountId = createCardSwitchioAccountId("CZK")
      const paymentId = await run.orThrow(
        createPayment({
          deviceId: null,
          billId: null,
          tableId: null,
          amount: NonNegativeInteger(12_900),
          currency: "CZK",
          tipAmount: NonNegativeInteger(0),
          canceledAt: null,
          expiresAt: null,
        })
      )
      return {
        evolu,
        run,
        requests,
        lookups,
        accountId,
        paymentId,
        advanceClock: dateDep.advance,
        [Symbol.asyncDispose]: async () => {
          await run[Symbol.asyncDispose]()
          await testEvolu[Symbol.asyncDispose]()
        },
      }
    }

    test("records the device that took the card payment on its claim", async () => {
      await using ctx = await setUp(async () => approved)
      const { evolu, run, accountId, paymentId } = ctx
      const deviceId = createRowId<"Device">()

      await run.orThrow(
        payPaymentWithSwitchioCard({ paymentId, accountId, deviceId })
      )

      await expect
        .poll(() =>
          evolu.loadQuery(reconciliationClaimsByPaymentIdQuery(paymentId))
        )
        .toMatchObject([{ deviceId }])
    }, 15_000)

    test("records a card payment the terminal approved as automatic, not by hand", async () => {
      await using ctx = await setUp(async () => approved)
      const { evolu, run, accountId, paymentId } = ctx

      await run.orThrow(payPaymentWithSwitchioCard({ paymentId, accountId }))

      await expect(
        evolu.loadQuery(reconciliationClaimsByPaymentIdQuery(paymentId))
      ).resolves.toMatchObject([{ source: "auto" }])
      await expect(
        evolu.loadQuery(accountTransactionSourcesByPaymentIdQuery(paymentId))
      ).resolves.toEqual([{ source: "auto" }])
    }, 15_000)

    test("keeps what a refund to the card needs: the terminal's refund id, the phone that charged the card and when", async () => {
      await using ctx = await setUp(async () => approved)
      const { evolu, run, requests, accountId, paymentId } = ctx
      // `setUp` creates the payment without a device: as if another device
      // had created it and this phone took the card when it was reopened.
      const chargingDeviceId = createRowId<"Device">()

      await run.orThrow(
        payPaymentWithSwitchioCard({
          paymentId,
          accountId,
          deviceId: chargingDeviceId,
        })
      )

      const [row] = await evolu.loadQuery(
        paymentCardSwitchioByPaymentIdQuery(paymentId)
      )
      expect(row).toMatchObject({
        transactionId: requests[0]?.transactionId,
        refundId: "123456789012345678",
        deviceId: chargingDeviceId,
        approvedAt: testFixedDate.getTime(),
      })
    }, 15_000)

    test("keeps the first approval time when the same result is recorded again after a restart", async () => {
      await using ctx = await setUp(async () => approved)
      const { evolu, run, requests, accountId, paymentId, advanceClock } = ctx
      await run.orThrow(payPaymentWithSwitchioCard({ paymentId, accountId }))
      const transactionId = requests[0]?.transactionId ?? null

      advanceClock(60_000)
      await run.orThrow(
        settleRestoredSwitchioCardPayment({
          restored: {
            resultCode: -1,
            transactionId,
            transactionResult: JSON.stringify({
              responseCode: "OK",
              refundId: "123456789012345678",
            }),
          },
        })
      )

      const [row] = await evolu.loadQuery(
        paymentCardSwitchioByPaymentIdQuery(paymentId)
      )
      expect(row?.approvedAt).toBe(testFixedDate.getTime())
    }, 15_000)

    test("refuses an already paid payment before the terminal is asked", async () => {
      await using ctx = await setUp(async () => approved)
      const { run, requests, accountId, paymentId } = ctx

      await run.orThrow(payPaymentWithSwitchioCard({ paymentId, accountId }))
      const second = await run(
        payPaymentWithSwitchioCard({ paymentId, accountId })
      )

      expect(!second.ok && second.error).toMatchObject({
        type: "PaymentNotPayable",
        status: "paid",
      })
      expect(requests).toHaveLength(1)
    }, 15_000)

    test("refuses a canceled payment before the terminal is asked", async () => {
      await using ctx = await setUp(async () => approved)
      const { run, requests, accountId, paymentId } = ctx

      await run.orThrow(cancelPayment(paymentId))
      const result = await run(
        payPaymentWithSwitchioCard({ paymentId, accountId })
      )

      expect(!result.ok && result.error).toMatchObject({
        type: "PaymentNotPayable",
        status: "canceled",
      })
      expect(requests).toHaveLength(0)
    }, 15_000)

    test("an unreadable result blocks another attempt until it is explicitly retried", async () => {
      const results = [
        interpretSwitchioPaymentResult({
          resultCode: -1,
          transactionResult: "not json",
        }),
        approved,
      ]
      await using ctx = await setUp(async () => {
        const next = results.shift()
        if (next === undefined) throw new Error("Unexpected terminal call.")
        return next
      })
      const { evolu, run, requests, accountId, paymentId } = ctx

      const first = await run(
        payPaymentWithSwitchioCard({ paymentId, accountId })
      )
      expect(!first.ok && first.error.type).toBe("SwitchioResultUnreadable")
      const [unresolvedRow] = await evolu.loadQuery(
        paymentCardSwitchioByPaymentIdQuery(paymentId)
      )
      expect(unresolvedRow?.unresolvedTransactionId).toBe(
        requests[0]?.transactionId
      )

      const blocked = await run(
        payPaymentWithSwitchioCard({ paymentId, accountId })
      )
      expect(!blocked.ok && blocked.error).toMatchObject({
        type: "SwitchioAttemptUnresolved",
        transactionId: requests[0]?.transactionId,
      })
      expect(requests).toHaveLength(1)

      await expect(
        run(
          payPaymentWithSwitchioCard({
            paymentId,
            accountId,
            retryUnresolved: true,
          })
        )
      ).resolves.toEqual({ ok: true, value: paymentId })
      const [settledRow] = await evolu.loadQuery(
        paymentCardSwitchioByPaymentIdQuery(paymentId)
      )
      expect(settledRow).toMatchObject({
        transactionId: requests[1]?.transactionId,
        unresolvedTransactionId: null,
        authCode: "114546",
      })
    }, 15_000)

    test("settles a result restored after the app was killed", async () => {
      // The WebView died while SwitchioPay was in the foreground: the bridge
      // call never resolved normally, so the attempt stays unresolved.
      await using ctx = await setUp(async () =>
        interpretSwitchioPaymentResult({
          resultCode: -1,
          transactionResult: null,
        })
      )
      const { evolu, run, requests, accountId, paymentId } = ctx
      await run(payPaymentWithSwitchioCard({ paymentId, accountId }))
      const transactionId = requests[0]?.transactionId ?? null

      await expect(
        run(
          settleRestoredSwitchioCardPayment({
            restored: {
              resultCode: -1,
              transactionId,
              transactionResult: JSON.stringify({
                transactionId,
                responseCode: "OK",
                authCode: "998877",
              }),
            },
          })
        )
      ).resolves.toEqual({ ok: true, value: paymentId })

      await expect
        .poll(() =>
          evolu.loadQuery(reconciliationClaimsByPaymentIdQuery(paymentId))
        )
        .toHaveLength(1)
      const [row] = await evolu.loadQuery(
        paymentCardSwitchioByPaymentIdQuery(paymentId)
      )
      expect(row).toMatchObject({
        unresolvedTransactionId: null,
        authCode: "998877",
      })
    }, 15_000)

    /** What the terminal answers when its result comes back without data. */
    const unreadable = async () =>
      interpretSwitchioPaymentResult({ resultCode: 0, transactionResult: null })

    test("shows the card the terminal charged on the payment's detail, and nothing for an unknown attempt", async () => {
      const results = [
        await unreadable(),
        ok({
          responseCode: "OK",
          authCode: "114546",
          sequenceNumber: null,
          maskedPan: "476173******0010",
          cardLabel: "VISA",
          terminalId: "M1TNEXGO01",
          terminalDateTime: null,
          refundId: null,
        }),
      ]
      await using ctx = await setUp(async () => {
        const next = results.shift()
        if (next === undefined) throw new Error("Unexpected terminal call.")
        return next
      })
      const { evolu, run, requests, accountId, paymentId, advanceClock } = ctx

      await run(payPaymentWithSwitchioCard({ paymentId, accountId }))
      await expect(
        evolu.loadQuery(paymentCardSwitchioDetailQuery(paymentId))
      ).resolves.toEqual([])

      advanceClock(1_000)
      await run.orThrow(
        payPaymentWithSwitchioCard({
          paymentId,
          accountId,
          retryUnresolved: true,
        })
      )
      await expect(
        evolu.loadQuery(paymentCardSwitchioDetailQuery(paymentId))
      ).resolves.toEqual([
        {
          id: paymentId,
          transactionId: requests[1]?.transactionId,
          maskedPan: "476173******0010",
          cardLabel: "VISA",
          authCode: "114546",
          terminalId: "M1TNEXGO01",
        },
      ])
    }, 15_000)

    test("writes the device an attempt goes to before the terminal is launched", async () => {
      const deviceId = createRowId<"Device">()
      const seen: Array<unknown> = []
      await using ctx = await setUp(async () => {
        seen.push(
          (
            await ctx.evolu.loadQuery(
              paymentCardSwitchioByPaymentIdQuery(ctx.paymentId)
            )
          )[0]?.deviceId
        )
        return unreadable()
      })

      await ctx.run(
        payPaymentWithSwitchioCard({
          paymentId: ctx.paymentId,
          accountId: ctx.accountId,
          deviceId,
        })
      )

      expect(seen).toEqual([deviceId])
    }, 15_000)

    describe("asking the terminal about an unknown result (payment/0019)", () => {
      const lookedUp = {
        responseCode: "OK",
        authCode: "998877",
        sequenceNumber: "001001614",
        maskedPan: "476173******0010",
        cardLabel: "VISA",
        terminalId: "M1TNEXGO01",
        terminalDateTime: null,
        refundId: "123456789012345678",
      }

      test("records an approval the terminal reports as the approval itself would be, once", async () => {
        const deviceId = createRowId<"Device">()
        await using ctx = await setUp(unreadable, async () => ({
          type: "approved",
          result: lookedUp,
        }))
        const { evolu, run, requests, lookups, accountId, paymentId } = ctx
        await run(
          payPaymentWithSwitchioCard({ paymentId, accountId, deviceId })
        )

        await expect(
          run(resolveSwitchioCardPayment({ paymentId, deviceId }))
        ).resolves.toEqual({ ok: true, value: { status: "paid" } })

        expect(lookups).toEqual([requests[0]?.transactionId])
        await expect(
          evolu.loadQuery(reconciliationClaimsByPaymentIdQuery(paymentId))
        ).resolves.toMatchObject([{ source: "auto", deviceId }])
        const [row] = await evolu.loadQuery(
          paymentCardSwitchioByPaymentIdQuery(paymentId)
        )
        expect(row).toMatchObject({
          transactionId: requests[0]?.transactionId,
          unresolvedTransactionId: null,
          authCode: "998877",
          maskedPan: "476173******0010",
          cardLabel: "VISA",
          refundId: "123456789012345678",
          deviceId,
          approvedAt: testFixedDate.getTime(),
        })

        // Asked again, or the same approval restored too: still one payment.
        await expect(
          run(resolveSwitchioCardPayment({ paymentId, deviceId }))
        ).resolves.toEqual({ ok: true, value: { status: "idle" } })
        await run.orThrow(
          settleRestoredSwitchioCardPayment({
            restored: {
              resultCode: -1,
              transactionId: requests[0]?.transactionId ?? null,
              transactionResult: JSON.stringify({
                transactionId: requests[0]?.transactionId,
                responseCode: "OK",
              }),
            },
            deviceId,
          })
        )
        await expect(
          evolu.loadQuery(reconciliationClaimsByPaymentIdQuery(paymentId))
        ).resolves.toHaveLength(1)
        await expect(
          evolu.loadQuery(accountTransactionsByPaymentIdQuery(paymentId))
        ).resolves.toHaveLength(1)
      }, 15_000)

      test("keeps the outcome unknown, and the retry confirmation, on anything but an approval", async () => {
        const deviceId = createRowId<"Device">()
        await using ctx = await setUp(unreadable)
        const { evolu, run, requests, lookups, accountId, paymentId } = ctx
        await run(
          payPaymentWithSwitchioCard({ paymentId, accountId, deviceId })
        )

        await expect(
          run(resolveSwitchioCardPayment({ paymentId, deviceId }))
        ).resolves.toEqual({ ok: true, value: { status: "unresolved" } })

        expect(lookups).toHaveLength(1)
        const [row] = await evolu.loadQuery(
          paymentCardSwitchioByPaymentIdQuery(paymentId)
        )
        expect(row?.unresolvedTransactionId).toBe(requests[0]?.transactionId)
        await expect(
          evolu.loadQuery(reconciliationClaimsByPaymentIdQuery(paymentId))
        ).resolves.toEqual([])
        const again = await run(
          payPaymentWithSwitchioCard({ paymentId, accountId, deviceId })
        )
        expect(!again.ok && again.error.type).toBe("SwitchioAttemptUnresolved")
      }, 15_000)

      test("is not asked from a device the attempt never went to", async () => {
        await using ctx = await setUp(unreadable, async () => ({
          type: "approved",
          result: lookedUp,
        }))
        const { run, lookups, accountId, paymentId } = ctx
        await run(
          payPaymentWithSwitchioCard({
            paymentId,
            accountId,
            deviceId: createRowId<"Device">(),
          })
        )

        const result = await run(
          resolveSwitchioCardPayment({
            paymentId,
            deviceId: createRowId<"Device">(),
          })
        )

        expect(!result.ok && result.error.type).toBe(
          "SwitchioAttemptOtherDevice"
        )
        expect(lookups).toEqual([])
      }, 15_000)
    })

    describe("a launch SwitchioPay refused (payment/0020)", () => {
      test("leaves no unknown outcome behind, so the next attempt needs no confirmation", async () => {
        const results = [err(createSwitchioLaunchRefusedError()), approved]
        await using ctx = await setUp(async () => {
          const next = results.shift()
          if (next === undefined) throw new Error("Unexpected terminal call.")
          return next
        })
        const { evolu, run, accountId, paymentId } = ctx

        const refused = await run(
          payPaymentWithSwitchioCard({ paymentId, accountId })
        )

        expect(!refused.ok && refused.error.type).toBe("SwitchioLaunchRefused")
        const [row] = await evolu.loadQuery(
          paymentCardSwitchioByPaymentIdQuery(paymentId)
        )
        expect(row).toMatchObject({
          transactionId: null,
          unresolvedTransactionId: null,
        })
        await expect(
          run(payPaymentWithSwitchioCard({ paymentId, accountId }))
        ).resolves.toEqual({ ok: true, value: paymentId })
      }, 15_000)

      test("puts back the earlier attempt whose outcome is unknown, so its stored result still finds it", async () => {
        const results = [
          await unreadable(),
          err(createSwitchioLaunchRefusedError()),
        ]
        await using ctx = await setUp(async () => {
          const next = results.shift()
          if (next === undefined) throw new Error("Unexpected terminal call.")
          return next
        })
        const { evolu, run, requests, accountId, paymentId, advanceClock } = ctx
        await run(payPaymentWithSwitchioCard({ paymentId, accountId }))
        const first = requests[0]?.transactionId ?? null

        advanceClock(1_000)
        const refused = await run(
          payPaymentWithSwitchioCard({
            paymentId,
            accountId,
            retryUnresolved: true,
          })
        )

        expect(!refused.ok && refused.error.type).toBe("SwitchioLaunchRefused")
        expect(requests[1]?.transactionId).not.toBe(first)
        const [row] = await evolu.loadQuery(
          paymentCardSwitchioByPaymentIdQuery(paymentId)
        )
        expect(row).toMatchObject({
          transactionId: first,
          unresolvedTransactionId: first,
        })
        await expect(
          run(
            settleRestoredSwitchioCardPayment({
              restored: {
                resultCode: -1,
                transactionId: first,
                transactionResult: JSON.stringify({ responseCode: "OK" }),
              },
            })
          )
        ).resolves.toEqual({ ok: true, value: paymentId })
      }, 15_000)
    })

    describe("an approval after its card account changed (payment/0022)", () => {
      const approvedTrace = {
        authCode: "114546",
        sequenceNumber: null,
        maskedPan: null,
        cardLabel: null,
        terminalId: null,
        terminalDateTime: null,
        refundId: "123456789012345678",
      }

      /** Where an approval's money was recorded, and whether its attempt is still unknown. */
      const recorded = async (
        evolu: Awaited<ReturnType<typeof createEvoluTest>>["evolu"],
        paymentId: PaymentId
      ) => ({
        claims: (
          await evolu.loadQuery(paymentReconciliationsQuery(paymentId))
        ).map((claim) => ({
          accountId: claim.accountId,
          transactionAmount: claim.transactionAmount,
          transactionCurrency: claim.transactionCurrency,
        })),
        unresolvedTransactionId: (
          await evolu.loadQuery(paymentCardSwitchioByPaymentIdQuery(paymentId))
        )[0]?.unresolvedTransactionId,
      })

      test("records the money on the account the card was charged on, though card payments were turned off meanwhile", async () => {
        await using ctx = await setUp(async () => {
          await ctx.run.ok(
            saveCardSwitchioAccount({ enabled: false, currency: "CZK" })
          )
          return approved
        })
        const { evolu, run, accountId, paymentId } = ctx

        await expect(
          run(payPaymentWithSwitchioCard({ paymentId, accountId }))
        ).resolves.toEqual({ ok: true, value: paymentId })

        await expect(recorded(evolu, paymentId)).resolves.toEqual({
          claims: [
            {
              accountId,
              transactionAmount: 12_900,
              transactionCurrency: "CZK",
            },
          ],
          unresolvedTransactionId: null,
        })
      }, 15_000)

      test("records the money in the payment's currency, though the card terminal switched currency meanwhile", async () => {
        await using ctx = await setUp(async () => {
          await ctx.run.ok(
            saveCardSwitchioAccount({ enabled: true, currency: "EUR" })
          )
          return approved
        })
        const { evolu, run, accountId, paymentId } = ctx

        await expect(
          run(payPaymentWithSwitchioCard({ paymentId, accountId }))
        ).resolves.toEqual({ ok: true, value: paymentId })

        await expect(recorded(evolu, paymentId)).resolves.toEqual({
          claims: [
            {
              accountId,
              transactionAmount: 12_900,
              transactionCurrency: "CZK",
            },
          ],
          unresolvedTransactionId: null,
        })
      }, 15_000)

      test("records an approval the terminal answered when asked, after card payments were turned off", async () => {
        await using ctx = await setUp(unreadable, async () => ({
          type: "approved",
          result: { ...approvedTrace, responseCode: "OK" },
        }))
        const { evolu, run, accountId, paymentId } = ctx
        const deviceId = createRowId<"Device">()
        await run(
          payPaymentWithSwitchioCard({ paymentId, accountId, deviceId })
        )
        await run.ok(
          saveCardSwitchioAccount({ enabled: false, currency: "CZK" })
        )

        await expect(
          run(resolveSwitchioCardPayment({ paymentId, deviceId }))
        ).resolves.toEqual({ ok: true, value: { status: "paid" } })
        await expect(recorded(evolu, paymentId)).resolves.toMatchObject({
          claims: [{ accountId }],
          unresolvedTransactionId: null,
        })
      }, 15_000)

      test("records a restored approval after card payments were turned off", async () => {
        await using ctx = await setUp(unreadable)
        const { evolu, run, requests, accountId, paymentId } = ctx
        await run(payPaymentWithSwitchioCard({ paymentId, accountId }))
        await run.ok(
          saveCardSwitchioAccount({ enabled: false, currency: "CZK" })
        )

        await expect(
          run(
            settleRestoredSwitchioCardPayment({
              restored: {
                resultCode: -1,
                transactionId: requests[0]?.transactionId ?? null,
                transactionResult: JSON.stringify({ responseCode: "OK" }),
              },
            })
          )
        ).resolves.toEqual({ ok: true, value: paymentId })
        await expect(recorded(evolu, paymentId)).resolves.toMatchObject({
          claims: [{ accountId }],
          unresolvedTransactionId: null,
        })
      }, 15_000)
    })

    test("keeps an attempt answered with a code ECR does not document unknown, so the next one needs confirmation (payment/0023)", async () => {
      await using ctx = await setUp(async () =>
        interpretSwitchioPaymentResult({
          resultCode: 3,
          transactionResult: JSON.stringify({ responseCode: "DECLINED" }),
        })
      )
      const { evolu, run, requests, accountId, paymentId } = ctx

      const first = await run(
        payPaymentWithSwitchioCard({ paymentId, accountId })
      )

      expect(!first.ok && first.error.type).toBe("SwitchioResultUnreadable")
      const [row] = await evolu.loadQuery(
        paymentCardSwitchioByPaymentIdQuery(paymentId)
      )
      expect(row?.unresolvedTransactionId).toBe(requests[0]?.transactionId)
      const second = await run(
        payPaymentWithSwitchioCard({ paymentId, accountId })
      )
      expect(!second.ok && second.error.type).toBe("SwitchioAttemptUnresolved")
      expect(requests).toHaveLength(1)
    }, 15_000)

    test("keeps an attempt unknown when its restored answer names another transaction (payment/0024)", async () => {
      await using ctx = await setUp(async () => await unreadable())
      const { evolu, run, requests, accountId, paymentId } = ctx
      await run(payPaymentWithSwitchioCard({ paymentId, accountId }))
      const transactionId = requests[0]?.transactionId ?? null

      const restored = await run(
        settleRestoredSwitchioCardPayment({
          restored: {
            resultCode: -1,
            transactionId,
            transactionResult: JSON.stringify({
              transactionId: "an-earlier-transaction",
              responseCode: "OK",
            }),
          },
        })
      )

      expect(!restored.ok && restored.error.type).toBe(
        "SwitchioResultUnreadable"
      )
      await expect(
        evolu.loadQuery(activeReconciliationClaimsByPaymentIdQuery(paymentId))
      ).resolves.toEqual([])
      const [row] = await evolu.loadQuery(
        paymentCardSwitchioByPaymentIdQuery(paymentId)
      )
      expect(row?.unresolvedTransactionId).toBe(transactionId)
    }, 15_000)

    describe("confirming a card payment by hand (payment/0035)", () => {
      test("records the money on the card account as confirmed by hand, once the account allows it", async () => {
        await using ctx = await setUp(async () => approved)
        const { evolu, run, requests, accountId, paymentId } = ctx
        await run.ok(setCardSwitchioManualConfirm({ accountId, enabled: true }))

        await expect(
          run(markPaymentPaidCard({ paymentId, accountId }))
        ).resolves.toEqual({ ok: true, value: paymentId })

        await expect(
          evolu.loadQuery(reconciliationClaimsByPaymentIdQuery(paymentId))
        ).resolves.toMatchObject([{ source: "manual" }])
        await expect(
          evolu.loadQuery(accountTransactionsByPaymentIdQuery(paymentId))
        ).resolves.toMatchObject([
          { accountId, kind: "cardSwitchio", amount: 12_900, currency: "CZK" },
        ])
        expect(requests).toHaveLength(0)
      }, 15_000)

      test("is refused while the card account does not allow it", async () => {
        await using ctx = await setUp(async () => approved)
        const { evolu, run, accountId, paymentId } = ctx
        const refused = {
          ok: false,
          error: { type: "CardManualConfirmDisabled", id: accountId },
        }

        // Never set: `null` reads as off.
        await expect(
          run(markPaymentPaidCard({ paymentId, accountId }))
        ).resolves.toEqual(refused)
        await run.ok(setCardSwitchioManualConfirm({ accountId, enabled: true }))
        await run.ok(
          setCardSwitchioManualConfirm({ accountId, enabled: false })
        )
        await expect(
          run(markPaymentPaidCard({ paymentId, accountId }))
        ).resolves.toEqual(refused)
        // An account that is not there is still reported as missing.
        const missingAccountId = createCardSwitchioAccountId("EUR")
        await expect(
          run(markPaymentPaidCard({ paymentId, accountId: missingAccountId }))
        ).resolves.toEqual({
          ok: false,
          error: { type: "CardSwitchioAccountNotFound", id: missingAccountId },
        })

        await expect(
          evolu.loadQuery(reconciliationClaimsByPaymentIdQuery(paymentId))
        ).resolves.toEqual([])
      }, 15_000)

      test("is refused on a canceled payment", async () => {
        await using ctx = await setUp(async () => approved)
        const { evolu, run, accountId, paymentId } = ctx
        await run.ok(setCardSwitchioManualConfirm({ accountId, enabled: true }))
        await run.orThrow(cancelPayment(paymentId))

        await expect(
          run(markPaymentPaidCard({ paymentId, accountId }))
        ).resolves.toEqual({
          ok: false,
          error: { type: "PaymentCanceled", id: paymentId },
        })
        await expect(
          evolu.loadQuery(reconciliationClaimsByPaymentIdQuery(paymentId))
        ).resolves.toEqual([])
      }, 15_000)

      test("a SwitchioPay approval that arrives after it records the money once", async () => {
        const deviceId = createRowId<"Device">()
        await using ctx = await setUp(unreadable, async () => ({
          type: "approved",
          result: approvedResult,
        }))
        const { evolu, run, accountId, paymentId } = ctx
        await run.ok(setCardSwitchioManualConfirm({ accountId, enabled: true }))
        // The terminal's answer is lost, and staff confirm the card by hand.
        await run(
          payPaymentWithSwitchioCard({ paymentId, accountId, deviceId })
        )
        await run.orThrow(
          markPaymentPaidCard({ paymentId, accountId, deviceId })
        )

        await expect(
          run(resolveSwitchioCardPayment({ paymentId, deviceId }))
        ).resolves.toEqual({ ok: true, value: { status: "paid" } })

        await expect(
          evolu.loadQuery(reconciliationClaimsByPaymentIdQuery(paymentId))
        ).resolves.toMatchObject([{ source: "auto" }])
        await expect(
          evolu.loadQuery(accountTransactionsByPaymentIdQuery(paymentId))
        ).resolves.toMatchObject([{ accountId, amount: 12_900 }])
      }, 15_000)
    })

    describe("correcting a card confirmed by hand to cash (payment/0044)", () => {
      const cashAccountId = createCashRegisterAccountId("CZK")

      /** `setUp`'s payment, confirmed by hand as paid by card. */
      const setUpConfirmed = async (
        lookup?: (transactionId: string) => Promise<SwitchioPaymentLookup>
      ) => {
        const ctx = await setUp(unreadable, lookup)
        const { run, accountId, paymentId } = ctx
        await run.ok(setCardSwitchioManualConfirm({ accountId, enabled: true }))
        await run.ok(
          saveCashRegisterAccount({ enabled: true, currency: "CZK" })
        )
        const deviceId = createRowId<"Device">()
        await run.orThrow(
          markPaymentPaidCard({ paymentId, accountId, deviceId })
        )
        return { ...ctx, deviceId }
      }

      const refusedFor = (id: PaymentId) => ({
        ok: false,
        error: { type: "PaymentNotCorrectableToCash", id },
      })

      test("moves the same money to the cash register and keeps when and where it was confirmed, also when staff confirm the card once more", async () => {
        await using ctx = await setUpConfirmed()
        const { evolu, run, accountId, paymentId, deviceId, advanceClock } = ctx
        const [before] = await evolu.loadQuery(
          paymentReconciliationsQuery(paymentId)
        )
        advanceClock(60_000)
        const correctingDeviceId = createRowId<"Device">()

        await expect(
          run(
            correctPaymentToCash({
              paymentId,
              deviceId: correctingDeviceId,
            })
          )
        ).resolves.toEqual({ ok: true, value: paymentId })
        await run.orThrow(
          markPaymentPaidCard({ paymentId, accountId, deviceId })
        )

        await expect(
          evolu.loadQuery(paymentReconciliationsQuery(paymentId))
        ).resolves.toMatchObject([
          {
            id: before?.id,
            accountTransactionId: before?.accountTransactionId,
            source: "manual",
            claimedAt: before?.claimedAt,
            transactionKind: "cashRegister",
            transactionAmount: 12_900,
            correctedToCashAt: testFixedDate.getTime() + 60_000,
            correctedToCashDeviceId: correctingDeviceId,
            correctedToCashFromKind: "cardSwitchio",
          },
        ])
        await expect(
          evolu.loadQuery(reconciliationClaimsByPaymentIdQuery(paymentId))
        ).resolves.toMatchObject([{ deviceId }])
        await expect(
          evolu.loadQuery(accountTransactionsByPaymentIdQuery(paymentId))
        ).resolves.toMatchObject([
          {
            accountId: cashAccountId,
            kind: "cashRegister",
            amount: 12_900,
            currency: "CZK",
          },
        ])
        // Not twice.
        await expect(
          run(correctPaymentToCash({ paymentId, deviceId }))
        ).resolves.toEqual(refusedFor(paymentId))
      }, 15_000)

      test("is refused once part of the payment was refunded, and while cash payments are off", async () => {
        await using ctx = await setUpConfirmed()
        const { evolu, run, paymentId, deviceId } = ctx
        await run.ok(
          saveCashRegisterAccount({ enabled: false, currency: "CZK" })
        )
        await expect(
          run(correctPaymentToCash({ paymentId, deviceId }))
        ).resolves.toEqual({
          ok: false,
          error: { type: "CashRegisterAccountNotFound", id: cashAccountId },
        })

        await run.ok(
          saveCashRegisterAccount({ enabled: true, currency: "CZK" })
        )
        await run.orThrow(
          refundPayment({
            paymentId,
            method: "cashRegister",
            deviceId,
            amount: NonNegativeInteger(5_000),
          })
        )
        await expect(
          run(correctPaymentToCash({ paymentId, deviceId }))
        ).resolves.toEqual(refusedFor(paymentId))
        await expect(
          evolu.loadQuery(paymentReconciliationsQuery(paymentId))
        ).resolves.toMatchObject([
          { transactionKind: "cardSwitchio", correctedToCashAt: null },
        ])
      }, 15_000)

      test("a SwitchioPay approval that arrives after it records the card as more money", async () => {
        const deviceId = createRowId<"Device">()
        await using ctx = await setUp(unreadable, async () => ({
          type: "approved",
          result: approvedResult,
        }))
        const { evolu, run, accountId, paymentId } = ctx
        await run.ok(setCardSwitchioManualConfirm({ accountId, enabled: true }))
        await run.ok(
          saveCashRegisterAccount({ enabled: true, currency: "CZK" })
        )
        await run(payPaymentWithSwitchioCard({ paymentId, accountId }))
        await run.orThrow(markPaymentPaidCard({ paymentId, accountId }))
        await run.orThrow(correctPaymentToCash({ paymentId, deviceId: null }))

        await expect(
          run(resolveSwitchioCardPayment({ paymentId, deviceId }))
        ).resolves.toEqual({ ok: true, value: { status: "paid" } })
        // The same approval read once more brings nothing new.
        await run(resolveSwitchioCardPayment({ paymentId, deviceId }))

        const transactions = await evolu.loadQuery(
          accountTransactionsByPaymentIdQuery(paymentId)
        )
        expect(
          transactions.map(({ kind, amount }) => [kind, amount]).sort()
        ).toEqual([
          ["cardSwitchio", 12_900],
          ["cashRegister", 12_900],
        ])
      }, 15_000)
    })

    describe("canceling a payment whose card attempt is unknown (payment/0025)", () => {
      test("is refused until staff confirm they checked the terminal", async () => {
        await using ctx = await setUp(async () => await unreadable())
        const { run, requests, accountId, paymentId } = ctx
        await run(payPaymentWithSwitchioCard({ paymentId, accountId }))
        const transactionId = requests[0]?.transactionId

        await expect(run(cancelPayment(paymentId))).resolves.toEqual({
          ok: false,
          error: {
            type: "PaymentAttemptUnresolved",
            id: paymentId,
            transactionId,
          },
        })
        expect((await run.orThrow(loadPayment(paymentId))).canceledAt).toBe(
          null
        )

        await expect(
          run(cancelPayment(paymentId, { confirmUnresolved: true }))
        ).resolves.toEqual({ ok: true, value: paymentId })
        await expect
          .poll(
            async () => (await run.orThrow(loadPayment(paymentId))).canceledAt
          )
          .not.toBeNull()
      }, 15_000)

      test("keeps it from being deleted, canceled or not (payment/0029)", async () => {
        await using ctx = await setUp(async () => await unreadable())
        const { run, accountId, paymentId } = ctx
        await run(payPaymentWithSwitchioCard({ paymentId, accountId }))
        const refused = {
          ok: false,
          error: { type: "PaymentAttemptOpen", id: paymentId },
        }

        await expect(run(deleteUnpaidPayment(paymentId))).resolves.toEqual(
          refused
        )
        await run.orThrow(cancelPayment(paymentId, { confirmUnresolved: true }))
        await expect(run(deleteUnpaidPayment(paymentId))).resolves.toEqual(
          refused
        )
      }, 15_000)

      test("needs no confirmation once the attempt is settled as declined", async () => {
        await using ctx = await setUp(async () =>
          interpretSwitchioPaymentResult({
            resultCode: 0,
            transactionResult: JSON.stringify({ responseCode: "DECLINED" }),
          })
        )
        const { run, accountId, paymentId } = ctx
        await run(payPaymentWithSwitchioCard({ paymentId, accountId }))

        await expect(run(cancelPayment(paymentId))).resolves.toEqual({
          ok: true,
          value: paymentId,
        })
      }, 15_000)
    })

    describe("a launch that never reached SwitchioPay (payment/0021)", () => {
      const launchFailed = () =>
        err(createSwitchioUnavailableError({ reason: "launchFailed" }))

      test("leaves no unknown outcome behind, so the next attempt needs no confirmation", async () => {
        const results = [launchFailed(), approved]
        await using ctx = await setUp(async () => {
          const next = results.shift()
          if (next === undefined) throw new Error("Unexpected terminal call.")
          return next
        })
        const { evolu, run, accountId, paymentId } = ctx

        const failed = await run(
          payPaymentWithSwitchioCard({ paymentId, accountId })
        )

        expect(!failed.ok && failed.error).toEqual({
          type: "SwitchioUnavailable",
          reason: "launchFailed",
        })
        const [row] = await evolu.loadQuery(
          paymentCardSwitchioByPaymentIdQuery(paymentId)
        )
        expect(row).toMatchObject({
          transactionId: null,
          unresolvedTransactionId: null,
        })
        await expect(
          run(payPaymentWithSwitchioCard({ paymentId, accountId }))
        ).resolves.toEqual({ ok: true, value: paymentId })
      }, 15_000)

      test("puts back the earlier attempt whose outcome is unknown, so it still needs confirmation", async () => {
        const results = [await unreadable(), launchFailed()]
        await using ctx = await setUp(async () => {
          const next = results.shift()
          if (next === undefined) throw new Error("Unexpected terminal call.")
          return next
        })
        const { evolu, run, requests, accountId, paymentId, advanceClock } = ctx
        await run(payPaymentWithSwitchioCard({ paymentId, accountId }))
        const first = requests[0]?.transactionId ?? null

        advanceClock(1_000)
        await run(
          payPaymentWithSwitchioCard({
            paymentId,
            accountId,
            retryUnresolved: true,
          })
        )

        const [row] = await evolu.loadQuery(
          paymentCardSwitchioByPaymentIdQuery(paymentId)
        )
        expect(row).toMatchObject({
          transactionId: first,
          unresolvedTransactionId: first,
        })
        const unconfirmed = await run(
          payPaymentWithSwitchioCard({ paymentId, accountId })
        )
        expect(!unconfirmed.ok && unconfirmed.error.type).toBe(
          "SwitchioAttemptUnresolved"
        )
      }, 15_000)
    })

    test("refuses a restored result for an unknown request id", async () => {
      await using ctx = await setUp(async () => approved)

      const result = await ctx.run(
        settleRestoredSwitchioCardPayment({
          restored: {
            resultCode: -1,
            transactionId: "unknown",
            transactionResult: JSON.stringify({ responseCode: "OK" }),
          },
        })
      )

      expect(!result.ok && result.error).toMatchObject({
        type: "SwitchioRestoredResultUnmatched",
        transactionId: "unknown",
      })
    }, 15_000)
  })

  describe("bolt card payments", () => {
    const setUp = async ({ canceled }: { readonly canceled: boolean }) => {
      const testEvolu = await createEvoluTest()
      const { evolu } = testEvolu
      const requestedUrls: string[] = []
      const deps = {
        ...evoluTestDeps(evolu),
        ...testEvolu.deviceAccount,
        ...createTestDateDep(),
        fetch: async (input) => {
          const url = input instanceof URL ? input.toString() : String(input)
          requestedUrls.push(url)
          return Response.json(
            url.startsWith("https://card.example.test/callback")
              ? { status: "OK" }
              : {
                  tag: "withdrawRequest",
                  callback: "https://card.example.test/callback",
                  k1: "k1",
                  minWithdrawable: 1_000,
                  maxWithdrawable: 100_000_000,
                }
          )
        },
      } satisfies EvoluDep & EvoluOwnerDep & DateDep & FetchDep
      const run = testCreateRun(deps)
      const { sparkAccountId } = await createPaymentAccounts(deps)
      const paymentId = await run.orThrow(
        createPayment({
          deviceId: null,
          billId: null,
          tableId: null,
          amount: NonNegativeInteger(12_900),
          currency: "CZK",
          tipAmount: NonNegativeInteger(0),
          canceledAt: canceled ? TimestampMs(1_700_000_000_000) : null,
          expiresAt: null,
          spark: {
            accountId: sparkAccountId,
            amountSats: NonNegativeInteger(20_000),
            exchangeRate: PositiveNumber(1_500_000),
            exchangeRateSource: "yadio",
            exchangeRateFetchedAt: TimestampMs(1_700_000_000_000),
            lightning: {
              lnInvoice: NonEmptyStringSchema.decode("lnbc200u1test"),
              lightningReceiveRequestId: null,
              paymentHash: null,
              paymentPreimage: null,
            },
          },
        })
      )

      return {
        run,
        paymentId,
        requestedUrls,
        [Symbol.asyncDispose]: async () => {
          await run[Symbol.asyncDispose]()
          await testEvolu[Symbol.asyncDispose]()
        },
      }
    }

    const uri = "lnurlw://card.example.test/ln?p=AA&c=BB"

    test("hands the payment's Lightning invoice to the card's service", async () => {
      await using ctx = await setUp({ canceled: false })

      await expect(
        ctx.run(payPaymentWithBoltCard({ paymentId: ctx.paymentId, uri }))
      ).resolves.toEqual({ ok: true, value: undefined })
      expect(ctx.requestedUrls).toEqual([
        "https://card.example.test/ln?p=AA&c=BB",
        "https://card.example.test/callback?k1=k1&pr=lnbc200u1test",
      ])
    }, 15_000)

    test("does not touch the card for a payment that can no longer be paid", async () => {
      await using ctx = await setUp({ canceled: true })

      const result = await ctx.run(
        payPaymentWithBoltCard({ paymentId: ctx.paymentId, uri })
      )

      expect(!result.ok && result.error).toMatchObject({
        type: "PaymentNotPayable",
        status: "canceled",
      })
      expect(ctx.requestedUrls).toEqual([])
    }, 15_000)
  })

  describe("cash received", () => {
    const cashReceivedByPaymentIdQuery = (id: PaymentId) =>
      createQuery((db) =>
        db
          .selectFrom("paymentCashRegister")
          .select(["receivedAmount"])
          .where("id", "=", id)
      )

    const createCashContext = async () => {
      const testEvolu = await createEvoluTest()
      const { evolu } = testEvolu
      const deps = {
        ...evoluTestDeps(evolu),
        ...testEvolu.deviceAccount,
        ...createTestDateDep(),
      } satisfies EvoluDep & EvoluOwnerDep & DateDep
      const { cashRegisterAccountId } = await createPaymentAccounts(deps)
      await using run = testCreateRun(deps)
      const billId = await run.ok(
        createBill({
          deviceId: null,
          displayNumber: PositiveInteger(1),
          label: null,
          tableId: null,
          currency: "CZK",
        })
      )
      await run.orThrow(
        addManualAmountToBill({
          billId,
          deviceId: null,
          name: NonEmptyString255("Lunch"),
          currency: "CZK",
          totalAmount: NonNegativeInteger(7_890),
        })
      )
      const paymentId = await run.orThrow(
        createPayment({
          deviceId: null,
          billId,
          tableId: null,
          amount: NonNegativeInteger(7_890),
          currency: "CZK",
          tipAmount: NonNegativeInteger(0),
          canceledAt: null,
          expiresAt: null,
          cashRegister: { accountId: cashRegisterAccountId },
        })
      )

      return {
        evolu,
        deps,
        billId,
        paymentId,
        cashRegisterAccountId,
        [Symbol.asyncDispose]: () => testEvolu[Symbol.asyncDispose](),
      }
    }

    test("stores the cash received and keeps the charge everywhere else", async () => {
      await using ctx = await createCashContext()
      await using run = testCreateRun(ctx.deps)

      await expect(
        run(
          markPaymentPaidCash({
            paymentId: ctx.paymentId,
            accountId: ctx.cashRegisterAccountId,
            receivedAmount: NonNegativeInteger(8_000),
          })
        )
      ).resolves.toEqual({ ok: true, value: ctx.paymentId })

      await expect(
        ctx.evolu.loadQuery(cashReceivedByPaymentIdQuery(ctx.paymentId))
      ).resolves.toEqual([{ receivedAmount: 8_000 }])
      await expect(
        ctx.evolu.loadQuery(accountTransactionsByPaymentIdQuery(ctx.paymentId))
      ).resolves.toMatchObject([{ amount: 7_890 }])
      await expect(run.ok(loadBillCoverage(ctx.billId))).resolves.toEqual({
        billTotal: 7_890,
        claimedSum: 7_890,
        coverage: "paid",
      })
      await expect(run.orThrow(loadBillStatus(ctx.billId))).resolves.toBe(
        "closed"
      )
    }, 15_000)

    test("refuses less than the charge rounded to whole crowns", async () => {
      await using ctx = await createCashContext()
      await using run = testCreateRun(ctx.deps)

      await expect(
        run(
          markPaymentPaidCash({
            paymentId: ctx.paymentId,
            accountId: ctx.cashRegisterAccountId,
            receivedAmount: NonNegativeInteger(7_700),
          })
        )
      ).resolves.toEqual({
        ok: false,
        error: {
          type: "CashReceivedBelowCharge",
          receivedAmount: 7_700,
          leastReceivedAmount: 7_900,
        },
      })

      await expect(
        ctx.evolu.loadQuery(
          activeReconciliationClaimsByPaymentIdQuery(ctx.paymentId)
        )
      ).resolves.toEqual([])
      await expect(
        ctx.evolu.loadQuery(cashReceivedByPaymentIdQuery(ctx.paymentId))
      ).resolves.toEqual([{ receivedAmount: null }])
    }, 15_000)

    test("keeps no received amount when the caller gives none", async () => {
      await using ctx = await createCashContext()
      await using run = testCreateRun(ctx.deps)

      await run.orThrow(
        markPaymentPaidCash({
          paymentId: ctx.paymentId,
          accountId: ctx.cashRegisterAccountId,
        })
      )

      await expect(
        ctx.evolu.loadQuery(cashReceivedByPaymentIdQuery(ctx.paymentId))
      ).resolves.toEqual([{ receivedAmount: null }])
    }, 15_000)
  })

  describe("cash that rounds to nothing", () => {
    // Created as the apps create it, without a method's details: the bank
    // QR and Lightning, turned on beside cash, take 0.40.
    const createKeypadPayment = async (
      deps: EvoluDep &
        EvoluOwnerDep &
        DateDep &
        LockManagerDep &
        DeviceAccountDep,
      amount: number,
      tipAmount = 0
    ): Promise<PaymentId> => {
      await using run = testCreateRun(deps)
      return await run.orThrow(
        createPayment({
          deviceId: null,
          billId: null,
          tableId: null,
          amount: NonNegativeInteger(amount),
          currency: "CZK",
          tipAmount: NonNegativeInteger(tipAmount),
          canceledAt: null,
          expiresAt: null,
        })
      )
    }

    test("markPaymentPaidCash refuses a CZK payment of 0.40 and settles one of 0.50", async () => {
      await using testEvolu = await createEvoluTest()
      const { evolu } = testEvolu
      const deps = {
        ...evoluTestDeps(evolu),
        ...testEvolu.deviceAccount,
        ...createTestDateDep(),
      } satisfies EvoluDep & EvoluOwnerDep & DateDep
      await using run = testCreateRun(deps)
      const { cashRegisterAccountId } = await createPaymentAccounts(deps)
      const fortyId = await createKeypadPayment(deps, 40)
      const fiftyId = await createKeypadPayment(deps, 50)

      await expect(
        run(
          markPaymentPaidCash({
            paymentId: fortyId,
            accountId: cashRegisterAccountId,
          })
        )
      ).resolves.toEqual({
        ok: false,
        error: {
          type: "CashAmountRoundsToZero",
          id: fortyId,
          amount: 40,
          tipAmount: 0,
          currency: "CZK",
        },
      })
      await expect(
        evolu.loadQuery(activeReconciliationClaimsByPaymentIdQuery(fortyId))
      ).resolves.toEqual([])

      await expect(
        run(
          markPaymentPaidCash({
            paymentId: fiftyId,
            accountId: cashRegisterAccountId,
            receivedAmount: NonNegativeInteger(100),
          })
        )
      ).resolves.toEqual({ ok: true, value: fiftyId })
    }, 15_000)

    test("markPaymentPaidCash does not let a tip lift goods cash rounds to nothing", async () => {
      await using testEvolu = await createEvoluTest()
      const { evolu } = testEvolu
      const deps = {
        ...evoluTestDeps(evolu),
        ...testEvolu.deviceAccount,
        ...createTestDateDep(),
      } satisfies EvoluDep & EvoluOwnerDep & DateDep
      await using run = testCreateRun(deps)
      const { cashRegisterAccountId } = await createPaymentAccounts(deps)
      // 0.40 of goods and 50 of tip.
      const paymentId = await createKeypadPayment(deps, 5_040, 5_000)

      await expect(
        run(
          markPaymentPaidCash({
            paymentId,
            accountId: cashRegisterAccountId,
            receivedAmount: NonNegativeInteger(5_100),
          })
        )
      ).resolves.toMatchObject({
        ok: false,
        error: { type: "CashAmountRoundsToZero", id: paymentId },
      })
    }, 15_000)
  })
})
