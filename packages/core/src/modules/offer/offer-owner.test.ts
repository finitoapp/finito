import { createAppOwner, deriveShardOwner } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { deriveEvoluOwnerSecret, MasterKey } from "../shared/key-derivation.ts"
import { deriveOfferOwner } from "./offer-owner.ts"

/**
 * The master secret of the cross-app vectors (`key-derivation-cross-app.test.ts`).
 * An offer owner that changed would leave every account's offers behind
 * under the old one.
 */
const appOwner = createAppOwner(
  deriveEvoluOwnerSecret(MasterKey("000102030405060708090a0b0c0d0e0f"))
)

describe("offer owner derivation", () => {
  test("derives the pinned offer owner from the account's Evolu owner", () => {
    const owner = deriveOfferOwner(appOwner)
    // Evolu's own shard derivation, typed as a shared owner.
    const shard = deriveShardOwner(appOwner, ["offer"])

    expect(owner).toMatchObject({
      type: "SharedOwner",
      id: shard.id,
      encryptionKey: shard.encryptionKey,
      writeKey: shard.writeKey,
    })
    expect(owner.id).toBe("CI5ufWpxaOAUANr5gYmF7Q")
  })
})
