import { RECEIPT_WIDTH_DOTS } from "@payky/core/integrations/escpos/escpos-encoder"
import type { PrintRaster } from "@payky/core/modules/shared/print-raster"
import type { PrintRow } from "@payky/core/modules/shared/print-rows"
import { useMemo, useState } from "react"
import { Image, Text as NativeText, PixelRatio, StyleSheet } from "react-native"
import { YStack } from "tamagui"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { edge } from "../../../theme/tokens.ts"
import { documentImagePreview } from "./document-image-preview.ts"
import { paperLines } from "./receipts-utils.ts"

const rowHeight = 16

// White paper and black ink on both pages, as the printer draws them, the
// same as the QR code's.
const styles = StyleSheet.create({
  line: {
    fontFamily: "monospace",
    fontSize: 12,
    lineHeight: rowHeight,
    color: "#000",
  },
  bold: { fontWeight: "700" },
  large: { height: 2 * rowHeight, justifyContent: "center" },
  doubleHeight: { transform: [{ scaleY: 2 }] },
  // An amber tint behind what the screen edits, on the paper's own white.
  highlight: { backgroundColor: "#fde68a" },
})

/**
 * The receipt as the printer prints it (tax-document/0025): the rows of
 * `documentPrintRows` on a white paper, 32 monospace characters wide,
 * emphasized rows bold and large ones twice as high, as the browser's print
 * draws them (tax-document/0021), under the account's image.
 */
export function ReceiptPreview({
  rows,
  from = 0,
  to,
  highlightFrom,
}: {
  readonly rows: ReadonlyArray<PrintRow>
  /** The paper lines drawn, from `from` up to `to` (all when absent). */
  readonly from?: number
  readonly to?: number
  /** Tints the lines from this one on: the part a screen edits. */
  readonly highlightFrom?: number
}) {
  const { t } = useTranslation()
  const lines = useMemo(() => paperLines(rows), [rows])
  const highlighted = (index: number) =>
    highlightFrom !== undefined && index >= highlightFrom
      ? styles.highlight
      : null
  const [paperWidth, setPaperWidth] = useState<number | null>(null)

  return (
    <YStack
      self="center"
      p={16}
      rounded={4}
      {...edge("block")}
      style={{ backgroundColor: "#fff" }}
      aria-label={t("settings.receipts.preview.label")}
    >
      <YStack
        onLayout={(event) => setPaperWidth(event.nativeEvent.layout.width)}
      >
        {lines.slice(from, to).map((line, shownIndex) => {
          const index = from + shownIndex
          return line.type === "image" ? (
            // The image keeps its share of the 384 dots a row prints.
            paperWidth === null ? null : (
              <PaperImage
                key={index}
                raster={line.raster}
                width={(paperWidth * line.raster.width) / RECEIPT_WIDTH_DOTS}
              />
            )
          ) : line.large ? (
            <YStack key={index} style={[styles.large, highlighted(index)]}>
              <NativeText
                numberOfLines={1}
                style={[styles.line, styles.bold, styles.doubleHeight]}
              >
                {line.text}
              </NativeText>
            </YStack>
          ) : (
            <NativeText
              key={index}
              numberOfLines={1}
              style={[
                styles.line,
                line.bold ? styles.bold : null,
                highlighted(index),
              ]}
            >
              {line.text}
            </NativeText>
          )
        })}
      </YStack>
    </YStack>
  )
}

function PaperImage({
  raster,
  width,
}: {
  readonly raster: PrintRaster
  readonly width: number
}) {
  const preview = useMemo(
    () => documentImagePreview(raster, width, PixelRatio.get()),
    [raster, width]
  )
  // A dot is at least a device pixel, which can be wider than its share of
  // a paper this small; then the picture is drawn smaller.
  const scale = Math.min(1, width / preview.width)
  return (
    <YStack items="center" mb={4}>
      <Image
        source={{ uri: preview.uri }}
        style={{
          width: preview.width * scale,
          height: preview.height * scale,
        }}
        accessibilityIgnoresInvertColors
      />
    </YStack>
  )
}
