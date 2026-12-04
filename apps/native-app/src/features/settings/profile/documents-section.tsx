import {
  documentsRefusalKeys,
  identityValueLabelKeys,
  optionalDicCodec,
  optionalIcoCodec,
  replaceIcoQuestion,
} from "@payky/app-shared/business-identity-form"
import { formatDateTime } from "@payky/app-shared/format-date"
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
import { useAppRun } from "../../../hooks/use-app-run.ts"
import { useConfirm } from "../../../hooks/use-confirm.ts"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { useDocumentsOverview } from "../../shared/use-documents-overview.ts"
import { DocumentImageField } from "./document-image-field.tsx"

export function DocumentsSection({
  legalEntity,
  issuesDocuments,
}: {
  readonly legalEntity: LegalEntityRow
  readonly issuesDocuments: boolean
}) {
  const appRun = useAppRun()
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

  const confirm = useConfirm()
  const ares = useAresLookup({
    legalEntity,
    appRun,
    confirmReplacing: (ico) => confirm(replaceIcoQuestion(t, ico)),
  })
  const aresLine = aresLookupLine(ares, t)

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
              onTake={(legalName) => void save({ legalName })}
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
            <AresOffer
              offered={ares.offers.seatStreet}
              onTake={(seatStreet) => void save({ seatStreet })}
            />
            <InlineEditField
              label={t("settings.documents.seatTown")}
              defaultValue={legalEntity.seatTown}
              codec={optionalTextCodec}
              errorKey="settings.documents.textInvalid"
              onSave={(seatTown) => save({ seatTown })}
            />
            <AresOffer
              offered={ares.offers.seatTown}
              onTake={(seatTown) => void save({ seatTown })}
            />
            <InlineEditField
              label={t("settings.documents.seatPostalCode")}
              defaultValue={legalEntity.seatPostalCode}
              codec={optionalTextCodec}
              errorKey="settings.documents.textInvalid"
              onSave={(seatPostalCode) => save({ seatPostalCode })}
            />
            <AresOffer
              offered={ares.offers.seatPostalCode}
              onTake={(seatPostalCode) => void save({ seatPostalCode })}
            />
            <InlineEditField
              label={t("settings.documents.ico")}
              keyboardType="number-pad"
              defaultValue={legalEntity.ico}
              codec={optionalIcoCodec}
              errorKey="settings.documents.icoInvalid"
              onSave={(ico) => runToast(() => ares.submitIco(ico))}
            />
            {ares.icoFromEetCertificate ? (
              <FieldDescription>
                {t("settings.documents.icoFromEetCertificate")}
              </FieldDescription>
            ) : null}
            {aresLine === null ? null : (
              <FieldDescription>{aresLine}</FieldDescription>
            )}
            {legalEntity.ico === null ? null : (
              <XStack flexWrap="wrap" items="center" gap={8}>
                {Object.keys(ares.offers).length > 0 ? (
                  <Button
                    size="sm"
                    label={t("settings.documents.aresTakeAll")}
                    onPress={() => void save(ares.offers)}
                  />
                ) : null}
                <Button
                  variant="outline"
                  size="sm"
                  label={t("settings.documents.aresReadAgain")}
                  disabled={ares.state?.type === "reading"}
                  onPress={() => void ares.readAgain()}
                />
              </XStack>
            )}
            <InlineEditField
              label={t("settings.documents.dic")}
              defaultValue={legalEntity.dic}
              codec={optionalDicCodec}
              errorKey="settings.documents.dicInvalid"
              onSave={(dic) => save({ dic })}
            />
            <AresOffer
              offered={ares.offers.dic}
              onTake={(dic) => void save({ dic })}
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
              onTake={(registerEntry) => void save({ registerEntry })}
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

function AresOffer<T extends string>({
  offered,
  onTake,
}: {
  readonly offered: T | null | undefined
  readonly onTake: (offered: T) => void
}) {
  const { t } = useTranslation()

  if (offered === undefined || offered === null) return null

  return (
    <XStack flexWrap="wrap" items="center" gap={8}>
      <FieldDescription>
        {t("settings.documents.aresOffer", { value: offered })}
      </FieldDescription>
      <Button
        variant="outline"
        size="sm"
        label={t("settings.documents.aresTake")}
        onPress={() => onTake(offered)}
      />
    </XStack>
  )
}
