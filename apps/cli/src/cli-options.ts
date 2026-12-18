import { TimestampMsSchema } from "@payky/core/modules/shared/schema"
import { z } from "zod"

/** A timestamp option: milliseconds, or a date string `Date.parse` reads. */
export const TimestampMsFromStringSchema = z
  .string()
  .transform((value, ctx) => {
    const trimmed = value.trim()
    const timestamp = /^\d+$/u.test(trimmed)
      ? Number(trimmed)
      : Date.parse(trimmed)
    const parsed = TimestampMsSchema.safeParse(timestamp)

    if (!parsed.success) {
      ctx.addIssue({
        code: "custom",
        message: "Expected a timestamp in milliseconds or a valid date string.",
      })
      return z.NEVER
    }

    return parsed.data
  })
