import { createAppOwner, deriveShardOwner } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { deriveEvoluOwnerSecret, MasterKey } from "../shared/key-derivation.ts"
import { deriveBusinessSiteOwner } from "./business-site-owner.ts"

/**
 * The master secret of the cross-app vectors (`key-derivation-cross-app.test.ts`).
 * A site owner that changed would orphan every registered site: its slug maps
 * to the old owner, which nothing writes any more.
 */
const appOwner = createAppOwner(
  deriveEvoluOwnerSecret(MasterKey("000102030405060708090a0b0c0d0e0f"))
)

describe("business site owner derivation", () => {
  test("derives the pinned site owner from the account's Evolu owner", () => {
    const owner = deriveBusinessSiteOwner(appOwner)
    // Evolu's own shard derivation, typed as a shared owner.
    const shard = deriveShardOwner(appOwner, ["businessSite"])

    expect(owner).toMatchObject({
      type: "SharedOwner",
      id: shard.id,
      encryptionKey: shard.encryptionKey,
      writeKey: shard.writeKey,
    })
    expect(owner.id).toBe("rlSPXGb98Rp7y42rDHzItQ")
  })
})
