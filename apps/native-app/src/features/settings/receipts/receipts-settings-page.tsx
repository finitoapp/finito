import { sqliteTrue } from "@evolu/common"
import { documentsRefusalKeys } from "@payky/app-shared/business-identity-form"
import { formatDateTime } from "@payky/app-shared/format-date"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { optionalTextCodec } from "@payky/app-shared/inline-edit-codecs"
import type { AresPremisesAddress } from "@payky/core/integrations/ares/ares-client"
import { setDocumentFooter } from "@payky/core/modules/app-settings/app-settings-actions"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import {
  DocumentFooterSchema,
  documentFooterMaxLines,
} from "@payky/core/modules/app-settings/app-settings-types"
import type { EstablishmentRow } from "@payky/core/modules/establishment/establishment"
import {
  printEstablishmentAddress,
  saveEstablishmentAddress,
  setEstablishmentPrinting,
} from "@payky/core/modules/establishment/establishment-actions"
import { establishmentQuery } from "@payky/core/modules/establishment/establishment-queries"
import {
  type EstablishmentPrintState,
  establishmentPrintState,
} from "@payky/core/modules/establishment/establishment-utils"
import type { LegalEntityRow } from "@payky/core/modules/legal-entity/legal-entity"
import {
  switchDocumentsOff,
  switchDocumentsOn,
} from "@payky/core/modules/legal-entity/legal-entity-actions"
import {
  documentImageQuery,
  legalEntityQuery,
} from "@payky/core/modules/legal-entity/legal-entity-queries"
import {
  documentImageOf,
  documentsAreOffered,
  issuesDocuments,
  missingIdentityValues,
} from "@payky/core/modules/legal-entity/legal-entity-utils"
import { numberingCodesQuery } from "@payky/core/modules/numbering-code/numbering-code-queries"
import { formatPostalAddress } from "@payky/core/modules/shared/postal-address"
import { defaultTaxDocumentNumberFormat } from "@payky/core/modules/tax-document/tax-document-number-utils"
import { documentPrintRows } from "@payky/core/modules/tax-document/tax-document-print-rows"
import { taxDocumentNumberSeriesQuery } from "@payky/core/modules/tax-document/tax-document-queries"
import { sampleDocument } from "@payky/core/modules/tax-document/tax-document-sample"
import { router } from "expo-router"
import Info from "lucide-react-native/icons/info"
import MapPin from "lucide-react-native/icons/map-pin"
import { Suspense, useMemo, useState } from "react"
import { XStack } from "tamagui"
import { z } from "zod"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { InlineEditField } from "../../../components/inline-edit-field.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { SwitchRow } from "../../../components/switch-row.tsx"
import {
  Alert,
  AlertAction,
  AlertDescription,
} from "../../../components/ui/alert.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "../../../components/ui/field.tsx"
import { Textarea } from "../../../components/ui/textarea.tsx"
import { VerticalNav } from "../../../components/vertical-nav.tsx"
import { useRequirePermission } from "../../../core/use-access.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../../hooks/use-evolu-query.ts"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { useDocumentsOverview } from "../../shared/use-documents-overview.ts"
import { useNumberingCode } from "../../shared/use-numbering-code.ts"
import { DocumentImageField } from "./document-image-field.tsx"
import { ReceiptPreview } from "./receipt-preview.tsx"
import { documentsSwitchStep } from "./receipts-utils.ts"
import { useAresPremises } from "./use-ares-premises.ts"

const receiptsPageQueries = [
  legalEntityQuery,
  settingsQuery,
  establishmentQuery,
  documentImageQuery,
  numberingCodesQuery,
  taxDocumentNumberSeriesQuery,
]

const setupHref = "/settings/receipts/setup"

/**
 * Finito's Receipts (settings/0010): how the documents look, where Business
 * holds who the business is. The documents switch, whose turning on opens
 * the setup wizard while the identity is incomplete; the next receipt as it
 * prints; the image and the footer; the premises with their own print
 * switch (business-identity/0007); and the way to the document numbering.
 * Where documents are not offered, only a note and the numbering.
 */
export function ReceiptsSettingsPage() {
  usePreloadEvoluQueries(receiptsPageQueries)
  const { t } = useTranslation()
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const [settings] = useEvoluQuery(settingsQuery).data

  return (
    <Screen>
      <FadeHeader title={t("settings.receipts.title")} />
      {legalEntity !== undefined &&
      documentsAreOffered(legalEntity, settings) ? (
        <>
          <DocumentsSection legalEntity={legalEntity} />
          <PreviewSection legalEntity={legalEntity} />
          <Section title={t("settings.receipts.appearance")}>
            <Card>
              <CardContent>
                <FieldGroup>
                  <DocumentImageField />
                  <FooterField />
                </FieldGroup>
              </CardContent>
            </Card>
          </Section>
          <PremisesSection legalEntity={legalEntity} />
        </>
      ) : (
        <Alert variant="info" icon={Info}>
          <AlertDescription>
            {t("settings.receipts.notOffered")}
          </AlertDescription>
        </Alert>
      )}
      <VerticalNav
        title={t("settings.receipts.numbering")}
        items={[
          {
            kind: "link",
            href: "/settings/document-numbering",
            label: t("settings.documentNumbering.title"),
          },
        ]}
      />
    </Screen>
  )
}

/**
 * The documents switch. Switching documents on or off is the owner's
 * (settings/0010); turning it on while the identity misses a value opens
 * the wizard instead, which is the owner's by its route.
 */
function DocumentsSection({
  legalEntity,
}: {
  readonly legalEntity: LegalEntityRow
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const runToast = useRunToast()
  const { require } = useRequirePermission()
  const [settings] = useEvoluQuery(settingsQuery).data
  const missing = missingIdentityValues(legalEntity)
  const issuedFrom = legalEntity.documentsIssuedFrom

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

  const turn = async (on: boolean) => {
    if (documentsSwitchStep(legalEntity, on) === "wizard") {
      router.push(setupHref)
      return
    }
    if (!(await require("admin", "access.action.switchDocuments"))) return
    await documents.choose(on)
  }

  return (
    <Section footnote={t("settings.receipts.switchFootnote")}>
      <Card>
        <CardContent>
          <FieldGroup>
            <SwitchRow
              label={t("settings.documents.switch")}
              description={
                issuedFrom === null
                  ? t("settings.documents.notIssued")
                  : issuesDocuments(legalEntity, settings)
                    ? t("settings.documents.issuedFrom", {
                        moment: formatDateTime(new Date(issuedFrom), locale),
                      })
                    : t("settings.documents.waitsForIdentity")
              }
              checked={documents.value}
              disabled={documents.saving}
              onCheckedChange={(on) => void turn(on)}
            />
            {issuedFrom === null ? null : (
              <Suspense fallback={null}>
                <DocumentsStillWaiting />
              </Suspense>
            )}
            {missing.length > 0 ? null : (
              <XStack flexWrap="wrap" items="center" gap={8}>
                <FieldDescription>
                  {[
                    legalEntity.legalName,
                    t("settings.business.registrationNumberShort", {
                      registrationNumber: legalEntity.registrationNumber ?? "",
                    }),
                  ].join(" · ")}
                </FieldDescription>
                <Button
                  variant="link"
                  size="sm"
                  label={t("settings.receipts.openBusiness")}
                  onPress={() => router.push("/settings/profile")}
                />
              </XStack>
            )}
          </FieldGroup>
        </CardContent>
      </Card>
      {missing.length === 0 ? null : (
        <Alert variant="warning" icon={Info}>
          <AlertDescription>
            {t("settings.receipts.identityMissing")}
          </AlertDescription>
          <AlertAction>
            <Button
              size="sm"
              label={t("settings.receipts.fillIn")}
              onPress={() => router.push(setupHref)}
            />
          </AlertAction>
        </Alert>
      )}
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

/**
 * The merchant's next document as it prints (`sampleDocument`,
 * tax-document/0025), dated when the screen opened and numbered in this
 * device's series in the account's format (tax-document/0026); none while
 * the identity is incomplete.
 */
function PreviewSection({
  legalEntity,
}: {
  readonly legalEntity: LegalEntityRow
}) {
  const { t } = useTranslation()
  const [settings] = useEvoluQuery(settingsQuery).data
  const [establishment] = useEvoluQuery(establishmentQuery).data
  const [storedImage] = useEvoluQuery(documentImageQuery).data
  const codes = useEvoluQuery(numberingCodesQuery).data
  const [storedFormat] = useEvoluQuery(taxDocumentNumberSeriesQuery).data
  const [issuedAt] = useState(() => new Date())
  const footer = settings?.documentFooter ?? null
  const codeIndex = useNumberingCode(codes)
  const format = storedFormat ?? defaultTaxDocumentNumberFormat
  const rows = useMemo(() => {
    const sample = sampleDocument({
      identity: legalEntity,
      establishment,
      footer,
      issuedAt,
      codeIndex,
      format,
    })
    return sample === null
      ? null
      : documentPrintRows(sample, null, documentImageOf(storedImage))
  }, [
    legalEntity,
    establishment,
    footer,
    issuedAt,
    storedImage,
    codeIndex,
    format,
  ])

  return (
    <Section
      title={t("settings.receipts.preview.title")}
      footnote={
        rows === null
          ? t("settings.receipts.preview.unavailable")
          : t("settings.receipts.preview.description")
      }
    >
      {rows === null ? null : <ReceiptPreview rows={rows} />}
    </Section>
  )
}

/** Blank clears the footer; otherwise at most 4 lines and 255 characters. */
const footerCodec = z.codec(z.string(), DocumentFooterSchema.nullable(), {
  decode: (text) => (text.trim() === "" ? null : text),
  encode: (footer) => footer ?? "",
})

/**
 * The text every document ends with from its next issue on
 * (tax-document/0025), typed over several lines and saved with its button.
 */
function FooterField() {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const [settings] = useEvoluQuery(settingsQuery).data
  const stored = z.encode(footerCodec, settings?.documentFooter ?? null)
  const [draft, setDraft] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const text = draft ?? stored
  const decoded = z.safeDecode(footerCodec, text)
  const max = { max: String(documentFooterMaxLines) }

  const save = async () => {
    if (!decoded.success) return
    setSaving(true)
    const saved = await runToast(async (run) => {
      await run.ok(setDocumentFooter(decoded.data))
    })
    setSaving(false)
    if (saved) setDraft(null)
  }

  return (
    <Field>
      <FieldLabel>{t("settings.receipts.footer.label")}</FieldLabel>
      <Textarea
        value={text}
        placeholder={t("settings.receipts.footer.placeholder")}
        invalid={!decoded.success}
        disabled={saving}
        onChangeText={setDraft}
      />
      <FieldDescription>
        {t("settings.receipts.footer.description", max)}
      </FieldDescription>
      <FieldError>
        {decoded.success
          ? undefined
          : t("settings.receipts.footer.invalid", max)}
      </FieldError>
      {draft === null || draft === stored ? null : (
        <XStack>
          <Button
            size="sm"
            label={t("settings.receipts.footer.save")}
            pending={saving}
            disabled={!decoded.success}
            onPress={() => void save()}
          />
        </XStack>
      )}
    </Field>
  )
}

const premisesStateKeys = {
  printed: "settings.receipts.premises.printed",
  off: "settings.receipts.premises.off",
  incomplete: "settings.receipts.premises.incomplete",
  sameAsSeat: "settings.receipts.premises.sameAsSeat",
} satisfies Record<EstablishmentPrintState, TranslationKey>

/**
 * The premises (business-identity/0007): the switch printing them, saying
 * whether a document names them now, their address part by part, and the
 * premises ARES lists for the IČO to pick one, saved with printing on.
 */
function PremisesSection({
  legalEntity,
}: {
  readonly legalEntity: LegalEntityRow
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const [establishment] = useEvoluQuery(establishmentQuery).data
  const [picking, setPicking] = useState(false)
  const ares = useAresPremises(picking ? legalEntity.registrationNumber : null)

  const printing = useInlineChoice(
    establishment?.printOnDocuments === sqliteTrue,
    (print) =>
      runToast(async (run) => {
        await run.ok(setEstablishmentPrinting(print))
      })
  )
  const save = (
    values: Partial<
      Pick<EstablishmentRow, "addressLine" | "city" | "postalCode">
    >
  ) =>
    runToast(async (run) => {
      await run.ok(saveEstablishmentAddress(values))
    })
  const pick = async (address: AresPremisesAddress) => {
    const saved = await runToast(async (run) => {
      await run.ok(printEstablishmentAddress(address))
    })
    if (saved) setPicking(false)
  }

  return (
    <Section
      title={t("settings.establishment.title")}
      footnote={t("settings.receipts.premises.footnote")}
    >
      <Card>
        <CardContent>
          <FieldGroup>
            <SwitchRow
              label={t("settings.receipts.premises.print")}
              description={t(
                premisesStateKeys[
                  establishmentPrintState(establishment, legalEntity)
                ]
              )}
              checked={printing.value}
              disabled={printing.saving}
              onCheckedChange={(print) => void printing.choose(print)}
            />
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
            {legalEntity.registrationNumber === null ? null : (
              <XStack>
                <Button
                  variant="outline"
                  size="sm"
                  iconStart={MapPin}
                  label={t("settings.receipts.premises.fromAres")}
                  pending={ares.isFetching}
                  onPress={() => setPicking(!picking)}
                />
              </XStack>
            )}
            {picking && ares.line !== null ? (
              <FieldDescription>{ares.line}</FieldDescription>
            ) : null}
          </FieldGroup>
        </CardContent>
      </Card>
      {picking && ares.premises.length > 0 ? (
        <VerticalNav
          items={ares.premises.map((address) => ({
            kind: "button",
            id: formatPostalAddress(address),
            label: formatPostalAddress(address),
            onPress: () => void pick(address),
          }))}
        />
      ) : null}
    </Section>
  )
}
