/**
 * One picture of a sale filmed for the landing's home page (landing/0029),
 * by `apps/native-app/scripts/generate-sale-ways-frames.ts`: the screen
 * until the tap on it, whose result is the next picture.
 */
export interface SaleWayFrame {
  /** Its file's name, without the extension. */
  readonly file: string
  /** Where the finger taps, in percent of the framed picture. */
  readonly tap?: { readonly left: number; readonly top: number }
  /** What the landing draws over it: a scan of its QR code, a ring off its check. */
  readonly shows?: "qr" | "check"
}
