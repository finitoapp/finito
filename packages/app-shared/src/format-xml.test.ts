import { describe, expect, test } from "vitest"
import { formatXmlForReading } from "./format-xml.ts"

describe("formatXmlForReading", () => {
  test("puts each tag on its own line, indented by depth, text kept with its element", () => {
    expect(
      formatXmlForReading(
        '<?xml version="1.0"?><soap:Envelope><soap:Header><wsse:Token>MIID==</wsse:Token></soap:Header>\n  <soap:Body><eet:Hlavicka uuid_zpravy="a5f1"/><eet:Potvrzeni fik="b3a0" test="true"/></soap:Body></soap:Envelope>'
      )
    ).toBe(
      [
        '<?xml version="1.0"?>',
        "<soap:Envelope>",
        "  <soap:Header>",
        "    <wsse:Token>MIID==</wsse:Token>",
        "  </soap:Header>",
        "  <soap:Body>",
        '    <eet:Hlavicka uuid_zpravy="a5f1"/>',
        '    <eet:Potvrzeni fik="b3a0" test="true"/>',
        "  </soap:Body>",
        "</soap:Envelope>",
      ].join("\n")
    )
  })

  test("leaves a text that is not XML as it is", () => {
    expect(formatXmlForReading("Service unavailable")).toBe(
      "Service unavailable"
    )
  })
})
