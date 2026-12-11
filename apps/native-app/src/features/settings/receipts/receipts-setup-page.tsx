import {
  documentsRefusalKeys,
  identityValueLabelKeys,
  replaceRegistrationNumberQuestion,
} from "@payky/app-shared/business-identity-form"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  aresLookupLine,
  useAresLookup,
} from "@payky/app-shared/use-ares-lookup"
import {
  printEstablishmentAddress,
  setEstablishmentPrinting,
} from "@payky/core/modules/establishment/establishment-actions"
import { establishmentQuery } from "@payky/core/modules/establishment/establishment-queries"
import { establishmentAddressOf } from "@payky/core/modules/establishment/establishment-utils"
import type { LegalEntityRow } from "@payky/core/modules/legal-entity/legal-entity"
import { switchDocumentsOn } from "@payky/core/modules/legal-entity/legal-entity-actions"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { missingIdentityValues } from "@payky/core/modules/legal-entity/legal-entity-utils"
import { formatPostalAddress } from "@payky/core/modules/shared/postal-address"
import { router } from "expo-router"
import Pencil from "lucide-react-native/icons/pencil"
import { useState } from "react"
import { Text, YStack } from "tamagui"
import { FadeHeader, goBack } from "../../../components/fade-header.tsx"
import { Screen, screenPaddingX } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent, CardFooter } from "../../../components/ui/card.tsx"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "../../../components/ui/field.tsx"
import { Input } from "../../../components/ui/input.tsx"
import {
  RadioGroup,
  RadioGroupItem,
} from "../../../components/ui/radio-group.tsx"
import { useAppRun } from "../../../hooks/use-app-run.ts"
import { useConfirm } from "../../../hooks/use-confirm.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../../theme/tokens.ts"
import { AresCompanyLookup } from "../profile/ares-company-lookup.tsx"
import { CompanySummary } from "../profile/company-summary.tsx"
import {
  initialPremisesChoice,
  type PremisesChoice,
  premisesOffered,
  premisesToSave,
} from "./receipts-utils.ts"
import { useAresPremises } from "./use-ares-premises.ts"

const setupQueries = [legalEntityQuery, establishmentQuery]
const stepCount = 2
const editIdentity = () => router.push("/settings/profile/identity")

/**
 * Switching documents on while the identity is incomplete (settings/0010),
 * in two steps read from the identity itself: without an IČO, the business
 * is found in ARES by its IČO or its name (business-identity/0006); with
 * one, the company as documents will name it, the premises to print picked
 * from those ARES lists, and the press that switches documents on from now.
 */
export function ReceiptsSetupPage() {
  usePreloadEvoluQueries(setupQueries)
  const { t } = useTranslation()
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data

  return legalEntity === undefined ? (
    <Screen>
      <FadeHeader title={t("settings.receipts.setup.title")} />
    </Screen>
  ) : (
    <ReceiptsSetup legalEntity={legalEntity} />
  )
}

function ReceiptsSetup({
  legalEntity,
}: {
  readonly legalEntity: LegalEntityRow
}) {
  const { t } = useTranslation()
  const appRun = useAppRun()
  const runToast = useRunToast()
  const confirm = useConfirm()
  const ares = useAresLookup({
    legalEntity,
    appRun,
    confirmReplacing: (registrationNumber) =>
      confirm(replaceRegistrationNumberQuestion(t, registrationNumber)),
  })
  const [establishment] = useEvoluQuery(establishmentQuery).data
  const aresPremises = useAresPremises(legalEntity.registrationNumber)
  const offered = premisesOffered(aresPremises.premises, legalEntity)
  const [choice, setChoice] = useState<PremisesChoice | null>(null)
  const shownChoice = choice ?? initialPremisesChoice(establishment, offered)
  const [typed, setTyped] = useState(() => ({
    addressLine: establishment?.addressLine ?? "",
    city: establishment?.city ?? "",
    postalCode: establishment?.postalCode ?? "",
  }))
  const [incomplete, setIncomplete] = useState(false)
  const [pending, setPending] = useState(false)
  const step = legalEntity.registrationNumber === null ? 1 : 2
  const missing = missingIdentityValues(legalEntity)
  const reading = ares.state?.type === "reading"
  const aresLine = aresLookupLine(ares, t)
  const seat = establishmentAddressOf(legalEntity)

  const switchOn = async () => {
    const premises = premisesToSave(shownChoice, offered, typed)
    setIncomplete(premises.type === "incomplete")
    if (premises.type === "incomplete") return
    setPending(true)
    const switched = await runToast(async (run) => {
      await run.ok(
        premises.type === "print"
          ? printEstablishmentAddress(premises.address)
          : setEstablishmentPrinting(false)
      )
      const on = await run(switchDocumentsOn())
      return on.ok ? undefined : documentsRefusalKeys[on.error.type]
    })
    setPending(false)
    if (switched) goBack()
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
    <Screen
      footer={
        step === 1 ? undefined : (
          <YStack px={screenPaddingX} pt={12} pb={16} gap={10}>
            <Button
              size="lg"
              w="100%"
              label={t("settings.receipts.setup.switchOn")}
              pending={pending}
              disabled={missing.length > 0 || reading}
              onPress={() => void switchOn()}
            />
            <FieldDescription>
              {t("settings.receipts.setup.switchOnDescription")}
            </FieldDescription>
          </YStack>
        )
      }
    >
      <FadeHeader title={t("settings.receipts.setup.title")} />
      <YStack gap={8}>
        <Text
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          fontWeight={fontWeight.semibold}
          color="muted-foreground"
        >
          {t("settings.receipts.setup.progress", {
            step: String(step),
            count: String(stepCount),
          })}
        </Text>
        <Text
          fontSize={fontSize.xl}
          lineHeight={fontSize.xl}
          fontWeight={fontWeight.bold}
        >
          {t(
            step === 1
              ? "settings.receipts.setup.icoTitle"
              : "settings.receipts.setup.checkTitle"
          )}
        </Text>
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          color="muted-foreground"
        >
          {t(
            step === 1
              ? "settings.receipts.setup.icoDescription"
              : "settings.receipts.setup.checkDescription"
          )}
        </Text>
      </YStack>
      {step === 1 ? (
        <AresCompanyLookup
          submitRegistrationNumber={ares.submitRegistrationNumber}
          onFillByHand={editIdentity}
        />
      ) : (
        <>
          <Card>
            <CardContent>
              <FieldGroup>
                {aresLine === null ? null : (
                  <FieldDescription>{aresLine}</FieldDescription>
                )}
                <CompanySummary legalEntity={legalEntity} />
                {missing.length > 0 ? (
                  <FieldDescription>
                    {t("settings.documents.missing", {
                      values: missing
                        .map((value) => t(identityValueLabelKeys[value]))
                        .join(", "),
                    })}
                  </FieldDescription>
                ) : null}
              </FieldGroup>
            </CardContent>
            <CardFooter flexWrap="wrap" gap={8}>
              <Button
                variant="outline"
                iconStart={Pencil}
                label={t("settings.business.edit")}
                onPress={editIdentity}
              />
              <Button
                variant="link"
                label={t("settings.receipts.setup.notMine")}
                disabled={pending}
                onPress={() =>
                  void runToast(() => ares.submitRegistrationNumber(null))
                }
              />
            </CardFooter>
          </Card>
          <Section
            title={t("settings.receipts.setup.premisesTitle")}
            footnote={t("settings.receipts.setup.premisesFootnote")}
          >
            <Card>
              <CardContent>
                <FieldGroup>
                  <RadioGroup<PremisesChoice>
                    aria-label={t("settings.receipts.setup.premisesTitle")}
                    value={shownChoice}
                    disabled={pending}
                    onValueChange={(next) => {
                      setChoice(next)
                      setIncomplete(false)
                    }}
                  >
                    <PremisesOption
                      value="seat"
                      title={t("settings.receipts.setup.premisesSeat")}
                      description={
                        seat === null ? null : formatPostalAddress(seat)
                      }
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
                  {aresPremises.line === null ? null : (
                    <FieldDescription>{aresPremises.line}</FieldDescription>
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
      )}
    </Screen>
  )
}

function PremisesOption({
  value,
  title,
  description,
}: {
  readonly value: PremisesChoice
  readonly title: string
  readonly description: string | null
}) {
  return (
    <FieldLabel>
      <Field orientation="horizontal" gap={12}>
        <RadioGroupItem value={value} />
        <FieldContent>
          <FieldTitle>{title}</FieldTitle>
          {description === null ? null : (
            <FieldDescription>{description}</FieldDescription>
          )}
        </FieldContent>
      </Field>
    </FieldLabel>
  )
}
