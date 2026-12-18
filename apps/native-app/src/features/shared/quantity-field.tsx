import { unitLabel } from "@payky/app-shared/unit-labels"
import { useQuantityText } from "@payky/app-shared/use-quantity-text"
import { Text, XStack, YStack } from "tamagui"
import { FieldError } from "../../components/ui/field.tsx"
import { Input } from "../../components/ui/input.tsx"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { fontSize } from "../../theme/tokens.ts"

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
    <YStack items="flex-end" gap={4}>
      <XStack items="center" gap={8}>
        <Input
          aria-label={label}
          invalid={error !== null}
          w={96}
          text="right"
          keyboardType="decimal-pad"
          autoComplete="off"
          disabled={disabled}
          value={text}
          onChangeText={changeText}
        />
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          color="muted-foreground"
        >
          {unitLabel(unit, t)}
        </Text>
      </XStack>
      <FieldError>{error === null ? undefined : t(error)}</FieldError>
    </YStack>
  )
}
