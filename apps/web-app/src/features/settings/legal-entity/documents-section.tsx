import {
  aresOfferText,
  documentsRefusalKeys,
  identityValueLabelKeys,
  optionalRegistrationNumberCodec,
  optionalVatNumberCodec,
  replaceRegistrationNumberQuestion,
} from "@payky/app-shared/business-identity-form"
import { optionalTextCodec } from "@payky/app-shared/inline-edit-codecs"
import {
  aresLookupLine,
  useAresLookup,
} from "@payky/app-shared/use-ares-lookup"
import type { LegalEntityRow } from "@payky/core/modules/legal-entity/legal-entity"
import {
  type BusinessIdentityValues,
  saveBusinessIdentity,
  switchDocumentsOff,
  switchDocumentsOn,
} from "@payky/core/modules/legal-entity/legal-entity-actions"
import {
  missingIdentityValues,
  type RegisteredIdentity,
  type RegisteredValue,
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
import { DocumentImageField } from "@/features/settings/legal-entity/document-image-field.tsx"
import { InlineEditField } from "@/features/shared/forms/inline-edit-field.tsx"
import { useInlineSave } from "@/features/shared/forms/inline-edit-save.tsx"
import { InlineEditSwitch } from "@/features/shared/forms/inline-edit-switch.tsx"
import { useDocumentsOverview } from "@/features/shared/use-documents-overview.ts"
import { useAppRun } from "@/hooks/use-app-run.ts"
import { useConfirmDialog } from "@/hooks/use-confirm-dialog.ts"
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
  const offerTaken = useInlineSave(save)
  const confirm = useConfirmDialog()
  const ares = useAresLookup({
    legalEntity,
    appRun,
    confirmReplacing: (registrationNumber) =>
      confirm(replaceRegistrationNumberQuestion(t, registrationNumber)),
  })
  const aresLine = aresLookupLine(ares, t)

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
          <Suspense fallback={null}>
            <DocumentImageField />
          </Suspense>
          <InlineEditField
            label={t("settings.documents.legalName")}
            defaultValue={legalEntity.legalName}
            codec={optionalTextCodec}
            errorKey="settings.documents.textInvalid"
            onSave={(legalName) => save({ legalName })}
          />
          <AresOffer
            offered={ares.offers.legalName}
            onTake={(legalName) => void offerTaken.save({ legalName })}
          />
          <InlineEditField
            label={t("settings.documents.legalNameAddition")}
            defaultValue={legalEntity.legalNameAddition}
            codec={optionalTextCodec}
            errorKey="settings.documents.textInvalid"
            onSave={(legalNameAddition) => save({ legalNameAddition })}
          />
          <InlineEditField
            label={t("settings.documents.addressLine")}
            defaultValue={legalEntity.addressLine}
            codec={optionalTextCodec}
            errorKey="settings.documents.textInvalid"
            onSave={(addressLine) => save({ addressLine })}
          />
          <AresOffer
            offered={ares.offers.addressLine}
            onTake={(addressLine) => void offerTaken.save({ addressLine })}
          />
          <InlineEditField
            label={t("settings.documents.city")}
            defaultValue={legalEntity.city}
            codec={optionalTextCodec}
            errorKey="settings.documents.textInvalid"
            onSave={(city) => save({ city })}
          />
          <AresOffer
            offered={ares.offers.city}
            onTake={(city) => void offerTaken.save({ city })}
          />
          <InlineEditField
            label={t("settings.documents.postalCode")}
            defaultValue={legalEntity.postalCode}
            codec={optionalTextCodec}
            errorKey="settings.documents.textInvalid"
            onSave={(postalCode) => save({ postalCode })}
          />
          <AresOffer
            offered={ares.offers.postalCode}
            onTake={(postalCode) => void offerTaken.save({ postalCode })}
          />
          <InlineEditField
            label={t("settings.documents.registrationNumber")}
            inputMode="numeric"
            defaultValue={legalEntity.registrationNumber}
            codec={optionalRegistrationNumberCodec}
            errorKey="settings.documents.registrationNumberInvalid"
            onSave={ares.submitRegistrationNumber}
          />
          {ares.registrationNumberFromEetCertificate && (
            <FieldDescription>
              {t("settings.documents.registrationNumberFromEetCertificate")}
            </FieldDescription>
          )}
          {aresLine !== null && <FieldDescription>{aresLine}</FieldDescription>}
          {legalEntity.registrationNumber !== null && (
            <div className="flex flex-wrap items-center gap-2">
              {Object.keys(ares.offers).length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void offerTaken.save(ares.offers)}
                >
                  {t("settings.documents.aresTakeAll")}
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={ares.state?.type === "reading"}
                onClick={() => void ares.readAgain()}
              >
                {t("settings.documents.aresReadAgain")}
              </Button>
            </div>
          )}
          <InlineEditField
            label={t("settings.documents.vatNumber")}
            defaultValue={legalEntity.vatNumber}
            codec={optionalVatNumberCodec}
            errorKey="settings.documents.vatNumberInvalid"
            onSave={(vatNumber) => save({ vatNumber })}
          />
          <AresOffer
            offered={ares.offers.vatNumber}
            onTake={(vatNumber) => void offerTaken.save({ vatNumber })}
          />
          <AresOffer
            offered={ares.offers.vatPayer}
            onTake={(vatPayer) => void offerTaken.save({ vatPayer })}
          />
          <InlineEditField
            label={t("settings.documents.registerEntry")}
            description={t("settings.documents.registerEntryDescription")}
            defaultValue={legalEntity.registerEntry}
            codec={optionalTextCodec}
            errorKey="settings.documents.textInvalid"
            onSave={(registerEntry) => save({ registerEntry })}
          />
          <AresOffer
            offered={ares.offers.registerEntry}
            onTake={(registerEntry) => void offerTaken.save({ registerEntry })}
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

function AresOffer<T extends NonNullable<RegisteredIdentity[RegisteredValue]>>({
  offered,
  onTake,
}: {
  readonly offered: T | null | undefined
  readonly onTake: (offered: T) => void
}) {
  const { t } = useTranslation()

  if (offered === undefined || offered === null) return null

  return (
    <div className="flex flex-wrap items-center gap-2">
      <FieldDescription>
        {t("settings.documents.aresOffer", {
          value: aresOfferText(offered, t),
        })}
      </FieldDescription>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onTake(offered)}
      >
        {t("settings.documents.aresTake")}
      </Button>
    </div>
  )
}
