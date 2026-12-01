import { ok, type SharedOwner, sqliteTrue, type Task } from "@evolu/common"
import { z } from "zod"
import type { CountryCode } from "../legal-entity/legal-entity-types.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import {
  createRowId,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import type { DateString, NonEmptyString255 } from "../shared/schema.ts"
import {
  type OpeningHoursExceptionId,
  type OpeningHoursSeasonId,
  type OpeningIntervals,
  OpeningIntervalsJson,
  type OpeningWeek,
  OpeningWeekJson,
  openingHoursId,
} from "./opening-hours-types.ts"

/*
 * The one place the opening hours tables are written
 * (`opening-hours-isolation.test.ts`), always under the opening hours owner
 * the caller hands in, never the app owner (opening-hours/0005). Its readonly
 * half reveals the whole history, so only what the site may show goes in.
 * Inputs arrive validated: the forms parse them with the schemas, so a range
 * that ends before it starts never reaches here.
 */

/** Writes the base week and the holiday country, the one `openingHours` row. */
export const saveOpeningHours =
  (input: {
    readonly owner: SharedOwner
    readonly week: OpeningWeek
    readonly publicHolidaysCountry: CountryCode | null
  }): Task<void, never, EvoluDep> =>
  async (run) => {
    await runMutationWithCompletion((options) =>
      run.deps.evolu.upsert(
        "openingHours",
        {
          id: openingHoursId,
          weekJson: z.encode(OpeningWeekJson, input.week),
          publicHolidaysCountry: input.publicHolidaysCountry,
        },
        { ...options, owner: input.owner }
      )
    )
    return ok()
  }

/** Creates a season, or rewrites the one `id` names. */
export const saveOpeningHoursSeason =
  (input: {
    readonly owner: SharedOwner
    readonly id?: OpeningHoursSeasonId
    readonly name: NonEmptyString255 | null
    readonly validFrom: DateString
    readonly validTo: DateString
    readonly week: OpeningWeek
  }): Task<OpeningHoursSeasonId, never, EvoluDep> =>
  async (run) => {
    const id = input.id ?? createRowId<"OpeningHoursSeason">()
    await runMutationWithCompletion((options) =>
      run.deps.evolu.upsert(
        "openingHoursSeason",
        {
          id,
          name: input.name,
          validFrom: input.validFrom,
          validTo: input.validTo,
          weekJson: z.encode(OpeningWeekJson, input.week),
        },
        { ...options, owner: input.owner }
      )
    )
    return ok(id)
  }

export const deleteOpeningHoursSeason =
  (input: {
    readonly owner: SharedOwner
    readonly id: OpeningHoursSeasonId
  }): Task<void, never, EvoluDep> =>
  async (run) => {
    await runMutationWithCompletion((options) =>
      run.deps.evolu.update(
        "openingHoursSeason",
        { id: input.id, isDeleted: sqliteTrue },
        { ...options, owner: input.owner }
      )
    )
    return ok()
  }

/** Creates an exception, or rewrites the one `id` names. */
export const saveOpeningHoursException =
  (input: {
    readonly owner: SharedOwner
    readonly id?: OpeningHoursExceptionId
    readonly dateFrom: DateString
    readonly dateTo: DateString
    readonly intervals: OpeningIntervals
    readonly note: NonEmptyString255 | null
  }): Task<OpeningHoursExceptionId, never, EvoluDep> =>
  async (run) => {
    const id = input.id ?? createRowId<"OpeningHoursException">()
    await runMutationWithCompletion((options) =>
      run.deps.evolu.upsert(
        "openingHoursException",
        {
          id,
          dateFrom: input.dateFrom,
          dateTo: input.dateTo,
          intervalsJson: z.encode(OpeningIntervalsJson, input.intervals),
          note: input.note,
        },
        { ...options, owner: input.owner }
      )
    )
    return ok(id)
  }

export const deleteOpeningHoursException =
  (input: {
    readonly owner: SharedOwner
    readonly id: OpeningHoursExceptionId
  }): Task<void, never, EvoluDep> =>
  async (run) => {
    await runMutationWithCompletion((options) =>
      run.deps.evolu.update(
        "openingHoursException",
        { id: input.id, isDeleted: sqliteTrue },
        { ...options, owner: input.owner }
      )
    )
    return ok()
  }
