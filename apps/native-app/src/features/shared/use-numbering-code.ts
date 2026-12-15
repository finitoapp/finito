import type { NumberingCodeListRow } from "@payky/core/modules/numbering-code/numbering-code-queries"
import { useAtomValue } from "jotai"
import { accountAtom } from "../../atoms/account.ts"

export function useNumberingCode(codes: ReadonlyArray<NumberingCodeListRow>) {
  const deviceId = useAtomValue(accountAtom).device.id
  return codes.find((row) => row.deviceId === deviceId)?.codeIndex ?? null
}
