import {
  setReservationApproval,
  setReservationVisit,
} from "@payky/core/modules/reservation/reservation-actions"
import type {
  ReservationApproval,
  ReservationBooking,
  ReservationVisit,
} from "@payky/core/modules/reservation/reservation-types"
import type { NonEmptyString255 } from "@payky/core/modules/shared/schema"
import { useAtomValue } from "jotai"
import { reservationOwnerAtom } from "../../atoms/reservation.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"

/**
 * The one place the reservation screens write a booking's approval and
 * visit, the day list's quick steps and the reservation screen's status
 * alike, each under the reservation owner (reservation/0001). Each resolves
 * `true` once written (a `useRunToast` result).
 */
export function useReservationStatus() {
  const owner = useAtomValue(reservationOwnerAtom)
  const runToast = useRunToast()

  const setApproval = (
    booking: Pick<ReservationBooking, "id">,
    approval: ReservationApproval,
    statusReason: NonEmptyString255 | null
  ) =>
    runToast(async (run) => {
      await run.ok(
        setReservationApproval({
          owner,
          id: booking.id,
          approval,
          statusReason,
        })
      )
    })

  const setVisit = (booking: ReservationBooking, visit: ReservationVisit) =>
    runToast(async (run) => {
      await run.ok(setReservationVisit({ owner, id: booking.id, visit }))
      // Both screens seat through here, so opening the booking's table's
      // bill once it is seated belongs here, after the write.
    })

  return { setApproval, setVisit }
}
