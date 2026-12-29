import { createIdFromString } from "@evolu/common"

import { NumberingCodeIndex } from "../shared/numbering.ts"
import {
  NonEmptyString255,
  NonNegativeInteger,
  TimestampMs,
} from "../shared/schema.ts"
import { TaxRatePercentage } from "../tax-rate/tax-rate-types.ts"
import {
  draftDocument,
  issueDraft,
  type SellerEstablishment,
  type SellerIdentity,
} from "./tax-document-content-utils.ts"
import type { PaidGoodsLine } from "./tax-document-line-utils.ts"
import {
  defaultTaxDocumentNumberFormat,
  documentPeriod,
  formatDocumentNumber,
  type TaxDocumentNumberFormat,
} from "./tax-document-number-utils.ts"
import type { SaleDocumentContent } from "./tax-document-types.ts"

const reducedRate = {
  id: createIdFromString<"TaxRate">("sample-reduced-rate"),
  name: NonEmptyString255("Snížená sazba"),
  rate: TaxRatePercentage(1200),
}

const sampleLine = (
  name: string,
  quantity: number,
  unitAmount: number
): PaidGoodsLine => ({
  itemId: name,
  catalogItemId: null,
  name,
  quantity,
  unitAmount,
  amount: quantity * unitAmount,
  discount: 0,
  taxRateId: reducedRate.id,
})

const sampleGoods = [
  sampleLine("Cappuccino", 2, 6_900),
  sampleLine("Croissant", 1, 5_500),
]
const sampleTotal = sampleGoods.reduce((total, line) => total + line.amount, 0)
const sampleTransactionId = createIdFromString<"AccountTransaction">(
  "sample-card-payment"
)

/**
 * The number a first document issued at `issuedAt` would read, through the
 * same formatter as a real one: the serial 1 of this device's series, under
 * code A before the device has a code.
 */
export const sampleDocumentNumber = ({
  issuedAt,
  codeIndex,
  format,
}: {
  readonly issuedAt: Date
  readonly codeIndex: NumberingCodeIndex | null
  readonly format: TaxDocumentNumberFormat
}): string =>
  formatDocumentNumber(
    {
      period: documentPeriod(issuedAt, format),
      codeIndex: codeIndex ?? NumberingCodeIndex(1),
      serial: 1,
    },
    format
  )

/**
 * The document the merchant's next sale would print, for the receipts
 * preview: the identity, the premises and the footer as they are now, over
 * two invented lines at the 12 % rate paid by card. A non-payer's reads as
 * a receipt without rates. Null while the identity misses a value a
 * document needs (`missingIdentityValues`).
 */
export const sampleDocument = ({
  identity,
  establishment,
  footer,
  issuedAt,
  codeIndex = null,
  format = defaultTaxDocumentNumberFormat,
}: {
  readonly identity: SellerIdentity | undefined
  readonly establishment: SellerEstablishment | undefined
  readonly footer: string | null
  readonly issuedAt: Date
  /** This device's numbering code; A before it has one (device/0001). */
  readonly codeIndex?: NumberingCodeIndex | null
  /** The document number format (tax-document/0026). */
  readonly format?: TaxDocumentNumberFormat
}): SaleDocumentContent | null => {
  if (identity === undefined) return null
  const draft = draftDocument({
    payment: {
      amount: NonNegativeInteger(sampleTotal),
      tipAmount: NonNegativeInteger(0),
      currency: "CZK",
    },
    covered: {
      claim: {
        accountTransactionId: sampleTransactionId,
        recordedTransactionId: sampleTransactionId,
        deviceId: null,
        claimedAt: TimestampMs(issuedAt.getTime()),
        kind: "cardSwitchio",
        correctedFrom: null,
        money: sampleTotal,
      },
      coveredTransactionIds: [sampleTransactionId],
      brought: sampleTotal,
    },
    cashReceivedAmount: null,
    lines: { goods: sampleGoods, tips: [] },
    identity,
    establishment,
    taxRates: [reducedRate],
    buyer: undefined,
  })
  return draft.ok
    ? issueDraft(draft.value, {
        number: sampleDocumentNumber({ issuedAt, codeIndex, format }),
        issuedAt,
        paymentCreatedAt: issuedAt,
        footer,
      })
    : null
}

/**
 * The POK a sample document shows while documents show theirs
 * (tax-document/0036): shaped as EET's, a production one's `-01` ending.
 */
export const sampleEetCode = "3f2a9c1e-5b7d-4e8a-9c6f-1d2e3b4a5c6d-01"
