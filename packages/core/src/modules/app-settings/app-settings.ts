import { SqliteBoolean, sqliteTrue } from "@evolu/common"
import { z } from "zod"
import { standardSchemaToZod } from "../../zod-utils.ts"
import {
  FiatCurrencySchema,
  type InferTable,
  NonNegativeIntegerSchema,
  TimestampMsSchema,
} from "../shared/schema.ts"
import { TaxRateId } from "../tax-rate/tax-rate-types.ts"
import {
  AppSettingsId,
  DefaultPaymentMethodSchema,
  DocumentFooterSchema,
  TipEntrySchema,
} from "./app-settings-types.ts"

export const appSettings = {
  id: AppSettingsId,
  onboardingCompleted: z.literal(sqliteTrue).nullable(),
  fiatCurrency: FiatCurrencySchema,
  tipsEnabled: SqliteBoolean,
  presetTipPercentagesJson: z.string(),
  presetTipFixedAmountsJson: z.string(),
  /**
   * Who types the tip (payment/0036); `null` means the customer, as every
   * account did before the column existed. Nullable and left out of
   * `settingsQuery`'s filter like `enabledHomeModesJson`. Read it through
   * `readTipEntrySettings`, which also refuses a value another build wrote.
   */
  tipEntry: TipEntrySchema.nullable(),
  /**
   * Whether the staff's total offers rounded totals to tap (payment/0036);
   * `null` means on.
   */
  tipRoundUpEnabled: standardSchemaToZod(SqliteBoolean).nullable(),
  /**
   * Above what share of the order, in percent, a tip the staff typed is
   * confirmed before it is charged (payment/0036); `0` means never and
   * `null` the default, `defaultTipConfirmAbovePercent`.
   */
  tipConfirmAbovePercent: NonNegativeIntegerSchema.nullable(),
  paymentMethodOrderJson: z.string(),
  defaultPaymentMethod: DefaultPaymentMethodSchema,
  /**
   * The home-screen modes on offer, as a JSON array; `null` means all of
   * them. Nullable and left out of `settingsQuery`'s filter, so rows written
   * before the column existed still count as onboarded settings.
   */
  enabledHomeModesJson: z.string().nullable(),
  /**
   * When the recovery phrase was backed up: saved by a password manager or
   * proved to be written down correctly (account/0015); `null` means it was
   * not. Nullable and left out of
   * `settingsQuery`'s filter like `enabledHomeModesJson`. It lives on the
   * account, so verifying on one device clears the reminder on all of them.
   * Carries a timestamp only, never the phrase or any word of it.
   */
  recoveryPhraseVerifiedAt: TimestampMsSchema.nullable(),
  /**
   * The tax rate a VAT payer's keypad amount is sold at, which the Qerko
   * receipt of a payment without a bill reports (qerko/0014); `null` means
   * none is set and such a receipt carries no VAT lines. Nullable and left
   * out of `settingsQuery`'s filter like `enabledHomeModesJson`.
   */
  keypadTaxRateId: TaxRateId.nullable(),
  /**
   * Whether the business site's tab and its sync are on (settings/0009);
   * `null` means off. Nullable and left out of `settingsQuery`'s filter like
   * `enabledHomeModesJson`. One column per feature, so an older version,
   * which does not know the column, never writes it.
   */
  websiteEnabled: standardSchemaToZod(SqliteBoolean).nullable(),
  /**
   * Whether opening hours' settings row and their owner's sync are on
   * (settings/0009); `null` means off. Nullable and left out of
   * `settingsQuery`'s filter like `websiteEnabled`.
   */
  openingHoursEnabled: standardSchemaToZod(SqliteBoolean).nullable(),
  /**
   * Whether the offers' tab and the offer owner's sync are on
   * (settings/0009); `null` means off, like `websiteEnabled`.
   */
  offerEnabled: standardSchemaToZod(SqliteBoolean).nullable(),
  /**
   * The receipt printer's switch while it was an experimental feature
   * (settings/0009). Nothing reads it (receipt-printer/0006).
   */
  receiptPrinterEnabled: standardSchemaToZod(SqliteBoolean).nullable(),
  /**
   * Whether the reservations' tab and the reservation owner's sync are on
   * (settings/0009); `null` means off, like `websiteEnabled`.
   */
  reservationEnabled: standardSchemaToZod(SqliteBoolean).nullable(),
  /**
   * Whether catalog items carry a business activity and the accountant's
   * export splits documents by it (catalog/0017, settings/0009); `null`
   * means off, like `websiteEnabled`.
   */
  businessActivitiesEnabled: standardSchemaToZod(SqliteBoolean).nullable(),
  taxDocumentsEnabled: standardSchemaToZod(SqliteBoolean).nullable(),
  /**
   * The text printed at the end of every document (tax-document/0025);
   * `null` means none. Nullable and left out of `settingsQuery`'s filter
   * like `enabledHomeModesJson`.
   */
  documentFooter: DocumentFooterSchema.nullable(),
  /**
   * Whether a document shows its EET POK (tax-document/0036), read whenever
   * the document is drawn; `null` means it does not. Nullable and left out
   * of `settingsQuery`'s filter like `documentFooter`.
   */
  documentShowsEetCode: standardSchemaToZod(SqliteBoolean).nullable(),
  /**
   * The hour the business day ends at (settings/0014), which Activity's
   * sales and the statistics go by; `null` means midnight. Nullable and left
   * out of `settingsQuery`'s filter like `documentFooter`. Read it through
   * `getDayEndHour`, which refuses an hour another build wrote.
   */
  dayEndHour: NonNegativeIntegerSchema.nullable(),
} as const

export type AppSettingsRow = InferTable<typeof appSettings>
