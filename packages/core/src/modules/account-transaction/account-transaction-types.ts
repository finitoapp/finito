import { id } from "@evolu/common"
import { z } from "zod"
import { standardSchemaToZod } from "../../zod-utils.ts"
import { AccountKindSchema } from "../account/account-types.ts"

export const AccountTransactionIdRaw = id("AccountTransaction")
export const AccountTransactionId = standardSchemaToZod(AccountTransactionIdRaw)
export type AccountTransactionId = typeof AccountTransactionIdRaw.Output

export const AccountTransactionSourceIdRaw = id("AccountTransactionSource")
export const AccountTransactionSourceId = standardSchemaToZod(
  AccountTransactionSourceIdRaw
)
export type AccountTransactionSourceId =
  typeof AccountTransactionSourceIdRaw.Output

export const AccountTransactionKindSchema = z.enum([
  ...AccountKindSchema.options,
  "onchain",
])

export type AccountTransactionKind = z.output<
  typeof AccountTransactionKindSchema
>

/**
 * The money staff confirm by hand and can correct to cash: a card
 * (payment/0044) and a bank transfer (payment/0046).
 */
export const CashCorrectableKindSchema = AccountTransactionKindSchema.extract([
  "cardSwitchio",
  "iban",
])
export type CashCorrectableKind = z.output<typeof CashCorrectableKindSchema>
