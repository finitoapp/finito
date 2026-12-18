import { unitLabel } from "@payky/app-shared/unit-labels"
import { useQuantityText } from "@payky/app-shared/use-quantity-text"
import { FieldError } from "@/components/ui/field.tsx"
import { Input } from "@/components/ui/input.tsx"
import { useLocale } from "@/hooks/use-locale.ts"
import { useTranslation } from "@/hooks/use-translation.ts"

export function QuantityField({
  label,
  quantity,
  unit,
  disabled = false,
  onChange,
}: {
  readonly label: string
  readonly quantity: number
  readonly unit: string
  readonly disabled?: boolean
  readonly onChange: (quantity: number) => void
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const { text, error, changeText } = useQuantityText({
    quantity,
    unit,
    locale,
    onChange,
  })

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        <Input
          aria-label={label}
          aria-invalid={error !== null}
          className="w-24 text-right tabular-nums"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          disabled={disabled}
          value={text}
          onChange={(event) => changeText(event.currentTarget.value)}
        />
        <span className="text-sm text-muted-foreground">
          {unitLabel(unit, t)}
        </span>
      </div>
      <FieldError>{error === null ? null : t(error)}</FieldError>
    </div>
  )
}
