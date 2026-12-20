import { paperLines, paperType } from "@payky/app-shared/paper-lines"
import {
  RECEIPT_LINE_WIDTH,
  RECEIPT_WIDTH_DOTS,
} from "@payky/core/integrations/escpos/escpos-encoder"
import type { PrintRaster } from "@payky/core/modules/shared/print-raster"
import type { PrintRow } from "@payky/core/modules/shared/print-rows"
import { useMemo } from "react"
import {
  Image,
  Text as NativeText,
  PixelRatio,
  Platform,
  StyleSheet,
} from "react-native"
import { YStack } from "tamagui"
import { useTranslation } from "../../hooks/use-translation.ts"
import { edge } from "../../theme/tokens.ts"
import { documentImagePreview } from "./document-image-preview.ts"

const fontSize = 12
const rowHeight = fontSize * paperType.rowHeightPerEm
// The printer's 32 characters across, which is the paper's printed width,
// and a pixel more, so a font a hair wider cuts no line short.
const paperWidth =
  Math.ceil(RECEIPT_LINE_WIDTH * fontSize * paperType.advancePerEm) + 1

// Spaces kept as the printer prints them, never collapsed by the web.
const kept = (text: string): string => text.replaceAll(" ", "\u00a0")

// White paper and black ink on both pages, as the printer draws them, the
// same as the QR code's.
const styles = StyleSheet.create({
  line: {
    // The printout's font on the web; Android has none of it, but a
    // monospace one as wide.
    fontFamily: Platform.OS === "web" ? paperType.fontFamily : "monospace",
    fontSize,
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
 * The receipt as the printer prints it (tax-document/0025): the lines
 * `paperLines` makes of the rows of `documentPrintRows`, on a white paper 32
 * monospace characters wide, in the type and alignment the browser's print
 * and the receipt viewer draw them in (tax-document/0021), under the
 * account's image.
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
  return (
    <YStack
      self="center"
      p={16}
      rounded={4}
      {...edge("block")}
      style={{ backgroundColor: "#fff" }}
      aria-label={t("settings.receipts.preview.label")}
    >
      <YStack w={paperWidth}>
        {lines.slice(from, to).map((line, shownIndex) => {
          const index = from + shownIndex
          return line.type === "image" ? (
            // The image keeps its share of the 384 dots a row prints.
            <PaperImage
              key={index}
              raster={line.raster}
              width={(paperWidth * line.raster.width) / RECEIPT_WIDTH_DOTS}
            />
          ) : line.large ? (
            <YStack key={index} style={[styles.large, highlighted(index)]}>
              <NativeText
                numberOfLines={1}
                style={[
                  styles.line,
                  styles.bold,
                  styles.doubleHeight,
                  { textAlign: line.align },
                ]}
              >
                {kept(line.text)}
              </NativeText>
            </YStack>
          ) : (
            <NativeText
              key={index}
              numberOfLines={1}
              style={[
                styles.line,
                line.bold ? styles.bold : null,
                { textAlign: line.align },
                highlighted(index),
              ]}
            >
              {kept(line.text)}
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
