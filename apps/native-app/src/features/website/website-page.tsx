import { type InferRow, type SharedOwner, sqliteTrue } from "@evolu/common"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { optionalTextCodec } from "@payky/app-shared/inline-edit-codecs"
import { checkSiteSlug } from "@payky/core/integrations/business-site/business-site-client"
import { saveBusinessSite } from "@payky/core/modules/business-site/business-site-actions"
import { businessSiteQuery } from "@payky/core/modules/business-site/business-site-queries"
import { validateSiteSlug } from "@payky/core/modules/business-site/business-site-types"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { useQuery } from "@tanstack/react-query"
import { Redirect } from "expo-router"
import { useAtomValue } from "jotai"
import ExternalLink from "lucide-react-native/icons/external-link"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { useState } from "react"
import { Linking } from "react-native"
import { Text, XStack } from "tamagui"
import { z } from "zod"
import { accountAtom } from "../../atoms/account.ts"
import { businessSiteOwnerAtom } from "../../atoms/business-site.ts"
import { CopyLink } from "../../components/copy-link.tsx"
import { FadeHeader } from "../../components/fade-header.tsx"
import { MenuBarSpacer } from "../../components/menu-nav.tsx"
import { Screen } from "../../components/screen.tsx"
import { SwitchRow } from "../../components/switch-row.tsx"
import {
  Alert,
  AlertAction,
  AlertDescription,
} from "../../components/ui/alert.tsx"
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
import { Textarea } from "../../components/ui/textarea.tsx"
import { nativeEnv } from "../../core/native-env.ts"
import { useAppRun } from "../../hooks/use-app-run.ts"
import { useDebouncedValue } from "../../hooks/use-debounced-value.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useFeatureEnabled } from "../../hooks/use-feature-enabled.ts"
import { useInlineChoice } from "../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import {
  type SiteRegistration,
  useSiteRegistration,
} from "../../hooks/use-site-registration.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { fontSize } from "../../theme/tokens.ts"
import {
  isSaveableSlug,
  type SlugFieldStatus,
  siteUrl,
  slugFieldStatus,
} from "./website-registration.ts"

/**
 * The Website tab, Finito only: the business's public page at
 * `sites.finito.fit/<slug>` (`siteUrl`), written under the account's site
 * owner (see `businessSiteOwnerAtom`) and registered with the site after each
 * save. A tab's root screen, so no Back, with the bar under it, and only
 * while the account's website switch is on (navigation/0007); off, or in a
 * demo account, which never syncs (demo-data/0001), it sends the user home.
 */
export function WebsitePage() {
  const { t } = useTranslation()
  const account = useAtomValue(accountAtom)
  if (!useFeatureEnabled("websiteEnabled")) return <Redirect href="/" />
  return (
    <Screen footer={<MenuBarSpacer />}>
      <FadeHeader title={t("settings.website.title")} startAddon={null} />
      <WebsiteSettings key={account.id} />
    </Screen>
  )
}

function WebsiteSettings() {
  const owner = useAtomValue(businessSiteOwnerAtom)
  const siteQuery = businessSiteQuery(owner.id)
  usePreloadEvoluQueries([siteQuery, legalEntityQuery])
  const [site] = useEvoluQuery(siteQuery).data
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  return (
    <>
      <SiteForm
        // Seeded once from the row, so seeded again when it first arrives:
        // on a second device the screen may open before the site owner has
        // synced, and a save from empty fields would wipe every column.
        key={site === undefined ? "new" : "saved"}
        owner={owner}
        site={site ?? null}
        publicName={legalEntity?.publicName ?? null}
      />
      {site === undefined || site.slug === null ? null : (
        <SiteStatus
          owner={owner}
          slug={site.slug}
          updatedAt={site.updatedAt}
          published={site.published === sqliteTrue}
        />
      )}
    </>
  )
}

type SiteRow = InferRow<ReturnType<typeof businessSiteQuery>>

const textFields = [
  "name",
  "description",
  "address",
  "phone",
  "email",
  "openingHours",
] as const
type TextField = (typeof textFields)[number]

const textFieldLabels = {
  name: "settings.website.name.label",
  description: "settings.website.description.label",
  address: "settings.website.address.label",
  phone: "settings.website.phone.label",
  email: "settings.website.email.label",
  openingHours: "settings.website.openingHours.label",
} as const satisfies Record<TextField, TranslationKey>

interface TextFieldInput {
  readonly multiline?: boolean
  readonly placeholder?: TranslationKey
  readonly keyboardType?: "phone-pad" | "email-address"
  readonly autoCapitalize?: "none"
  readonly autoCorrect?: boolean
}

/** How each field takes its text: the longer ones over several lines. */
const textFieldInputs: Readonly<Record<TextField, TextFieldInput>> = {
  name: {},
  description: { multiline: true },
  address: {},
  phone: { keyboardType: "phone-pad" },
  email: {
    keyboardType: "email-address",
    autoCapitalize: "none",
    autoCorrect: false,
  },
  openingHours: {
    multiline: true,
    placeholder: "settings.website.openingHours.placeholder",
  },
}

const slugMessages = {
  empty: undefined,
  own: "settings.website.slug.own",
  checking: "settings.website.slug.checking",
  unchecked: undefined,
  available: "settings.website.slug.available",
  invalid: "settings.website.slug.invalid",
  reserved: "settings.website.slug.reserved",
  taken: "settings.website.slug.taken",
} as const satisfies Record<SlugFieldStatus, TranslationKey | undefined>

const slugErrors: ReadonlySet<SlugFieldStatus> = new Set([
  "invalid",
  "reserved",
  "taken",
])

const decodeText = (text: string) => z.safeDecode(optionalTextCodec, text)

/**
 * The address and the page's text, saved together; the Published switch
 * writes only itself. The name starts as the business's public name
 * (onboarding/0016) until the site has one.
 */
function SiteForm({
  owner,
  site,
  publicName,
}: {
  readonly owner: SharedOwner
  readonly site: SiteRow | null
  readonly publicName: string | null
}) {
  const { t } = useTranslation()
  const appRun = useAppRun()
  const runToast = useRunToast()
  const savedSlug = site?.slug ?? null
  const [slug, setSlug] = useState(savedSlug ?? "")
  const [texts, setTexts] = useState<Readonly<Record<TextField, string>>>(
    () => ({
      name: site?.name ?? publicName ?? "",
      description: site?.description ?? "",
      address: site?.address ?? "",
      phone: site?.phone ?? "",
      email: site?.email ?? "",
      openingHours: site?.openingHours ?? "",
    })
  )
  const [pending, setPending] = useState(false)

  const debouncedSlug = useDebouncedValue(slug, 400)
  const check = useQuery({
    queryKey: ["businessSite", "slug", debouncedSlug],
    enabled: validateSiteSlug(debouncedSlug).ok && debouncedSlug !== savedSlug,
    queryFn: async () => {
      await using run = appRun()
      const result = await run(
        checkSiteSlug({
          baseUrl: nativeEnv.EXPO_PUBLIC_FINITO_SITES_URL,
          slug: debouncedSlug,
        })
      )
      if (!result.ok) throw result.error
      return result.value.status
    },
    retry: false,
    staleTime: 30_000,
  })
  const slugStatus = slugFieldStatus({
    slug,
    savedSlug,
    availability:
      debouncedSlug !== slug ? undefined : check.isError ? null : check.data,
  })
  const slugMessage = slugMessages[slugStatus]
  const slugError = slugErrors.has(slugStatus)
  const tooLong = textFields.filter(
    (field) => !decodeText(texts[field]).success
  )

  const published = useInlineChoice(
    site === null || site.published === sqliteTrue,
    (next) =>
      runToast(async (run) => {
        if (site === null || site.slug === null) return
        await run.ok(
          saveBusinessSite({ ...site, owner, slug: site.slug, published: next })
        )
      })
  )

  const save = async () => {
    const valid = validateSiteSlug(slug)
    if (!valid.ok) return
    const text = (field: TextField) => {
      const decoded = decodeText(texts[field])
      return decoded.success ? decoded.data : null
    }
    setPending(true)
    await runToast(async (run) => {
      await run.ok(
        saveBusinessSite({
          owner,
          slug: valid.value,
          // The first save publishes; later ones keep the switch's choice.
          published: published.value,
          name: text("name"),
          description: text("description"),
          address: text("address"),
          phone: text("phone"),
          email: text("email"),
          openingHours: text("openingHours"),
        })
      )
    })
    setPending(false)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("settings.website.form.title")}</CardTitle>
        <CardDescription>
          {t("settings.website.form.description")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <Field>
            <FieldLabel>{t("settings.website.slug.label")}</FieldLabel>
            <Input
              value={slug}
              disabled={pending}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              placeholder={t("settings.website.slug.placeholder")}
              invalid={slugError}
              onChangeText={(next) => setSlug(next.trim().toLowerCase())}
            />
            {slugMessage === undefined ? null : slugError ? (
              <FieldError>{t(slugMessage)}</FieldError>
            ) : (
              <FieldDescription>
                {t(slugMessage, { url: siteUrl(slug) })}
              </FieldDescription>
            )}
          </Field>
          {textFields.map((field) => {
            const { multiline, placeholder, ...input } = textFieldInputs[field]
            const props = {
              ...input,
              value: texts[field],
              disabled: pending,
              invalid: tooLong.includes(field),
              placeholder:
                placeholder === undefined ? undefined : t(placeholder),
              onChangeText: (next: string) =>
                setTexts((current) => ({ ...current, [field]: next })),
            }
            return (
              <Field key={field}>
                <FieldLabel>{t(textFieldLabels[field])}</FieldLabel>
                {multiline ? <Textarea {...props} /> : <Input {...props} />}
                <FieldError>
                  {tooLong.includes(field)
                    ? t("settings.website.tooLong")
                    : undefined}
                </FieldError>
              </Field>
            )
          })}
          <SwitchRow
            label={t("settings.website.published.label")}
            description={t("settings.website.published.description")}
            checked={published.value}
            disabled={site === null || published.saving || pending}
            onCheckedChange={(next) => void published.choose(next)}
          />
        </FieldGroup>
      </CardContent>
      <CardFooter justify="flex-end">
        <Button
          label={t("settings.website.save")}
          pending={pending}
          disabled={
            !isSaveableSlug(slugStatus) ||
            tooLong.length > 0 ||
            published.saving
          }
          onPress={() => void save()}
        />
      </CardFooter>
    </Card>
  )
}

const registrationMessages = {
  taken: "settings.website.status.taken",
  reserved: "settings.website.status.reserved",
  invalid: "settings.website.status.invalid",
  waitingForSync: "settings.website.status.waitingForSync",
} as const satisfies Record<
  Exclude<SiteRegistration["status"], "live">,
  TranslationKey
>

/**
 * Where the saved site stands: the registration `AppEvoluConsumers` runs for
 * every save (`useSiteRegistration`), read by the same query.
 */
function SiteStatus({
  owner,
  slug,
  updatedAt,
  published,
}: {
  readonly owner: SharedOwner
  readonly slug: string
  readonly updatedAt: string | null
  readonly published: boolean
}) {
  const { t } = useTranslation()
  const registration = useSiteRegistration({ owner, slug, updatedAt })
  const outcome = registration.data
  const retry = (
    <AlertAction>
      <Button
        size="sm"
        variant="outline"
        label={t("settings.website.status.retry")}
        onPress={() => void registration.refetch()}
      />
    </AlertAction>
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("settings.website.status.title")}</CardTitle>
      </CardHeader>
      <CardContent>
        {registration.isFetching ? (
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
          >
            {t("settings.website.status.registering")}
          </Text>
        ) : registration.isError ? (
          <Alert variant="destructive" icon={TriangleAlert}>
            <AlertDescription>
              {t("settings.website.status.failed")}
            </AlertDescription>
            {retry}
          </Alert>
        ) : outcome === undefined ? null : outcome.status === "live" ? (
          <LiveSite url={outcome.url} published={published} />
        ) : (
          <Alert
            variant={
              outcome.status === "waitingForSync" ? "warning" : "destructive"
            }
            icon={TriangleAlert}
          >
            <AlertDescription>
              {t(registrationMessages[outcome.status], { url: siteUrl(slug) })}
            </AlertDescription>
            {outcome.status === "waitingForSync" ? retry : null}
          </Alert>
        )}
      </CardContent>
    </Card>
  )
}

function LiveSite({
  url,
  published,
}: {
  readonly url: string
  readonly published: boolean
}) {
  const { t } = useTranslation()
  return (
    <>
      <XStack items="center" gap={4}>
        <Text
          flex={1}
          minW={0}
          numberOfLines={1}
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
        >
          {url}
        </Text>
        <CopyLink
          value={url}
          aria-label={t("settings.website.status.copy")}
          copied={t("settings.website.status.copied")}
          failed={t("settings.website.status.copyFailed")}
          size="icon"
        />
        <Button
          size="icon"
          variant="ghost"
          aria-label={t("settings.website.status.open")}
          iconStart={ExternalLink}
          onPress={() => void Linking.openURL(url)}
        />
      </XStack>
      {published ? null : (
        <Text
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
        >
          {t("settings.website.status.unpublished")}
        </Text>
      )}
    </>
  )
}
