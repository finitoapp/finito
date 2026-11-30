import { err, ok, type ShardOwner, sqliteTrue, type Task } from "@evolu/common"

import { defineError } from "../../error.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import { runMutationWithCompletion } from "../shared/evolu-utils.ts"
import type {
  NonEmptyString255,
  PositiveInteger,
  TimestampMs,
} from "../shared/schema.ts"
import type { TableId } from "../table/table-types.ts"
import type {
  ReservationApproval,
  ReservationId,
  ReservationSource,
  ReservationVisit,
} from "./reservation-types.ts"

/*
 * The one writer of `reservation`, always under the reservation owner each
 * action is handed (`reservation-isolation.test.ts`), never the app owner
 * (reservation/0001). The approval and the visit are written by their own
 * actions, a column each, so a save never undoes a status another device set
 * meanwhile. Nothing here refuses an overlap, a full table or a booking
 * without one: two devices offline can always sync into them, so the screens
 * warn instead (reservation/0006).
 */

const createReservationEndsBeforeStartError = defineError(
  "ReservationEndsBeforeStart"
)()
export type ReservationEndsBeforeStartError = ReturnType<
  typeof createReservationEndsBeforeStartError
>

/**
 * Creates a reservation, or rewrites the one `id` names. A new booking starts
 * approved and upcoming, as the staff entering it have taken it. A rewrite
 * never writes the kind, which is chosen once, nor the approval or the visit.
 */
export const saveReservation =
  (
    input: {
      readonly owner: ShardOwner
      /** Absent for a new reservation. */
      readonly id?: ReservationId
      readonly startAt: TimestampMs
      readonly endAt: TimestampMs
      readonly name: NonEmptyString255
      readonly note: NonEmptyString255 | null
    } & (
      | {
          readonly kind: "booking"
          readonly tableId: TableId | null
          readonly partySize: PositiveInteger
          readonly phone: NonEmptyString255 | null
          readonly email: NonEmptyString255 | null
          readonly source: ReservationSource
        }
      | { readonly kind: "block"; readonly tableId: TableId }
    )
  ): Task<ReservationId, ReservationEndsBeforeStartError, EvoluDep> =>
  async (run) => {
    if (input.endAt <= input.startAt)
      return err(createReservationEndsBeforeStartError())

    const { evolu } = run.deps
    const { owner, id } = input
    const values = {
      tableId: input.tableId,
      startAt: input.startAt,
      endAt: input.endAt,
      name: input.name,
      note: input.note,
      ...(input.kind === "booking" && {
        partySize: input.partySize,
        phone: input.phone,
        email: input.email,
        source: input.source,
      }),
    }
    const savedId = await runMutationWithCompletion((options) => {
      if (id !== undefined) {
        evolu.update("reservation", { id, ...values }, { ...options, owner })
        return id
      }
      return evolu.insert(
        "reservation",
        {
          kind: input.kind,
          ...values,
          ...(input.kind === "booking" && {
            approval: "approved",
            visit: "upcoming",
          }),
        },
        { ...options, owner }
      ).id
    })
    return ok(savedId)
  }

/** Writes the approval and its reason, `null` for none, and nothing else. */
export const setReservationApproval =
  ({
    owner,
    ...values
  }: {
    readonly owner: ShardOwner
    readonly id: ReservationId
    readonly approval: ReservationApproval
    readonly statusReason: NonEmptyString255 | null
  }): Task<void, never, EvoluDep> =>
  async (run) => {
    await runMutationWithCompletion((options) =>
      run.deps.evolu.update("reservation", values, { ...options, owner })
    )
    return ok()
  }

/** Writes the visit and nothing else. */
export const setReservationVisit =
  ({
    owner,
    ...values
  }: {
    readonly owner: ShardOwner
    readonly id: ReservationId
    readonly visit: ReservationVisit
  }): Task<void, never, EvoluDep> =>
  async (run) => {
    await runMutationWithCompletion((options) =>
      run.deps.evolu.update("reservation", values, { ...options, owner })
    )
    return ok()
  }

/** A tombstone: Evolu keeps the row's history (reservation/0001). */
export const deleteReservation =
  ({
    owner,
    id,
  }: {
    readonly owner: ShardOwner
    readonly id: ReservationId
  }): Task<void, never, EvoluDep> =>
  async (run) => {
    await runMutationWithCompletion((options) =>
      run.deps.evolu.update(
        "reservation",
        { id, isDeleted: sqliteTrue },
        { ...options, owner }
      )
    )
    return ok()
  }
