import { useSetAtom } from "jotai"
import { useEffect, useState } from "react"
import { showToastAtom } from "../../atoms/toast.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { registerServiceWorker } from "../../platform/service-worker"

/**
 * Web's `PwaUpdateToast`: registers the PWA's service worker once and, when
 * a new deployment's worker is waiting, offers the update until it is taken
 * or dismissed (a dismissed one is offered again on the next start). The
 * APK has no worker, so on native this renders nothing and does nothing.
 */
export function PwaUpdateToast() {
  const { t } = useTranslation()
  const show = useSetAtom(showToastAtom)
  const [apply, setApply] = useState<(() => void) | null>(null)

  useEffect(() => {
    registerServiceWorker((next) => setApply(() => next))
  }, [])

  useEffect(() => {
    if (apply === null) return
    show({
      variant: "default",
      message: t("appUpdate.available"),
      duration: Number.POSITIVE_INFINITY,
      action: { label: t("appUpdate.action"), onPress: apply },
    })
  }, [apply, show, t])

  return null
}
