import {
  createAreaAtEnd,
  defaultAreaRoom,
} from "@payky/core/modules/area/area-actions"
import { NonEmptyString255Schema } from "@payky/core/modules/shared/schema"
import { router } from "expo-router"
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
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { RoomSizeFields } from "./form-fields.tsx"

/**
 * Adds an area (catalog/0013): its name and its room, `defaultAreaRoom`
 * (10 × 7 m) unless changed, appended after the last;
 * then back to Tables and areas.
 */
export function NewAreaPage() {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const [name, setName] = useState("")
  const [invalid, setInvalid] = useState(false)
  const [size, setSize] = useState(defaultAreaRoom)
  const [pending, setPending] = useState(false)

  const submit = async () => {
    const parsed = NonEmptyString255Schema.safeParse(name.trim())
    if (!parsed.success) {
      setInvalid(true)
      return
    }
    setPending(true)
    const saved = await runToast(async (run) => {
      await run.ok(createAreaAtEnd({ name: parsed.data, ...size }))
    })
    setPending(false)
    if (saved) router.back()
  }

  return (
    <Screen>
      <FadeHeader title={t("catalog.areas.form.title.create")} />
      <Section
        title={t("catalog.areas.form.card.title")}
        footnote={t("catalog.areas.form.room.description")}
      >
        <Card>
          <CardContent>
            <FieldGroup>
              <Field>
                <FieldLabel>{t("catalog.areas.form.name.label")}</FieldLabel>
                <Input
                  value={name}
                  disabled={pending}
                  placeholder={t("catalog.areas.form.name.placeholder")}
                  invalid={invalid}
                  returnKeyType="done"
                  onChangeText={(text) => {
                    setName(text)
                    setInvalid(false)
                  }}
                />
                <FieldError>
                  {invalid ? t("catalog.areas.form.name.invalid") : undefined}
                </FieldError>
              </Field>
              <RoomSizeFields {...size} onChange={setSize} />
            </FieldGroup>
          </CardContent>
          <CardFooter justify="flex-end">
            <Button
              label={t("catalog.areas.form.save.create")}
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
