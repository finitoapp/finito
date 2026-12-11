import type { IndexesConfig } from "@evolu/common/local-first"

import { AccountTransactionId } from "../account-transaction/account-transaction-types.ts"
import { ClosingId } from "../closing/closing-types.ts"
import { DeviceId } from "../device/device-types.ts"
import { PaymentId } from "../payment/payment-types.ts"
import {
  type InferTable,
  SyncSourceSchema,
  TimestampMsSchema,
} from "../shared/schema.ts"
import { TaxDocumentId } from "../tax-document/tax-document-types.ts"
import { ReconciliationClaimId } from "./reconciliation-claim-types.ts"

export const reconciliationClaim = {
  id: ReconciliationClaimId,
  deviceId: DeviceId.nullable(),
  paymentId: PaymentId,
  accountTransactionId: AccountTransactionId,
  source: SyncSourceSchema,
  claimedAt: TimestampMsSchema,
  /**
   * The closing that took the money this claim brought, as the sale's part
   * or as extra money (closing/0009): a hint the press writes with its
   * entries (`markClaimsClosed`); the entries stay the truth.
   */
  closingId: ClosingId.nullable(),
  /**
   * A standing document of the claimed payment (tax-document/0024): a hint
   * written with the document (`markClaimsDocumented`); the documents stay
   * the truth.
   */
  taxDocumentId: TaxDocumentId.nullable(),
} as const

export const reconciliationClaimIndexes = ((create) => [
  create("reconciliationClaim_paymentId")
    .on("reconciliationClaim")
    .column("paymentId"),
  create("reconciliationClaim_accountTransactionId")
    .on("reconciliationClaim")
    .column("accountTransactionId"),
  create("reconciliationClaim_paymentId_accountTransactionId")
    .on("reconciliationClaim")
    .columns(["paymentId", "accountTransactionId"]),
  create("reconciliationClaim_source")
    .on("reconciliationClaim")
    .column("source"),
  // The sales statistics' "IBAN confirmed by hand" signal ranges over it;
  // `source = "manual"` alone matches every cash payment ever.
  create("reconciliationClaim_claimedAt")
    .on("reconciliationClaim")
    .column("claimedAt"),
  // What no closing took yet, from the opening on (closing/0009).
  create("reconciliationClaim_closingId_claimedAt")
    .on("reconciliationClaim")
    .columns(["closingId", "claimedAt", "isDeleted"]),
  // What still waits for a document, from the documents moment on
  // (tax-document/0024).
  create("reconciliationClaim_taxDocumentId_claimedAt")
    .on("reconciliationClaim")
    .columns(["taxDocumentId", "claimedAt", "isDeleted"]),
  // The issuing job's trigger reads the latest change (tax-document/0008).
  create("reconciliationClaim_updatedAt")
    .on("reconciliationClaim")
    .column("updatedAt"),
]) satisfies IndexesConfig

export type ReconciliationClaimRow = InferTable<typeof reconciliationClaim>
