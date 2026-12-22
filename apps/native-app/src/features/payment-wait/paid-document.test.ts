import { readFileSync } from "node:fs"
import { expect, it } from "vitest"

const read = (file: string) =>
  readFileSync(new URL(file, import.meta.url), "utf8")
const paid = read("./paid-document.tsx")
const button = read("../shared/document-link-button.tsx")

it("offers each issued document's printout and digital receipt as tiles side by side, under its EET status", () => {
  // Every issued document gets its block, whether a printer is set up or not.
  expect(paid).toMatch(
    /view\.type === "issued" && question === null\s*\?\s*view\.documents\.map\(\(issued, index\) => \(\s*<PaidDocumentActions\b/u
  )
  const actions = paid.slice(
    paid.indexOf("function PaidDocumentActions"),
    paid.indexOf("const eetStatusKeys")
  )
  // Two tiles side by side (document-link/0008), only the printout waiting
  // for a receipt printer; the EET status sits in the header above them.
  expect(actions).toMatch(
    /<XStack gap=\{8\}>\s*\{documentPrint === null \? null[\s\S]*?<DocumentLinkButton\s+issued=\{issued\}\s+tile\b[\s\S]*?\/>\s*<\/XStack>/u
  )
  expect(actions).toContain("t(eetStatusKeys[eet.type])")
  // Both wait for the EET answer (tax-document/0036).
  expect(actions).toContain("disabled={sending}")
  expect(button).toContain("disabled={sending}")
})

it("publishes the digital receipt only at a press, on the Paid screen also one made before its document was issued", () => {
  // The button publishes at its own press, or when the Paid screen passes
  // on a press of "Receipt to phone" made while the document was not issued
  // yet; nothing else publishes it.
  expect(button).toContain("onPress={publish}")
  expect(button.match(/documentLink\.publish\(/gu)).toHaveLength(1)
  expect(button).toMatch(
    /useEffect\(\(\) => \{\s*if \(publishNow\) publishPressedEarlier\(\)\s*\}, \[publishNow\]\)/u
  )
  expect(paid).not.toMatch(/useDocumentLink/u)
  // The Paid screen passes it on only once EET has answered (tax-document/0036)…
  expect(paid).toContain("const due = sending ? null : intent")
  expect(paid).toContain('publishNow={due === "link"}')
  // …and the intent comes only from a press on the question's actions.
  expect(paid.match(/issueThen\("link"\)/gu)).toHaveLength(1)
  expect(paid).toMatch(/onPress=\{\(\) => issueThen\("link"\)\}/u)
})

it("asks for the document in the page, never over it, through the document's own actions", () => {
  // No sheet or dialog dims the Paid screen (design/0020).
  expect(paid).not.toMatch(/\bDialog\b/u)
  const actions = paid.slice(paid.indexOf("function DocumentQuestionActions"))
  // Print (only with a receipt printer) and Receipt to phone answer the
  // question and go on to their action; Issue only and Without document
  // answer it alone; EET is a switch only while the question leaves it.
  expect(actions).toMatch(
    /documentPrint === null \? null[\s\S]*?onPress=\{\(\) => issueThen\("print"\)\}/u
  )
  expect(actions).toContain("onPress={() => issueThen(null)}")
  expect(actions).toContain("onPress={() => onAnswer(withoutDocument, null)}")
  expect(actions).toMatch(
    /issueWithoutEet === null \? null : \([\s\S]*?<Switch\b/u
  )
})
