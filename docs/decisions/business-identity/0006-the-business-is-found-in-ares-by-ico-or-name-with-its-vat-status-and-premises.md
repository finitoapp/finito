# 0006 The business is found in ARES by its IČO or its name, with its VAT status and its premises

Status: accepted
Date: 2026-12-11

## Context

`business-identity/0003` filled the seller's name, sídlo, DIČ and register
entry from ARES, the Ministry of Finance's public register of businesses,
once the merchant entered a valid IČO. The product owner asked on
2026-12-11 that entering the business on Finito's Business page start from
the IČO or from the company name, and that the rest, the VAT status and
the premises among it, come from ARES.

ARES answers a browser and its preflight, for its `POST` search too. Its
operating conditions name repeated identical queries and more than 500
queries a minute as reasons to restrict a user. Its search
(`POST /ekonomicke-subjekty/vyhledat` with `obchodniJmeno`, `pocet` and
`start`) matches a name in any case and without diacritics, and answers a
name matching more than 1,000 businesses with `400` and the sub-code
`VYSTUP_PRILIS_MNOHO_VYSLEDKU` instead of a list. A hit can lack the IČO
(`icoId` `ARES_…`), and the list holds businesses in liquidation too.

ARES gives a business's state in its VAT source as
`seznamRegistraci.stavZdrojeDph`, from the code list `StavZdroje`
(`AKTIVNI`, `ZANIKLY`, `NEEXISTUJICI` and others), and a `dic` exactly where
that source holds the business, a registration that ended included.
Checked on 2026-12-11 against the OpenAPI and the live register: ARES does
not tell a VAT payer from an identified person (identifikovaná osoba). The
association with IČO 21366217 is an identified person in the Finance
Administration's VAT register (ADIS, "Typ registrace: Identifikovaná
osoba"), and ARES answers it exactly as it answers the payer 05557887:
`stavZdrojeDph` `AKTIVNI` and a `dic`, with no other field that differs.
Neither the OpenAPI nor any ARES endpoint holds the type of the
registration.

The trade register (RŽP) in ARES, `GET /ekonomicke-subjekty-rzp/{ico}`,
lists each trade (`zivnosti`) with its premises (`provozovny`) and their
addresses (`sidloProvozovny`, in the sídlo's shape); the same premises
appear under every trade run there. An ended trade carries `datumZaniku`
and a closed premises `platnostDo`. A business outside the register is
answered `404` with `NENALEZENO`.

A document names the seller with its sídlo; the premises are not required
on it (`business-identity/0005`). Whether a document prints them is
`business-identity/0007`.

Everything else `business-identity/0003` decided still holds and is
restated here.

## Decision

- A valid IČO entered on the Business page looks the business up in ARES
  straight from the device (`lookUpAresIdentity`). Only the IČO leaves the
  device, and no server of ours sees it. Every request to ARES waits 5
  seconds.
- The merchant can find the business by its name instead
  (`searchAresBusinesses`). The typed name leaves the device straight to
  ARES, only when the merchant presses to search, never as it is typed, and
  no server of ours sees it. A name shorter than 3 characters is refused
  without a request. The search answers up to 10 businesses, each with its
  IČO, its name and the town of its sídlo; a hit without a valid IČO or a
  name is left out. A name ARES finds too broad is named as such, and the
  merchant types more of it. Picking a hit enters its IČO as typing it
  would.
- The answer fills the name, the street with its number, the town (the
  Prague district where ARES gives one), the postal code as `110 00`, the
  DIČ, the VAT status and the register entry. The register entry is the
  commercial register's file with one of the seven register courts, else
  the sole trader's sentence for a natural person (legal form 101, 105 or
  107) active in the trade register. Every address value comes from the
  sídlo, never the delivery address. A house number is read by the
  register's own code list `TypCislaDomovniho` (source `res`): 1 is a číslo
  popisné, 2 a číslo evidenční, written `č.ev.`. An unknown court, an
  address held only as text, a house number of any other type and a value
  ARES does not hold fill nothing.
- The VAT status is read from `stavZdrojeDph`: `AKTIVNI` is a VAT payer, any
  other state is not, and no state fills nothing. Since ARES cannot tell an
  identified person from a payer, an identified person reads as a payer. A
  payer is read only together with a DIČ ARES gives; without one the status
  fills nothing.
- Only empty values are written, in one batch (`fillIdentityFromAres`). The
  VAT status goes with the DIČ: it is written while the identity holds no
  DIČ, over whatever status it held, and offered otherwise. A value that
  differs is offered beside its field and replaces the identity's only when
  the merchant takes it, one value or all at once, through the ordinary
  identity save (`saveBusinessIdentity`). A VAT status never set reads as
  not a payer, so ARES's "not a payer" is neither written nor offered over
  it. Taking the
  VAT status goes through the check `setGuardedLegalEntity` makes: while
  documents are on, becoming a payer without a DIČ is refused. Nothing of a
  lookup is stored. An answer is written only while the identity still
  holds the IČO it was asked for, and the section shows the answer to its
  latest request only.
- The register is asked when an IČO is entered on the device, typed, picked
  from the search or from the EET certificate, and when the merchant asks
  to read it again. Opening the section over an IČO the identity holds asks
  nothing, and so does an IČO that arrives by sync.
- Another IČO over a held one, or a cleared IČO, is asked about first and
  clears the name with its addition, the sídlo, the DIČ, the VAT status and
  the register entry, and is refused while documents are on
  (`enterRegistrationNumber`). The public name stays: it names the place,
  not the business. `enterRegistrationNumber` is the one way to replace a
  held IČO, since the identity save keeps a held IČO and refuses another
  (`saveBusinessIdentity`).
- The premises the trade register holds are offered for the merchant to
  pick (`lookUpAresPremises`): the distinct addresses of the premises not
  closed, of the trades not ended, each read by the sídlo's rules and left
  out unless its street, town and postal code can all be read. Only the IČO
  leaves the device. A business outside the trade register has none. The
  lookup only answers; a picked address is stored as the premises of
  `business-identity/0005`, and whether a document prints it is
  `business-identity/0007`.
- A company that reports to EET in production gets its IČO from the EIČ of
  the certificate `eetSettings.certificateId` names: only `CZ` followed by
  8 digits that pass the IČO check, only those digits, and only into an
  identity that has never held an IČO (`enterRegistrationNumberFromEetCertificate`).
  `isTestCertificate` is not enough, since a playground file imported by
  hand is stored with it false.
- `legalEntityCz.registrationNumberEntered` is a true-or-null column that
  every save writing or clearing an IČO sets, and nothing clears. An identity
  has held an IČO when it is set (`hasHeldRegistrationNumber`,
  `business-identity/0005`).
- A register that does not answer, or holds no business with the IČO, is
  named as such, the IČO is saved and every value stays open to typing.
- Tests, a demo account and e2e builds answer from `fake-ares.ts`, which
  holds invented businesses only, their premises and a search over their
  names.

## Alternatives considered

- **A "load from ARES" button.** The product owner asked for automatic, and
  entering the IČO is already the merchant's act.
- **The lookup or the search through our own API.** ARES answers a
  browser, and our server would see every merchant's IČO and every typed
  name.
- **Searching as the name is typed.** Every keystroke would be a query, the
  repeated identical queries ARES's conditions restrict among them, and the
  name would leave the device before the merchant chose to send it.
- **A lookup on every change of the IČO.** An IČO that arrives by sync
  would ask the register again on every device.
- **Keeping the old values and offering the new ones for another IČO.**
  Until the merchant took them, documents could be switched on over two
  businesses' data.
- **Filling the VAT status only into a status never set.** A status
  entered before the DIČ, by guess, would never follow the register; tied
  to the DIČ it follows ARES exactly as long as the DIČ does.
- **Reading an identified person from the VAT register of the Finance
  Administration.** Its public interface is an HTML form and a SOAP service
  for reliability, neither of which the app can rely on, and the merchant
  knows the answer.
- **Requiring a company's DIČ to be `CZ` followed by its IČO.** It catches a
  company and never a sole trader, and clearing covers both.
- **The DIČ from the EIČ too.** A natural person's EIČ can hold the rodné
  číslo, which must never print on a document.
- **Filling the premises from the trade register.** A business with
  several premises has no one to choose, and a sole trader's premises need
  not be where the app is used.

## Consequences

- ARES can hold an old value, such as a sídlo before a move. Every value
  stays editable, the section asks the merchant to check what ARES filled,
  and the documents switch is still the merchant's own press.
- An identified person is filled in as a VAT payer. The line naming what
  ARES filled names the VAT status too, and the merchant switches it off;
  until then documents would print VAT the business does not owe.
- A business whose VAT registration ended keeps its DIČ from ARES and reads
  as not a payer.
- A field ARES drops or answers in another shape fills nothing, and the
  merchant types it.
- An identity typed before this decision gets its first lookup when the
  merchant reads ARES again or enters another IČO; one holding a DIČ is
  offered ARES's VAT status rather than given it.
- A merchant who cleared the certificate's IČO never sees it come back, on
  any device.
- The search lists businesses in liquidation and dissolved ones too, as
  ARES does.
- An end date of a trade or a premises counts as ended even while it is
  still ahead, and an interrupted trade's premises are still offered.

## Enforced by

- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > fills a company's name, sídlo, DIČ and register entry`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > names a file at $code as kept at the $court`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > fills no register entry for a court outside the register courts`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > writes the sole trader's sentence for a natural person in the trade register`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > takes the file of a natural person in both registers`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > fills the name and the sídlo of a natural person outside the trade register, and no register entry`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > leaves the DIČ empty where ARES holds none and fills the rest`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > takes the town of a statutory city, not the city part`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > writes a village's street with the number`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > writes the part of a village without streets with the number, and č.p. where the part is named as the village`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > writes an orientation number with its letter`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > marks an evidence number with č.ev.`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > fills no address whose house number is neither a číslo popisné nor a číslo evidenční`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > takes the sídlo, never a delivery address that differs from it`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > fills no address ARES holds only as text`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > fills what it can read when ARES adds a field or answers one in another shape`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > reads the VAT source $status as vatPayer $vatPayer`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > reads no VAT status where ARES gives none, or an active one without a DIČ`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > sends ARES the IČO alone, in a GET straight to the register`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > says ARES holds no business when it answers that it found none`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > fails without an answer after 5 seconds`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresPremises > lists each address of the active premises of the active trades once`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresPremises > reads a premises' address by the sídlo's rules and leaves out one it cannot read`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresPremises > lists no premises for a business the trade register does not hold or one without premises`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresPremises > sends ARES the IČO alone, in a GET straight to the trade register`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresPremises > fails without an answer after 5 seconds, as the search does`
- `packages/core/src/integrations/ares/ares-client.test.ts > searchAresBusinesses > finds up to 10 businesses by name, sending ARES the name alone, with each one's IČO, name and town`
- `packages/core/src/integrations/ares/ares-client.test.ts > searchAresBusinesses > leaves out a hit without a valid IČO or a name, and keeps one without a town`
- `packages/core/src/integrations/ares/ares-client.test.ts > searchAresBusinesses > refuses a name shorter than 3 characters without asking ARES`
- `packages/core/src/integrations/ares/ares-client.test.ts > searchAresBusinesses > says the name matches too many businesses when ARES refuses it as too broad`
- `packages/core/src/integrations/ares/ares-client.test.ts > searchAresBusinesses > finds nothing for a name ARES does not know`
- `apps/native-app/src/features/settings/profile/ares-query.test.ts > classifyAresQuery > refuses 8 digits that fail the IČO check, so nothing is sent`
- `apps/native-app/src/features/settings/profile/ares-query.test.ts > classifyAresQuery > takes anything else as a name, and refuses one shorter than 3 characters`
- `apps/native-app/src/features/settings/profile/ares-query.test.ts > queryOfHit > enters a picked hit's IČO exactly as typing it would`
- `packages/core/src/integrations/ares/fake-ares.test.ts > withFakeAres > answers the register from the fake and leaves every other request to the device`
- `packages/core/src/integrations/ares/fake-ares.test.ts > createFakeAres > answers the premises of Lípa Gastro's two cafés and none of a business outside the trade register`
- `packages/core/src/integrations/ares/fake-ares.test.ts > createFakeAres > finds its businesses by any part of the name, in any case and without diacritics`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > an identity that has held an IČO > has held one from its first IČO and still has once the IČO is cleared`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > filling the identity from ARES > fills only empty values, in one answer naming them, and offers a value that differs`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > filling the identity from ARES > replaces the values when the merchant takes every offer`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > filling the identity from ARES > leaves nothing of the first business once another IČO is entered and looked up`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > filling the identity from ARES > clears the first business's values before another IČO is looked up, so a register that does not answer leaves them empty`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > filling the identity from ARES > clears the business's values with the IČO`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > filling the identity from ARES > refuses another IČO and a cleared one while documents are on`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > filling the identity from ARES > writes nothing of an answer for an IČO that another one replaced while ARES was asked`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > the VAT status from ARES > is written with the DIČ into an identity that had no DIČ, over the status it held`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > the VAT status from ARES > is offered beside an identity that holds a DIČ, and taken through the identity save`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > the VAT status from ARES > is neither filled nor offered where it matches the status held, one never set reading as not a payer`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > the VAT status from ARES > taken while documents are on, makes a VAT payer only with a DIČ`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > business identity > keeps the IČO it holds when a save brings another or none, so only entering an IČO replaces the business`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > the IČO from the EET certificate > enters the IČO of a company's EIČ while it reports to EET in production`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > the IČO from the EET certificate > takes nothing from an EIČ of CZ and 10 digits`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > the IČO from the EET certificate > takes nothing from 8 digits that fail the IČO check`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > the IČO from the EET certificate > takes nothing in the playground`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > the IČO from the EET certificate > takes nothing again once the merchant cleared it, on this device or another`
- `packages/app-shared/src/business-identity-form.test.ts > aresOfferText > shows a value as ARES holds it and the VAT status in words`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > asks ARES nothing on opening an identity that holds an IČO, and once when the merchant reads it again`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > asks ARES nothing when an IČO arrives by sync while the section is open`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > asks ARES once when the merchant enters an IČO, and says what it filled`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > asks ARES once when the EET certificate's IČO is entered on opening, and says where the IČO came from`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > asks before another IČO replaces the first, and keeps everything when the merchant does not agree`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > clears the first business and asks ARES once for the new IČO once the merchant agrees`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > asks before the IČO is cleared and clears the business with it`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > offers a value that differs beside its field and takes it`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > offers the VAT status ARES holds beside an identity with a DIČ and takes it`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > refuses another IČO while documents are on and says to switch them off first, without asking`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > does not claim the values match while it offers a moved street, and says so once the street is taken`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > keeps the answer for the IČO the identity holds when an earlier IČO's answer arrives after it`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > says ARES knows no business with an IČO the register does not hold, and keeps the IČO`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > says ARES could not be read and asks it once more when the merchant reads it again`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > takes one offered value and keeps offering the other`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > keeps the IČO and every value when the merchant declines clearing it`
- `apps/web-app/e2e/settings-documents.spec.ts > the merchant enters only the IČO and types the identity by hand when ARES does not answer for another IČO`
