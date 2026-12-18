import {
  AppName,
  createAppOwner,
  createEvolu,
  createIdFromString,
  createOwnerSecret,
  type Evolu,
  type Task,
} from "@evolu/common"
import type { EvoluPlatformDeps } from "@evolu/common/local-first"
import { z } from "zod"
import { DocumentLinkId } from "./document-link-types.ts"

/*
 * Rows of `documentLink` exist only while a digital receipt is being
 * published, and only under its link owner (`document-link-owner.ts`):
 * `document-link-actions.ts`, the table's one writer, deletes the owner's
 * local copy right after. Whoever holds the link reads every value the row
 * ever held, so nothing but the public projection is ever written here.
 */

/** One digital receipt: its public projection, `DocumentLinkContentSchema` as JSON. */
export const documentLink = {
  id: DocumentLinkId,
  content: z.string(),
} as const

/** Each link owner holds the one row, always at this id. */
export const documentLinkRowId: DocumentLinkId =
  createIdFromString<"DocumentLink">("documentLink")

/** The viewer's whole schema: the receipt's table and nothing else. */
export const DocumentLinkSchema = { documentLink } as const

export type DocumentLinkEvolu = Evolu<typeof DocumentLinkSchema>

/**
 * The viewer's Evolu: kept in memory, so a visit leaves nothing on the
 * visitor's device, and with no transports, so its own random app owner is
 * never created on a relay. A receipt is read through `readDocumentLink`.
 */
export const createDocumentLinkViewerEvolu =
  (): Task<DocumentLinkEvolu, never, EvoluPlatformDeps> => (run) =>
    run(
      createEvolu(DocumentLinkSchema, {
        appName: AppName.orThrow("DocumentLink"),
        appOwner: createAppOwner(createOwnerSecret(run.deps)),
        transports: [],
        memoryOnly: true,
      })
    )
