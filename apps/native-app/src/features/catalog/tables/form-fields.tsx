import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { optionalIdCodec } from "@payky/app-shared/inline-edit-codecs"
import { numberFormat } from "@payky/app-shared/number-format"
import { PLAN_CELL_CM } from "@payky/core/modules/area/area-plan-utils"
import type { AreaId } from "@payky/core/modules/area/area-types"
import {
  type NonEmptyString255,
  PositiveInteger,
} from "@payky/core/modules/shared/schema"
import {
  type TableShape,
  TableShapeSchema,
} from "@payky/core/modules/table/table-types"
import Minus from "lucide-react-native/icons/minus"
import Plus from "lucide-react-native/icons/plus"
import { Text, XStack, YStack } from "tamagui"
import { z } from "zod"
import { Button } from "../../../components/ui/button.tsx"
import { Field, FieldLabel, FieldTitle } from "../../../components/ui/field.tsx"
import {
  RadioGroup,
  RadioGroupItem,
} from "../../../components/ui/radio-group.tsx"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../components/ui/select.tsx"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../../theme/tokens.ts"
import { TableShapeDrawing } from "./plan-drawing.tsx"

const areaCodec = optionalIdCodec<AreaId>()

/** A table's area, or none (catalog/0013), from the areas in their order. */
export function AreaSelect({
  areas,
  value,
  disabled,
  onChange,
}: {
  readonly areas: ReadonlyArray<{
    readonly id: AreaId
    readonly name: NonEmptyString255
  }>
  readonly value: AreaId | null
  readonly disabled?: boolean
  readonly onChange: (areaId: AreaId | null) => void
}) {
  const { t } = useTranslation()
  const label = t("catalog.tables.form.area.label")
  const options = [
    {
      value: z.encode(areaCodec, null),
      title: t("catalog.tables.form.area.none"),
    },
    ...areas.map((area) => ({ value: area.id, title: area.name })),
  ]
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <Select
        value={z.encode(areaCodec, value)}
        disabled={disabled}
        onValueChange={(next) =>
          onChange(z.safeDecode(areaCodec, next).data ?? null)
        }
        items={Object.fromEntries(
          options.map((option) => [option.value, option.title])
        )}
      >
        <SelectTrigger fullWidth aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent title={label}>
          <SelectGroup>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.title}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  )
}

/** A bigger table would draw too small to tell its shape in a card. */
const MAX_DRAWN_SEATS = 12

export const tableShapeNames = {
  square: "catalog.tables.form.shape.square",
  round: "catalog.tables.form.shape.round",
  rect: "catalog.tables.form.shape.rect",
} as const satisfies Record<TableShape, TranslationKey>

/**
 * A table's shape as three choice cards side by side, each drawing the
 * table with the chairs its seat count gives it (four while it has none, at
 * most `MAX_DRAWN_SEATS`), as its area's plan draws it (catalog/0014); a
 * null shape is square.
 */
export function TableShapeChoice({
  value,
  seatCount,
  disabled,
  onChange,
}: {
  readonly value: TableShape | null
  readonly seatCount: number | null
  readonly disabled?: boolean
  readonly onChange: (shape: TableShape) => void
}) {
  const { t } = useTranslation()
  const label = t("catalog.tables.form.shape.label")
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <RadioGroup<TableShape>
        aria-label={label}
        value={value ?? "square"}
        disabled={disabled}
        onValueChange={onChange}
      >
        <XStack gap={8} items="stretch">
          {TableShapeSchema.options.map((shape) => (
            <YStack key={shape} flex={1} flexBasis={0}>
              <FieldLabel>
                <Field items="center" gap={8} grow={1}>
                  <TableShapeDrawing
                    shape={shape}
                    seatCount={
                      seatCount === null
                        ? 4
                        : Math.min(seatCount, MAX_DRAWN_SEATS)
                    }
                  />
                  <FieldTitle text="center">
                    {t(tableShapeNames[shape])}
                  </FieldTitle>
                  <RadioGroupItem value={shape} />
                </Field>
              </FieldLabel>
            </YStack>
          ))}
        </XStack>
      </RadioGroup>
    </Field>
  )
}

/**
 * Plan cells as metres, written as the device's locale writes numbers
 * ("10,5"), for the settings and the plan editor alike.
 */
export function useMetres(): (cells: number) => string {
  const format = numberFormat(useLocale(), { maximumFractionDigits: 1 })
  return (cells) => format.format((cells * PLAN_CELL_CM) / 100)
}

/** The smallest and largest room the steppers give, in plan cells (1 m and 50 m). */
const MIN_ROOM_CELLS = 2
const MAX_ROOM_CELLS = 100

/**
 * The width and depth of an area's room in metres, each stepped by half a
 * metre, one plan cell (catalog/0014).
 */
export function RoomSizeFields({
  planWidth,
  planHeight,
  onChange,
}: {
  readonly planWidth: PositiveInteger
  readonly planHeight: PositiveInteger
  readonly onChange: (size: {
    readonly planWidth: PositiveInteger
    readonly planHeight: PositiveInteger
  }) => void
}) {
  return (
    <YStack gap={12}>
      <SizeStepper
        labelKey="catalog.areas.form.width.label"
        lessKey="catalog.areas.form.width.decrease"
        moreKey="catalog.areas.form.width.increase"
        cells={planWidth}
        onStep={(by) =>
          onChange({ planWidth: PositiveInteger(planWidth + by), planHeight })
        }
      />
      <SizeStepper
        labelKey="catalog.areas.form.depth.label"
        lessKey="catalog.areas.form.depth.decrease"
        moreKey="catalog.areas.form.depth.increase"
        cells={planHeight}
        onStep={(by) =>
          onChange({ planWidth, planHeight: PositiveInteger(planHeight + by) })
        }
      />
    </YStack>
  )
}

/** A room's side in metres between a minus and a plus. */
function SizeStepper({
  labelKey,
  lessKey,
  moreKey,
  cells,
  onStep,
}: {
  readonly labelKey: TranslationKey
  readonly lessKey: TranslationKey
  readonly moreKey: TranslationKey
  readonly cells: number
  readonly onStep: (by: 1 | -1) => void
}) {
  const { t } = useTranslation()
  const metres = useMetres()
  return (
    <XStack items="center" gap={8}>
      <FieldTitle flex={1}>{t(labelKey)}</FieldTitle>
      <Button
        variant="secondary"
        size="icon"
        iconStart={Minus}
        aria-label={t(lessKey)}
        disabled={cells <= MIN_ROOM_CELLS}
        onPress={() => onStep(-1)}
      />
      <Text
        minW={64}
        text="center"
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={fontWeight.semibold}
        fontVariant={["tabular-nums"]}
      >
        {t("catalog.tablePlan.metres", {
          value: metres(cells),
        })}
      </Text>
      <Button
        variant="secondary"
        size="icon"
        iconStart={Plus}
        aria-label={t(moreKey)}
        disabled={cells >= MAX_ROOM_CELLS}
        onPress={() => onStep(1)}
      />
    </XStack>
  )
}
