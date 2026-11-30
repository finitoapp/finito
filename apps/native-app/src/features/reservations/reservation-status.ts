import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type {
  ReservationApproval,
  ReservationBooking,
  ReservationVisit,
} from "@payky/core/modules/reservation/reservation-types"
import type { BadgeProps } from "../../components/ui/badge.tsx"

type BadgeVariant = NonNullable<BadgeProps["variant"]>

/** A one-tap step of the day list (reservation/0003). */
export type ReservationQuickAction =
  | "approve"
  | "reject"
  | "seat"
  | "noShow"
  | "complete"

const visitActions = {
  upcoming: ["seat", "noShow"],
  seated: ["complete"],
  completed: [],
  noShow: [],
} as const satisfies Record<
  ReservationVisit,
  ReadonlyArray<ReservationQuickAction>
>

/**
 * The steps the day list offers a booking: approve or reject one waiting
 * for approval, seat an approved one or mark it a no-show, complete a
 * seated one; none once it is over, rejected or canceled.
 */
export const reservationQuickActions = (
  booking: Pick<ReservationBooking, "approval" | "visit">
): ReadonlyArray<ReservationQuickAction> =>
  booking.approval === "pending"
    ? ["approve", "reject"]
    : booking.approval === "approved"
      ? visitActions[booking.visit]
      : []

export const quickActionFaces = {
  approve: { labelKey: "reservations.action.approve", variant: "default" },
  reject: { labelKey: "reservations.action.reject", variant: "destructive" },
  seat: { labelKey: "reservations.action.seat", variant: "default" },
  noShow: { labelKey: "reservations.action.noShow", variant: "secondary" },
  complete: { labelKey: "reservations.action.complete", variant: "secondary" },
} as const satisfies Record<
  ReservationQuickAction,
  {
    readonly labelKey: TranslationKey
    readonly variant: "default" | "secondary" | "destructive"
  }
>

export const approvalBadges = {
  pending: { labelKey: "reservations.approval.pending", variant: "default" },
  approved: {
    labelKey: "reservations.approval.approved",
    variant: "secondary",
  },
  rejected: {
    labelKey: "reservations.approval.rejected",
    variant: "destructive",
  },
  canceled: {
    labelKey: "reservations.approval.canceled",
    variant: "destructive",
  },
} as const satisfies Record<
  ReservationApproval,
  { readonly labelKey: TranslationKey; readonly variant: BadgeVariant }
>

export const visitBadges = {
  upcoming: { labelKey: "reservations.visit.upcoming", variant: "outline" },
  seated: { labelKey: "reservations.visit.seated", variant: "secondary" },
  completed: { labelKey: "reservations.visit.completed", variant: "outline" },
  noShow: { labelKey: "reservations.visit.noShow", variant: "destructive" },
} as const satisfies Record<
  ReservationVisit,
  { readonly labelKey: TranslationKey; readonly variant: BadgeVariant }
>

/**
 * Where a booking stands, in one chip: its approval until it is approved,
 * then how the visit goes.
 */
export const bookingBadge = (
  booking: Pick<ReservationBooking, "approval" | "visit">
) =>
  booking.approval === "approved"
    ? visitBadges[booking.visit]
    : approvalBadges[booking.approval]
