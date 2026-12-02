import { type SqliteBoolean, sqliteFalse } from "@evolu/common"
import { z } from "zod"

import { jsonCodec } from "../../zod-utils.ts"
import { type TipEntry, TipEntrySchema } from "./app-settings-types.ts"

export const maxTipPresetCount = 4

export const defaultTipPercentages = [5, 10, 15] as const
export const defaultTipFixedAmounts = [] as const

const hasUniqueValues = (values: ReadonlyArray<number>): boolean =>
  new Set(values).size === values.length

export const TipPercentagesSchema = z
  .array(z.number().int().min(1).max(100))
  .max(maxTipPresetCount)
  .refine(hasUniqueValues, "Tip percentages must be unique.")
  .readonly()
export type TipPercentages = z.output<typeof TipPercentagesSchema>

export const TipFixedAmountsSchema = z
  .array(z.number().int().positive())
  .max(maxTipPresetCount)
  .refine(hasUniqueValues, "Tip fixed amounts must be unique.")
  .readonly()
export type TipFixedAmounts = z.output<typeof TipFixedAmountsSchema>

const TipPercentagesJson = jsonCodec(TipPercentagesSchema)
const TipFixedAmountsJson = jsonCodec(TipFixedAmountsSchema)

const parseTipPreset = <Value>(
  value: string | null | undefined,
  codec: z.ZodType<Value, string>,
  fallback: Value
): Value => {
  if (value === null || value === undefined) return fallback

  const parsed = z.safeDecode(codec, value)
  return parsed.success ? parsed.data : fallback
}

export const parseTipPercentages = (
  value: string | null | undefined
): TipPercentages =>
  parseTipPreset(value, TipPercentagesJson, defaultTipPercentages)

export const parseTipFixedAmounts = (
  value: string | null | undefined
): TipFixedAmounts =>
  parseTipPreset(value, TipFixedAmountsJson, defaultTipFixedAmounts)

export const stringifyTipPercentages = (
  values: ReadonlyArray<number>
): string => z.encode(TipPercentagesJson, values)

export const stringifyTipFixedAmounts = (
  values: ReadonlyArray<number>
): string => z.encode(TipFixedAmountsJson, values)

/**
 * The shares of the order, in percent, the staff can have a tip confirmed
 * above (payment/0036); `0` is never.
 */
export const tipConfirmAbovePercentOptions = [20, 30, 50, 0] as const

export const defaultTipConfirmAbovePercent = 30

/** How the staff type a tip, with the defaults filled in for `null`. */
export interface TipEntrySettings {
  readonly entry: TipEntry
  readonly roundUpEnabled: boolean
  /** `0` means a tip is never confirmed. */
  readonly confirmAbovePercent: number
}

/**
 * Reads the tip entry columns (payment/0036). A column still `null` takes
 * its default, and so does an entry another build of the app wrote, which
 * the query does not check.
 */
export const readTipEntrySettings = (settings: {
  readonly tipEntry: string | null
  readonly tipRoundUpEnabled: SqliteBoolean | null
  readonly tipConfirmAbovePercent: number | null
}): TipEntrySettings => {
  const entry = TipEntrySchema.safeParse(settings.tipEntry)
  return {
    entry: entry.success ? entry.data : "customer",
    roundUpEnabled: settings.tipRoundUpEnabled !== sqliteFalse,
    confirmAbovePercent:
      settings.tipConfirmAbovePercent ?? defaultTipConfirmAbovePercent,
  }
}
