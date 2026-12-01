import { type Result, type SqliteBoolean, sqliteFalse } from "@evolu/common"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type { BusinessSiteApiError } from "@payky/core/integrations/business-site/business-site-client"
import {
  type BusinessSiteState,
  knownSiteTemplateFields,
  missingRequiredSiteFields,
  type PairingLinkRejection,
  type SiteContent,
  type SiteTemplateField,
  type SiteTemplateManifest,
  siteContentValuesSchema,
  siteTextMaxLength,
} from "@payky/core/integrations/business-site/site-template-contract"
import type {
  BusinessSiteLinkInvalidError,
  BusinessSitePairingRefusedError,
} from "@payky/core/modules/business-site/business-site-actions"
import type { BusinessSiteValues } from "@payky/core/modules/business-site/business-site-types"
import type { BadgeProps } from "../../components/ui/badge.tsx"

type FieldOf<Type extends SiteTemplateField["type"]> = Extract<
  SiteTemplateField,
  { readonly type: Type }
>

type TextFieldType = "text" | "longText" | "url" | "email" | "phone"

/** How a text field's input takes its text. */
export interface SiteTextInput {
  readonly keyboardType: "default" | "url" | "email-address" | "phone-pad"
  readonly autoCapitalize: "none" | "sentences"
  readonly autoCorrect: boolean
  /** The template's limit, which the input enforces; none where the site checks a format. */
  readonly maxLength: number | undefined
}

/** The control the site screen draws for a template field. */
export type SiteFormControl =
  | {
      readonly kind: "input" | "textarea"
      readonly field: FieldOf<TextFieldType>
      readonly input: SiteTextInput
    }
  | { readonly kind: "switch"; readonly field: FieldOf<"boolean"> }
  | { readonly kind: "select"; readonly field: FieldOf<"select"> }
  | { readonly kind: "offer"; readonly field: FieldOf<"offer"> }
  | { readonly kind: "openingHours"; readonly field: FieldOf<"openingHours"> }

const plain = { autoCapitalize: "sentences", autoCorrect: true } as const
const verbatim = { autoCapitalize: "none", autoCorrect: false } as const

const fieldControl = (field: SiteTemplateField): SiteFormControl => {
  switch (field.type) {
    case "text":
    case "longText":
      return {
        kind: field.type === "text" ? "input" : "textarea",
        field,
        input: {
          ...plain,
          keyboardType: "default",
          maxLength: field.maxLength ?? siteTextMaxLength[field.type],
        },
      }
    case "url":
      return {
        kind: "input",
        field,
        input: { ...verbatim, keyboardType: "url", maxLength: undefined },
      }
    case "email":
      return {
        kind: "input",
        field,
        input: {
          ...verbatim,
          keyboardType: "email-address",
          maxLength: undefined,
        },
      }
    case "phone":
      return {
        kind: "input",
        field,
        input: { ...verbatim, keyboardType: "phone-pad", maxLength: undefined },
      }
    case "boolean":
      return { kind: "switch", field }
    case "select":
      return { kind: "select", field }
    case "offer":
      return { kind: "offer", field }
    case "openingHours":
      return { kind: "openingHours", field }
  }
}

/**
 * The site screen's form for a template, in the manifest's order, and how
 * many fields it skipped for a type this version does not know.
 */
export const siteFormControls = (
  manifest: SiteTemplateManifest
): {
  readonly controls: ReadonlyArray<SiteFormControl>
  readonly skippedFields: number
} => {
  const { fields, skippedFields } = knownSiteTemplateFields(manifest)
  return { controls: fields.map(fieldControl), skippedFields }
}

/**
 * What the Published switch starts at: the stored choice, and on for a
 * connection never saved (`published` null), so its first save publishes.
 */
export const publishedSwitchValue = (published: SqliteBoolean | null) =>
  published !== sqliteFalse

/** What a switch shows: its value, else the field's default, else off. */
export const switchValue = (
  field: FieldOf<"boolean">,
  value: BusinessSiteValues[string] | undefined
): boolean => (typeof value === "boolean" ? value : (field.default ?? false))

const textTypes: ReadonlySet<SiteTemplateField["type"]> = new Set<
  SiteTemplateField["type"]
>(["text", "longText", "url", "email", "phone"])

/**
 * The values a save writes: each text trimmed, a blank one as null, and each
 * switch as it shows. Values of fields this version skips stay as they were.
 */
export const siteValuesToSave = (
  manifest: SiteTemplateManifest,
  values: BusinessSiteValues
): BusinessSiteValues => ({
  ...values,
  ...Object.fromEntries(
    knownSiteTemplateFields(manifest).fields.flatMap(
      (field): ReadonlyArray<readonly [string, BusinessSiteValues[string]]> => {
        const value = values[field.key]
        if (field.type === "boolean")
          return [[field.key, switchValue(field, value)]]
        if (!textTypes.has(field.type)) return []
        const text = typeof value === "string" ? value.trim() : ""
        return [[field.key, text === "" ? null : text]]
      }
    )
  ),
})

export type SiteFieldError = "required" | "invalid"

/**
 * Why each field a save would write cannot go, by key: a required field left
 * empty, or a value the template refuses (a malformed address, a select
 * option it no longer has). An offer's value is its id here, which the site
 * never sees, so offers and opening hours are checked only for being there.
 */
export const siteFormErrors = (
  manifest: SiteTemplateManifest,
  values: BusinessSiteValues
): Readonly<Partial<Record<string, SiteFieldError>>> => {
  const composed = Object.fromEntries(
    knownSiteTemplateFields(manifest).fields.map((field) => [
      field.key,
      field.type === "offer" || field.type === "openingHours"
        ? null
        : (values[field.key] ?? null),
    ])
  )
  const checked = siteContentValuesSchema(manifest).safeParse(composed)
  const invalid = checked.success
    ? []
    : checked.error.issues.map((issue) => String(issue.path[0]))
  return {
    ...Object.fromEntries(invalid.map((key) => [key, "invalid"])),
    ...Object.fromEntries(
      missingRequiredSiteFields(manifest, values).map((key) => [
        key,
        "required",
      ])
    ),
  }
}

/**
 * Where a connected site stands, as its API answers next to what this
 * device would push: `live` holds the latest content (`hidden` the same,
 * unpublished), `waiting` an older one or none, `disconnected` refuses the
 * token (ask for a new pairing link), `blocked` is taken down, and
 * `unreachable` answered nothing usable.
 */
export type SiteStatus =
  | "live"
  | "hidden"
  | "waiting"
  | "disconnected"
  | "blocked"
  | "unreachable"

export const siteStatus = (
  state: Result<BusinessSiteState, BusinessSiteApiError>,
  local: Pick<SiteContent, "version" | "published">
): SiteStatus => {
  if (!state.ok)
    return state.error.type === "BusinessSiteHttpError" &&
      state.error.status === 401
      ? "disconnected"
      : "unreachable"
  if (state.value.status === "blocked") return "blocked"
  // Canonical `DateIso` strings compare as the times they name.
  if (
    state.value.contentVersion === null ||
    state.value.contentVersion < local.version
  )
    return "waiting"
  return local.published ? "live" : "hidden"
}

/** Each status's badge, in the list and on the site's screen. */
export const siteStatusBadges = {
  live: { labelKey: "settings.website.status.live", variant: "default" },
  hidden: { labelKey: "settings.website.status.hidden", variant: "outline" },
  waiting: {
    labelKey: "settings.website.status.waiting",
    variant: "secondary",
  },
  disconnected: {
    labelKey: "settings.website.status.disconnected",
    variant: "destructive",
  },
  blocked: {
    labelKey: "settings.website.status.blocked",
    variant: "destructive",
  },
  unreachable: {
    labelKey: "settings.website.status.unreachable",
    variant: "outline",
  },
} as const satisfies Record<
  SiteStatus,
  {
    readonly labelKey: TranslationKey
    readonly variant: NonNullable<BadgeProps["variant"]>
  }
>

export type ConnectSiteError =
  | BusinessSiteLinkInvalidError
  | BusinessSitePairingRefusedError
  | BusinessSiteApiError

const linkRejectionKeys = {
  invalid: "settings.website.connect.error.invalid",
  // An admin cannot create a reserved slug, so the link is mistyped.
  reserved: "settings.website.connect.error.invalid",
  foreignSite: "settings.website.connect.error.foreignSite",
  missingCode: "settings.website.connect.error.missingCode",
} as const satisfies Record<PairingLinkRejection, TranslationKey>

const connectErrorKeys = {
  BusinessSitePairingRefused: "settings.website.connect.error.refused",
  BusinessSiteHttpError: "settings.website.connect.error.unreachable",
  BusinessSiteResponseError: "settings.website.connect.error.unreachable",
  FetchError: "settings.website.connect.error.unreachable",
} as const satisfies Record<
  Exclude<ConnectSiteError["type"], "BusinessSiteLinkInvalid">,
  TranslationKey
>

/** The message a failed connect shows under the pairing link. */
export const connectErrorKey = (error: ConnectSiteError): TranslationKey =>
  error.type === "BusinessSiteLinkInvalid"
    ? linkRejectionKeys[error.rejection]
    : connectErrorKeys[error.type]
