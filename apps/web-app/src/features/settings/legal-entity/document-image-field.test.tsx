// @vitest-environment jsdom
import { type Query, type Row, testCreateRun } from "@evolu/common"
import {
  documentImageSource,
  type PickedImage,
} from "@payky/app-shared/use-document-image"
import { useEvoluQueryFor } from "@payky/app-shared/use-evolu-query-for"
import type { EvoluSchema } from "@payky/core/evolu/schema"
import { saveDocumentImage } from "@payky/core/modules/legal-entity/legal-entity-actions"
import { documentImageQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { documentImageOf } from "@payky/core/modules/legal-entity/legal-entity-utils"
import type { EvoluDep } from "@payky/core/modules/shared/evolu-deps"
import { createInProcessLockManager } from "@payky/core/runtime/in-process-lock-manager"
import { createEvoluTest } from "@payky/core/testing/evolu"
import { evoluTestDeps } from "@payky/core/testing/evolu-deps"
import { act, Suspense } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { DocumentImageField } from "./document-image-field.tsx"

type Evolu = EvoluDep["evolu"]

Object.defineProperty(navigator, "locks", {
  value: createInProcessLockManager(),
  configurable: true,
})

const state = vi.hoisted(() => ({
  evolu: undefined as unknown,
  appRun: (): unknown => undefined,
  runsStarted: 0,
  decodedByTheBrowser: new Map<string, Promise<unknown>>(),
}))

vi.mock("@/hooks/use-app-run.ts", () => ({ useAppRun: () => state.appRun }))
vi.mock("@/hooks/use-evolu-query.ts", () => ({
  useEvoluQuery: <R extends Row>(query: Query<EvoluSchema, R>) =>
    useEvoluQueryFor(state.evolu as Evolu, query),
}))
vi.mock("@/hooks/use-translation.ts", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))
vi.mock("sonner", () => ({ toast: { error: () => {} } }))
vi.mock("./document-image-pixels.ts", async (importOriginal) => {
  const browser =
    await importOriginal<typeof import("./document-image-pixels.ts")>()
  return {
    readDocumentImagePixels: (file: File) =>
      (state.decodedByTheBrowser.get(file.name) as
        | Promise<PickedImage>
        | undefined) ?? browser.readDocumentImagePixels(file),
  }
})

const colourLogo = (): PickedImage => {
  const width = 1200
  const height = 600
  const rgba = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      rgba.set(
        [
          Math.round((x * 255) / (width - 1)),
          90,
          Math.round((y * 255) / (height - 1)),
          255,
        ],
        (y * width + x) * 4
      )
    }
  }
  return { type: "pixels", pixels: { width, height, rgba } }
}

const storedImage = async (evolu: Evolu) =>
  documentImageOf((await evolu.loadQuery(documentImageQuery))[0])

describe("DocumentImageField", () => {
  let root: Root | null = null
  const container = document.body.appendChild(document.createElement("div"))

  beforeEach(() => {
    ;(
      globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true
    state.decodedByTheBrowser.clear()
  })

  afterEach(async () => {
    await act(async () => {
      root?.unmount()
    })
    root = null
  })

  const openField = async (evolu: Evolu) => {
    state.evolu = evolu
    state.runsStarted = 0
    state.appRun = () => {
      state.runsStarted += 1
      return testCreateRun(evoluTestDeps(evolu))
    }
    root = createRoot(container)
    await act(async () => {
      root?.render(
        <Suspense fallback={null}>
          <DocumentImageField />
        </Suspense>
      )
    })
    await vi.waitFor(() =>
      expect(container.textContent).toContain("settings.documents.image")
    )
  }

  const choose = async (name: string, type: string) => {
    const input = container.querySelector('input[type="file"]')
    if (!(input instanceof HTMLInputElement)) throw new Error("no file input")
    Object.defineProperty(input, "files", {
      configurable: true,
      value: [new File(["generated"], name, { type })],
    })
    await act(async () => {
      input.dispatchEvent(new Event("change", { bubbles: true }))
    })
  }

  const press = async (text: string) => {
    const found = [...container.querySelectorAll("button")].find(
      (button) => button.textContent === text
    )
    if (found === undefined) throw new Error(text)
    await act(async () => {
      found.click()
    })
  }

  const preview = () => container.querySelector("img")

  test("shows a chosen colour image of 1200 by 600 pixels black and white at 384 by 192 dots, as it prints", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await openField(evolu)
    state.decodedByTheBrowser.set("logo.png", Promise.resolve(colourLogo()))

    await choose("logo.png", "image/png")

    await vi.waitFor(() =>
      expect({
        width: preview()?.getAttribute("width"),
        height: preview()?.getAttribute("height"),
      }).toEqual({ width: "384", height: "192" })
    )
    const stored = await storedImage(evolu)
    expect(stored).not.toBeNull()
    expect(preview()?.getAttribute("src")).toBe(
      stored === null ? null : documentImageSource(stored)
    )
    expect(container.textContent).toContain("settings.documents.imageReplace")
  })

  test("refuses a PDF, saves nothing and says it takes a PNG or a JPEG", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await openField(evolu)

    await choose("invoice.pdf", "application/pdf")

    await vi.waitFor(() =>
      expect(container.textContent).toContain(
        "settings.documents.imageNotPngOrJpeg"
      )
    )
    expect(await storedImage(evolu)).toBeNull()
    expect(preview()).toBeNull()
    expect(state.runsStarted).toBe(0)
  })

  test("removes the image", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    await run.orThrow(
      saveDocumentImage({
        width: 8,
        height: 2,
        dots: Uint8Array.of(0xff, 0x0f),
      })
    )
    await openField(evolu)
    await vi.waitFor(() => expect(preview()).not.toBeNull())

    await press("settings.documents.imageRemove")

    await vi.waitFor(() => expect(preview()).toBeNull())
    expect(await storedImage(evolu)).toBeNull()
    expect(container.textContent).toContain("settings.documents.imageChoose")
  })

  test("keeps the image removed when an image chosen before the removal is read after it", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    await run.orThrow(
      saveDocumentImage({
        width: 8,
        height: 2,
        dots: Uint8Array.of(0xff, 0x0f),
      })
    )
    await openField(evolu)
    await vi.waitFor(() => expect(preview()).not.toBeNull())
    const { promise: readLate, resolve: finishReading } =
      Promise.withResolvers<PickedImage>()
    state.decodedByTheBrowser.set("late.png", readLate)

    await choose("late.png", "image/png")
    await press("settings.documents.imageRemove")
    await vi.waitFor(() => expect(preview()).toBeNull())
    const runsAfterTheRemoval = state.runsStarted
    await act(async () => {
      finishReading(colourLogo())
      await readLate
    })

    expect(state.runsStarted).toBe(runsAfterTheRemoval)
    expect(await storedImage(evolu)).toBeNull()
    expect(preview()).toBeNull()
  })
})
