import { createAppOwner, deriveShardOwner } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { deriveBusinessSiteOwner } from "../business-site/business-site-owner.ts"
import { deriveEvoluOwnerSecret, MasterKey } from "../shared/key-derivation.ts"
import { deriveOpeningHoursOwner } from "./opening-hours-owner.ts"

/**
 * The master secret of the cross-app vectors (`key-derivation-cross-app.test.ts`).
 * An owner that changed would leave every account's hours behind under the
 * old one, where the site would keep reading them.
 */
const appOwner = createAppOwner(
  deriveEvoluOwnerSecret(MasterKey("000102030405060708090a0b0c0d0e0f"))
)

describe("opening hours owner derivation", () => {
  test("derives the pinned opening hours owner from the account's Evolu owner", () => {
    const owner = deriveOpeningHoursOwner(appOwner)
    // Evolu's own shard derivation, typed as a shared owner.
    const shard = deriveShardOwner(appOwner, ["openingHours"])

    expect(owner).toMatchObject({
      type: "SharedOwner",
      id: shard.id,
      encryptionKey: shard.encryptionKey,
      writeKey: shard.writeKey,
    })
    expect(owner.id).toBe("A_PgGm3muvAU9DA9-6pw4Q")
    expect(owner.id).not.toBe(deriveBusinessSiteOwner(appOwner).id)
  })
})
