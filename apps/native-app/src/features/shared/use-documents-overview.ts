import {
  type DocumentsOverview,
  loadDocumentsOverview,
  noDocumentsOverview,
} from "@payky/core/modules/tax-document/tax-document-actions"
import { taxDocumentTriggerQuery } from "@payky/core/modules/tax-document/tax-document-queries"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { useAtomValue } from "jotai"
import { accountAtom } from "../../atoms/account.ts"
import { useAppRun } from "../../hooks/use-app-run.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"

export function useDocumentsOverview(): DocumentsOverview {
  const appRun = useAppRun()
  const account = useAtomValue(accountAtom)
  const [trigger] = useEvoluQuery(taxDocumentTriggerQuery).data
  const isRead = trigger !== undefined && account.demo === null
  const { data } = useQuery({
    queryKey: ["documentsOverview", account.id, trigger],
    enabled: isRead,
    placeholderData: keepPreviousData,
    staleTime: Number.POSITIVE_INFINITY,
    queryFn: async () => {
      await using run = appRun()
      return await run.ok(loadDocumentsOverview())
    },
  })
  return isRead ? (data ?? noDocumentsOverview) : noDocumentsOverview
}
