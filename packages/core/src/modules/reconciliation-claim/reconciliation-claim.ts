import type { IndexesConfig } from "@evolu/common/local-first"

import { AccountTransactionId } from "../account-transaction/account-transaction-types.ts"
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
   * A standing document of the claimed payment (tax-document/0024): a hint
   * written with the document (`markClaimsDocumented`); the documents stay
   * the truth.
   */
  taxDocumentId: TaxDocumentId.nullable(),
  /**
   * When staff corrected a card confirmed by hand to cash (payment/0044),
   * and on which device. The claimed transaction is then the cash register's;
   * `deviceId` and `claimedAt` stay the confirmation's.
   */
  correctedToCashAt: TimestampMsSchema.nullable(),
  correctedToCashDeviceId: DeviceId.nullable(),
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
