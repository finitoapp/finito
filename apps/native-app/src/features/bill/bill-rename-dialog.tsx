import { renameBill } from "@payky/core/modules/bill/bill-actions"
import type { BillId } from "@payky/core/modules/bill/bill-types"
import { normalizeBillLabel } from "@payky/core/modules/bill/bill-utils"
import X from "lucide-react-native/icons/x"
import { useState } from "react"
import { View } from "tamagui"
import { Button } from "../../components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog.tsx"
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "../../components/ui/field.tsx"
import { Input } from "../../components/ui/input.tsx"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { shape } from "../../theme/tokens.ts"

interface BillRenameDialogProps {
  readonly billId: BillId
  /** The bill's current name, `null` while it goes by its number. */
  readonly label: string | null
  readonly displayNumber: number
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}

/**
 * Web `apps/web-app/src/features/bill/bill-rename-dialog.tsx`: names an open
 * bill (payment/0037), the field prefilled with its name and its number as
 * the placeholder; an empty name gives the number back. Saving closes at
 * once and renames behind it, a failure toasting. The form mounts only while
 * open, so every opening starts from the current name.
 */
export function BillRenameDialog({
  open,
  onOpenChange,
  ...props
}: BillRenameDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <BillRenameForm {...props} onClose={() => onOpenChange(false)} />
      ) : null}
    </Dialog>
  )
}

function BillRenameForm({
  billId,
  label,
  displayNumber,
  onClose,
}: Omit<BillRenameDialogProps, "open" | "onOpenChange"> & {
  readonly onClose: () => void
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const [value, setValue] = useState(label ?? "")

  const save = () => {
    onClose()
    if (normalizeBillLabel(value) === label) return
    void runToast(async (run) => {
      const result = await run(renameBill({ id: billId, label: value }))
      if (!result.ok) return "bill.rename.failed"
    })
  }

  return (
    <DialogContent closeLabel={t("dialog.close")}>
      <DialogHeader>
        <DialogTitle>{t("bill.rename.title")}</DialogTitle>
        <DialogDescription>{t("bill.rename.description")}</DialogDescription>
      </DialogHeader>
      <Field>
        <FieldLabel>{t("bill.rename.label")}</FieldLabel>
        <View>
          <Input
            value={value}
            maxLength={255}
            autoFocus
            pr={value === "" ? 12 : 44}
            aria-label={t("bill.rename.label")}
            placeholder={t("bill.list.label", { number: displayNumber })}
            returnKeyType="done"
            onChangeText={setValue}
            onSubmitEditing={save}
          />
          {value === "" ? null : (
            <View position="absolute" t={0} b={0} r={4} justify="center">
              <Button
                variant="ghost"
                size="icon-sm"
                rounded={shape.pill}
                iconStart={X}
                aria-label={t("bill.rename.clear")}
                onPress={() => setValue("")}
              />
            </View>
          )}
        </View>
        <FieldDescription>{t("bill.rename.hint")}</FieldDescription>
      </Field>
      {/* The footer stacks from the bottom up: Save on top, Cancel under it. */}
      <DialogFooter>
        <Button
          size="lg"
          variant="secondary"
          label={t("bill.rename.cancel")}
          onPress={onClose}
        />
        <Button size="lg" label={t("bill.rename.save")} onPress={save} />
      </DialogFooter>
    </DialogContent>
  )
}
