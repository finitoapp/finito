import { SqliteBoolean } from "@evolu/common"
import type { IndexesConfig } from "@evolu/common/local-first"
import { z } from "zod"
import { standardSchemaToZod } from "../../zod-utils.ts"
import { AccountKindSchema } from "../account/account-types.ts"
import { AccountTransactionId } from "../account-transaction/account-transaction-types.ts"
import { BillId } from "../bill/bill-types.ts"
import { DeviceId } from "../device/device-types.ts"
import { PaymentId } from "../payment/payment-types.ts"
import { RefundId } from "../refund/refund-types.ts"
import {
  DateStringSchema,
  FiatCurrencySchema,
  type InferTable,
  IntegerSchema,
  NonEmptyString255Schema,
  NonEmptyStringSchema,
  NonNegativeIntegerSchema,
  TimestampMsSchema,
} from "../shared/schema.ts"
import {
  EetAttemptId,
  EetAttemptKindSchema,
  EetAttemptOutcomeSchema,
  EetAttemptResultSchema,
  EetBase64Schema,
  EetCashRegisterIdSchema,
  EetCertificateId,
  EetDateTimeSchema,
  EetEicSchema,
  EetEnvironmentSchema,
  EetEstablishmentIdSchema,
  EetReversalId,
  EetSaleId,
  EetSequenceNumberSchema,
  EetSettingsId,
  EetTipOwnerSchema,
  EetUnsupportedReasonSchema,
  EetXmlSchema,
} from "./eet-types.ts"

export const eetSettings = {
  id: EetSettingsId,
  enabledAt: TimestampMsSchema.nullable(),
  environment: EetEnvironmentSchema.nullable(),
  establishmentId: EetEstablishmentIdSchema.nullable(),
  certificateId: EetCertificateId.nullable(),
  tipOwner: EetTipOwnerSchema.nullable(),
  /**
   * Whether the request log's owner syncs (eet/0017), for the whole account.
   * `null`, as every row written before it existed has, is off.
   */
  logSyncEnabled: standardSchemaToZod(SqliteBoolean).nullable(),
  /**
   * The day, in Prague, from whose midnight sales are reported to production
   * (eet/0018). `null` is `EET_DEFAULT_PRODUCTION_FROM`, the day EET 2.0
   * opens; an earlier day lets a merchant report as soon as EET opens sooner.
   */
  productionFrom: DateStringSchema.nullable(),
} as const

export const eetCertificate = {
  id: EetCertificateId,
  eic: EetEicSchema,
  description: NonEmptyString255Schema.nullable(),
  validFrom: TimestampMsSchema,
  validTo: TimestampMsSchema,
  certificateDer: EetBase64Schema,
  privateKeyPkcs8: EetBase64Schema,
  isTestCertificate: SqliteBoolean,
} as const

export const eetSale = {
  id: EetSaleId,
  paymentId: PaymentId,
  billId: BillId.nullable(),
  accountTransactionId: AccountTransactionId.nullable(),
  deviceId: DeviceId,
  method: AccountKindSchema,
  amount: NonNegativeIntegerSchema,
  reportedTipAmount: NonNegativeIntegerSchema.nullable(),
  currency: FiatCurrencySchema,
  environment: EetEnvironmentSchema,
  eic: EetEicSchema,
  establishmentId: EetEstablishmentIdSchema,
  cashRegisterId: EetCashRegisterIdSchema,
  sequenceNumber: EetSequenceNumberSchema,
  saleAt: EetDateTimeSchema,
  unsupportedReason: EetUnsupportedReasonSchema.nullable(),
  hadUnansweredAttempt: SqliteBoolean,
  attemptStartedAt: TimestampMsSchema.nullable(),
  lastAttemptAt: TimestampMsSchema.nullable(),
  lastAttemptResult: EetAttemptResultSchema.nullable(),
  lastErrorType: NonEmptyString255Schema.nullable(),
  lastErrorCode: IntegerSchema.nullable(),
  lastErrorMessage: NonEmptyStringSchema.nullable(),
  lastGlobalTransactionId: NonEmptyString255Schema.nullable(),
  extraFrom: NonNegativeIntegerSchema.nullable(),
  /**
   * A hint: the confirmation's `receivedAt`, written in its batch, so what
   * still waits is read by an index (eet/0029). The confirmation stays the
   * truth; a sale confirmed without the hint is only read once more.
   */
  confirmedAt: EetDateTimeSchema.nullable(),
} as const

export const eetSaleConfirmation = {
  id: EetSaleId,
  pok: NonEmptyString255Schema,
  receivedAt: EetDateTimeSchema,
  isTest: SqliteBoolean,
  warningsJson: z.string(),
  messageUuid: NonEmptyString255Schema,
  globalTransactionId: NonEmptyString255Schema.nullable(),
} as const

export const eetReversal = {
  id: EetReversalId,
  refundId: RefundId,
  saleId: EetSaleId,
  paymentId: PaymentId,
  deviceId: DeviceId,
  amount: NonNegativeIntegerSchema,
  currency: FiatCurrencySchema,
  environment: EetEnvironmentSchema,
  eic: EetEicSchema,
  establishmentId: EetEstablishmentIdSchema,
  cashRegisterId: EetCashRegisterIdSchema,
  sequenceNumber: EetSequenceNumberSchema,
  saleAt: EetDateTimeSchema,
  unsupportedReason: EetUnsupportedReasonSchema.nullable(),
  hadUnansweredAttempt: SqliteBoolean,
  attemptStartedAt: TimestampMsSchema.nullable(),
  lastAttemptAt: TimestampMsSchema.nullable(),
  lastAttemptResult: EetAttemptResultSchema.nullable(),
  lastErrorType: NonEmptyString255Schema.nullable(),
  lastErrorCode: IntegerSchema.nullable(),
  lastErrorMessage: NonEmptyStringSchema.nullable(),
  lastGlobalTransactionId: NonEmptyString255Schema.nullable(),
  /**
   * A hint: the confirmation's `receivedAt`, written in its batch, so what
   * still waits is read by an index (eet/0029). The confirmation stays the
   * truth; a reversal confirmed without the hint is only read once more.
   */
  confirmedAt: EetDateTimeSchema.nullable(),
} as const

export const eetReversalConfirmation = {
  id: EetReversalId,
  pok: NonEmptyString255Schema,
  receivedAt: EetDateTimeSchema,
  isTest: SqliteBoolean,
  warningsJson: z.string(),
  messageUuid: NonEmptyString255Schema,
  globalTransactionId: NonEmptyString255Schema.nullable(),
} as const

/**
 * One request to EET, or one attempt that failed before anything was sent
 * (eet/0017). Rows only under the account's EET log owner
 * (`eet-log-owner.ts`), and `eet-attempt-actions.ts` is the one writer. A row
 * whose `outcome` is still `null` is a request whose answer never came: the
 * app stopped while it waited.
 */
export const eetAttempt = {
  id: EetAttemptId,
  kind: EetAttemptKindSchema,
  /** A sale's or a reversal's; a reversal names its sale too. */
  saleId: EetSaleId.nullable(),
  reversalId: EetReversalId.nullable(),
  /** The payment a sale or a reversal reports, so a payment lists them all. */
  paymentId: PaymentId.nullable(),
  refundId: RefundId.nullable(),
  /** The device that sent the request, which need not be the recording one. */
  deviceId: DeviceId,
  environment: EetEnvironmentSchema,
  firstSubmission: SqliteBoolean,
  /** Minor units, negative for a reversal. */
  amount: IntegerSchema,
  currency: FiatCurrencySchema,
  /** `celk_trzba` exactly as sent, such as `-250.00`. */
  totalAmount: NonEmptyString255Schema,
  eic: EetEicSchema,
  establishmentId: EetEstablishmentIdSchema,
  /**
   * The certificate it was signed with, so a verification of one since
   * replaced is no verdict (eet/0034); `null` in rows older than the column.
   */
  certificateId: EetCertificateId.nullable(),
  cashRegisterId: EetCashRegisterIdSchema,
  sequenceNumber: EetSequenceNumberSchema,
  saleAt: EetDateTimeSchema,
  /** `uuid_zpravy`, read from the request. */
  messageUuid: NonEmptyString255Schema.nullable(),
  /** When the request left, or the attempt began when none did. */
  startedAt: TimestampMsSchema,
  finishedAt: TimestampMsSchema.nullable(),
  outcome: EetAttemptOutcomeSchema.nullable(),
  unanswered: standardSchemaToZod(SqliteBoolean).nullable(),
  errorType: NonEmptyString255Schema.nullable(),
  errorCode: IntegerSchema.nullable(),
  errorMessage: NonEmptyStringSchema.nullable(),
  globalTransactionId: NonEmptyString255Schema.nullable(),
  pok: NonEmptyString255Schema.nullable(),
  /** `dat_prij`. */
  receivedAt: EetDateTimeSchema.nullable(),
  isTest: standardSchemaToZod(SqliteBoolean).nullable(),
  warningsJson: z.string().nullable(),
  /** `null` when nothing was sent. */
  requestXml: EetXmlSchema.nullable(),
  /** `null` when nothing came back. */
  responseXml: EetXmlSchema.nullable(),
} as const

export const eetIndexes = ((create) => [
  create("eetSale_paymentId").on("eetSale").column("paymentId"),
  create("eetSale_deviceId").on("eetSale").column("deviceId"),
  create("eetSale_billId").on("eetSale").column("billId"),
  // The latest change, read after every write (`eetCreationTriggerQuery`).
  create("eetSale_updatedAt").on("eetSale").column("updatedAt"),
  // What still waits, newest first, without walking the confirmed history
  // (eet/0029).
  create("eetSale_confirmedAt_saleAt")
    .on("eetSale")
    .columns(["confirmedAt", "saleAt"]),
  // Every sale and reversal, newest first (`eetReportsPageQuery`).
  create("eetSale_saleAt").on("eetSale").column("saleAt"),
  create("eetReversal_saleAt").on("eetReversal").column("saleAt"),
  create("eetReversal_refundId").on("eetReversal").column("refundId"),
  create("eetReversal_saleId").on("eetReversal").column("saleId"),
  create("eetReversal_paymentId").on("eetReversal").column("paymentId"),
  create("eetReversal_deviceId").on("eetReversal").column("deviceId"),
  create("eetReversal_confirmedAt_saleAt")
    .on("eetReversal")
    .columns(["confirmedAt", "saleAt"]),
  create("eetAttempt_startedAt").on("eetAttempt").column("startedAt"),
  create("eetAttempt_paymentId").on("eetAttempt").column("paymentId"),
  create("eetAttempt_saleId").on("eetAttempt").column("saleId"),
  create("eetAttempt_reversalId").on("eetAttempt").column("reversalId"),
]) satisfies IndexesConfig

export type EetSettingsRow = InferTable<typeof eetSettings>
export type EetCertificateRow = InferTable<typeof eetCertificate>
export type EetSaleRow = InferTable<typeof eetSale>
export type EetSaleConfirmationRow = InferTable<typeof eetSaleConfirmation>
export type EetReversalRow = InferTable<typeof eetReversal>
export type EetAttemptRow = InferTable<typeof eetAttempt>
