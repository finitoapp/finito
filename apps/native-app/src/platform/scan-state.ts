/** The camera permission as the scanner screen shows it. */
export type ScanPermissionView =
  | "checking"
  | "ask"
  | "request"
  | "open-settings"
  | "granted"

/**
 * Maps expo-camera's permission response: `ask` at once while the merchant
 * has not decided yet (`undetermined`), offer to ask again after a denial
 * while Android still may show its prompt, and send them to app settings once
 * it will not (`canAskAgain` false). `asked` is true once this scanner's own
 * question was answered: a browser prompt closed without an answer stays
 * `undetermined`, and is offered again rather than asked again.
 */
export const scanPermissionView = (
  permission: {
    readonly granted: boolean
    readonly canAskAgain: boolean
    readonly status: string
  } | null,
  asked: boolean
): ScanPermissionView => {
  if (permission === null) return "checking"
  if (permission.granted) return "granted"
  if (permission.status === "undetermined" && !asked) return "ask"
  return permission.canAskAgain ? "request" : "open-settings"
}

/**
 * Decides whether a camera read is acted on: never while a previous handler
 * is in flight, and never the same value again within `repeatDelayMs`.
 */
export const shouldAcceptScan = (
  last: { readonly value: string; readonly at: number } | null,
  value: string,
  now: number,
  repeatDelayMs: number
): boolean =>
  last === null || last.value !== value || now - last.at >= repeatDelayMs
