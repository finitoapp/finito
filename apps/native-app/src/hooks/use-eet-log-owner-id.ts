import type { OwnerId } from "@evolu/common"
import { deriveEetLogOwner } from "@payky/core/modules/eet/eet-log-owner"
import { useAtomValue } from "jotai"
import { useMemo } from "react"
import { evoluAtom } from "../atoms/evolu.ts"

/**
 * The EET log owner's id, which every query of the log names (eet/0017).
 * Derived, never read from `eetLogOwnerAtom`: reading that atom starts the
 * owner's sync, which only the account's switch may do.
 */
export function useEetLogOwnerId(): OwnerId {
  const { appOwner } = useAtomValue(evoluAtom)
  return useMemo(() => deriveEetLogOwner(appOwner).id, [appOwner])
}
