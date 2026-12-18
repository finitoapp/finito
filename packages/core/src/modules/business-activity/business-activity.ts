import { type InferTable, NonEmptyString255Schema } from "../shared/schema.ts"
import { BusinessActivityId } from "./business-activity-types.ts"

/**
 * A business activity (cs *činnost*) the accountant splits the takings by
 * (catalog/0017). The default one has a fixed id, `defaultBusinessActivityId`,
 * and its row exists only once someone names it.
 */
export const businessActivity = {
  id: BusinessActivityId,
  name: NonEmptyString255Schema,
} as const

export type BusinessActivity = typeof businessActivity
export type BusinessActivityRow = InferTable<typeof businessActivity>
