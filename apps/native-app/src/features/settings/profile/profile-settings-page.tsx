import {
  documentsRefusalKeys,
  identityValueLabelKeys,
  replaceRegistrationNumberQuestion,
} from "@payky/app-shared/business-identity-form"
import { fiatCurrencyOptions } from "@payky/app-shared/fiat-currency-options"
import { optionalTextCodec } from "@payky/app-shared/inline-edit-codecs"
import {
  countryCodec,
  countryLabelKey,
  countryOptions,
  OTHER_COUNTRY,
} from "@payky/app-shared/legal-entity-options"
import {
  type AresLookupState,
  aresLookupLine,
  useAresLookup,
} from "@payky/app-shared/use-ares-lookup"
import { storableNostrName } from "@payky/core/evolu/device-account"
import {
  mergeProfileMetadata,
  type NostrProfile,
  profileFromMetadata,
  publishNostrProfile,
  shortenNpub,
} from "@payky/core/integrations/nostr/nostr-client"
import { setFiatCurrency } from "@payky/core/modules/app-settings/app-settings-actions"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { getFiatCurrency } from "@payky/core/modules/app-settings/app-settings-utils"
import type { LegalEntityRow } from "@payky/core/modules/legal-entity/legal-entity"
import {
  type BusinessIdentityValues,
  saveBusinessIdentity,
  setGuardedLegalEntity,
  setLegalEntityPublicName,
} from "@payky/core/modules/legal-entity/legal-entity-actions"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import type { CountryCode } from "@payky/core/modules/legal-entity/legal-entity-types"
import {
  missingIdentityValues,
  type RegisteredValue,
} from "@payky/core/modules/legal-entity/legal-entity-utils"
import type { NonEmptyString255 } from "@payky/core/modules/shared/schema"
import { router } from "expo-router"
import CircleCheck from "lucide-react-native/icons/circle-check"
import Copy from "lucide-react-native/icons/copy"
import ImageIcon from "lucide-react-native/icons/image"
import Info from "lucide-react-native/icons/info"
import Pencil from "lucide-react-native/icons/pencil"
import RefreshCw from "lucide-react-native/icons/refresh-cw"
import Trash from "lucide-react-native/icons/trash"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { useState } from "react"
import { Text, XStack, YStack } from "tamagui"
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
import { Card, CardContent, CardFooter } from "../../../components/ui/card.tsx"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "../../../components/ui/field.tsx"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../components/ui/select.tsx"
import { Skeleton } from "../../../components/ui/skeleton.tsx"
import { useAppRun } from "../../../hooks/use-app-run.ts"
import { useConfirm } from "../../../hooks/use-confirm.ts"
import { useCopyToClipboard } from "../../../hooks/use-copy-to-clipboard.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../../hooks/use-evolu-query.ts"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import {
  setOwnNostrProfile,
  useActiveNostrProfile,
  useNostrIdentity,
} from "../../../hooks/use-nostr-profile.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { pickProfilePicture } from "../../../platform/pick-profile-picture"
import { fontSize, radius } from "../../../theme/tokens.ts"
import { AccountAvatar } from "../account-avatar.tsx"
import { AresCompanyLookup } from "./ares-company-lookup.tsx"
import { CompanySummary } from "./company-summary.tsx"

const businessPageQueries = [legalEntityQuery, settingsQuery]

/**
 * Finito's Business screen, in sections, as what is public and what is not:
 * - the public profile, web's `ProfileSettingsPage`: the business's public
 *   name, kept in the app (onboarding/0016), and the picture, both
 *   republished as the account's Nostr profile as soon as they are saved, and
 *   the public key itself, shortened, with a copy button. The editor opens
 *   only once the published profile is known, so a save never overwrites
 *   fields it could not read.
 * - the company of a Czech business (business-identity/0006): found in ARES
 *   by its IČO or its name, then shown read only with its own edit screen.
 * - the country and the currency, and the VAT status outside the Czech
 *   Republic, kept in the app and written as soon as each is chosen.
 */
export function ProfileSettingsPage() {
  usePreloadEvoluQueries(businessPageQueries)
  const { t } = useTranslation()
  const identity = useNostrIdentity()
  const copy = useCopyToClipboard()
  const profile = useActiveNostrProfile()
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data

  return (
    <Screen>
      <FadeHeader title={t("settings.business.title")} />
      <Section
        title={t("settings.profile.public.title")}
        footnote={t("settings.profile.public.description")}
      >
        <Card>
          <CardContent>
            <FieldGroup>
              {profile.data !== null ? (
                <ProfileEditor
                  pubkey={identity.pubkey}
                  profile={profile.data}
                />
              ) : profile.failed && !profile.loading ? (
                <Alert variant="destructive" icon={TriangleAlert}>
                  <AlertDescription>
                    {t("settings.profile.loadFailed")}
                  </AlertDescription>
                  <AlertAction>
                    <Button
                      size="sm"
                      label={t("settings.profile.retry")}
                      variant="outline"
                      onPress={profile.refetch}
                    />
                  </AlertAction>
                </Alert>
              ) : (
                <YStack gap={12} aria-label={t("settings.profile.title")}>
                  <Skeleton w={80} h={80} rounded={radius.full} />
                  <Skeleton h={40} />
                </YStack>
              )}
              <Field>
                <FieldLabel>{t("settings.profile.npub.label")}</FieldLabel>
                {/* Shortened, as on the settings list: the whole key does not
                    fit a phone's width and pushed the copy button off it. The
                    button copies all of it. */}
                <XStack items="center" gap={4}>
                  <Text
                    flex={1}
                    minW={0}
                    numberOfLines={1}
                    fontSize={fontSize.xs}
                    lineHeight={fontSize.xs}
                    color="muted-foreground"
                  >
                    {shortenNpub(identity.npub)}
                  </Text>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    labelColor="muted-foreground"
                    aria-label={t("settings.profile.npub.copy")}
                    iconStart={Copy}
                    onPress={() =>
                      void copy(identity.npub, {
                        copied: t("settings.profile.npub.copied"),
                        failed: t("settings.profile.npub.copyFailed"),
                      })
                    }
                  />
                </XStack>
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>
      </Section>
      {legalEntity?.country === "CZ" ? (
        <CompanySection legalEntity={legalEntity} />
      ) : null}
      <Section
        title={t("settings.business.countryAndCurrency")}
        footnote={t("settings.business.countryAndCurrencyDescription")}
      >
        <Card>
          <CardContent>
            <BusinessFields />
          </CardContent>
        </Card>
      </Section>
    </Screen>
  )
}

function ProfileEditor({
  pubkey,
  profile,
}: {
  readonly pubkey: string
  readonly profile: NostrProfile
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const [pictureInvalid, setPictureInvalid] = useState(false)
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const publicName = legalEntity?.publicName ?? null
  const publishedName = storableNostrName(profile.name)

  // ponytail: each save merges into the profile as last published here, so a
  // name and a picture saved at the same instant can drop one of the two.
  const publish = (changes: {
    readonly name: string
    readonly picture: string | null
  }) =>
    runToast(async (run) => {
      const metadata = mergeProfileMetadata({
        current: profile.metadata,
        ...changes,
      })
      const result = await run(publishNostrProfile({ metadata }))
      if (!result.ok) return "settings.profile.saveFailed"
      setOwnNostrProfile(pubkey, profileFromMetadata(metadata) ?? profile)
      return undefined
    })

  // The app keeps the name first, so one the relays refuse stays saved: the
  // field takes it, the publish failure toasts, and the notice below offers
  // to publish it again.
  const saveName = async (name: NonEmptyString255 | null) => {
    const stored = await runToast(async (run) => {
      await run.ok(setLegalEntityPublicName({ publicName: name }))
      return undefined
    })
    if (stored) await publish({ name: name ?? "", picture: profile.picture })
    return stored
  }

  const keepPublishedName = (name: NonEmptyString255) =>
    runToast(async (run) => {
      await run.ok(setLegalEntityPublicName({ publicName: name }))
      return undefined
    })

  const picture = useInlineChoice(profile.picture, (next) =>
    publish({ name: profile.name ?? "", picture: next })
  )

  const choosePicture = async () => {
    const picked = await pickProfilePicture()
    if (picked.type === "cancelled") return
    setPictureInvalid(picked.type === "invalid")
    if (picked.type === "picked") await picture.choose(picked.dataUrl)
  }

  return (
    <FieldGroup>
      <Field>
        <FieldLabel>{t("settings.profile.picture.label")}</FieldLabel>
        <XStack gap={12} items="center">
          {/* Without a picture, the app's icon, as the settings list and the
              rail show it, rather than an empty circle the card hides. */}
          <AccountAvatar picture={picture.value} size={80} />
          <YStack gap={8} flex={1} items="flex-start">
            <Button
              label={t("settings.profile.picture.choose")}
              variant="outline"
              iconStart={ImageIcon}
              disabled={picture.saving}
              onPress={() => void choosePicture()}
            />
            {picture.value !== null ? (
              <Button
                size="sm"
                label={t("settings.profile.picture.remove")}
                variant="ghost"
                iconStart={Trash}
                disabled={picture.saving}
                onPress={() => {
                  setPictureInvalid(false)
                  void picture.choose(null)
                }}
              />
            ) : null}
          </YStack>
        </XStack>
        <FieldError>
          {pictureInvalid ? t("settings.profile.picture.invalid") : undefined}
        </FieldError>
      </Field>
      <InlineEditField
        label={t("settings.profile.name.label")}
        placeholder={t("settings.profile.name.placeholder")}
        defaultValue={publicName ?? publishedName}
        codec={optionalTextCodec}
        errorKey="settings.profile.name.invalid"
        onSave={saveName}
      />
      {publicName !== null && publicName !== publishedName ? (
        <Alert variant="warning" icon={TriangleAlert}>
          <AlertDescription>
            {publishedName === null
              ? t("settings.profile.name.unpublished")
              : t("settings.profile.name.differs", { name: publishedName })}
          </AlertDescription>
          <AlertAction>
            <Button
              size="sm"
              label={t("settings.profile.name.publish")}
              onPress={() =>
                void publish({ name: publicName, picture: profile.picture })
              }
            />
            {publishedName === null ? null : (
              <Button
                size="sm"
                variant="outline"
                label={t("settings.profile.name.usePublished", {
                  name: publishedName,
                })}
                onPress={() => void keepPublishedName(publishedName)}
              />
            )}
          </AlertAction>
        </Alert>
      ) : null}
    </FieldGroup>
  )
}

/**
 * The company of a Czech business (business-identity/0006). Without an IČO,
 * the field that finds it in ARES by its IČO or name; with one, the company
 * read only with Edit and a new read of ARES, a banner asking the merchant
 * to check what a lookup on this device just filled in, and what ARES holds
 * differently to take at once.
 */
function CompanySection({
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
  const [checked, setChecked] = useState<AresLookupState | null>(null)
  const openEditor = () => router.push("/settings/profile/identity")

  if (legalEntity.registrationNumber === null) {
    return (
      <Section title={t("settings.business.company")}>
        <AresCompanyLookup
          submitRegistrationNumber={ares.submitRegistrationNumber}
          onFillByHand={openEditor}
        />
      </Section>
    )
  }

  const { state } = ares
  const justFilled = state?.type === "answered" && state.filled.length > 0
  const aresLine = aresLookupLine(ares, t)
  const missing = missingIdentityValues(legalEntity)
  const offered = Object.keys(ares.offers) as ReadonlyArray<RegisteredValue>
  const labels = (values: ReadonlyArray<keyof typeof identityValueLabelKeys>) =>
    values.map((value) => t(identityValueLabelKeys[value])).join(", ")
  const save = (values: BusinessIdentityValues) =>
    runToast(async (run) => {
      const saved = await run(saveBusinessIdentity(values))
      return saved.ok ? undefined : documentsRefusalKeys[saved.error.type]
    })

  return (
    <Section title={t("settings.business.company")}>
      {justFilled && checked !== state ? (
        <Alert variant="success" icon={CircleCheck}>
          <AlertDescription>
            {t("settings.business.loaded")}
            {aresLine}
          </AlertDescription>
          <AlertAction>
            <Button
              size="sm"
              label={t("settings.business.loadedConfirm")}
              onPress={() => setChecked(state)}
            />
            <Button
              size="sm"
              variant="outline"
              label={t("settings.business.notMine")}
              onPress={() =>
                void runToast(() => ares.submitRegistrationNumber(null))
              }
            />
          </AlertAction>
        </Alert>
      ) : null}
      <Card>
        <CardContent>
          <FieldGroup>
            {ares.registrationNumberFromEetCertificate ? (
              <FieldDescription>
                {t("settings.documents.registrationNumberFromEetCertificate")}
              </FieldDescription>
            ) : null}
            {aresLine === null || justFilled ? null : (
              <FieldDescription>{aresLine}</FieldDescription>
            )}
            <CompanySummary legalEntity={legalEntity} />
            {missing.length > 0 ? (
              <FieldDescription>
                {t("settings.documents.missing", { values: labels(missing) })}
              </FieldDescription>
            ) : null}
          </FieldGroup>
        </CardContent>
        <CardFooter flexWrap="wrap" gap={8}>
          <Button
            variant="outline"
            iconStart={Pencil}
            label={t("settings.business.edit")}
            onPress={openEditor}
          />
          <Button
            variant="outline"
            iconStart={RefreshCw}
            label={t("settings.documents.aresReadAgain")}
            disabled={state?.type === "reading"}
            onPress={() => void ares.readAgain()}
          />
        </CardFooter>
      </Card>
      {offered.length > 0 ? (
        <Alert variant="info" icon={Info}>
          <AlertDescription>
            {t("settings.business.aresDiffers", { values: labels(offered) })}
          </AlertDescription>
          <AlertAction>
            <Button
              size="sm"
              label={t("settings.documents.aresTakeAll")}
              onPress={() => void save(ares.offers)}
            />
            <Button
              size="sm"
              variant="outline"
              label={t("settings.business.edit")}
              onPress={openEditor}
            />
          </AlertAction>
        </Alert>
      ) : null}
    </Section>
  )
}

/**
 * Country and accounting currency, as web's `LegalEntitySettingsPage`: each
 * under its label, written at once. The VAT status is a row with a switch
 * here only outside the Czech Republic: a Czech company's goes with its DIČ
 * in the company's form.
 */
function BusinessFields() {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const [settings] = useEvoluQuery(settingsQuery).data
  const vatPayer = legalEntity?.vatPayer === 1

  // `setGuardedLegalEntity` always writes both fields, so each control carries the
  // other one along unchanged.
  const save = (values: {
    readonly country: CountryCode | null
    readonly vatPayer: boolean
  }) =>
    runToast(async (run) => {
      const changed = await run(setGuardedLegalEntity(values))
      return changed.ok ? undefined : documentsRefusalKeys[changed.error.type]
    })

  const country = useInlineChoice<CountryCode | null | undefined>(
    legalEntity === undefined ? undefined : legalEntity.country,
    async (next) =>
      next === undefined ? false : save({ country: next, vatPayer })
  )
  const currency = useInlineChoice(getFiatCurrency(settings), (fiatCurrency) =>
    runToast(async (run) => {
      const changed = await run(setFiatCurrency(fiatCurrency))
      return changed.ok ? undefined : documentsRefusalKeys[changed.error.type]
    })
  )
  const vat = useInlineChoice(vatPayer, (next) =>
    save({ country: legalEntity?.country ?? null, vatPayer: next })
  )
  const countryTitle = (option: (typeof countryOptions)[number]) =>
    t(countryLabelKey(option === OTHER_COUNTRY ? null : option))

  return (
    <FieldGroup>
      <Field>
        <FieldLabel>{t("settings.legalEntity.country.label")}</FieldLabel>
        {/* Nothing is selected until a country is chosen: the row does not exist. */}
        <Select
          value={
            country.value === undefined
              ? null
              : z.encode(countryCodec, country.value)
          }
          onValueChange={(value) => {
            const parsed = z.safeDecode(countryCodec, value)
            if (parsed.success) void country.choose(parsed.data)
          }}
          items={Object.fromEntries(
            countryOptions.map((option) => [option, countryTitle(option)])
          )}
        >
          <SelectTrigger
            fullWidth
            aria-label={t("settings.legalEntity.country.label")}
          >
            <SelectValue
              placeholder={t("settings.legalEntity.country.placeholder")}
            />
          </SelectTrigger>
          <SelectContent title={t("settings.legalEntity.country.label")}>
            {countryOptions.map((option) => (
              <SelectItem key={option} value={option}>
                {countryTitle(option)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel>{t("settings.legalEntity.currency.label")}</FieldLabel>
        {/* The currency reads as its sign ("Kč"); the sheet names it too. */}
        <Select
          value={currency.value}
          onValueChange={(value) => void currency.choose(value)}
          items={Object.fromEntries(
            fiatCurrencyOptions.map((option) => [
              option.value,
              t(option.symbol),
            ])
          )}
        >
          <SelectTrigger
            fullWidth
            aria-label={t("settings.legalEntity.currency.label")}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent title={t("settings.legalEntity.currency.label")}>
            {fiatCurrencyOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {`${t(option.symbol)} · ${t(option.label)}`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      {legalEntity?.country === "CZ" ? null : (
        <SwitchRow
          label={t("settings.profile.vatPayer")}
          checked={vat.value}
          // The country comes first: saving this while none is chosen
          // would write "other" on the user's behalf.
          disabled={legalEntity === undefined || vat.saving}
          onCheckedChange={(next) => void vat.choose(next)}
        />
      )}
    </FieldGroup>
  )
}
