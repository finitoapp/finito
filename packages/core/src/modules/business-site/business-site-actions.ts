import {
  booleanToSqliteBoolean,
  err,
  ok,
  sqliteFalse,
  sqliteTrue,
  type Task,
} from "@evolu/common"
import { z } from "zod"
import type { EvoluOwnerDep, FetchDep } from "../../deps.ts"
import { defineError } from "../../error.ts"
import {
  type BusinessSiteApiError,
  pairBusinessSite,
} from "../../integrations/business-site/business-site-client.ts"
import {
  knownSiteTemplateFields,
  type PairingLinkRejection,
  type PublicOpeningHours,
  parsePairingLink,
  type SiteContent,
  type SiteTemplateManifest,
  SiteTemplateManifestJson,
  toPublicOffer,
} from "../../integrations/business-site/site-template-contract.ts"
import { deriveOfferOwner } from "../offer/offer-owner.ts"
import {
  offerDetailQuery,
  offerOwnerVersionQuery,
} from "../offer/offer-queries.ts"
import { OfferId } from "../offer/offer-types.ts"
import { deriveOpeningHoursOwner } from "../opening-hours/opening-hours-owner.ts"
import {
  openingHoursExceptionsQuery,
  openingHoursOwnerVersionQuery,
  openingHoursQuery,
  openingHoursSeasonsQuery,
} from "../opening-hours/opening-hours-queries.ts"
import type { OpeningHoursData } from "../opening-hours/opening-hours-types.ts"
import { decodeOpeningHours } from "../opening-hours/opening-hours-utils.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import { runMutationWithCompletion } from "../shared/evolu-utils.ts"
import { NonEmptyString255 } from "../shared/schema.ts"
import {
  type BusinessSiteConnectionQueryRow,
  businessSiteConnectionQuery,
} from "./business-site-queries.ts"
import {
  type BusinessSiteConnectionId,
  type BusinessSiteValues,
  BusinessSiteValuesJson,
  businessSiteConnectionId,
} from "./business-site-types.ts"
import { composeSiteContent } from "./business-site-utils.ts"

/*
 * The account's site connections (`businessSiteConnection`), written only
 * here (`business-site-isolation.test.ts`) and only under the app owner. The
 * token in them is a secret: never log it.
 */

const createBusinessSiteLinkInvalidError = defineError(
  "BusinessSiteLinkInvalid"
)<{ readonly rejection: PairingLinkRejection }>()
export type BusinessSiteLinkInvalidError = ReturnType<
  typeof createBusinessSiteLinkInvalidError
>

/** The site answered `invalid`: a wrong, used or expired code, or a site gone. */
const createBusinessSitePairingRefusedError = defineError(
  "BusinessSitePairingRefused"
)<{ readonly url: string }>()
export type BusinessSitePairingRefusedError = ReturnType<
  typeof createBusinessSitePairingRefusedError
>

/** A stored manifest this version cannot read, as a newer Finito could write. */
const createBusinessSiteManifestUnreadableError = defineError(
  "BusinessSiteManifestUnreadable"
)<{ readonly id: BusinessSiteConnectionId }>()
export type BusinessSiteManifestUnreadableError = ReturnType<
  typeof createBusinessSiteManifestUnreadableError
>

/**
 * A stored manifest with fields of a type this version does not know: its
 * push would leave them out, and the site would blank what a newer device
 * filled in.
 */
const createBusinessSiteManifestOutdatedError = defineError(
  "BusinessSiteManifestOutdated"
)<{ readonly id: BusinessSiteConnectionId }>()
export type BusinessSiteManifestOutdatedError = ReturnType<
  typeof createBusinessSiteManifestOutdatedError
>

/**
 * Pairs with the site a pairing link names and stores the connection: a new
 * one with no values and not yet published (`published` null), so the job
 * pushes it unpublished until the form's first save; one to a site already
 * connected gets the new token and manifest and keeps its values and its
 * Published switch. The site's URL is the link's, checked against
 * `sitesUrl`, never the one the site answers.
 */
export const connectBusinessSite =
  ({
    link,
    sitesUrl,
  }: {
    readonly link: string
    /** Finito's configured sites host, the only origin it pairs with. */
    readonly sitesUrl: string
  }): Task<
    BusinessSiteConnectionId,
    | BusinessSiteLinkInvalidError
    | BusinessSitePairingRefusedError
    | BusinessSiteApiError,
    EvoluDep & EvoluOwnerDep & FetchDep
  > =>
  async (run) => {
    const parsed = parsePairingLink(link, sitesUrl)
    if (!parsed.ok)
      return err(
        createBusinessSiteLinkInvalidError({ rejection: parsed.error })
      )
    const { url, code } = parsed.value

    const answer = await run(pairBusinessSite({ url, code }))
    if (!answer.ok) return answer
    if (answer.value.status === "invalid")
      return err(createBusinessSitePairingRefusedError({ url }))

    const { evolu, evoluOwner } = run.deps
    const id = businessSiteConnectionId(url)
    const [existing] = await evolu.loadQuery(
      businessSiteConnectionQuery(evoluOwner.id, id)
    )
    const paired = {
      id,
      url: NonEmptyString255(url),
      token: NonEmptyString255(answer.value.token),
      manifestJson: z.encode(SiteTemplateManifestJson, answer.value.manifest),
    }
    await runMutationWithCompletion((options) =>
      existing === undefined
        ? evolu.upsert(
            "businessSiteConnection",
            {
              ...paired,
              valuesJson: z.encode(BusinessSiteValuesJson, {}),
              published: null,
              isDeleted: sqliteFalse,
            },
            { ...options, owner: evoluOwner }
          )
        : evolu.update("businessSiteConnection", paired, {
            ...options,
            owner: evoluOwner,
          })
    )
    return ok(id)
  }

/** Saves a connection's form: its values, whole, and the Published switch. */
export const saveBusinessSiteForm =
  ({
    id,
    values,
    published,
  }: {
    readonly id: BusinessSiteConnectionId
    readonly values: BusinessSiteValues
    readonly published: boolean
  }): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    await runMutationWithCompletion((options) =>
      run.deps.evolu.update(
        "businessSiteConnection",
        {
          id,
          valuesJson: z.encode(BusinessSiteValuesJson, values),
          published: booleanToSqliteBoolean(published),
        },
        { ...options, owner: run.deps.evoluOwner }
      )
    )
    return ok()
  }

/** Stores the manifest the site now serves, after its template changed. */
export const setBusinessSiteManifest =
  ({
    id,
    manifest,
  }: {
    readonly id: BusinessSiteConnectionId
    readonly manifest: SiteTemplateManifest
  }): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    await runMutationWithCompletion((options) =>
      run.deps.evolu.update(
        "businessSiteConnection",
        { id, manifestJson: z.encode(SiteTemplateManifestJson, manifest) },
        { ...options, owner: run.deps.evoluOwner }
      )
    )
    return ok()
  }

/**
 * Forgets a connection. The site keeps its last content; switching Published
 * off first is what takes it down.
 */
export const disconnectBusinessSite =
  ({
    id,
  }: {
    readonly id: BusinessSiteConnectionId
  }): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    await runMutationWithCompletion((options) =>
      run.deps.evolu.update(
        "businessSiteConnection",
        { id, isDeleted: sqliteTrue },
        { ...options, owner: run.deps.evoluOwner }
      )
    )
    return ok()
  }

/** `OpeningHoursData` with mutable lists, as the contract's schema types it. */
const toPublicOpeningHours = (hours: OpeningHoursData): PublicOpeningHours => ({
  ...hours,
  seasons: [...hours.seasons],
  exceptions: [...hours.exceptions],
})

/**
 * Loads what `composeSiteContent` needs for a connection, under the owners
 * the app owner derives, and composes its content. Values that do not decode
 * count as none. A manifest this version cannot read, or one with fields it
 * skips, composes nothing until Finito is updated (the form says so).
 */
export const loadSiteContent =
  (
    connection: BusinessSiteConnectionQueryRow
  ): Task<
    SiteContent,
    BusinessSiteManifestUnreadableError | BusinessSiteManifestOutdatedError,
    EvoluDep & EvoluOwnerDep
  > =>
  async (run) => {
    const manifest = z.safeDecode(
      SiteTemplateManifestJson,
      connection.manifestJson
    )
    if (!manifest.success)
      return err(
        createBusinessSiteManifestUnreadableError({ id: connection.id })
      )
    const { fields, skippedFields } = knownSiteTemplateFields(manifest.data)
    if (skippedFields > 0)
      return err(createBusinessSiteManifestOutdatedError({ id: connection.id }))
    const decoded = z.safeDecode(BusinessSiteValuesJson, connection.valuesJson)
    const values = decoded.success ? decoded.data : {}

    const { evolu, evoluOwner } = run.deps
    const offerOwnerId = deriveOfferOwner(evoluOwner).id
    const hoursOwnerId = deriveOpeningHoursOwner(evoluOwner).id
    const offerIds = new Set(
      fields.flatMap((field) => {
        if (field.type !== "offer") return []
        const offerId = OfferId.safeParse(values[field.key])
        return offerId.success ? [offerId.data] : []
      })
    )
    const [offers, hours, seasons, exceptions, offerVersion, hoursVersion] =
      await Promise.all([
        Promise.all(
          [...offerIds].map((offerId) =>
            evolu.loadQuery(offerDetailQuery(offerOwnerId, offerId))
          )
        ),
        evolu.loadQuery(openingHoursQuery(hoursOwnerId)),
        evolu.loadQuery(openingHoursSeasonsQuery(hoursOwnerId)),
        evolu.loadQuery(openingHoursExceptionsQuery(hoursOwnerId)),
        evolu.loadQuery(offerOwnerVersionQuery(offerOwnerId)),
        evolu.loadQuery(openingHoursOwnerVersionQuery(hoursOwnerId)),
      ])

    return ok(
      composeSiteContent({
        manifest: manifest.data,
        values,
        published: connection.published === sqliteTrue,
        offers: new Map(
          offers.flat().map((offer) => [offer.id, toPublicOffer(offer)])
        ),
        openingHours:
          hours.length + seasons.length + exceptions.length === 0
            ? null
            : toPublicOpeningHours(
                decodeOpeningHours({ openingHours: hours, seasons, exceptions })
              ),
        versions: {
          connection: connection.updatedAt ?? connection.createdAt,
          offers: offerVersion[0]?.version ?? null,
          openingHours: hoursVersion[0]?.version ?? null,
        },
      })
    )
  }
