import {
  type AppOwner,
  createSharedOwner,
  createSlip21,
  OwnerSecret,
  type SharedOwner,
} from "@evolu/common"

/**
 * The account's offer owner, which holds only the offer tables (`offer.ts`),
 * drafts included (offer/0006). Derived as Evolu's `deriveShardOwner`
 * derives a shard, SLIP-21 over the app owner's encryption key, on a path of
 * its own, so every device of the account derives the same one.
 *
 * It syncs through `publicOwnerRelayTransports(owner.id)`
 * (`modules/shared/public-owner-relay.ts`), passed to `useOwner`. A business
 * site gets the offer its form picks as pushed content (business-site/0009),
 * never through this owner's readonly half.
 */
export const deriveOfferOwner = (appOwner: AppOwner): SharedOwner =>
  createSharedOwner(
    OwnerSecret.orThrow(createSlip21(appOwner.encryptionKey, ["offer"]))
  )
