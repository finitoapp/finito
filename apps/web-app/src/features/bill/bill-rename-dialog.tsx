import { renameBill } from "@payky/core/modules/bill/bill-actions"
import type { BillId } from "@payky/core/modules/bill/bill-types"
import { normalizeBillLabel } from "@payky/core/modules/bill/bill-utils"
import { X } from "lucide-react"
import { useId, useRef, useState } from "react"
import { Button } from "@/components/ui/button.tsx"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field.tsx"
import { Input } from "@/components/ui/input.tsx"
import { useRunToast } from "@/hooks/use-run-toast.ts"
import { useTranslation } from "@/hooks/use-translation.ts"

/**
 * Names an open bill, or gives it its number back when the field is left
 * empty (payment/0037). Opened from the bill's title.
 */
export function BillRenameDialog({
  billId,
  label,
  displayNumber,
  open,
  onOpenChange,
}: {
  readonly billId: BillId
  readonly label: string | null
  readonly displayNumber: number
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}) {
  const { t } = useTranslation()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("bill.rename.title")}</DialogTitle>
          <DialogDescription>{t("bill.rename.description")}</DialogDescription>
        </DialogHeader>
        {/* Mounted with the popup, so each opening starts from the bill's name. */}
        <BillRenameForm
          billId={billId}
          label={label}
          displayNumber={displayNumber}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}

function BillRenameForm({
  billId,
  label,
  displayNumber,
  onDone,
}: {
  readonly billId: BillId
  readonly label: string | null
  readonly displayNumber: number
  readonly onDone: () => void
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const inputId = useId()
  const [value, setValue] = useState(label ?? "")
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        // Closes at once: the rename only fails if the bill stopped being
        // editable meanwhile, which the toast says.
        onDone()
        if (normalizeBillLabel(value) === label) return
        void runToast(async (run) => {
          const result = await run(renameBill({ id: billId, label: value }))
          if (!result.ok) return "bill.rename.failed"
        })
      }}
    >
      <Field>
        <FieldLabel htmlFor={inputId}>{t("bill.rename.label")}</FieldLabel>
        <div className="relative">
          <Input
            ref={inputRef}
            id={inputId}
            value={value}
            maxLength={255}
            autoComplete="off"
            autoFocus
            className="pr-10"
            placeholder={t("bill.list.label", { number: displayNumber })}
            onChange={(event) => setValue(event.currentTarget.value)}
          />
          {value === "" ? null : (
            <Button
              variant="ghost"
              size="icon-xs"
              className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded-full"
              aria-label={t("bill.rename.clear")}
              onClick={() => {
                setValue("")
                inputRef.current?.focus()
              }}
            >
              <X />
            </Button>
          )}
        </div>
        <FieldDescription>{t("bill.rename.hint")}</FieldDescription>
      </Field>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>
          {t("bill.rename.cancel")}
        </DialogClose>
        <Button type="submit">{t("bill.rename.save")}</Button>
      </DialogFooter>
    </form>
  )
}
