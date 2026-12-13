export const otaUpdatesEnabled = (): boolean => false

export const useOtaUpdate = (): (() => Promise<boolean>) | null => null
