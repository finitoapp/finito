import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

const picker = vi.hoisted(() => ({ file: null as File | null }))

vi.mock("expo-document-picker", () => ({
  getDocumentAsync: async () => ({
    canceled: false,
    assets: [{ file: picker.file }],
  }),
}))

const { pickDocumentImage } = await import("./pick-document-image.web.ts")

const decoded = { width: 0, height: 0 }
const drawnAt: Array<{ readonly width: number; readonly height: number }> = []

class DecodedImage {
  naturalWidth = 0
  naturalHeight = 0
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  set src(_url: string) {
    this.naturalWidth = decoded.width
    this.naturalHeight = decoded.height
    queueMicrotask(() => this.onload?.())
  }
}

const createCanvas = () => ({
  width: 0,
  height: 0,
  getContext: () => ({
    drawImage: (
      _image: unknown,
      _x: number,
      _y: number,
      width: number,
      height: number
    ) => {
      drawnAt.push({ width, height })
    },
    getImageData: (_x: number, _y: number, width: number, height: number) => ({
      data: new Uint8ClampedArray(width * height * 4),
    }),
  }),
})

const sizes = [
  { picked: { width: 1200, height: 600 }, asked: { width: 384, height: 192 } },
  { picked: { width: 200, height: 100 }, asked: { width: 200, height: 100 } },
]

describe("pickDocumentImage in the browser", () => {
  beforeEach(() => {
    vi.stubGlobal("Image", DecodedImage)
    vi.stubGlobal("document", { createElement: createCanvas })
    drawnAt.length = 0
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  test.each(sizes)(
    "draws an image of $picked.width by $picked.height pixels at $asked.width by $asked.height dots",
    async ({ picked, asked }) => {
      Object.assign(decoded, picked)
      picker.file = new File(["generated"], "logo.png", { type: "image/png" })

      const result = await pickDocumentImage()

      expect(drawnAt).toEqual([asked])
      expect(
        result.type === "pixels"
          ? { width: result.pixels.width, height: result.pixels.height }
          : result
      ).toEqual(asked)
    }
  )
})
