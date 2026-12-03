import {
  documentsRefusalKeys,
  identityValueLabelKeys,
  optionalDicCodec,
  optionalIcoCodec,
} from "@payky/app-shared/business-identity-form"
import { formatDateTime } from "@payky/app-shared/format-date"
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
import { XStack } from "tamagui"
import { InlineEditField } from "../../../components/inline-edit-field.tsx"
import { Section } from "../../../components/section.tsx"
import { SwitchRow } from "../../../components/switch-row.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import { FieldDescription, FieldGroup } from "../../../components/ui/field.tsx"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { useDocumentsOverview } from "../../shared/use-documents-overview.ts"

export function DocumentsSection({
  legalEntity,
  issuesDocuments,
}: {
  readonly legalEntity: LegalEntityRow
  readonly issuesDocuments: boolean
}) {
  const runToast = useRunToast()
  const { t } = useTranslation()
  const locale = useLocale()
  const missing = missingIdentityValues(legalEntity)
  const issuedFrom = legalEntity.documentsIssuedFrom

  const save = (values: BusinessIdentityValues) =>
    runToast(async (run) => {
      const saved = await run(saveBusinessIdentity(values))
      return saved.ok ? undefined : documentsRefusalKeys[saved.error.type]
    })

  const documents = useInlineChoice(issuedFrom !== null, (on) =>
    runToast(async (run) => {
      if (!on) {
        await run.ok(switchDocumentsOff())
        return undefined
      }
      const switchedOn = await run(switchDocumentsOn())
      return switchedOn.ok
        ? undefined
        : documentsRefusalKeys[switchedOn.error.type]
    })
  )

  return (
    <Section
      title={t("settings.documents.title")}
      footnote={t("settings.documents.description")}
    >
      <Card>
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
              keyboardType="number-pad"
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
            <XStack flexWrap="wrap" items="center" gap={8}>
              <FieldDescription>
                {t("settings.documents.soleTrader")}
              </FieldDescription>
              <Button
                variant="outline"
                size="sm"
                label={soleTraderRegisterEntry}
                onPress={() =>
                  void save({ registerEntry: soleTraderRegisterEntry })
                }
              />
            </XStack>
            <InlineEditField
              label={t("settings.documents.establishmentAddress")}
              defaultValue={legalEntity.establishmentAddress}
              codec={optionalTextCodec}
              errorKey="settings.documents.textInvalid"
              onSave={(establishmentAddress) => save({ establishmentAddress })}
            />
            {missing.length > 0 ? (
              <FieldDescription>
                {t("settings.documents.missing", {
                  values: missing
                    .map((value) => t(identityValueLabelKeys[value]))
                    .join(", "),
                })}
              </FieldDescription>
            ) : null}
            {issuedFrom === null ? null : (
              <Suspense fallback={null}>
                <DocumentsStillWaiting />
              </Suspense>
            )}
            <SwitchRow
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
              checked={documents.value}
              disabled={
                documents.saving || (issuedFrom === null && missing.length > 0)
              }
              onCheckedChange={(on) => void documents.choose(on)}
            />
          </FieldGroup>
        </CardContent>
      </Card>
    </Section>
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
