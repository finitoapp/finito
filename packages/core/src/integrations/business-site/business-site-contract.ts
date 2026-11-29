import {
  Base64Url,
  base64UrlToUint8Array,
  OwnerEncryptionKey,
  OwnerId,
  type SharedReadonlyOwner,
  uint8ArrayToBase64Url,
} from "@evolu/common"
import { z } from "zod"
import { SiteSlugSchema } from "../../modules/business-site/business-site-types.ts"

/**
 * The site's API (`apps/business-site`), shared by its route handlers and the
 * Finito client. Every outcome below is a 200 answer; an HTTP error means the
 * site itself failed.
 */

const isEncryptionKey = (value: string): boolean =>
  Base64Url.is(value) && OwnerEncryptionKey.is(base64UrlToUint8Array(value))

/**
 * A site owner's readonly half on the wire, the body of `POST /api/sites`:
 * its id and its encryption key in base64url. `z.safeDecode` reads it,
 * `z.encode` writes it.
 */
export const SiteOwnerSchema = z.codec(
  z.object({
    ownerId: z.string().refine(OwnerId.is),
    encryptionKey: z.string().refine(isEncryptionKey),
  }),
  z.custom<SharedReadonlyOwner>(),
  {
    decode: (wire): SharedReadonlyOwner => ({
      type: "SharedReadonlyOwner",
      id: OwnerId.orThrow(wire.ownerId),
      encryptionKey: OwnerEncryptionKey.orThrow(
        base64UrlToUint8Array(Base64Url.orThrow(wire.encryptionKey))
      ),
    }),
    encode: (owner) => ({
      ownerId: owner.id,
      encryptionKey: uint8ArrayToBase64Url(owner.encryptionKey),
    }),
  }
)

/**
 * The answer to `POST /api/sites`. The slug is the one the server read from
 * the owner's own data, so a caller that just changed it compares: an older
 * slug means the relay has not got the change yet.
 *
 * - `registered`: the slug is the owner's, served at `url`.
 * - `notSynced`: the relay holds no business site of the owner yet.
 * - `taken`: another owner holds the slug.
 * - `reserved`: the slug is one no site may take.
 * - `invalid`: the request or the owner's data holds no valid site.
 */
export const RegisterBusinessSiteAnswerSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("registered"),
    slug: SiteSlugSchema,
    url: z.url({ protocol: /^https$/u }),
  }),
  z.object({ status: z.literal("notSynced") }),
  z.object({ status: z.literal("taken"), slug: SiteSlugSchema }),
  z.object({ status: z.literal("reserved"), slug: z.string() }),
  z.object({ status: z.literal("invalid") }),
])
export type RegisterBusinessSiteAnswer = z.output<
  typeof RegisterBusinessSiteAnswerSchema
>

/** The answer to `GET /api/sites/<slug>`. */
export const SiteSlugAvailabilitySchema = z.object({
  status: z.enum(["available", "taken", "reserved", "invalid"]),
})
export type SiteSlugAvailability = z.output<typeof SiteSlugAvailabilitySchema>
