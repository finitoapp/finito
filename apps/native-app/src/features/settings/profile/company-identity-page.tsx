import { sqliteFalse, sqliteTrue } from "@evolu/common"
import {
  aresOfferText,
  documentsRefusalKeys,
  optionalVatNumberCodec,
  replaceRegistrationNumberQuestion,
} from "@payky/app-shared/business-identity-form"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { optionalTextCodec } from "@payky/app-shared/inline-edit-codecs"
import {
  aresLookupLine,
  useAresLookup,
} from "@payky/app-shared/use-ares-lookup"
import type { LegalEntityRow } from "@payky/core/modules/legal-entity/legal-entity"
import {
  type BusinessIdentityValues,
  saveBusinessIdentity,
} from "@payky/core/modules/legal-entity/legal-entity-actions"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import type { Ico } from "@payky/core/modules/legal-entity/legal-entity-types"
import {
  isVatPayer,
  type RegisteredValue,
  soleTraderRegisterEntry,
} from "@payky/core/modules/legal-entity/legal-entity-utils"
import RefreshCw from "lucide-react-native/icons/refresh-cw"
import { useState } from "react"
import { XStack } from "tamagui"
import { z } from "zod"
import { FadeHeader, goBack } from "../../../components/fade-header.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { SwitchRow } from "../../../components/switch-row.tsx"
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
import { useAppRun } from "../../../hooks/use-app-run.ts"
import { useConfirm } from "../../../hooks/use-confirm.ts"
import { useEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useToast } from "../../../hooks/use-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { AresCompanyLookup } from "./ares-company-lookup.tsx"

const textValues = [
  "legalName",
  "legalNameAddition",
  "addressLine",
  "city",
  "postalCode",
  "registerEntry",
] as const

type TextValue = (typeof textValues)[number] | "vatNumber"

/**
 * What the form changes against the identity, written in one save, or
 * `invalid` naming the fields that do not decode. Only a typed field
 * counts, so a value ARES fills while the form is open is not written over.
 */
const decodeDraft = (
  legalEntity: LegalEntityRow,
  typed: Partial<Record<TextValue, string>>,
  vatPayer: boolean | undefined
): {
  readonly values: BusinessIdentityValues
  readonly invalid: ReadonlyArray<TextValue>
} => {
  const texts = textValues.flatMap((value) => {
    const text = typed[value]
    return text === undefined
      ? []
      : [{ value, decoded: z.safeDecode(optionalTextCodec, text) }]
  })
  const vatNumber =
    typed.vatNumber === undefined
      ? undefined
      : z.safeDecode(optionalVatNumberCodec, typed.vatNumber)
  return {
    // ponytail: `fromEntries` loses the per-key types the cast restores.
    values: {
      ...(Object.fromEntries(
        texts.flatMap(({ value, decoded }) =>
          decoded.success && decoded.data !== legalEntity[value]
            ? [[value, decoded.data]]
            : []
        )
      ) as BusinessIdentityValues),
      ...(vatNumber?.success === true &&
      vatNumber.data !== legalEntity.vatNumber
        ? { vatNumber: vatNumber.data }
        : {}),
      ...(vatPayer !== undefined && vatPayer !== isVatPayer(legalEntity)
        ? { vatPayer: vatPayer ? sqliteTrue : sqliteFalse }
        : {}),
    },
    invalid: [
      ...texts.flatMap(({ value, decoded }) =>
        decoded.success ? [] : [value]
      ),
      ...(vatNumber?.success === false ? ["vatNumber" as const] : []),
    ],
  }
}

/**
 * Finito's form for the company behind Business (business-identity/0006):
 * the IČO, locked once held and replaced only through the ARES lookup
 * (`enterRegistrationNumber`, which asks first and clears the business),
 * or looked up like on Business while none is held; then the DIČ, the VAT
 * status, the registered name, the registered office and the register
 * entry, each with what ARES holds to take after a read. One Save writes
 * what changed through `saveBusinessIdentity`.
 */
export function CompanyIdentityPage() {
  const { t } = useTranslation()
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data

  return (
    <Screen>
      <FadeHeader title={t("settings.business.editTitle")} />
      {legalEntity === undefined ? null : (
        <IdentityForm legalEntity={legalEntity} />
      )}
    </Screen>
  )
}

function IdentityForm({
  legalEntity,
}: {
  readonly legalEntity: LegalEntityRow
}) {
  const { t } = useTranslation()
  const appRun = useAppRun()
  const runToast = useRunToast()
  const confirm = useConfirm()
  const toast = useToast()
  const ares = useAresLookup({
    legalEntity,
    appRun,
    confirmReplacing: (registrationNumber) =>
      confirm(replaceRegistrationNumberQuestion(t, registrationNumber)),
  })
  const aresLine = aresLookupLine(ares, t)
  const [typed, setTyped] = useState<Partial<Record<TextValue, string>>>({})
  const [vatPayer, setVatPayer] = useState<boolean>()
  const [changing, setChanging] = useState(false)
  const [pending, setPending] = useState(false)
  const draft = decodeDraft(legalEntity, typed, vatPayer)
  const held = legalEntity.registrationNumber

  const textOf = (value: TextValue): string =>
    typed[value] ?? legalEntity[value] ?? ""
  const setText = (value: TextValue) => (text: string) =>
    setTyped((current) => ({ ...current, [value]: text }))
  const vatPayerShown = vatPayer ?? isVatPayer(legalEntity)

  // Another business's IČO clears the first one's values, and what was
  // typed for it goes with them.
  const enterRegistrationNumber = async (registrationNumber: Ico | null) => {
    const refusal = await ares.submitRegistrationNumber(registrationNumber)
    if (refusal === undefined && held !== null) {
      setTyped({})
      setVatPayer(undefined)
      setChanging(false)
    }
    return refusal
  }

  const startChanging = () => {
    if (legalEntity.documentsIssuedFrom !== null) {
      toast.error(
        t(documentsRefusalKeys.RegistrationNumberLockedWhileDocumentsOn)
      )
      return
    }
    setChanging(true)
  }

  const save = async () => {
    if (draft.invalid.length > 0) return
    if (Object.keys(draft.values).length === 0) {
      goBack()
      return
    }
    setPending(true)
    const saved = await runToast(async (run) => {
      const result = await run(saveBusinessIdentity(draft.values))
      return result.ok ? undefined : documentsRefusalKeys[result.error.type]
    })
    setPending(false)
    if (saved) goBack()
  }

  const offer = <V extends RegisteredValue>(value: V) =>
    ares.offers[value] ?? null
  const textOffer = (value: Exclude<RegisteredValue, "vatPayer">) => {
    const offered = offer(value)
    return offered === null || offered === textOf(value) ? null : (
      <AresOffer offered={offered} onTake={() => setText(value)(offered)} />
    )
  }
  const textField = (
    value: TextValue,
    label: TranslationKey,
    extra?: {
      readonly description?: string
      readonly autoCapitalize?: "characters"
    }
  ) => (
    <Field>
      <FieldLabel>{t(label)}</FieldLabel>
      <Input
        value={textOf(value)}
        disabled={pending}
        invalid={draft.invalid.includes(value)}
        autoCapitalize={extra?.autoCapitalize}
        onChangeText={setText(value)}
      />
      {extra?.description === undefined ? null : (
        <FieldDescription>{extra.description}</FieldDescription>
      )}
      <FieldError>
        {draft.invalid.includes(value)
          ? t(
              value === "vatNumber"
                ? "settings.documents.vatNumberInvalid"
                : "settings.documents.textInvalid"
            )
          : undefined}
      </FieldError>
    </Field>
  )
  const vatPayerOffer = offer("vatPayer")

  return (
    <>
      <Section title={t("settings.business.identification")}>
        {held === null ? (
          <AresCompanyLookup
            submitRegistrationNumber={enterRegistrationNumber}
          />
        ) : null}
        <Card>
          <CardContent>
            <FieldGroup>
              {held === null ? null : (
                <>
                  <Field>
                    <FieldLabel>
                      {t("settings.documents.registrationNumber")}
                    </FieldLabel>
                    <Input value={held} disabled />
                    <FieldDescription>
                      {t(
                        "settings.business.changeRegistrationNumberDescription"
                      )}
                    </FieldDescription>
                  </Field>
                  {ares.registrationNumberFromEetCertificate ? (
                    <FieldDescription>
                      {t(
                        "settings.documents.registrationNumberFromEetCertificate"
                      )}
                    </FieldDescription>
                  ) : null}
                  {aresLine === null ? null : (
                    <FieldDescription>{aresLine}</FieldDescription>
                  )}
                  <XStack flexWrap="wrap" items="center" gap={8}>
                    <Button
                      variant="outline"
                      size="sm"
                      label={t(
                        changing
                          ? "settings.documents.replaceRegistrationNumber.cancel"
                          : "settings.business.changeRegistrationNumber"
                      )}
                      onPress={() =>
                        changing ? setChanging(false) : startChanging()
                      }
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      iconStart={RefreshCw}
                      label={t("settings.documents.aresReadAgain")}
                      disabled={ares.state?.type === "reading"}
                      onPress={() => void ares.readAgain()}
                    />
                  </XStack>
                </>
              )}
              {textField("vatNumber", "settings.documents.vatNumber", {
                autoCapitalize: "characters",
              })}
              {textOffer("vatNumber")}
              <SwitchRow
                label={t("settings.profile.vatPayer")}
                checked={vatPayerShown}
                disabled={pending}
                onCheckedChange={setVatPayer}
              />
              {vatPayerOffer === null ||
              (vatPayerOffer === sqliteTrue) === vatPayerShown ? null : (
                <AresOffer
                  offered={aresOfferText(vatPayerOffer, t)}
                  onTake={() => setVatPayer(vatPayerOffer === sqliteTrue)}
                />
              )}
            </FieldGroup>
          </CardContent>
        </Card>
        {changing ? (
          <AresCompanyLookup
            submitRegistrationNumber={enterRegistrationNumber}
          />
        ) : null}
      </Section>
      <Section title={t("settings.business.name")}>
        <Card>
          <CardContent>
            <FieldGroup>
              {textField("legalName", "settings.documents.legalName")}
              {textOffer("legalName")}
              {textField(
                "legalNameAddition",
                "settings.documents.legalNameAddition"
              )}
            </FieldGroup>
          </CardContent>
        </Card>
      </Section>
      <Section title={t("settings.business.registeredOffice")}>
        <Card>
          <CardContent>
            <FieldGroup>
              {textField("addressLine", "settings.documents.addressLine")}
              {textOffer("addressLine")}
              {textField("city", "settings.documents.city")}
              {textOffer("city")}
              {textField("postalCode", "settings.documents.postalCode")}
              {textOffer("postalCode")}
            </FieldGroup>
          </CardContent>
        </Card>
      </Section>
      <Section title={t("settings.documents.registerEntry")}>
        <Card>
          <CardContent>
            <FieldGroup>
              {textField("registerEntry", "settings.documents.registerEntry", {
                description: t("settings.documents.registerEntryDescription"),
              })}
              {textOffer("registerEntry")}
              <XStack>
                <Button
                  variant="outline"
                  size="sm"
                  label={t("settings.business.soleTrader")}
                  disabled={pending}
                  onPress={() =>
                    setText("registerEntry")(soleTraderRegisterEntry)
                  }
                />
              </XStack>
            </FieldGroup>
          </CardContent>
        </Card>
      </Section>
      <Button
        size="lg"
        label={t("settings.business.save")}
        pending={pending}
        disabled={draft.invalid.length > 0}
        onPress={() => void save()}
      />
    </>
  )
}

/** What ARES holds for a value that differs from the form's, to take into it. */
function AresOffer({
  offered,
  onTake,
}: {
  readonly offered: string
  readonly onTake: () => void
}) {
  const { t } = useTranslation()
  return (
    <XStack flexWrap="wrap" items="center" gap={8}>
      <FieldDescription flex={1}>
        {t("settings.documents.aresOffer", { value: offered })}
      </FieldDescription>
      <Button
        variant="outline"
        size="sm"
        label={t("settings.documents.aresTake")}
        onPress={onTake}
      />
    </XStack>
  )
}
