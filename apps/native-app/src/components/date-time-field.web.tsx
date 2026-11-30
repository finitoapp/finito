import {
  DateStringSchema,
  TimeOfDaySchema,
} from "@payky/core/modules/shared/schema"
import X from "lucide-react-native/icons/x"
import { XStack } from "tamagui"
import type {
  DateFieldProps,
  PickerFieldProps,
  TimeFieldProps,
  ValueSchema,
} from "./date-time-field.tsx"
import { Button } from "./ui/button.tsx"
import { Input } from "./ui/input.tsx"

/**
 * The PWA's half of `date-time-field.tsx`: the kit's `Input` as a browser
 * `<input type="time|date">`, whose own picker and locale display the value.
 * A partly typed value reads as empty until it is whole.
 */
export function TimeField(props: TimeFieldProps) {
  return <PickerField {...props} type="time" schema={TimeOfDaySchema} />
}

export function DateField(props: DateFieldProps) {
  return <PickerField {...props} type="date" schema={DateStringSchema} />
}

function PickerField<Value extends string>({
  value,
  onChange,
  label,
  clearLabel,
  disabled = false,
  invalid = false,
  type,
  schema,
}: PickerFieldProps<Value> & {
  readonly type: "time" | "date"
  readonly schema: ValueSchema<Value>
}) {
  return (
    <XStack items="center" gap={4}>
      <Input
        flex={1}
        minW={0}
        type={type}
        value={value ?? ""}
        aria-label={label}
        disabled={disabled}
        invalid={invalid}
        onChangeText={(text) => {
          onChange(schema.safeParse(text).data ?? null)
        }}
      />
      {clearLabel === undefined || value === null || disabled ? null : (
        <Button
          size="icon"
          variant="ghost"
          aria-label={clearLabel}
          iconStart={X}
          onPress={() => onChange(null)}
        />
      )}
    </XStack>
  )
}
