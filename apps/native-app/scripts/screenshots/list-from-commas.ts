import { z } from "zod"

/**
 * A comma-separated list in a screenshot script's environment (the
 * scenarios, languages or devices to regenerate); blank entries are dropped.
 */
export const listFromCommas = z.string().transform((value) =>
  value
    .split(",")
    .map((name) => name.trim())
    .filter((name) => name !== "")
)
