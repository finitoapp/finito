import type { DisposableRun } from "@evolu/common"
import type { EvoluOwnerDep } from "@payky/core/deps"
import {
  removeDocumentImage,
  saveDocumentImage,
} from "@payky/core/modules/legal-entity/legal-entity-actions"
import { documentImageBounds } from "@payky/core/modules/legal-entity/legal-entity-utils"
import type { EvoluDep } from "@payky/core/modules/shared/evolu-deps"
import {
  type PrintRaster,
  type RgbaPixels,
  rasterBmp,
  rasterOfPixels,
} from "@payky/core/modules/shared/print-raster"
import { useRef, useState } from "react"
import { z } from "zod"
import type { TranslationKey } from "./i18n/resources.ts"

export const documentImageTypes: ReadonlyArray<string> = [
  "image/png",
  "image/jpeg",
]

export type PickedImage =
  | { readonly type: "pixels"; readonly pixels: RgbaPixels }
  | { readonly type: "notPngOrJpeg" }
  | { readonly type: "cancelled" }

export const documentImageSource = (image: PrintRaster): string =>
  `data:image/bmp;base64,${z.util.uint8ArrayToBase64(rasterBmp(image))}`

type DocumentImageRunToast = (
  action: (
    run: DisposableRun<EvoluDep & EvoluOwnerDep>
  ) => Promise<TranslationKey | undefined>
) => Promise<boolean>

export function useDocumentImage(runToast: DocumentImageRunToast) {
  const [refused, setRefused] = useState(false)
  const latestChoice = useRef(0)

  const choose = async (pick: () => Promise<PickedImage>) => {
    latestChoice.current += 1
    const choice = latestChoice.current
    const picked = await pick()
    if (choice !== latestChoice.current || picked.type === "cancelled") {
      return
    }
    setRefused(picked.type === "notPngOrJpeg")
    if (picked.type === "pixels") {
      await runToast(async (run) => {
        await run.orThrow(
          saveDocumentImage(rasterOfPixels(picked.pixels, documentImageBounds))
        )
      })
    }
  }

  const remove = async () => {
    latestChoice.current += 1
    setRefused(false)
    await runToast(async (run) => {
      await run.ok(removeDocumentImage())
    })
  }

  return { refused, choose, remove }
}
