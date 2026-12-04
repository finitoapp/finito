import {
  documentImageTypes,
  type PickedImage,
} from "@payky/app-shared/use-document-image"
import { documentImageBounds } from "@payky/core/modules/legal-entity/legal-entity-utils"
import { fitWithin } from "@payky/core/modules/shared/print-raster"
import * as DocumentPicker from "expo-document-picker"
import { File } from "expo-file-system"
import { ImageManipulator, SaveFormat } from "expo-image-manipulator"
import { z } from "zod"
import { decodePng } from "./decode-png.ts"

export const pickDocumentImage = async (): Promise<PickedImage> => {
  const result = await DocumentPicker.getDocumentAsync({
    type: [...documentImageTypes],
    copyToCacheDirectory: true,
    multiple: false,
  })
  const asset = result.canceled ? undefined : result.assets[0]
  if (asset === undefined) {
    return { type: "cancelled" }
  }

  const source = new File(asset.uri)
  try {
    if (
      asset.mimeType !== undefined &&
      !documentImageTypes.includes(asset.mimeType)
    ) {
      return { type: "notPngOrJpeg" }
    }
    const context = ImageManipulator.manipulate(asset.uri)
    const picked = await context.renderAsync()
    context.resize(fitWithin(picked, documentImageBounds))
    const scaled = await (await context.renderAsync()).saveAsync({
      format: SaveFormat.PNG,
      base64: true,
    })
    new File(scaled.uri).delete()
    const pixels =
      scaled.base64 === undefined
        ? null
        : decodePng(
            z.util.base64ToUint8Array(scaled.base64),
            documentImageBounds
          )
    return pixels === null
      ? { type: "notPngOrJpeg" }
      : { type: "pixels", pixels }
  } catch {
    return { type: "notPngOrJpeg" }
  } finally {
    source.delete()
  }
}
