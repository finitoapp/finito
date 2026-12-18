import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  type DocumentLinkNotPublishedError,
  publishDocumentLink,
} from "@payky/core/modules/document-link/document-link-actions"
import type { IssuedDocument } from "@payky/core/modules/tax-document/tax-document-utils"
import { useState } from "react"
import { nativeEnv } from "../../core/native-env.ts"
import { nativeConsole, nativeRun } from "../../core/native-runtime.ts"
import { useAppRun } from "../../hooks/use-app-run.ts"

export type DocumentLinkState =
  | { readonly type: "publishing" }
  | { readonly type: "published"; readonly url: string }
  | { readonly type: "failed"; readonly messageKey: TranslationKey }

export const documentLinkErrorKeys = {
  DocumentLinkNotPublished:
    "paymentDetail.taxDocument.digitalReceipt.notPublished",
} satisfies Record<DocumentLinkNotPublishedError["type"], TranslationKey>

export interface DocumentLink {
  /** The last publish's state, null before the first press. */
  readonly state: DocumentLinkState | null
  readonly publish: (issued: IssuedDocument) => Promise<void>
}

/**
 * Publishes running now, by document id. A second publish of the same
 * document would delete the first one's owner registration before its relay
 * confirmed, so a press while one runs, on this screen or another one still
 * mounted (the Paid screen under the payment detail), waits for that one.
 */
const publishing = new Map<IssuedDocument["id"], Promise<DocumentLinkState>>()

/**
 * Publishes a document's digital receipt (document-link/0003) and holds what
 * came of it, sharing a publish already running for the document.
 */
export function useDocumentLink(): DocumentLink {
  const appRun = useAppRun()
  const [state, setState] = useState<DocumentLinkState | null>(null)

  const publishOnce = async (
    issued: IssuedDocument
  ): Promise<DocumentLinkState> => {
    try {
      await using run = appRun()
      // `useAppRun`'s deps leave out the app-lifetime run's sync state.
      await using publish = run.create({
        ...run.deps,
        syncState: nativeRun.deps.syncState,
      })
      const url = await publish(
        publishDocumentLink({
          document: {
            id: issued.id,
            content: issued.content,
            eet: issued.eet,
          },
          viewerOrigin: nativeEnv.EXPO_PUBLIC_FINITO_DOCUMENT_LINK_URL,
        })
      )
      return url.ok
        ? { type: "published", url: url.value }
        : { type: "failed", messageKey: documentLinkErrorKeys[url.error.type] }
    } catch (error) {
      nativeConsole.error("documentLink: publish threw", error)
      return {
        type: "failed",
        messageKey: documentLinkErrorKeys.DocumentLinkNotPublished,
      }
    }
  }

  return {
    state,
    publish: async (issued) => {
      setState({ type: "publishing" })
      let running = publishing.get(issued.id)
      if (running === undefined) {
        running = publishOnce(issued).finally(() =>
          publishing.delete(issued.id)
        )
        publishing.set(issued.id, running)
      }
      setState(await running)
    },
  }
}
