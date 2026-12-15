import { sqliteFalse, sqliteTrue } from "@evolu/common"
import { Ico } from "@payky/core/modules/legal-entity/legal-entity-types"
import { NonEmptyString255 } from "@payky/core/modules/shared/schema"
import { describe, expect, test } from "vitest"
import {
  appendFooterLine,
  documentsSwitchStep,
  footerCounts,
  footerSummary,
  formatChangeStartsNewSeries,
  initialPremisesChoice,
  paperLines,
  premisesOffered,
  premisesToSave,
} from "./receipts-utils.ts"

const complete = {
  legalName: NonEmptyString255("Lípa Gastro s.r.o."),
  addressLine: NonEmptyString255("Dlouhá 12"),
  city: NonEmptyString255("Praha 1"),
  postalCode: NonEmptyString255("110 00"),
  registrationNumber: Ico("25596641"),
  vatNumber: null,
  registerEntry: NonEmptyString255("C 123456 vedená u Městského soudu v Praze"),
  vatPayer: sqliteFalse,
} as const

const address = (addressLine: string) => ({
  addressLine: NonEmptyString255(addressLine),
  city: NonEmptyString255("Praha 2"),
  postalCode: NonEmptyString255("120 00"),
})
const vinohradska = address("Vinohradská 34")
const belehradska = address("Bělehradská 7")
const noTyping = { addressLine: "", city: "", postalCode: "" }

describe("documentsSwitchStep", () => {
  test("switches documents on over a complete identity and opens the wizard over an incomplete one", () => {
    expect(documentsSwitchStep(complete, true)).toBe("switchOn")
    expect(
      documentsSwitchStep({ ...complete, registerEntry: null }, true)
    ).toBe("wizard")
    expect(
      documentsSwitchStep({ ...complete, vatPayer: sqliteTrue }, true)
    ).toBe("wizard")
    expect(documentsSwitchStep(undefined, true)).toBe("wizard")
  })

  test("switches documents off whatever the identity holds", () => {
    expect(documentsSwitchStep(complete, false)).toBe("switchOff")
    expect(documentsSwitchStep(undefined, false)).toBe("switchOff")
  })
})

describe("the wizard's premises", () => {
  test("offers ARES's premises apart from the sídlo and opens on the sídlo, printing none", () => {
    const offered = premisesOffered(
      [address("Dlouhá 12"), vinohradska, belehradska].map((premises) =>
        premises.addressLine === "Dlouhá 12"
          ? {
              ...premises,
              city: complete.city,
              postalCode: complete.postalCode,
            }
          : premises
      ),
      complete
    )
    expect(offered).toEqual([vinohradska, belehradska])
    expect(initialPremisesChoice(undefined, offered)).toBe("seat")
    expect(
      initialPremisesChoice({ ...belehradska, printOnDocuments: null }, offered)
    ).toBe("seat")
    expect(premisesToSave("seat", offered, noTyping)).toEqual({ type: "off" })
  })

  test("opens on the premises printed now, ARES's one or another address", () => {
    const offered = [vinohradska, belehradska]
    expect(
      initialPremisesChoice(
        { ...belehradska, printOnDocuments: sqliteTrue },
        offered
      )
    ).toBe("ares:1")
    expect(
      initialPremisesChoice(
        { ...address("Jiná 1"), printOnDocuments: sqliteTrue },
        offered
      )
    ).toBe("other")
  })

  test("prints a picked ARES premises, or another address once all its parts are typed", () => {
    const offered = [vinohradska, belehradska]
    expect(premisesToSave("ares:0", offered, noTyping)).toEqual({
      type: "print",
      address: vinohradska,
    })
    expect(
      premisesToSave("other", offered, {
        addressLine: " Jiná 1 ",
        city: "Brno",
        postalCode: "602 00",
      })
    ).toEqual({
      type: "print",
      address: {
        addressLine: "Jiná 1",
        city: "Brno",
        postalCode: "602 00",
      },
    })
    expect(
      premisesToSave("other", offered, { ...noTyping, addressLine: "Jiná 1" })
    ).toEqual({ type: "incomplete" })
  })
})

describe("paperLines", () => {
  test("pads every row to the paper's 32 characters by its alignment", () => {
    const lines = paperLines([
      { type: "text", text: "Kavárna", align: "center", size: "large" },
      { type: "separator" },
      { type: "text", text: "Celkem", align: "left", emphasis: true },
    ])
    expect(lines).toEqual([
      {
        type: "text",
        text: `${" ".repeat(12)}Kavárna${" ".repeat(13)}`,
        bold: true,
        large: true,
      },
      { type: "text", text: "-".repeat(32), bold: false, large: false },
      {
        type: "text",
        text: `Celkem${" ".repeat(26)}`,
        bold: true,
        large: false,
      },
    ])
  })
})

describe("the footer's screen", () => {
  test("counts a draft's lines and characters, none for an empty one", () => {
    expect(footerCounts("")).toEqual({ lines: 0, characters: 0 })
    expect(footerCounts("Děkujeme!\nWi-Fi: lipa")).toEqual({
      lines: 2,
      characters: 21,
    })
  })

  test("appends a line under the text, or as the text when there is none", () => {
    expect(appendFooterLine("  ", "Wi-Fi: ")).toBe("Wi-Fi: ")
    expect(appendFooterLine("Děkujeme!\n\n", "www.")).toBe("Děkujeme!\nwww.")
  })

  test("sums a footer up by its first line with text", () => {
    expect(footerSummary(null)).toBeNull()
    expect(footerSummary("\n  Děkujeme!  \nWi-Fi")).toBe("Děkujeme!")
  })
})

describe("formatChangeStartsNewSeries", () => {
  test("asks once a code has numbered in the current period", () => {
    expect(formatChangeStartsNewSeries([])).toBe(false)
    expect(formatChangeStartsNewSeries([{ lastSerial: null }])).toBe(false)
    expect(
      formatChangeStartsNewSeries([{ lastSerial: null }, { lastSerial: 3 }])
    ).toBe(true)
  })
})
