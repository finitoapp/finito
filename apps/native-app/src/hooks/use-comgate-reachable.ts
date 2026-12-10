import { useAtomValue } from "jotai"
import { Platform } from "react-native"
import { accountAtom } from "../atoms/account.ts"
import { nativeEnv } from "../core/native-env.ts"

/**
 * Whether this build can call Comgate's REST API at all: the APK only, since
 * Comgate answers no browser (comgate/0001). An e2e build's web export
 * reaches it too: it points Comgate at the mock server
 * (`e2e/scripts/mocks/comgate.ts`), which answers a browser, so the Comgate
 * screens run on web as the fake SwitchioPay lets the card screens.
 */
export const platformReachesComgate = (): boolean =>
  Platform.OS !== "web" || nativeEnv.EXPO_PUBLIC_PAYKY_E2E

/**
 * Whether this device can reach Comgate's REST API, which a card account on
 * the `comgate` protocol is driven through (comgate/0001): the APK
 * (`platformReachesComgate`), and never a demo account, which reaches no
 * outside service (demo-data/0001). Passed to the core as `comgateReachable`
 * wherever a payment's methods are judged (payment/0017), and the Comgate
 * background job runs only where it holds.
 */
export function useComgateReachable(): boolean {
  const demo = useAtomValue(accountAtom).demo !== null
  return platformReachesComgate() && !demo
}
