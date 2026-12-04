import {
  documentImageTypes,
  type PickedImage,
} from "@payky/app-shared/use-document-image"
import { documentImageBounds } from "@payky/core/modules/legal-entity/legal-entity-utils"
import { fitWithin } from "@payky/core/modules/shared/print-raster"
import * as DocumentPicker from "expo-document-picker"

const loadImage = (file: File): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      resolve(null)
    }
    image.src = url
  })

export const pickDocumentImage = async (): Promise<PickedImage> => {
  const result = await DocumentPicker.getDocumentAsync({
    type: [...documentImageTypes],
    multiple: false,
  })
  const file = result.canceled ? undefined : result.assets[0]?.file
  if (file === undefined) {
    return { type: "cancelled" }
  }
  const image = documentImageTypes.includes(file.type)
    ? await loadImage(file)
    : null
  if (image === null || image.naturalWidth === 0 || image.naturalHeight === 0) {
    return { type: "notPngOrJpeg" }
  }
  const size = fitWithin(
    { width: image.naturalWidth, height: image.naturalHeight },
    documentImageBounds
  )
  const canvas = document.createElement("canvas")
  canvas.width = size.width
  canvas.height = size.height
  const context = canvas.getContext("2d")
  if (context === null) {
    return { type: "notPngOrJpeg" }
  }
  context.drawImage(image, 0, 0, size.width, size.height)
  return {
    type: "pixels",
    pixels: {
      ...size,
      rgba: context.getImageData(0, 0, size.width, size.height).data,
    },
  }
}
