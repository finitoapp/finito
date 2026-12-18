# Glossary

The words this codebase uses for its domain, and the pairs that are easy to
mix up. Use these names in code, translation keys and docs. A term links to
where it is specified; the specification wins over this page.

## Brands

- **Brand** (`Brand`, `packages/app-shared/src/brand.ts`) — the name an app
  ships under, with the forms Czech and Slovak decline it into
  (`docs/decisions/brand/`). Copy names it only through `{appName}` and its
  case placeholders.
- **Payky** / **Finito** — the two brands: Payky is the web app and its
  Capacitor shell, Finito the native app and its web export. One account,
  data and protocol behind both; `@payky/*`, `payky:` URIs and the Evolu
  names are internal identifiers, not the brand.

## App shell

- **Terminal** — the app shell: the `_terminal` layout route that wraps
  settings, activity, bills and payments alike (hence `useTerminalHomeMode`,
  `useCreateTerminalPayment`). Not a card terminal; that is **Switchio** or
  **Qerko**.
- **Home** — the index screen inside the terminal (`_terminal.index.tsx`, the
  `home.*` keys).
- **Pos** / **numpad** — the two modes home toggles between: `nav.pos`
  ("Sales", the table grid, `PosOverviewPage`) and `nav.numpad` ("Keypad",
  `TerminalPaymentKeypadLoader` over the shared `AmountKeypad`). Neither is another name for the terminal.
  Finito's home toggles between them too, under the same setting
  (`docs/decisions/navigation/0004`).
- **Menu** — the section behind home's hamburger (`nav.menu`,
  `docs/decisions/navigation/0001`): Home, then the tabs Activity (its
  statistics a sub-tab), Catalog and Settings, switched by a bottom bar on a phone and a
  sidebar on a large monitor. A route joins it through `staticData.menu`.
  Not the café's menu of dishes; that is the **catalog**. The menu of dishes
  it publishes for guests is an **offer**.
- **Catalog** (tab) — the menu tab holding the catalog items, categories
  and tables under `/catalog`, behind the `catalog` permission
  (`docs/decisions/access/0012`). Finito has no catalog tab: its items and
  tables are set up under `/settings`, and Notifications take the tab's
  place (`docs/decisions/navigation/0004`).
- **Notification** (`JobNotification`,
  `packages/core/src/background-jobs/notifications.ts`) — something a
  background job raises while its state calls for it, such as the
  recovery-phrase backup reminder, listed on `/notifications` and announced
  by a dot (`docs/decisions/notification/0001`, `navigation/0005`). Held in
  the app's memory only, never a stored row: the job hands over its whole
  list each time and it goes when the job stops. Core carries the data,
  each app's renderer the title, actions and permission.

## Selling

- **Catalog item** (`catalog-item`) — a product in the catalog: price, SKU,
  scan code, category, sort order. Editable; editing it never changes past
  sales.
- **Unit** (`unit`) — what an item is sold in: a piece when empty, otherwise
  g, kg, t, ml, l, m, m², m³ or hod, kept as a UN/ECE Rec 20 code such as `KGM`
  (`docs/decisions/catalog/0018`). The price (`unitAmount`) is always for one
  unit.
- **Quantity** — how much of an item a line holds, in its unit. On a catalog
  item (`unitQuantity`) it is what one tap adds, 1 when empty: 25 for a bag
  of cement priced per kilogram. Not the stock, which the app does not keep.
- **Custom price** (`customPrice`, Vlastní cena) / **Custom quantity**
  (`customUnitQuantity`, Vlastní množství) — the switches that make the till
  ask for the price of one unit or for the quantity before it adds the item
  (`docs/decisions/catalog/0019`). An item without a price is always asked
  for one (`docs/decisions/catalog/0020`). Not a **manual amount**, which has
  no catalog item.
- **Catalog editor** — Finito's Settings › Items (`/settings/items`): the
  catalog as one card of sections, a **category** each, its items as rows
  and a **create row** at its end where the next item's name, price and VAT
  rate are typed and saved by themselves (`docs/decisions/catalog/0010`).
  Not the item's form, which edits every field of one item, nor Payky's
  list of items.
- **Business activity** (`businessActivity`, cs *činnost*,
  `docs/decisions/catalog/0017`) — a line of business one legal entity runs,
  such as a café and a shop, that the accountant's export splits documented
  takings by. A catalog item names one (`businessActivityId`) and its sale
  freezes it in the item. Never called a bare "activity": that is the
  Activity tab, the `activity` permission and the `activity.*` keys.
- **Default business activity** (`defaultBusinessActivityId`) — the
  business activity with a fixed id that `null` means on a catalog item and
  an item, so keypad lines, manual amounts and tips belong to it. Renamed,
  never deleted; until named it is "Hlavní činnost". An item whose activity
  is deleted is read as the default's.
- **Item** (`item`) — an immutable snapshot of what was sold (name, price,
  unit, tax rate) that bill lines point at. Its `catalogItemId` is null for a
  manual amount or a tip.
- **General item** — what a line of a keypad sale is sold as on an account
  that asks for VAT rates: a name the merchant sets for a VAT rate, by
  default "Jídlo", "Nealkoholické nápoje" or "Alkoholické nápoje", which the
  line's item takes with that rate (`docs/decisions/payment/0040`). Not a
  catalog item, nor a category.
- **Discount** — a catalog item priced below zero, a fixed amount taken off
  the bill and sold like any other item (`docs/decisions/catalog/0002`). It
  has no VAT rate: before VAT is counted it is spread over the bill's goods
  in proportion to their prices (`docs/decisions/catalog/0003`). There is no
  separate "discount" type; the sign of `unitAmount` makes one, and it is set
  only when the item is created. Not a percentage discount on a whole bill,
  which the app does not have.
- **Product library** (`productLibrary`, `docs/product-library.md`) — the
  shared, read-only list of typical gastro products both apps download
  whole from their own host and search on the device
  (`docs/decisions/catalog/0005`, `product-library/0001`). Not the
  **catalog**, which is the merchant's own items, synced and editable;
  the library is the same for every merchant and nothing writes to it.
- **Library product** (`libraryProduct`) — one entry of the product
  library: names, synonyms, related products, VAT per country and a
  picture, never a price. A catalog item made from one keeps its id in
  `libraryProductId`, through which its picture is shown
  (`docs/decisions/catalog/0009`); it is otherwise an ordinary catalog item,
  and editing it never changes the library product.
- **Starter pack** (`starterPack`) — a named set of library products
  (Café, Bistro, Bar) onboarding offers a new account that sells from
  items; the products the merchant prices become catalog items
  (`docs/decisions/onboarding/0017`). Not a **category**, which groups the
  catalog's own items.
- **Bill** (`bill`) — the tab: lines, an optional table, a total. Its status
  (`open`/`closed`/`canceled`) is derived, never stored
  (`docs/bill-payment-states.md`). In the UI a canceled bill is
  **discarded** (`bill.discard`).
- **Empty bill** — an open bill with nothing on it, no name and no payment
  (`isEmptyBill`). Finito's home neither shows it nor lets it occupy its
  table, and a press on that free table opens it again
  (`docs/decisions/navigation/0017`). Not a **discarded** bill, which is
  canceled.
- **Bill line** (`bill-line`) — an append-only ledger entry on a bill, `kind`
  `add` or `remove`. A bill's total is adds minus removes; a line is never
  edited in place.
- **Table** (`table`) — a table in the venue, with an optional seat count
  (`docs/decisions/catalog/0008`); a bill can be assigned to one, and the pos
  grid shows them. Its **shape** (`TableShape`: square, round, rect) is how
  its area's plan draws it.
- **Table sheet** / **table panel** — what Finito's home shows of one table
  (`table-details.tsx`, `docs/decisions/navigation/0016`): its bills, their
  total, its next reservation and a new bill at it, in a bottom sheet on a
  phone and a side panel beside the grid on a wide window. Not the bill's
  table picker, which assigns a table to a bill.
- **Area** (`area`, cs *oblast*) — a part of the venue its tables are
  grouped into (Sál, Terasa, Bar), each table in one area or none
  (`docs/decisions/catalog/0013`). Finito only. Not a **category**, which
  groups catalog items, nor a **zone**, an element drawn on a plan.
- **Floor plan** (cs *plánek*) — an area's rectangular room
  (`planWidth` × `planHeight`) with its tables placed on it and its
  **area elements** (`areaElement`, a labelled `zone`, cs *plocha*, such
  as a bar counter; `docs/decisions/catalog/0014`). Not the pos grid,
  which shows tables as tiles, though Finito's home may show an area's
  plan in its place (`docs/decisions/navigation/0018`).
- **Plan cell** (`PLAN_CELL_CM`) — the plan's grid square, 50 × 50 cm; every
  position and size on a plan is a whole number of them.
- **Unplaced table** (cs *neumístěný stůl*) — a table with no
  `planX`/`planY`, in an area or not: it sells from the pos grid like any
  other, only the plan does not show it (home lists it as a tile under the
  plan).

## Collecting money

- **Payment** (`payment`) — one attempt to collect money: for a bill, or with
  no bill at all from the keypad. A bill has zero or more payments. Status
  (`pending`/`paid`/`canceled`/`expired`) is derived
  (`docs/bill-payment-states.md`). For EET a payment, not a bill, is the sale
  (`docs/decisions/eet/0001`).
- **Payment line** (`payment-line`) — a frozen snapshot of the bill's net lines
  at the moment a payment was created, so later bill edits show as a diff.
  Not the same as a bill line.
- **Account transaction** (`account-transaction`) — money that actually moved
  on an account: a bank transfer from FIO, a Spark transfer, cash taken, a
  withdrawal. A payment says money is expected; a transaction says it came.
- **Reconciliation claim** (`reconciliation-claim`) — the link that says this
  transaction pays that payment, written by the sync jobs (`source: "auto"`)
  or by hand (`"manual"`). A payment is paid because a claim exists
  (`docs/payment-sync.md`).
- **Coverage** — `paid`/`underpaid`/`overpaid`, derived for a **bill** only
  by comparing its claimed money with its total. A payment has no coverage.
- **Refund** (`refund`) — its own record against one payment, never an edit of
  it (`docs/decisions/refund/0001`); its `refund-line`s point at payment lines.
  - **Cash handed out** (`refundCashRegister.handedAmount`) — the cash a
    refund from the cash register hands the customer: its amount rounded to
    the whole crown, the goods and tip of a whole refund rounded once
    (refund/0012). The `refund.amount` stays exact; the cash register's
    transaction and the storno carry the cash handed out.
  - **Card refund detail** (`refundCardSwitchio`, `refundQerkoTerminal`) —
    what the terminal answered for an approved refund to the card, beside
    the refund under its id, as `refundCashRegister` keeps the cash handed
    out: the terminal's transaction, SwitchioPay's kind, auth code and
    sequence number, Qerko's TID (refund/0013). Not the **refund attempt**,
    which is soft deleted once the refund is written.
  - **Tip refund** — the refund of a payment's whole tip, a record of its own
    under the tip's one id per payment (`isTip`, refund/0011). Every other
    refund returns goods only.
  - **Refund screen** (`/activity/:paymentId/refund`, `refund-page.tsx`) —
    where every refund starts: what, how, how much (refund/0010). Not a
    dialog; the payment detail only lists refunds and card attempts and
    opens it.
  - **Refund detail** (`/activity/:paymentId/refunds/:refundId`,
    `refund-detail-page.tsx`) — one refund already recorded, read only:
    its amount, method, cash handed out, what the card terminal answered,
    lines and EET reversal, with the reversal's resend. Opened only from a
    refund row of the payment detail. Not the **refund screen**, where a
    refund starts.
  - **Whole payment** vs **part** vs **only the tip** — the refund screen's
    three choices. The whole payment returns every goods amount left and the
    tip in one step, still written as two refunds (goods and tip). Not a
    **reversal**, which is how SwitchioPay may make such a refund to the
    card (refund/0008); by any other method it is a refund like any other.
  - **Refund attempt** (`qerkoTerminalRefundAttempt`,
    `cardSwitchioRefundAttempt`) — a refund to the card waiting on the
    terminal; the `refund` is written only once it approves (qerko/0004,
    refund/0007).
- **Withdrawal** (`withdraw`) — money sent out of a Spark wallet. Its record is
  written before money leaves and its state is derived
  (`docs/decisions/withdraw/`).
- **Payment number** (`payment-number`, `docs/decisions/payment/0039`) — a
  payment's serial from 1 each day under its device's **numbering code**,
  shown with its day and code as `261215-A-17` (`formatPaymentNumber`). Its serial is the
  variable symbol, its date and code the specific symbol. It has no format
  setting; the **document number** has the account's one format
  (`taxDocumentNumberSeries`, tax-document/0026), set on Finito's Document
  numbering.
- **Settled** / **settlement** (`derivePaymentSettlement`,
  `docs/decisions/tax-document/0001`) — a payment is settled when it reads
  Paid and its claims bring at least its goods. Its settlement is the claim
  that first covers them, and the moment that happened. Stricter than
  **Paid**, which one claim of any amount gives, and not a bill's
  **coverage**.
- **Document** (`taxDocument`, `docs/decisions/tax-document/`) — the tax
  document of one settled payment: a VAT payer's "Zjednodušený daňový
  doklad" or a non-payer's "Doklad o zaplacení", issued by one device, frozen
  at issue and never changed. Above 10 000 Kč a VAT payer's document is a
  "Daňový doklad" that names its **buyer**, or a "Doklad o zaplacení" that
  is not a tax document when staff issues it without one
  (`docs/decisions/tax-document/0016`). Its wording is Czech in every
  language of the app (`documentText`). Not the **receipt** Qerko draws for
  its customer (`qerko/0016`), not an EET sale, and not a print, which only
  shows it.
- **Document link** (`documentLink`, `docs/decisions/document-link/`) — a
  document shown to its customer on their phone, the "digitální účtenka" of
  `uctenka.finito.fit`: a link carrying a shared owner derived from the
  document, under which Finito publishes the document's printed rows to the
  relays and keeps no copy. Finito only. Not the **document**, whose
  merchant's copy alone is authoritative (anyone holding the link can
  rewrite it), not the **receipt** Qerko draws, and not a print.
- **Corrective document** (`taxDocument` with an `originalDocumentId`,
  `docs/decisions/tax-document/0017`): a document that corrects another
  one: an "Opravný daňový doklad" of a tax document or a "Doklad o vrácení
  platby" of a receipt, with negative differences. A refund's corrective
  document names the refund (`refundId`). One without a refund is the
  cancel of a surplus document (`docs/decisions/tax-document/0018`). Not a
  refund, which is money given back and corrects nothing by itself.
- **Standing document**: a payment's document that corrects nothing and
  was not cancelled. Only standing documents count as a payment's
  documents: for "a payment has two documents", for what the bill's other
  payments paid, and for whether a device may still issue one.
- **Buyer** (`DocumentBuyer`, "Odběratel" on the document) — the business a
  "Daňový doklad" names: its name, its sídlo and its DIČ, which staff types
  or the form fills from ARES by the buyer's IČO. The IČO only finds it and
  is never kept. Not the **guest**, who pays and may be no business at all.
- **Document number** ("Číslo" on the document) — a document's evidenční
  číslo, as in `2027-A-000042`: the period of its series, the issuing
  device's **numbering code** and a serial of that series, in the one format
  the merchant sets (`docs/decisions/tax-document/0026`). Documents from
  before codes read `2026-000042`. Not the **payment number**, a serial of
  the day (`docs/decisions/payment/0039`).
- **A payment's goods** vs **a document's goods total** — a payment's goods
  are its `amount` less its `tipAmount`, and they include the bill's tip
  lines, which are lines of the bill like any other
  (`calculatePaymentBaseAmount`). A document's goods total is the total of
  its lines net of their discounts, with the tip lines left out, and only
  it enters a VAT rate and the 10 000 Kč limit
  (`docs/decisions/tax-document/0007`). A document is issued when its goods
  total and its tip lines add up to its payment's goods.
- **Closing** (`closing`, cs *uzávěrka*, the Z-report,
  `docs/decisions/closing/`) — Finito's frozen batch of the whole account's
  movements, made only by staff's press on the **closing device** (the
  device of the highest-numbered closing), numbered `Z-2027-0001`. Not the
  SwitchioPay **closure** (`cardSwitchioClosure`), which closes one card
  terminal's batch, and not a bill's `closed` status.
  - **Movement** (cs *pohyb*, `closingEntry.kind`) — what moved money of a
    payment, the unit a closing takes once: a `sale` (a settled payment),
    `extraMoney` (a transaction claimed after the settlement), a `refund`,
    or a `correction` of a movement two closings took. Each has one key
    (`movementKey`); it is unclosed while no entry has that key.
  - **Opening** (`closing` of `kind: "opening"`) — says where closings
    start: its cutoff is the start day a device's first press took. Each
    device that saw none writes its own, and the earliest holds
    (`effectiveOpening`). Every movement before it belongs to it by rule,
    with no entry.
  - **Held back** — an unclosed movement the press leaves out on purpose,
    its document still waiting or doubled (closing/0004). Not a movement
    after the last press, which the next press simply takes.

## Accounts, devices, owners

The word "account" means two unrelated things here.

- **Account** (`packages/core/src/modules/account`, app database) — a place money goes
  to: `iban`, `spark`, `cashRegister` or `cardSwitchio`. The UI calls these
  payment methods (`settings.paymentAccounts.*`).
- **Device account** (`account` in the device database,
  `packages/core/src/evolu/device-account.ts`) — one merchant's whole synced dataset
  held on this device, identified by its master key. The UI calls it the app
  account (`settings.accounts.*`). A **demo account** is a device account
  that never syncs (`docs/decisions/demo-data/0001`).
- **Device database** vs **app database** — the device database is local to
  one device and does not sync (its accounts, settings, PIN attempts). The app
  database is the active device account's synced data. Both have a `device`
  table; the app one is what other devices see of this one.
- **Legal entity** (`legal-entity`) — the business as a legal person, in
  values every country has (`legalEntity`: its country, VAT-payer status and
  the business identity below), with what only a Czech one has in
  `legalEntityCz` under the same id; one row each per account. Code names
  follow EN 16931 (`business-identity/0005`): **registration number** is the
  IČO, **VAT number** the DIČ, **address** the sídlo.
- **Establishment** (`establishment`, cs *provozovna*) — the premises where
  customers buy, an address of its own. Not the sídlo, which every document
  prints; a document adds the establishment only where it differs.
- **Business identity** (`docs/decisions/business-identity/`) — what every
  document names as the seller: the registered name, the sídlo, the IČO, the
  DIČ and the register entry, kept on the legal entity rows. Not the **public
  name**, which is what customers call the business. **Complete** means every
  value a document must print is filled (`missingIdentityValues`).
- **Register entry** (`legalEntity.registerEntry`) — where the business is
  registered, as OZ § 435 asks every commercial document to say: a company's
  court, section and file, or a sole trader's trade register.
- **Documents switch** / **documents moment**
  (`legalEntityCz.documentsIssuedFrom`) — the merchant's decision to issue tax
  documents and the moment it was made; `null` is off. **Documents are on**
  where the section shows and the switch is on (`documentsAreOn`), and an
  account **issues documents** while they are on and its identity is complete
  (`issuesDocuments`, `business-identity/0004`).
- **Numbering code** (`numberingCode`, `docs/decisions/device/0001`) — the
  letters a device's payment and document numbers carry (`A`, `B`, … `AA`),
  given once per account at the device's first number and never given
  again. A new installation starts its own series. Two devices under one
  code are a **collision**. Not the
  device id, which is random per install.
- **Number reservation** (`taxDocumentReservation`,
  `docs/decisions/tax-document/0031`) — a tax document's number taken at the
  decision to issue it, before the document exists; the document is issued
  under it later, and EET reports it as the pořadové číslo. Not a table
  **reservation** (below).
- **Owner** — in access control, the person holding the account's one owner
  PIN (`docs/decisions/access/0001`) and the `owner` preset. Unrelated to an
  Evolu owner (`evoluOwner`), which is the dataset's sync identity.
- **Recovery phrase** — the 20 SLIP-39 words derived from an account's master
  key (`seed` in Linky): the only way to restore the account elsewhere.
  **Verified** means the merchant typed three random words of it back
  (`appSettings.recoveryPhraseVerifiedAt`, `account/0009`); it is the account's
  own fact and syncs, unlike a device's PIN session.
- **Linky owner** — the Evolu identity of Linky, the owner's personal wallet
  app, derived from the same master key next to Payky's own owner
  (`deriveLinkyAppOwnerSecret`). Its app owner holds `shardPointer` and
  `setting`; the shard owners `["cashu", i]` hold the shared Cashu wallet
  (`cashu.md` §2). Payky's own owner never holds a Linky row.
- **Offer owner** — the account's `SharedOwner` holding only its **offers**,
  derived from the account's Evolu owner as a shard owner is
  (`deriveOfferOwner`, `docs/decisions/offer/0006`), synced through
  `publicOwnerRelayTransports`. Nothing outside the account reads it: a business
  site gets the offer its form picks as pushed **site content**. The
  **opening hours owner** beside it is derived the same way (see Opening
  hours below).
- **`setting`** vs **`appSettings`** — `setting` is Linky's synced key/value
  table under the Linky owner (`defaultMint`, ...), read and written only
  through the Cashu shard store; `appSettings` is Payky's own.
- **Permission** / **preset** — a permission (`sell`, `refund`, ...) gates a
  route or an action; a preset is a named set of them, copied onto a device
  when chosen and never linked afterward (`access-types.ts`). A **role**
  (counter, waiter, customer display, owner; `docs/decisions/access/0015`) is
  Finito's name for what a device is for: a preset by another name, not
  stored, shown as the role a device's permissions equal, else Custom.
- **Transport** vs **relay** — a transport is a WebSocket URL a device account
  syncs its Evolu data through; a relay is a nostr server the support chat and
  the contact form talk to.

## Business site

"Site" alone means the landing site (`LandingSite`, `landing-sites.ts`).

- **Business site** (`docs/decisions/business-site/`) — one public site
  hosted by `apps/business-site` at `sites.finito.fit/<slug>`, its pages at
  `/<slug>/<page>` (`business-site/0011`). An admin creates it; an account
  may connect to several. Finito only.
- **Site slug** (`SiteSlug`) — the address's last segment, the site's
  identity on the server, which the admin sets when creating it and which
  never changes (`business-site/0008`).
- **Site template** (`SiteTemplate`) — a page layout in
  `apps/business-site/src/templates` (`basic` first): its pages and its
  **template manifest** (`SiteTemplateManifest`), the list of **template
  fields** it asks for, each a key and a type (`text`, `longText`, `url`,
  `email`, `phone`, `boolean`, `select`, `offer`, `openingHours`;
  `business-site/0010`). Finito builds a site's form from it.
- **Site connection** (`businessSiteConnection`) — Finito's row for one
  business site the account is connected to, under the app owner: the
  site's URL, its **site token**, the manifest, the form's values and the
  Published switch.
- **Pairing link** — `https://sites.finito.fit/<slug>#pair=<code>`, the
  one-time link the admin hands the merchant; Finito trades its code for a
  **site token**, sent as `Authorization: Bearer` with every request to the
  site's API (`business-site/0008`).
- **Site content** (`SiteContent`) — what Finito's publish job pushes to a
  site: the form's values with the chosen offer and the opening hours
  composed in, the Published switch and a version (`business-site/0009`).
  The site keeps the latest in Upstash Redis.
- **Admin API** vs **site API** — the admin API (`/api/admin/*`) is the
  project admin's and only creates sites; the site API
  (`sites.finito.fit/<slug>/api/*`, a site's URL plus `/api`) is one site's,
  which Finito pairs with and publishes to.
- **Offer** (`offer`, `docs/decisions/offer/`) — a named selection of what
  the business sells, with a status (`draft`/`published`) and an optional
  validity window, shown on a site's menu page at `/<slug>/menu` while it
  is published and valid, once the site's form picks it (`offer/0007`).
  Not the **catalog**: its lines are copies, edited on their own. The copy
  calls it a menu ("Nabídka").
- **Offer section** (`offerSection`) — a heading inside an offer (Soups,
  Mains).
- **Offer line** (`offerLine`) — one dish in a section: typed in the
  offer, or a copy of a catalog item's name, description and price, made
  once (`offer/0012`), with its own availability.

## Opening hours

The business's hours (`packages/core/src/modules/opening-hours`,
`docs/decisions/opening-hours/`). Finito only, once switched on
(`openingHoursEnabled`). `openingHoursOn` resolves a day from the rules
below (`opening-hours/0002`).

- **Opening hours owner** — the account's `SharedOwner` that holds only the
  three opening hours tables, derived from its Evolu owner as the offer
  owner is (`deriveOpeningHoursOwner`, label `["openingHours"]`,
  `opening-hours/0005`). Nothing outside the account reads it: a site gets
  the rules as pushed site content, so a season's name and an exception's
  note can appear on a public page.
- **Week** (`OpeningWeek`) — a day's intervals for each of Monday to
  Sunday. The **base week** is the one row of `openingHours`, at a constant
  id, with the holiday country (`publicHolidaysCountry`); a season holds a
  week of its own.
- **Season** (`openingHoursSeason`) — a week that replaces the base week
  between two dates, both included. Fixed dates, not repeated every year.
- **Exception** (`openingHoursException`) — closed, or other hours, on every
  day of a date range, with an optional public note. It beats a public
  holiday, a season and the week. Never a thrown error here.
- **Interval** (`OpeningInterval`) — `{ opens, closes }`, one stretch of a
  day the business is open. A day's intervals are sorted and do not overlap;
  `[]` means closed, and `24:00` is a closing time only.

## Reservations

Table bookings the staff take (`packages/core/src/modules/reservation`,
`docs/decisions/reservation/`). Finito only, once switched on
(`reservationEnabled`), from their own tab.

- **Reservation** (`reservation`) — a table held for a time, one row of one
  kind chosen on creation (`reservation/0002`): a **booking**, a guest's
  name, party size and contacts, with its approval
  (`pending`/`approved`/`rejected`/`canceled`) and its visit
  (`upcoming`/`seated`/`completed`/`noShow`) tracked apart; or a **block**, a
  table held without a guest, such as for an event, its label in `name`. At
  most one table. Not a **bill**: seating a booking opens a bill on its
  table, and nothing links the two (`reservation/0005`). The copy calls a
  block "Blokace".
- **Reservation owner** — the account's private `ShardOwner` that holds only
  its reservations, derived from its Evolu owner (`deriveReservationOwner`,
  path `["reservation"]`, `reservation/0001`). Unlike the site, offer and
  opening hours owners, its readonly half is never handed out, and it syncs
  through the account's own backends, the app owner's transports, never
  the site's relay.

## Outside services

- **Spark** — the Bitcoin/Lightning wallet SDK behind `spark` accounts.
- **Cashu** — ecash behind `cashu` accounts, in the wallet Payky shares with
  Linky (`cashu.md`). A **mint** issues and redeems the ecash, named by its
  normalised URL (`normalizeMintUrl`); a **proof** (`cashuProof`) is one
  piece of ecash at one mint, worth `amount` sats. A **token** is proofs
  encoded as text (`cashuA…`/`cashuB…`) to hand over; a customer sends one
  over NIP-17 to pay. The **known mints** are those proofs or operations
  name, plus those this device saw or added (`loadKnownCashuMints`); being
  known says nothing about trust. **The payment's mint** is
  `paymentCashu.mintUrl`, the mint its request and topup quote name. Payky
  receives tokens only from the **default mint** (Linky's synced
  `defaultMint`); a received token pays whatever its mint (`cashu/0011`).
- **Lightning address account** — a `lightningAddress` account: the
  merchant's own wallet, reached through its Lightning address (LUD-16).
  Payky asks it for an invoice per payment and watches the invoice's LUD-21
  verify URL; it holds no keys, no balance and offers no withdrawal
  (`lightning-address/0001`). Not the same as **Spark**, whose wallet Payky
  holds, nor as the Lightning address a withdrawal or a donation pays to.
- **FIO** — the Czech bank whose API the IBAN sync job reads.
- **MONETA** — MONETA Money Bank (bank code `0600`), whose VIP API the
  MONETA sync reads with one merchant token (`monetaPlugin`,
  `docs/decisions/moneta/`). Same role as **FIO** for its own accounts.
- **EET** — Czech electronic registration of sales (`docs/eet.md`).
- **Switchio** — the SwitchioPay card terminal app, driven through Android
  intents (`apps/web-app/src/platform/switchio.ts`).
  - **Closure** (cs *uzávěrka terminálu*) — closing the terminal's batch of card
    transactions at the end of the day, which sends them for settlement. It
    closes the SwitchioPay on the phone it runs on; Finito records each
    successful one per device (`cardSwitchioClosure`, payment/0008). Not a
    bill's `closed` status, and not a **closing** of the account.
  - **Refund to the card** (cs *vrácení na kartu*, ECR *referral refund*) —
    money back to the card that paid, named by the payment's `refundId`
    (payment/0009); may be less than was paid. Finito writes the `refund`
    (method `cardSwitchio`) only once the terminal approved it, until then a
    `cardSwitchioRefundAttempt` (refund/0007). Not a **reversal**, which
    takes back a whole completed payment before its batch is closed.
  - **Reversal** (ECR *reversal*) — takes back a whole completed payment, tip
    included, on the phone that took it and only until its batch is closed.
    Not a **cancel** (cs *storno*), which interrupts a payment still in
    progress; Finito does not cancel payments.
- **Qerko** — the service behind two payment methods, each paired on its own
  (`docs/qerko.md`). Not the same as **Switchio**: Qerko needs no Android
  intent.
  - **Qerko terminal** — a card payment terminal Qerko drives remotely over
    HTTP, so it works in the PWA as well. Its account kind is
    `qerkoTerminal`, its pairing the `qerkoPlugin` of the `terminalPayments`
    role, and the terminal a device pays on `qerkoTerminalSelection` in the
    device database.
  - **Qerko payment** — a QR code the customer pays in the Qerko app, served
    over Qerko's POS websocket by the one device of the account chosen for it
    (`connectionDeviceId`). Its account kind is `qerkoPayment`, its pairing
    the `qerkoPlugin` of the `standard` role, and each Qerko payment of a
    payment a **Qerko attempt** (`qerkoPaymentAttempt`).

## Printing

- **Receipt printer** (`ReceiptPrinter`, `docs/decisions/receipt-printer/`)
  — the printer a device prints documents on, chosen on Finito's Settings →
  Printer, per device (`deviceSettings.receiptPrinter*`, never synced): a
  58 mm Bluetooth ESC/POS printer paired with the phone, or, on a NEXGO N92
  with none chosen, the terminal's own built-in printer ("Terminal printer",
  address `nexgo:built-in`, never stored, `receipt-printer/0007`). Not a card
  terminal.
- **Printer characters** (`ReceiptPrinterCharset`) — how a receipt printer
  gets its letters: `windows-1250` (the default, the DIR-E58V), `cp852`
  (Latin 2, a Goojprt switched to it) or `plain` (without diacritics, any
  printer). Chosen per printer, read off the test page (`receipt-printer/0002`).
- **Print row** (`PrintRow`, `packages/core/src/modules/shared/print-rows.ts`)
  — one line of a print: text with an alignment, optional emphasis and an
  optional large size, a separator, or an image. Wrapped at 32 columns when
  encoded (`encodePrint`). The one image a print holds is the account's
  **document image** (`documentImage`, `tax-document/0015`), a black-and-white
  raster of dots at the head of every document. Not the profile picture and
  not an item's picture.
