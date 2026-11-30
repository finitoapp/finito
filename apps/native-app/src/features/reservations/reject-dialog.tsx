import { optionalTextCodec } from "@payky/app-shared/inline-edit-codecs"
import type { ReservationBooking } from "@payky/core/modules/reservation/reservation-types"
import { useState } from "react"
import { z } from "zod"
import { Button } from "../../components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog.tsx"
import { Field, FieldError, FieldLabel } from "../../components/ui/field.tsx"
import { Input } from "../../components/ui/input.tsx"
import { useTranslation } from "../../hooks/use-translation.ts"
import { useReservationStatus } from "./use-reservation-status.ts"

/**
 * Rejects a booking waiting for approval, asking why first: a reason the
 * staff can give the guest, or none. `null` keeps it closed.
 */
export function RejectDialog({
  booking,
  onClose,
}: {
  readonly booking: ReservationBooking | null
  readonly onClose: () => void
}) {
  return (
    <Dialog
      open={booking !== null}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      {booking === null ? null : (
        <RejectForm booking={booking} onClose={onClose} />
      )}
    </Dialog>
  )
}

function RejectForm({
  booking,
  onClose,
}: {
  readonly booking: ReservationBooking
  readonly onClose: () => void
}) {
  const { t } = useTranslation()
  const { setApproval } = useReservationStatus()
  const [reason, setReason] = useState("")
  const [pending, setPending] = useState(false)
  const parsed = z.safeDecode(optionalTextCodec, reason)

  const submit = async () => {
    if (!parsed.success) return
    setPending(true)
    const saved = await setApproval(booking, "rejected", parsed.data)
    setPending(false)
    if (saved) onClose()
  }

  return (
    <DialogContent closeLabel={t("dialog.close")}>
      <DialogHeader>
        <DialogTitle>
          {t("reservations.reject.title", { name: booking.name })}
        </DialogTitle>
      </DialogHeader>
      <Field>
        <FieldLabel>{t("reservations.reason.label")}</FieldLabel>
        <Input
          value={reason}
          disabled={pending}
          invalid={!parsed.success}
          aria-label={t("reservations.reason.label")}
          placeholder={t("reservations.reason.placeholder")}
          onChangeText={setReason}
          onSubmitEditing={() => void submit()}
        />
        <FieldError>
          {parsed.success ? undefined : t("reservations.tooLong")}
        </FieldError>
      </Field>
      <DialogFooter>
        <Button
          label={t("reservations.back")}
          variant="ghost"
          disabled={pending}
          onPress={onClose}
        />
        <Button
          label={t("reservations.action.reject")}
          variant="destructive"
          pending={pending}
          disabled={!parsed.success}
          onPress={() => void submit()}
        />
      </DialogFooter>
    </DialogContent>
  )
}
