import type { Task } from "@evolu/common"
import {
  type FetchDep,
  type FetchError,
  fetchAndValidateJson,
} from "@payky/core/deps"
import { defineError } from "@payky/core/error"
import {
  type ContactMessage,
  ContactMessageSchema,
} from "@payky/core/modules/contact/contact-message"
import { jsonCodec } from "@payky/core/zod-utils"
import { z } from "zod"

const ContactMessageJson = jsonCodec(ContactMessageSchema)

const ContactResponseSchema = z.object({ status: z.literal("OK") })

const createContactHttpError = defineError("ContactHttpError")<{
  readonly message: string
  readonly status: number
  readonly responseBody: string
}>()
export type ContactHttpError = ReturnType<typeof createContactHttpError>

const createContactResponseError = defineError("ContactResponseError")<{
  readonly message: string
  readonly status: number
  readonly responseBody: string
  readonly cause?: unknown
}>()
export type ContactResponseError = ReturnType<typeof createContactResponseError>

export type ContactError = ContactHttpError | ContactResponseError | FetchError

/**
 * Hands the landing page's contact form to the app's API, which passes it on
 * to the support team (support/0003). Ok once a relay accepted it for them.
 * `apiBaseUrl` is the API's origin, `null` for the page's own.
 */
export const sendContactMessage =
  (
    apiBaseUrl: string | null,
    contact: ContactMessage
  ): Task<z.output<typeof ContactResponseSchema>, ContactError, FetchDep> =>
  (run) =>
    run(
      fetchAndValidateJson({
        url: new URL("/api/contact", apiBaseUrl ?? globalThis.location.origin)
          .href,
        init: {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: z.encode(ContactMessageJson, contact),
        },
        schema: ContactResponseSchema,
        onHttpError: ({ status, responseBody }) =>
          createContactHttpError({
            message: `Contact request failed: ${status}`,
            status,
            responseBody,
          }),
        onResponseError: ({ status, responseBody, cause }) =>
          createContactResponseError({
            message: "Invalid contact response.",
            status,
            responseBody,
            cause,
          }),
      })
    )
