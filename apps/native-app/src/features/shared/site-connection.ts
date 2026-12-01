import {
  knownSiteTemplateFields,
  type SiteTemplateManifest,
  SiteTemplateManifestJson,
} from "@payky/core/integrations/business-site/site-template-contract"
import {
  type BusinessSiteValues,
  BusinessSiteValuesJson,
} from "@payky/core/modules/business-site/business-site-types"
import { z } from "zod"

/** What these read of a `businessSiteConnection` row. */
interface StoredConnection {
  readonly url: string
  readonly manifestJson: string
  readonly valuesJson: string
}

/**
 * A site connection's manifest, `null` when this version cannot read it (a
 * newer contract), and its form values, none when they do not decode.
 */
export const readSiteConnection = (
  connection: StoredConnection
): {
  readonly manifest: SiteTemplateManifest | null
  readonly values: BusinessSiteValues
} => {
  const manifest = z.safeDecode(
    SiteTemplateManifestJson,
    connection.manifestJson
  )
  const values = z.safeDecode(BusinessSiteValuesJson, connection.valuesJson)
  return {
    manifest: manifest.success ? manifest.data : null,
    values: values.success ? values.data : {},
  }
}

/** The site's slug: its URL's last segment (`parsePairingLink`). */
const siteSlug = (url: string): string => url.slice(url.lastIndexOf("/") + 1)

/**
 * What the app names a connected site by: the value of its template's `name`
 * field when it has one filled in, else its slug.
 */
export const siteConnectionName = (connection: StoredConnection): string => {
  const { manifest, values } = readSiteConnection(connection)
  const name = values.name
  return manifest?.fields.some((field) => field.key === "name") === true &&
    typeof name === "string" &&
    name.trim() !== ""
    ? name.trim()
    : siteSlug(connection.url)
}

/** The offers a connection's `offer` fields pick, by id. */
const siteOfferIds = (connection: StoredConnection): ReadonlySet<string> => {
  const { manifest, values } = readSiteConnection(connection)
  if (manifest === null) return new Set()
  return new Set(
    knownSiteTemplateFields(manifest).fields.flatMap((field) => {
      const value = values[field.key]
      return field.type === "offer" && typeof value === "string" ? [value] : []
    })
  )
}

/** The connections whose form picks `offerId` in an `offer` field. */
export const sitesShowingOffer = <Connection extends StoredConnection>(
  connections: ReadonlyArray<Connection>,
  offerId: string
): ReadonlyArray<Connection> =>
  connections.filter((connection) => siteOfferIds(connection).has(offerId))

/** Whether any connection's form picks an offer at all. */
export const someSiteShowsAnOffer = (
  connections: ReadonlyArray<StoredConnection>
): boolean =>
  connections.some((connection) => siteOfferIds(connection).size > 0)
