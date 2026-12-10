import { optionalTextCodec } from "@payky/app-shared/inline-edit-codecs"
import type { EstablishmentRow } from "@payky/core/modules/establishment/establishment"
import { saveEstablishmentAddress } from "@payky/core/modules/establishment/establishment-actions"
import { establishmentQuery } from "@payky/core/modules/establishment/establishment-queries"
import { InlineEditField } from "../../../components/inline-edit-field.tsx"
import { Section } from "../../../components/section.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import { FieldGroup } from "../../../components/ui/field.tsx"
import { useEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"

/**
 * The premises where customers buy, web's `EstablishmentSection`: its
 * address, printed on documents where it differs from the registered office.
 * Each part is saved on its own.
 */
export function EstablishmentSection() {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const [establishment] = useEvoluQuery(establishmentQuery).data

  const save = (
    values: Partial<
      Pick<EstablishmentRow, "addressLine" | "city" | "postalCode">
    >
  ) =>
    runToast(async (run) => {
      await run.ok(saveEstablishmentAddress(values))
    })

  return (
    <Section
      title={t("settings.establishment.title")}
      footnote={t("settings.establishment.description")}
    >
      <Card>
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
    </Section>
  )
}
