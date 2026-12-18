# Plán: digitální účtenka (`documentLink`)

## Cíl

Zákazník si na vyžádání naskenuje QR a v prohlížeči uvidí svůj doklad. Pokladna
ho publikuje na všechny relaye a hned potom smaže jeho lokální kopii. Žádný
server ani backend navíc. Jen Finito, Payky tlačítko nedostane.

## Rozhodnutí

1. Odkaz nese plný `SharedOwner`. Kdo odkaz má, může účtenku přepsat, takže
   digitální účtenka není důkaz. Důkazem je kopie obchodníka (tax-document/0006).
2. Owner se derivuje z app ownera a id dokladu, jednoúrovňově.
3. Publikuje se na všechny relaye a rozvrh promazávání pokladna nezná.
4. Publikace je úspěšná, jakmile ji potvrdí aspoň jeden relay.
5. Po publikování, úspěšném i neúspěšném, se lokální data ownera smažou.
6. Veřejné jsou jen tiskové řádky dokladu, včetně kupujícího, pokud ho doklad
   má.
7. Kvóta na ownera se zatím neřeší: write klíč je veřejný a ochranu proti
   zneužití dává jen promazávání relayů.
8. Alias (krátký kód přes Upstash) se teď nestaví.

## Krok 1: doména v `packages/core/src/modules/document-link/`

**Název.** V glosáři už „receipt“ znamená účtenku Qerko a druh dokladu, proto
`documentLink`. Na webu se mu bude říkat „digitální účtenka“. Pojem se zapíše
do `docs/glossary.md`.

**`document-link-owner.ts`**

- `deriveDocumentLinkOwner(appOwner, taxDocumentId)` vrací
  `createSharedOwner(OwnerSecret(createSlip21(appOwner.encryptionKey, ["documentLink", taxDocumentId])))`.
  Je to stejný vzor jako `modules/offer/offer-owner.ts`.
- Derivace je zafixovaná testem s pevným vektorem. Změna labelu by osiřela
  všechny vydané odkazy.
- Odvodit ownera umí kterékoli zařízení účtu, takže odeslat znovu jde odkudkoli.

**`document-link-relays.ts`**

- `documentLinkRelayUrls`: oba relaye jako konstanta. Stejný seznam čte
  pokladna i viewer.

**`document-link.ts`** (tabulka `documentLink`, registrovaná v `evolu/schema.ts`)

- Jeden řádek s konstantním id (`documentLinkRowId`) a sloupcem `content`
  (JSON přes `jsonCodec`).
- Řádky v tabulce existují jen po dobu publikování a jen pod link ownery.
  Isolation test hlídá, že ji zapisuje a čte jen `document-link-actions.ts`.

**`DocumentLinkContentSchema` v1** (veřejná projekce)

- `{ version: 1, rows, number, issuedAt, total, currency, sellerName }`.
- `rows` jsou přímo `documentPrintRows(content, eetCode, null)`
  (`modules/tax-document/tax-document-print-rows.ts`). Viewer tak vykreslí
  totéž co tisk („stejné řádky na každé cestě ven“, tax-document/0010)
  a nepotřebuje žádnou doménovou logiku ani interní id. Kupující v řádcích
  zůstává.
- Obrázek obchodníka (raster) se vynechá kvůli velikosti. Dá se přidat později
  ve v2.

## Krok 2: publikace, Task `publishDocumentLink` (`document-link-actions.ts`)

1. Odvodit ownera z dokladu a z `documentPrintRows` sestavit content.
2. Pro každý relay z `documentLinkRelayUrls` jeden transport a nad nimi
   `evolu.useOwner(owner, transports)`.
3. Upsert řádku přes `runMutationWithCompletion` a zapamatovat si čas zápisu.
4. Čekat, až v `syncState` dokončí route ownera k některému relayi sync round
   po čase zápisu (`route.completeAt`, viz `findOwnerRelays`
   v `evolu/initial-sync-state.ts`) a nebude mít `failure`. Timeout 15 s.
5. Úspěch: potvrdil aspoň jeden relay. Nepotvrdil žádný: chyba
   `DocumentLinkNotPublished`.
6. **Hned po úspěchu nebo timeoutu, v `finally`: `evolu.deleteOwner(owner)`.**
   - Smaže řádky i historii ownera a ukončí jeho `useOwner` registrace.
   - Relay, který do té doby nepotvrdil, účtenku nedostane. Opětovné odeslání
     to napraví, protože data jsou z dokladu deterministická.
   - Lokálně tak nikdy nezůstane žádný stav.
7. Vrací URL `https://uctenka.finito.fit/#1<base64url(secret)>` (1 znak verze
   + 43 znaků).

**Souběh dvou stisků.** Druhé `deleteOwner` by zrušilo registraci prvního. Na
tlačítku stačí guard „in flight“, jako má `useHandOutDocument`.

## Krok 3: UI pokladny (jen `apps/native-app`)

- Tlačítko „Digitální účtenka“ vedle `DocumentPrintoutButton`
  v `features/activity/payment-detail-documents.tsx`
  a `features/activity/refund-detail-documents.tsx`.
- Zobrazí se za stejných podmínek jako tisk, včetně čekání na EET kód.
- Po stisku dialog se stavem „Odesílám“, po úspěchu QR
  (`components/qr-code.tsx`), po chybě toast s nabídkou tisku. Tlačítko jde
  mačkat opakovaně.
- Překlady do cs/en/sk/vi. Web app (Payky) nic nedostane. Kdyby to
  `ui-parity` vyžadovala, zapíše se do `allowedDifferences`.

## Krok 4: viewer, nová aplikace `apps/document-link`

- Vite, React a `@evolu/web`, deploy na Vercel jako `uctenka.finito.fit`.
- Přenese se zhruba 465 KB gzip za Evolu (SQLite WASM a workery), zbytek
  stránky má být minimální.
- Nastavení Evolu: `memoryOnly: true` a `transports: []` pro vlastního app
  ownera, aby návštěvník nezakládal ownery na relayi.
- Čtení:
  1. Rozparsovat fragment přes zod.
  2. `useOwner(owner, [všechny transporty])` najednou; jakmile sync round
     kteréhokoli relaye skončí, přečíst řádek (document-link/0006).
  3. Řádek našel: vykreslit. Nenašel: čekat na další relaye.
  4. Všechny odpověděly a nikde není: „Účtenka už není dostupná, požádejte
     o nové odeslání.“ Některý selhal nebo do 20 s neodpověděl: „Nepodařilo
     se spojit“ se „Zkusit znovu“.
- Původně jen jeden transport naráz (document-link/0004), aby viewer
  nepřenesl účtenku do relaye, který ji promazal. Linky to nevadí a pomalý
  relay pak zákazníkovi ukazoval „není dostupná“, proto 0006.
- Zobrazení:
  - Řádky přes `documentPrintout` z `@payky/app-shared`, stejně jako tisk.
  - Tlačítko PDF a upozornění, že odkaz časem přestane fungovat.
  - Řádek „vydáno / naposledy změněno“ z časových údajů řádku.

## Krok 5: decision records (`docs/decisions/document-link/`)

| číslo | rozhodnutí |
|---|---|
| 0001 | Doklad se zákazníkovi ukáže přes odkaz s plným shared ownerem, jen ve Finitu, a ten odkaz není důkaz. |
| 0002 | Owner se derivuje z app ownera a id dokladu. |
| 0003 | Publikuje se na všechny relaye, stačí potvrzení od jednoho a lokální kopie se pak smaže. |
| 0004 | Viewer čte v paměti a vždy z jednoho relaye naráz. |
| 0005 | Veřejné jsou jen tiskové řádky dokladu, včetně kupujícího. |

Každý record pod `## Enforced by` jmenuje testy z kroku 6.

## Krok 6: testy (Vitest, dva lokální relaye přes `createRelay` z `@evolu/nodejs`)

Stejný přístup jako u smazaného `business-site-reader.test.ts` (`cd946c88^`):

- Derivace dá pevný vektor.
- Publikace zapíše řádek na oba relaye a lokálně pak tabulka ani historie
  ownera nic neobsahují.
- Když jeden relay neběží, publikace uspěje s druhým a lokální kopie je stejně
  smazaná.
- Když neběží žádný, vrátí `DocumentLinkNotPublished` a lokální kopie je
  smazaná.
- Opakovaná publikace dá stejnou URL a stejný obsah.
- Čtení ve stylu vieweru (jeden transport, `memoryOnly`) najde účtenku na
  druhém relayi, když první je prázdný, a nic nenahraje na relay, kde nebyla.
- Isolation test tabulky `documentLink`.
- Projekce neobsahuje id dokladu, položek ani transakcí.

## Pořadí prací

1. Krok 1 a krok 2 s testy. Hlavní riziko je sémantika `completeAt` po zápisu,
   tu ověří testy proti relayi jako první.
2. Krok 4, aby šel celý tok vyzkoušet v prohlížeči proti lokálnímu relayi.
3. Krok 3, decision records, glosář a `bun run check`.
4. Doména, Vercel a test na zařízení (PAX nebo N92 s QR na displeji).
