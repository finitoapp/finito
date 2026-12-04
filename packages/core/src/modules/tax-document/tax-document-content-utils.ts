import { tz } from "@date-fns/tz"
import { err, ok, type Result } from "@evolu/common"
import { format } from "date-fns"

import type { AccountTransactionKind } from "../account-transaction/account-transaction-types.ts"
import type { LegalEntityRow } from "../legal-entity/legal-entity.ts"
import {
  isVatPayer,
  missingIdentityValues,
  type RequiredIdentityValue,
} from "../legal-entity/legal-entity-utils.ts"
import type { PaymentRow } from "../payment/payment.ts"
import {
  deriveReceivedTipAmount,
  roundCashAmount,
} from "../payment/payment-cash-utils.ts"
import { calculatePaymentBaseAmount } from "../payment/payment-tip-utils.ts"
import { NonNegativeInteger, PositiveInteger } from "../shared/schema.ts"
import type { TaxRateRow } from "../tax-rate/tax-rate.ts"
import { TaxRatePercentage } from "../tax-rate/tax-rate-types.ts"
import { splitInclusiveAmount } from "../tax-rate/tax-rate-utils.ts"
import {
  netOfGoods,
  type PaidLines,
  paidLinesAddUpTo,
  totalOfTipLines,
} from "./tax-document-line-utils.ts"
import type { Settlement } from "./tax-document-settlement-utils.ts"
import type {
  DocumentLine,
  DocumentPaymentMethod,
  DocumentRecapRow,
  DocumentSeller,
  GivenBuyer,
  SaleDocumentContent,
  SaleDocumentDraft,
  SaleDocumentKind,
} from "./tax-document-types.ts"

const pragueTimeZone = tz("Europe/Prague")

export const pragueDay = (moment: Date): string =>
  format(moment, "yyyy-MM-dd", { in: pragueTimeZone })

export const pragueYear = (moment: Date): PositiveInteger =>
  PositiveInteger(Number(format(moment, "yyyy", { in: pragueTimeZone })))

export const pragueClockTime = (moment: Date): string =>
  format(moment, "HH:mm", { in: pragueTimeZone })

export const simplifiedDocumentGoodsLimit = 1_000_000

export type LineWithoutRate = Pick<DocumentLine, "itemId" | "name">

export type DocumentWait =
  | {
      readonly reason: "identity"
      readonly missing: ReadonlyArray<RequiredIdentityValue>
    }
  | { readonly reason: "items" }
  | {
      readonly reason: "lineWithoutRate"
      readonly lines: ReadonlyArray<LineWithoutRate>
    }
  | { readonly reason: "buyer" }

const documentPaymentMethods = {
  cashRegister: "cash",
  cardSwitchio: "card",
  qerkoTerminal: "card",
  iban: "transfer",
  qerkoPayment: "qerko",
  spark: "bitcoin",
  cashu: "bitcoin",
  lightningAddress: "bitcoin",
  onchain: "bitcoin",
} satisfies Record<AccountTransactionKind, DocumentPaymentMethod>

type SellerIdentity = Pick<
  LegalEntityRow,
  | "publicName"
  | "legalName"
  | "legalNameAddition"
  | "seatStreet"
  | "seatTown"
  | "seatPostalCode"
  | "ico"
  | "dic"
  | "registerEntry"
  | "establishmentAddress"
  | "vatPayer"
>

const sellerOf = (
  identity: SellerIdentity
): Result<DocumentSeller, DocumentWait> => {
  const missing = missingIdentityValues(identity)
  const {
    legalName,
    seatStreet,
    seatTown,
    seatPostalCode,
    ico,
    registerEntry,
  } = identity
  if (
    missing.length > 0 ||
    legalName === null ||
    seatStreet === null ||
    seatTown === null ||
    seatPostalCode === null ||
    ico === null ||
    registerEntry === null
  ) {
    return err({ reason: "identity", missing })
  }
  return ok({
    publicName: identity.publicName === legalName ? null : identity.publicName,
    legalName,
    legalNameAddition: identity.legalNameAddition,
    seatStreet,
    seatTown,
    seatPostalCode,
    ico,
    dic: isVatPayer(identity) ? identity.dic : null,
    registerEntry,
    establishmentAddress: identity.establishmentAddress,
  })
}

type DocumentRate = Pick<TaxRateRow, "id" | "name" | "rate">

const linesWithRates = (
  goods: PaidLines["goods"],
  taxRates: ReadonlyArray<DocumentRate>
): Result<ReadonlyArray<DocumentLine>, DocumentWait> => {
  const ratesById = new Map(taxRates.map((rate) => [rate.id, rate]))
  const lines = goods.map(({ taxRateId, ...line }) => {
    const rate = taxRateId === null ? undefined : ratesById.get(taxRateId)
    return {
      ...line,
      ratePercentage: rate?.rate ?? null,
      rateName: rate?.name ?? null,
    }
  })
  const linesWithoutRate = lines
    .filter((line) => line.ratePercentage === null)
    .map(({ itemId, name }) => ({ itemId, name }))
  return linesWithoutRate.length > 0
    ? err({ reason: "lineWithoutRate", lines: linesWithoutRate })
    : ok(lines)
}

const linesWithoutRates = (
  goods: PaidLines["goods"]
): ReadonlyArray<DocumentLine> =>
  goods.map(({ taxRateId: _, ...line }) => ({
    ...line,
    ratePercentage: null,
    rateName: null,
  }))

const withUnitAmountWithoutVat = (line: DocumentLine): DocumentLine =>
  line.ratePercentage === null
    ? line
    : {
        ...line,
        unitAmountWithoutVat: splitInclusiveAmount(
          NonNegativeInteger(line.unitAmount),
          TaxRatePercentage(line.ratePercentage)
        ).base,
      }

const kindAndBuyer = ({
  vatPayer,
  goodsTotal,
  buyer,
}: {
  readonly vatPayer: boolean
  readonly goodsTotal: number
  readonly buyer: GivenBuyer | undefined
}): Result<Pick<SaleDocumentDraft, "kind" | "buyer">, DocumentWait> => {
  if (!vatPayer) return ok({ kind: "receipt" })
  if (goodsTotal <= simplifiedDocumentGoodsLimit) {
    return ok({ kind: "simplifiedTaxDocument" })
  }
  if (buyer === undefined) return err({ reason: "buyer" })
  return ok(
    buyer === "none"
      ? { kind: "receiptWithoutBuyer" }
      : { kind: "fullTaxDocument", buyer }
  )
}

const withoutItsRate = (line: DocumentLine): DocumentLine => ({
  ...line,
  ratePercentage: null,
  rateName: null,
})

const linesOfKind = (
  kind: SaleDocumentKind,
  linesAtTheirRates: ReadonlyArray<DocumentLine>
): ReadonlyArray<DocumentLine> => {
  switch (kind) {
    case "simplifiedTaxDocument":
      return linesAtTheirRates
    case "fullTaxDocument":
      return linesAtTheirRates.map(withUnitAmountWithoutVat)
    case "receipt":
    case "receiptWithoutBuyer":
      return linesAtTheirRates.map(withoutItsRate)
  }
}

export const recapOf = (
  lines: ReadonlyArray<DocumentLine>
): ReadonlyArray<DocumentRecapRow> => {
  const rows = new Map<number, DocumentRecapRow>()
  for (const line of lines) {
    if (line.ratePercentage === null || line.rateName === null) continue
    const total = line.amount + line.discount
    const { base, tax } = splitInclusiveAmount(
      NonNegativeInteger(total),
      TaxRatePercentage(line.ratePercentage)
    )
    const row = rows.get(line.ratePercentage)
    rows.set(line.ratePercentage, {
      ratePercentage: line.ratePercentage,
      rateName: row?.rateName ?? line.rateName,
      base: (row?.base ?? 0) + base,
      tax: (row?.tax ?? 0) + tax,
      total: (row?.total ?? 0) + total,
    })
  }
  return [...rows.values()].sort(
    (higher, lower) => lower.ratePercentage - higher.ratePercentage
  )
}

const rowsBelowGoodsTotal = ({
  payment,
  settlement,
  cashReceivedAmount,
  goodsTotal,
  tipLinesTotal,
}: {
  readonly payment: Pick<PaymentRow, "amount" | "tipAmount" | "currency">
  readonly settlement: Settlement
  readonly cashReceivedAmount: NonNegativeInteger | null
  readonly goodsTotal: number
  readonly tipLinesTotal: number
}): Pick<SaleDocumentDraft, "rounding" | "tip" | "overpayment" | "paid"> => {
  const paidInCash = settlement.claim.kind === "cashRegister"
  const paymentGoods = calculatePaymentBaseAmount(payment)
  const cashGoods = roundCashAmount({
    amount: paymentGoods,
    currency: payment.currency,
  })
  const rounding = paidInCash ? cashGoods - paymentGoods : 0
  const tipReceived = paidInCash
    ? deriveReceivedTipAmount({ ...payment, cashReceivedAmount })
    : payment.tipAmount
  const tip = tipReceived + tipLinesTotal
  const paid = paidInCash
    ? (cashReceivedAmount ?? cashGoods + payment.tipAmount)
    : settlement.brought
  return {
    rounding,
    tip,
    paid,
    overpayment: Math.max(0, paid - (goodsTotal + rounding + tip)),
  }
}

export const draftDocument = ({
  payment,
  settlement,
  cashReceivedAmount,
  lines,
  identity,
  taxRates,
  buyer,
}: {
  readonly payment: Pick<PaymentRow, "amount" | "tipAmount" | "currency">
  readonly settlement: Settlement
  readonly cashReceivedAmount: NonNegativeInteger | null
  readonly lines: PaidLines
  readonly identity: SellerIdentity
  readonly taxRates: ReadonlyArray<DocumentRate>
  readonly buyer: GivenBuyer | undefined
}): Result<SaleDocumentDraft, DocumentWait> => {
  const seller = sellerOf(identity)
  if (!seller.ok) return seller
  if (!paidLinesAddUpTo(lines, calculatePaymentBaseAmount(payment))) {
    return err({ reason: "items" })
  }

  const vatPayer = isVatPayer(identity)
  const linesAtTheirRates = vatPayer
    ? linesWithRates(lines.goods, taxRates)
    : ok(linesWithoutRates(lines.goods))
  if (!linesAtTheirRates.ok) return linesAtTheirRates

  const goodsTotal = netOfGoods(lines.goods)
  const kindWithBuyer = kindAndBuyer({ vatPayer, goodsTotal, buyer })
  if (!kindWithBuyer.ok) return kindWithBuyer
  const documentLines = linesOfKind(
    kindWithBuyer.value.kind,
    linesAtTheirRates.value
  )

  return ok({
    ...kindWithBuyer.value,
    currency: "CZK",
    seller: seller.value,
    lines: [...documentLines],
    tipLines: [...lines.tips],
    recap: [...recapOf(documentLines)],
    goodsTotal,
    ...rowsBelowGoodsTotal({
      payment,
      settlement,
      cashReceivedAmount,
      goodsTotal,
      tipLinesTotal: totalOfTipLines(lines.tips),
    }),
    paymentMethod: documentPaymentMethods[settlement.claim.kind],
    settlement: {
      accountTransactionId: settlement.claim.accountTransactionId,
      coveredTransactionIds: [...settlement.coveredTransactionIds],
    },
  })
}

export const issueDraft = (
  draft: SaleDocumentDraft,
  issue: {
    readonly number: string
    readonly issuedAt: Date
    readonly paymentCreatedAt: Date
  }
): SaleDocumentContent => {
  const issuedOn = pragueDay(issue.issuedAt)
  const suppliedOn = pragueDay(issue.paymentCreatedAt)
  return {
    ...draft,
    number: issue.number,
    issuedOn,
    issuedAtTime: pragueClockTime(issue.issuedAt),
    suppliedOn: suppliedOn === issuedOn ? null : suppliedOn,
  }
}
