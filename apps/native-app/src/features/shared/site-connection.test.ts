import { SiteTemplateManifestJson } from "@payky/core/integrations/business-site/site-template-contract"
import {
  siteManifest,
  siteUrl,
} from "@payky/core/modules/business-site/business-site-test-fixtures"
import {
  type BusinessSiteValues,
  BusinessSiteValuesJson,
} from "@payky/core/modules/business-site/business-site-types"
import { describe, expect, test } from "vitest"
import { z } from "zod"
import {
  siteConnectionName,
  sitesShowingOffer,
  someSiteShowsAnOffer,
} from "./site-connection.ts"

const connection = (slug: string, values: BusinessSiteValues) => ({
  url: siteUrl(slug),
  manifestJson: z.encode(SiteTemplateManifestJson, siteManifest()),
  valuesJson: z.encode(BusinessSiteValuesJson, values),
})

describe("a connected site", () => {
  test("is named by its name field, else by its slug", () => {
    expect(siteConnectionName(connection("bistro", { name: " U Lípy " }))).toBe(
      "U Lípy"
    )
    expect(siteConnectionName(connection("bistro", { name: "  " }))).toBe(
      "bistro"
    )
    expect(
      siteConnectionName({
        ...connection("bistro", { name: "U Lípy" }),
        manifestJson: "{}",
      })
    ).toBe("bistro")
  })

  test("shows the offers its offer fields pick, and no other value", () => {
    const lunch = connection("lunch", { menu: "offer-1" })
    const named = connection("named", { name: "offer-1", menu: null })
    const dinner = connection("dinner", { menu: "offer-2" })
    const all = [lunch, named, dinner]

    expect(sitesShowingOffer(all, "offer-1")).toEqual([lunch])
    expect(sitesShowingOffer(all, "offer-3")).toEqual([])
    expect(someSiteShowsAnOffer(all)).toBe(true)
    expect(someSiteShowsAnOffer([named])).toBe(false)
    expect(someSiteShowsAnOffer([])).toBe(false)
  })
})
