import { readFileSync } from "node:fs"
import { expect, it } from "vitest"

const read = (file: string) =>
  readFileSync(new URL(file, import.meta.url), "utf8")
const detail = read("./document-detail-page.tsx")
const button = read("../../components/ui/button.tsx")

it("offers the document's digital receipt in the footer beside its printout, as tiles, published only at a press (document-link/0009)", () => {
  const footer = detail.slice(
    detail.indexOf("<DetailFooter>"),
    detail.indexOf("</DetailFooter>")
  )
  expect(footer).toMatch(
    /h=\{80\}\s*flexDirection="column"[\s\S]*?iconStart=\{Printer\}/u
  )
  expect(footer).toMatch(
    /<DocumentPrintoutButton issued=\{issued\} tile \/>\s*<DocumentLinkButton issued=\{issued\} tile \/>\s*$/u
  )
  expect(detail).not.toMatch(/useEffect|useDocumentLink/u)
  // A tile's label may wrap once rather than being cut at once.
  expect(button).toContain(
    'numberOfLines={frameProps.flexDirection === "column" ? 2 : 1}'
  )
})
