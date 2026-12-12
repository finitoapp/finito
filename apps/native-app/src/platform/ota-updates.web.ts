import type { OtaChannel } from "./ota-updates.ts"

/**
 * The PWA updates through its service worker (`service-worker.web.ts`), so
 * it takes no over-the-air update. See `ota-updates.ts`.
 */
export const otaChannels: ReadonlyArray<OtaChannel> = []

export const otaUpdatesEnabled = (): boolean => false

export const launchedOtaChannel = (): OtaChannel => "production"

export const followOtaChannel = (_channel: OtaChannel): void => {}

export const fetchOtaUpdate = async (): Promise<void> => {}

export const takeOtaUpdate = (): void => {}

export const useOtaUpdate = (): (() => void) | null => null
