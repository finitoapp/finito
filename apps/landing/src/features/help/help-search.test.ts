import { describe, expect, test, vi } from "vitest"

// The help center is Finito's landing's only.
vi.mock("@/core/app-env.ts", () => ({
  appEnv: {
    PAYKY_LANDING_BRAND: "finito",
    VITE_PAYKY_API_BASE_URL: undefined,
  },
}))

const { helpSearchIndex } = await import("@/features/help/help-search-index.ts")
const { searchHelp } = await import("@/features/help/help-search.ts")

describe("help search", () => {
  const cs = helpSearchIndex("cs")

  test("finds a guide by an inflected word without its accents", () => {
    const { guides } = searchHelp(cs, "  vraceni  PENĚZ ")
    expect(guides[0]?.route).toBe("/napoveda/vraceni-penez")
  })

  test("ranks a guide named by the query before one mentioning it", () => {
    const { guides } = searchHelp(cs, "statistiky")
    expect(guides[0]?.route).toBe("/napoveda/statistiky")
    expect(guides.length).toBeGreaterThan(1)
  })

  test("finds a section and a question with their guide's address", () => {
    const { sections, questions } = searchHelp(cs, "token")
    expect(sections).toContainEqual({
      title: "Token v bance",
      detail: "Propojení s Fio bankou",
      route: "/napoveda/fio-banka#token-v-bance",
    })
    expect(questions.map((hit) => hit.title)).toContain(
      "Může aplikace s tokenem posílat peníze?"
    )
  })

  test("finds nothing for an empty query or a word no guide has", () => {
    expect(searchHelp(cs, " ")).toEqual({
      guides: [],
      sections: [],
      questions: [],
    })
    expect(searchHelp(cs, "xylofon").guides).toEqual([])
  })
})
