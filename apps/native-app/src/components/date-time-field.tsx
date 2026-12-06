import { formatDate } from "@payky/app-shared/format-date"
import {
  type DateString,
  DateStringSchema,
  type TimeOfDay,
  TimeOfDaySchema,
} from "@payky/core/modules/shared/schema"
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker"
import { format, parse, parseISO } from "date-fns"
import X from "lucide-react-native/icons/x"
import { Text, View, XStack } from "tamagui"
import { useLocale } from "../hooks/use-translation.ts"
import { control, fontSize, shape } from "../theme/tokens.ts"
import { Button } from "./ui/button.tsx"
import {
  type PressFillColors,
  pressFillClause,
  useFastTransition,
} from "./ui/press-fill.tsx"

/**
 * A time or a date picked from Android's own dialog
 * (`DateTimePickerAndroid`, 24-hour), in a field that looks like the kit's
 * `Input`: a 12-round filled control `control.md` high, `destructive-tint` when
 * `invalid`. Not a kit file, as web has no counterpart to mirror; the PWA
 * draws a browser `<input type="time|date">` instead
 * (`date-time-field.web.tsx`). Import it without the extension, so Metro
 * picks the platform's file.
 */
export interface PickerFieldProps<Value extends string> {
  readonly value: Value | null
  readonly onChange: (value: Value | null) => void
  /** Already translated: the field's accessible name and, while empty, its placeholder. */
  readonly label: string
  /** Already translated: when given, a clear button with this name empties a set field. */
  readonly clearLabel?: string
  readonly disabled?: boolean
  readonly invalid?: boolean
}

export type TimeFieldProps = PickerFieldProps<TimeOfDay>
export type DateFieldProps = PickerFieldProps<DateString>

/** What both platforms read of a value's zod schema (a branded one types no narrower). */
export interface ValueSchema<Value extends string> {
  readonly safeParse: (text: string) => { readonly data?: Value }
}

/** `HH:MM`, as typed: the dialog's 24-hour clock. */
export function TimeField(props: TimeFieldProps) {
  return (
    <PickerField
      {...props}
      mode="time"
      pattern="HH:mm"
      schema={TimeOfDaySchema}
      display={props.value}
    />
  )
}

/** The date in the device's locale (`formatDate`), stored as `yyyy-MM-dd`. */
export function DateField(props: DateFieldProps) {
  const locale = useLocale()
  return (
    <PickerField
      {...props}
      mode="date"
      pattern="yyyy-MM-dd"
      schema={DateStringSchema}
      display={
        props.value === null ? null : formatDate(parseISO(props.value), locale)
      }
    />
  )
}

const fieldFill = {
  rest: "input-bg",
  pressed: "neutral-soft",
} as const satisfies PressFillColors

function PickerField<Value extends string>({
  value,
  onChange,
  label,
  clearLabel,
  disabled = false,
  invalid = false,
  mode,
  pattern,
  schema,
  display,
}: PickerFieldProps<Value> & {
  readonly mode: "time" | "date"
  /** The date-fns pattern of `Value`. */
  readonly pattern: string
  /** `Value`'s zod schema. */
  readonly schema: ValueSchema<Value>
  readonly display: string | null
}) {
  const transition = useFastTransition()
  const open = () =>
    DateTimePickerAndroid.open({
      mode,
      is24Hour: true,
      value: value === null ? new Date() : parse(value, pattern, new Date()),
      onChange: (event, date) => {
        // A dismissed dialog leaves the field as it was.
        if (event.type !== "set" || date === undefined) return
        const picked = schema.safeParse(format(date, pattern)).data
        if (picked !== undefined) onChange(picked)
      },
    })
  return (
    <XStack items="center" gap={4}>
      <View
        flex={1}
        minW={0}
        minH={control.md}
        justify="center"
        rounded={shape.control}
        pl={12}
        pr={12}
        py={10}
        bg={
          disabled
            ? "input-disabled"
            : invalid
              ? "destructive-tint"
              : pressFillClause(fieldFill)
        }
        transition={transition}
        opacity={disabled ? 0.5 : 1}
        cursor="web:pointer"
        role="button"
        aria-label={display === null ? label : `${label}: ${display}`}
        aria-disabled={disabled}
        testID={label}
        onPress={disabled ? undefined : open}
      >
        <Text
          numberOfLines={1}
          fontSize={fontSize.base}
          lineHeight={fontSize.base}
          color={display === null ? "foreground-40" : "color"}
        >
          {display ?? label}
        </Text>
      </View>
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
