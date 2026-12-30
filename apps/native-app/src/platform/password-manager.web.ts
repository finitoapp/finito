import * as Clipboard from "expo-clipboard"
import type { PasswordManager, PasswordSaveResult } from "./password-manager.ts"

/** The PWA half of `password-manager.ts`. */

interface PasswordCredentialInit {
  readonly id: string
  readonly name: string
  readonly password: string
}

/**
 * The part of the Credential Management API the DOM lib leaves out.
 * `PasswordCredential` exists in Chromium browsers over HTTPS and nowhere
 * else: Safari and Firefox have no way to save a password from a page.
 */
interface PasswordCredentialWindow {
  readonly PasswordCredential?: new (init: PasswordCredentialInit) => Credential
}

const passwordCredential = () =>
  (globalThis as PasswordCredentialWindow).PasswordCredential

export const getPasswordManager = (): PasswordManager =>
  passwordCredential() === undefined ? "clipboard" : "unconfirmed"

/**
 * `store` resolves as soon as the browser takes the password, before (and
 * whether or not) the user saves it, so neither way here ever answers `saved`.
 */
export const savePassword = async (
  username: string,
  password: string
): Promise<PasswordSaveResult> => {
  const PasswordCredential = passwordCredential()
  try {
    if (PasswordCredential === undefined) {
      return (await Clipboard.setStringAsync(password))
        ? "handedOver"
        : "failed"
    }
    await navigator.credentials.store(
      new PasswordCredential({ id: username, name: username, password })
    )
    return "handedOver"
  } catch {
    return "failed"
  }
}

export const canReadPassword = (): boolean => passwordCredential() !== undefined

export const readPassword = async (): Promise<string | null> => {
  // `password` is missing from the DOM lib's options, as the class above is.
  const options = { password: true, mediation: "required" } as const
  const credential = await navigator.credentials.get(options)
  // The browser answers a closed chooser and an empty one alike.
  if (credential === null || !("password" in credential)) {
    throw new Error("No password was read")
  }
  return String(credential.password)
}
