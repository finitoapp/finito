import { describe, expect, test } from "vitest"
import { paperLines } from "./paper-lines.ts"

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
