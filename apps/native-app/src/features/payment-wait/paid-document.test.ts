import { readFileSync } from "node:fs"
import { expect, it } from "vitest"

const read = (file: string) =>
  readFileSync(new URL(file, import.meta.url), "utf8")
const paid = read("./paid-document.tsx")
const button = read("../shared/document-link-button.tsx")

it("offers each issued document's printout and digital receipt as tiles side by side, under its EET status", () => {
  // Every issued document gets its block, whether a printer is set up or not.
  expect(paid).toMatch(
    /view\.type === "issued"\s*\?\s*view\.documents\.map\(\(issued\) => \(\s*<PaidDocumentActions\b/u
  )
  const actions = paid.slice(
    paid.indexOf("function PaidDocumentActions"),
    paid.indexOf("const eetStatusKeys")
  )
  // Two tiles side by side (document-link/0008), only the printout waiting
  // for a receipt printer; the EET status sits in the header above them.
  expect(actions).toMatch(
    /<XStack gap=\{8\}>\s*\{documentPrint === null \? null[\s\S]*?<DocumentLinkButton issued=\{issued\} tile \/>\s*<\/XStack>/u
  )
  expect(actions).toContain("t(eetStatusKeys[eet.type])")
  // Both wait for the EET answer (eet/0023).
  expect(actions).toContain("disabled={sending}")
  expect(button).toContain("disabled={sending}")
})

it("publishes the digital receipt only at a press, never by itself", () => {
  expect(button).toContain("onPress={publish}")
  expect(button.match(/documentLink\.publish\(/gu)).toHaveLength(1)
  expect(button).not.toMatch(/useEffect/u)
  expect(paid).not.toMatch(/useEffect|useDocumentLink/u)
})
