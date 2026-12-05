import { atom } from "jotai"

/**
 * Whether `AccessGate` draws the PIN screen over the current route: unknown
 * (`null`) until the gate first resolves. The route stays mounted under it,
 * so its hardware key listeners (the keypad, the scanner) read this and leave
 * the keys to the PIN pad.
 */
export const routeLockedAtom = atom<boolean | null>(null)
