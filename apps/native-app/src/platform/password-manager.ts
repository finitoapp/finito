import { NativeModule, requireOptionalNativeModule } from "expo"

/**
 * How this platform saves a password (account/0015): `confirmed` tells
 * whether it was saved, `unconfirmed` (Chromium) only asks the user and says
 * nothing, `clipboard` cannot save one at all, so it is copied for the user
 * to paste, and `none` has no password manager.
 */
export type PasswordManager = "confirmed" | "unconfirmed" | "clipboard" | "none"

export type PasswordSaveResult =
  | "saved"
  /** Handed over; only the user knows whether it was saved. */
  | "handedOver"
  | "cancelled"
  | "unavailable"
  | "failed"

/** `modules/finito-password-manager`: Android's Credential Manager. */
declare class FinitoPasswordManagerNativeModule extends NativeModule {
  isAvailable(): boolean
  save(
    username: string,
    password: string
  ): Promise<"saved" | "cancelled" | "unavailable" | "failed">
  read(): Promise<string | null>
}

// Absent in a binary built before the module existed, which an
// over-the-air update can still reach: then there is no password manager.
const nativeModule =
  requireOptionalNativeModule<FinitoPasswordManagerNativeModule>(
    "FinitoPasswordManager"
  )

export const getPasswordManager = (): PasswordManager =>
  nativeModule?.isAvailable() === true ? "confirmed" : "none"

/**
 * Hands the password to the password manager. It passes through here and
 * nowhere else: neither logged nor reported, and a failure carries no detail.
 */
export const savePassword = async (
  username: string,
  password: string
): Promise<PasswordSaveResult> => {
  if (nativeModule === null) return "unavailable"
  try {
    return await nativeModule.save(username, password)
  } catch {
    return "failed"
  }
}

export const canReadPassword = (): boolean =>
  getPasswordManager() === "confirmed"

/** The password the user picked, `null` when they picked none; rejects when there is none to pick. */
export const readPassword = async (): Promise<string | null> =>
  (await nativeModule?.read()) ?? null
