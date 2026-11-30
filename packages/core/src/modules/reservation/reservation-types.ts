import { id } from "@evolu/common"
import { z } from "zod"
import { standardSchemaToZod } from "../../zod-utils.ts"
import {
  NonEmptyString255Schema,
  PositiveIntegerSchema,
  TimestampMsSchema,
} from "../shared/schema.ts"
import { TableId } from "../table/table-types.ts"

export const ReservationIdRaw = id("Reservation")
export const ReservationId = standardSchemaToZod(ReservationIdRaw)
export type ReservationId = typeof ReservationIdRaw.Output

/**
 * A `booking` is a guest's, a `block` holds a table without one, such as for
 * an event. Chosen once, when the reservation is created (reservation/0002).
 */
export const ReservationKindSchema = z.enum(["booking", "block"])
export type ReservationKind = z.output<typeof ReservationKindSchema>

/**
 * Whether the business takes a booking. `canceled` is the guest calling off
 * one already approved, kept apart from `rejected` so the history tells them
 * apart.
 */
export const ReservationApprovalSchema = z.enum([
  "pending",
  "approved",
  "rejected",
  "canceled",
])
export type ReservationApproval = z.output<typeof ReservationApprovalSchema>

/** How the visit went, tracked apart from the approval (reservation/0002). */
export const ReservationVisitSchema = z.enum([
  "upcoming",
  "seated",
  "completed",
  "noShow",
])
export type ReservationVisit = z.output<typeof ReservationVisitSchema>

/**
 * How a booking came in. Nothing writes `web` yet: it is here so this version
 * reads the rows a later online booking writes.
 */
export const ReservationSourceSchema = z.enum(["manual", "phone", "web"])
export type ReservationSource = z.output<typeof ReservationSourceSchema>

const reservationColumns = {
  id: ReservationId,
  startAt: TimestampMsSchema,
  endAt: TimestampMsSchema,
  /** The guest's name, or the block's label. */
  name: NonEmptyString255Schema,
  note: NonEmptyString255Schema.nullable(),
}

/**
 * A reservation row as the screens read it (`decodeReservation`): a booking
 * with every booking column set, or a block, which always has a table.
 */
export const ReservationSchema = z
  .discriminatedUnion("kind", [
    z.object({
      ...reservationColumns,
      kind: z.literal("booking"),
      tableId: TableId.nullable(),
      partySize: PositiveIntegerSchema,
      phone: NonEmptyString255Schema.nullable(),
      email: NonEmptyString255Schema.nullable(),
      approval: ReservationApprovalSchema,
      visit: ReservationVisitSchema,
      /** Why it was rejected or canceled. */
      statusReason: NonEmptyString255Schema.nullable(),
      source: ReservationSourceSchema,
    }),
    z.object({
      ...reservationColumns,
      kind: z.literal("block"),
      tableId: TableId,
    }),
  ])
  .readonly()
export type Reservation = z.output<typeof ReservationSchema>
export type ReservationBooking = Extract<Reservation, { kind: "booking" }>
export type ReservationBlock = Extract<Reservation, { kind: "block" }>
