import { DateIso, err, ok, sqliteFalse, sqliteTrue } from "@evolu/common"
import type { BusinessSiteApiError } from "@payky/core/integrations/business-site/business-site-client"
import {
  type BusinessSiteState,
  type SiteTemplateManifest,
  SiteTemplateManifestSchema,
} from "@payky/core/integrations/business-site/site-template-contract"
import { siteUrl } from "@payky/core/modules/business-site/business-site-test-fixtures"
import { describe, expect, test } from "vitest"
import {
  type ConnectSiteError,
  connectErrorKey,
  publishedSwitchValue,
  siteFormControls,
  siteFormErrors,
  siteStatus,
  siteValuesToSave,
} from "./site-form.ts"

const manifest: SiteTemplateManifest = SiteTemplateManifestSchema.parse({
  contract: 1,
  template: "basic",
  revision: "1",
  name: { en: "Basic" },
  fields: [
    { key: "name", type: "text", label: { en: "Name" }, required: true },
    { key: "tagline", type: "text", label: { en: "Tagline" }, maxLength: 12 },
    { key: "about", type: "longText", label: { en: "About" } },
    { key: "web", type: "url", label: { en: "Web" } },
    { key: "email", type: "email", label: { en: "Email" } },
    { key: "phone", type: "phone", label: { en: "Phone" } },
    { key: "showMap", type: "boolean", label: { en: "Map" }, default: true },
    {
      key: "colorScheme",
      type: "select",
      label: { en: "Colours" },
      options: [
        { value: "light", label: { en: "Light" } },
        { value: "dark", label: { en: "Dark" } },
      ],
    },
    { key: "menu", type: "offer", label: { en: "Menu" }, required: true },
    { key: "gallery", type: "pictures", label: { en: "Gallery" } },
    { key: "hours", type: "openingHours", label: { en: "Hours" } },
  ],
})

describe("the site's form", () => {
  test("draws each field by its type, in order, and skips a type it does not know", () => {
    const { controls, skippedFields } = siteFormControls(manifest)
    expect(
      controls.map(({ kind, field, ...rest }) => [field.key, kind, rest])
    ).toEqual([
      [
        "name",
        "input",
        {
          input: {
            keyboardType: "default",
            autoCapitalize: "sentences",
            autoCorrect: true,
            maxLength: 255,
          },
        },
      ],
      [
        "tagline",
        "input",
        {
          input: {
            keyboardType: "default",
            autoCapitalize: "sentences",
            autoCorrect: true,
            maxLength: 12,
          },
        },
      ],
      [
        "about",
        "textarea",
        {
          input: {
            keyboardType: "default",
            autoCapitalize: "sentences",
            autoCorrect: true,
            maxLength: 2000,
          },
        },
      ],
      [
        "web",
        "input",
        {
          input: {
            keyboardType: "url",
            autoCapitalize: "none",
            autoCorrect: false,
            maxLength: undefined,
          },
        },
      ],
      [
        "email",
        "input",
        {
          input: {
            keyboardType: "email-address",
            autoCapitalize: "none",
            autoCorrect: false,
            maxLength: undefined,
          },
        },
      ],
      [
        "phone",
        "input",
        {
          input: {
            keyboardType: "phone-pad",
            autoCapitalize: "none",
            autoCorrect: false,
            maxLength: undefined,
          },
        },
      ],
      ["showMap", "switch", {}],
      ["colorScheme", "select", {}],
      ["menu", "offer", {}],
      ["hours", "openingHours", {}],
    ])
    expect(skippedFields).toBe(1)
  })

  test("saves trimmed texts, blank ones as none, each switch as shown, and keeps what it skipped", () => {
    expect(
      siteValuesToSave(manifest, {
        name: "  Bistro  ",
        tagline: "   ",
        web: true,
        colorScheme: "dark",
        menu: "offer-1",
        gallery: "kept",
      })
    ).toEqual({
      name: "Bistro",
      tagline: null,
      about: null,
      web: null,
      email: null,
      phone: null,
      showMap: true,
      colorScheme: "dark",
      menu: "offer-1",
      gallery: "kept",
    })
  })

  test("refuses an empty required field and a value the template does not take", () => {
    expect(
      siteFormErrors(
        manifest,
        siteValuesToSave(manifest, {
          name: " ",
          web: "not a link",
          email: "bistro@example.com",
          colorScheme: "sepia",
        })
      )
    ).toEqual({
      name: "required",
      web: "invalid",
      colorScheme: "invalid",
      menu: "required",
    })
    expect(
      siteFormErrors(
        manifest,
        siteValuesToSave(manifest, {
          name: "Bistro",
          web: "https://bistro.example",
          menu: "offer-1",
        })
      )
    ).toEqual({})
  })

  test("starts Published on until the form is first saved, then as saved", () => {
    expect(publishedSwitchValue(null)).toBe(true)
    expect(publishedSwitchValue(sqliteTrue)).toBe(true)
    expect(publishedSwitchValue(sqliteFalse)).toBe(false)
  })
})

describe("a connected site's status", () => {
  const version = DateIso.orThrow("2026-11-30T10:00:00.000Z")
  const earlier = DateIso.orThrow("2026-11-30T09:00:00.000Z")
  const answer = (
    state: Partial<BusinessSiteState>
  ): ReturnType<typeof siteStatus> =>
    siteStatus(
      ok({
        status: "active",
        url: siteUrl(),
        manifest,
        contentVersion: version,
        ...state,
      }),
      { version, published: true }
    )

  test("is live once the site holds this device's version or a newer one", () => {
    expect(answer({})).toBe("live")
    expect(
      siteStatus(
        ok({
          status: "active",
          url: siteUrl(),
          manifest,
          contentVersion: version,
        }),
        { version: earlier, published: true }
      )
    ).toBe("live")
    expect(
      siteStatus(
        ok({
          status: "active",
          url: siteUrl(),
          manifest,
          contentVersion: version,
        }),
        { version, published: false }
      )
    ).toBe("hidden")
  })

  test("waits for the publish job while the site holds an older version or none", () => {
    expect(answer({ contentVersion: earlier })).toBe("waiting")
    expect(answer({ contentVersion: null })).toBe("waiting")
  })

  test("is taken down while blocked, disconnected on a refused token, and unreachable otherwise", () => {
    expect(answer({ status: "blocked" })).toBe("blocked")
    const failed = (error: BusinessSiteApiError) =>
      siteStatus(err(error), { version, published: true })
    expect(
      failed({
        type: "BusinessSiteHttpError",
        message: "",
        status: 401,
        responseBody: "",
      })
    ).toBe("disconnected")
    expect(
      failed({
        type: "BusinessSiteHttpError",
        message: "",
        status: 503,
        responseBody: "",
      })
    ).toBe("unreachable")
    expect(failed({ type: "FetchError", error: new Error("offline") })).toBe(
      "unreachable"
    )
  })
})

describe("connecting a site", () => {
  test("tells each failure apart", () => {
    const keys = (
      [
        { type: "BusinessSiteLinkInvalid", rejection: "invalid" },
        { type: "BusinessSiteLinkInvalid", rejection: "reserved" },
        { type: "BusinessSiteLinkInvalid", rejection: "foreignSite" },
        { type: "BusinessSiteLinkInvalid", rejection: "missingCode" },
        { type: "BusinessSitePairingRefused", url: siteUrl() },
        {
          type: "BusinessSiteHttpError",
          message: "",
          status: 500,
          responseBody: "",
        },
        { type: "FetchError", error: new Error("offline") },
      ] satisfies ReadonlyArray<ConnectSiteError>
    ).map(connectErrorKey)
    expect(keys).toEqual([
      "settings.website.connect.error.invalid",
      "settings.website.connect.error.invalid",
      "settings.website.connect.error.foreignSite",
      "settings.website.connect.error.missingCode",
      "settings.website.connect.error.refused",
      "settings.website.connect.error.unreachable",
      "settings.website.connect.error.unreachable",
    ])
  })
})
