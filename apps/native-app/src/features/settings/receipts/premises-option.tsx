import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldTitle,
} from "../../../components/ui/field.tsx"
import { RadioGroupItem } from "../../../components/ui/radio-group.tsx"
import type { PremisesChoice } from "./receipts-utils.ts"

/** One premises to pick, in the wizard and on the premises' screen alike. */
export function PremisesOption({
  value,
  title,
  description,
}: {
  readonly value: PremisesChoice
  readonly title: string
  readonly description: string | null
}) {
  return (
    <FieldLabel>
      <Field orientation="horizontal" gap={12}>
        <FieldContent>
          <FieldTitle>{title}</FieldTitle>
          {description === null ? null : (
            <FieldDescription>{description}</FieldDescription>
          )}
        </FieldContent>
        <RadioGroupItem value={value} />
      </Field>
    </FieldLabel>
  )
}
