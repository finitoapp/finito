import type { InferRow } from "@evolu/common"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { requiredTextCodec } from "@payky/app-shared/inline-edit-codecs"
import { deleteArea, updateArea } from "@payky/core/modules/area/area-actions"
import {
  areaByIdQuery,
  areaElementsQuery,
} from "@payky/core/modules/area/area-queries"
import { AreaId } from "@payky/core/modules/area/area-types"
import type {
  NonEmptyString255,
  PositiveInteger,
} from "@payky/core/modules/shared/schema"
import { tablesByAreaIdQuery } from "@payky/core/modules/table/table-queries"
import { router, useLocalSearchParams } from "expo-router"
import MapIcon from "lucide-react-native/icons/map"
import Trash from "lucide-react-native/icons/trash"
import { useRef, useState } from "react"
import { Text, XStack, YStack } from "tamagui"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { InlineEditField } from "../../../components/inline-edit-field.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import { useConfirmedRun } from "../../../hooks/use-confirmed-run.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../../theme/tokens.ts"
import { CatalogFormEmptyState } from "../catalog-form-empty-state.tsx"
import { RoomSizeFields, useMetres } from "./form-fields.tsx"
import { AreaPlanPreview } from "./plan-drawing.tsx"

/**
 * One area (catalog/0013, catalog/0014): its name and room, each saved as
 * changed, its plan drawn small with how many tables and seats it holds and
 * the way to the editor, and Delete, which keeps its tables.
 */
export function EditAreaPage() {
  const { areaId } = useLocalSearchParams<{ areaId: string }>()
  const parsedId = AreaId.safeParse(areaId)

  if (!parsedId.success) {
    return (
      <CatalogFormEmptyState
        titleKey="catalog.areas.form.title.edit"
        messageKey="catalog.areas.form.invalidId"
      />
    )
  }
  return <EditAreaLoader id={parsedId.data} />
}

function EditAreaLoader({ id }: { readonly id: AreaId }) {
  usePreloadEvoluQueries([
    areaByIdQuery(id),
    tablesByAreaIdQuery(id),
    areaElementsQuery(id),
  ])
  const [area] = useEvoluQuery(areaByIdQuery(id)).data
  if (area === undefined) {
    return (
      <CatalogFormEmptyState
        titleKey="catalog.areas.form.title.edit"
        messageKey="catalog.areas.form.notFound"
      />
    )
  }
  return <EditAreaForm area={area} />
}

type RoomSide = "planWidth" | "planHeight"

function EditAreaForm({
  area,
}: {
  readonly area: InferRow<ReturnType<typeof areaByIdQuery>>
}) {
  const { t } = useTranslation()
  const metres = useMetres()
  const runToast = useRunToast()
  const confirmedRun = useConfirmedRun()
  const tables = useEvoluQuery(tablesByAreaIdQuery(area.id)).data
  const elements = useEvoluQuery(areaElementsQuery(area.id)).data
  // A side being saved shows as stepped until Evolu has it, so a fast second
  // tap steps from the first; otherwise the stored size, which the plan
  // editor's Room size or another device may change meanwhile.
  const [saving, setSaving] = useState<
    Partial<
      Record<
        RoomSide,
        { readonly value: PositiveInteger; readonly seq: number }
      >
    >
  >({})
  const saveCount = useRef(0)
  const size = {
    planWidth: saving.planWidth?.value ?? area.planWidth,
    planHeight: saving.planHeight?.value ?? area.planHeight,
  }

  const saveArea = (values: {
    readonly name?: NonEmptyString255
    readonly planWidth?: PositiveInteger
    readonly planHeight?: PositiveInteger
  }) =>
    runToast(async (run) => {
      await run.ok(updateArea({ id: area.id, ...values }))
    })

  // Writes the one side stepped, never the other from what this screen last
  // showed of it.
  const saveSide = async (side: RoomSide, value: PositiveInteger) => {
    saveCount.current += 1
    const seq = saveCount.current
    setSaving((current) => ({ ...current, [side]: { value, seq } }))
    await saveArea(
      side === "planWidth" ? { planWidth: value } : { planHeight: value }
    )
    // A later tap's save, still on its way, keeps showing its own value.
    setSaving((current) =>
      current[side]?.seq === seq ? { ...current, [side]: undefined } : current
    )
  }

  const remove = async () => {
    const deleted = await confirmedRun(
      {
        title: t("catalog.areas.delete.confirm.title", { name: area.name }),
        description: t("catalog.areas.delete.confirm.description"),
        confirmLabel: t("catalog.areas.delete.confirm.confirm"),
        cancelLabel: t("catalog.areas.delete.confirm.cancel"),
        variant: "destructive",
      },
      deleteArea(area.id)
    )
    if (deleted) router.back()
  }

  const seats = tables.reduce((sum, table) => sum + (table.seatCount ?? 0), 0)

  return (
    <Screen>
      <FadeHeader title={area.name} />
      <Section title={t("catalog.areas.form.card.title")}>
        <Card>
          <CardContent>
            <InlineEditField
              label={t("catalog.areas.form.name.label")}
              placeholder={t("catalog.areas.form.name.placeholder")}
              defaultValue={area.name}
              codec={requiredTextCodec}
              errorKey="catalog.areas.form.name.invalid"
              onSave={(name) => saveArea({ name })}
            />
          </CardContent>
        </Card>
      </Section>
      <Section
        title={t("catalog.areas.form.room.title")}
        footnote={t("catalog.areas.form.room.description")}
      >
        <Card>
          <CardContent>
            <RoomSizeFields
              {...size}
              onChange={(next) => {
                if (next.planWidth !== size.planWidth)
                  void saveSide("planWidth", next.planWidth)
                if (next.planHeight !== size.planHeight)
                  void saveSide("planHeight", next.planHeight)
              }}
            />
          </CardContent>
        </Card>
      </Section>
      <Section title={t("catalog.areas.plan.title")}>
        <Card>
          <CardContent gap={16}>
            <AreaPlanPreview area={size} tables={tables} elements={elements} />
            <XStack gap={8}>
              <AreaStat
                value={String(tables.length)}
                labelKey="catalog.areas.stats.tables"
              />
              <AreaStat
                value={String(seats)}
                labelKey="catalog.areas.stats.seats"
              />
              <AreaStat
                value={t("catalog.tablePlan.size", {
                  w: metres(size.planWidth),
                  h: metres(size.planHeight),
                })}
                labelKey="catalog.areas.stats.room"
              />
            </XStack>
            <Button
              variant="secondary"
              iconStart={MapIcon}
              label={t("catalog.areas.plan.edit")}
              onPress={() => router.push(`/settings/tables/plan/${area.id}`)}
            />
          </CardContent>
        </Card>
      </Section>
      <Section footnote={t("catalog.areas.delete.description")}>
        <Button
          label={t("catalog.areas.delete")}
          iconStart={Trash}
          variant="ghost"
          labelColor="destructive"
          onPress={() => {
            void remove()
          }}
        />
      </Section>
    </Screen>
  )
}

/** A figure of the area's over what it counts. */
function AreaStat({
  value,
  labelKey,
}: {
  readonly value: string
  readonly labelKey: TranslationKey
}) {
  const { t } = useTranslation()
  return (
    <YStack flex={1} flexBasis={0} gap={4}>
      <Text
        fontSize={fontSize.base}
        lineHeight={fontSize.base}
        fontWeight={fontWeight.bold}
        numberOfLines={1}
      >
        {value}
      </Text>
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        color="muted-foreground"
      >
        {t(labelKey)}
      </Text>
    </YStack>
  )
}
