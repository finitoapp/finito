import { Buffer } from "node:buffer"
import { readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import sharp from "sharp"
import {
  captureHeight,
  captureWidth,
  contentBottomInset,
  contentTopInset,
  deviceScaleFactor,
  frameHeight,
  frameScreenCornerRadius,
  frameScreenHeight,
  frameScreenLeft,
  frameScreenTop,
  frameScreenWidth,
  frameWidth,
  outputWidth,
} from "./phone-frame-geometry.ts"

/**
 * The screens an app's documentation screenshots show, by file name. An app
 * captures the ones it has; the landing and the Zapstore listings name them,
 * and the help center's guides (landing/0018) the screens from `welcome` on,
 * which only Finito captures.
 */
export type ShotName =
  | "home"
  | "payment"
  | "paid"
  | "settings"
  | "bill"
  | "tables"
  | "table-bill"
  | "items"
  | "split"
  | "stats"
  | "stats-charts"
  | "welcome"
  | "business-setup"
  | "selling"
  | "starter-pack"
  | "open-account"
  | "backup"
  | "fio"
  | "moneta"
  | "eet-intro"
  | "eet-certificate"
  | "eet-transfer"
  | "eet-enable"
  | "receipts-settings"
  | "document-question"
  | "receipt-footer"
  | "keypad-lines"
  | "accounting-documents"
  | "accounting-summary"
  | "accounting-export"
  | "experimental-features"
  | "item-activity"
  | "accounting-activities"
  | "tile-activity"
  | "keypad-activities"
  | "item-unit"
  | "bill-quantity"
  | "sales"
  | "transactions"
  | "refund"
  | "refunds"
  | "tax-rates"
  | "devices"
  | "add-device"
  | "table-areas"
  | "table-plan"
  | "home-plan"
  | "tip-settings"
  | "tip-step"
  | "accounts"
  | "bitcoin-settings"
  | "bitcoin-payment"

const framePath = fileURLToPath(new URL("./phone-frame.svg", import.meta.url))
const capturedWidth = captureWidth * deviceScaleFactor
const capturedHeight = captureHeight * deviceScaleFactor
const appScreenshotHeight = Math.round(
  (capturedHeight / capturedWidth) * outputWidth
)
const outputHeight = contentTopInset + appScreenshotHeight + contentBottomInset

const frameScreenMask = Buffer.from(`
  <svg xmlns="http://www.w3.org/2000/svg" width="${frameScreenWidth}" height="${frameScreenHeight}" viewBox="0 0 ${frameScreenWidth} ${frameScreenHeight}">
    <rect width="${frameScreenWidth}" height="${frameScreenHeight}" rx="${frameScreenCornerRadius}" fill="#ffffff"/>
  </svg>
`)

/** The app's theme in a documentation image. */
export type MockupTheme = "dark" | "light"

/**
 * The phone frame drawn for a dark screen, or for a light one: its status
 * bar in dark ink, without the scrims that keep a white one readable.
 */
async function phoneFrame(theme: MockupTheme): Promise<Buffer> {
  const svg = await readFile(framePath, "utf8")
  return Buffer.from(
    theme === "dark"
      ? svg
      : svg
          .replaceAll("#f5f7fa", "#1b1e21")
          .replaceAll(/fill="url\(#[a-z]+-scrim\)"/gu, 'fill="none"')
  )
}

/**
 * The color of `image` at its left edge in the row at `top`: just inside
 * it, past the hairline a sheet draws around itself.
 */
async function edgeColor(image: Buffer, top: number) {
  const [r = 0, g = 0, b = 0] = await sharp(image)
    .extract({ left: 12, top, width: 1, height: 1 })
    .removeAlpha()
    .raw()
    .toBuffer()
  return { r, g, b }
}

/**
 * Turns one raw capture, taken at the capture viewport and
 * `deviceScaleFactor`, into the images the documentation keeps: the
 * screenshot (the capture padded top and bottom, as a phone screen), left out
 * without a `screenshotPath`, and the mockup (that screenshot in the phone
 * frame). The padding is `background`, or without one the capture's own color
 * at that edge: on a light screen a menu bar or a dimmed page next to the
 * page's background would show as a stripe.
 */
export async function composeMockup({
  rawPath,
  screenshotPath,
  mockupPath,
  background,
  theme = "dark",
}: {
  readonly rawPath: string
  readonly screenshotPath?: string
  readonly mockupPath: string
  readonly background?: string
  readonly theme?: MockupTheme
}): Promise<void> {
  const raw = await sharp(rawPath).metadata()

  if (raw.width !== capturedWidth || raw.height !== capturedHeight) {
    throw new Error(
      `Expected ${rawPath} to be ${capturedWidth}x${capturedHeight}, received ${raw.width}x${raw.height}.`
    )
  }

  const appScreenshot = await sharp(rawPath)
    .resize({ width: outputWidth })
    .toBuffer()

  const phoneScreenshot = await sharp({
    create: {
      width: outputWidth,
      height: outputHeight,
      channels: 4,
      background: background ?? (await edgeColor(appScreenshot, 0)),
    },
  })
    .composite([
      {
        input: appScreenshot,
        top: contentTopInset,
        left: 0,
      },
      {
        input: {
          create: {
            width: outputWidth,
            height: contentBottomInset,
            channels: 4,
            background:
              background ??
              (await edgeColor(appScreenshot, appScreenshotHeight - 1)),
          },
        },
        top: contentTopInset + appScreenshotHeight,
        left: 0,
      },
    ])
    .png()
    .toBuffer()

  if (screenshotPath !== undefined) {
    await sharp(phoneScreenshot).png().toFile(screenshotPath)
  }

  const frameScreenshot = await sharp(phoneScreenshot)
    .resize({
      width: frameScreenWidth,
      height: frameScreenHeight,
      fit: "cover",
      position: "centre",
    })
    .toBuffer()

  const clippedFrameScreenshot = await sharp(frameScreenshot)
    .ensureAlpha()
    .composite([{ input: frameScreenMask, blend: "dest-in" }])
    .png()
    .toBuffer()

  await sharp({
    create: {
      width: frameWidth,
      height: frameHeight,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([
      {
        input: clippedFrameScreenshot,
        top: frameScreenTop,
        left: frameScreenLeft,
      },
      { input: await phoneFrame(theme), top: 0, left: 0 },
    ])
    .webp({ lossless: true })
    .toFile(mockupPath)
}
