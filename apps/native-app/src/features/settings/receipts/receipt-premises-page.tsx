import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { paperLines } from "@payky/app-shared/paper-lines"
import {
  printEstablishmentAddress,
  setEstablishmentPrinting,
} from "@payky/core/modules/establishment/establishment-actions"
import { establishmentQuery } from "@payky/core/modules/establishment/establishment-queries"
import type { LegalEntityRow } from "@payky/core/modules/legal-entity/legal-entity"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { formatPostalAddress } from "@payky/core/modules/shared/postal-address"
import { useMemo, useState } from "react"
import { Text, YStack } from "tamagui"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "../../../components/ui/field.tsx"
import { Input } from "../../../components/ui/input.tsx"
import { RadioGroup } from "../../../components/ui/radio-group.tsx"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../../theme/tokens.ts"
import { ReceiptPreview } from "../../shared/receipt-preview.tsx"
import { PremisesOption } from "./premises-option.tsx"
import {
  initialPremisesChoice,
  type PremisesChoice,
  premisesOffered,
  premisesToSave,
} from "./receipts-utils.ts"
import { useAresPremises } from "./use-ares-premises.ts"
import { sampleReceiptQueries, useSampleReceipt } from "./use-sample-receipt.ts"

/**
 * The premises a document names (business-identity/0007, settings/0011),
 * as one choice like the wizard's: none, so a document names the sídlo
 * alone, one of the premises ARES lists for the IČO, or another address
 * typed in. A pick saves at once; the address typed saves with its button.
 * Picking none keeps the address, as switching its printing off does.
 */
export function ReceiptPremisesPage() {
  usePreloadEvoluQueries(sampleReceiptQueries)
  const { t } = useTranslation()
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data

  return (
    <Screen>
      <FadeHeader title={t("settings.establishment.title")} />
      {legalEntity === undefined ? null : (
        <PremisesChoiceSection legalEntity={legalEntity} />
      )}
      <SellerPreview />
    </Screen>
  )
}

function PremisesChoiceSection({
  legalEntity,
}: {
  readonly legalEntity: LegalEntityRow
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const [establishment] = useEvoluQuery(establishmentQuery).data
  const ares = useAresPremises(legalEntity.registrationNumber)
  const offered = premisesOffered(ares.premises, legalEntity)
  const [choice, setChoice] = useState<PremisesChoice | null>(null)
  const shownChoice = choice ?? initialPremisesChoice(establishment, offered)
  const [typed, setTyped] = useState(() => ({
    addressLine: establishment?.addressLine ?? "",
    city: establishment?.city ?? "",
    postalCode: establishment?.postalCode ?? "",
  }))
  const [incomplete, setIncomplete] = useState(false)
  const [pending, setPending] = useState(false)

  const save = async (next: PremisesChoice) => {
    const premises = premisesToSave(next, offered, typed)
    setIncomplete(premises.type === "incomplete")
    if (premises.type === "incomplete") return
    setPending(true)
    await runToast(async (run) => {
      await run.ok(
        premises.type === "print"
          ? printEstablishmentAddress(premises.address)
          : setEstablishmentPrinting(false)
      )
    })
    setPending(false)
  }

  const pick = (next: PremisesChoice) => {
    setChoice(next)
    setIncomplete(false)
    if (next !== "other") void save(next)
  }

  const typedField = (part: keyof typeof typed, label: TranslationKey) => (
    <Field>
      <FieldLabel>{t(label)}</FieldLabel>
      <Input
        value={typed[part]}
        disabled={pending}
        onChangeText={(text) => {
          setTyped((current) => ({ ...current, [part]: text }))
          setIncomplete(false)
        }}
      />
    </Field>
  )

  return (
    <>
      <YStack gap={6}>
        <Text
          fontSize={fontSize.lg}
          lineHeight={fontSize.lg}
          fontWeight={fontWeight.bold}
        >
          {t("settings.receipts.setup.premisesTitle")}
        </Text>
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          color="muted-foreground"
        >
          {t("settings.receipts.premises.description")}
        </Text>
      </YStack>
      <Section footnote={t("settings.receipts.premises.choiceFootnote")}>
        <Card>
          <CardContent>
            <FieldGroup>
              <RadioGroup<PremisesChoice>
                aria-label={t("settings.receipts.setup.premisesTitle")}
                value={shownChoice}
                disabled={pending}
                onValueChange={pick}
              >
                <PremisesOption
                  value="seat"
                  title={t("settings.receipts.premises.dontPrint")}
                  description={t(
                    "settings.receipts.premises.dontPrintDescription"
                  )}
                />
                {offered.map((address, index) => (
                  <PremisesOption
                    key={formatPostalAddress(address)}
                    value={`ares:${index}`}
                    title={formatPostalAddress(address)}
                    description={t("settings.receipts.premises.aresHint")}
                  />
                ))}
                <PremisesOption
                  value="other"
                  title={t("settings.receipts.setup.premisesOther")}
                  description={null}
                />
              </RadioGroup>
              {ares.line === null ? null : (
                <FieldDescription>{ares.line}</FieldDescription>
              )}
              {shownChoice === "other" ? (
                <>
                  {typedField(
                    "addressLine",
                    "settings.establishment.addressLine"
                  )}
                  {typedField("city", "settings.establishment.city")}
                  {typedField(
                    "postalCode",
                    "settings.establishment.postalCode"
                  )}
                  <Button
                    label={t("settings.receipts.premises.saveOther")}
                    pending={pending}
                    onPress={() => void save("other")}
                  />
                </>
              ) : null}
              <FieldError>
                {incomplete
                  ? t("settings.receipts.setup.premisesIncomplete")
                  : undefined}
              </FieldError>
            </FieldGroup>
          </CardContent>
        </Card>
      </Section>
    </>
  )
}

/** The seller's block of the next receipt: the sídlo and, under it, the premises. */
function SellerPreview() {
  const { t } = useTranslation()
  const rows = useSampleReceipt()
  const to = useMemo(() => {
    if (rows === null) return undefined
    const separator = paperLines(rows).findIndex(
      (line) => line.type === "text" && /^-+$/u.test(line.text.trim())
    )
    return separator === -1 ? undefined : separator + 1
  }, [rows])

  return (
    <Section
      title={t("settings.receipts.onReceipt")}
      footnote={
        rows === null ? t("settings.receipts.preview.unavailable") : undefined
      }
    >
      {rows === null ? null : <ReceiptPreview rows={rows} to={to} />}
    </Section>
  )
}
