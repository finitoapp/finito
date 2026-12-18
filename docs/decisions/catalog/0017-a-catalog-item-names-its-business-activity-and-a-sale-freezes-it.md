# 0017 A catalog item names its business activity, and a sale freezes it

Status: accepted
Date: 2026-12-17

## Context

One business, one IČO, may run two lines of business, a café and a shop,
and its accountant wants the takings split by them. Finito knew of no such
split: a catalog item had a category, which is how the menu is grouped,
not how the books are. Payky has had no builds since 2026-12-09, and older
Finito installations keep selling until they update, so whatever an item
carries must mean something sensible when nobody wrote it.

## Decision

- **A switch turns the feature on.** `appSettings.businessActivitiesEnabled`
  is a column of its own, `null` meaning off (settings/0009). Off, nothing
  new shows; every value written while it was on is kept.
- **Business activities are rows of `businessActivity`, the default with a
  fixed id.** A row is a name. The default's id is
  `defaultBusinessActivityId`, made from a fixed string as `legalEntityId`
  is, so every device means the same one. It can be renamed and never
  deleted: the form offers no Delete, and `deleteBusinessActivity` writes
  nothing for it. Until someone names it, it has no row and is called
  "Hlavní činnost". Any other one can be added, renamed and deleted.
- **Two business activities never share a name**, case and surrounding
  spaces aside, the unnamed default's included, both "Hlavní činnost" and
  the translated name the form shows it by: a rename to a taken name is
  refused (`BusinessActivityNameTaken`), and a typed name that one already
  spells is that one (`findOrCreateBusinessActivity`), as a category's is
  (catalog/0004).
- **A new business activity's id is made from its name**, case, spaces
  and Unicode form aside, so two devices adding the same name before they sync make one row,
  not two. When a row ever had that id, renamed or deleted since, the new
  one gets a random id instead, so adding a name neither renames another
  one back nor revives a deleted one.
- **`null` is the default.** `catalogItem.businessActivityId` and
  `item.businessActivityId` are nullable, and `null` means the default. The
  forms save the default as `null`, never as its fixed id, so one meaning
  has one value. An item nobody touched, one made by an older app or in
  Payky, a keypad line, a manual amount and a tip all belong to the
  default.
- **Edited from the item, as categories are.** The item's combobox offers
  the business activities and adds a typed one with the item; a pencil on a
  row renames or deletes it. No screen of its own (navigation/0003,
  catalog/0004).
- **A delete rewrites no item.** The row is soft-deleted, and every read
  takes an item whose business activity is deleted for the default's:
  `catalogItemByIdQuery` answers `null` for it, so the item form shows the
  default and a sale (`addCatalogItemToBill`) sells it as the default's,
  with no second query. Only a tombstone does that: an activity whose row
  has not synced yet keeps its id.
- **A sale freezes the id, not the name.** `createCatalogItemSnapshot`
  copies the catalog item's business activity into the immutable `item`,
  beside its VAT rate. Moving an item to another business activity changes
  only later sales; a rename renames it everywhere, past sales included,
  since it is the same business activity. A sale made before a delete keeps
  the deleted one's id, and its row stays as a tombstone with its name.
- **The snapshot's id hashes the business activity only when it is not
  `null`** (`createItemIdFromSnapshot`). Every snapshot made before the
  column existed, and every one of the default, keeps the id it had, so
  updating the app or switching the feature on splits no line of an open
  bill.

## Alternatives considered

- The business activity as a category, or a category's property: a
  category groups the menu, and a café's cake and a shop's cake would have
  to be two categories.
- The default as an ordinary row seeded at start: every device would seed
  its own, and an item of an older app would belong to none.
- Writing the default's fixed id on the item: two values for one meaning,
  and an item from an older app or Payky would still carry `null`.
- Freezing the name at sale: a typo fixed later would stay in every past
  export, and a renamed business activity would read as two.
- Moving a deleted business activity's items to the default: rewrites items
  the merchant did not open, on every device, for a read that can do it.
- A random id for every new business activity, as a category's: two
  devices adding "Shop" offline would make two, and deleting one of them
  would send its items to the default, not to the other "Shop".

## Consequences

- Evolu keeps columns and tables an older app does not know and applies
  them after its upgrade. An app not yet updated, Payky included, sells
  with `null`, the default, and writes a catalog item without the column,
  which keeps the item's business activity: Evolu updates only the columns
  sent.
- A business activity added again under a deleted one's name is a new one;
  the items of the deleted one stay the default's.
- The switch only shows and hides: with it off, an item that already names
  a business activity still sells under it, unseen, and turned on again
  the export splits those sales too. A rename of a business activity that
  another device deleted meanwhile is refused (`BusinessActivityNotFound`),
  not written onto its tombstone.
- A device knows an id was used only once it has synced the row. A device
  that has not yet seen a business activity renamed or deleted elsewhere,
  adding its old name offline, writes the same row: after sync a renamed
  one is called by the old name again, past sales and exports included,
  and a deleted one stays deleted, so the items given the new one there
  read as the default's. Ids made from names cannot avoid it; it takes a
  rename or delete and an offline add of the same name at once.
- The accountant's export resolves the names when it is made; closing/0012
  says how it splits the documents.
- Since payment/0041 a keypad tile that is a catalog item sells under that
  item's business activity; a built-in tile's line is still the default's.

## Enforced by

- `packages/core/src/modules/item/item-utils.test.ts > a sale freezes the business activity (catalog/0017) > keeps the id every snapshot of the default activity had before`
- `packages/core/src/modules/item/item-utils.test.ts > a sale freezes the business activity (catalog/0017) > another activity gives another id`
- `packages/core/src/modules/item/item-utils.test.ts > a sale freezes the business activity (catalog/0017) > copies the catalog item's activity into the snapshot`
- `packages/core/src/modules/item/item-utils.test.ts > a sale freezes the business activity (catalog/0017) > a snapshot with no catalog item is the default's`
- `packages/core/src/modules/bill/bill-actions.test.ts > a sale freezes the business activity (catalog/0017) > sells an item of a deleted activity as the default's`
- `packages/core/src/modules/business-activity/business-activity-actions.test.ts > business activities (catalog/0017) > find-or-create matches a name case and spaces aside`
- `packages/core/src/modules/business-activity/business-activity-actions.test.ts > business activities (catalog/0017) > a rename to a taken name is refused`
- `packages/core/src/modules/business-activity/business-activity-actions.test.ts > business activities (catalog/0017) > renaming the default creates its row, listed first`
- `packages/core/src/modules/business-activity/business-activity-actions.test.ts > business activities (catalog/0017) > the default cannot be deleted; another one leaves its name behind`
- `packages/core/src/modules/business-activity/business-activity-actions.test.ts > business activities (catalog/0017) > a rename may not take the name the default is shown by`
- `packages/core/src/modules/business-activity/business-activity-actions.test.ts > business activities (catalog/0017) > a rename of a business activity deleted meanwhile is refused`
- `packages/core/src/modules/business-activity/business-activity-actions.test.ts > business activities (catalog/0017) > two devices adding the same name make one business activity, and a name used before makes a new one`
- `packages/core/src/modules/catalog-item/catalog-item-actions.test.ts > catalog item business activity (catalog/0017) > create and update write the activity; a deleted one reads as the default`
