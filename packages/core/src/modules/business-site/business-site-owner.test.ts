import { hmac } from "@noble/hashes/hmac.js"
import { sha512 } from "@noble/hashes/sha2.js"
import { bytesToHex, hexToBytes } from "@noble/hashes/utils.js"
import { HDKey } from "@scure/bip32"
import { describe, expect, test } from "vitest"
import {
  businessSiteOwnerDerivationPath,
  deriveBusinessSiteOwnerSecret,
  MasterKey,
} from "../shared/key-derivation.ts"
import { deriveBusinessSiteOwner } from "./business-site-owner.ts"

/**
 * The master secret of the cross-app vectors (`key-derivation-cross-app.test.ts`).
 * A site owner that changed would orphan every registered site: its slug maps
 * to the old owner, which nothing writes any more.
 */
const masterKey = MasterKey("000102030405060708090a0b0c0d0e0f")

describe("business site owner derivation", () => {
  test("derives the pinned site owner from the cross-app master secret", () => {
    const root = HDKey.fromMasterSeed(hexToBytes(masterKey))
    const privateKey = root.derive(businessSiteOwnerDerivationPath).privateKey
    if (privateKey === null) throw new Error("no private key")
    const entropy = hmac(
      sha512,
      new TextEncoder().encode("bip-entropy-from-k"),
      privateKey
    ).slice(0, 32)

    expect(businessSiteOwnerDerivationPath).toBe("m/83696968'/39'/0'/24'/2'")
    expect(bytesToHex(entropy)).toBe(
      "fabe645a9454c31aa93b39c0b2bc4e2d40b7ea74a6df540535dea2cd10205742"
    )
    expect(bytesToHex(deriveBusinessSiteOwnerSecret(masterKey))).toBe(
      bytesToHex(entropy)
    )
    expect(deriveBusinessSiteOwner(masterKey)).toMatchObject({
      type: "SharedOwner",
      id: "3IsaFtp_YZXV3gdWtqLodA",
    })
  })
})
