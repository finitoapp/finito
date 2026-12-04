import { documentImageBounds } from "@payky/core/modules/legal-entity/legal-entity-utils"
import { describe, expect, test } from "vitest"
import { decodePng } from "./decode-png.ts"
import {
  chunk,
  deflated,
  encodePng,
  gradient,
  headerOf,
  pngOf,
  pngSignature,
  scanlinesOf,
  type TestImage,
} from "./png-test-fixtures.ts"

const asRgba = ({ samples, channels }: TestImage) =>
  Array.from({ length: samples.length / channels }, (_, pixel) => [
    ...samples.slice(pixel * channels, pixel * channels + 3),
    channels === 4 ? (samples[pixel * channels + 3] ?? 0) : 255,
  ]).flat()

describe("decodePng", () => {
  test("decodes an RGBA PNG whose rows use each of the five filters", () => {
    const image = gradient(7, 10, 4)

    const decoded = decodePng(
      encodePng(image, (y) => y % 5),
      documentImageBounds
    )

    expect(decoded?.width).toBe(7)
    expect(decoded?.height).toBe(10)
    expect(Array.from(decoded?.rgba ?? [])).toEqual(asRgba(image))
  })

  test("decodes an RGB PNG as opaque", () => {
    const image = gradient(5, 6, 3)

    const decoded = decodePng(
      encodePng(image, (y) => 4 - (y % 5)),
      documentImageBounds
    )

    expect(Array.from(decoded?.rgba ?? [])).toEqual(asRgba(image))
  })

  test("reads bytes that are no PNG as nothing", () => {
    expect(
      decodePng(
        Uint8Array.from("%PDF-1.7", (letter) => letter.charCodeAt(0)),
        documentImageBounds
      )
    ).toBeNull()
  })

  const twoByTwo = gradient(2, 2, 4)
  const twoByTwoData = deflated(scanlinesOf(twoByTwo, () => 0))

  test.each([
    {
      png: "a palette PNG",
      bytes: pngOf(headerOf(2, 2, { colorType: 3 }), twoByTwoData),
    },
    {
      png: "a 16-bit PNG",
      bytes: pngOf(headerOf(2, 2, { bitDepth: 16 }), twoByTwoData),
    },
    {
      png: "an interlaced PNG",
      bytes: pngOf(headerOf(2, 2, { interlaceMethod: 1 }), twoByTwoData),
    },
    { png: "a PNG of no pixels", bytes: pngOf(headerOf(0, 0), []) },
    {
      png: "a PNG without its header",
      bytes: Uint8Array.from([...pngSignature, ...chunk("IEND", [])]),
    },
    {
      png: "a PNG whose image data does not inflate",
      bytes: pngOf(headerOf(2, 2), [1, 2, 3]),
    },
    {
      png: "a PNG with fewer rows than its header says",
      bytes: pngOf(headerOf(2, 4), twoByTwoData),
    },
    {
      png: "a PNG compressed by a method PNG does not define",
      bytes: pngOf(headerOf(2, 2, { compressionMethod: 1 }), twoByTwoData),
    },
    {
      png: "a PNG filtered by a method PNG does not define",
      bytes: pngOf(headerOf(2, 2, { filterMethod: 1 }), twoByTwoData),
    },
    {
      png: "a PNG wider than the paper's 384 dots",
      bytes: encodePng(gradient(385, 1, 4), () => 0),
    },
    {
      png: "a PNG higher than 240 dots",
      bytes: encodePng(gradient(1, 241, 4), () => 0),
    },
    {
      png: "a PNG whose image data inflates past what its header says",
      bytes: pngOf(
        headerOf(2, 2),
        deflated(scanlinesOf(gradient(2, 4, 4), () => 0))
      ),
    },
    {
      png: "a PNG with a row filter PNG does not define",
      bytes: pngOf(headerOf(2, 2), deflated(scanlinesOf(twoByTwo, () => 5))),
    },
  ])("reads $png as nothing", ({ bytes }) => {
    expect(decodePng(bytes, documentImageBounds)).toBeNull()
  })
})
