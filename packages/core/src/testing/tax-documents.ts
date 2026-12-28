import {
  createIdFromString,
  DateIso,
  sqliteFalse,
  sqliteTrue,
} from "@evolu/common"
import { z } from "zod"

import type { AccountTransactionId } from "../modules/account-transaction/account-transaction-types.ts"
import type { DeviceId } from "../modules/device/device-types.ts"
import type { ItemId } from "../modules/item/item-types.ts"
import { Ico, VatNumber } from "../modules/legal-entity/legal-entity-types.ts"
import { legalEntityId } from "../modules/legal-entity/legal-entity-utils.ts"
import {
  type MethodGroup,
  type MethodPolicy,
  type MethodPolicyChangeId,
  methodGroups,
} from "../modules/method-policy/method-policy-types.ts"
import type { MethodPolicyChange } from "../modules/method-policy/method-policy-utils.ts"
import type { PaymentId } from "../modules/payment/payment-types.ts"
import type { RefundId } from "../modules/refund/refund-types.ts"
import {
  Integer,
  NonEmptyString255,
  NonNegativeInteger,
  PositiveInteger,
  PositiveNumber,
  TimestampMs,
} from "../modules/shared/schema.ts"
import { keypadSaleLineName } from "../modules/tax-document/tax-document-line-utils.ts"
import type {
  PaymentDocumentFactsRow,
  RefundCorrectionFactsRow,
} from "../modules/tax-document/tax-document-queries.ts"
import type {
  CorrectiveDocumentContent,
  SaleDocumentContent,
  TaxDocumentContent,
  TaxDocumentId,
} from "../modules/tax-document/tax-document-types.ts"
import {
  type AccountDocumentFacts,
  type EetReportOfDocument,
  type EetSaleOfPayment,
  TaxDocumentContentJson,
} from "../modules/tax-document/tax-document-utils.ts"
import {
  type TaxRateId,
  TaxRatePercentage,
} from "../modules/tax-rate/tax-rate-types.ts"

export const testTill = createIdFromString<"Device">("till") as DeviceId
export const testPhone = createIdFromString<"Device">("phone") as DeviceId
export const testStandardRate = createIdFromString<"TaxRate">(
  "standard"
) as TaxRateId

export const testTransactionId = (name: string) =>
  createIdFromString<"AccountTransaction">(name) as AccountTransactionId

export const testDocumentsOnAt = TimestampMs(1_000)

/**
 * Policy changes as `methodPolicyChangesQuery` reads them, each in force
 * from `from` (0 by default); "all" stands for one change per group.
 */
export const testPolicyChanges = (
  changes: ReadonlyArray<{
    readonly group: MethodGroup | "all"
    readonly policy: MethodPolicy
    readonly from?: number
  }>
): ReadonlyArray<MethodPolicyChange> =>
  changes.flatMap(({ group, policy, from = 0 }, index) =>
    (group === "all" ? methodGroups : [group]).map((methodGroup) => ({
      id: createIdFromString<"MethodPolicyChange">(
        `${index}:${methodGroup}`
      ) as MethodPolicyChangeId,
      methodGroup,
      policy,
      effectiveFrom: TimestampMs(from),
    }))
  )

/** Every group issues by itself, from the beginning (tax-document/0027). */
export const testAlwaysDocumentPolicies = testPolicyChanges([
  { group: "all", policy: "always" },
])

export const testAccountDocumentFacts = ({
  vatPayer = false,
  registrationNumber = Ico("25596641"),
  documentsIssuedFrom = testDocumentsOnAt,
  documentPolicies = testAlwaysDocumentPolicies,
}: {
  readonly vatPayer?: boolean
  readonly registrationNumber?: Ico | null
  readonly documentsIssuedFrom?: TimestampMs | null
  readonly documentPolicies?: ReadonlyArray<MethodPolicyChange>
} = {}): AccountDocumentFacts => ({
  legalEntity: {
    id: legalEntityId,
    country: "CZ",
    vatPayer: vatPayer ? sqliteTrue : sqliteFalse,
    publicName: null,
    legalName: NonEmptyString255("Lípa Gastro s.r.o."),
    legalNameAddition: null,
    addressLine: NonEmptyString255("Lipová 12"),
    city: NonEmptyString255("Brno"),
    postalCode: NonEmptyString255("602 00"),
    vatNumber: vatPayer ? VatNumber("CZ25596641") : null,
    registerEntry: NonEmptyString255("C 123456 vedená u Městského soudu"),
    registrationNumber,
    registrationNumberEntered: null,
    documentsIssuedFrom,
  },
  documentPolicies,
  establishment: undefined,
  settings: { fiatCurrency: "CZK" },
  taxRates: [
    {
      id: testStandardRate,
      name: NonEmptyString255("Základní"),
      rate: TaxRatePercentage(2100),
      deactivatedAt: null,
    },
  ],
})

type FactsRowClaim = PaymentDocumentFactsRow["claims"][number]

export const testFactsRowClaim = (
  name: string,
  {
    amount = 12_000,
    claimedAt = 2_000,
    deviceId = testTill,
    kind = "cardSwitchio",
    correctedToCashAt = null,
    correctedToCashFromKind = null,
  }: {
    readonly amount?: number
    readonly claimedAt?: number
    readonly deviceId?: DeviceId | null
    readonly kind?: FactsRowClaim["kind"]
    readonly correctedToCashAt?: FactsRowClaim["correctedToCashAt"]
    readonly correctedToCashFromKind?: FactsRowClaim["correctedToCashFromKind"]
  } = {}
) =>
  ({
    accountTransactionId: testTransactionId(name),
    deviceId,
    claimedAt: TimestampMs(claimedAt),
    correctedToCashAt,
    correctedToCashFromKind,
    kind,
    amount,
    currency: "CZK",
    paymentAmountSats: null,
  }) as FactsRowClaim

const frozenLineOfKeypadSale = (
  goods: number,
  taxRateId: TaxRateId
): PaymentDocumentFactsRow["frozenLines"][number] => ({
  itemId: createIdFromString<"Item">("keypad-sale") as ItemId,
  catalogItemId: null,
  type: "manualAmount",
  quantity: PositiveNumber(1),
  totalAmount: Integer(goods),
  discountShare: null,
  name: NonEmptyString255(keypadSaleLineName),
  unit: null,
  unitAmount: Integer(goods),
  taxRateId,
})

export const testPaymentDocumentFactsRow = ({
  name = "payment",
  claims = [testFactsRowClaim("card")],
  keypadTaxRateId = testStandardRate,
  ...row
}: Partial<Omit<PaymentDocumentFactsRow, "claims">> & {
  readonly name?: string
  readonly claims?: ReadonlyArray<FactsRowClaim>
  readonly keypadTaxRateId?: TaxRateId | null
} = {}): PaymentDocumentFactsRow => ({
  id: createIdFromString<"Payment">(name) as PaymentId,
  deviceId: testTill,
  billId: null,
  amount: NonNegativeInteger(12_000),
  tipAmount: NonNegativeInteger(0),
  currency: "CZK",
  canceledAt: null,
  confirmedPaidAt: null,
  createdAt: "2027-03-15T08:00:00.000Z" as PaymentDocumentFactsRow["createdAt"],
  cashReceivedAmount: null,
  claims: claims as PaymentDocumentFactsRow["claims"],
  frozenLines:
    (row.billId ?? null) === null && keypadTaxRateId !== null
      ? [
          frozenLineOfKeypadSale(
            (row.amount ?? 12_000) - (row.tipAmount ?? 0),
            keypadTaxRateId
          ),
        ]
      : [],
  documentsOfBill: [],
  inputsOfBill: [],
  inputJson: null,
  eetReported: sqliteFalse,
  ...row,
})

export const testDocumentContent = (
  content: Partial<SaleDocumentContent> = {}
): SaleDocumentContent => ({
  kind: "simplifiedTaxDocument",
  number: "K7QM-2027-000042",
  issuedOn: "2027-03-15",
  issuedAtTime: "09:05",
  suppliedOn: null,
  currency: "CZK",
  seller: {
    publicName: "Kavárna U Lípy",
    legalName: "Lípa Gastro s.r.o.",
    legalNameAddition: null,
    address: { addressLine: "Lipová 12", city: "Brno", postalCode: "602 00" },
    establishmentAddress: null,
    registrationNumber: "25596641",
    vatNumber: "CZ25596641",
    registerEntry: "C 123456 vedená u Městského soudu v Praze",
  },
  lines: [
    {
      itemId: "espresso",
      catalogItemId: null,
      name: "Espresso",
      quantity: 1,
      unitAmount: 6_500,
      amount: 6_500,
      discount: 0,
      ratePercentage: 2100,
      rateName: "Základní",
    },
    {
      itemId: "croissant",
      catalogItemId: null,
      name: "Croissant",
      quantity: 2,
      unitAmount: 4_500,
      amount: 9_000,
      discount: 0,
      ratePercentage: 1200,
      rateName: "Snížená",
    },
  ],
  tipLines: [],
  recap: [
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
  ],
  goodsTotal: 15_500,
  rounding: 0,
  tip: 0,
  overpayment: 0,
  paid: 15_500,
  paymentMethod: "card",
  settlement: {
    accountTransactionId: testTransactionId("card"),
    coveredTransactionIds: [testTransactionId("card")],
  },
  ...content,
})

export const testNonPayerDocumentContent = (
  content: Partial<SaleDocumentContent> = {}
): SaleDocumentContent => {
  const payers = testDocumentContent()
  return {
    ...payers,
    kind: "receipt",
    seller: { ...payers.seller, vatNumber: null },
    lines: payers.lines.map((line) => ({
      ...line,
      ratePercentage: null,
      rateName: null,
    })),
    recap: [],
    ...content,
  }
}

export const testReceiptWithoutBuyerContent = (
  content: Partial<SaleDocumentContent> = {}
): SaleDocumentContent =>
  testDocumentContent({
    kind: "receiptWithoutBuyer",
    number: "K7QM-2027-000041",
    lines: [
      {
        itemId: null,
        catalogItemId: null,
        name: "Zboží a služby",
        quantity: 1,
        unitAmount: 2_500_000,
        amount: 2_500_000,
        discount: 0,
        ratePercentage: null,
        rateName: null,
      },
    ],
    recap: [],
    goodsTotal: 2_500_000,
    paid: 2_500_000,
    ...content,
  })

export const testTaxDocumentReplacingReceiptContent = (
  content: Partial<SaleDocumentContent> = {}
): SaleDocumentContent => {
  const receipt = testReceiptWithoutBuyerContent()
  return {
    ...receipt,
    kind: "fullTaxDocument",
    number: "K7QM-2027-000047",
    replacedNumber: receipt.number,
    buyer: {
      name: "Firma a.s.",
      address: "Dlouhá 1, 110 00 Praha 1",
      vatNumber: "CZ12345678",
    },
    lines: receipt.lines.map((line) => ({
      ...line,
      unitAmountWithoutVat: 2_066_116,
      ratePercentage: 2100,
      rateName: "Základní",
    })),
    recap: [
      {
        ratePercentage: 2100,
        rateName: "Základní",
        base: 2_066_116,
        tax: 433_884,
        total: 2_500_000,
      },
    ],
    ...content,
  }
}

export const testCorrectiveDocumentContent = (
  content: Partial<CorrectiveDocumentContent> = {}
): CorrectiveDocumentContent => {
  const original = testDocumentContent()
  return {
    kind: "correctiveTaxDocument",
    number: "K7QM-2027-000045",
    originalNumber: original.number,
    issuedOn: "2027-03-16",
    issuedAtTime: "10:12",
    correctedOn: "2027-03-16",
    reason: "refund",
    currency: "CZK",
    seller: original.seller,
    corrects: "lines",
    lines: [
      {
        itemId: "croissant",
        catalogItemId: null,
        name: "Croissant",
        quantity: -1,
        unitAmount: 4_500,
        amount: -4_500,
        discount: 0,
        ratePercentage: 1200,
        rateName: "Snížená",
      },
    ],
    recap: [
      {
        ratePercentage: 1200,
        rateName: "Snížená",
        base: -4_018,
        tax: -482,
        total: -4_500,
      },
    ],
    total: -4_500,
    refundMethod: "cash",
    ...content,
  }
}

export const testDocumentId = (number: string) =>
  createIdFromString<"TaxDocument">(number) as TaxDocumentId

/**
 * What a sale or a reversal says of its document: nothing sent yet unless
 * `report` says otherwise.
 */
export const testEetReport = (
  report: Partial<EetReportOfDocument> = {}
): EetReportOfDocument => ({
  pok: null,
  unsupportedReason: null,
  lastAttemptResult: null,
  hadUnansweredAttempt: null,
  ...report,
})

/**
 * A sale of the payment's first settlement, sent under the number of
 * `testDocumentContent` (eet/0022).
 */
export const testEetSale = (
  sale: Partial<EetSaleOfPayment> = {}
): EetSaleOfPayment => ({
  ...testEetReport(),
  paymentId: createIdFromString<"Payment">("payment") as PaymentId,
  accountTransactionId: null,
  extraFrom: null,
  sequenceNumber: "K7QM-2027-000042",
  ...sale,
})

/** When `testIssuedDocumentRow` was issued: 09:05 in Prague. */
export const testDocumentIssuedAt = DateIso.orThrow("2027-03-15T08:05:00.000Z")

export const testIssuedDocumentRow = (
  content: TaxDocumentContent,
  deviceId: DeviceId = testTill,
  {
    refundId = null,
    originalDocumentId = null,
    replacedDocumentId = null,
    createdAt = testDocumentIssuedAt,
  }: {
    readonly refundId?: RefundId | null
    readonly originalDocumentId?: TaxDocumentId | null
    readonly replacedDocumentId?: TaxDocumentId | null
    readonly createdAt?: DateIso
  } = {}
) => ({
  id: testDocumentId(content.number),
  paymentId: createIdFromString<"Payment">("payment") as PaymentId,
  deviceId,
  year: PositiveInteger(2027),
  serial: PositiveInteger(42),
  contentJson: z.encode(TaxDocumentContentJson, content),
  refundId,
  originalDocumentId,
  replacedDocumentId,
  createdAt,
})

export const testRefundCorrectionFactsRow = ({
  name = "refund",
  documentsOfPayment = [testIssuedDocumentRow(testDocumentContent())],
  ...row
}: Partial<RefundCorrectionFactsRow> & {
  readonly name?: string
} = {}): RefundCorrectionFactsRow => ({
  id: createIdFromString<"Refund">(name) as RefundId,
  paymentId: createIdFromString<"Payment">("payment") as PaymentId,
  deviceId: testPhone,
  amount: NonNegativeInteger(4_500),
  method: "cashRegister",
  refundedAt: TimestampMs(Date.parse("2027-03-16T09:12:00.000Z")),
  isTip: null,
  issuesCorrection: sqliteTrue,
  paymentAmount: NonNegativeInteger(15_500),
  paymentCurrency: "CZK",
  claims: [
    testFactsRowClaim("card", { amount: 15_500 }),
  ] as RefundCorrectionFactsRow["claims"],
  lines: [
    {
      itemId: "croissant" as ItemId,
      quantity: PositiveNumber(1),
      amount: NonNegativeInteger(4_500),
    },
  ],
  documentsOfPayment,
  refundsOfPayment: [],
  ...row,
})
