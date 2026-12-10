# Platba kartou přes Comgate REST API (Finito)

## Kontext

Karetní účet `cardSwitchio` dnes ovládá terminál výhradně přes ECR. ECR je Android intent do SwitchioPay **na stejném zařízení** (`apps/native-app/src/platform/switchio.ts`, `packages/core/src/switchio.ts`). Comgate pro tytéž terminály nabízí CloudPOS REST API (<https://apidoc.comgate.cz/en/api/rest-terminal/>, v2.0). Díky němu může platbu poslat na terminál jakékoli zařízení přes HTTP. Ve většině provozů Finito poběží na **jiném** zařízení než terminál, ale může běžet i přímo na něm.

Nejbližší vzor v kódu je Qerko terminál: HTTP, dotazování stavu a background job (`docs/qerko.md`, `payment-qerko-actions.ts`, `qerko-terminal-sync-job.ts`, `payment-wait-qerko-tab.tsx`).

### API

- **Base URL a přihlášení:** `https://payments.comgate.cz/v2.0/`. Basic auth `login:secret`, kde „Terminal ID“ je `login` a „Password“ je `secret`. Pracuje se jen s JSON.
- **Založení platby:** `POST terminalPayment.json` s tělem `{ price, tip?, curr, refId? }`.
  - `price` je celková částka **včetně** spropitného, v haléřích.
  - Odpověď je `{ code, message, transId }`.
  - Idempotency klíč neexistuje.
- **Stav platby:** `GET terminalPayment/transId/{transId}.json`.
  - `status` nabývá hodnot `PENDING`, `PAID`, `CANCELLED` a `AUTHORIZED`.
  - Dál vrací `cardNumber`, `cardValid`, `paymentErrorReason`, `reversed`, `amountRefunded` a `fee` (ten až druhý den).
- **Storno platby:** `DELETE terminalPayment/transId/{transId}.json` zruší celou platbu. Funguje jen pro `PAID` a jen do uzávěrky. Na `1500 "Unknown result, try again"` se ověří stav dotazem a podívá se na `reversed`.
- **Refund s kartou:** `POST terminalRefund.json` na částku, bez odkazu na původní platbu. Stav se dotazuje přes `GET terminalRefund/transId/{id}.json`.
- **Uzávěrka:** `POST terminalClosing.json` vrací `{ batchNumber, batchData[{ curr, debitsCount, debitsAmount, creditsCount, creditsAmount }] }`. Když neproběhne, vrátí HTTP 503 s `code` 1500 a jednou z hlášek `Terminal busy`, `Terminal not connected`, `Closing unfinished` nebo `Provider unavailable`.
- **Stav terminálu:** `GET terminal.json` vrací `ONLINE`, `OFFLINE`, `BUSY` nebo `UNKNOWN`.
- **Měny:** jen CZK a EUR.
- **Co API nemá:** webhooky, `authCode`, RRN, značku karty ani čas terminálu.

## Rozhodnutí od uživatele

- Comgate není samostatná platební metoda. Je to **protokol karetního účtu Switchio**, který se přepíná v jeho nastavení. Když se zvolí, je potřeba vyplnit „Terminal ID“ a „Password“.
- Platby se ukládají do stávajících struktur (`paymentCardSwitchio`, `refundCardSwitchio`, `cardSwitchioRefundAttempt`, `cardSwitchioClosure`). Doplňují se jen sloupce, které jsou opravdu potřeba.
- IP whitelist v Comgate umí wildcard, takže funguje i přes SIM a **proxy není potřeba**.
- **Jen nativní aplikace.** Comgate neposílá CORS, takže v PWA to nejde.
- Finito poběží většinou na jiném zařízení než terminál, výjimečně přímo na něm.

## Předpoklady (zatím nepotvrzené, nastavil jsem výchozí volby)

1. **Rozsah první verze:** platba, storno celé platby do uzávěrky a uzávěrka. Refund s přiložením karty (`terminalRefund`) přijde až ve verzi 2.
2. **Jen Finito.** Payky Comgate účet nepoužije. Musí ale poznat, že je zapnutý, a nespustit pro něj ECR (fáze 2).
3. **Jeden terminál na účet.** `comgateLogin` a `comgateSecret` se synchronizují mezi všemi zařízeními účtu. Výběr terminálu pro každé zařízení zvlášť (jako qerko/0001) se nedělá.
4. **Testovací přístup:** testovací terminál nebo simulátor Comgate (výsledek podle částky) bude k dispozici pro fázi 0.

## Datový model

### `accountCardSwitchio` (`modules/account/account.ts`)

| sloupec | typ | význam |
|---|---|---|
| `protocol` | `z.enum(["ecr", "comgate"]).nullable()` | `null` znamená `ecr`, takže staré řádky a starší aplikace dál fungují |
| `comgateLogin` | `NonEmptyString255Schema.nullable()` | „Terminal ID“ |
| `comgateSecret` | `NonEmptyString255Schema.nullable()` | „Password“. Synchronizuje se šifrovaně přes Evolu jako klíč Qerka a nikdy se neloguje |

Protokol `comgate` lze zvolit jen pro účet v CZK nebo EUR. Účet má jedno ID pro každou měnu (`createCardSwitchioAccountId(currency)`), takže změna měny dál vytváří nový účet. Přihlášení se musí přenést na nový účet.

### `paymentCardSwitchio` (`modules/payment/payment.ts`)

| sloupec | ECR | Comgate |
|---|---|---|
| `transactionId` | ID požadavku ECR | naše ID pokusu `${paymentId}-${ms}`, zapsané před `POST` |
| `unresolvedTransactionId` | nastaveno před spuštěním SwitchioPay | stejně: dokud je nastaveno, pokus běží nebo má neznámý výsledek |
| **+ `comgateTransId`** | `null` | `transId` od Comgate, platí pro **aktuální** pokus. Při zahájení pokusu se nuluje |
| **+ `failureReason`** | `null` | `paymentErrorReason` posledního neúspěšného pokusu, aby ho viděla všechna zařízení. Při dalším pokusu se nuluje |
| `maskedPan` | `pan` | `cardNumber` |
| `terminalId` | TID acquirera | `comgateLogin` v okamžiku platby |
| `deviceId` | telefon se SwitchioPay | zařízení, které platbu poslalo |
| `approvedAt` | ✓ | ✓ |
| `responseCode`, `authCode`, `sequenceNumber`, `cardLabel`, `terminalDateTime`, `refundId` | ✓ | `null` |

Stav Comgate pokusu se odvodí takto:

| `unresolvedTransactionId === transactionId` | `comgateTransId` | stav |
|---|---|---|
| ano | vyplněné | čeká se na terminál, dotazuje se stav |
| ano | `null` | odpověď na `POST` se ztratila, výsledek je neznámý (payment/0006) |
| ne | – | pokus je vyřízený |

**Protokol platby** se pozná podle `comgateTransId !== null`. Storno a uzávěrka se řídí platbou, ne aktuálním nastavením účtu (comgate/0002).

Neukládá se:
- `cardValid`: k ničemu ho nepotřebujeme a jsou to údaje o kartě.
- `fee`: je známý až další den a vyžadoval by vlastní synchronizaci. Přidá se, až ho bude chtít statistika.

### Storno: `cardSwitchioRefundAttempt` a `refundCardSwitchio` (`modules/refund/refund.ts`)

- `kind` zůstane `reversal`, stejný pojem jako u ECR (refund/0008).
- Nový sloupec `comgateTransId` (nullable) v `cardSwitchioRefundAttempt` obsahuje `transId` stornované platby.
- U `refundCardSwitchio` bude `transactionId` u Comgate `transId` platby. Comgate pro storno nevrací žádné vlastní ID.
- Comgate pokus smí vyřídit (`status`) **kterékoli** zařízení, protože odpověď se dá dotázat přes HTTP. U ECR to dál smí jen `deviceId`. `deviceId` se vyplní zařízením, které storno zahájilo.

### Uzávěrka: `cardSwitchioClosure` (`modules/card-switchio-closure/card-switchio-closure.ts`)

- Sloupce `shiftNumber`, `adjsCount` a `adjsAmount` budou **nullable**, protože Comgate je nevrací. Čtenáři (`card-closure-*-page.tsx` a dotazy) musí `null` umět zobrazit.
- Nový sloupec `terminalId` (nullable) obsahuje `comgateLogin`. Comgate terminál není zařízení, takže uzávěrky se pro účet s Comgate listují podle `accountId` a `terminalId`, ne podle `deviceId`.
- Z `batchData` se bere řádek v měně účtu. Ostatní měny se jen zalogují.
- ID se odvodí z `terminalId` a `batchNumber`, aby opakované zpracování téže odpovědi zapsalo jeden řádek.

## Rozhodnutí k zapsání (`docs/decisions/comgate/`)

- **0001** Comgate je protokol karetního účtu, ne vlastní druh účtu. Přihlášení se synchronizuje a funguje jen v nativním Finitu.
- **0002** Platba, její storno i uzávěrka se řídí protokolem, kterým platba prošla, ne aktuálním nastavením účtu.
- **0003** Ztracená odpověď na založení platby je neznámý výsledek. Další pokus jde jen po potvrzení obsluhy (navazuje na payment/0006 a payment/0025) a obsluha platbu ověří v portálu Comgate podle `refId`.
- **0004** Terminál, který před založením platby hlásí `OFFLINE` nebo `BUSY`, nic nezaúčtoval, takže to není neznámý výsledek (jako payment/0020).
- **0005** Stav pokusu zjišťuje kterékoli zařízení účtu. Pokus, který nikdo nesleduje, dorovná background job (jako qerko/0005).
- **0006** Celou platbu lze do uzávěrky stornovat. Po uzávěrce (Comgate vrátí 1400) Finito na kartu nevrací, dokud nebude hotový `terminalRefund`.
- **0007** Uzávěrka Comgate patří terminálu (loginu), ne zařízení.

Každé rozhodnutí má v sekci `## Enforced by` uvedené testy (`bun run check:decisions`).

## Fáze

### 0. Ověření se simulátorem

Stačí krátký skript v CLI (`apps/cli`), do repozitáře se nic nepřidává. Ověřit:
- Vrací `POST terminalPayment` odpověď hned, nebo čeká na kartu? Podle toho se nastaví timeout.
- Jaký je formát `transId` a `cardNumber`?
- Jaký HTTP status přijde při chybě (`code` ≠ 0)? Jen 200, nebo i 4xx?
- Co vrátí `PENDING` platba při timeoutu na terminálu?
- Je `DELETE` synchronní?
- Jak se chová `terminal.json`, když terminál právě platí?

Výsledky se zapíšou do tohoto plánu a do `docs/comgate.md`.

### 1. Klient: `packages/core/src/integrations/comgate/comgate-terminal-client.ts`

- Config dep `createComgateTerminalApiDep({ baseUrl? })`. Přihlášení dostane každé volání, stejně jako Qerko.
- Tasks `createTerminalPayment`, `getTerminalPayment`, `cancelTerminalPayment`, `getTerminalStatus` a `closeTerminal` nad `fetchAndValidateJson` se zod schématy a `defineError` chybami se `status` a `responseBody`.
- `code` ≠ 0 vrací typovanou chybu podle tabulky kódů. Síťová chyba nebo timeout vrací vlastní chybu „bez odpovědi“, protože u `POST` znamená neznámý výsledek.
- Do chyb ani logů nikdy nejde hlavička `Authorization`.
- `fake-comgate-terminal.ts` je fake pro testy, demo a e2e (jako `fake-cashu-mint.ts`). Výsledek řídí částka, stejně jako simulátor.
- Testy: `comgate-terminal-client.test.ts` s fake fetch.
- Base URL pro e2e (mock server) se přepisuje přes `createEnv` v `apps/native-app`.

### 2. Účet a nastavení

- **Core:**
  - Do `account.ts` přibudou sloupce.
  - V `account-actions.ts` přibudou `setCardSwitchioProtocol` (odmítne `comgate` pro měnu mimo CZK a EUR) a `setCardSwitchioComgateCredentials`.
  - `saveCardSwitchioAccount` při změně měny přenese protokol a přihlášení.
  - Testy.
- **Finito, `card-switchio-settings-page.tsx`:**
  - Přepínač protokolu (`OptionToggleGroup`, ECR / Comgate).
  - Při volbě Comgate se zobrazí karta se dvěma poli (heslo maskované, inline-edit) a tlačítkem „Ověřit spojení“, které zavolá `terminal.json` a ukáže `ONLINE`, `OFFLINE`, `BUSY` nebo chybu přihlášení.
  - Info karta o SwitchioPay se zobrazí jen u ECR.
  - Na PWA (`Platform.OS === "web"`) je Comgate volba vypnutá s vysvětlením.
- **Payky (web):**
  - Účet s `protocol === "comgate"` se v čekání na platbu, refundu a uzávěrce chová jako nedostupný, s hláškou „Platby kartou přes Comgate přijímá Finito“.
  - Payky nikdy nespustí ECR pro Comgate účet.
  - Nastavení zobrazí protokol jen pro čtení.
- i18n ve čtyřech jazycích (en, cs, sk, vi).
- `ui-parity-map` / `allowedDifferences`: web Comgate nastavení nemá.

### 3. Platba

- **Core, `modules/payment/payment-comgate-actions.ts`:**
  - **`payPaymentWithComgateCard({ paymentId, accountId, deviceId, retryUnresolved })`:**
    1. Ověří účet, měnu a platbu stejně jako `payPaymentWithSwitchioCard`, včetně kontroly nevyřízeného pokusu.
    2. Zavolá `getTerminalStatus`. Při `OFFLINE` nebo `BUSY` vrátí chybu „terminál nedostupný“ a nic nezapíše.
    3. Zapíše pokus: `transactionId`, `unresolvedTransactionId`, `comgateTransId: null`, `failureReason: null` a `deviceId`.
    4. Pošle `POST` s `price = payment.amount` (včetně spropitného), `tip`, `curr` a `refId` = variabilní symbol. Neúspěch zpracuje takto:
       - `code` ≠ 0: pokus se vyřídí jako neúspěšný.
       - Bez odpovědi: zůstane nevyřízený, výsledek je neznámý.
    5. Zapíše `comgateTransId`.
  - **`syncComgateCardPayment({ paymentId })`** je idempotentní a vždy se váže na pokus (`comgateTransId` i `unresolvedTransactionId` se musí shodovat s načteným řádkem):
    - `PAID`: zavolá `recordSwitchioApproval` (vyexportovat ze `payment-actions.ts`) s `maskedPan` a `terminalId`.
    - `CANCELLED`: vyřídí pokus a zapíše `failureReason`.
    - `PENDING` a `AUTHORIZED`: nemění nic.
  - Ruční potvrzení (`markPaymentPaidCard`, payment/0035) funguje beze změny.
  - Testy v `payment-comgate-actions.test.ts`: schválení, zamítnutí, ztracená odpověď, terminál offline, pozdní odpověď staršího pokusu a opakovaný `PAID`, který zapíše peníze jen jednou.
- **Finito, `payment-wait-page.tsx`:**
  - Pro `protocol === "comgate"` vykreslí `payment-wait-comgate-tab.tsx` podle vzoru `payment-wait-qerko-tab.tsx`. Ten při čekajícím pokusu dotazuje `syncComgateCardPayment` přes `useQuery` s `refetchInterval`.
  - Karta se zobrazí i bez SwitchioPay, protože se nezjišťuje `useIsSwitchioInstalled`.
  - `autoLaunch` platí stejně: `open` pošle platbu na terminál hned, jakmile se karta otevře (payment/0033).
  - Texty pro stavy: čeká na kartu na terminálu, zamítnuto s `failureReason`, terminál nedostupný a neznámý výsledek („Ověřte platbu v portálu Comgate“, potom potvrzený nový pokus nebo ruční potvrzení).
  - Tlačítko „Zeptat se terminálu“ se nezobrazuje, protože stav se dotazuje sám.
  - Rozpracovanou platbu API zrušit neumí, takže tlačítko Zrušit jen zavře obrazovku. Platbu zruší obsluha na terminálu a ta skončí jako `CANCELLED`.
- **Platba na stejném zařízení jako terminál:** po `POST` se SwitchioPay dostane do popředí samo, Finito jen dál dotazuje stav. Ověřit na zařízení (PAX nebo NEXGO).

### 4. Background job

- `packages/core/src/background-jobs/jobs/comgate-terminal-sync-job.ts` podle vzoru `qerko-terminal-sync-job.ts`:
  - Sleduje řádky s `comgateTransId` a nevyřízeným pokusem a dotazuje je s backoffem.
  - Index `paymentCardSwitchio_comgateTransId` v `payment.ts`.
- Nová skupina `comgateBackgroundJobs` v `background-jobs.ts`, kterou Finito připojí jen nativně (ne na PWA, kvůli CORS) a ne pro demo účet. Payky ji nepřipojí.
- Testy v `comgate-terminal-sync-job.test.ts`.

### 5. Storno celé platby

- Core, `refund-comgate-actions.ts`: `reverseComgateCardPayment`.
  - Vytvoří pokus (`kind: "reversal"`, `comgateTransId`) a zavolá `DELETE`. Výsledek:
    - `0`: zapíše `refund` a `refundCardSwitchio` (zboží a spropitné zvlášť, jako u ECR, refund/0011).
    - `1400`: `failed` (už po uzávěrce nebo nelze).
    - `1500` nebo bez odpovědi: `unknown`, rozhodne `getTerminalPayment().reversed`.
  - Dotažení `unknown` zvládne kterékoli zařízení, ručně i z jobu ve fázi 4.
- **Finito:**
  - `refund-page.tsx` a `use-payment-refund-state.ts`: pro Comgate platbu nabídnou jen storno celé platby.
  - Částečný refund na kartu se nenabízí. Zůstává hotovost nebo „mimo aplikaci“, dokud nebude hotová verze 2.
- Testy.

### 6. Uzávěrka

- Úprava schématu `cardSwitchioClosure` (viz výše) a `runComgateClosure` v `card-switchio-closure-actions.ts`.
- 503 s kódem 1500 se zobrazí podle hlášky a k tomu „zkuste později“. Automaticky se znovu neposílá.
- Finito: `card-closure-page.tsx` a `card-closure-detail-page.tsx` větví podle protokolu účtu a zobrazí `null` hodnoty `shift` a `adjs`.
- Testy.

### 7. Dokumentace a e2e

- `docs/comgate.md` (podle `docs/qerko.md`), rozhodnutí `comgate/0001`–`0007`, odkaz v `AGENTS.md` v seznamu integrací a v `docs/bill-payment-states.md` (dotazovaný pokus).
- Maestro flow `apps/native-app/e2e/flows/comgate/` proti mock serveru s fake Comgate: platba, zamítnutí, neznámý výsledek, storno a uzávěrka.
- `bun run check` po každé fázi.

## Verze 2 (mimo tento plán)

- `terminalRefund` (částečný refund s kartou) a jeho zrušení týž den.
- Víc terminálů na účet s výběrem terminálu pro každé zařízení.
- `fee` do statistik (synchronizace další den).
