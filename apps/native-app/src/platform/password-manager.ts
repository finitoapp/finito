import { NativeModule, requireOptionalNativeModule } from "expo"

/**
 * What this platform can do with a password (account/0015): `save` it to a
 * password manager and read it back, only copy it to the `clipboard` for the
 * user to paste, or `none` of it.
 */
export type PasswordManager = "save" | "clipboard" | "none"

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
  nativeModule?.isAvailable() === true ? "save" : "none"

/**
 * Hands the password to the password manager. It passes through here and
 * nowhere else: neither logged nor reported, and a failure carries no detail.
 * It comes as a promise for the web half, which may not wait before copying.
 */
export const savePassword = async (
  username: string,
  password: Promise<string>
): Promise<PasswordSaveResult> => {
  if (nativeModule === null) return "unavailable"
  try {
    return await nativeModule.save(username, await password)
  } catch {
    return "failed"
  }
}

/** The password the user picked, `null` when they picked none; rejects when there is none to pick. */
export const readPassword = async (): Promise<string | null> =>
  (await nativeModule?.read()) ?? null
