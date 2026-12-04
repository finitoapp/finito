import type { ImageSize } from "@payky/core/modules/shared/print-raster"
import { describe, expect, test, vi } from "vitest"
import { z } from "zod"
import { encodePng, gradient } from "./png-test-fixtures.ts"

const manipulator = vi.hoisted(() => ({
  picked: { width: 0, height: 0 },
  askedFor: [] as Array<{ readonly width: number; readonly height: number }>,
}))

vi.mock("expo-document-picker", () => ({
  getDocumentAsync: async () => ({
    canceled: false,
    assets: [{ uri: "file:///cache/logo.png", mimeType: "image/png" }],
  }),
}))
vi.mock("expo-file-system", () => ({
  File: class {
    delete() {}
  },
}))
vi.mock("expo-image-manipulator", () => ({
  SaveFormat: { PNG: "png" },
  ImageManipulator: {
    manipulate: () => {
      let size: ImageSize = manipulator.picked
      return {
        resize: (to: ImageSize) => {
          manipulator.askedFor.push(to)
          size = to
        },
        renderAsync: async () => ({
          ...size,
          saveAsync: async () => ({
            uri: "file:///cache/scaled.png",
            base64: z.util.uint8ArrayToBase64(
              encodePng(gradient(size.width, size.height, 4), () => 0)
            ),
          }),
        }),
      }
    },
  },
}))

const { pickDocumentImage } = await import("./pick-document-image.ts")

describe("pickDocumentImage", () => {
  test.each([
    {
      picked: { width: 1200, height: 600 },
      asked: { width: 384, height: 192 },
    },
    { picked: { width: 200, height: 100 }, asked: { width: 200, height: 100 } },
  ])(
    "asks the image manipulator for $asked.width by $asked.height dots of an image of $picked.width by $picked.height pixels",
    async ({ picked, asked }) => {
      manipulator.picked = picked
      manipulator.askedFor = []

      const result = await pickDocumentImage()

      expect(manipulator.askedFor).toEqual([asked])
      expect(
        result.type === "pixels"
          ? { width: result.pixels.width, height: result.pixels.height }
          : result
      ).toEqual(asked)
    }
  )
})
