import type { DateIso } from "@evolu/common"
import {
  knownSiteTemplateFields,
  type PublicOffer,
  type PublicOpeningHours,
  type SiteContent,
  type SiteContentVersions,
  type SiteFieldValue,
  type SiteTemplateManifest,
  siteContentValuesSchema,
} from "../../integrations/business-site/site-template-contract.ts"
import type { BusinessSiteValues } from "./business-site-types.ts"

const latest = (a: DateIso, b: DateIso | null): DateIso =>
  b !== null && b > a ? b : a

/**
 * What a connection pushes to its site: a value for each field of a type
 * this version knows, in the manifest's order. An `offer` field carries the
 * chosen offer, null when it is gone; an `openingHours` field the account's
 * hours. A stored value the template no longer takes, as when a field
 * changed its type or a select lost an option, goes as null, since the site
 * would refuse the whole push for it. `versions` carries the latest change
 * of each part the content is composed from, which the site orders pushes
 * by, and `version` the latest of them, so two devices with the same synced
 * state compose the same content.
 */
export const composeSiteContent = ({
  manifest,
  values,
  published,
  offers,
  openingHours,
  versions,
}: {
  readonly manifest: SiteTemplateManifest
  readonly values: BusinessSiteValues
  readonly published: boolean
  /** The chosen offers by id, as `toPublicOffer` gives them. */
  readonly offers: ReadonlyMap<string, PublicOffer>
  /** The account's hours, null while it has none. */
  readonly openingHours: PublicOpeningHours | null
  /**
   * The connection row's `updatedAt ?? createdAt`,
   * `offerOwnerVersionQuery`'s and `openingHoursOwnerVersionQuery`'s.
   */
  readonly versions: SiteContentVersions
}): SiteContent => {
  const composed = knownSiteTemplateFields(manifest).fields.map(
    (field): readonly [string, SiteFieldValue] => {
      const value = values[field.key] ?? null
      switch (field.type) {
        case "openingHours":
          return [field.key, openingHours]
        case "offer":
          return [
            field.key,
            typeof value === "string" ? (offers.get(value) ?? null) : null,
          ]
        default:
          return [field.key, value]
      }
    }
  )
  const checked = siteContentValuesSchema(manifest).safeParse(
    Object.fromEntries(composed)
  )
  const refused = new Set(
    checked.success ? [] : checked.error.issues.map((issue) => issue.path[0])
  )
  return {
    contract: 1,
    version: latest(
      latest(versions.connection, versions.offers),
      versions.openingHours
    ),
    versions,
    published,
    values: Object.fromEntries(
      composed.map(([key, value]) => [key, refused.has(key) ? null : value])
    ),
  }
}
