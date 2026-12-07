import { useRegisterSW } from "virtual:pwa-register/react"
import { useEffect } from "react"
import { toast } from "sonner"

import { useTranslation } from "@/hooks/use-translation.ts"

const updateToastId = "pwa-update"

export function PwaUpdateToast() {
  const { t } = useTranslation()
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  useEffect(() => {
    // A page the worker does not control (a hard reload) came from the
    // network, newer than the waiting worker, and vite-plugin-pwa reloads
    // only a page that was controlled when it registered.
    if (!needRefresh || navigator.serviceWorker.controller === null) {
      return
    }

    toast(t("appUpdate.available"), {
      id: updateToastId,
      description: t("appUpdate.description"),
      duration: Infinity,
      action: {
        label: t("appUpdate.action"),
        onClick: () => {
          void updateServiceWorker()
        },
      },
    })
  }, [needRefresh, t, updateServiceWorker])

  return null
}
