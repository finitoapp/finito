import { usePathname } from "expo-router"
import { atom, useAtomValue, useSetAtom } from "jotai"
import Sparkles from "lucide-react-native/icons/sparkles"
import { useEffect } from "react"
import { XStack } from "tamagui"
import { menuPositionOf } from "../../core/menu-routes.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { registerServiceWorker } from "../../platform/service-worker"
import { SafeAreaView } from "../safe-area-view.tsx"
import { screenPaddingX } from "../screen.tsx"
import { Alert, AlertTitle } from "../ui/alert.tsx"
import { Button } from "../ui/button.tsx"
import { Icon } from "../ui/icon.tsx"

/** Takes the waiting worker over and reloads; set while a new deployment's worker waits. */
const applyUpdateAtom = atom<(() => void) | null>(null)

/**
 * Registers the PWA's service worker once, at the root, so onboarding and
 * a locked app look for new deployments too. The APK has no worker, so on
 * native this does nothing.
 */
export function PwaUpdateCheck() {
  const setApply = useSetAtom(applyUpdateAtom)
  useEffect(() => {
    registerServiceWorker((apply) => setApply(() => apply))
  }, [setApply])
  return null
}

/**
 * Web shows a toast; Finito lays a panel out above the screens instead,
 * since a toast that waits to be taken covers the bottom bar until then.
 * Only on a tab's root screen: one that pushed the bill, the tip or the
 * payment down mid-payment could take a tap meant for them. No dismiss: a
 * waiting worker takes over by itself once every window of the app is
 * closed, so the panel only offers it sooner.
 */
export function PwaUpdateBanner() {
  const apply = useAtomValue(applyUpdateAtom)
  const root = menuPositionOf(usePathname())?.root === true
  if (apply === null || !root) return null
  return <UpdateBanner apply={apply} />
}

function UpdateBanner({ apply }: { readonly apply: () => void }) {
  const { t } = useTranslation()
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ paddingHorizontal: screenPaddingX, paddingTop: 8 }}
    >
      <Alert>
        <XStack items="center" gap={10}>
          <Icon icon={Sparkles} size={20} color="card-foreground" />
          <AlertTitle flex={1}>{t("appUpdate.available")}</AlertTitle>
          <Button size="sm" label={t("appUpdate.action")} onPress={apply} />
        </XStack>
      </Alert>
    </SafeAreaView>
  )
}
