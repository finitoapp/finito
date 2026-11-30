import {
  type NonEmptyString255,
  NonEmptyString255Schema,
} from "@payky/core/modules/shared/schema"
import { useState } from "react"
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

/** What the dialog asks for; every text is already translated. */
export interface NameRequest {
  readonly title: string
  readonly label: string
  readonly placeholder: string
  readonly submitLabel: string
  /** The name the field starts with, `""` for a new one. */
  readonly initial: string
  /** Resolves `true` once saved, which closes the dialog. */
  readonly onSubmit: (name: NonEmptyString255) => Promise<boolean>
}

/**
 * Asks for one name: a new offer's, a new section's or a section's new
 * one. `null` keeps it closed.
 */
export function NameDialog({
  request,
  onClose,
}: {
  readonly request: NameRequest | null
  readonly onClose: () => void
}) {
  return (
    <Dialog
      open={request !== null}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      {request === null ? null : (
        <NameForm request={request} onClose={onClose} />
      )}
    </Dialog>
  )
}

function NameForm({
  request,
  onClose,
}: {
  readonly request: NameRequest
  readonly onClose: () => void
}) {
  const { t } = useTranslation()
  const [name, setName] = useState(request.initial)
  const [invalid, setInvalid] = useState(false)
  const [pending, setPending] = useState(false)

  const submit = async () => {
    const parsed = NonEmptyString255Schema.safeParse(name.trim())
    if (!parsed.success) {
      setInvalid(true)
      return
    }
    if (parsed.data === request.initial) {
      onClose()
      return
    }
    setPending(true)
    const saved = await request.onSubmit(parsed.data)
    setPending(false)
    if (saved) onClose()
  }

  return (
    <DialogContent closeLabel={t("dialog.close")}>
      <DialogHeader>
        <DialogTitle>{request.title}</DialogTitle>
      </DialogHeader>
      <Field>
        <FieldLabel>{request.label}</FieldLabel>
        <Input
          value={name}
          disabled={pending}
          invalid={invalid}
          autoFocus
          aria-label={request.label}
          placeholder={request.placeholder}
          onChangeText={(next) => {
            setName(next)
            setInvalid(false)
          }}
          onSubmitEditing={() => void submit()}
        />
        <FieldError>
          {invalid ? t("offers.name.invalid") : undefined}
        </FieldError>
      </Field>
      <DialogFooter>
        <Button
          label={t("offers.cancel")}
          variant="ghost"
          disabled={pending}
          onPress={onClose}
        />
        <Button
          label={request.submitLabel}
          pending={pending}
          onPress={() => void submit()}
        />
      </DialogFooter>
    </DialogContent>
  )
}
