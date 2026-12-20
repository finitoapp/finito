import { describe, expect, test } from "vitest"
import { paperLines } from "./paper-lines.ts"

describe("paperLines", () => {
  test("gives every row's lines as the printer prints them, with their alignment", () => {
    const lines = paperLines([
      { type: "text", text: "Kavárna Lípa", align: "center", size: "large" },
      { type: "separator" },
      {
        type: "text",
        text: "Celkem\tza polévku dne s domácím chlebem",
        align: "left",
        emphasis: true,
      },
    ])
    expect(lines).toEqual([
      {
        type: "text",
        text: "Kavárna Lípa",
        align: "center",
        bold: true,
        large: true,
      },
      {
        type: "text",
        text: "-".repeat(32),
        align: "left",
        bold: false,
        large: false,
      },
      {
        type: "text",
        text: "Celkem za polévku dne s domácím",
        align: "left",
        bold: true,
        large: false,
      },
      {
        type: "text",
        text: "chlebem",
        align: "left",
        bold: true,
        large: false,
      },
    ])
  })
})
