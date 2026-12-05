import type { OwnerId } from "@evolu/common"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  localizedText,
  type SiteTemplateManifest,
} from "@payky/core/integrations/business-site/site-template-contract"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import {
  disconnectBusinessSite,
  saveBusinessSiteForm,
} from "@payky/core/modules/business-site/business-site-actions"
import {
  type BusinessSiteConnectionQueryRow,
  businessSiteConnectionQuery,
} from "@payky/core/modules/business-site/business-site-queries"
import {
  BusinessSiteConnectionId,
  type BusinessSiteValues,
} from "@payky/core/modules/business-site/business-site-types"
import { deriveOfferOwner } from "@payky/core/modules/offer/offer-owner"
import { offersQuery } from "@payky/core/modules/offer/offer-queries"
import { Redirect, router, useLocalSearchParams } from "expo-router"
import { useAtomValue } from "jotai"
import ExternalLink from "lucide-react-native/icons/external-link"
import Info from "lucide-react-native/icons/info"
import Trash2 from "lucide-react-native/icons/trash-2"
import { useMemo, useState } from "react"
import { Linking } from "react-native"
import { XStack } from "tamagui"
import { evoluAtom } from "../../atoms/evolu.ts"
import { FadeHeader } from "../../components/fade-header.tsx"
import { NotFoundCard } from "../../components/not-found-card.tsx"
import { Screen } from "../../components/screen.tsx"
import { SwitchRow } from "../../components/switch-row.tsx"
import { Alert, AlertDescription } from "../../components/ui/alert.tsx"
import { Badge } from "../../components/ui/badge.tsx"
import { Button } from "../../components/ui/button.tsx"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../components/ui/card.tsx"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "../../components/ui/field.tsx"
import { Input } from "../../components/ui/input.tsx"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select.tsx"
import { Textarea } from "../../components/ui/textarea.tsx"
import { useConfirmedRun } from "../../hooks/use-confirmed-run.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useFeatureEnabled } from "../../hooks/use-feature-enabled.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import {
  readSiteConnection,
  siteConnectionName,
} from "../shared/site-connection.ts"
import {
  publishedSwitchValue,
  type SiteFieldError,
  type SiteFormControl,
  type SiteStatus,
  siteFormControls,
  siteFormErrors,
  siteStatusBadges,
  siteValuesToSave,
  switchValue,
} from "./site-form.ts"
import { useSiteStatus } from "./use-site-status.ts"

/**
 * One connected business site, Finito only, from the Website tab and beside
 * it on a wide window (navigation/0002): where it stands, the form its
 * template's manifest asks for, its Published switch, Save, a link that
 * opens it, and Disconnect. A save writes the connection row only; the
 * publish job pushes it (`businessSiteBackgroundJobs`).
 */
export function SitePage() {
  const { connectionId } = useLocalSearchParams<{ connectionId: string }>()
  if (!useFeatureEnabled("websiteEnabled")) return <Redirect href="/" />
  const parsed = BusinessSiteConnectionId.safeParse(connectionId)
  return parsed.success ? <SiteLoader id={parsed.data} /> : <SiteNotFound />
}

function SiteNotFound() {
  const { t } = useTranslation()
  return (
    <Screen>
      <FadeHeader title={t("settings.website.title")} />
      <NotFoundCard messageKey="settings.website.notFound" />
    </Screen>
  )
}

function SiteLoader({ id }: { readonly id: BusinessSiteConnectionId }) {
  const appOwner = useAtomValue(evoluAtom).appOwner
  // Derived, not read from `offerOwnerAtom`, whose read starts the offer
  // owner's sync, which only the offers switch may do (offer/0008).
  const offerOwnerId = useMemo(() => deriveOfferOwner(appOwner).id, [appOwner])
  const connectionQuery = businessSiteConnectionQuery(appOwner.id, id)
  // The site, the switches its offer and hours fields read, and the offers.
  usePreloadEvoluQueries([
    connectionQuery,
    settingsQuery,
    offersQuery(offerOwnerId),
  ])
  const [connection] = useEvoluQuery(connectionQuery).data
  return connection === undefined ? (
    <SiteNotFound />
  ) : (
    <SiteEditor connection={connection} offerOwnerId={offerOwnerId} />
  )
}

const statusDescriptionKeys = {
  live: "settings.website.status.live.description",
  hidden: "settings.website.status.hidden.description",
  waiting: "settings.website.status.waiting.description",
  disconnected: "settings.website.status.disconnected.description",
  blocked: "settings.website.status.blocked.description",
  unreachable: "settings.website.status.unreachable.description",
} as const satisfies Record<SiteStatus, TranslationKey>

function SiteEditor({
  connection,
  offerOwnerId,
}: {
  readonly connection: BusinessSiteConnectionQueryRow
  readonly offerOwnerId: OwnerId
}) {
  const { t } = useTranslation()
  const confirmedRun = useConfirmedRun()
  const name = siteConnectionName(connection)
  const { manifest, values } = readSiteConnection(connection)

  const disconnect = async () => {
    const done = await confirmedRun(
      {
        title: t("settings.website.disconnect.title", { name }),
        description: t("settings.website.disconnect.description"),
        confirmLabel: t("settings.website.disconnect"),
        cancelLabel: t("settings.website.cancel"),
        variant: "destructive",
      },
      disconnectBusinessSite({ id: connection.id })
    )
    if (done) router.back()
  }

  return (
    <Screen>
      <FadeHeader title={name} />
      <SiteStatusCard connection={connection} />
      {manifest === null ? (
        <Alert variant="warning" icon={Info}>
          <AlertDescription>
            {t("settings.website.unreadable")}
          </AlertDescription>
        </Alert>
      ) : (
        <SiteForm
          // Seeded once per site; another device's save shows once the
          // screen opens again.
          key={connection.id}
          connection={connection}
          manifest={manifest}
          stored={values}
          offerOwnerId={offerOwnerId}
        />
      )}
      <Button
        variant="ghost"
        labelColor="destructive"
        iconStart={Trash2}
        label={t("settings.website.disconnect")}
        onPress={() => void disconnect()}
      />
    </Screen>
  )
}

function SiteStatusCard({
  connection,
}: {
  readonly connection: BusinessSiteConnectionQueryRow
}) {
  const { t } = useTranslation()
  const status = useSiteStatus(connection)
  const badge = status === undefined ? null : siteStatusBadges[status]
  return (
    <Card>
      <CardHeader>
        <XStack items="center" gap={8}>
          <CardTitle flex={1} minW={0} numberOfLines={1}>
            {connection.url}
          </CardTitle>
          {badge === null ? null : (
            <Badge variant={badge.variant} label={t(badge.labelKey)} />
          )}
        </XStack>
        {status === undefined ? null : (
          <CardDescription>{t(statusDescriptionKeys[status])}</CardDescription>
        )}
      </CardHeader>
      <CardFooter justify="flex-end">
        <Button
          variant="secondary"
          iconStart={ExternalLink}
          label={t("settings.website.open")}
          onPress={() => void Linking.openURL(connection.url)}
        />
      </CardFooter>
    </Card>
  )
}

const fieldErrorKeys = {
  required: "settings.website.required",
  invalid: "settings.website.invalid",
} as const satisfies Record<SiteFieldError, TranslationKey>

/**
 * The template's fields in its order, then Published and Save. Save checks
 * the required fields and the template's limits first, then writes the
 * values whole (`saveBusinessSiteForm`).
 */
function SiteForm({
  connection,
  manifest,
  stored,
  offerOwnerId,
}: {
  readonly connection: BusinessSiteConnectionQueryRow
  readonly manifest: SiteTemplateManifest
  readonly stored: BusinessSiteValues
  readonly offerOwnerId: OwnerId
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const [values, setValues] = useState(stored)
  const [published, setPublished] = useState(
    publishedSwitchValue(connection.published)
  )
  const [checked, setChecked] = useState(false)
  const [pending, setPending] = useState(false)
  const { controls, skippedFields } = siteFormControls(manifest)
  const toSave = siteValuesToSave(manifest, values)
  const errors = siteFormErrors(manifest, toSave)

  const change = (key: string, value: BusinessSiteValues[string]) =>
    setValues((current) => ({ ...current, [key]: value }))

  const save = async () => {
    setChecked(true)
    if (Object.keys(errors).length > 0) return
    setPending(true)
    const saved = await runToast(async (run) => {
      await run.ok(
        saveBusinessSiteForm({ id: connection.id, values: toSave, published })
      )
    })
    if (saved) setValues(toSave)
    setPending(false)
  }

  return (
    <>
      {skippedFields === 0 ? null : (
        <Alert variant="info" icon={Info}>
          <AlertDescription>{t("settings.website.skipped")}</AlertDescription>
        </Alert>
      )}
      <Card>
        <CardContent>
          <FieldGroup>
            {controls.map((control) => {
              const error = checked ? errors[control.field.key] : undefined
              return (
                <SiteField
                  key={control.field.key}
                  control={control}
                  value={values[control.field.key] ?? null}
                  error={
                    error === undefined ? undefined : t(fieldErrorKeys[error])
                  }
                  disabled={pending}
                  offerOwnerId={offerOwnerId}
                  onChange={(value) => change(control.field.key, value)}
                />
              )
            })}
            <SwitchRow
              label={t("settings.website.published.label")}
              description={t("settings.website.published.description")}
              checked={published}
              disabled={pending}
              onCheckedChange={setPublished}
            />
          </FieldGroup>
        </CardContent>
        <CardFooter justify="flex-end">
          <Button
            label={t("settings.website.save")}
            pending={pending}
            onPress={() => void save()}
          />
        </CardFooter>
      </Card>
    </>
  )
}

/** The value `Select` shows for an offer field left empty. */
const noOffer = "none"

function SiteField({
  control,
  value,
  error,
  disabled,
  offerOwnerId,
  onChange,
}: {
  readonly control: SiteFormControl
  readonly value: BusinessSiteValues[string]
  /** Already translated. */
  readonly error: string | undefined
  readonly disabled: boolean
  readonly offerOwnerId: OwnerId
  readonly onChange: (value: BusinessSiteValues[string]) => void
}) {
  const { language } = useTranslation()
  const label = localizedText(control.field.label, language)
  switch (control.kind) {
    case "input":
    case "textarea": {
      const props = {
        ...control.input,
        value: typeof value === "string" ? value : "",
        disabled,
        invalid: error !== undefined,
        onChangeText: onChange,
      }
      return (
        <Field>
          <FieldLabel>{label}</FieldLabel>
          {control.kind === "input" ? (
            <Input {...props} />
          ) : (
            <Textarea {...props} />
          )}
          <FieldError>{error}</FieldError>
        </Field>
      )
    }
    case "switch":
      return (
        <SwitchRow
          label={label}
          checked={switchValue(control.field, value)}
          disabled={disabled}
          onCheckedChange={onChange}
        />
      )
    case "select": {
      const items = Object.fromEntries(
        control.field.options.map((option) => [
          option.value,
          localizedText(option.label, language),
        ])
      )
      return (
        <ChoiceField
          label={label}
          value={typeof value === "string" ? value : null}
          items={items}
          error={error}
          disabled={disabled}
          onChange={onChange}
        />
      )
    }
    case "offer":
      return (
        <OfferField
          label={label}
          value={typeof value === "string" ? value : null}
          error={error}
          disabled={disabled}
          offerOwnerId={offerOwnerId}
          onChange={onChange}
        />
      )
    case "openingHours":
      return <OpeningHoursField label={label} />
  }
}

/** A select over `items` (value → label, already translated), in their order. */
function ChoiceField({
  label,
  value,
  items,
  error,
  disabled,
  description,
  onChange,
}: {
  readonly label: string
  readonly value: string | null
  readonly items: Readonly<Record<string, string>>
  readonly error: string | undefined
  readonly disabled: boolean
  readonly description?: string
  readonly onChange: (value: string) => void
}) {
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <Select
        value={value}
        items={items}
        disabled={disabled}
        onValueChange={onChange}
      >
        <SelectTrigger fullWidth aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent title={label}>
          <SelectGroup>
            {Object.entries(items).map(([itemValue, itemLabel]) => (
              <SelectItem key={itemValue} value={itemValue}>
                {itemLabel}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      {description === undefined ? null : (
        <FieldDescription>{description}</FieldDescription>
      )}
      <FieldError>{error}</FieldError>
    </Field>
  )
}

/**
 * The account's offers to pick one from, or none; the site gets the chosen
 * one whole. While the offers switch is off they can be picked but not
 * edited, which the field says.
 */
function OfferField({
  label,
  value,
  error,
  disabled,
  offerOwnerId,
  onChange,
}: {
  readonly label: string
  readonly value: string | null
  readonly error: string | undefined
  readonly disabled: boolean
  readonly offerOwnerId: OwnerId
  readonly onChange: (value: string | null) => void
}) {
  const { t } = useTranslation()
  const offersEnabled = useFeatureEnabled("offerEnabled")
  const { data: offers } = useEvoluQuery(offersQuery(offerOwnerId))
  const items = {
    [noOffer]: t("settings.website.offer.none"),
    ...Object.fromEntries(offers.map((offer) => [offer.id, offer.name])),
  }
  return (
    <ChoiceField
      label={label}
      value={value ?? noOffer}
      items={items}
      error={error}
      disabled={disabled}
      description={offersEnabled ? undefined : t("settings.website.offer.off")}
      onChange={(next) => onChange(next === noOffer ? null : next)}
    />
  )
}

/**
 * No input: the site gets the account's opening hours, edited under
 * Settings, or a note while their switch is off.
 */
function OpeningHoursField({ label }: { readonly label: string }) {
  const { t } = useTranslation()
  const enabled = useFeatureEnabled("openingHoursEnabled")
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      {enabled ? (
        <Button
          variant="secondary"
          label={t("settings.website.openingHours.edit")}
          onPress={() => router.push("/settings/opening-hours")}
        />
      ) : (
        <FieldDescription>
          {t("settings.website.openingHours.off")}
        </FieldDescription>
      )}
    </Field>
  )
}
