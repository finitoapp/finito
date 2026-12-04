import type { Run } from "@evolu/common"

import type { DateDep, EvoluOwnerDep } from "../deps.ts"
import { createAccount } from "../modules/account/account-actions.ts"
import { createAccountTransaction } from "../modules/account-transaction/account-transaction-actions.ts"
import {
  completeOnboarding,
  setFeatureEnabled,
} from "../modules/app-settings/app-settings-actions.ts"
import {
  defaultPaymentMethod,
  defaultPaymentMethodOrder,
} from "../modules/app-settings/app-settings-utils.ts"
import {
  addCatalogItemToBill,
  createBill,
} from "../modules/bill/bill-actions.ts"
import type { BillId } from "../modules/bill/bill-types.ts"
import { createCatalogItem } from "../modules/catalog-item/catalog-item-actions.ts"
import type { DeviceId } from "../modules/device/device-types.ts"
import {
  saveBusinessIdentity,
  setLegalEntity,
  switchDocumentsOn,
} from "../modules/legal-entity/legal-entity-actions.ts"
import { Dic, Ico } from "../modules/legal-entity/legal-entity-types.ts"
import type { PaymentId } from "../modules/payment/payment-types.ts"
import { claimManualReconciliation } from "../modules/reconciliation-claim/reconciliation-claim-actions.ts"
import type { EvoluDep } from "../modules/shared/evolu-deps.ts"
import {
  IbanSchema,
  Integer,
  NonEmptyString255,
  NonNegativeInteger,
  PositiveInteger,
  PositiveNumber,
  TimestampMs,
} from "../modules/shared/schema.ts"
import type { TaxRateId } from "../modules/tax-rate/tax-rate-types.ts"

export const testBusinessIdentity = {
  legalName: NonEmptyString255("Lípa Gastro s.r.o."),
  seatStreet: NonEmptyString255("Lipová 12"),
  seatTown: NonEmptyString255("Brno"),
  seatPostalCode: NonEmptyString255("602 00"),
  ico: Ico("25596641"),
  registerEntry: NonEmptyString255("C 123456 vedená u Městského soudu v Praze"),
}

export const testDic = Dic("CZ25596641")

interface TestAccount {
  readonly vatPayer: boolean
}

export const offerDocuments = async (
  run: Run<EvoluDep & EvoluOwnerDep>,
  account: TestAccount
): Promise<void> => {
  await run.orThrow(
    completeOnboarding({
      fiatCurrency: "CZK",
      defaultPaymentMethod,
      paymentMethodOrderJson: JSON.stringify(defaultPaymentMethodOrder),
    })
  )
  await run.ok(setFeatureEnabled("taxDocumentsEnabled", true))
  await run.ok(setLegalEntity({ country: "CZ", vatPayer: account.vatPayer }))
}

export const completeIdentityAndSwitchDocumentsOn = async (
  run: Run<EvoluDep & EvoluOwnerDep & DateDep>,
  account: TestAccount
): Promise<void> => {
  await run.orThrow(
    saveBusinessIdentity({
      ...testBusinessIdentity,
      dic: account.vatPayer ? testDic : null,
    })
  )
  await run.orThrow(switchDocumentsOn())
}

export const issueDocuments = async (
  run: Run<EvoluDep & EvoluOwnerDep & DateDep>,
  account: TestAccount
): Promise<void> => {
  await offerDocuments(run, account)
  await completeIdentityAndSwitchDocumentsOn(run, account)
}

export const billOfCatalogItems = async (
  run: Run<EvoluDep & EvoluOwnerDep & DateDep>,
  lines: ReadonlyArray<{
    readonly name: string
    readonly unitAmount: number
    readonly quantity: number
    readonly taxRateId: TaxRateId | null
  }>
): Promise<BillId> => {
  const billId = await run.ok(
    createBill({
      deviceId: null,
      displayNumber: PositiveInteger(1),
      label: null,
      tableId: null,
      currency: "CZK",
    })
  )
  for (const [index, line] of lines.entries()) {
    const catalogItemId = await run.orThrow(
      createCatalogItem({
        deviceId: null,
        categoryId: null,
        name: NonEmptyString255(line.name),
        description: null,
        currency: "CZK",
        unitAmount: Integer(line.unitAmount),
        sortOrder: NonNegativeInteger(index),
        scanCode: null,
        taxRateId: line.taxRateId,
      })
    )
    await run.orThrow(
      addCatalogItemToBill({
        billId,
        deviceId: null,
        catalogItemId,
        quantity: PositiveNumber(line.quantity),
        expectedDiscount: null,
      })
    )
  }
  return billId
}

export const claimTransferByHand = async (
  run: Run<EvoluDep & EvoluOwnerDep & DateDep>,
  {
    paymentId,
    amount,
    deviceId,
  }: {
    readonly paymentId: PaymentId
    readonly amount: number
    readonly deviceId: DeviceId
  }
): Promise<void> => {
  const bankAccountId = await run.ok(
    createAccount({
      deviceId: null,
      name: NonEmptyString255("Bank account"),
      iban: {
        iban: IbanSchema.decode("CZ6508000000192000145399"),
        currency: "CZK",
      },
    })
  )
  const accountTransactionId = await run.ok(
    createAccountTransaction({
      accountId: bankAccountId,
      amount: Integer(amount),
      currency: "CZK",
      occurredAt: TimestampMs(run.deps.date.now().getTime()),
      note: null,
      internalTransferGroupId: null,
      source: { deviceId: null, source: "auto" },
      iban: {
        variableSymbol: null,
        constantSymbol: null,
        specificSymbol: null,
        bankReference: NonEmptyString255(`${paymentId}:${amount}`),
      },
    })
  )
  await run.ok(
    claimManualReconciliation({ paymentId, accountTransactionId, deviceId })
  )
}
