export interface ImageSize {
  readonly width: number
  readonly height: number
}

export interface PrintRaster extends ImageSize {
  readonly dots: Uint8Array<ArrayBuffer>
}

export interface RgbaPixels extends ImageSize {
  readonly rgba: Uint8Array | Uint8ClampedArray
}

const WHITE = 255
const DARKER_THAN_MID_GRAY = 128

export const rasterRowBytes = (width: number): number => Math.ceil(width / 8)

export const fitWithin = (size: ImageSize, bounds: ImageSize): ImageSize => {
  const scale = Math.min(
    1,
    bounds.width / size.width,
    bounds.height / size.height
  )
  return {
    width: Math.max(1, Math.round(size.width * scale)),
    height: Math.max(1, Math.round(size.height * scale)),
  }
}

const grayOverWhite = (
  rgba: RgbaPixels["rgba"],
  pixelOffset: number
): number => {
  const red = rgba[pixelOffset] ?? WHITE
  const green = rgba[pixelOffset + 1] ?? WHITE
  const blue = rgba[pixelOffset + 2] ?? WHITE
  const alpha = rgba[pixelOffset + 3] ?? 0
  const luminance = 0.299 * red + 0.587 * green + 0.114 * blue
  return WHITE - (alpha / WHITE) * (WHITE - luminance)
}

const averageGrays = (pixels: RgbaPixels, size: ImageSize): Float32Array => {
  const sums = new Float32Array(size.width * size.height)
  const counts = new Float32Array(size.width * size.height)
  for (let y = 0; y < pixels.height; y += 1) {
    const rowStart = Math.floor((y * size.height) / pixels.height) * size.width
    for (let x = 0; x < pixels.width; x += 1) {
      const cell = rowStart + Math.floor((x * size.width) / pixels.width)
      sums[cell] =
        (sums[cell] ?? 0) +
        grayOverWhite(pixels.rgba, (y * pixels.width + x) * 4)
      counts[cell] = (counts[cell] ?? 0) + 1
    }
  }
  return sums.map((sum, cell) => sum / (counts[cell] ?? 1))
}

const floydSteinbergShares = [
  { dx: 1, dy: 0, share: 7 / 16 },
  { dx: -1, dy: 1, share: 3 / 16 },
  { dx: 0, dy: 1, share: 5 / 16 },
  { dx: 1, dy: 1, share: 1 / 16 },
] as const

const ditheredDots = (
  averaged: Float32Array,
  size: ImageSize
): Uint8Array<ArrayBuffer> => {
  const grays = averaged.slice()
  const rowBytes = rasterRowBytes(size.width)
  const dots = new Uint8Array(rowBytes * size.height)
  for (let y = 0; y < size.height; y += 1) {
    for (let x = 0; x < size.width; x += 1) {
      const gray = grays[y * size.width + x] ?? WHITE
      const isBlack = gray < DARKER_THAN_MID_GRAY
      if (isBlack) {
        const byte = y * rowBytes + (x >> 3)
        dots[byte] = (dots[byte] ?? 0) | (0x80 >> (x & 7))
      }
      const error = gray - (isBlack ? 0 : WHITE)
      for (const { dx, dy, share } of floydSteinbergShares) {
        const nextX = x + dx
        const nextY = y + dy
        if (nextX >= 0 && nextX < size.width && nextY < size.height) {
          const cell = nextY * size.width + nextX
          grays[cell] = (grays[cell] ?? WHITE) + error * share
        }
      }
    }
  }
  return dots
}

export const rasterOfPixels = (
  pixels: RgbaPixels,
  bounds: ImageSize
): PrintRaster => {
  const size = fitWithin(pixels, bounds)
  return { ...size, dots: ditheredDots(averageGrays(pixels, size), size) }
}

const BMP_FILE_HEADER_BYTES = 14
const BMP_INFO_HEADER_BYTES = 40
const BMP_PALETTE_WHITE_THEN_BLACK = [WHITE, WHITE, WHITE, 0, 0, 0, 0, 0]
const BMP_PIXELS_OFFSET =
  BMP_FILE_HEADER_BYTES +
  BMP_INFO_HEADER_BYTES +
  BMP_PALETTE_WHITE_THEN_BLACK.length
const DOTS_PER_METRE_AT_203_DPI = 7992

const littleEndian = (value: number, bytes: 2 | 4): ReadonlyArray<number> =>
  Array.from({ length: bytes }, (_, index) => (value >>> (index * 8)) & 0xff)

export const rasterBmp = (raster: PrintRaster): Uint8Array => {
  const rowBytes = rasterRowBytes(raster.width)
  const paddedRowBytes = Math.ceil(rowBytes / 4) * 4
  const pixelBytes = paddedRowBytes * raster.height
  const bmp = new Uint8Array(BMP_PIXELS_OFFSET + pixelBytes)
  bmp.set([
    0x42,
    0x4d,
    ...littleEndian(bmp.length, 4),
    ...littleEndian(0, 4),
    ...littleEndian(BMP_PIXELS_OFFSET, 4),
    ...littleEndian(BMP_INFO_HEADER_BYTES, 4),
    ...littleEndian(raster.width, 4),
    ...littleEndian(raster.height, 4),
    ...littleEndian(1, 2),
    ...littleEndian(1, 2),
    ...littleEndian(0, 4),
    ...littleEndian(pixelBytes, 4),
    ...littleEndian(DOTS_PER_METRE_AT_203_DPI, 4),
    ...littleEndian(DOTS_PER_METRE_AT_203_DPI, 4),
    ...littleEndian(2, 4),
    ...littleEndian(2, 4),
    ...BMP_PALETTE_WHITE_THEN_BLACK,
  ])
  for (let y = 0; y < raster.height; y += 1) {
    const bottomUpRow = raster.height - 1 - y
    bmp.set(
      raster.dots.subarray(y * rowBytes, (y + 1) * rowBytes),
      BMP_PIXELS_OFFSET + bottomUpRow * paddedRowBytes
    )
  }
  return bmp
}
