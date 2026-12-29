import { emptyScanBuffer, readScanKey } from "@payky/app-shared/hardware-scan"
import { useFocusEffect } from "expo-router"
import { useAtomValue } from "jotai"
import { useCallback, useEffectEvent } from "react"
import { routeLockedAtom } from "../atoms/route-locked.ts"
import { addHardwareKeyListener } from "../platform/hardware-keys"

/**
 * Reports codes from a keyboard-wedge barcode scanner while `enabled`, as
 * web's hook (docs/decisions/scanner/0001) and with the same classification
 * (`readScanKey`). In the PWA the closing Enter is kept from pressing the
 * button in focus: a brick just tapped would be added again. On Android the
 * key reaches JS only after native has passed it on, so a focused text
 * field still sees it. The terminal keypad, which sees the same keys, tells
 * the scan apart itself (`readKeypadKey`). Listens only while its screen is
 * focused, so a screen under the one on top never reacts to the same scan:
 * through `useFocusEffect`, not `useIsFocused`, so a screen that loses focus
 * is not rendered again for it (on a slow terminal, re-rendering home as it
 * is covered cost ~200 ms per navigation). Nor while the gate's PIN screen
 * hides the screen (`routeLockedAtom`): a scan is not the PIN pad's typing.
 * Not verified against a real scanner.
 */
export function useHardwareScanner({
  enabled,
  onScan,
}: {
  readonly enabled: boolean
  readonly onScan: (code: string) => void
}) {
  const handleScan = useEffectEvent(onScan)
  const routeLocked = useAtomValue(routeLockedAtom) === true
  const listening = enabled && !routeLocked

  useFocusEffect(
    useCallback(() => {
      if (!listening) return

      let buffer = emptyScanBuffer
      return addHardwareKeyListener((event) => {
        const result = readScanKey(buffer, event)
        buffer = result.buffer
        if (result.scanned === null) return
        event.preventDefault()
        handleScan(result.scanned)
      })
    }, [listening])
  )
}
