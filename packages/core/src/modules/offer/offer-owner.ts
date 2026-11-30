import {
  type AppOwner,
  createSharedOwner,
  createSlip21,
  OwnerSecret,
  type SharedOwner,
} from "@evolu/common"

/**
 * The account's offer owner, which holds only the offer tables (`offer.ts`),
 * drafts included. Derived as the site owner is (`deriveBusinessSiteOwner`),
 * SLIP-21 over the app owner's encryption key, on a path of its own, so every
 * device of the account derives the same one and the site owner's readonly
 * half reveals nothing of it. A `SharedOwner`, as its readonly half is what
 * the business site reads, linked from the site row.
 *
 * It syncs through the site's relay: pass `businessSiteTransports(owner.id)`
 * from `business-site-owner.ts` to `useOwner`, as the site owner does.
 *
 * ponytail: one owner keeps every offer's whole history, which the site
 * downloads on each rebuild; when that grows slow, rotate it
 * (`["offer", n]`) and re-link the new one from the site row.
 */
export const deriveOfferOwner = (appOwner: AppOwner): SharedOwner =>
  createSharedOwner(
    OwnerSecret.orThrow(createSlip21(appOwner.encryptionKey, ["offer"]))
  )
