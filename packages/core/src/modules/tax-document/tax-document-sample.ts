import { createIdFromString } from "@evolu/common"

import {
  NonEmptyString255,
  NonNegativeInteger,
  TimestampMs,
} from "../shared/schema.ts"
import { TaxRatePercentage } from "../tax-rate/tax-rate-types.ts"
import {
  draftDocument,
  issueDraft,
  pragueYear,
  type SellerEstablishment,
  type SellerIdentity,
} from "./tax-document-content-utils.ts"
import type { PaidGoodsLine } from "./tax-document-line-utils.ts"
import { formatDocumentNumber } from "./tax-document-number-utils.ts"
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
}: {
  readonly identity: SellerIdentity | undefined
  readonly establishment: SellerEstablishment | undefined
  readonly footer: string | null
  readonly issuedAt: Date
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
        deviceId: null,
        claimedAt: TimestampMs(issuedAt.getTime()),
        kind: "cardSwitchio",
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
        number: formatDocumentNumber({
          year: pragueYear(issuedAt),
          serial: 1,
        }),
        issuedAt,
        paymentCreatedAt: issuedAt,
        footer,
      })
    : null
}
