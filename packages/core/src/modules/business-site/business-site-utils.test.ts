import { DateIso } from "@evolu/common"
import { describe, expect, test } from "vitest"
import type {
  PublicOffer,
  PublicOpeningHours,
} from "../../integrations/business-site/site-template-contract.ts"
import { closedWeek } from "../opening-hours/opening-hours-types.ts"
import { NonEmptyString255 } from "../shared/schema.ts"
import { siteManifest } from "./business-site-test-fixtures.ts"
import { composeSiteContent } from "./business-site-utils.ts"

const offer: PublicOffer = {
  name: NonEmptyString255("Lunch"),
  status: "published",
  validFrom: null,
  validTo: null,
  sections: [],
}

const hours: PublicOpeningHours = {
  week: closedWeek,
  publicHolidaysCountry: "CZ",
  seasons: [],
  exceptions: [],
}

const at = (time: string) => DateIso.orThrow(`2026-11-30T${time}.000Z`)

const state = {
  manifest: siteManifest("1", [
    { key: "gallery", type: "pictures", label: { en: "Gallery" } },
  ]),
  values: {
    name: "Bistro",
    showMap: true,
    colorScheme: "dark",
    menu: "offer-1",
    hours: "ignored",
    gallery: "unknown type",
    retired: "no such field",
  },
  published: true,
  offers: new Map([["offer-1", offer]]),
  openingHours: hours,
  versions: {
    connection: at("10:00:00"),
    offers: at("11:00:00") as DateIso | null,
    openingHours: null as DateIso | null,
  },
}

describe("composeSiteContent", () => {
  test("gives each known field its value in manifest order, the chosen offer and the account's hours", () => {
    const content = composeSiteContent(state)

    expect(content).toEqual({
      contract: 1,
      version: at("11:00:00"),
      versions: state.versions,
      published: true,
      values: {
        name: "Bistro",
        showMap: true,
        colorScheme: "dark",
        menu: offer,
        hours,
      },
    })
    expect(Object.keys(content.values)).toEqual([
      "name",
      "showMap",
      "colorScheme",
      "menu",
      "hours",
    ])
  })

  test("sends null for a value missing, of the wrong type or no longer offered", () => {
    expect(
      composeSiteContent({
        ...state,
        values: { name: true, showMap: "yes", colorScheme: "sepia" },
        published: false,
        openingHours: null,
      }).values
    ).toEqual({
      name: null,
      showMap: null,
      colorScheme: null,
      menu: null,
      hours: null,
    })
  })

  test("sends null for an offer that is gone or a value that is no offer id", () => {
    expect(
      composeSiteContent({ ...state, offers: new Map() }).values.menu
    ).toBeNull()
    expect(
      composeSiteContent({ ...state, values: { menu: true } }).values.menu
    ).toBeNull()
  })

  test("is the same for the same state", () => {
    expect(JSON.stringify(composeSiteContent(state))).toBe(
      JSON.stringify(composeSiteContent({ ...state }))
    )
  })

  test("is versioned by the latest of the connection, the offers and the hours", () => {
    const version = (versions: (typeof state)["versions"]) =>
      composeSiteContent({ ...state, versions }).version

    // Each part's version goes too, which the site orders pushes by.
    expect(composeSiteContent(state).versions).toEqual(state.versions)
    expect(
      version({
        connection: at("12:00:00"),
        offers: at("11:00:00"),
        openingHours: null,
      })
    ).toBe(at("12:00:00"))
    expect(
      version({
        connection: at("10:00:00"),
        offers: null,
        openingHours: at("10:30:00"),
      })
    ).toBe(at("10:30:00"))
    expect(
      version({
        connection: at("10:00:00"),
        offers: at("11:00:00"),
        openingHours: at("10:30:00"),
      })
    ).toBe(at("11:00:00"))
  })
})
