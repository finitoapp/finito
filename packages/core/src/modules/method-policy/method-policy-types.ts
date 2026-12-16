import { id } from "@evolu/common"
import { z } from "zod"

import { standardSchemaToZod } from "../../zod-utils.ts"
import type { AccountTransactionKind } from "../account-transaction/account-transaction-types.ts"

export const MethodPolicyChangeIdRaw = id("MethodPolicyChange")
export const MethodPolicyChangeId = standardSchemaToZod(MethodPolicyChangeIdRaw)
export type MethodPolicyChangeId = typeof MethodPolicyChangeIdRaw.Output

/**
 * The payment-method groups a document and an EET policy are chosen per
 * (tax-document/0027), as Finito's payment-method list shows them.
 */
export const methodGroups = [
  "cash",
  "card",
  "transfer",
  "bitcoin",
  "qerkoPayment",
] as const

export const MethodGroupSchema = z.enum(methodGroups)
export type MethodGroup = z.output<typeof MethodGroupSchema>

/**
 * The group of a claim's transaction kind. Keyed by the transaction kind,
 * which a claim carries, so on-chain money counts as bitcoin too.
 */
export const methodGroupOfKind = {
  cashRegister: "cash",
  cardSwitchio: "card",
  qerkoTerminal: "card",
  iban: "transfer",
  spark: "bitcoin",
  cashu: "bitcoin",
  lightningAddress: "bitcoin",
  onchain: "bitcoin",
  qerkoPayment: "qerkoPayment",
} satisfies Record<AccountTransactionKind, MethodGroup>

export const MethodPolicySchema = z.enum(["always", "never", "ask"])
export type MethodPolicy = z.output<typeof MethodPolicySchema>

/** Whether a policy decides a payment's document or its EET report. */
export const MethodPolicySubjectSchema = z.enum(["document", "eet"])
export type MethodPolicySubject = z.output<typeof MethodPolicySubjectSchema>
