import { useNow } from "@payky/app-shared/use-now"
import {
  type DocumentsOverview,
  loadDocumentsOverview,
  noLoadedDocumentsOverview,
} from "@payky/core/modules/tax-document/tax-document-actions"
import { taxDocumentTriggerQuery } from "@payky/core/modules/tax-document/tax-document-queries"
import { documentMarksAt } from "@payky/core/modules/tax-document/tax-document-utils"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { useAtomValue } from "jotai"
import { accountAtom } from "../../atoms/account.ts"
import { useAppRun } from "../../hooks/use-app-run.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useSeenDueDocuments } from "../../hooks/use-seen-due-documents.ts"

export function useDocumentsOverview(): DocumentsOverview {
  const appRun = useAppRun()
  const account = useAtomValue(accountAtom)
  const seenDue = useSeenDueDocuments()
  const [trigger] = useEvoluQuery(taxDocumentTriggerQuery).data
  const isRead = trigger !== undefined && account.demo === null
  const { data } = useQuery({
    queryKey: ["documentsOverview", account.id, trigger, [...seenDue]],
    enabled: isRead,
    placeholderData: keepPreviousData,
    staleTime: Number.POSITIVE_INFINITY,
    queryFn: async () => {
      await using run = appRun()
      return await run.ok(loadDocumentsOverview(seenDue))
    },
  })
  const overview = isRead
    ? (data ?? noLoadedDocumentsOverview)
    : noLoadedDocumentsOverview
  const now = useNow([...overview.issueHereFromByPayment.values()])
  return {
    marks: documentMarksAt(overview, now),
    stillWaiting: overview.stillWaiting,
  }
}
