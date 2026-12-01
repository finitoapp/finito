import { z } from "zod"

/*
 * The admin API of `apps/business-site` (`/api/admin/*`), which only the
 * project's admin calls, with curl and a bearer admin token. Every outcome
 * below is a 200 answer.
 */

/**
 * The body of `POST /api/admin/sites`. Read loosely, so a slug that is not
 * one, or a template the site does not have, answers `invalid` instead of
 * failing the request.
 */
export const CreateBusinessSiteRequestSchema = z.object({
  slug: z.string().max(255),
  template: z.string().max(64),
})
export type CreateBusinessSiteRequest = z.output<
  typeof CreateBusinessSiteRequestSchema
>

/**
 * The answer to `POST /api/admin/sites`: the site's URL and the one-time
 * pairing link to hand to the merchant, or why the slug cannot be had.
 */
export const CreateBusinessSiteAnswerSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("created"),
    url: z.url({ protocol: /^https?$/u }),
    pairingUrl: z.url({ protocol: /^https?$/u }),
  }),
  z.object({ status: z.enum(["taken", "reserved", "invalid"]) }),
])
export type CreateBusinessSiteAnswer = z.output<
  typeof CreateBusinessSiteAnswerSchema
>
