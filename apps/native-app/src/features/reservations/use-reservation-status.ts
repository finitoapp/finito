import { openBillsQuery } from "@payky/core/modules/bill/bill-queries"
import { createRandomBillId } from "@payky/core/modules/bill/bill-types"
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
import { tablesQuery } from "@payky/core/modules/table/table-queries"
import { router } from "expo-router"
import { useAtomValue } from "jotai"
import { evoluAtom } from "../../atoms/evolu.ts"
import { reservationOwnerAtom } from "../../atoms/reservation.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { usePreloadBill } from "../shared/use-preload-bill.ts"
import { seatBillParams } from "./seat-bill.ts"

/**
 * The one place the reservation screens write a booking's approval and
 * visit, the day list's quick steps and the reservation screen's status
 * alike, each under the reservation owner (reservation/0001). Seating a
 * booking at a table then opens that table's bill (reservation/0005). Each
 * resolves `true` once done (a `useRunToast` result).
 */
export function useReservationStatus() {
  const owner = useAtomValue(reservationOwnerAtom)
  const evolu = useAtomValue(evoluAtom)
  const preloadBill = usePreloadBill()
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
      if (visit !== "seated" || booking.tableId === null) return
      const [tables, openBills] = await Promise.all([
        evolu.loadQuery(tablesQuery),
        evolu.loadQuery(openBillsQuery),
      ])
      const params = seatBillParams({
        tableId: booking.tableId,
        tables,
        openBills,
        newBillId: createRandomBillId,
      })
      if (params === null) return
      preloadBill(params.billId)
      router.push({ pathname: "/bill", params })
    })

  return { setApproval, setVisit }
}
