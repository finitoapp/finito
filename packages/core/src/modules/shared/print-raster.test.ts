import { describe, expect, test } from "vitest"
import {
  type PrintRaster,
  type RgbaPixels,
  rasterBmp,
  rasterOfPixels,
  rasterRowBytes,
} from "./print-raster.ts"

type Rgba = readonly [number, number, number, number]

const paper = { width: 384, height: 240 }
const black: Rgba = [0, 0, 0, 255]
const white: Rgba = [255, 255, 255, 255]

const pixelsOf = (
  width: number,
  height: number,
  colorAt: (x: number, y: number) => Rgba
): RgbaPixels => {
  const rgba = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      rgba.set(colorAt(x, y), (y * width + x) * 4)
    }
  }
  return { width, height, rgba }
}

const isBlack = (raster: PrintRaster, x: number, y: number): boolean =>
  ((raster.dots[y * rasterRowBytes(raster.width) + (x >> 3)] ?? 0) &
    (0x80 >> (x & 7))) !==
  0

const blackDots = (raster: PrintRaster): number =>
  Array.from({ length: raster.height }, (_, y) =>
    Array.from({ length: raster.width }, (_, x) => isBlack(raster, x, y))
  )
    .flat()
    .filter(Boolean).length

const checkerboard = (x: number, y: number): Rgba =>
  (Math.floor(x / 10) + Math.floor(y / 10)) % 2 === 0 ? black : white

describe("rasterOfPixels", () => {
  test("scales a colour image of 1200 by 600 pixels down to 384 by 192 dots", () => {
    const gradient = pixelsOf(1200, 600, (x, y) => [
      Math.round((x * 255) / 1199),
      90,
      Math.round((y * 255) / 599),
      255,
    ])

    const raster = rasterOfPixels(gradient, paper)

    expect({ width: raster.width, height: raster.height }).toEqual({
      width: 384,
      height: 192,
    })
    expect(raster.dots).toHaveLength(48 * 192)
  })

  test("scales an image of 3000 by 2 pixels to 384 by 1 dots, never to no row", () => {
    const raster = rasterOfPixels(
      pixelsOf(3000, 2, () => black),
      paper
    )

    expect({ width: raster.width, height: raster.height }).toEqual({
      width: 384,
      height: 1,
    })
    expect(blackDots(raster)).toBe(384)
  })

  test("keeps an image of 200 by 100 pixels at 200 by 100 dots, dot for pixel", () => {
    const raster = rasterOfPixels(pixelsOf(200, 100, checkerboard), paper)

    expect({ width: raster.width, height: raster.height }).toEqual({
      width: 200,
      height: 100,
    })
    for (let y = 0; y < 100; y += 1) {
      for (let x = 0; x < 200; x += 1) {
        expect(isBlack(raster, x, y)).toBe(checkerboard(x, y) === black)
      }
    }
  })

  test("prints a transparent pixel white and an opaque black one black", () => {
    const transparentThenBlack = pixelsOf(2, 1, (x) =>
      x === 0 ? [0, 0, 0, 0] : black
    )

    const raster = rasterOfPixels(transparentThenBlack, paper)

    expect([isBlack(raster, 0, 0), isBlack(raster, 1, 0)]).toEqual([
      false,
      true,
    ])
  })

  test("dithers a mid-gray to about half of its dots black", () => {
    const raster = rasterOfPixels(
      pixelsOf(100, 100, () => [128, 128, 128, 255]),
      paper
    )

    const share = blackDots(raster) / (100 * 100)
    expect(share).toBeGreaterThan(0.45)
    expect(share).toBeLessThan(0.55)
  })
})

const decodeBmp = (bmp: Uint8Array) => {
  const view = new DataView(bmp.buffer, bmp.byteOffset, bmp.byteLength)
  const pixelsOffset = view.getUint32(10, true)
  const width = view.getInt32(18, true)
  const height = view.getInt32(22, true)
  const rowBytes = rasterRowBytes(width)
  const paddedRowBytes = Math.ceil(rowBytes / 4) * 4
  const dots = new Uint8Array(rowBytes * height)
  for (let y = 0; y < height; y += 1) {
    const start = pixelsOffset + (height - 1 - y) * paddedRowBytes
    dots.set(bmp.subarray(start, start + rowBytes), y * rowBytes)
  }
  return {
    signature: String.fromCharCode(...bmp.subarray(0, 2)),
    fileBytes: view.getUint32(2, true),
    width,
    height,
    bitsPerPixel: view.getUint16(28, true),
    palette: Array.from(bmp.subarray(54, 62)),
    dots,
  }
}

describe("rasterBmp", () => {
  test("builds a 1-bit BMP that decodes back to the same bits", () => {
    const raster = rasterOfPixels(
      pixelsOf(13, 5, (x, y) => ((x + y) % 3 === 0 ? black : white)),
      paper
    )

    const bmp = rasterBmp(raster)

    expect(decodeBmp(bmp)).toEqual({
      signature: "BM",
      fileBytes: bmp.length,
      width: 13,
      height: 5,
      bitsPerPixel: 1,
      palette: [255, 255, 255, 0, 0, 0, 0, 0],
      dots: raster.dots,
    })
  })
})
