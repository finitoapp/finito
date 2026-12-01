import { DateIso, err, type InferRow, ok, type Result } from "@evolu/common"
import { z } from "zod"
import type { DeviceLanguage } from "../../evolu/device-client.ts"
import {
  type SiteSlug,
  type SiteSlugRejection,
  validateSiteSlug,
} from "../../modules/business-site/business-site-types.ts"
import { CountryCodeSchema } from "../../modules/legal-entity/legal-entity-types.ts"
import type { offerDetailQuery } from "../../modules/offer/offer-queries.ts"
import {
  OfferLineAvailabilitySchema,
  OfferStatusSchema,
} from "../../modules/offer/offer-types.ts"
import {
  isOfferLineShown,
  isOfferLive,
} from "../../modules/offer/offer-utils.ts"
import {
  type OpeningHoursData,
  OpeningHoursExceptionId,
  OpeningHoursSeasonId,
  OpeningIntervalsSchema,
  OpeningWeekSchema,
} from "../../modules/opening-hours/opening-hours-types.ts"
import {
  DateStringSchema,
  FiatCurrencySchema,
  IntegerSchema,
  NonEmptyString255Schema,
  TimestampMsSchema,
} from "../../modules/shared/schema.ts"
import { jsonCodec } from "../../zod-utils.ts"

/*
 * The site API of a business site (`<site url>/api`, served by
 * `apps/business-site`) and the template manifests it hands out, shared by
 * its route handlers and Finito. Every outcome below is a 200 answer; an HTTP
 * error (401, 413, 422, 503) means the request or the site failed.
 */

const LabelSchema = z.string().min(1).max(255)

/** A text a template shows Finito's merchant, in each app language it has. */
export const LocalizedTextSchema = z.object({
  en: LabelSchema,
  cs: LabelSchema.optional(),
  sk: LabelSchema.optional(),
  vi: LabelSchema.optional(),
})
export type LocalizedText = z.output<typeof LocalizedTextSchema>

/** `text` in `language`, else in English. */
export const localizedText = (
  text: LocalizedText,
  language: DeviceLanguage
): string => text[language] ?? text.en

/** A field's key in a manifest and in the pushed values. */
export const SiteTemplateFieldKeySchema = z
  .string()
  .regex(/^[a-z][a-zA-Z0-9]{0,39}$/u)

/** A text field's limit when the manifest sets none, and the most it may set. */
export const siteTextMaxLength = { text: 255, longText: 2000 } as const

const fieldBase = {
  key: SiteTemplateFieldKeySchema,
  label: LocalizedTextSchema,
}
const required = z.boolean().optional()

const SelectOptionsSchema = z
  .array(
    z.object({ value: z.string().min(1).max(255), label: LocalizedTextSchema })
  )
  .min(1)
  .readonly()
  .refine(
    (options) =>
      new Set(options.map((option) => option.value)).size === options.length,
    "Option values must be unique."
  )

/**
 * One field of a template's form, of a type this version knows. `required`
 * is the form's rule only (`missingRequiredSiteFields`); the site takes null
 * for any field.
 */
export const SiteTemplateFieldSchema = z.discriminatedUnion("type", [
  z.object({
    ...fieldBase,
    type: z.literal("text"),
    required,
    maxLength: z.int().min(1).max(siteTextMaxLength.text).optional(),
  }),
  z.object({
    ...fieldBase,
    type: z.literal("longText"),
    required,
    maxLength: z.int().min(1).max(siteTextMaxLength.longText).optional(),
  }),
  z.object({
    ...fieldBase,
    type: z.enum(["url", "email", "phone"]),
    required,
  }),
  z.object({
    ...fieldBase,
    type: z.literal("boolean"),
    default: z.boolean().optional(),
  }),
  z.object({
    ...fieldBase,
    type: z.literal("select"),
    required,
    options: SelectOptionsSchema,
  }),
  /** Finito offers a select of the account's offers and sends the chosen one. */
  z.object({ ...fieldBase, type: z.literal("offer"), required }),
  /** No input: Finito sends the account's opening hours. */
  z.object({ ...fieldBase, type: z.literal("openingHours") }),
])
export type SiteTemplateField = z.output<typeof SiteTemplateFieldSchema>

const knownFieldTypes = {
  text: true,
  longText: true,
  url: true,
  email: true,
  phone: true,
  boolean: true,
  select: true,
  offer: true,
  openingHours: true,
} satisfies Record<SiteTemplateField["type"], true>

const isKnownFieldType = (type: string): boolean =>
  Object.hasOwn(knownFieldTypes, type)

const isKnownField = (
  field: SiteTemplateManifest["fields"][number]
): field is SiteTemplateField => isKnownFieldType(field.type)

/**
 * A field of a type a newer template has and this version does not know,
 * kept whole so the stored manifest still holds it once Finito learns the
 * type. Branded, so a template's own manifest cannot name a misspelt type.
 */
const UnknownSiteTemplateFieldSchema = z.looseObject({
  key: SiteTemplateFieldKeySchema,
  type: z
    .string()
    .refine((type) => !isKnownFieldType(type))
    .brand<"UnknownSiteTemplateFieldType">(),
})

/**
 * What a template asks for, as the site serves it and Finito stores it
 * (`SiteTemplateManifestJson`). Forward compatible: a field of an unknown
 * type is kept but skipped (`knownSiteTemplateFields`), while a field of a
 * known type that does not parse fails the whole manifest.
 */
export const SiteTemplateManifestSchema = z.object({
  contract: z.literal(1),
  template: z.string().min(1).max(64),
  /** Changes whenever the fields change. */
  revision: z.string().min(1).max(64),
  name: LocalizedTextSchema,
  fields: z
    .array(z.union([SiteTemplateFieldSchema, UnknownSiteTemplateFieldSchema]))
    .max(50)
    .readonly()
    .refine(
      (fields) =>
        new Set(fields.map((field) => field.key)).size === fields.length,
      "Field keys must be unique."
    ),
})
export type SiteTemplateManifest = z.output<typeof SiteTemplateManifestSchema>

/** A manifest in an Evolu string column. */
export const SiteTemplateManifestJson = jsonCodec(SiteTemplateManifestSchema)

/**
 * The fields this version can show and fill, in order, and how many it
 * skipped for a type it does not know (Finito then asks to be updated).
 */
export const knownSiteTemplateFields = (
  manifest: SiteTemplateManifest
): {
  readonly fields: ReadonlyArray<SiteTemplateField>
  readonly skippedFields: number
} => {
  const fields = manifest.fields.filter(isKnownField)
  return { fields, skippedFields: manifest.fields.length - fields.length }
}

const PublicOfferLineSchema = z.object({
  name: NonEmptyString255Schema,
  description: NonEmptyString255Schema.nullable(),
  currency: FiatCurrencySchema,
  /** Minor units. */
  unitAmount: IntegerSchema,
  availability: OfferLineAvailabilitySchema.nullable(),
  /** Resolved through the product library where it is shown (offer/0005). */
  libraryProductId: NonEmptyString255Schema.nullable(),
})

/** An instant a JavaScript `Date` holds, so the site can format it. */
const DateTimestampMsSchema = TimestampMsSchema.max(8_640_000_000_000_000)

/**
 * An offer as Finito pushes it for an `offer` field: its sections and lines
 * in order, with no ids. Hidden lines and the validity are sent as they
 * are; the site decides what shows at render time (`shownPublicOffer`).
 */
export const PublicOfferSchema = z.object({
  name: NonEmptyString255Schema,
  status: OfferStatusSchema,
  validFrom: DateTimestampMsSchema.nullable(),
  validTo: DateTimestampMsSchema.nullable(),
  sections: z.array(
    z.object({
      name: NonEmptyString255Schema,
      lines: z.array(PublicOfferLineSchema),
    })
  ),
})
export type PublicOffer = z.output<typeof PublicOfferSchema>

/** An offer read by `offerDetailQuery`, as Finito pushes it. */
export const toPublicOffer = (
  offer: InferRow<ReturnType<typeof offerDetailQuery>>
): PublicOffer => ({
  name: offer.name,
  status: offer.status,
  validFrom: offer.validFrom,
  validTo: offer.validTo,
  sections: offer.sections.map((section) => ({
    name: section.name,
    lines: section.lines.map((line) => ({
      name: line.name,
      description: line.description,
      currency: line.currency,
      unitAmount: line.unitAmount,
      availability: line.availability,
      libraryProductId: line.libraryProductId,
    })),
  })),
})

/**
 * `offer` as the site shows it at `now` (epoch ms): null unless it is live
 * (`isOfferLive`), else without its hidden lines and the sections they leave
 * empty. A sold-out line stays, marked by its `availability`.
 */
export const shownPublicOffer = (
  offer: PublicOffer,
  now: number
): PublicOffer | null =>
  isOfferLive(offer, now)
    ? {
        ...offer,
        sections: offer.sections
          .map((section) => ({
            ...section,
            lines: section.lines.filter(isOfferLineShown),
          }))
          .filter((section) => section.lines.length > 0),
      }
    : null

/**
 * An account's opening hours as Finito pushes them for an `openingHours`
 * field: the rules, not computed days, so the site calls `openingHoursOn`
 * with the parsed value at render time and nothing is pushed when the day
 * changes. It is `OpeningHoursData`, so Finito builds it with
 * `decodeOpeningHours`; the ids stay, because `openingHoursOn` breaks ties
 * between overlapping rules by them.
 */
export const PublicOpeningHoursSchema = z.object({
  week: OpeningWeekSchema,
  publicHolidaysCountry: CountryCodeSchema.nullable(),
  seasons: z.array(
    z.object({
      id: OpeningHoursSeasonId,
      name: NonEmptyString255Schema.nullable(),
      validFrom: DateStringSchema,
      validTo: DateStringSchema,
      week: OpeningWeekSchema,
    })
  ),
  exceptions: z.array(
    z.object({
      id: OpeningHoursExceptionId,
      dateFrom: DateStringSchema,
      dateTo: DateStringSchema,
      intervals: OpeningIntervalsSchema,
      note: NonEmptyString255Schema.nullable(),
    })
  ),
}) satisfies z.ZodType<OpeningHoursData>
export type PublicOpeningHours = z.output<typeof PublicOpeningHoursSchema>

/** One pushed value; which one a field takes is `siteContentValuesSchema`'s. */
export type SiteFieldValue =
  | string
  | boolean
  | null
  | PublicOffer
  | PublicOpeningHours

const DateIsoSchema = z.custom<DateIso>((value) => DateIso.is(value))

/**
 * The latest change of each part a push is composed from, null while it has
 * none: the connection row, the offer owner's tables and the opening hours
 * owner's.
 */
export const SiteContentVersionsSchema = z.object({
  connection: DateIsoSchema,
  offers: DateIsoSchema.nullable(),
  openingHours: DateIsoSchema.nullable(),
})
export type SiteContentVersions = z.output<typeof SiteContentVersionsSchema>

/**
 * What Finito pushes to `PUT <site url>/api/content`. `versions` orders the
 * pushes (`isStaleSiteContent`); `version`, their latest, is what the site
 * answers as `contentVersion`. `published` is the merchant's switch, not a
 * manifest field. The values are checked against the template by
 * `siteContentSchema(manifest)`.
 */
export const SiteContentSchema = z.object({
  contract: z.literal(1),
  version: DateIsoSchema,
  versions: SiteContentVersionsSchema,
  published: z.boolean(),
  values: z.record(
    z.string(),
    z.union([
      z.string(),
      z.boolean(),
      z.null(),
      PublicOfferSchema,
      PublicOpeningHoursSchema,
    ])
  ),
})
export type SiteContent = z.output<typeof SiteContentSchema>

/** Null, no change yet, is older than any change. */
const isOlder = (pushed: DateIso | null, stored: DateIso | null): boolean =>
  stored !== null && (pushed === null || pushed < stored)

/**
 * Whether a push is older than the content the site holds in any part, as
 * from a device that has synced the connection but not yet the offers or
 * the hours, so its menu or hours would go blank. Canonical `DateIso`
 * strings compare as the times they name.
 */
export const isStaleSiteContent = (
  pushed: SiteContentVersions,
  stored: SiteContentVersions
): boolean =>
  isOlder(pushed.connection, stored.connection) ||
  isOlder(pushed.offers, stored.offers) ||
  isOlder(pushed.openingHours, stored.openingHours)

/** The most a push may weigh; the site answers 413 above it. */
export const maxSiteContentBytes = 256 * 1024

const fieldValueSchema = (
  field: SiteTemplateField
): z.ZodType<Exclude<SiteFieldValue, null>> => {
  switch (field.type) {
    case "text":
    case "longText":
      return z.string().max(field.maxLength ?? siteTextMaxLength[field.type])
    case "url":
      return z.url({ protocol: /^https?$/u }).max(2000)
    case "email":
      return z.email().max(255)
    case "phone":
      return z.string().max(64)
    case "boolean":
      return z.boolean()
    case "select":
      return z.literal(field.options.map((option) => option.value))
    case "offer":
      return PublicOfferSchema
    case "openingHours":
      return PublicOpeningHoursSchema
  }
}

/**
 * The values a push may carry for `manifest`: each known field's value or
 * null, a missing key read as null, any other key dropped. `required` is not
 * enforced, so a template that gains a required field still takes the pushes
 * of a Finito that has not fetched its new manifest yet; the template renders
 * an empty value as absent.
 */
export const siteContentValuesSchema = (
  manifest: SiteTemplateManifest
): z.ZodType<Readonly<Record<string, SiteFieldValue>>> =>
  z.object(
    Object.fromEntries(
      knownSiteTemplateFields(manifest).fields.map((field) => [
        field.key,
        fieldValueSchema(field).nullable().default(null),
      ])
    )
  )

/** A push to a site of `manifest`'s template, as the site checks it. */
export const siteContentSchema = (manifest: SiteTemplateManifest) =>
  SiteContentSchema.extend({ values: siteContentValuesSchema(manifest) })

/**
 * The keys of the required fields `values` leaves empty (missing, null or
 * blank), for Finito's form; the site itself takes them empty.
 */
export const missingRequiredSiteFields = (
  manifest: SiteTemplateManifest,
  values: Readonly<Record<string, unknown>>
): ReadonlyArray<string> =>
  knownSiteTemplateFields(manifest)
    .fields.filter((field) => {
      if (!("required" in field) || field.required !== true) return false
      const value = values[field.key]
      return (
        value === undefined ||
        value === null ||
        (typeof value === "string" && value.trim() === "")
      )
    })
    .map((field) => field.key)

/** A pairing code or a site token: base64url, as the site mints them. */
const SiteSecretSchema = z.string().regex(/^[\w-]{1,128}$/u)

const SiteUrlSchema = z.url({ protocol: /^https?$/u })

/** The body of `POST <site url>/api/pair`. */
export const PairBusinessSiteRequestSchema = z.object({
  code: SiteSecretSchema,
})
export type PairBusinessSiteRequest = z.output<
  typeof PairBusinessSiteRequestSchema
>

/**
 * The answer to `POST <site url>/api/pair`. `invalid` covers a wrong, used or
 * expired code and an unknown or blocked site alike.
 */
export const PairBusinessSiteAnswerSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("paired"),
    /** Sent as `Authorization: Bearer` with every later request. */
    token: SiteSecretSchema,
    url: SiteUrlSchema,
    manifest: SiteTemplateManifestSchema,
  }),
  z.object({ status: z.literal("invalid") }),
])
export type PairBusinessSiteAnswer = z.output<
  typeof PairBusinessSiteAnswerSchema
>

/** The answer to `GET <site url>/api`; `contentVersion` is null before a push. */
export const BusinessSiteStateSchema = z.object({
  status: z.enum(["active", "blocked"]),
  url: SiteUrlSchema,
  manifest: SiteTemplateManifestSchema,
  contentVersion: DateIsoSchema.nullable(),
})
export type BusinessSiteState = z.output<typeof BusinessSiteStateSchema>

/**
 * The answer to `PUT <site url>/api/content`: `saved`, or `stale` when the
 * site holds a newer version; either names the template's current revision,
 * so a different one means the stored manifest is out of date.
 */
export const PublishSiteContentAnswerSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.enum(["saved", "stale"]),
    manifestRevision: z.string().min(1).max(64),
  }),
  z.object({ status: z.literal("blocked") }),
])
export type PublishSiteContentAnswer = z.output<
  typeof PublishSiteContentAnswerSchema
>

/** A site's API base: its URL plus `/api`. */
export const siteApiBaseUrl = (url: string): string => `${url}/api`

export interface PairingLink {
  /** The site's URL: the link without its fragment. */
  readonly url: string
  readonly slug: SiteSlug
  readonly code: string
}

export type PairingLinkRejection =
  | SiteSlugRejection
  | "foreignSite"
  | "missingCode"

/** `url` as a site's URL under `sitesUrl`: one valid slug, nothing more. */
const siteUnder = (
  url: URL,
  sitesUrl: URL
): Result<Omit<PairingLink, "code">, SiteSlugRejection | "foreignSite"> => {
  const basePath = sitesUrl.pathname.replace(/\/$/u, "")
  if (
    url.origin !== sitesUrl.origin ||
    !url.pathname.startsWith(`${basePath}/`)
  )
    return err("foreignSite")
  if (url.search !== "" || url.username !== "" || url.password !== "")
    return err("invalid")

  const slug = validateSiteSlug(url.pathname.slice(basePath.length + 1))
  if (!slug.ok) return slug
  return ok({
    url: `${sitesUrl.origin}${basePath}/${slug.value}`,
    slug: slug.value,
  })
}

/**
 * Reads a pairing link, `<sitesUrl>/<slug>#pair=<code>`, as an admin hands
 * it out. `sitesUrl` is Finito's configured sites host, so Finito never
 * pairs with, or pushes to, any other origin (`isSiteUrlUnder`). A link
 * with a query, with credentials, or with a path other than one valid slug
 * is `invalid`.
 */
export const parsePairingLink = (
  link: string,
  sitesUrl: string
): Result<PairingLink, PairingLinkRejection> => {
  const trimmed = link.trim()
  if (!URL.canParse(trimmed) || !URL.canParse(sitesUrl)) return err("invalid")
  const url = new URL(trimmed)
  const site = siteUnder(url, new URL(sitesUrl))
  if (!site.ok) return site

  const code = new URLSearchParams(url.hash.slice(1)).get("pair")
  if (code === null || code === "") return err("missingCode")
  if (!SiteSecretSchema.safeParse(code).success) return err("invalid")

  return ok({ ...site.value, code })
}

/**
 * Whether `url` is exactly a site's URL under `sitesUrl`, as pairing stores
 * it: the publish job pushes nowhere else, so a connection synced from a
 * build with another sites host keeps its token to itself.
 */
export const isSiteUrlUnder = (url: string, sitesUrl: string): boolean => {
  if (!URL.canParse(url) || !URL.canParse(sitesUrl)) return false
  const site = siteUnder(new URL(url), new URL(sitesUrl))
  return site.ok && site.value.url === url
}
