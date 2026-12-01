import type { Task } from "@evolu/common"
import type { z } from "zod"
import {
  type FetchDep,
  type FetchError,
  fetchAndValidateJson,
} from "../../deps.ts"
import { defineError } from "../../error.ts"
import {
  type BusinessSiteState,
  BusinessSiteStateSchema,
  type PairBusinessSiteAnswer,
  PairBusinessSiteAnswerSchema,
  type PairBusinessSiteRequest,
  type PublishSiteContentAnswer,
  PublishSiteContentAnswerSchema,
  type SiteContent,
  siteApiBaseUrl,
} from "./site-template-contract.ts"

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

/**
 * Trades a pairing link's one-time code for the site's token and manifest.
 * `url` is the site's URL as `parsePairingLink` read it.
 */
export const pairBusinessSite = ({
  url,
  code,
}: {
  readonly url: string
  readonly code: string
}): Task<PairBusinessSiteAnswer, BusinessSiteApiError, FetchDep> =>
  fetchSiteApi(`${siteApiBaseUrl(url)}/pair`, PairBusinessSiteAnswerSchema, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code } satisfies PairBusinessSiteRequest),
  })

/** A connected site's status, manifest and the version it holds. */
export const getBusinessSite = ({
  url,
  token,
}: {
  readonly url: string
  readonly token: string
}): Task<BusinessSiteState, BusinessSiteApiError, FetchDep> =>
  fetchSiteApi(siteApiBaseUrl(url), BusinessSiteStateSchema, {
    headers: { authorization: `Bearer ${token}` },
  })

/**
 * Pushes a site's content. A refused push is an HTTP error with its status:
 * 401 for a revoked token, 413 above `maxSiteContentBytes`, 422 for values
 * the template does not take.
 */
export const publishSiteContent = ({
  url,
  token,
  content,
}: {
  readonly url: string
  readonly token: string
  readonly content: SiteContent
}): Task<PublishSiteContentAnswer, BusinessSiteApiError, FetchDep> =>
  fetchSiteApi(
    `${siteApiBaseUrl(url)}/content`,
    PublishSiteContentAnswerSchema,
    {
      method: "PUT",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(content),
    }
  )
