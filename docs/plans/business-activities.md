# Business activities (činnosti)

One business (one IČO) runs two activities, a café and a shop, and its
accountant wants the takings split by activity. Finito only.
Mockups: <https://claude.ai/artifact/FEPsnnHbahbz2f9HosR5Mq>.

v1 is:

- a switch;
- a small `businessActivity` table whose default activity has a fixed id;
- an activity id on the catalog item, `null` meaning the default;
- the id frozen at sale;
- a column `Činnost` in `doklady.csv` while the switch is on.

No change to closings, receipts, tax documents or EET, and no new screen.

## Decisions

- **A switch turns the feature on.** `appSettings.businessActivitiesEnabled`
  is one column of its own, where `null` means off (settings/0009). It sits
  on the *Experimentální funkce* page beside the website, opening hours,
  offers and reservations. Off, nothing new shows and the export is
  today's.
- **Activities are rows of a table, the default with a fixed id.**
  - `businessActivity` holds a name per activity.
  - The default activity's id is fixed, `createIdFromString`, as
    `legalEntityId` is. It can be renamed and never deleted. Until someone
    names it, it is called "Hlavní činnost".
  - Any other activity can be added, renamed and deleted.
  - Two activities never share a name, case and surrounding spaces aside;
    a rename to a taken name is refused, as a category's is (catalog/0004).
- **A catalog item points at its activity.** `catalogItem.businessActivityId`
  is nullable, and `null` means the default. So an item nobody touched, an
  item made by an older app and an item made in Payky all belong to the
  default, and the default's meaning never moves.
- **Everything without an activity belongs to the default.** Keypad general
  items, manual amounts, tips, rounding and documents without goods have
  no item activity; in the export they fall under the default, so the
  column never has an empty cell.
- **The sale freezes the id, not the name.** `item.businessActivityId` is
  copied from the catalog item into the immutable snapshot, where the VAT
  rate already lives.
  - Moving an item to another activity affects only later sales.
  - Renaming an activity renames it in every export, past periods
    included: it is the same activity. Only a rename changes a past
    export; closing/0012 says so as a narrowing of closing/0007's "an
    export made twice gives the same rows".
- **Deleting an activity rewrites no item** (as catalog/0004 deletes a
  category). Every read treats an item whose activity is deleted as the
  default's, the sale included. Sales made before the delete keep the
  deleted activity's id and its name in the export, because the row stays
  as a tombstone.
- **Edited from the item, as categories are.** The item's *Činnost*
  combobox offers the default, the other activities and "Přidat „…“";
  a pencil on each row opens a dialog to rename, or delete. No activities
  screen (navigation/0003, catalog/0004).
- **The split covers documented takings only.** `doklady.csv` lists issued
  documents. A sale left without a document is not in the file (the
  issuing policy "never" or "ask" lets that happen), so it is not split
  by activity either.
- **Never a bare "activity".** The name is `businessActivity` throughout,
  because "Activity" is already the tab, the `activity` permission and the
  `activity.*` translation keys. A glossary entry says so.

## Data

### `appSettings.businessActivitiesEnabled`

- Add `standardSchemaToZod(SqliteBoolean).nullable()` to `app-settings.ts`,
  beside `websiteEnabled` (`:72`). Like it, it stays out of
  `settingsQuery`'s filter.
- Add it to `FeatureToggle` (`app-settings-types.ts`); `setFeatureEnabled`
  and `isFeatureEnabled` then serve it.

### Module `packages/core/src/modules/business-activity`

Modelled on `catalog-category`.

- `business-activity-types.ts`: `BusinessActivityId` (`id("BusinessActivity")`,
  every part exported).
- `business-activity.ts`: the table `{ id, name: NonEmptyString255Schema }`
  and `BusinessActivityRow`. Register it in `evolu/schema.ts`.
- `business-activity-utils.ts`: `defaultBusinessActivityId =
  createIdFromString<"BusinessActivity">("finito-default-business-activity")`,
  the fallback name `"Hlavní činnost"`, and `sameBusinessActivityName`
  (or reuse `sameCategoryName` if it is generic).
- `business-activity-queries.ts`:
  - `businessActivitiesQuery`: the live rows, default first, then by name;
  - `businessActivityNamesQuery`: every row, deleted ones too, `id → name`,
    for the export.
- `business-activity-actions.ts`, under the app owner:
  - `findOrCreateBusinessActivity(name)`: the existing one for a name taken
    case and spaces aside, else a new row whose id is made from the name, so
    two devices adding it offline make one (a random id when a row ever had
    that id);
  - `renameBusinessActivity({ id, name, shownDefaultName })`: refuses a
    taken name with `BusinessActivityNameTaken`, the unnamed default's
    translated name included; for the default it upserts the fixed id, so a
    default that was never named gets its row then;
  - `deleteBusinessActivity(id)`: soft delete; for the default it writes
    nothing, so the dialog runs it through `useConfirmedRun`.

### `catalogItem.businessActivityId`

- Add `BusinessActivityId.nullable()` to `catalog-item.ts`, with a doc
  comment: `null` is the default.
- Add the column to the `catalogItemInsertValues` whitelist
  (`catalog-item-actions.ts:56-71`), or `createCatalogItem` drops it.
  `updateCatalogItem` passes it through.
- The item forms save the default as `null`, never as the fixed id, so
  one meaning has one value.

### `item.businessActivityId` (frozen at sale)

- Add `BusinessActivityId.nullable()` to `item.ts`. Its doc comment says,
  like `taxRateId`'s, that it is frozen at snapshot time.
- `createCatalogItemSnapshot` (`item-utils.ts:23-39`) copies it.
- **A deleted activity sells as the default.** The only caller,
  `addCatalogItemToBill` (`bill-actions.ts:448-507`), loads
  `catalogItemByIdQuery`; that query left-joins `businessActivity` and
  returns `null` for an activity that is deleted. No extra round trip.
- **The snapshot id hash.** `createItemIdFromSnapshot` (`item-utils.ts:9`)
  hashes `businessActivityId` only when it is non-null. Every existing
  snapshot, and every snapshot of an item of the default activity, keeps
  today's id, so turning the feature on or renaming the default splits no
  line of an open bill. A test pins today's id for `null`.
- **Snapshots with no catalog item stay `null`:** `createStandaloneItemSnapshot`
  (manual amount, tip) and keypad lines (`payment-actions.ts:288-314`).
- **Places that fail to compile** are the `Omit<ItemRow, "id">` literals:
  `bill-actions.ts:555`, `payment-actions.ts:305`, the e2e bridges
  (`apps/web-app/src/components/app/e2e-test-bridge.tsx:524`,
  `apps/native-app/src/e2e/e2e-actions.ts:611`) and test fixtures.

## Accountant export: `doklady.csv` (closing/0012)

**Shape.**

- Today the file has a row per document and VAT rate, plus one rate-less
  row for goods no rate covers (`documentRows`, `closing-csv.ts:715-748`).
- The switch decides, at export time:
  - **on:** a row per document, rate and activity, and the column
    `Činnost` **last**, so an import template that reads columns by
    position keeps working. Every row names an activity;
  - **off:** no column and no split, so the file is today's, row for row.
- A document's own amounts stay on its first row only, so every column
  still sums.

**Where the switch and the names come from.** `loadAccountantExport`
(`closing-export-actions.ts:102`) adds to its `Promise.all`:

- `settingsQuery` (`app-settings-queries.ts:6`), read through
  `isFeatureEnabled` (`app-settings-utils.ts:144`);
- `businessActivityNamesQuery`, deleted rows included;
- the activity of each item the period's documents name: document lines
  carry `itemId` (`DocumentLineSchema`, `tax-document-types.ts:82-94`), so
  either one query for those ids or a `json_each` over `contentJson`'s
  lines joined to `item`.

Off, the last two are skipped. A name is resolved as: the item's activity
id → its row's name; `null`, or no row → the default's name, or
"Hlavní činnost" when the default was never named.

**The split** (a pure function next to `documentRows`, with tests):

1. Each recap row, and the rate-less rest, is divided by `splitByWeights`
   (`closing-csv.ts:332`). The weights are the money of the document's
   lines with that rate, summed per resolved activity. The base, the tax
   and the total are each divided, so the shares add up exactly.
2. The rate-less rest is divided over the lines that carry no rate.
3. A row with no line to weigh it goes whole to the default.
4. A document's own amounts (tip, rounding, overpayment, total) stay on
   its first row. When a sale has no default goods but has such amounts,
   a zero-amount default row comes first to carry them, so tips land
   under the default.

Where the weights come from, by kind of document:

| Document | Weights |
|---|---|
| Sale (receipt, tax document) | its own lines |
| Corrective, for returned goods (`corrects: "lines"`) | its own lines, all negative |
| Corrective, for part of a payment (`"partOfPayment"`, no lines) | the lines of the original document it corrects (the same payment's documented lines, already at the document's rates; `paymentLine` has only a rate id and includes tips) |
| Corrective, both (`"linesAndPartOfPayment"`) | its own lines |
| Surplus document and its cancellation (tax-document/0018) | their own lines: the cancel negates the same lines, so the pair nets to zero per activity even across periods |

## Native UI (Finito)

- **The switch.** `feature-toggles-page.tsx` adds `businessActivitiesEnabled`
  to `featureToggleFaces`: `settings.features.businessActivities`
  ("Činnosti") and `settings.features.businessActivitiesDescription`
  ("Položkám jde přiřadit činnost a export dokladů pro účetní je rozdělí
  podle ní."). Mockup screen 1.
- **The item field.** `edit-item-page.tsx` and `new-item-page.tsx` get a
  *Činnost* combobox under the category, in the same card, only while
  `useFeatureEnabled("businessActivitiesEnabled")` is on. Mockup screen 2.
  - Built like `CategoryCombobox` (`features/shared/category-combobox.tsx`)
    and its choice helper (`app-shared/catalog-category-choice.ts`):
    the default first, labelled with its name and "výchozí", then the
    other activities, then "Přidat „…“" for a typed name not taken.
    Screens 3–4.
  - A typed name becomes an activity when the item is saved
    (`findOrCreateBusinessActivity`), as a category does; the edit form
    saves the moment the choice is made.
  - An item whose activity is deleted shows the default.
  - If the category's parts can serve both, extract them; otherwise a
    small `BusinessActivityCombobox` beside it.
- **The edit dialog.** A pencil on each row opens a dialog like
  `category-edit-dialog.tsx`: the name, Save, Cancel, and Delete with a
  confirmation ("Položky s touto činností budou mít výchozí činnost.").
  The default's dialog has no Delete and says why. Screens 5–6.
  - The `catalog` permission of the item form's route covers it, as for
    categories.
- **Turning the switch off** hides the field and drops the column from the
  export. Every value is kept.
- **The catalog editor** gets no column in v1.
- **Registrations.** Every new feature `.tsx` gets a `ui-parity-map.ts`
  entry with `web: []` (Finito only). No new route, so no
  `route-access.ts` entry and no icon.
- **Translations,** in `settings.ts`, en/cs/sk/vi: the switch's keys,
  `catalog.items.form.businessActivity.*` (label, default, defaultName,
  search, add) and `catalog.businessActivity.edit.*` (title, name, delete,
  deleteConfirm, defaultNotDeletable, nameTaken).

## Older apps and Payky

- Evolu holds columns and tables it does not know aside and applies them
  after an upgrade.
- An app not yet updated, Payky included (no builds since 2026-12-09),
  sells with `null`: the default. It also writes a catalog item without
  the column, which keeps the item's activity (Evolu updates only the
  columns sent).
- catalog/0017 says so.

## Docs and decisions

- **Glossary, first:** **Business activity** (cs *činnost*,
  `businessActivity`), with a note that it is not the Activity tab, and
  **default business activity**.
- **`catalog/0017`, business activities.** The switch; the table and the
  fixed-id default, renamed never deleted; `null` = default on the item
  and in the snapshot; unique names; editing from the combobox; delete
  without rewriting items, a deleted activity read as the default; the
  frozen id with the hash that skips `null`; older apps and Payky selling
  the default.
- **`closing/0012`, the activity column in `doklady.csv`.** The column
  only while the switch is on (off gives today's file); a row per
  document, rate and activity, the column last; names resolved at export,
  so a rename renames past exports too (narrowing closing/0007); `null`
  and rows without weights under the default; the weights table; the
  limit to documented takings. closing/0007 gains a pointer under
  *Consequences*.
- **Numbers:** catalog/0017 and closing/0012 are free.

## Tests

- **Item snapshot:** the id is unchanged for `null` (pinned from today);
  the activity id is copied; a different one gives a different id; a
  standalone snapshot is `null`.
- **Bill:** an item whose activity is deleted sells with `null`.
- **Business activity actions:** find-or-create matches case and spaces
  aside; a rename to a taken name is refused; renaming the default
  creates its row; the default cannot be deleted.
- **Catalog item:** create and update write the id.
- **The `doklady.csv` split:**
  - with the switch off the file equals today's output, even when sales
    carry an activity;
  - a sale with two activities in one rate, shares adding up exactly;
  - a non-payer's rate-less rest;
  - a corrective document by lines, and `partOfPayment` weighted by what
    its original still held after earlier corrections;
  - every row's base and tax add up to its total;
  - a surplus document and its cancel netting to zero per activity; keypad
    lines and tips under the default;
  - a deleted activity keeps its name for sales made before;
  - the default's fallback name when it was never named;
  - the same period gives the same file twice.
- **Native:** the item form shows the field only with the switch on; the
  default's dialog has no Delete; the ui-parity entries.
- **Run** `bun run check`.

## Order of work

1. The glossary, the `appSettings` column, the `business-activity` module,
   `catalogItem` and `item`, the snapshot and its hash, the query that
   reads a deleted activity as `null`, with tests. Write catalog/0017.
2. The native switch, the item combobox and the edit dialog.
3. The `doklady.csv` column and its split, with tests. Write closing/0012.
4. `bun run check`.

## Later, if someone asks

- A `Činnost` column in `uzaverky-souhrn.csv`, the catalog editor column,
  and a statistics breakdown.
- An activity per keypad general item (today they are the default's).
