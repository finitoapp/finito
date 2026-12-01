import { createIdFromString, DateIso, testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { z } from "zod"
import {
  addOfferLines,
  addOfferSection,
  createOffer,
  updateOffer,
  updateOfferLine,
} from "../../modules/offer/offer-actions.ts"
import { deriveOfferOwner } from "../../modules/offer/offer-owner.ts"
import { offerDetailQuery } from "../../modules/offer/offer-queries.ts"
import {
  closedWeek,
  OpeningIntervalsJson,
  OpeningWeekJson,
} from "../../modules/opening-hours/opening-hours-types.ts"
import {
  decodeOpeningHours,
  openingHoursOn,
} from "../../modules/opening-hours/opening-hours-utils.ts"
import { createRowId } from "../../modules/shared/evolu-utils.ts"
import {
  DateStringSchema,
  Integer,
  NonEmptyString255,
  TimeOfDaySchema,
  TimestampMs,
} from "../../modules/shared/schema.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import {
  isSiteUrlUnder,
  knownSiteTemplateFields,
  localizedText,
  missingRequiredSiteFields,
  type PublicOffer,
  PublicOfferSchema,
  PublicOpeningHoursSchema,
  parsePairingLink,
  type SiteTemplateManifest,
  SiteTemplateManifestJson,
  SiteTemplateManifestSchema,
  shownPublicOffer,
  siteApiBaseUrl,
  siteContentSchema,
  siteContentValuesSchema,
  toPublicOffer,
} from "./site-template-contract.ts"

const manifest = SiteTemplateManifestSchema.parse({
  contract: 1,
  template: "basic",
  revision: "1",
  name: { en: "Basic", cs: "Základní" },
  fields: [
    { key: "name", type: "text", label: { en: "Name" }, required: true },
    {
      key: "tagline",
      type: "text",
      label: { en: "Tagline" },
      maxLength: 10,
    },
    { key: "about", type: "longText", label: { en: "About" } },
    { key: "website", type: "url", label: { en: "Website" } },
    { key: "email", type: "email", label: { en: "E-mail" } },
    { key: "phone", type: "phone", label: { en: "Phone" } },
    { key: "showMap", type: "boolean", label: { en: "Map" }, default: true },
    {
      key: "colorScheme",
      type: "select",
      label: { en: "Colours" },
      required: true,
      options: [
        { value: "light", label: { en: "Light" } },
        { value: "dark", label: { en: "Dark" } },
      ],
    },
    { key: "menu", type: "offer", label: { en: "Menu" }, required: true },
    { key: "hours", type: "openingHours", label: { en: "Hours" } },
  ],
})

const manifestWith = (fields: ReadonlyArray<unknown>) =>
  SiteTemplateManifestSchema.safeParse({
    contract: 1,
    template: "basic",
    revision: "2",
    name: { en: "Basic" },
    fields,
  })

const date = (value: string) => DateStringSchema.parse(value)
const nineToFive = [
  {
    opens: TimeOfDaySchema.parse("09:00"),
    closes: TimeOfDaySchema.parse("17:00"),
  },
]

describe("template manifest", () => {
  test("skips a field of an unknown type, and keeps it through storage", () => {
    const parsed = manifestWith([
      { key: "name", type: "text", label: { en: "Name" } },
      { key: "gallery", type: "pictures", label: { en: "Pictures" }, max: 9 },
    ])
    if (!parsed.success) throw parsed.error

    const known = knownSiteTemplateFields(parsed.data)
    expect(known.fields.map((field) => field.key)).toEqual(["name"])
    expect(known.skippedFields).toBe(1)

    const stored = z.encode(SiteTemplateManifestJson, parsed.data)
    expect(JSON.parse(stored).fields[1]).toEqual({
      key: "gallery",
      type: "pictures",
      label: { en: "Pictures" },
      max: 9,
    })
    expect(z.decode(SiteTemplateManifestJson, stored)).toEqual(parsed.data)
  })

  test.each([
    [
      "duplicate keys",
      [
        { key: "name", type: "text", label: { en: "Name" } },
        { key: "name", type: "pictures", label: { en: "Name" } },
      ],
    ],
    [
      "a key with a dash",
      [{ key: "my-name", type: "text", label: { en: "N" } }],
    ],
    ["a key in capitals", [{ key: "Name", type: "text", label: { en: "N" } }]],
    [
      "a known type that does not parse",
      [{ key: "name", type: "text", label: { en: "N" }, maxLength: 256 }],
    ],
    [
      "a field with no English label",
      [{ key: "name", type: "url", label: {} }],
    ],
    [
      "a select with no option",
      [{ key: "scheme", type: "select", label: { en: "S" }, options: [] }],
    ],
    [
      "a select with an option twice",
      [
        {
          key: "scheme",
          type: "select",
          label: { en: "S" },
          options: [
            { value: "a", label: { en: "A" } },
            { value: "a", label: { en: "B" } },
          ],
        },
      ],
    ],
    [
      "51 fields",
      Array.from({ length: 51 }, (_, index) => ({
        key: `field${index}`,
        type: "text",
        label: { en: "F" },
      })),
    ],
  ])("refuses %s", (_case, fields) => {
    expect(manifestWith(fields).success).toBe(false)
  })

  test("labels fall back to English", () => {
    expect(localizedText(manifest.name, "cs")).toBe("Základní")
    expect(localizedText(manifest.name, "vi")).toBe("Basic")
  })
})

describe("site content values", () => {
  const values = siteContentValuesSchema(manifest)

  test("take null or nothing for any field, a required one included", () => {
    expect(values.parse({ name: null })).toEqual({
      name: null,
      tagline: null,
      about: null,
      website: null,
      email: null,
      phone: null,
      showMap: null,
      colorScheme: null,
      menu: null,
      hours: null,
    })
  })

  test("drop a key the manifest does not have", () => {
    expect(values.parse({ name: "Bistro", gallery: "x" })).not.toHaveProperty(
      "gallery"
    )
  })

  test("check each value against its field", () => {
    const accepts = (value: Record<string, unknown>) =>
      values.safeParse(value).success

    expect(
      accepts({
        name: "Bistro",
        tagline: "Since 1990",
        website: "https://bistro.example",
        email: "hi@bistro.example",
        phone: "+420 123 456 789",
        showMap: false,
        colorScheme: "dark",
      })
    ).toBe(true)
    expect(accepts({ name: "x".repeat(255) })).toBe(true)
    expect(accepts({ name: "x".repeat(256) })).toBe(false)
    expect(accepts({ tagline: "x".repeat(11) })).toBe(false)
    expect(accepts({ about: "x".repeat(2001) })).toBe(false)
    expect(accepts({ colorScheme: "blue" })).toBe(false)
    expect(accepts({ website: "javascript:alert(1)" })).toBe(false)
    expect(accepts({ email: "not an address" })).toBe(false)
    expect(accepts({ phone: "1".repeat(65) })).toBe(false)
    expect(accepts({ showMap: "yes" })).toBe(false)
    expect(accepts({ menu: "an offer id" })).toBe(false)
  })

  test("a push carries its version and published switch around them", () => {
    const version = DateIso.orThrow("2026-11-30T10:00:00.000Z")
    const content = {
      contract: 1,
      version,
      versions: { connection: version, offers: null, openingHours: null },
      published: true,
      values: { name: "Bistro" },
    }
    expect(siteContentSchema(manifest).parse(content)).toMatchObject({
      version: content.version,
      values: { name: "Bistro", menu: null },
    })
    expect(
      siteContentSchema(manifest).safeParse({ ...content, version: "today" })
        .success
    ).toBe(false)
  })

  test("the form, not the site, asks for the required fields", () => {
    expect(
      missingRequiredSiteFields(manifest, { name: "  ", colorScheme: "dark" })
    ).toEqual(["name", "menu"])
    expect(
      missingRequiredSiteFields(manifest, {
        name: "Bistro",
        colorScheme: "dark",
        menu: "offer id",
      })
    ).toEqual([])
  })
})

describe("pairing link", () => {
  const sitesUrl = "https://sites.finito.fit"

  test("gives the site's URL, its slug and the code", () => {
    expect(
      parsePairingLink(
        " https://sites.finito.fit/bistro#pair=Ab_9-x ",
        sitesUrl
      )
    ).toEqual({
      ok: true,
      value: {
        url: "https://sites.finito.fit/bistro",
        slug: "bistro",
        code: "Ab_9-x",
      },
    })
    expect(siteApiBaseUrl("https://sites.finito.fit/bistro")).toBe(
      "https://sites.finito.fit/bistro/api"
    )
  })

  test("reads a sites host served under a path, as the e2e mock does", () => {
    expect(
      parsePairingLink(
        "http://10.0.2.2:8787/sites/bistro#pair=code",
        "http://10.0.2.2:8787/sites"
      )
    ).toMatchObject({
      ok: true,
      value: { url: "http://10.0.2.2:8787/sites/bistro" },
    })
  })

  test.each([
    ["another origin", "https://evil.example/bistro#pair=code", "foreignSite"],
    ["plain http", "http://sites.finito.fit/bistro#pair=code", "foreignSite"],
    ["no code", "https://sites.finito.fit/bistro", "missingCode"],
    ["an empty code", "https://sites.finito.fit/bistro#pair=", "missingCode"],
    [
      "a code with spaces",
      "https://sites.finito.fit/bistro#pair=a%20b",
      "invalid",
    ],
    ["two segments", "https://sites.finito.fit/bistro/menu#pair=c", "invalid"],
    ["a trailing slash", "https://sites.finito.fit/bistro/#pair=c", "invalid"],
    ["no slug", "https://sites.finito.fit/#pair=code", "invalid"],
    ["a reserved slug", "https://sites.finito.fit/admin#pair=code", "reserved"],
    ["a query", "https://sites.finito.fit/bistro?x=1#pair=code", "invalid"],
    ["credentials", "https://me@sites.finito.fit/bistro#pair=code", "invalid"],
    ["not a link", "bistro#pair=code", "invalid"],
  ])("refuses %s", (_case, link, error) => {
    expect(parsePairingLink(link, sitesUrl)).toEqual({ ok: false, error })
  })

  test("a site's URL is under the sites host only exactly as pairing stores it", () => {
    expect(isSiteUrlUnder("https://sites.finito.fit/bistro", sitesUrl)).toBe(
      true
    )
    for (const url of [
      "https://sites.example.com/bistro",
      "https://sites.finito.fit/bistro/",
      "https://sites.finito.fit/bistro#pair=code",
      "https://sites.finito.fit/bistro?x=1",
      "https://sites.finito.fit/bistro/menu",
      "https://sites.finito.fit/admin",
      "not a url",
    ])
      expect(isSiteUrlUnder(url, sitesUrl), url).toBe(false)
  })
})

describe("public offer", () => {
  test("is composed from the offer's detail, in order and without ids", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun({ evolu })
    const owner = deriveOfferOwner(evolu.appOwner)
    const name = NonEmptyString255

    const offerId = await run.ok(createOffer({ owner, name: name("Lunch") }))
    await run.ok(
      updateOffer({
        owner,
        id: offerId,
        status: "published",
        validTo: TimestampMs(2000),
      })
    )
    const offerSectionId = await run.ok(
      addOfferSection({ owner, offerId, name: name("Soups") })
    )
    const [broth, goulash] = await run.ok(
      addOfferLines({
        owner,
        offerSectionId,
        catalogItems: [
          {
            id: createRowId<"CatalogItem">(),
            name: name("Broth"),
            description: name("With noodles"),
            currency: "CZK",
            unitAmount: Integer(4900),
            libraryProductId: name("broth"),
          },
          {
            id: createRowId<"CatalogItem">(),
            name: name("Goulash"),
            description: null,
            currency: "CZK",
            unitAmount: Integer(5900),
            libraryProductId: null,
          },
        ],
      })
    )
    if (broth === undefined || goulash === undefined) throw new Error("Lines")
    await run.ok(
      updateOfferLine({ owner, id: goulash, availability: "soldOut" })
    )
    const [detail] = await evolu.loadQuery(offerDetailQuery(owner.id, offerId))
    if (detail === undefined) throw new Error("No offer.")

    const offer = toPublicOffer(detail)
    expect(offer).toEqual({
      name: "Lunch",
      status: "published",
      validFrom: null,
      validTo: 2000,
      sections: [
        {
          name: "Soups",
          lines: [
            {
              name: "Broth",
              description: "With noodles",
              currency: "CZK",
              unitAmount: 4900,
              availability: null,
              libraryProductId: "broth",
            },
            {
              name: "Goulash",
              description: null,
              currency: "CZK",
              unitAmount: 5900,
              availability: "soldOut",
              libraryProductId: null,
            },
          ],
        },
      ],
    })
    expect(PublicOfferSchema.parse(JSON.parse(JSON.stringify(offer)))).toEqual(
      offer
    )
  }, 15_000)

  const line = (
    lineName: string,
    availability: PublicOffer["sections"][number]["lines"][number]["availability"]
  ) => ({
    name: NonEmptyString255(lineName),
    description: null,
    currency: "CZK" as const,
    unitAmount: Integer(100),
    availability,
    libraryProductId: null,
  })

  const offer: PublicOffer = {
    name: NonEmptyString255("Lunch"),
    status: "published",
    validFrom: TimestampMs(1000),
    validTo: TimestampMs(2000),
    sections: [
      {
        name: NonEmptyString255("Soups"),
        lines: [line("Broth", "hidden"), line("Goulash", "soldOut")],
      },
      { name: NonEmptyString255("Desserts"), lines: [line("Cake", "hidden")] },
    ],
  }

  test("shows while live, without hidden lines and the sections they empty", () => {
    expect(shownPublicOffer(offer, 1000)).toEqual({
      ...offer,
      sections: [{ name: "Soups", lines: [line("Goulash", "soldOut")] }],
    })
    expect(shownPublicOffer(offer, 999)).toBeNull()
    expect(shownPublicOffer(offer, 2001)).toBeNull()
    expect(shownPublicOffer({ ...offer, status: "draft" }, 1500)).toBeNull()
  })
})

describe("public opening hours", () => {
  test("carry the rules through JSON, so the site resolves each day the same", () => {
    const week = { ...closedWeek, wednesday: nineToFive }
    const hours = decodeOpeningHours({
      openingHours: [
        {
          weekJson: z.encode(OpeningWeekJson, week),
          publicHolidaysCountry: "CZ",
        },
      ],
      seasons: [
        {
          id: createIdFromString("Summer"),
          name: NonEmptyString255("Summer"),
          validFrom: date("2026-07-01"),
          validTo: date("2026-08-31"),
          weekJson: z.encode(OpeningWeekJson, closedWeek),
        },
      ],
      exceptions: [
        {
          id: createIdFromString("Party"),
          dateFrom: date("2026-07-08"),
          dateTo: date("2026-07-08"),
          intervalsJson: z.encode(OpeningIntervalsJson, nineToFive),
          note: null,
        },
      ],
    })

    const pushed = PublicOpeningHoursSchema.parse(
      JSON.parse(JSON.stringify(hours))
    )

    expect(pushed).toEqual(hours)
    // Wednesdays: base week, a holiday, the season, the exception.
    for (const day of [
      "2026-06-24",
      "2026-10-28",
      "2026-07-01",
      "2026-07-08",
    ]) {
      expect(openingHoursOn(date(day), pushed)).toEqual(
        openingHoursOn(date(day), hours)
      )
    }
    expect(
      ["2026-06-24", "2026-10-28", "2026-07-01", "2026-07-08"].map(
        (day) => openingHoursOn(date(day), pushed).source
      )
    ).toEqual(["week", "publicHoliday", "season", "exception"])
  })

  test("refuse an interval that closes before it opens", () => {
    const hours = {
      week: { ...closedWeek, monday: [{ opens: "17:00", closes: "09:00" }] },
      publicHolidaysCountry: null,
      seasons: [],
      exceptions: [],
    }
    expect(PublicOpeningHoursSchema.safeParse(hours).success).toBe(false)
  })
})

test("a template's own manifest cannot misspell a type, which a parse would skip", () => {
  const misspelt: SiteTemplateManifest["fields"][number] = {
    key: "name",
    // @ts-expect-error `txt` is no field type.
    type: "txt",
    label: { en: "Name" },
  }
  const parsed = manifestWith([misspelt])
  if (!parsed.success) throw parsed.error
  expect(knownSiteTemplateFields(parsed.data).skippedFields).toBe(1)
})
