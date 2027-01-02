import { sendEetTestMessage } from "@payky/core/modules/eet/eet-actions"
import { useAtomValue } from "jotai"
import { accountAtom } from "../../../atoms/account.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"

/**
 * Sends the verification message EET answers without recording a sale, to
 * where the sales go, and does not wait for it (eet/0028): it goes out after
 * reporting is switched on or goes live and after the certificate or the
 * number it checks change, and the EET log row it writes is what the EET
 * page's status reads.
 */
export function useSendEetVerification() {
  const runToast = useRunToast()
  const deviceId = useAtomValue(accountAtom).device.id
  return () => {
    void runToast(async (run) => {
      const result = await run(
        sendEetTestMessage({ kind: "verification", deviceId })
      )
      // A verification only ever lacks configuration; a sale would be refused
      // outside the sandbox.
      return result.ok ? undefined : "settings.eet.enabled.incomplete"
    })
  }
}
