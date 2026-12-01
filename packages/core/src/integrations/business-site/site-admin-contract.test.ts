import { describe, expect, test } from "vitest"
import {
  CreateBusinessSiteAnswerSchema,
  CreateBusinessSiteRequestSchema,
} from "./site-admin-contract.ts"

describe("admin api contract", () => {
  test("takes any slug and template string, for the server to judge", () => {
    expect(
      CreateBusinessSiteRequestSchema.parse({
        slug: "Not A Slug",
        template: "x",
      })
    ).toEqual({ slug: "Not A Slug", template: "x" })
  })

  test("answers a created site with its pairing link, or why not", () => {
    const created = {
      status: "created",
      url: "https://sites.finito.fit/bistro",
      pairingUrl: "https://sites.finito.fit/bistro#pair=c0de",
    }
    expect(CreateBusinessSiteAnswerSchema.parse(created)).toEqual(created)
    expect(CreateBusinessSiteAnswerSchema.parse({ status: "taken" })).toEqual({
      status: "taken",
    })
    expect(
      CreateBusinessSiteAnswerSchema.safeParse({ status: "created" }).success
    ).toBe(false)
  })
})
