import type { UpdateValues } from "@evolu/common"
import {
  optionalPositiveIntegerCodec,
  requiredTextCodec,
} from "@payky/app-shared/inline-edit-codecs"
import { areasQuery } from "@payky/core/modules/area/area-queries"
import type { Table, TableRow } from "@payky/core/modules/table/table"
import { updateTable } from "@payky/core/modules/table/table-actions"
import { tableByIdQuery } from "@payky/core/modules/table/table-queries"
import { TableId } from "@payky/core/modules/table/table-types"
import { router, useLocalSearchParams } from "expo-router"
import MapPin from "lucide-react-native/icons/map-pin"
import Trash from "lucide-react-native/icons/trash"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { InlineEditField } from "../../../components/inline-edit-field.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "../../../components/ui/field.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import { Input } from "../../../components/ui/input.tsx"
import { VerticalNav } from "../../../components/vertical-nav.tsx"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../../hooks/use-evolu-query.ts"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { CatalogFormEmptyState } from "../catalog-form-empty-state.tsx"
import { AreaSelect, TableShapeChoice } from "./form-fields.tsx"
import { useDeleteTable } from "./use-delete-table.ts"

/**
 * Edits one table, as web's `EditTablePage`: name and seats save themselves,
 * and in Finito its area and shape too (catalog/0013, catalog/0014), with
 * the way to its place on the area's plan.
 */
export function EditTablePage() {
  const { tableId } = useLocalSearchParams<{ tableId: string }>()
  const parsedId = TableId.safeParse(tableId)

  if (!parsedId.success) {
    return (
      <CatalogFormEmptyState
        titleKey="catalog.tables.form.title.edit"
        messageKey="catalog.tables.form.invalidId"
      />
    )
  }
  return <EditTableLoader id={parsedId.data} />
}

function EditTableLoader({ id }: { readonly id: TableId }) {
  usePreloadEvoluQueries([tableByIdQuery(id), areasQuery])
  const [table] = useEvoluQuery(tableByIdQuery(id)).data
  if (table === undefined) {
    return (
      <CatalogFormEmptyState
        titleKey="catalog.tables.form.title.edit"
        messageKey="catalog.tables.form.notFound"
      />
    )
  }
  return <EditTableForm table={table} />
}

function EditTableForm({ table }: { readonly table: TableRow }) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const deleteTable = useDeleteTable()
  const areas = useEvoluQuery(areasQuery).data

  // `updateTable` is a `Task<_, never>`: `run.ok` throws on an unexpected
  // failure and `useRunToast` turns that into the toast.
  const saveTable = (values: Omit<UpdateValues<Table>, "id">) =>
    runToast(async (run) => {
      await run.ok(updateTable({ id: table.id, ...values }))
    })

  // A new area drops the table's place on the plan, and a new shape its size
  // (`completeTableUpdate`, catalog/0013, catalog/0014).
  const area = useInlineChoice(table.areaId, (areaId) => saveTable({ areaId }))
  const shape = useInlineChoice(table.shape ?? "square", (next) =>
    saveTable({ shape: next })
  )
  // A table of a deleted area counts as in none (catalog/0013).
  const tableArea = areas.find((each) => each.id === table.areaId)

  const handleDelete = async () => {
    if (await deleteTable(table)) router.back()
  }

  return (
    <Screen>
      <FadeHeader title={t("catalog.tables.form.title.edit")} />
      <Section
        title={t("catalog.tables.form.card.title")}
        footnote={t("catalog.tables.form.card.description")}
      >
        <Card>
          <CardContent>
            <FieldGroup>
              <InlineEditField
                label={t("catalog.tables.form.name.label")}
                placeholder={t("catalog.tables.form.name.placeholder")}
                defaultValue={table.name}
                codec={requiredTextCodec}
                errorKey="catalog.tables.form.name.invalid"
                onSave={(name) => saveTable({ name })}
              />
              <InlineEditField
                label={t("catalog.tables.form.seatCount.label")}
                placeholder={t("catalog.tables.form.seatCount.placeholder")}
                keyboardType="number-pad"
                defaultValue={table.seatCount}
                codec={optionalPositiveIntegerCodec}
                errorKey="catalog.tables.form.seatCount.invalid"
                onSave={(seatCount) => saveTable({ seatCount })}
              />
              {areas.length === 0 ? null : (
                <AreaSelect
                  areas={areas}
                  value={
                    areas.some((each) => each.id === area.value)
                      ? area.value
                      : null
                  }
                  disabled={area.saving}
                  onChange={(next) => void area.choose(next)}
                />
              )}
              <TableShapeChoice
                value={shape.value}
                seatCount={table.seatCount}
                disabled={shape.saving}
                onChange={(next) => void shape.choose(next)}
              />
              <Field>
                <FieldLabel>{t("catalog.tables.form.code.label")}</FieldLabel>
                <Input value={table.code} disabled readOnly />
                <FieldDescription>
                  {t("catalog.tables.form.code.description")}
                </FieldDescription>
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>
      </Section>
      {tableArea === undefined ? null : (
        <Section
          footnote={
            table.planX === null || table.planY === null
              ? t("catalog.tables.form.place.unplaced")
              : t("catalog.tables.form.place.placed", { area: tableArea.name })
          }
        >
          <VerticalNav
            title={t("catalog.areas.plan.title")}
            items={[
              {
                kind: "link",
                id: "place",
                href: {
                  pathname: "/settings/tables/plan/[areaId]",
                  params: { areaId: tableArea.id, tableId: table.id },
                },
                icon: <Icon icon={MapPin} color="muted-foreground" />,
                label: t("catalog.tables.form.place"),
              },
            ]}
          />
        </Section>
      )}
      <Button
        label={t("catalog.tables.delete")}
        iconStart={Trash}
        variant="ghost"
        labelColor="destructive"
        onPress={() => {
          void handleDelete()
        }}
      />
    </Screen>
  )
}
