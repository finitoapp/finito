import { appLabels, appTexts, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")
const csText = appTexts("cs")
const skText = appTexts("sk")
const enText = appTexts("en")

/** MONETA Money Bank's API token, so transfers to a MONETA account confirm their payments. */
export const monetaMoneyBank: HelpGuide = {
  category: "payments",
  updated: "2026-12-09",
  related: ["fio-banka", "prvni-platba"],
  content: {
    cs: {
      title: "Propojení s MONETA Money Bank",
      description:
        "S API tokenem z Internet Banky MONETA si {appName} sám hlídá příchozí převody a platby QR kódem označí jako zaplacené, zatímco zákazník čeká u pokladny.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                "V Internet Bance MONETA vytvořte API token s právy „Pasivní – pouze náhled“.",
                `Vložte ho v ${cs("nav.settings")} › ${cs("settings.paymentAccounts.title")} › ${cs("settings.paymentAccounts.method.iban")} › ${cs("settings.monetaPlugin.title")} a klepněte na ${cs("settings.monetaPlugin.connect.submit")}.`,
                "Během čekání na platbu se aplikace ptá banky každých pár vteřin, jinak jednou za pět minut.",
                "Platbu zaplatí jen převod, který banka už zaúčtovala.",
              ],
            },
          ],
        },
        {
          id: "co-budete-potrebovat",
          title: "Co budete potřebovat",
          blocks: [
            {
              kind: "list",
              items: [
                `Český účet u MONETA Money Bank (kód banky 0600) zadaný jako ${cs("settings.paymentAccounts.method.iban")}.`,
                "Přístup do Internet Banky MONETA.",
                "Aplikaci pro Android, nebo v prohlížeči povolenou proxy.",
                "PIN vlastníka, pokud máte zamykání zapnuté.",
              ],
            },
          ],
        },
        {
          id: "token-v-bance",
          title: "Token v bance",
          blocks: [
            {
              kind: "paragraph",
              text: "Token vytvoříte v Internet Bance MONETA v Nastavení › Správa API tokenů, s právy „Pasivní – pouze náhled“. S takovým tokenem aplikace pohyby na účtu jen čte. Banka ho sama obnovuje, dokud se do Internet Banky přihlašujete.",
            },
          ],
        },
        {
          id: "postup",
          title: "Postup",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.paymentAccounts.title")} a klepněte na ${cs("settings.paymentAccounts.method.iban")}. V poli ${cs("settings.fiatBankAccount.iban.label")} musí být účet u MONETA Money Bank, například 123456789/0600.`,
                },
                {
                  text: `Klepněte na ${cs("settings.monetaPlugin.title")}. Řádek se ukáže jen u účtu s kódem banky 0600.`,
                },
                {
                  text: `Vložte token do pole ${cs("settings.monetaPlugin.token.label")} a klepněte na ${cs("settings.monetaPlugin.connect.submit")}. Aplikace si u banky ověří, že token vidí tento účet, a ukáže ${cs("settings.monetaPlugin.connect.saved")}`,
                },
                {
                  text: `Pod ${cs("settings.monetaPlugin.settings.title")} nechte zapnuté ${cs("settings.monetaPlugin.active.label")}. Je zapnuté samo a od té chvíle aplikace platby, na které převod sedí, označí jako zaplacené.`,
                  shot: {
                    name: "moneta",
                    alt: "Obrazovka MONETA Plugin s připojeným účtem a nastavením synchronizace",
                  },
                },
              ],
            },
          ],
        },
        {
          id: "jak-to-funguje",
          title: "Jak to funguje",
          blocks: [
            {
              kind: "paragraph",
              text: `Na obrazovce čekající platby se aplikace ptá banky každé čtyři vteřiny a ukazuje ${cs("paymentWait.monetaWatch.watching")} Takhle hlídá deset minut od vytvoření platby. Pak ukáže ${cs("paymentWait.bankWatch.waiting")} a převod dožene kontrola na pozadí.`,
            },
            {
              kind: "paragraph",
              text: `Na pozadí se aplikace ptá jednou za ${cs("settings.monetaPlugin.interval.label")}, výchozích 300, tedy pět minut, a nejméně 60. Kontroly běží, dokud je aplikace otevřená na některém zařízení.`,
            },
            {
              kind: "paragraph",
              text: "Převod zaplatí platbu, když je příchozí, banka ho už zaúčtovala a sedí účet, variabilní i specifický symbol a přesná částka v měně účtu. QR kód oba symboly nese, takže stačí, když je zákazník v bankovní aplikaci nezmění. Převod, který banka teprve zpracovává, se nepočítá; běžný převod z jiné banky se může zaúčtovat až za několik hodin.",
            },
            {
              kind: "paragraph",
              text: `Napoprvé se načtou pohyby za poslední dva měsíce. Starší načtete, když posunete ${cs("settings.monetaPlugin.lastSyncedDate.label")} dozadu, nejvýš o dva roky: starší pohyby banka bez silného ověření nevydá.`,
            },
          ],
        },
        {
          id: "denni-limit",
          title: "Denní limit dotazů",
          blocks: [
            {
              kind: "paragraph",
              text: "MONETA dovolí s jedním tokenem 5 000 dotazů denně pro všechna zařízení dohromady. Zařízení s kontrolou jednou za pět minut jich spotřebuje 288 denně, jedna čekající platba nejvýš 150. Kratší interval než 300 sekund ukáže v nastavení, kolik dotazů denně zařízení spotřebuje.",
            },
            {
              kind: "paragraph",
              text: `Když dotazy dojdou, obrazovka platby ukáže „${csText("paymentWait.monetaWatch.rateLimited")}“ Převod pak potvrďte tlačítkem ${cs("paymentWait.ibanPaid.action")}. Druhý den limit začíná znovu.`,
            },
          ],
        },
        {
          id: "v-prohlizeci",
          title: "V prohlížeči",
          blocks: [
            {
              kind: "paragraph",
              text: `Aplikace pro Android se ptá banky napřímo. Prohlížeči MONETA přímý dotaz nedovolí, proto obrazovka ukáže ${cs("settings.monetaPlugin.nativeRuntimeWarning.title")} a tlačítko ${cs("settings.monetaPlugin.connect.submit")} nejde použít. Na takovém zařízení zapněte ${cs("settings.privacy.serviceProxy.title")} v ${cs("nav.settings")} › ${cs("settings.about.title")} › ${cs("settings.about.privacy.title")}. Proxy nic neukládá a souhlas platí jen pro to jedno zařízení.`,
            },
            {
              kind: "paragraph",
              text: "Proxy zapínat nemusíte, když token připojíte v aplikaci pro Android: potvrzené platby se přenesou na všechna zařízení.",
            },
          ],
        },
        {
          id: "kdyz-neco-nejde",
          title: "Když něco nejde",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: `„${csText("settings.monetaPlugin.connect.error.unauthorized")}“`,
                  answer:
                    "Token zkopírujte znovu, celý. Pokud jste ho v Internet Bance zrušili, vytvořte nový.",
                },
                {
                  question: "„Token funguje, ale nevidí účet…“",
                  answer: `Token patří k jinému účtu, než je zadaný pod ${cs("settings.paymentAccounts.method.iban")}. Vytvořte token pro účet, na který přijímáte platby.`,
                },
                {
                  question: `„${csText("settings.monetaPlugin.connect.error.rateLimited")}“`,
                  answer:
                    "Token spotřeboval denní limit dotazů. Připojte ho zítra.",
                },
                {
                  question: `„${csText("paymentWait.monetaWatch.unauthorized")}“`,
                  answer: `Token už neplatí. Klepněte na ${cs("paymentWait.monetaWatch.openSettings")} a připojte nový. Tuto platbu potvrďte ručně tlačítkem ${cs("paymentWait.ibanPaid.action")}.`,
                },
                {
                  question: `Chybí řádek ${cs("settings.monetaPlugin.title")}`,
                  answer:
                    "Řádek se ukáže jen u českého účtu s kódem banky 0600. Zkontrolujte číslo účtu pod Bankovní převod.",
                },
                {
                  question: "Proč je platba přeplacená?",
                  answer:
                    "Platbu jste potvrdili ručně a pak banka zaúčtovala i převod se stejnými symboly a částkou. Aplikace ho přiřadí k téže platbě, takže je zaplacená dvakrát. Rozdíl vyřešte se zákazníkem.",
                },
              ],
            },
          ],
        },
        {
          id: "odpojeni",
          title: "Odpojení",
          blocks: [
            {
              kind: "paragraph",
              text: `Na obrazovce ${cs("settings.monetaPlugin.title")} klepněte na ${cs("settings.monetaPlugin.disconnect.action")} a potvrďte. Aplikace přestane token používat na všech zařízeních, už potvrzené platby zůstanou, jak jsou. Token zůstane v šifrované historii synchronizace, proto ho zrušte i v Internet Bance MONETA.`,
            },
          ],
        },
        {
          id: "caste-otazky",
          title: "Časté otázky",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: "Může aplikace s tokenem posílat peníze?",
                  answer:
                    "Ne. Token s právy „Pasivní – pouze náhled“ dovolí pohyby jen číst.",
                },
                {
                  question: "Musím token vložit na každém zařízení?",
                  answer:
                    "Ne. Připojený token se přenese na všechna zařízení účtu a každé z nich se banky ptá samo, ze společného denního limitu.",
                },
                {
                  question: "Funguje to se slovenským účtem?",
                  answer:
                    "Ne. Propojení umí jen český účet u MONETA Money Bank s kódem banky 0600.",
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Prepojenie s MONETA Money Bank",
      description:
        "S API tokenom z Internet Banky MONETA si {appName} sám stráži prichádzajúce prevody a platby QR kódom označí ako zaplatené, kým zákazník čaká pri pokladnici.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                "V Internet Banke MONETA vytvorte API token s právami „Pasivní – pouze náhled“.",
                `Vložte ho v ${sk("nav.settings")} › ${sk("settings.paymentAccounts.title")} › ${sk("settings.paymentAccounts.method.iban")} › ${sk("settings.monetaPlugin.title")} a ťuknite na ${sk("settings.monetaPlugin.connect.submit")}.`,
                "Počas čakania na platbu sa aplikácia pýta banky každých pár sekúnd, inak raz za päť minút.",
                "Platbu zaplatí len prevod, ktorý banka už zaúčtovala.",
              ],
            },
          ],
        },
        {
          id: "co-budete-potrebovat",
          title: "Čo budete potrebovať",
          blocks: [
            {
              kind: "list",
              items: [
                `Český účet v MONETA Money Bank (kód banky 0600) zadaný ako ${sk("settings.paymentAccounts.method.iban")}.`,
                "Prístup do Internet Banky MONETA.",
                "Aplikáciu pre Android, alebo v prehliadači povolené proxy.",
                "PIN vlastníka, ak máte zamykanie zapnuté.",
              ],
            },
          ],
        },
        {
          id: "token-v-bance",
          title: "Token v banke",
          blocks: [
            {
              kind: "paragraph",
              text: "Token vytvoríte v Internet Banke MONETA v Nastavení › Správa API tokenů, s právami „Pasivní – pouze náhled“. S takým tokenom aplikácia pohyby na účte len číta. Banka ho sama obnovuje, kým sa do Internet Banky prihlasujete.",
            },
          ],
        },
        {
          id: "postup",
          title: "Postup",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.paymentAccounts.title")} a ťuknite na ${sk("settings.paymentAccounts.method.iban")}. V poli ${sk("settings.fiatBankAccount.iban.label")} musí byť účet v MONETA Money Bank, napríklad 123456789/0600.`,
                },
                {
                  text: `Ťuknite na ${sk("settings.monetaPlugin.title")}. Riadok sa ukáže len pri účte s kódom banky 0600.`,
                },
                {
                  text: `Vložte token do poľa ${sk("settings.monetaPlugin.token.label")} a ťuknite na ${sk("settings.monetaPlugin.connect.submit")}. Aplikácia si v banke overí, že token vidí tento účet, a ukáže ${sk("settings.monetaPlugin.connect.saved")}`,
                },
                {
                  text: `Pod ${sk("settings.monetaPlugin.settings.title")} nechajte zapnuté ${sk("settings.monetaPlugin.active.label")}. Je zapnuté samo a odvtedy aplikácia platby, na ktoré prevod sedí, označí ako zaplatené.`,
                  shot: {
                    name: "moneta",
                    alt: "Obrazovka MONETA Plugin s pripojeným účtom a nastaveniami synchronizácie",
                  },
                },
              ],
            },
          ],
        },
        {
          id: "jak-to-funguje",
          title: "Ako to funguje",
          blocks: [
            {
              kind: "paragraph",
              text: `Na obrazovke čakajúcej platby sa aplikácia pýta banky každé štyri sekundy a ukazuje ${sk("paymentWait.monetaWatch.watching")} Takto stráži desať minút od vytvorenia platby. Potom ukáže ${sk("paymentWait.bankWatch.waiting")} a prevod dobehne kontrola na pozadí.`,
            },
            {
              kind: "paragraph",
              text: `Na pozadí sa aplikácia pýta raz za ${sk("settings.monetaPlugin.interval.label")}, predvolených 300, teda päť minút, a najmenej 60. Kontroly bežia, kým je aplikácia otvorená na niektorom zariadení.`,
            },
            {
              kind: "paragraph",
              text: "Prevod zaplatí platbu, keď je prichádzajúci, banka ho už zaúčtovala a sedí účet, variabilný aj špecifický symbol a presná suma v mene účtu. QR kód nesie oba symboly, takže stačí, keď ich zákazník v bankovej aplikácii nezmení. Prevod, ktorý banka ešte spracúva, sa nepočíta; bežný prevod z inej banky sa môže zaúčtovať až o niekoľko hodín.",
            },
            {
              kind: "paragraph",
              text: `Prvýkrát sa načítajú pohyby za posledné dva mesiace. Staršie načítate, keď posuniete ${sk("settings.monetaPlugin.lastSyncedDate.label")} dozadu, najviac o dva roky: staršie pohyby banka bez silného overenia nevydá.`,
            },
          ],
        },
        {
          id: "denni-limit",
          title: "Denný limit dopytov",
          blocks: [
            {
              kind: "paragraph",
              text: "MONETA dovolí s jedným tokenom 5 000 dopytov denne pre všetky zariadenia dohromady. Zariadenie s kontrolou raz za päť minút ich spotrebuje 288 denne, jedna čakajúca platba najviac 150. Kratší interval ako 300 sekúnd ukáže v nastaveniach, koľko dopytov denne zariadenie spotrebuje.",
            },
            {
              kind: "paragraph",
              text: `Keď dopyty dôjdu, obrazovka platby ukáže „${skText("paymentWait.monetaWatch.rateLimited")}“ Prevod potom potvrďte tlačidlom ${sk("paymentWait.ibanPaid.action")}. Na druhý deň limit začína znova.`,
            },
          ],
        },
        {
          id: "v-prohlizeci",
          title: "V prehliadači",
          blocks: [
            {
              kind: "paragraph",
              text: `Aplikácia pre Android sa pýta banky priamo. Prehliadaču MONETA priamy dopyt nedovolí, preto obrazovka ukáže ${sk("settings.monetaPlugin.nativeRuntimeWarning.title")} a tlačidlo ${sk("settings.monetaPlugin.connect.submit")} nejde použiť. Na takom zariadení zapnite ${sk("settings.privacy.serviceProxy.title")} v ${sk("nav.settings")} › ${sk("settings.about.title")} › ${sk("settings.about.privacy.title")}. Proxy nič neukladá a súhlas platí len pre to jedno zariadenie.`,
            },
            {
              kind: "paragraph",
              text: "Proxy zapínať nemusíte, keď token pripojíte v aplikácii pre Android: potvrdené platby sa prenesú na všetky zariadenia.",
            },
          ],
        },
        {
          id: "kdyz-neco-nejde",
          title: "Keď niečo nejde",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: `„${skText("settings.monetaPlugin.connect.error.unauthorized")}“`,
                  answer:
                    "Token skopírujte znova, celý. Ak ste ho v Internet Banke zrušili, vytvorte nový.",
                },
                {
                  question: "„Token funguje, ale nevidí účet…“",
                  answer: `Token patrí k inému účtu, než je zadaný pod ${sk("settings.paymentAccounts.method.iban")}. Vytvorte token pre účet, na ktorý prijímate platby.`,
                },
                {
                  question: `„${skText("settings.monetaPlugin.connect.error.rateLimited")}“`,
                  answer:
                    "Token spotreboval denný limit dopytov. Pripojte ho zajtra.",
                },
                {
                  question: `„${skText("paymentWait.monetaWatch.unauthorized")}“`,
                  answer: `Token už neplatí. Ťuknite na ${sk("paymentWait.monetaWatch.openSettings")} a pripojte nový. Túto platbu potvrďte ručne tlačidlom ${sk("paymentWait.ibanPaid.action")}.`,
                },
                {
                  question: `Chýba riadok ${sk("settings.monetaPlugin.title")}`,
                  answer:
                    "Riadok sa ukáže len pri českom účte s kódom banky 0600. Skontrolujte číslo účtu pod Bankový prevod.",
                },
                {
                  question: "Prečo je platba preplatená?",
                  answer:
                    "Platbu ste potvrdili ručne a potom banka zaúčtovala aj prevod s rovnakými symbolmi a sumou. Aplikácia ho priradí k tej istej platbe, takže je zaplatená dvakrát. Rozdiel vyriešte so zákazníkom.",
                },
              ],
            },
          ],
        },
        {
          id: "odpojeni",
          title: "Odpojenie",
          blocks: [
            {
              kind: "paragraph",
              text: `Na obrazovke ${sk("settings.monetaPlugin.title")} ťuknite na ${sk("settings.monetaPlugin.disconnect.action")} a potvrďte. Aplikácia prestane token používať na všetkých zariadeniach, už potvrdené platby zostanú, ako sú. Token zostane v šifrovanej histórii synchronizácie, preto ho zrušte aj v Internet Banke MONETA.`,
            },
          ],
        },
        {
          id: "caste-otazky",
          title: "Časté otázky",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: "Môže aplikácia s tokenom posielať peniaze?",
                  answer:
                    "Nie. Token s právami „Pasivní – pouze náhled“ dovolí pohyby len čítať.",
                },
                {
                  question: "Musím token vložiť na každom zariadení?",
                  answer:
                    "Nie. Pripojený token sa prenesie na všetky zariadenia účtu a každé z nich sa banky pýta samo, zo spoločného denného limitu.",
                },
                {
                  question: "Funguje to so slovenským účtom?",
                  answer:
                    "Nie. Prepojenie vie len český účet v MONETA Money Bank s kódom banky 0600.",
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Connecting MONETA Money Bank",
      description:
        "With an API token from MONETA's Internet Banka, {appName} watches incoming transfers itself and marks QR code payments paid while the customer waits at the counter.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                "Create an API token with the rights “Pasivní – pouze náhled” (passive, view only) in MONETA's Internet Banka.",
                `Paste it in ${en("nav.settings")} › ${en("settings.paymentAccounts.title")} › ${en("settings.paymentAccounts.method.iban")} › ${en("settings.monetaPlugin.title")} and tap ${en("settings.monetaPlugin.connect.submit")}.`,
                "While a payment waits, the app asks the bank every few seconds; otherwise once every five minutes.",
                "Only a transfer the bank has already booked pays a payment.",
              ],
            },
          ],
        },
        {
          id: "co-budete-potrebovat",
          title: "What you will need",
          blocks: [
            {
              kind: "list",
              items: [
                `A Czech MONETA Money Bank account (bank code 0600) set up as ${en("settings.paymentAccounts.method.iban")}.`,
                "Access to MONETA's Internet Banka.",
                "The Android app, or the proxy allowed in a browser.",
                "The owner's PIN, if locking is on.",
              ],
            },
          ],
        },
        {
          id: "token-v-bance",
          title: "The token in the bank",
          blocks: [
            {
              kind: "paragraph",
              text: "You create the token in MONETA's Internet Banka under Nastavení › Správa API tokenů, with the rights “Pasivní – pouze náhled”. With such a token the app can only read the account's transactions. The bank renews it by itself as long as you keep signing in to Internet Banka.",
            },
          ],
        },
        {
          id: "postup",
          title: "Steps",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.paymentAccounts.title")} and tap ${en("settings.paymentAccounts.method.iban")}. The ${en("settings.fiatBankAccount.iban.label")} field must hold a MONETA Money Bank account, such as 123456789/0600.`,
                },
                {
                  text: `Tap ${en("settings.monetaPlugin.title")}. The row shows only for an account with the bank code 0600.`,
                },
                {
                  text: `Paste the token into ${en("settings.monetaPlugin.token.label")} and tap ${en("settings.monetaPlugin.connect.submit")}. The app checks with the bank that the token sees this account and shows ${en("settings.monetaPlugin.connect.saved")}`,
                },
                {
                  text: `Under ${en("settings.monetaPlugin.settings.title")}, leave ${en("settings.monetaPlugin.active.label")} on. It is on by itself, and from then on the app marks the payments a transfer matches paid.`,
                  shot: {
                    name: "moneta",
                    alt: "The MONETA Plugin screen with the connected account and the sync settings",
                  },
                },
              ],
            },
          ],
        },
        {
          id: "jak-to-funguje",
          title: "How it works",
          blocks: [
            {
              kind: "paragraph",
              text: `On a waiting payment's screen the app asks the bank every four seconds and shows ${en("paymentWait.monetaWatch.watching")} It watches like this for ten minutes from when the payment was created. Then it shows ${en("paymentWait.bankWatch.waiting")}, and the background check catches up with the transfer.`,
            },
            {
              kind: "paragraph",
              text: `In the background the app asks once every ${en("settings.monetaPlugin.interval.label")}: 300 by default, which is five minutes, and at least 60. The checks run while the app is open on any device.`,
            },
            {
              kind: "paragraph",
              text: "A transfer pays a payment when it is incoming, the bank has booked it, and the account, the variable and the specific symbol and the exact amount in the account's currency all match. The QR code carries both symbols, so all it takes is that the customer does not change them in their banking app. A transfer the bank is still processing does not count; an ordinary transfer from another bank may be booked only hours later.",
            },
            {
              kind: "paragraph",
              text: `The first time, the last two months of transactions are read. Move the ${en("settings.monetaPlugin.lastSyncedDate.label")} back to read older ones, by two years at most: the bank does not release older transactions without strong authentication.`,
            },
          ],
        },
        {
          id: "denni-limit",
          title: "The daily request limit",
          blocks: [
            {
              kind: "paragraph",
              text: "MONETA allows 5,000 requests a day per token, for all devices together. A device checking every five minutes spends 288 a day, and one waiting payment at most 150. An interval shorter than 300 seconds shows in the settings how many requests a day the device will spend.",
            },
            {
              kind: "paragraph",
              text: `When the requests run out, the payment screen shows “${enText("paymentWait.monetaWatch.rateLimited")}” Then confirm the transfer with ${en("paymentWait.ibanPaid.action")}. The limit starts again the next day.`,
            },
          ],
        },
        {
          id: "v-prohlizeci",
          title: "In a browser",
          blocks: [
            {
              kind: "paragraph",
              text: `The Android app asks the bank directly. MONETA does not let a browser ask it directly, so the screen shows ${en("settings.monetaPlugin.nativeRuntimeWarning.title")} and ${en("settings.monetaPlugin.connect.submit")} cannot be used. On such a device, turn on ${en("settings.privacy.serviceProxy.title")} in ${en("nav.settings")} › ${en("settings.about.title")} › ${en("settings.about.privacy.title")}. The proxy stores nothing, and the consent applies to that one device only.`,
            },
            {
              kind: "paragraph",
              text: "You need no proxy when you connect the token in the Android app: confirmed payments reach every device.",
            },
          ],
        },
        {
          id: "kdyz-neco-nejde",
          title: "When something does not work",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: `“${enText("settings.monetaPlugin.connect.error.unauthorized")}”`,
                  answer:
                    "Copy the token again, all of it. If you revoked it in Internet Banka, create a new one.",
                },
                {
                  question:
                    "“The token works, but it does not see the account…”",
                  answer: `The token belongs to another account than the one under ${en("settings.paymentAccounts.method.iban")}. Create a token for the account you take payments to.`,
                },
                {
                  question: `“${enText("settings.monetaPlugin.connect.error.rateLimited")}”`,
                  answer:
                    "The token has spent its daily request limit. Connect it tomorrow.",
                },
                {
                  question: `“${enText("paymentWait.monetaWatch.unauthorized")}”`,
                  answer: `The token is no longer valid. Tap ${en("paymentWait.monetaWatch.openSettings")} and connect a new one. Confirm this payment by hand with ${en("paymentWait.ibanPaid.action")}.`,
                },
                {
                  question: `The ${en("settings.monetaPlugin.title")} row is missing`,
                  answer:
                    "The row shows only for a Czech account with the bank code 0600. Check the account number under Bank transfer.",
                },
                {
                  question: "Why is a payment overpaid?",
                  answer:
                    "You confirmed the payment by hand, and then the bank booked the transfer with the same symbols and amount too. The app assigns it to the same payment, so it is paid twice. Settle the difference with the customer.",
                },
              ],
            },
          ],
        },
        {
          id: "odpojeni",
          title: "Disconnecting",
          blocks: [
            {
              kind: "paragraph",
              text: `On the ${en("settings.monetaPlugin.title")} screen, tap ${en("settings.monetaPlugin.disconnect.action")} and confirm. The app stops using the token on every device; payments already confirmed stay as they are. The token stays in the encrypted sync history, so revoke it in MONETA's Internet Banka too.`,
            },
          ],
        },
        {
          id: "caste-otazky",
          title: "Frequently asked questions",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: "Can the app send money with the token?",
                  answer:
                    "No. A token with the rights “Pasivní – pouze náhled” only lets it read transactions.",
                },
                {
                  question: "Do I paste the token on every device?",
                  answer:
                    "No. The connected token reaches every device of the account, and each of them asks the bank on its own, from the shared daily limit.",
                },
                {
                  question: "Does it work with a Slovak account?",
                  answer:
                    "No. Only a Czech MONETA Money Bank account with the bank code 0600 can be connected.",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
