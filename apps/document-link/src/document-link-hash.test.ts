import {
  createOwnerSecret,
  createRandomBytes,
  createSharedOwner,
} from "@evolu/common"
import { documentLinkUrl } from "@payky/core/modules/document-link/document-link-utils"
import { describe, expect, test } from "vitest"
import {
  documentLinkFromHash,
  fragmentFromScannedText,
} from "./document-link-hash.ts"

const secret = createOwnerSecret({ randomBytes: createRandomBytes() })
const link = documentLinkUrl(secret)
const fragment = new URL(link).hash

describe("documentLinkFromHash", () => {
  test.each(["", "#"])("opens the start page for %j", (hash) => {
    expect(documentLinkFromHash(hash)).toEqual({ type: "none" })
  })

  test("opens the receipt a link's fragment names", () => {
    expect(documentLinkFromHash(fragment)).toEqual({
      type: "valid",
      owner: createSharedOwner(secret),
    })
  })

  test.each([
    ["a truncated fragment", fragment.slice(0, -1)],
    ["another version", `#2${fragment.slice(2)}`],
    ["text", "#hello"],
  ])("calls %s an invalid link", (_, hash) => {
    expect(documentLinkFromHash(hash)).toEqual({ type: "invalid" })
  })
})

const pageOrigin = "http://localhost:5180"

describe("fragmentFromScannedText", () => {
  test("takes the fragment of a receipt link", () => {
    expect(fragmentFromScannedText(link, pageOrigin)).toBe(fragment)
    expect(fragmentFromScannedText(` ${link}\n`, pageOrigin)).toBe(fragment)
  })

  test.each([
    ["edge's viewer", "https://edge.uctenka.finito.fit"],
    ["this page's own origin", pageOrigin],
  ])("takes the fragment of a link to %s", (_, origin) => {
    expect(fragmentFromScannedText(`${origin}/${fragment}`, pageOrigin)).toBe(
      fragment
    )
  })

  test.each([
    ["a link elsewhere", "https://example.com/jidelni-listek"],
    ["the fragment on another origin", `https://finito.fit/${fragment}`],
    ["plain http", link.replace("https:", "http:")],
    ["a receipt link with a broken fragment", link.slice(0, -1)],
    ["the viewer without a fragment", "https://uctenka.finito.fit/"],
    ["text that is no URL", "ABC-123"],
  ])("refuses %s", (_, text) => {
    expect(fragmentFromScannedText(text, pageOrigin)).toBeNull()
  })
})
