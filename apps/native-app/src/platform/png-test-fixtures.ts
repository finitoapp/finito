import { zlibSync } from "fflate"

const crcTable = Array.from({ length: 256 }, (_, index) => {
  let crc = index
  for (let bit = 0; bit < 8; bit += 1) {
    crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1
  }
  return crc >>> 0
})

const crc32 = (bytes: ReadonlyArray<number>): number =>
  (bytes.reduce(
    (crc, byte) => (crcTable[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8),
    0xffffffff
  ) ^
    0xffffffff) >>>
  0

const uint32 = (value: number) => [
  (value >>> 24) & 0xff,
  (value >>> 16) & 0xff,
  (value >>> 8) & 0xff,
  value & 0xff,
]

export const chunk = (type: string, data: ReadonlyArray<number>) => {
  const body = [...type].map((letter) => letter.charCodeAt(0)).concat(data)
  return [...uint32(data.length), ...body, ...uint32(crc32(body))]
}

const paethOf = (left: number, up: number, upLeft: number) => {
  const estimate = left + up - upLeft
  const distances = [left, up, upLeft].map((value) =>
    Math.abs(estimate - value)
  )
  const nearest = Math.min(...distances)
  return [left, up, upLeft][distances.indexOf(nearest)] ?? 0
}

const filters = [
  () => 0,
  (left: number) => left,
  (_left: number, up: number) => up,
  (left: number, up: number) => Math.floor((left + up) / 2),
  paethOf,
] as const

export interface TestImage {
  readonly width: number
  readonly height: number
  readonly channels: 3 | 4
  readonly samples: ReadonlyArray<number>
}

export const scanlinesOf = (
  image: TestImage,
  filterOfRow: (y: number) => number
) => {
  const rowBytes = image.width * image.channels
  const at = (y: number, i: number) =>
    y < 0 || i < 0 ? 0 : (image.samples[y * rowBytes + i] ?? 0)
  return Array.from({ length: image.height }, (_, y) => {
    const filter = filterOfRow(y)
    const predict = filters[filter] ?? filters[0]
    return [
      filter,
      ...Array.from(
        { length: rowBytes },
        (_, i) =>
          (at(y, i) -
            predict(
              at(y, i - image.channels),
              at(y - 1, i),
              at(y - 1, i - image.channels)
            )) &
          0xff
      ),
    ]
  }).flat()
}

export const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

export const headerOf = (
  width: number,
  height: number,
  {
    bitDepth = 8,
    colorType = 6,
    compressionMethod = 0,
    filterMethod = 0,
    interlaceMethod = 0,
  } = {}
) => [
  ...uint32(width),
  ...uint32(height),
  bitDepth,
  colorType,
  compressionMethod,
  filterMethod,
  interlaceMethod,
]

export const deflated = (scanlines: ReadonlyArray<number>) =>
  Array.from(zlibSync(Uint8Array.from(scanlines)))

export const pngOf = (
  header: ReadonlyArray<number>,
  imageData: ReadonlyArray<number>
) =>
  Uint8Array.from([
    ...pngSignature,
    ...chunk("IHDR", header),
    ...chunk("IDAT", imageData),
    ...chunk("IEND", []),
  ])

export const encodePng = (
  image: TestImage,
  filterOfRow: (y: number) => number
) =>
  pngOf(
    headerOf(image.width, image.height, {
      colorType: image.channels === 4 ? 6 : 2,
    }),
    deflated(scanlinesOf(image, filterOfRow))
  )

export const gradient = (
  width: number,
  height: number,
  channels: 3 | 4
): TestImage => ({
  width,
  height,
  channels,
  samples: Array.from(
    { length: width * height * channels },
    (_, index) => (index * 37 + Math.floor(index / 7) * 91) & 0xff
  ),
})
