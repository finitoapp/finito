import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { parseTableForm } from "@payky/app-shared/table-form"
import { areasQuery } from "@payky/core/modules/area/area-queries"
import { AreaId } from "@payky/core/modules/area/area-types"
import { createTableAtEnd } from "@payky/core/modules/table/table-actions"
import type { TableShape } from "@payky/core/modules/table/table-types"
import { router, useLocalSearchParams } from "expo-router"
import { useState } from "react"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent, CardFooter } from "../../../components/ui/card.tsx"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "../../../components/ui/field.tsx"
import { Input } from "../../../components/ui/input.tsx"
import { useEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { AreaSelect, TableShapeChoice } from "./form-fields.tsx"

/**
 * Adds a table, as web's `NewTablePage`: validates both fields, inserts, goes
 * back. In Finito it also takes the table's area, the one whose "Add table"
 * row opened it (`areaId`) to begin with, and its shape (catalog/0013,
 * catalog/0014).
 */
export function NewTablePage() {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const areas = useEvoluQuery(areasQuery).data
  const params = useLocalSearchParams<{ areaId?: string }>()
  const [areaId, setAreaId] = useState(() => {
    const parsed = AreaId.safeParse(params.areaId)
    return parsed.success && areas.some((area) => area.id === parsed.data)
      ? parsed.data
      : null
  })
  const [shape, setShape] = useState<TableShape | null>(null)
  const [name, setName] = useState("")
  const [seatCount, setSeatCount] = useState("")
  const [nameError, setNameError] = useState<TranslationKey | null>(null)
  const [seatCountError, setSeatCountError] = useState<TranslationKey | null>(
    null
  )
  const [pending, setPending] = useState(false)

  const submit = async () => {
    setNameError(null)
    setSeatCountError(null)
    const form = parseTableForm({ name, seatCount })
    if (!form.ok) {
      if (form.field === "name") setNameError(form.errorKey)
      else setSeatCountError(form.errorKey)
      return
    }
    setPending(true)
    const saved = await runToast(async (run) => {
      await run.ok(
        createTableAtEnd({
          deviceId: null,
          name: form.name,
          seatCount: form.seatCount,
          areaId,
          shape,
        })
      )
    })
    setPending(false)
    if (saved) router.back()
  }

  return (
    <Screen>
      <FadeHeader title={t("catalog.tables.form.title.create")} />
      <Section
        title={t("catalog.tables.form.card.title")}
        footnote={t("catalog.tables.form.card.description")}
      >
        <Card>
          <CardContent>
            <FieldGroup>
              <Field>
                <FieldLabel>{t("catalog.tables.form.name.label")}</FieldLabel>
                <Input
                  value={name}
                  disabled={pending}
                  autoCorrect={false}
                  placeholder={t("catalog.tables.form.name.placeholder")}
                  invalid={nameError !== null}
                  onChangeText={(text) => {
                    setName(text)
                    setNameError(null)
                  }}
                />
                <FieldError>
                  {nameError === null ? undefined : t(nameError)}
                </FieldError>
              </Field>
              <Field>
                <FieldLabel>
                  {t("catalog.tables.form.seatCount.label")}
                </FieldLabel>
                <Input
                  value={seatCount}
                  disabled={pending}
                  keyboardType="number-pad"
                  placeholder={t("catalog.tables.form.seatCount.placeholder")}
                  invalid={seatCountError !== null}
                  onChangeText={(text) => {
                    // Digits only, as web's field.
                    if (/^\d*$/u.test(text)) {
                      setSeatCount(text)
                      setSeatCountError(null)
                    }
                  }}
                  onSubmitEditing={() => {
                    void submit()
                  }}
                />
                <FieldError>
                  {seatCountError === null ? undefined : t(seatCountError)}
                </FieldError>
              </Field>
              {areas.length === 0 ? null : (
                <AreaSelect
                  areas={areas}
                  value={areaId}
                  disabled={pending}
                  onChange={setAreaId}
                />
              )}
              <TableShapeChoice
                value={shape}
                seatCount={/^\d+$/u.test(seatCount) ? Number(seatCount) : null}
                disabled={pending}
                onChange={setShape}
              />
            </FieldGroup>
          </CardContent>
          <CardFooter justify="flex-end">
            <Button
              label={t("catalog.tables.form.save.create")}
              pending={pending}
              onPress={() => {
                void submit()
              }}
            />
          </CardFooter>
        </Card>
      </Section>
    </Screen>
  )
}
