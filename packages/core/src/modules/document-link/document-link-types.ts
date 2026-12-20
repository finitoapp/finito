import { id } from "@evolu/common"
import { z } from "zod"
import { standardSchemaToZod } from "../../zod-utils.ts"

export const DocumentLinkIdRaw = id("DocumentLink")
export const DocumentLinkId = standardSchemaToZod(DocumentLinkIdRaw)
export type DocumentLinkId = typeof DocumentLinkIdRaw.Output

/**
 * One printed row of the document, as `documentPrintRows` gives it without
 * the merchant's picture: a digital receipt carries no image.
 */
const DocumentLinkRowSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("text"),
    text: z.string(),
    align: z.enum(["left", "center", "right"]),
    emphasis: z.boolean().optional(),
    size: z.literal("large").optional(),
  }),
  z.object({ type: z.literal("separator") }),
])

/**
 * What a digital receipt makes public, the whole of it: the document's printed
 * rows (buyer included, when the document names one) and the few facts the
 * viewer shows apart from them. No internal id (the document's, an item's, a
 * catalog item's, a transaction's) belongs here; whoever holds the link reads
 * every value the row ever held.
 */
export const DocumentLinkContentSchema = z.object({
  version: z.literal(1),
  rows: z.array(DocumentLinkRowSchema),
  number: z.string(),
  /** The document's local issue time, `YYYY-MM-DDTHH:MM`, as printed. */
  issuedAt: z.string(),
  /** Minor units, as the document's "Celkem" row prints it. */
  total: z.number().int(),
  currency: z.string(),
  sellerName: z.string(),
  /**
   * The document's EET code, apart from `rows` (document-link/0010): absent
   * when the account's documents did not show the POK as the receipt was
   * sent, or EET does not report the document; `pok` `null` while EET had
   * not confirmed it. A receipt sent before it existed prints its POK among
   * `rows`.
   */
  eet: z.object({ pok: z.string().nullable() }).optional(),
})
export type DocumentLinkContent = z.output<typeof DocumentLinkContentSchema>
