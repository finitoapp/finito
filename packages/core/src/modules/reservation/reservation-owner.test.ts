import { createAppOwner } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { deriveBusinessSiteOwner } from "../business-site/business-site-owner.ts"
import { deriveOfferOwner } from "../offer/offer-owner.ts"
import { deriveOpeningHoursOwner } from "../opening-hours/opening-hours-owner.ts"
import { deriveEvoluOwnerSecret, MasterKey } from "../shared/key-derivation.ts"
import { deriveReservationOwner } from "./reservation-owner.ts"

/**
 * The master secret of the cross-app vectors (`key-derivation-cross-app.test.ts`).
 * A reservation owner that changed would leave every account's reservations
 * behind under the old one, which nothing reads any more.
 */
const appOwner = createAppOwner(
  deriveEvoluOwnerSecret(MasterKey("000102030405060708090a0b0c0d0e0f"))
)

describe("reservation owner derivation", () => {
  test("derives the pinned private reservation owner from the account's Evolu owner", () => {
    const owner = deriveReservationOwner(appOwner)

    expect(owner.type).toBe("ShardOwner")
    expect(owner.id).toBe("Gd-bbeL7aqkBE2tCELT6qA")
  })

  test("is none of the public owners whose readonly half the site reads", () => {
    const { id } = deriveReservationOwner(appOwner)

    expect([
      deriveBusinessSiteOwner(appOwner).id,
      deriveOfferOwner(appOwner).id,
      deriveOpeningHoursOwner(appOwner).id,
      appOwner.id,
    ]).not.toContain(id)
  })
})
