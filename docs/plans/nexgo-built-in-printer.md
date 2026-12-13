# Tisk účtenek na vestavěné tiskárně terminálu NEXGO N92 (Finito)

Stav: implementováno a vyzkoušeno na debug N92 (2026-12-13). Otázky zodpovězené 2026-12-13 (sekce Rozhodnuto).

## Kontext

- Finito dnes tiskne jen na 58mm Bluetooth ESC/POS tiskárnu spárovanou s telefonem
  (`docs/decisions/receipt-printer/`, modul `apps/native-app/modules/finito-receipt-printer`,
  JS vrstva `apps/native-app/src/platform/receipt-printer.ts`). Glosář výslovně říká
  „Not the NEXGO N92's built-in printer“.
- Finito na N92 už běží (SwitchioPay/Comgate ECR přes intent, `modules/finito-switchio`,
  dokumentační snímky terminálu, `settings/0008` pozná NEXGO podle `Build.MANUFACTURER`).
- Comgate (<https://apidoc.comgate.cz/en/terminaly/vyvoj-aplikace>): aplikace třetí strany
  smí na terminálu používat periferie včetně tiskárny přes NEXGO SDK. Produkční APK
  distribuuje Switchio Store, Comgate ho otestuje a podepíše; pro vývoj dodá terminál
  v „debug mode“.
- Comgate CloudPOS REST **nemá** žádný tiskový endpoint. Na vestavěnou tiskárnu proto tiskne
  jen Finito běžící **přímo na N92**. Telefon vedle terminálu dál potřebuje Bluetooth tiskárnu.

## Co umí SDK (3.08.014, ověřeno v AAR a PDF, kap. 3.2)

- `APIProxy.getDeviceEngine(context).printer` → `initPrinter()`, `getStatus()`,
  `appendPrnStr(text, fontSize, AlignEnum, LineOptionEntity{isBold, isZoomY…})`,
  `appendImage(Bitmap, AlignEnum)`, `feedPaper(px)`, `setTypeface`, `setGray`,
  `startPrint(rollPaperEnd, OnPrintListener)` → `onPrintResult(code)`.
- Chyby: `Printer_PaperLack` (-1005), `Printer_TooHot` (-1008), `Printer_Busy` (-1004),
  `Printer_Print_Fail` (-1001), `Printer_UnFinished` (-1009), `Printer_Fault` (-1007), …
- Text SDK vykresluje samo přes Android `Typeface` do bitmapy → **Unicode, čeština bez
  code page**. Celá logika znakových sad (`receipt-printer/0002`, `0004`) se tu neuplatní.
- Hardware SDK volá přes `com.xinguodu.ddiinterface.Ddi`, který si sám načte **systémovou**
  `libxgd_ddi_jni.so` z firmware terminálu. Přibalené `.so` v AAR (EMV kernely, ~6,5 MB arm64
  + 4,3 MB v7a) tisk nepotřebuje → vyloučit z APK. Na jiném zařízení `loadLibrary` hodí
  `UnsatisfiedLinkError` → SDK se smí dotknout jen na NEXGO a vždy v `try/catch (Throwable)`.

## Návrh

### 1. Data — beze změny schématu, výchozí volba bez zápisu

Vestavěná tiskárna se vybere sama tak, že je **výchozí při čtení**, ne zápisem:

- Na zařízení s vestavěnou tiskárnou znamená prázdné `deviceSettings.receiptPrinterAddress`
  (`null`) „tiskni na vestavěnou“. Nic se nezapisuje, žádná migrace, žádný příznak „už jsem
  vybral“, a funguje to i na N92, které Finito používá už dnes.
- Jedno místo: `withBuiltInPrinter(stored: ReceiptPrinter | null)` v
  `src/platform/receipt-printer.ts` vrátí pro `null` tiskárnu
  `{ address: "nexgo:built-in", name: "Tiskárna terminálu" (překlad), charset: výchozí }`.
  Volají ho oba čtenáři: `features/shared/use-print-document.ts` a
  `features/settings/receipt-printer/use-receipt-printer.ts`.
- Volba Bluetooth tiskárny se uloží jako dnes a má přednost. Volba „Tiskárna terminálu“
  i tlačítko Odebrat u Bluetooth tiskárny = `selectReceiptPrinter(deviceEvolu, null)`.
  U vestavěné tiskárny se Odebrat neukazuje (na N92 „bez tiskárny“ neexistuje; tisk je stejně
  jen tlačítkem, takže vybraná tiskárna nic nevynucuje).
- `receiptPrinterCharset` se pro vestavěnou tiskárnu ignoruje.

### 2. Nativní modul `apps/native-app/modules/finito-nexgo-printer` (Kotlin, Expo module)

Samostatný modul, ne rozšíření `finito-receipt-printer` (ten je čistě Bluetooth a AAR k němu
nepatří). API:

- `isAvailable(): Boolean` — `Build.MANUFACTURER` je NEXGO **a** `getDeviceEngine(...).printer`
  projde `initPrinter()`; cokoli `Throwable` → `false`. JS si výsledek drží po celý běh aplikace
  (synchronní volání, jednou).
- `print(rowsJson: String): Promise` — na jednom vlákně:
  `initPrinter` → `setTypeface(MONOSPACE)` → `setGray(LEVEL_?)` → pro každý řádek
  - `text` → `appendPrnStr(text, FONT_SIZE, align, LineOptionEntity(isBold = emphasis||large, isZoomY = large))`
  - `separator` → `appendPrnStr("-".repeat(32), …)` (jako `separatorLine`)
  - `image` → 1bpp `PrintRaster` (base64 + width/height) → `Bitmap` → `appendImage(bitmap, CENTER)`
  → `feedPaper(…)` → `startPrint(true, listener)`; výsledek / chybový kód → resolve/reject
  s kódy `OUT_OF_PAPER`, `OVERHEATED`, `BUSY`, ostatní `WRITE_FAILED`; watchdog 30 s → `NO_ANSWER`.
- Kalibrační knoby jako konstanty nahoře v souboru: `FONT_SIZE` (výchozí 20), `GRAY_LEVEL`,
  `TEAR_OFF_FEED_PX`. `documentPrintRows` zarovnává sloupce mezerami na 32 znaků
  (`RECEIPT_LINE_WIDTH`), takže písmo **musí být neproporcionální** a 32 znaků musí přesně
  vyplnit 384 bodů (MONOSPACE má šířku 0,6 em → 12 px → velikost 20). Ověřit na zařízení.
- **SDK není v repu, stáhne ho build** (repo je veřejné, AAR je proprietární):
  - `android/build.gradle` modulu před kompilací stáhne
    `https://apidoc.comgate.cz/assets/files/Nexgo_Android_SDK_v3.08.014-aa297776bdbf707bae5072e60586f82a.zip`
    (sha256 `cb45a22c23c214fa29853995c6f3d9fccc96e986203c2c69b6ec934f0cf33297`, ~100 MB),
    ověří sha256, vybalí `01-SDK Library/nexgo-smartpos-sdk-v3.08.014_20260522.aar`
    (sha256 `2e9e0a0f776ccd78ffe057819cb5b83d189919851c1a20b10e7212a4d8ccea06`) a drží ho
    v `~/.gradle/caches/finito-nexgo-sdk/<sha>/`, takže se stahuje jednou na stroj.
    Nesouhlasí-li sha256 nebo stažení selže, build selže.
  - **Jen na vyžádání:** SDK stahuje a kompiluje (`src/nexgo`) jen build s
    `-PfinitoNexgoSdk=true`. Bez něj se kompiluje `src/stub` (`isAvailable() = false`) a nic
    se nestahuje. Stejný název modulu i funkce → stejný fingerprint, stejné OTA.
  - CI (`release.yml`, job `finito-android`) po nahrání do Google Play pustí stejný Gradle znovu
    s vlastností, z AAB udělá bundletoolem arm64 APK `finito-nexgo-n92.apk` a `github-release`
    ho přidá do release samostatným krokem. SDK cachuje přes `actions/cache` podle `build.gradle`.
  - Pokud AGP odmítne lokální AAR v knihovním modulu, AAR se dá do malého lokálního maven
    repa ve stejném cache adresáři.
  - `.so` z AAR jdou do APK taky (+ ~5,5 MB na ABI): `DeviceEngineImpl` je načítá při startu
    (ověřeno na N92 2026-12-13, původní předpoklad „stačí třídy“ neplatil). Jen v APK pro N92;
    AAB pro Google Play SDK nenese.

### Kontrakt JS ↔ nativní modul `FinitoNexgoPrinter`

- `isAvailable(): boolean` — synchronní `Function`.
- `print(rowsJson: string): Promise<void>` — `rowsJson` je
  `{"rows":[ {"type":"text","text":"…","align":"left|center|right","emphasis":true?,"size":"large"?}
  | {"type":"separator"} | {"type":"image","width":N,"height":N,"dots":"<base64>"} ]}`,
  kde `dots` je `PrintRaster.dots` (1 bit na bod, řádky po `ceil(width/8)` bajtech, MSB vlevo,
  1 = černá). Odmítnutí nese `code`: `UNSUPPORTED`, `OUT_OF_PAPER`, `OVERHEATED`, `BUSY`,
  `NO_ANSWER`, `WRITE_FAILED`.

### 3. JS platformní vrstva (`src/platform/receipt-printer.ts`)

- `printOnReceiptPrinter(address, sections: ReadonlyArray<PrintSection>)` místo hotových bajtů:
  pro `nexgo:built-in` pošle řádky do nového modulu, jinak `encodePrint(sections)` a stávající
  cesty. Dvě volající místa (`use-print-document.ts`, stránka tiskárny) se zjednoduší —
  přestanou volat `encodePrint` samy.
- `ReceiptPrinterFailure` + `outOfPaper`, `overheated`, `busy` (+ texty v `receipt-printer-copy.ts`,
  en/cs/sk/vi).
- `isBuiltInPrinterAvailable()`; `isReceiptPrinterSupported()` je pravda i bez Bluetooth modulu.
- E2E fake (`src/e2e/e2e-receipt-printer.ts`) rozšířit o vestavěnou tiskárnu.

### 4. UI — Nastavení → Tiskárna

- Na zařízení, kde `isBuiltInPrinterAvailable()`, je nad seznamem spárovaných zařízení volba
  „Tiskárna terminálu“, vybraná, dokud nikdo nezvolí Bluetooth tiskárnu; Bluetooth seznam
  zůstává (kdyby chtěl někdo externí tiskárnu). Na N92 se k Bluetooth seznamu žádá
  `BLUETOOTH_CONNECT` až po rozbalení „Jiná tiskárna“, ne hned při otevření stránky.
- Pro vestavěnou tiskárnu se skryje sekce Znaky i Goojprt přepínač; zkušební stránka
  vytiskne jednu ukázku s diakritikou místo ukázky per znaková sada.
- Tlačítko Tisknout u dokladu (`paid-document.tsx`, detail platby/refundu) funguje beze změny —
  čte jen „je vybraná tiskárna“. Automatický tisk po zaplacení **není** (rozhodnuto).

### 5. Rozhodnutí a dokumentace

- `docs/decisions/receipt-printer/0007-a-nexgo-terminal-prints-on-its-built-in-printer.md`
  (vestavěná tiskárna je výchozí volba zařízení, které ji má, bez zápisu; Bluetooth volba má
  přednost; tisk jen tlačítkem; žádné znakové sady; tisk jen na zařízení samotném, REST Comgate
  tisk nemá). Enforced by: test `withBuiltInPrinter` (null → vestavěná jen když je dostupná,
  uložená Bluetooth vyhrává), test JS dispatch (adresa → modul) a test mapování chyb.
- `0001` se zužuje (tiskárna už není jen ze spárovaných zařízení) → podle pravidel nový záznam
  0007 a v 0001 jen odkaz, ne přepis.
- `0003` (tisk nic nezapisuje) platí dál; upravit jen větu „Enforced by“ (cesta teď bere řádky).
- Glosář: heslo Receipt printer doplnit o vestavěnou tiskárnu NEXGO.
- `docs/finito-deployment.md`: vlastnost `finitoNexgoSdk`, jak CI staví APK pro N92, že produkční
  APK pro N92 jde přes Switchio Store, odkud build bere SDK a jak ho povýšit na novou verzi.

### 6. Testy

- Vitest: dispatch v `receipt-printer.ts` (NEXGO adresa nevolá `encodePrint`/Bluetooth),
  serializace řádků včetně rasteru, mapování nativních kódů na `ReceiptPrinterFailure`.
- Maestro web flow: výběr „Tiskárny terminálu“ s fake modulem, skrytá sekce Znaky.
- Ruční test na N92: zkušební stránka, doklad s logem, dlouhé položky, DPH tabulka
  (zarovnání 32 sloupců!), došlý papír, tisk během běžící karetní platby (Busy).

## Fáze

0. **Spike na debug N92 přes USB (ADB)**: minimální Kotlin modul, vytisknout `documentPrintRows`
   jednoho dokladu; nastavit `FONT_SIZE`/`GRAY_LEVEL`, ověřit vyloučení `.so`, velikost APK,
   chování AAR v Expo prebuild/gradle. Teprve pak zbytek.
1. Nativní modul + JS dispatch + chyby.
2. UI nastavení + zkušební stránka.
3. Decision record, glosář, deployment docs, testy.

## Rozhodnuto (2026-12-13)

1. SDK (AAR) se do repa necommituje, dodá se až při buildu.
2. Vestavěná tiskárna se vybere sama; tiskne se jen tlačítkem.
3. Vlastní účtenku SwitchioPay na terminálu později vypne Switchio — mimo tento plán.
4. Produkční distribuce přes Switchio Store; k vývoji je debug N92 přes USB.
5. PAX A920Pro teď ne, dodá se později. Názvy v kódu nechat obecné jen tam, kde to nic
   nestojí (`isBuiltInPrinterAvailable`), žádná abstrakce pro PAX dopředu.

## Zbývá dodat

- Odkud CI AAR stáhne (URL/artefakt + jak se autorizuje) a jeho sha256.
