import { SqliteBoolean } from "@evolu/common"
import { z } from "zod"
import { standardSchemaToZod } from "../../zod-utils.ts"
import { type InferTable, NonEmptyString255Schema } from "../shared/schema.ts"
import { BusinessSiteConnectionId } from "./business-site-types.ts"

/**
 * One business site the account is connected to, under the app owner only:
 * encrypted, synced to the account's devices and restored with it. Its id is
 * `businessSiteConnectionId(url)`. `business-site-actions.ts` is its one
 * writer, and the publish job pushes what it composes from it.
 */
export const businessSiteConnection = {
  id: BusinessSiteConnectionId,
  /** The site's public address; its API is this plus `/api`. */
  url: NonEmptyString255Schema,
  /** The site token, sent as `Authorization: Bearer`. A secret: never log it. */
  token: NonEmptyString255Schema,
  /** `SiteTemplateManifestJson`. */
  manifestJson: z.string(),
  /**
   * `BusinessSiteValuesJson`: one column, last writer wins as a whole, so the
   * synced values are always ones a form validated together.
   */
  valuesJson: z.string(),
  /**
   * The merchant's Published switch; off, the site answers 404. Null until
   * the form is first saved: a new connection is pushed unpublished, and its
   * form's switch starts on, so the first save publishes (business-site/0009).
   */
  published: standardSchemaToZod(SqliteBoolean).nullable(),
} as const

export type BusinessSiteConnectionRow = InferTable<
  typeof businessSiteConnection
>
