import { Ico } from "@payky/core/modules/legal-entity/legal-entity-types"
import { describe, expect, it } from "vitest"
import { classifyAresQuery, queryOfHit } from "./ares-query.ts"

describe("classifyAresQuery", () => {
  it("takes 8 digits that pass the IČO check as an IČO", () => {
    expect(classifyAresQuery(" 25596641 ")).toEqual({
      type: "registrationNumber",
      registrationNumber: "25596641",
    })
  })

  it("refuses 8 digits that fail the IČO check, so nothing is sent", () => {
    expect(classifyAresQuery("25596640")).toEqual({
      type: "invalidRegistrationNumber",
    })
  })

  it("takes anything else as a name, and refuses one shorter than 3 characters", () => {
    expect(classifyAresQuery(" Lípa Gastro ")).toEqual({
      type: "name",
      name: "Lípa Gastro",
    })
    expect(classifyAresQuery("1234567")).toEqual({
      type: "name",
      name: "1234567",
    })
    expect(classifyAresQuery(" ab ")).toEqual({ type: "nameTooShort" })
  })
})

describe("queryOfHit", () => {
  it("enters a picked hit's IČO exactly as typing it would", () => {
    const registrationNumber = Ico("25596641")
    expect(queryOfHit({ registrationNumber })).toEqual(
      classifyAresQuery("25596641")
    )
    expect(queryOfHit({ registrationNumber })).toEqual({
      type: "registrationNumber",
      registrationNumber,
    })
  })
})
