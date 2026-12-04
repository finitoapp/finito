import type {
  ImageSize,
  RgbaPixels,
} from "@payky/core/modules/shared/print-raster"
import { unzlibSync } from "fflate"

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

const bytesPerPixelOfColorType: Readonly<Record<number, 3 | 4>> = {
  2: 3,
  6: 4,
}

interface PngChunk {
  readonly type: string
  readonly data: Uint8Array
}

const viewOf = (bytes: Uint8Array) =>
  new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)

const chunksOf = (png: Uint8Array): ReadonlyArray<PngChunk> => {
  const view = viewOf(png)
  const chunks: Array<PngChunk> = []
  for (
    let offset = PNG_SIGNATURE.length;
    offset + 8 <= png.length;
    offset += 12 + view.getUint32(offset)
  ) {
    const length = view.getUint32(offset)
    chunks.push({
      type: String.fromCharCode(...png.subarray(offset + 4, offset + 8)),
      data: png.subarray(offset + 8, offset + 8 + length),
    })
  }
  return chunks
}

const inflate = (
  parts: ReadonlyArray<Uint8Array>,
  scanlineBytes: number
): Uint8Array | null => {
  const joined = new Uint8Array(
    parts.reduce((total, part) => total + part.length, 0)
  )
  let at = 0
  for (const part of parts) {
    joined.set(part, at)
    at += part.length
  }
  try {
    const roomForOneByteTooMany = new Uint8Array(scanlineBytes + 1)
    const inflated = unzlibSync(joined, { out: roomForOneByteTooMany })
    return inflated.length === scanlineBytes ? inflated : null
  } catch {
    return null
  }
}

const paeth = (left: number, up: number, upLeft: number): number => {
  const estimate = left + up - upLeft
  const toLeft = Math.abs(estimate - left)
  const toUp = Math.abs(estimate - up)
  const toUpLeft = Math.abs(estimate - upLeft)
  if (toLeft <= toUp && toLeft <= toUpLeft) {
    return left
  }
  return toUp <= toUpLeft ? up : upLeft
}

const predicted = (
  filter: number | undefined,
  left: number,
  up: number,
  upLeft: number
): number | null => {
  switch (filter) {
    case 0:
      return 0
    case 1:
      return left
    case 2:
      return up
    case 3:
      return Math.floor((left + up) / 2)
    case 4:
      return paeth(left, up, upLeft)
    default:
      return null
  }
}

const unfiltered = (
  inflated: Uint8Array,
  width: number,
  height: number,
  bytesPerPixel: number
): Uint8Array | null => {
  const rowBytes = width * bytesPerPixel
  const samples = new Uint8Array(rowBytes * height)
  for (let y = 0; y < height; y += 1) {
    const filter = inflated[y * (rowBytes + 1)]
    const source = y * (rowBytes + 1) + 1
    const row = y * rowBytes
    for (let i = 0; i < rowBytes; i += 1) {
      const hasLeft = i >= bytesPerPixel
      const left = hasLeft ? (samples[row + i - bytesPerPixel] ?? 0) : 0
      const up = y > 0 ? (samples[row - rowBytes + i] ?? 0) : 0
      const upLeft =
        y > 0 && hasLeft
          ? (samples[row - rowBytes + i - bytesPerPixel] ?? 0)
          : 0
      const prediction = predicted(filter, left, up, upLeft)
      if (prediction === null) {
        return null
      }
      samples[row + i] = ((inflated[source + i] ?? 0) + prediction) & 0xff
    }
  }
  return samples
}

export const decodePng = (
  png: Uint8Array,
  bounds: ImageSize
): RgbaPixels | null => {
  if (!PNG_SIGNATURE.every((byte, index) => png[index] === byte)) {
    return null
  }
  const chunks = chunksOf(png)
  const header = chunks.find((chunk) => chunk.type === "IHDR")?.data
  if (header === undefined || header.length < 13) {
    return null
  }
  const headerView = viewOf(header)
  const width = headerView.getUint32(0)
  const height = headerView.getUint32(4)
  const bitDepth = header[8]
  const colorType = header[9]
  const compressionMethod = header[10]
  const filterMethod = header[11]
  const interlaceMethod = header[12]
  const bytesPerPixel = bytesPerPixelOfColorType[colorType ?? -1]
  const isReadable =
    bytesPerPixel !== undefined &&
    bitDepth === 8 &&
    compressionMethod === 0 &&
    filterMethod === 0 &&
    interlaceMethod === 0
  const fitsTheBounds =
    width >= 1 &&
    height >= 1 &&
    width <= bounds.width &&
    height <= bounds.height
  if (!isReadable || !fitsTheBounds) {
    return null
  }
  const inflated = inflate(
    chunks.filter((chunk) => chunk.type === "IDAT").map((chunk) => chunk.data),
    height * (width * bytesPerPixel + 1)
  )
  const samples =
    inflated === null
      ? null
      : unfiltered(inflated, width, height, bytesPerPixel)
  if (samples === null) {
    return null
  }
  const rgba = new Uint8ClampedArray(width * height * 4)
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    const from = pixel * bytesPerPixel
    rgba.set(
      [
        samples[from] ?? 0,
        samples[from + 1] ?? 0,
        samples[from + 2] ?? 0,
        bytesPerPixel === 4 ? (samples[from + 3] ?? 0) : 255,
      ],
      pixel * 4
    )
  }
  return { width, height, rgba }
}
