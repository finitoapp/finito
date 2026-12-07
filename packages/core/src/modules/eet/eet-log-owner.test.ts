import { createAppOwner } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { deriveOfferOwner } from "../offer/offer-owner.ts"
import { deriveOpeningHoursOwner } from "../opening-hours/opening-hours-owner.ts"
import { deriveReservationOwner } from "../reservation/reservation-owner.ts"
import { deriveEvoluOwnerSecret, MasterKey } from "../shared/key-derivation.ts"
import { deriveEetLogOwner } from "./eet-log-owner.ts"

/**
 * The master secret of the cross-app vectors (`key-derivation-cross-app.test.ts`).
 * An EET log owner that changed would leave every account's log behind under
 * the old one, which nothing reads any more.
 */
const appOwner = createAppOwner(
  deriveEvoluOwnerSecret(MasterKey("000102030405060708090a0b0c0d0e0f"))
)

describe("EET log owner derivation", () => {
  test("derives the pinned private log owner from the account's Evolu owner", () => {
    const owner = deriveEetLogOwner(appOwner)

    expect(owner.type).toBe("ShardOwner")
    expect(owner.id).toBe("AC2yMmaCzOaPMAPqB5Q10Q")
  })

  test("is none of the account's other owners", () => {
    const { id } = deriveEetLogOwner(appOwner)

    expect([
      deriveReservationOwner(appOwner).id,
      deriveOfferOwner(appOwner).id,
      deriveOpeningHoursOwner(appOwner).id,
      appOwner.id,
    ]).not.toContain(id)
  })
})
