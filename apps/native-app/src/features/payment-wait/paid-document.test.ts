import { readFileSync } from "node:fs"
import { expect, it } from "vitest"

const read = (file: string) =>
  readFileSync(new URL(file, import.meta.url), "utf8")
const paid = read("./paid-document.tsx")
const button = read("../shared/document-link-button.tsx")

it("offers each issued document's digital receipt on the Paid screen, with a printer or without", () => {
  // Every issued document gets its block, whether a printer is set up or not.
  expect(paid).toMatch(
    /view\.type === "issued"\s*\?\s*view\.documents\.map\(\(issued\) => \(\s*<PaidDocumentActions\b/u
  )
  const actions = paid.slice(paid.indexOf("function PaidDocumentActions"))
  // While EET sends, one line in place of the buttons; then the buttons, where only
  // the printout waits for a receipt printer.
  expect(actions).toMatch(
    /\{sending \? \(\s*<Text[\s\S]*?sendingToEet[\s\S]*?\) : \(\s*<YStack[\s\S]*?documentPrint === null \? null[\s\S]*?<DocumentLinkButton issued=\{issued\} \/>\s*<\/YStack>/u
  )
})

it("publishes the digital receipt only at a press, never by itself", () => {
  expect(button).toContain("onPress={publish}")
  expect(button.match(/documentLink\.publish\(/gu)).toHaveLength(1)
  expect(button).not.toMatch(/useEffect/u)
  expect(paid).not.toMatch(/useEffect|useDocumentLink/u)
})
