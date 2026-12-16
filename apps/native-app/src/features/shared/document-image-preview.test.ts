import type { PrintRaster } from "@payky/core/modules/shared/print-raster"
import { describe, expect, test } from "vitest"
import { z } from "zod"
import { documentImagePreview } from "./document-image-preview.ts"

const blackThenWhite: PrintRaster = {
  width: 2,
  height: 1,
  dots: Uint8Array.of(0b10000000),
}

const bmpOf = (uri: string) => {
  const bmp = z.util.base64ToUint8Array(
    uri.replace("data:image/bmp;base64,", "")
  )
  const view = new DataView(bmp.buffer, bmp.byteOffset, bmp.byteLength)
  const pixelsOffset = view.getUint32(10, true)
  const width = view.getInt32(18, true)
  const height = view.getInt32(22, true)
  const paddedRowBytes = Math.ceil(Math.ceil(width / 8) / 4) * 4
  const isBlack = (x: number, y: number) =>
    ((bmp[pixelsOffset + (height - 1 - y) * paddedRowBytes + (x >> 3)] ?? 0) &
      (0x80 >> (x & 7))) !==
    0
  return { width, height, isBlack }
}

describe("documentImagePreview", () => {
  test("draws each dot as a square of whole device pixels, as many as fit the width", () => {
    const preview = documentImagePreview(blackThenWhite, 10, 2)

    expect({ width: preview.width, height: preview.height }).toEqual({
      width: 10,
      height: 5,
    })
    const bmp = bmpOf(preview.uri)
    expect({ width: bmp.width, height: bmp.height }).toEqual({
      width: 20,
      height: 10,
    })
    for (let y = 0; y < 10; y += 1) {
      for (let x = 0; x < 20; x += 1) {
        expect(bmp.isBlack(x, y)).toBe(x < 10)
      }
    }
  })

  test("draws an image 384 dots wide at two device pixels a dot on a phone of 2.625 pixels per point", () => {
    const logo: PrintRaster = {
      width: 384,
      height: 192,
      dots: new Uint8Array(48 * 192),
    }

    const preview = documentImagePreview(logo, 330, 2.625)

    expect(preview.width * 2.625).toBeCloseTo(768)
    expect(preview.height * 2.625).toBeCloseTo(384)
    expect(bmpOf(preview.uri).width).toBe(768)
  })

  test("never draws a dot smaller than one device pixel", () => {
    const preview = documentImagePreview(
      { width: 384, height: 1, dots: new Uint8Array(48) },
      100,
      1
    )

    expect(preview.width).toBe(384)
  })
})
