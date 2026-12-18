import { Capacitor } from "@capacitor/core"

export async function vibrateDevice(duration: number): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    const { Haptics } = await import("@capacitor/haptics")
    await Haptics.vibrate({ duration })
    return
  }

  globalThis.navigator.vibrate?.(duration)
}

const buttonPressVibrationMs = 30

export function vibrateOnButtonPress() {
  void vibrateDevice(buttonPressVibrationMs)
}
