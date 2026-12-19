import { type Evolu as BaseEvolu, createQueryBuilder } from "@evolu/common"
import type { IndexesConfig } from "@evolu/common/local-first"
import type { Kysely } from "kysely"

import { accessControl } from "../modules/access/access.ts"
import {
  account,
  accountCardSwitchio,
  accountCashRegister,
  accountCashu,
  accountIban,
  accountIndexes,
  accountLightningAddress,
  accountQerkoPayment,
  accountQerkoTerminal,
  accountSpark,
  sparkAccountSyncPointer,
} from "../modules/account/account.ts"
import {
  accountTransaction,
  accountTransactionCashu,
  accountTransactionIban,
  accountTransactionIndexes,
  accountTransactionLightning,
  accountTransactionOnchain,
  accountTransactionPurpose,
  accountTransactionSource,
  accountTransactionSpark,
  accountTransactionSparkInvoice,
} from "../modules/account-transaction/account-transaction.ts"
import { appSettings } from "../modules/app-settings/app-settings.ts"
import { area, areaElement } from "../modules/area/area.ts"
import { bill, billIndexes } from "../modules/bill/bill.ts"
import { billLine, billLineIndexes } from "../modules/bill-line/bill-line.ts"
import { businessActivity } from "../modules/business-activity/business-activity.ts"
import { businessSiteConnection } from "../modules/business-site/business-site.ts"
import {
  cardSwitchioClosure,
  cardSwitchioClosureIndexes,
} from "../modules/card-switchio-closure/card-switchio-closure.ts"
import {
  _cashuBookingCursor,
  cashuIndexes,
  cashuOperation,
  cashuProof,
  setting,
  shardPointer,
} from "../modules/cashu/cashu.ts"
import { catalogCategory } from "../modules/catalog-category/catalog-category.ts"
import {
  catalogItem,
  catalogItemIndexes,
} from "../modules/catalog-item/catalog-item.ts"
import {
  _closingVerified,
  closing,
  closingEntry,
  closingIndexes,
  closingSettings,
} from "../modules/closing/closing.ts"
import { device, deviceIndexes } from "../modules/device/device.ts"
import { documentLink } from "../modules/document-link/document-link.ts"
import {
  eetAttempt,
  eetCertificate,
  eetIndexes,
  eetReversal,
  eetReversalConfirmation,
  eetSale,
  eetSaleConfirmation,
  eetSettings,
} from "../modules/eet/eet.ts"
import { establishment } from "../modules/establishment/establishment.ts"
import {
  fioPlugin,
  fioPluginIndexes,
  fioPluginSyncPointer,
  fioPluginToken,
} from "../modules/fio-plugin/fio-plugin.ts"
import { item, itemIndexes } from "../modules/item/item.ts"
import {
  documentImage,
  legalEntity,
  legalEntityCz,
} from "../modules/legal-entity/legal-entity.ts"
import {
  methodPolicyChange,
  methodPolicyChangeIndexes,
} from "../modules/method-policy/method-policy.ts"
import {
  monetaPlugin,
  monetaPluginIndexes,
  monetaPluginSyncPointer,
} from "../modules/moneta-plugin/moneta-plugin.ts"
import {
  numberingCode,
  numberingCodeIndexes,
  usedNumberingCode,
} from "../modules/numbering-code/numbering-code.ts"
import {
  offer,
  offerIndexes,
  offerLine,
  offerSection,
} from "../modules/offer/offer.ts"
import {
  openingHours,
  openingHoursException,
  openingHoursSeason,
} from "../modules/opening-hours/opening-hours.ts"
import {
  payment,
  paymentBtc,
  paymentBtcLightning,
  paymentBtcSpark,
  paymentCardSwitchio,
  paymentCashRegister,
  paymentCashu,
  paymentIban,
  paymentIndexes,
  paymentLightningAddress,
  paymentQerkoPayment,
  paymentQerkoTerminal,
  qerkoPaymentAttempt,
} from "../modules/payment/payment.ts"
import {
  paymentLine,
  paymentLineIndexes,
} from "../modules/payment-line/payment-line.ts"
import {
  paymentNumber,
  paymentNumberIndexes,
} from "../modules/payment-number/payment-number.ts"
import { qerkoPlugin } from "../modules/qerko-plugin/qerko-plugin.ts"
import {
  reconciliationClaim,
  reconciliationClaimIndexes,
} from "../modules/reconciliation-claim/reconciliation-claim.ts"
import {
  cardSwitchioRefundAttempt,
  qerkoTerminalRefundAttempt,
  refund,
  refundCardSwitchio,
  refundCashRegister,
  refundIndexes,
  refundLine,
  refundQerkoTerminal,
} from "../modules/refund/refund.ts"
import {
  reservation,
  reservationIndexes,
} from "../modules/reservation/reservation.ts"
import { table } from "../modules/table/table.ts"
import {
  taxDocument,
  taxDocumentIndexes,
  taxDocumentInput,
  taxDocumentNumberSeries,
  taxDocumentReservation,
} from "../modules/tax-document/tax-document.ts"
import { taxRate, taxRateIndexes } from "../modules/tax-rate/tax-rate.ts"
import {
  withdrawal,
  withdrawalCashuSend,
  withdrawalIndexes,
  withdrawalLightning,
  withdrawalLightningCashu,
  withdrawalOnchain,
} from "../modules/withdraw/withdraw.ts"

export const AppSchema = {
  accessControl,
  device,
  account,
  accountIban,
  accountSpark,
  sparkAccountSyncPointer,
  accountCashRegister,
  accountCardSwitchio,
  accountQerkoTerminal,
  accountQerkoPayment,
  accountCashu,
  accountLightningAddress,
  accountTransaction,
  accountTransactionIban,
  accountTransactionSpark,
  accountTransactionSparkInvoice,
  accountTransactionLightning,
  accountTransactionOnchain,
  accountTransactionCashu,
  accountTransactionPurpose,
  accountTransactionSource,
  catalogCategory,
  catalogItem,
  businessActivity,
  item,
  legalEntity,
  legalEntityCz,
  establishment,
  documentImage,
  methodPolicyChange,
  taxRate,
  table,
  area,
  areaElement,
  bill,
  billLine,
  payment,
  paymentCashRegister,
  paymentBtc,
  paymentBtcLightning,
  paymentBtcSpark,
  paymentIban,
  paymentCardSwitchio,
  cardSwitchioClosure,
  paymentQerkoTerminal,
  paymentQerkoPayment,
  qerkoPaymentAttempt,
  paymentCashu,
  paymentLightningAddress,
  paymentLine,
  paymentNumber,
  numberingCode,
  usedNumberingCode,
  reconciliationClaim,
  taxDocument,
  taxDocumentInput,
  taxDocumentNumberSeries,
  taxDocumentReservation,
  closing,
  closingEntry,
  closingSettings,
  appSettings,
  fioPlugin,
  fioPluginSyncPointer,
  fioPluginToken,
  monetaPlugin,
  monetaPluginSyncPointer,
  qerkoPlugin,
  eetSettings,
  eetCertificate,
  eetSale,
  eetSaleConfirmation,
  eetReversal,
  eetReversalConfirmation,
  refund,
  refundCashRegister,
  refundCardSwitchio,
  refundQerkoTerminal,
  refundLine,
  cardSwitchioRefundAttempt,
  qerkoTerminalRefundAttempt,
  withdrawal,
  withdrawalOnchain,
  withdrawalLightning,
  withdrawalLightningCashu,
  withdrawalCashuSend,
  // Under the app owner only (modules/business-site/business-site.ts).
  businessSiteConnection,
  // Linky's tables, under Linky's owners only (src/core/modules/cashu/cashu.ts).
  shardPointer,
  setting,
  cashuProof,
  cashuOperation,
  // Local-only: never synced (src/core/modules/cashu/cashu.ts).
  _cashuBookingCursor,
  // Local-only: never synced (modules/closing/closing.ts).
  _closingVerified,
  // Under the account's opening hours owner only (modules/opening-hours/opening-hours.ts).
  openingHours,
  openingHoursSeason,
  openingHoursException,
  // Under the account's offer owner only (modules/offer/offer.ts).
  offer,
  offerSection,
  offerLine,
  // Under the account's reservation owner only (modules/reservation/reservation.ts).
  reservation,
  // Under the account's EET log owner only (modules/eet/eet.ts).
  eetAttempt,
  // Under a document's link owner only, and only while it is published
  // (modules/document-link/document-link.ts).
  documentLink,
} as const

export const createQuery = createQueryBuilder(AppSchema)

/**
 * The database `createQuery` builds over, for typing a query fragment
 * (`ExpressionBuilder<AppDb, "payment">`) shared by several queries.
 */
export type AppDb =
  Parameters<Parameters<typeof createQuery>[0]>[0] extends Pick<
    Kysely<infer Db>,
    "selectFrom"
  >
    ? Db
    : never

export const createAppIndexes: IndexesConfig = (create) => [
  ...accountIndexes(create),
  ...accountTransactionIndexes(create),
  ...itemIndexes(create),
  ...catalogItemIndexes(create),
  ...taxRateIndexes(create),
  ...billIndexes(create),
  ...billLineIndexes(create),
  ...paymentIndexes(create),
  ...paymentNumberIndexes(create),
  ...cardSwitchioClosureIndexes(create),
  ...paymentLineIndexes(create),
  ...reconciliationClaimIndexes(create),
  ...taxDocumentIndexes(create),
  ...methodPolicyChangeIndexes(create),
  ...closingIndexes(create),
  ...deviceIndexes(create),
  ...numberingCodeIndexes(create),
  ...fioPluginIndexes(create),
  ...monetaPluginIndexes(create),
  ...eetIndexes(create),
  ...refundIndexes(create),
  ...withdrawalIndexes(create),
  ...cashuIndexes(create),
  ...offerIndexes(create),
  ...reservationIndexes(create),
]

export type EvoluSchema = typeof AppSchema
export type Evolu = BaseEvolu<EvoluSchema>
