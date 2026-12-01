import {
  knownSiteTemplateFields,
  SiteTemplateManifestSchema,
} from "@payky/core/integrations/business-site/site-template-contract"
import { describe, expect, test } from "vitest"
import { routeSiteRequest, sitePath } from "../server/site-host"
import { templates } from "./templates"

describe("templates", () => {
  test("each manifest parses as Finito reads it, names its template and has no field of an unknown type", () => {
    for (const [name, { manifest }] of Object.entries(templates)) {
      expect(SiteTemplateManifestSchema.parse(manifest), name).toEqual(manifest)
      expect(manifest.template).toBe(name)
      expect(knownSiteTemplateFields(manifest).skippedFields, name).toBe(0)
    }
  })

  test("the basic manifest asks for the plan's fields, labelled in every app language", () => {
    const { fields } = templates.basic.manifest
    expect(fields.map(({ key, type }) => `${key}:${type}`)).toEqual([
      "name:text",
      "tagline:text",
      "about:longText",
      "address:text",
      "showMap:boolean",
      "phone:phone",
      "email:email",
      "instagram:url",
      "facebook:url",
      "hours:openingHours",
      "menu:offer",
      "colorScheme:select",
    ])
    for (const field of knownSiteTemplateFields(templates.basic.manifest)
      .fields) {
      const labels = [
        field.label,
        ...(field.type === "select"
          ? field.options.map((option) => option.label)
          : []),
      ]
      for (const label of labels)
        expect(Object.keys(label).sort(), field.key).toEqual([
          "cs",
          "en",
          "sk",
          "vi",
        ])
    }
  })

  test("every page is one the proxy rewrites to, never the site API", () => {
    for (const [name, { pages }] of Object.entries(templates))
      for (const page of Object.keys(pages)) {
        expect(page, name).toMatch(/^(?:[a-z]+)?$/u)
        expect(
          routeSiteRequest({
            host: "sites.finito.fit",
            pathname: page === "" ? "/bistro" : `/bistro/${page}`,
            allowDevHosts: false,
          }),
          `${name} ${page}`
        ).toEqual({ type: "rewrite", pathname: sitePath("bistro", page) })
      }
  })
})
