import type { SharedReadonlyOwner, Task } from "@evolu/common"
import { z } from "zod"
import {
  type FetchDep,
  type FetchError,
  fetchAndValidateJson,
} from "../../deps.ts"
import { defineError } from "../../error.ts"
import {
  type RegisterBusinessSiteAnswer,
  RegisterBusinessSiteAnswerSchema,
  SiteOwnerSchema,
  type SiteSlugAvailability,
  SiteSlugAvailabilitySchema,
} from "./business-site-contract.ts"

const createBusinessSiteHttpError = defineError("BusinessSiteHttpError")<{
  readonly message: string
  readonly status: number
  readonly responseBody: string
}>()
export type BusinessSiteHttpError = ReturnType<
  typeof createBusinessSiteHttpError
>

const createBusinessSiteResponseError = defineError(
  "BusinessSiteResponseError"
)<{
  readonly message: string
  readonly status: number
  readonly responseBody: string
  readonly cause?: unknown
}>()
export type BusinessSiteResponseError = ReturnType<
  typeof createBusinessSiteResponseError
>

export type BusinessSiteApiError =
  | BusinessSiteHttpError
  | BusinessSiteResponseError
  | FetchError

const fetchSiteApi = <TSchema extends z.ZodType>(
  url: string,
  schema: TSchema,
  init?: RequestInit
): Task<z.output<TSchema>, BusinessSiteApiError, FetchDep> =>
  fetchAndValidateJson({
    url,
    init,
    schema,
    onHttpError: ({ status, responseBody }) =>
      createBusinessSiteHttpError({
        message: `Business site request failed: ${status}`,
        status,
        responseBody,
      }),
    onResponseError: ({ status, responseBody, cause }) =>
      createBusinessSiteResponseError({
        message: "Invalid business site response.",
        status,
        responseBody,
        cause,
      }),
  })

/** Whether a slug can be claimed; the owner's own registered slug answers `taken`. */
export const checkSiteSlug = ({
  baseUrl,
  slug,
}: {
  /** The site's API host, `https://sites.finito.fit`. */
  readonly baseUrl: string
  readonly slug: string
}): Task<SiteSlugAvailability, BusinessSiteApiError, FetchDep> =>
  fetchSiteApi(
    `${baseUrl}/api/sites/${encodeURIComponent(slug)}`,
    SiteSlugAvailabilitySchema
  )

/**
 * Asks the site to serve the owner's business site. It sends only the
 * readonly half; the server reads the slug from the owner's data.
 */
export const registerBusinessSite = ({
  baseUrl,
  owner,
}: {
  readonly baseUrl: string
  readonly owner: SharedReadonlyOwner
}): Task<RegisterBusinessSiteAnswer, BusinessSiteApiError, FetchDep> =>
  fetchSiteApi(`${baseUrl}/api/sites`, RegisterBusinessSiteAnswerSchema, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(z.encode(SiteOwnerSchema, owner)),
  })
