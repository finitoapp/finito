import { renameBusinessActivityErrorKeys } from "@payky/app-shared/business-activity-choice"
import {
  deleteBusinessActivity,
  renameBusinessActivity,
} from "@payky/core/modules/business-activity/business-activity-actions"
import type { BusinessActivityId } from "@payky/core/modules/business-activity/business-activity-types"
import { defaultBusinessActivityId } from "@payky/core/modules/business-activity/business-activity-utils"
import { NonEmptyString255Schema } from "@payky/core/modules/shared/schema"
import Trash from "lucide-react-native/icons/trash"
import { useState } from "react"
import { Button } from "../../../components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog.tsx"
import { Field, FieldError, FieldLabel } from "../../../components/ui/field.tsx"
import { Input } from "../../../components/ui/input.tsx"
import { useConfirmedRun } from "../../../hooks/use-confirmed-run.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"

interface EditedBusinessActivity {
  readonly id: BusinessActivityId
  readonly name: string
}

/**
 * Renames or deletes a business activity from the item's form, as
 * `CategoryEditDialog` does a category (catalog/0017): a rename to a name
 * another one spells is refused, and a delete leaves its items to the
 * default. The default is renamed here too, its row made on the first
 * rename, and never deleted.
 */
export function BusinessActivityEditDialog({
  activity,
  defaultName,
  onClose,
}: {
  /** `null` while closed. */
  readonly activity: EditedBusinessActivity | null
  /**
   * The default's name as the form shows it, which a deleted one's items
   * fall back to and a rename may not take.
   */
  readonly defaultName: string
  readonly onClose: () => void
}) {
  return (
    <Dialog
      open={activity !== null}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      {activity === null ? null : (
        <BusinessActivityEditForm
          activity={activity}
          defaultName={defaultName}
          onClose={onClose}
        />
      )}
    </Dialog>
  )
}

function BusinessActivityEditForm({
  activity,
  defaultName,
  onClose,
}: {
  readonly activity: EditedBusinessActivity
  readonly defaultName: string
  readonly onClose: () => void
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const confirmedRun = useConfirmedRun()
  const [name, setName] = useState(activity.name)
  const [invalid, setInvalid] = useState(false)
  const [pending, setPending] = useState(false)
  const isDefault = activity.id === defaultBusinessActivityId

  const save = async () => {
    const parsed = NonEmptyString255Schema.safeParse(name.trim())
    if (!parsed.success) {
      setInvalid(true)
      return
    }
    if (parsed.data === activity.name) {
      onClose()
      return
    }
    setPending(true)
    const saved = await runToast(async (run) => {
      const result = await run(
        renameBusinessActivity({
          id: activity.id,
          name: parsed.data,
          shownDefaultName: defaultName,
        })
      )
      if (!result.ok) return renameBusinessActivityErrorKeys[result.error.type]
    })
    setPending(false)
    if (saved) onClose()
  }

  const remove = async () => {
    // The confirmation is a dialog of its own, so this one closes first.
    onClose()
    await confirmedRun(
      {
        title: t("catalog.businessActivity.delete.confirm.title", {
          name: activity.name,
        }),
        description: t("catalog.businessActivity.delete.confirm.description", {
          name: activity.name,
          defaultName,
        }),
        confirmLabel: t("catalog.businessActivity.delete.confirm.confirm"),
        cancelLabel: t("catalog.businessActivity.delete.confirm.cancel"),
        variant: "destructive",
      },
      deleteBusinessActivity(activity.id)
    )
  }

  return (
    <DialogContent closeLabel={t("dialog.close")}>
      <DialogHeader>
        <DialogTitle>
          {t(
            isDefault
              ? "catalog.businessActivity.form.title.editDefault"
              : "catalog.businessActivity.form.title.edit"
          )}
        </DialogTitle>
        {isDefault ? (
          <DialogDescription>
            {t("catalog.businessActivity.form.defaultNotDeletable")}
          </DialogDescription>
        ) : null}
      </DialogHeader>
      <Field>
        <FieldLabel>{t("catalog.businessActivity.form.name.label")}</FieldLabel>
        <Input
          value={name}
          disabled={pending}
          invalid={invalid}
          autoCorrect={false}
          autoFocus
          aria-label={t("catalog.businessActivity.form.name.label")}
          placeholder={t("catalog.businessActivity.form.name.placeholder")}
          onChangeText={(next) => {
            setName(next)
            setInvalid(false)
          }}
          onSubmitEditing={() => void save()}
        />
        <FieldError>
          {invalid
            ? t("catalog.businessActivity.form.name.invalid")
            : undefined}
        </FieldError>
      </Field>
      {/* The footer stacks its actions from the bottom up: Save on top,
          Cancel under it, and the delete last, farthest from Save. */}
      <DialogFooter>
        {isDefault ? null : (
          <Button
            label={t("catalog.businessActivity.delete")}
            iconStart={Trash}
            variant="destructive"
            disabled={pending}
            onPress={() => void remove()}
          />
        )}
        <Button
          label={t("catalog.businessActivity.form.cancel")}
          variant="ghost"
          disabled={pending}
          onPress={onClose}
        />
        <Button
          label={t("catalog.businessActivity.form.save")}
          pending={pending}
          onPress={() => void save()}
        />
      </DialogFooter>
    </DialogContent>
  )
}
