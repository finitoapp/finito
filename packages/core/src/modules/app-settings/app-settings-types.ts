import { id } from "@evolu/common"
import { z } from "zod"
import { standardSchemaToZod } from "../../zod-utils.ts"

export const AppSettingsIdRaw = id("AppSettings")
export const AppSettingsId = standardSchemaToZod(AppSettingsIdRaw)
export type AppSettingsId = typeof AppSettingsIdRaw.Output

export const DefaultPaymentMethodSchema = z.enum([
  "cashRegister",
  "spark",
  "iban",
  "cardSwitchio",
  "qerkoTerminal",
  "qerkoPayment",
  "cashu",
  "lightningAddress",
])
export type DefaultPaymentMethod = z.output<typeof DefaultPaymentMethodSchema>

/**
 * A feature an account switches on and off. Each one is its own nullable
 * `SqliteBoolean` column of appSettings, named by its member (settings/0009).
 */
export type FeatureToggle =
  | "websiteEnabled"
  | "openingHoursEnabled"
  | "offerEnabled"
  | "receiptPrinterEnabled"
  | "reservationEnabled"
  | "taxDocumentsEnabled"

/**
 * Who types the tip (payment/0036): the customer picks one on the tip step
 * turned to them, or the staff type the total the customer says they pay and
 * the rest above the order is the tip.
 */
export const TipEntrySchema = z.enum(["customer", "staff"])
export type TipEntry = z.output<typeof TipEntrySchema>

export const TerminalHomeModeSchema = z.enum(["numpad", "pos"])
export type TerminalHomeMode = z.output<typeof TerminalHomeModeSchema>
