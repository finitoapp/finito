# 0003 A valid IČO fills the identity from ARES, and another IČO starts it anew

Status: accepted
Date: 2026-12-04

## Context

The seller's name, sídlo, DIČ and register entry all stand in ARES, the
Ministry of Finance's public register of businesses, under the IČO, and a
typed value is where a wrong seller gets onto a document. The product owner
asked on 2026-12-03 that every value a document prints is filled
automatically where it can be.

ARES answers a browser and its preflight. Its operating conditions name
repeated identical queries and more than 500 queries a minute as reasons to
restrict a user.

A legal person's EIČ is its DIČ, `CZ` followed by the IČO. A natural
person's EIČ holds a DIČ, a rodné číslo or the tax office's own identifier.

Evolu merges the identity row column by column, so two devices can clear
and set the IČO without seeing each other.

## Decision

- A valid IČO entered on the Business page looks the business up in ARES
  straight from the device (`lookUpAresIdentity`). Only the IČO leaves the
  device, and no server of ours sees it. The lookup waits 5 seconds.
- The answer fills the name, the street with its number, the town (the
  Prague district where ARES gives one), the postal code as `110 00`, the
  DIČ and the register entry. The register entry is the commercial
  register's file with one of the seven register courts, else the sole
  trader's sentence for a natural person (legal form 101, 105 or 107) active
  in the trade register. Every address value comes from the sídlo, never
  the delivery address. A house number is read by the register's own code
  list `TypCislaDomovniho` (source `res`): 1 is a číslo popisné, 2 a číslo
  evidenční, written `č.ev.`. An unknown court, an address held only as
  text, a house number of any other type and a value ARES does not hold
  fill nothing.
- Only empty values are written, in one batch (`fillIdentityFromAres`). A
  value that differs is offered beside its field and replaces the
  identity's only when the merchant takes it, one value or all at once,
  through the ordinary identity save. Nothing of a lookup is stored. An
  answer is written only while the identity still holds the IČO it was
  asked for, and the section shows the answer to its latest request only.
- The register is asked when an IČO is entered on the device, typed or
  from the EET certificate, and when the merchant asks to read it again.
  Opening the section over an IČO the identity holds asks nothing, and so
  does an IČO that arrives by sync.
- Another IČO over a held one, or a cleared IČO, is asked about first and
  clears the name with its addition, the sídlo, the DIČ and the register
  entry, and is refused while documents are on (`enterIco`). The public
  name stays: it names the place, not the business. `enterIco` is the one
  way to replace a held IČO, since the identity save keeps a held IČO and
  refuses another (`saveBusinessIdentity`).
- A company that reports to EET in production gets its IČO from the EIČ of
  the certificate `eetSettings.certificateId` names: only `CZ` followed by
  8 digits that pass the IČO check, only those digits, and only into an
  identity that has never held an IČO (`enterIcoFromEetCertificate`).
  `isTestCertificate` is not enough, since a playground file imported by
  hand is stored with it false.
- `legalEntity.icoEntered` is a true-or-null column that every save writing
  or clearing an IČO sets, and nothing clears. An identity has held an IČO
  when it is set or an IČO is present (`hasHeldIco`).
- A register that does not answer, or holds no business with the IČO, is
  named as such, the IČO is saved and every value stays open to typing.
- Tests, a demo account and e2e builds answer from `fake-ares.ts`, which
  holds invented businesses only.

## Alternatives considered

- **A "load from ARES" button.** The product owner asked for automatic, and
  entering the IČO is already the merchant's act.
- **The lookup through our own API.** ARES answers a browser, and our
  server would see every merchant's IČO.
- **A lookup on every change of the IČO.** An IČO that arrives by sync
  would ask the register again on every device.
- **Keeping the old values and offering the new ones for another IČO.**
  Until the merchant took them, documents could be switched on over two
  businesses' data.
- **Requiring a company's DIČ to be `CZ` followed by its IČO.** It catches a
  company and never a sole trader, and clearing covers both.
- **The DIČ from the EIČ too.** A natural person's EIČ can hold the rodné
  číslo, which must never print on a document.

## Consequences

- ARES can hold an old value, such as a sídlo before a move. Every value
  stays editable, the section asks the merchant to check what ARES filled,
  and the documents switch is still the merchant's own press.
- A field ARES drops or answers in another shape fills nothing, and the
  merchant types it.
- An identity typed before this decision gets its first lookup when the
  merchant reads ARES again or enters another IČO.
- A merchant who cleared the certificate's IČO never sees it come back, on
  any device.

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
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > sends ARES the IČO alone, in a GET straight to the register`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > says ARES holds no business when it answers that it found none`
- `packages/core/src/integrations/ares/ares-client.test.ts > lookUpAresIdentity > fails without an answer after 5 seconds`
- `packages/core/src/integrations/ares/fake-ares.test.ts > withFakeAres > answers the register from the fake and leaves every other request to the device`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > an identity that has held an IČO > has held one from its first IČO and still has once the IČO is cleared`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > an identity that has held an IČO > counts an identity typed before it was remembered as having held its IČO, also once the IČO is cleared`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > filling the identity from ARES > fills only empty values, in one answer naming them, and offers a value that differs`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > filling the identity from ARES > replaces the values when the merchant takes every offer`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > filling the identity from ARES > leaves nothing of the first business once another IČO is entered and looked up`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > filling the identity from ARES > clears the first business's values before another IČO is looked up, so a register that does not answer leaves them empty`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > filling the identity from ARES > clears the business's values with the IČO`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > filling the identity from ARES > refuses another IČO and a cleared one while documents are on`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > filling the identity from ARES > writes nothing of an answer for an IČO that another one replaced while ARES was asked`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > business identity > keeps the IČO it holds when a save brings another or none, so only entering an IČO replaces the business`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > the IČO from the EET certificate > enters the IČO of a company's EIČ while it reports to EET in production`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > the IČO from the EET certificate > takes nothing from an EIČ of CZ and 10 digits`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > the IČO from the EET certificate > takes nothing from 8 digits that fail the IČO check`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > the IČO from the EET certificate > takes nothing in the playground`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > the IČO from the EET certificate > takes nothing again once the merchant cleared it, on this device or another`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > asks ARES nothing on opening an identity that holds an IČO, and once when the merchant reads it again`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > asks ARES nothing when an IČO arrives by sync while the section is open`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > asks ARES once when the merchant enters an IČO, and says what it filled`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > asks ARES once when the EET certificate's IČO is entered on opening, and says where the IČO came from`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > asks before another IČO replaces the first, and keeps everything when the merchant does not agree`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > clears the first business and asks ARES once for the new IČO once the merchant agrees`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > asks before the IČO is cleared and clears the business with it`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > offers a value that differs beside its field and takes it`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > refuses another IČO while documents are on and says to switch them off first, without asking`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > does not claim the values match while it offers a moved street, and says so once the street is taken`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > keeps the answer for the IČO the identity holds when an earlier IČO's answer arrives after it`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > says ARES knows no business with an IČO the register does not hold, and keeps the IČO`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > says ARES could not be read and asks it once more when the merchant reads it again`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > takes one offered value and keeps offering the other`
- `apps/web-app/src/features/settings/legal-entity/documents-section.test.tsx > DocumentsSection and ARES > keeps the IČO and every value when the merchant declines clearing it`
- `apps/web-app/e2e/settings-documents.spec.ts > the merchant enters only the IČO and types the identity by hand when ARES does not answer for another IČO`
