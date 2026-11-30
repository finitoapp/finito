import { SqliteBoolean, sqliteTrue } from "@evolu/common"
import { z } from "zod"
import { standardSchemaToZod } from "../../zod-utils.ts"
import {
  FiatCurrencySchema,
  type InferTable,
  TimestampMsSchema,
} from "../shared/schema.ts"
import { TaxRateId } from "../tax-rate/tax-rate-types.ts"
import {
  AppSettingsId,
  DefaultPaymentMethodSchema,
} from "./app-settings-types.ts"

export const appSettings = {
  id: AppSettingsId,
  onboardingCompleted: z.literal(sqliteTrue).nullable(),
  fiatCurrency: FiatCurrencySchema,
  tipsEnabled: SqliteBoolean,
  presetTipPercentagesJson: z.string(),
  presetTipFixedAmountsJson: z.string(),
  paymentMethodOrderJson: z.string(),
  defaultPaymentMethod: DefaultPaymentMethodSchema,
  /**
   * The home-screen modes on offer, as a JSON array; `null` means all of
   * them. Nullable and left out of `settingsQuery`'s filter, so rows written
   * before the column existed still count as onboarded settings.
   */
  enabledHomeModesJson: z.string().nullable(),
  /**
   * When the merchant proved the recovery phrase is written down correctly
   * (account/0007); `null` means not verified. Nullable and left out of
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
   * Whether the receipt printer's settings row is on (settings/0009);
   * `null` means off, like `websiteEnabled`. Which printer a device prints
   * on stays device state (receipt-printer/0001).
   */
  receiptPrinterEnabled: standardSchemaToZod(SqliteBoolean).nullable(),
  /**
   * Whether the reservations' tab and the reservation owner's sync are on
   * (settings/0009); `null` means off, like `websiteEnabled`.
   */
  reservationEnabled: standardSchemaToZod(SqliteBoolean).nullable(),
} as const

export type AppSettingsRow = InferTable<typeof appSettings>
