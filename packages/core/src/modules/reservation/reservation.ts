import type { IndexesConfig } from "@evolu/common/local-first"

import {
  NonEmptyString255Schema,
  PositiveIntegerSchema,
  TimestampMsSchema,
} from "../shared/schema.ts"
import { TableId } from "../table/table-types.ts"
import {
  ReservationApprovalSchema,
  ReservationId,
  ReservationKindSchema,
  ReservationSourceSchema,
  ReservationVisitSchema,
} from "./reservation-types.ts"

/*
 * Rows only under the account's reservation owner (`reservation-owner.ts`),
 * and `reservation-actions.ts` is the one writer (reservation/0001). Private:
 * the owner's readonly half never leaves the account. Evolu keeps every value
 * a column ever held, a deleted row's included.
 */

/**
 * A booking or a block in one row (reservation/0002): a block leaves the
 * booking columns `null`. Approval and visit are a column each, so one device
 * seating a guest while another edits the note merge cleanly.
 */
export const reservation = {
  id: ReservationId,
  kind: ReservationKindSchema,
  /** A table of the app owner; always set on a block. */
  tableId: TableId.nullable(),
  /** Epoch ms, compared with now and cut into days on the device's clock. */
  startAt: TimestampMsSchema,
  endAt: TimestampMsSchema,
  /** The guest's name, or the block's label. */
  name: NonEmptyString255Schema,
  note: NonEmptyString255Schema.nullable(),
  // A booking's, `null` on a block:
  partySize: PositiveIntegerSchema.nullable(),
  phone: NonEmptyString255Schema.nullable(),
  email: NonEmptyString255Schema.nullable(),
  approval: ReservationApprovalSchema.nullable(),
  visit: ReservationVisitSchema.nullable(),
  /** Why it was rejected or canceled. */
  statusReason: NonEmptyString255Schema.nullable(),
  source: ReservationSourceSchema.nullable(),
} as const

/** Reservations are read by time: a day, or the ones still ahead. */
export const reservationIndexes = ((create) => [
  create("reservation_startAt").on("reservation").column("startAt"),
]) satisfies IndexesConfig
