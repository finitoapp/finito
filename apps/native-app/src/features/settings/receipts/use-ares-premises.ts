import { ok } from "@evolu/common"
import { aresFailureKeys } from "@payky/app-shared/business-identity-form"
import { lookUpAresPremises } from "@payky/core/integrations/ares/ares-client"
import type { Ico } from "@payky/core/modules/legal-entity/legal-entity-types"
import { useQuery } from "@tanstack/react-query"
import { useAppRun } from "../../../hooks/use-app-run.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"

/**
 * The premises the trade register lists for the IČO (business-identity/0006),
 * read once per IČO while `registrationNumber` is given: ARES restricts
 * repeated identical queries, so a refusal is the answer, never retried.
 * `line` says what is going on while there is no address to show.
 */
export function useAresPremises(registrationNumber: Ico | null) {
  const { t } = useTranslation()
  const appRun = useAppRun()
  const query = useQuery({
    queryKey: ["ares-premises", registrationNumber],
    enabled: registrationNumber !== null,
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
    queryFn: async () => {
      if (registrationNumber === null) return ok([])
      await using run = appRun()
      return await run(lookUpAresPremises(registrationNumber))
    },
  })
  const premises = query.data?.ok === true ? query.data.value : []
  const line = query.isFetching
    ? t("settings.receipts.premises.aresReading")
    : query.isError
      ? t("settings.documents.aresUnreachable")
      : query.data === undefined
        ? null
        : !query.data.ok
          ? t(aresFailureKeys[query.data.error.type])
          : premises.length === 0
            ? t("settings.receipts.premises.aresNone")
            : null
  return { premises, line, isFetching: query.isFetching }
}
