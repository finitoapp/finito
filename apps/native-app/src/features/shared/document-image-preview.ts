import { documentImageSource } from "@payky/app-shared/use-document-image"
import {
  type PrintRaster,
  rasterRowBytes,
} from "@payky/core/modules/shared/print-raster"

export interface DocumentImagePreview {
  readonly uri: string
  readonly width: number
  readonly height: number
}

const isBlack = (image: PrintRaster, x: number, y: number): boolean =>
  ((image.dots[y * rasterRowBytes(image.width) + (x >> 3)] ?? 0) &
    (0x80 >> (x & 7))) !==
  0

const enlarged = (image: PrintRaster, factor: number): PrintRaster => {
  const width = image.width * factor
  const height = image.height * factor
  const rowBytes = rasterRowBytes(width)
  const dots = new Uint8Array(rowBytes * height)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (isBlack(image, Math.floor(x / factor), Math.floor(y / factor))) {
        const byte = y * rowBytes + (x >> 3)
        dots[byte] = (dots[byte] ?? 0) | (0x80 >> (x & 7))
      }
    }
  }
  return { width, height, dots }
}

export const documentImagePreview = (
  image: PrintRaster,
  availableWidth: number,
  pixelRatio: number
): DocumentImagePreview => {
  const devicePixelsPerDot = Math.max(
    1,
    Math.floor((availableWidth * pixelRatio) / image.width)
  )
  return {
    uri: documentImageSource(enlarged(image, devicePixelsPerDot)),
    width: (image.width * devicePixelsPerDot) / pixelRatio,
    height: (image.height * devicePixelsPerDot) / pixelRatio,
  }
}
