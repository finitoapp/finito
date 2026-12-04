import type { PrintRaster } from "./print-raster.ts"

export type PrintRowAlign = "left" | "center" | "right"

export type PrintRow =
  | {
      readonly type: "text"
      readonly text: string
      readonly align: PrintRowAlign
      readonly emphasis?: boolean
      readonly size?: "large"
    }
  | { readonly type: "separator" }
  | { readonly type: "image"; readonly raster: PrintRaster }
