# Průvodce nastavením EET 2.0 (Finito)

## Kontext

### EET 2.0 (stav k 2. 12. 2026)

- **Zákon:** zákon č. 180/2026 Sb. o evidenci tržeb. Účinnost má od 1. 1. 2027 a platí pro všechny najednou. Leden je podle FS pilotní, pokuty se mají vymáhat od 1. 2. 2027.
- **Co se eviduje:** platby přijaté osobně nebo v provozovně, ať jde o hotovost, kartu nebo QR. Neevidují se bezhotovostní platby přijaté jen na dálku (e-shop).
- **EET OFF:** paušalisté v 1. pásmu se mohou do 11. 1. 2027 přihlásit k přirážce 1 400 Kč měsíčně a evidenci tím obejít.
- **Registrace a certifikáty:** od 1. 11. 2026 v DIS+ na portálu MOJE daně.
- **MOJE eet:** bezplatná webová pokladna FS od 1. 12. 2026. Má limity: 2 jednotky, 4 pracovníci, 42 položek katalogu.

### Postup na straně státu (popisky jsou přesně z portálu)

1. **Přihlášení.** Otevřít <https://mojedane.gov.cz/pmd/home/prihlaseni-do-dis> (odkaz z dokumentace CA EET) a přihlásit se. Funguje identita občana (bankovní identita, eObčanka, Mobilní klíč), přihlášení datové schránky nebo přístupové údaje od FS.
   - Neaktivní osobní DIS+ se aktivuje tlačítkem „Aktivovat“. Trvá to do 48 h, výjimečně až 5 pracovních dnů.
2. **Aktivace EET.**
   - Kliknout na „AKTIVOVAT EET“, potvrdit „AKTIVOVAT EET“ a pak „ROZUMÍM“.
   - Kdo aktivaci odložil, najde ji na záložce „EVIDENCE TRŽEB“ vedle lupy.
3. **Evidenční jednotka.** Na záložce „EVIDENCE TRŽEB“ (stránka Správa evidenčních jednotek) kliknout na „NOVÁ EVIDENČNÍ JEDNOTKA“ a vyplnit:
   - „DRUH EVIDENČNÍ JEDNOTKY“: Pevná provozovna, Mobilní provozovna, Automat, Internetová stránka nebo aplikace, Dopravní prostředek, nebo Poplatník.
   - „Převažující druh podnikatelské činnosti“ (s našeptávačem).
   - Nepovinná pole „Upřesnění druhu podnikatelské činnosti“ a „Název“.
   - Ano/Ne u „Jsou v evidenční jednotce uskutečňovány evidované tržby?“ a u tržeb v nepřímém zastoupení.
   - Adresu: „Zadat adresní údaje ručně“ → „VYHLEDAT V REGISTRU“ → „VYBRAT“. Celé se potvrdí „DOKONČIT A PŘIDAT“.
   - **Číslo jednotky přidělí systém.** Má aspoň dvě číslice a poslední je 1–4.
4. **Pokladní certifikát.** Na záložce „EVIDENCE TRŽEB“ kliknout na dlaždici „POKLADNÍ CERTIFIKÁTY“, tím se otevře Správa pokladních certifikátů EET.
   - Kliknout na „VYTVOŘIT NOVÝ POKLADNÍ CERTIFIKÁT“ a v okně „ÚDAJE K CERTIFIKÁTU“ vyplnit:
     - „E-mail pro zasílání upozornění“. Později **už ho doplnit nejde**. Je to jediné upozornění na konec platnosti, dokud nemáme automatickou obnovu.
     - „Označení certifikátu“ (max. 64 znaků). Zapíše se do certifikátu.
   - Kliknout na „VYTVOŘIT CERTIFIKÁT“ a počkat asi 30 s, pak „ZOBRAZIT HESLO A STÁHNOUT CERTIFIKÁT“.
   - Soubor `.p12` se stáhne sám. Heslo je v zeleném poli s ikonou kopírování.
   - Zaškrtnout potvrzení a kliknout na „DOKONČIT“.
   - Přes „VYŘÍDÍM POZDĚJI“ se dá stáhnout jinde (třeba na telefonu). Soubor čeká **max. 30 dní**.

### Certifikát

- Klíč RSA i certifikát vygeneruje CA EET, CSR se neposílá. Výsledek je PKCS#12 ve starším formátu: certifikáty RC2-40, klíč 3DES. Ve stejném formátu jsou i oficiální certifikáty pro playground (ověřeno přes `openssl`), takže je dnešní parser zvládne.
- Heslo má 8 znaků `[A-Za-z0-9]`.
- Platí **1 rok**. Je zdarma a počet není omezený.
- **Je vázaný na EIČ, ne na pokladnu**, takže jeden certifikát stačí pro všechna zařízení účtu. Evolu ho synchronizuje už dnes.
- Server EET kontroluje `id_jednotky` jen formálně (varování 6), s registrem ho neporovnává. Překlep v čísle jednotky odhalíme jen podle formátu.

### API CA EET (pro další iteraci)

`caeetapi_jwt.yml` (zip na eet.gov.cz) popisuje tři prostředí:
- `https://ca.caeet.gov.cz/api`: produkce,
- `https://ca.zkus.caeet.gov.cz/api`: zkušební,
- `https://ca.test.caeet.gov.cz/api`: testovací.

**Autorizace:** JWT RS256 podepsaný *obnovovaným* certifikátem.
- Hlavička: `x5t#S256 = base64url(SHA-256(DER))`.
- Payload: `iat` a `exp`, přičemž `exp − iat ≤ 5 min`.

**Postup obnovy:**
1. `POST /request/renew` vrátí `reqId`.
2. Opakovaně volat `GET /request/{reqId}/status`, dokud je stav `INPROCESS`. Interval udává `pollAfterSeconds`.
3. `POST /request/{reqId}/claim-download` vrátí `{ pkcs12 (base64), password, certificate }`.
4. `POST /request/{reqId}/ack-download` stažení potvrdí.

**Další pravidla:**
- `GET /request/not-finished` vrátí rozpracované žádosti pro dané EIČ.
- FS doporučuje obnovit 2–3 týdny před koncem platnosti.
- **Bez CORS:** preflight vrací 404, ověřeno 2. 12. 2026. PWA musí jít přes service proxy, Android může volat přímo.
- První certifikát přes API získat nejde.

## Finito dnes

Nastavení → EET (`apps/native-app/src/features/settings/eet/`) je jedna obrazovka se šesti kartami: číslo jednotky a přepínač, spropitné, prostředí, certifikát (výběr souboru a heslo), test a nepotvrzené tržby.
- Nikde neříká, kde certifikát a číslo jednotky vzít.
- Pole pro heslo má `contextMenuHidden`, takže heslo zkopírované z portálu nejde vložit.
- Upozornění na konec platnosti se ukáže jen na téhle obrazovce (21 dní předem).

## Rozhodnutí od uživatele

- Průvodce žije v **Nastavení → EET**. Když EET není nastavené, ukáže se místo dnešních karet. Po nastavení zůstane přehled a správa.
- Začíná krátkým rozcestníkem **„Musím evidovat?“**: jedna obrazovka s odkazem, žádné vyhodnocování za obchodníka.
- Certifikát se do Finita dostane **z telefonu** (stažený soubor) nebo **předáním z počítače**. Počítač ukáže QR a soubor pošle šifrovaně. Počítač nedostane přístup k účtu.
- **Automatická obnova certifikátu přijde až v další iteraci.**

## Předpoklady (nastavil jsem výchozí volby)

1. **Jen Finito.** Payky si nechá dnešní stránku. Rozdíl se zapíše do `allowedDifferences` v `ui-parity-map.ts`.
2. **Jedna evidenční jednotka na účet** (dnešní `eetSettings.establishmentId`).
3. Stránka pro předání z počítače bude na landingu: **`finito.fit/eet`**. Krátká adresa se dobře opisuje a stránka zároveň poslouží jako veřejný návod. Landing nemá Evolu, takže se nezakládá žádný účet.
4. Portál MOJE daně se otevírá ve výchozím prohlížeči (`Linking.openURL`), ne ve WebView (viz „Proč ne“).

## Návrh

### Stav průvodce = uložená data

Průvodce si nedrží vlastní stav. Krok se odvodí z `eetSettings` a uloženého certifikátu, takže se dá kdykoli odejít a vrátit (DIS+ se aktivuje až 48 h) a pokračuje se na stejném místě na každém zařízení účtu.

| Uloženo | Otevřený krok |
|---|---|
| nic | Úvod („Musím evidovat?“) |
| obchodník klikl na „Začít“ | 1–3 v MOJE daně (návod), kartu 3 končí pole čísla jednotky |
| číslo jednotky | 4 Certifikát |
| číslo i platný certifikát | 5 Kontrola a zapnutí |
| `enabledAt ≠ null` | Přehled |

Na „Začít“ stačí paměť komponenty, ztratit se to smí. Kroky 1–3 dat nemají, jsou to jen návody. Čistá funkce `deriveEetSetupStep(settings, certificate, now)` v `eet-utils.ts` s testy.

### Kroky (návrh textů)

**0. Musím evidovat?**
- Text: „EET 2.0 platí od 1. 1. 2027 pro platby přijaté osobně nebo v provozovně: hotovost, karta i QR platba. Platby jen na dálku (e-shop) se neevidují. Paušalisté v 1. pásmu se mohou přihlásit k EET OFF.“
- Odkaz „Podrobnosti na eet.gov.cz“.
- Seznam, co obchodník potřebuje: přihlášení do MOJE daně (bankovní identita, eObčanka nebo datovka), asi 10 minut, zdarma.
- Tlačítko **„Začít“**, vedlejší akce **„Nejdřív vyzkoušet nanečisto“**. Ta použije dnešní oficiální testovací certifikát v sandboxu (eet/0004).

**1. Přihlaste se do MOJE daně**
- Tlačítko „Otevřít MOJE daně“ otevře odkaz výše.
- Tip pro neaktivní DIS+: „Aktivace trvá do 48 hodin. Až bude hotovo, vraťte se sem, Finito si pamatuje, kde jste skončili.“

**2. Zapněte evidenci tržeb**
- Popisky tlačítek přesně jako na portálu („AKTIVOVAT EET“ → „AKTIVOVAT EET“ → „ROZUMÍM“).
- Odkaz pro ty, kdo tlačítko nevidí.

**3. Založte evidenční jednotku**
- Popisky tlačítek a doporučené hodnoty: kavárna a bistro = Pevná provozovna, stánek a food truck = Mobilní provozovna. „Jsou v evidenční jednotce uskutečňovány evidované tržby?“ = Ano.
- U pole „Název“ tlačítko „Kopírovat“ s `publicName` podniku.
- Na konci pole **„Číslo evidenční jednotky“**, které uloží `establishmentId`. Nesedí-li formát DIS+ (aspoň 2 číslice, poslední 1–4), ukáže **varování**, ne chybu. Specifikace píše „typically“ a server takové číslo přijme s varováním 6.

**4. Vytvořte pokladní certifikát**
- Popisky tlačítek a dvě doporučení:
  - Vyplňte e-mail: později nejde přidat a je to jediné upozornění na konec platnosti.
  - Označení certifikátu: tlačítko „Kopírovat“ s textem `Finito – {publicName}`, zkráceným na 64 znaků.
- Upozornění: „Heslo zkopírujte ikonou vedle něj. Stažený soubor neotevírejte.“ Je potřeba ověřit, co Android s `.p12` udělá (viz „Ověřit na zařízení“).
- Otázka **„Kde máte stažený certifikát?“**:
  - **„V tomto telefonu“:**
    - Tlačítko „Vybrat soubor“. Dnešní `pickCertificateFile`, systémový výběr ukáže Poslední a Stažené.
    - Pole hesla s tlačítkem **„Vložit“** (`expo-clipboard`, už je v závislostech).
    - Po importu Finito vymaže schránku, jestli v ní je právě to heslo.
  - **„V počítači“:**
    - Text: „Na počítači otevřete **finito.fit/eet**.“
    - Tlačítko „Naskenovat QR z počítače“ a pak 6místný kód, který obchodník opíše na počítači (viz níže).
- Po importu ukázat EIČ z certifikátu, platnost a označení a pod tím text „Je to vaše DIČ?“.
- Tip: „Jste u počítače a certifikát chcete až v telefonu? Klikněte na VYŘÍDÍM POZDĚJI a stáhněte ho v telefonu. Čeká 30 dní.“

**5. Zkontrolujte a zapněte**
- Shrnutí: EIČ, číslo jednotky a platnost certifikátu.
- Otázka **„Komu patří spropitné?“** (dnešní `OptionToggleGroup`). Ovlivňuje odeslané částky, proto se ptáme tady.
- Finito samo odešle **ověřovací zprávu** do produkce (dnešní `overovaci` z `EetTestSection`). Varování přeloží do lidské řeči: 1 = „EIČ v certifikátu nesedí“, 6 = „číslo jednotky nevypadá jako z MOJE daně“.
- Tlačítko **„Zapnout evidenci tržeb“** (`enableEet`).
- Hotovo: „Certifikát platí do {date}. Tři týdny předem vám připomeneme obnovu.“

### Předání z počítače (`finito.fit/eet`)

Stránka na landingu (jen Finito, `PAYKY_LANDING_BRAND`). Nahoře je tentýž návod, kroky 1–4 v textu. Pod ním je nástroj **„Poslat certifikát do telefonu“**. Nástroj se vykreslí až po hydrataci, protože landing musí jít vykreslit bez prohlížeče.

Postup:
1. Obchodník přetáhne `.p12` a vloží heslo. Stránka soubor přečte přímo v prohlížeči přes `readEetCertificateFile` (Web Crypto, stejná funkce jako v aplikaci). Na špatné heslo tak upozorní hned na počítači a ukáže EIČ a platnost.
2. Stránka ukáže QR jako **zdroj** protokolu `nostr-account-transfer.ts` (account/0012). Obsahuje efemérní klíč Nostr, tajemství `s` a relaye. Klíč účtu v něm není a nikdy nebude.
3. Finito v kroku 4 QR naskenuje (je **cíl**) a pošle `hello`. Stránka se na něj zamkne, telefon ukáže 6místný kód a obchodník ho opíše na počítači.
4. Počítač pošle `{ p12, password }` šifrované NIP-44 v efemérní události s NIP-40 expirací. Telefon soubor ověří znovu (nativní crypto), ukáže EIČ a platnost a po „Uložit certifikát“ ho uloží (`storeEetCertificate`).

Úpravy v core:
- Zobecnit `nostr-account-transfer.ts` na **schéma payloadu a účel**, například `pair` a `eetCertificate`. Účel musí být v URI QR i v HMAC, aby QR pro přenos účtu nešlo použít pro certifikát a naopak.
- Zesílení z account/0012 (opakované `hello`, přihlášení k odběru, stejná relace) tak platí i tady.
- Velikost: `.p12` má 4–7 KiB, base64 kolem 9 KiB. Limit NIP-44 je 64 KiB.

### Přehled po nastavení

Dnešní karty, jen v jiném pořadí:
- Nahoře **stav**: přepínač evidence, EIČ, jednotka, certifikát do… a tlačítko **„Nahradit certifikát“**, které otevře krok 4.
- Pod tím spropitné a nepotvrzené tržby.
- Dole sbalená sekce **„Pokročilé“** s prostředím a testem.
- Navíc notifikace „Certifikát EET vyprší za X dní“ (`NotificationsDep`) v dnešních 21 dnech. Obchodník do nastavení EET nechodí, takže upozornění jen tam nikdo neuvidí.

### Proč ne

- **WebView s portálem a odchycením `.p12` i hesla z DOM.** Přihlášení bankovní identitou přepíná do aplikace banky a zpět a ve WebView se to láme. Státní přihlášení uvnitř aplikace pokladny vypadá jako phishing. Čtení hesla z DOM se rozbije s každou úpravou portálu.
- **PWA na počítači jako další zařízení účtu.** Počítač by dostal celý účet (data i peněženku) jen kvůli jednomu souboru.
- **E-mail nebo cloud.** FS výslovně radí soubor ani heslo e-mailem neposílat. Systémový výběr souborů ale Google Disk ukáže, takže tuto cestu nijak neblokujeme.
- **CSR z telefonu.** CA EET ho nepřijímá, klíč generuje sama.

## Rozhodnutí k zapsání (`docs/decisions/eet/`)

- **0014 Postup nastavení EET je to, co je uložené.** Průvodce nemá vlastní stav a pokračuje na kterémkoli zařízení. Hlídají to testy `deriveEetSetupStep`.
- **0015 Formát čísla jednotky z DIS+ je varování, ne odmítnutí.** Hlídá to test validace.
- **0016 Certifikát přichází z počítače jen efemérní výměnou klíčů.** Jedna relace, kód opsaný na počítači, server obsah nečte a QR je vázané na účel. Hlídají to testy zobecněného přenosu.

## Fáze

1. **Průvodce na telefonu:**
   - `deriveEetSetupStep` a validace jednotky v core.
   - Nativní obrazovky kroků 0–5: import z telefonu, vkládání hesla, ověřovací zpráva, zapnutí.
   - Přehled po nastavení a notifikace o vypršení.
   - Překlady (cs, en, sk, vi) a `ui-parity-map`.
2. **Předání z počítače:**
   - Zobecnění přenosu v core.
   - Stránka `finito.fit/eet` na landingu.
   - Skener a příjem v kroku 4.
3. **Dokumentace a e2e:**
   - Maestro flow průvodce s `e2e-certificate-file.ts`.
   - Test předání (zdroj a cíl v core s falešným relayem).
   - Doplnit „Setup“ v `docs/eet.md`.

## Další iterace: automatická obnova

Job ve `bankBackgroundJobs` nebo `appBackgroundJobs` (rozhodne se podle toho, jak se dosáhne na CA EET):
- Spustí se 21 dní před `validTo`, pod `lockManager`.
- Nejdřív se podívá na `not-finished`, aby nepřevzal žádost jiného zařízení, a teprve pak zavolá `renew`.
- Pak `status`, `claim-download`, `storeEetCertificate` (v jedné dávce) a `ack-download` až po uložení.
- Android volá CA EET přímo, PWA přes `service-proxy/` (nová služba `caeet` s pevným originem a cestami `/api/request/*`).
- Selhání se ohlásí notifikací. Ruční cesta (krok 4) zůstává.

## Ověřit na zařízení

- Co Chrome na Androidu udělá se staženým `.p12`. Uloží ho do Stažených, nebo nabídne instalaci do systémového úložiště klíčů? Podle toho se upraví text kroku 4.
- Jestli výběr souborů najde `.p12` v Posledních. Filtr je `*/*`, protože MIME typ PKCS#12 se mezi poskytovateli liší.
- Přihlášení bankovní identitou z výchozího prohlížeče a návrat do Finita.

## Zdroje

- CA EET, Postupy získání pokladního certifikátu v2: <https://eet.gov.cz/assets/cs/cmsmedia/pro-vyvojare/CAEET_postupy_zadost_certifikat_v2.pdf>
- CA EET, Nápověda webové aplikace v2: <https://eet.gov.cz/assets/cs/cmsmedia/pro-vyvojare/CAEET_napoveda_webove_aplikace_v2.pdf>
- API obnovy: <https://eet.gov.cz/assets/cs/cmsmedia/pro-vyvojare/caeetapi_jwt.zip>
- Popis rozhraní v1.2a (CORS, `id_jednotky`, varování): <https://eet.gov.cz/assets/cs/cmsmedia/pro-vyvojare/EET_popis_rozhrani_v1.2a_EN.pdf>
- ePodpora MOJE daně: [aktivace](https://podpora.mojedane.gov.cz/cs/seznam-okruhu/elektronicka-evidence-trzeb-2-0/jak-aktivuji-elektronickou-evidenci-trze-4762), [evidenční jednotka](https://podpora.mojedane.gov.cz/cs/seznam-okruhu/elektronicka-evidence-trzeb-2-0/jak-zalozim-evidencni-jednotku-4764), [certifikát](https://podpora.mojedane.gov.cz/cs/seznam-okruhu/elektronicka-evidence-trzeb-2-0/jak-vygeneruji-pokladni-certifikat-4766)
- eet.gov.cz: [Jak začít evidovat](https://eet.gov.cz/cs/zacinam-s-eet/jak-zacit-evidovat), [Dokumenty](https://eet.gov.cz/cs/o-eet/dokumenty-k-eet-2-0)
