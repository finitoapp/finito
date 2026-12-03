import {
  documentsRefusalKeys,
  identityValueLabelKeys,
  optionalDicCodec,
  optionalIcoCodec,
} from "@payky/app-shared/business-identity-form"
import { optionalTextCodec } from "@payky/app-shared/inline-edit-codecs"
import type { LegalEntityRow } from "@payky/core/modules/legal-entity/legal-entity"
import {
  type BusinessIdentityValues,
  saveBusinessIdentity,
  switchDocumentsOff,
  switchDocumentsOn,
} from "@payky/core/modules/legal-entity/legal-entity-actions"
import {
  missingIdentityValues,
  soleTraderRegisterEntry,
} from "@payky/core/modules/legal-entity/legal-entity-utils"
import { Suspense } from "react"
import { Button } from "@/components/ui/button.tsx"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.tsx"
import { FieldDescription, FieldGroup } from "@/components/ui/field.tsx"
import { InlineEditField } from "@/features/shared/forms/inline-edit-field.tsx"
import { useInlineSave } from "@/features/shared/forms/inline-edit-save.tsx"
import { InlineEditSwitch } from "@/features/shared/forms/inline-edit-switch.tsx"
import { useDocumentsOverview } from "@/features/shared/use-documents-overview.ts"
import { useAppRun } from "@/hooks/use-app-run.ts"
import { useLocale } from "@/hooks/use-locale.ts"
import { useTranslation } from "@/hooks/use-translation.ts"
import { formatDateTime } from "@/lib/format-utils.ts"

export function DocumentsSection({
  legalEntity,
  issuesDocuments,
}: {
  readonly legalEntity: LegalEntityRow
  readonly issuesDocuments: boolean
}) {
  const appRun = useAppRun()
  const { t } = useTranslation()
  const locale = useLocale()
  const missing = missingIdentityValues(legalEntity)
  const issuedFrom = legalEntity.documentsIssuedFrom

  const save = async (values: BusinessIdentityValues) => {
    await using run = appRun()
    const saved = await run(saveBusinessIdentity(values))
    return saved.ok ? undefined : documentsRefusalKeys[saved.error.type]
  }
  const soleTraderEntry = useInlineSave(save)

  const switchDocuments = async (on: boolean) => {
    await using run = appRun()
    if (!on) {
      await run.ok(switchDocumentsOff())
      return undefined
    }
    const switchedOn = await run(switchDocumentsOn())
    return switchedOn.ok
      ? undefined
      : documentsRefusalKeys[switchedOn.error.type]
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("settings.documents.title")}</CardTitle>
        <CardDescription>{t("settings.documents.description")}</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <InlineEditField
            label={t("settings.documents.legalName")}
            defaultValue={legalEntity.legalName}
            codec={optionalTextCodec}
            errorKey="settings.documents.textInvalid"
            onSave={(legalName) => save({ legalName })}
          />
          <InlineEditField
            label={t("settings.documents.legalNameAddition")}
            defaultValue={legalEntity.legalNameAddition}
            codec={optionalTextCodec}
            errorKey="settings.documents.textInvalid"
            onSave={(legalNameAddition) => save({ legalNameAddition })}
          />
          <InlineEditField
            label={t("settings.documents.seatStreet")}
            defaultValue={legalEntity.seatStreet}
            codec={optionalTextCodec}
            errorKey="settings.documents.textInvalid"
            onSave={(seatStreet) => save({ seatStreet })}
          />
          <InlineEditField
            label={t("settings.documents.seatTown")}
            defaultValue={legalEntity.seatTown}
            codec={optionalTextCodec}
            errorKey="settings.documents.textInvalid"
            onSave={(seatTown) => save({ seatTown })}
          />
          <InlineEditField
            label={t("settings.documents.seatPostalCode")}
            defaultValue={legalEntity.seatPostalCode}
            codec={optionalTextCodec}
            errorKey="settings.documents.textInvalid"
            onSave={(seatPostalCode) => save({ seatPostalCode })}
          />
          <InlineEditField
            label={t("settings.documents.ico")}
            inputMode="numeric"
            defaultValue={legalEntity.ico}
            codec={optionalIcoCodec}
            errorKey="settings.documents.icoInvalid"
            onSave={(ico) => save({ ico })}
          />
          <InlineEditField
            label={t("settings.documents.dic")}
            defaultValue={legalEntity.dic}
            codec={optionalDicCodec}
            errorKey="settings.documents.dicInvalid"
            onSave={(dic) => save({ dic })}
          />
          <InlineEditField
            label={t("settings.documents.registerEntry")}
            description={t("settings.documents.registerEntryDescription")}
            defaultValue={legalEntity.registerEntry}
            codec={optionalTextCodec}
            errorKey="settings.documents.textInvalid"
            onSave={(registerEntry) => save({ registerEntry })}
          />
          <div className="flex flex-wrap items-center gap-2">
            <FieldDescription>
              {t("settings.documents.soleTrader")}
            </FieldDescription>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                void soleTraderEntry.save({
                  registerEntry: soleTraderRegisterEntry,
                })
              }
            >
              {soleTraderRegisterEntry}
            </Button>
          </div>
          <InlineEditField
            label={t("settings.documents.establishmentAddress")}
            defaultValue={legalEntity.establishmentAddress}
            codec={optionalTextCodec}
            errorKey="settings.documents.textInvalid"
            onSave={(establishmentAddress) => save({ establishmentAddress })}
          />
          {missing.length > 0 && (
            <FieldDescription>
              {t("settings.documents.missing", {
                values: missing
                  .map((value) => t(identityValueLabelKeys[value]))
                  .join(", "),
              })}
            </FieldDescription>
          )}
          {issuedFrom !== null && (
            <Suspense fallback={null}>
              <DocumentsStillWaiting />
            </Suspense>
          )}
          <InlineEditSwitch
            label={t("settings.documents.switch")}
            description={
              issuedFrom === null
                ? t("settings.documents.notIssued")
                : issuesDocuments
                  ? t("settings.documents.issuedFrom", {
                      moment: formatDateTime(new Date(issuedFrom), locale),
                    })
                  : t("settings.documents.waitsForIdentity")
            }
            defaultValue={issuedFrom !== null}
            disabled={issuedFrom === null && missing.length > 0}
            onSave={switchDocuments}
          />
        </FieldGroup>
      </CardContent>
    </Card>
  )
}

function DocumentsStillWaiting() {
  const { t } = useTranslation()
  const { stillWaiting } = useDocumentsOverview()

  if (stillWaiting === 0) return null

  return (
    <FieldDescription>
      {t("settings.documents.stillWaiting", { count: stillWaiting })}
    </FieldDescription>
  )
}
