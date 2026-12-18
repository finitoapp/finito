import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  type DocumentLinkNotPublishedError,
  publishDocumentLink,
} from "@payky/core/modules/document-link/document-link-actions"
import type { IssuedDocument } from "@payky/core/modules/tax-document/tax-document-utils"
import { useRef, useState } from "react"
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
 * Publishes a document's digital receipt (document-link/0003) and holds what
 * came of it. One publish at a time: a press while one runs does nothing,
 * since a second publish of the document would delete the first one's owner
 * registration before its relay confirmed.
 */
export function useDocumentLink(): DocumentLink {
  const appRun = useAppRun()
  const [state, setState] = useState<DocumentLinkState | null>(null)
  const inFlight = useRef(false)

  return {
    state,
    publish: async (issued) => {
      if (inFlight.current) return
      inFlight.current = true
      setState({ type: "publishing" })
      try {
        await using run = appRun()
        // `useAppRun`'s deps leave out the app-lifetime run's sync state.
        await using publishing = run.create({
          ...run.deps,
          syncState: nativeRun.deps.syncState,
        })
        const url = await publishing(
          publishDocumentLink({
            document: {
              id: issued.id,
              content: issued.content,
              eet: issued.eet,
            },
            viewerOrigin: nativeEnv.EXPO_PUBLIC_FINITO_DOCUMENT_LINK_URL,
          })
        )
        setState(
          url.ok
            ? { type: "published", url: url.value }
            : {
                type: "failed",
                messageKey: documentLinkErrorKeys[url.error.type],
              }
        )
      } catch (error) {
        nativeConsole.error("documentLink: publish threw", error)
        setState({
          type: "failed",
          messageKey: documentLinkErrorKeys.DocumentLinkNotPublished,
        })
      } finally {
        inFlight.current = false
      }
    },
  }
}
