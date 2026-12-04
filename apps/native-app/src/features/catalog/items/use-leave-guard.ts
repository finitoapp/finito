import { usePreventRemove } from "expo-router"
import { useRef } from "react"
import { useConfirm } from "../../../hooks/use-confirm.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import type { PendingItems } from "./pending-items.ts"

/**
 * Asks before the catalog editor goes while library products wait in it for
 * a price (catalog/0011), the queue living in its state alone: whatever
 * removes the screen, Back, Android's back button, or a tab of the bar or
 * rail (each pops the root stack, navigation/0006), is held until the
 * merchant stays or discards them, naming them. An item's form opened over
 * the editor leaves it mounted and asks nothing. On the web, Expo Router's
 * `usePreventRemove` also has the browser ask before a reload or a closed
 * tab (`beforeunload`).
 */
export function useLeaveGuard({
  queue,
  onDiscard,
}: {
  readonly queue: PendingItems
  readonly onDiscard: () => void
}) {
  const { t } = useTranslation()
  const confirm = useConfirm()
  // One question at a time, however often Back is pressed.
  const asking = useRef(false)

  usePreventRemove(queue.length > 0, ({ repeat }) => {
    if (asking.current) return
    asking.current = true
    void (async () => {
      const leave = await confirm({
        title: t("catalog.editor.leave.title"),
        description: t("catalog.editor.leave.description", {
          names: queue.map((item) => item.name).join(", "),
        }),
        confirmLabel: t("catalog.editor.leave.discard"),
        cancelLabel: t("catalog.editor.leave.stay"),
        variant: "destructive",
      })
      asking.current = false
      if (!leave) return
      onDiscard()
      repeat()
    })()
  })
}
