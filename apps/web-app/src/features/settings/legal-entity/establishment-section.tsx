import { optionalTextCodec } from "@payky/app-shared/inline-edit-codecs"
import type { EstablishmentRow } from "@payky/core/modules/establishment/establishment"
import { saveEstablishmentAddress } from "@payky/core/modules/establishment/establishment-actions"
import { establishmentQuery } from "@payky/core/modules/establishment/establishment-queries"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.tsx"
import { FieldGroup } from "@/components/ui/field.tsx"
import { InlineEditField } from "@/features/shared/forms/inline-edit-field.tsx"
import { useAppRun } from "@/hooks/use-app-run.ts"
import { useEvoluQuery } from "@/hooks/use-evolu-query.ts"
import { useTranslation } from "@/hooks/use-translation.ts"

/** The premises where customers buy, printed on documents when it is not the registered office. */
export function EstablishmentSection() {
  const appRun = useAppRun()
  const { t } = useTranslation()
  const [establishment] = useEvoluQuery(establishmentQuery).data

  const save = async (
    values: Partial<
      Pick<EstablishmentRow, "addressLine" | "city" | "postalCode">
    >
  ) => {
    await using run = appRun()
    await run.ok(saveEstablishmentAddress(values))
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("settings.establishment.title")}</CardTitle>
        <CardDescription>
          {t("settings.establishment.description")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <InlineEditField
            label={t("settings.establishment.addressLine")}
            defaultValue={establishment?.addressLine ?? null}
            codec={optionalTextCodec}
            errorKey="settings.documents.textInvalid"
            onSave={(addressLine) => save({ addressLine })}
          />
          <InlineEditField
            label={t("settings.establishment.city")}
            defaultValue={establishment?.city ?? null}
            codec={optionalTextCodec}
            errorKey="settings.documents.textInvalid"
            onSave={(city) => save({ city })}
          />
          <InlineEditField
            label={t("settings.establishment.postalCode")}
            defaultValue={establishment?.postalCode ?? null}
            codec={optionalTextCodec}
            errorKey="settings.documents.textInvalid"
            onSave={(postalCode) => save({ postalCode })}
          />
        </FieldGroup>
      </CardContent>
    </Card>
  )
}
