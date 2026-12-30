import { appLabels, appTexts, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")
const csText = appTexts("cs")
const skText = appTexts("sk")
const enText = appTexts("en")

/** Fio banka's API token, so transfers to a Fio account confirm their payments. */
export const fioBanka: HelpGuide = {
  category: "payments",
  updated: "2026-12-30",
  related: ["transakce", "moneta-money-bank"],
  content: {
    cs: {
      title: "Propojení s Fio bankou",
      description:
        "S tokenem z internetového bankovnictví Fio si {appName} sám hlídá příchozí převody a platby QR kódem označí jako zaplacené, jakmile peníze dorazí.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                "V internetovém bankovnictví Fio vytvořte token jen pro sledování účtu.",
                `Vložte ho v ${cs("nav.settings")} › ${cs("settings.paymentAccounts.title")} › ${cs("settings.paymentAccounts.method.iban")} › ${cs("settings.fioPlugin.title")} a zapněte ${cs("settings.fioPlugin.active.label")}.`,
                "Každých 30 sekund se aplikace podívá na nové pohyby a převod, který sedí na platbu, ji zaplatí.",
                "V prohlížeči k tomu potřebujete povolit proxy, aplikace pro Android ji nepotřebuje.",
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
                `Účet u Fio banky zadaný jako ${cs("settings.paymentAccounts.method.iban")}.`,
                "Přístup do internetového bankovnictví Fio.",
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
              text: "Token je dlouhý kód, se kterým banka pustí aplikaci k výpisu pohybů na účtu. Vytvoříte ho v internetovém bankovnictví Fio v Nastavení › API pro účet, na který přijímáte platby. Zvolte oprávnění jen ke sledování účtu: aplikace pohyby jen čte, platby zadávat nepotřebuje.",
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
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.paymentAccounts.title")} a klepněte na ${cs("settings.paymentAccounts.method.iban")}. V poli ${cs("settings.fiatBankAccount.iban.label")} musí být účet u Fio banky, tedy s kódem banky 2010 (na Slovensku 8330).`,
                },
                {
                  text: `Klepněte na ${cs("settings.fioPlugin.title")}. Otevře se obrazovka s nastavením kontroly a s tokeny.`,
                },
                {
                  text: `Vložte token do pole ${cs("settings.fioPlugin.token.label")} a klepněte na ${cs("settings.fioPlugin.tokens.add.submit")}. Token se objeví v seznamu ${cs("settings.fioPlugin.tokens.title")}, zakrytý hvězdičkami.`,
                },
                {
                  text: `Zapněte ${cs("settings.fioPlugin.active.label")}. Od té chvíle aplikace kontroluje příchozí převody a platby, na které sedí, označí jako zaplacené.`,
                  shot: {
                    name: "fio",
                    alt: "Obrazovka Fio plugin se zapnutou kontrolou a uloženým tokenem",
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
              text: `Jednou za ${cs("settings.fioPlugin.interval.label")} (výchozích 30) se aplikace zeptá Fio banky na nové pohyby. Převod zaplatí platbu, když sedí účet, variabilní i specifický symbol a přesná částka ve stejné měně. QR kód oba symboly nese, takže stačí, když je zákazník v bankovní aplikaci nezmění.`,
            },
            {
              kind: "paragraph",
              text: `Při čekání na platbu ukazuje obrazovka pod ${cs("paymentWait.ibanDetails.more")} text ${cs("paymentWait.bankWatch.waiting")} a platba se označí jako zaplacená při nejbližší kontrole po tom, co převod Fio banka ohlásí. Kontroly běží, dokud je aplikace otevřená na některém zařízení. Každé zařízení kontroluje samo a výsledek uvidí všechna.`,
            },
            {
              kind: "paragraph",
              text: `Napoprvé se načtou pohyby za poslední dva měsíce. Pak se čte vždy od data ${cs("settings.fioPlugin.lastSyncedDate.label")}, zmenšeného o ${cs("settings.fioPlugin.syncLookbackDays.label")}. Starší pohyby načtete, když datum posunete dozadu. Všechny pohyby najdete v ${cs("settings.accountTransactions.title")} na obrazovce ${cs("settings.paymentAccounts.method.iban")}.`,
            },
            {
              kind: "note",
              tone: "tip",
              text: "Fio banka odpoví na dotaz s jedním tokenem nejvýš jednou za 30 sekund. Kratší interval nastavte, jen když přidáte další tokeny: aplikace je pak při dotazech střídá.",
            },
          ],
        },
        {
          id: "v-prohlizeci",
          title: "V prohlížeči",
          blocks: [
            {
              kind: "paragraph",
              text: `Aplikace pro Android se ptá Fio banky napřímo. Prohlížeči banka přímý dotaz nedovolí, proto obrazovka ukáže ${cs("settings.fioPlugin.nativeRuntimeWarning.title")} a přepínač nejde zapnout. Na takovém zařízení zapněte ${cs("settings.privacy.serviceProxy.title")} v ${cs("nav.settings")} › ${cs("settings.about.title")} › ${cs("settings.about.privacy.title")}. Proxy nic neukládá a souhlas platí jen pro to jedno zařízení.`,
            },
            {
              kind: "paragraph",
              text: "Proxy zapínat nemusíte, když kontrolu necháte na telefonu s aplikací pro Android: zaplacené platby se přenesou na všechna zařízení.",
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
                  question: "Platby se samy nepotvrzují",
                  answer: `Zkontrolujte, že je zapnuté ${cs("settings.fioPlugin.active.label")}, v seznamu ${cs("settings.fioPlugin.tokens.title")} je token a patří ke stejnému účtu jako bankovní převod, a že je aplikace na některém zařízení otevřená. Poslal-li zákazník víc a rozdíl vám nechává jako spropitné, potvrďte převod u platby tlačítkem ${cs("paymentWait.ibanReceived.action")}. Jiný převod se změněným symbolem nebo částkou přiřaďte k platbě podle návodu [Transakce a párování plateb](transakce).`,
                },
                {
                  question: `„${csText("settings.fioPlugin.notFioIbanShort")}“`,
                  answer: `Účet pod ${cs("settings.paymentAccounts.method.iban")} nemá kód Fio banky (2010, na Slovensku 8330), takže v něm plugin platby nenajde. Zadejte tam účet u Fio banky.`,
                },
                {
                  question: `„${csText("settings.fioPlugin.nativeRuntimeWarning.title")}“`,
                  answer:
                    "Máte aplikaci otevřenou v prohlížeči. Povolte proxy, jak popisuje část V prohlížeči, nebo nastavte kontrolu v aplikaci pro Android.",
                },
                {
                  question: "Proč je platba přeplacená?",
                  answer: `Přišly dva převody, nebo jste k platbě ručně přiřadili větší. Převod, který jste potvrdili ručně, se počítá jednou, i když pak dorazí z banky se stejným symbolem a částkou. Rozdíl vyřešte se zákazníkem.`,
                },
              ],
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
                    "Ne. Z banky jen čte výpis pohybů, a s tokenem jen pro sledování účtu by ani nic jiného nešlo.",
                },
                {
                  question: "Musím token vložit na každém zařízení?",
                  answer:
                    "Ne. Nastavení i tokeny se přenesou na všechna zařízení účtu. Proxy v prohlížeči se ale povoluje na každém zařízení zvlášť.",
                },
                {
                  question: "Co se stane s ostatními převody?",
                  answer: `Každý nový pohyb se zapíše do ${cs("settings.accountTransactions.title")}. Převod, který na žádnou platbu nesedí, tam jen zůstane.`,
                },
                {
                  question: "Jak kontrolu vypnu?",
                  answer: `Vypněte ${cs("settings.fioPlugin.active.label")}. Token odeberete v seznamu ${cs("settings.fioPlugin.tokens.title")} tlačítkem ${cs("settings.fioPlugin.tokens.remove")}; v bance ho pak zrušte také.`,
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Prepojenie s Fio bankou",
      description:
        "S tokenom z internetového bankovníctva Fio si {appName} sám stráži prichádzajúce prevody a platby QR kódom označí ako zaplatené, len čo peniaze prídu.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                "V internetovom bankovníctve Fio vytvorte token len na sledovanie účtu.",
                `Vložte ho v ${sk("nav.settings")} › ${sk("settings.paymentAccounts.title")} › ${sk("settings.paymentAccounts.method.iban")} › ${sk("settings.fioPlugin.title")} a zapnite ${sk("settings.fioPlugin.active.label")}.`,
                "Každých 30 sekúnd sa aplikácia pozrie na nové pohyby a prevod, ktorý sedí na platbu, ju zaplatí.",
                "V prehliadači na to potrebujete povoliť proxy, aplikácia pre Android ju nepotrebuje.",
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
                `Účet vo Fio banke zadaný ako ${sk("settings.paymentAccounts.method.iban")}.`,
                "Prístup do internetového bankovníctva Fio.",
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
              text: "Token je dlhý kód, s ktorým banka pustí aplikáciu k výpisu pohybov na účte. Vytvoríte ho v internetovom bankovníctve Fio v Nastaveniach › API pre účet, na ktorý prijímate platby. Zvoľte oprávnenie len na sledovanie účtu: aplikácia pohyby len číta, platby zadávať nepotrebuje.",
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
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.paymentAccounts.title")} a ťuknite na ${sk("settings.paymentAccounts.method.iban")}. V poli ${sk("settings.fiatBankAccount.iban.label")} musí byť účet vo Fio banke, teda s kódom banky 8330 (v Česku 2010).`,
                },
                {
                  text: `Ťuknite na ${sk("settings.fioPlugin.title")}. Otvorí sa obrazovka s nastavením kontroly a s tokenmi.`,
                },
                {
                  text: `Vložte token do poľa ${sk("settings.fioPlugin.token.label")} a ťuknite na ${sk("settings.fioPlugin.tokens.add.submit")}. Token sa objaví v zozname ${sk("settings.fioPlugin.tokens.title")}, zakrytý hviezdičkami.`,
                },
                {
                  text: `Zapnite ${sk("settings.fioPlugin.active.label")}. Odvtedy aplikácia kontroluje prichádzajúce prevody a platby, na ktoré sedia, označí ako zaplatené.`,
                  shot: {
                    name: "fio",
                    alt: "Obrazovka Fio plugin so zapnutou kontrolou a uloženým tokenom",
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
              text: `Raz za ${sk("settings.fioPlugin.interval.label")} (predvolených 30) sa aplikácia opýta Fio banky na nové pohyby. Prevod zaplatí platbu, keď sedí účet, variabilný aj špecifický symbol a presná suma v rovnakej mene. QR kód nesie oba symboly, takže stačí, keď ich zákazník v bankovej aplikácii nezmení.`,
            },
            {
              kind: "paragraph",
              text: `Pri čakaní na platbu ukazuje obrazovka pod ${sk("paymentWait.ibanDetails.more")} text ${sk("paymentWait.bankWatch.waiting")} a platba sa označí ako zaplatená pri najbližšej kontrole potom, čo prevod Fio banka ohlási. Kontroly bežia, kým je aplikácia otvorená na niektorom zariadení. Každé zariadenie kontroluje samo a výsledok uvidia všetky.`,
            },
            {
              kind: "paragraph",
              text: `Prvýkrát sa načítajú pohyby za posledné dva mesiace. Potom sa číta vždy od dátumu ${sk("settings.fioPlugin.lastSyncedDate.label")}, zmenšeného o ${sk("settings.fioPlugin.syncLookbackDays.label")}. Staršie pohyby načítate, keď dátum posuniete dozadu. Všetky pohyby nájdete v ${sk("settings.accountTransactions.title")} na obrazovke ${sk("settings.paymentAccounts.method.iban")}.`,
            },
            {
              kind: "note",
              tone: "tip",
              text: "Fio banka odpovie na dopyt s jedným tokenom najviac raz za 30 sekúnd. Kratší interval nastavte, len keď pridáte ďalšie tokeny: aplikácia ich potom pri dopytoch strieda.",
            },
          ],
        },
        {
          id: "v-prohlizeci",
          title: "V prehliadači",
          blocks: [
            {
              kind: "paragraph",
              text: `Aplikácia pre Android sa pýta Fio banky priamo. Prehliadaču banka priamy dopyt nedovolí, preto obrazovka ukáže ${sk("settings.fioPlugin.nativeRuntimeWarning.title")} a prepínač nejde zapnúť. Na takom zariadení zapnite ${sk("settings.privacy.serviceProxy.title")} v ${sk("nav.settings")} › ${sk("settings.about.title")} › ${sk("settings.about.privacy.title")}. Proxy nič neukladá a súhlas platí len pre to jedno zariadenie.`,
            },
            {
              kind: "paragraph",
              text: "Proxy zapínať nemusíte, keď kontrolu necháte na telefóne s aplikáciou pre Android: zaplatené platby sa prenesú na všetky zariadenia.",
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
                  question: "Platby sa samy nepotvrdzujú",
                  answer: `Skontrolujte, že je zapnuté ${sk("settings.fioPlugin.active.label")}, v zozname ${sk("settings.fioPlugin.tokens.title")} je token a patrí k rovnakému účtu ako bankový prevod, a že je aplikácia na niektorom zariadení otvorená. Ak zákazník poslal viac a rozdiel vám necháva ako prepitné, potvrďte prevod pri platbe tlačidlom ${sk("paymentWait.ibanReceived.action")}. Iný prevod so zmeneným symbolom alebo sumou priraďte k platbe podľa návodu [Transakcie a párovanie platieb](transakce).`,
                },
                {
                  question: `„${skText("settings.fioPlugin.notFioIbanShort")}“`,
                  answer: `Účet pod ${sk("settings.paymentAccounts.method.iban")} nemá kód Fio banky (8330, v Česku 2010), takže v ňom plugin platby nenájde. Zadajte tam účet vo Fio banke.`,
                },
                {
                  question: `„${skText("settings.fioPlugin.nativeRuntimeWarning.title")}“`,
                  answer:
                    "Máte aplikáciu otvorenú v prehliadači. Povoľte proxy, ako popisuje časť V prehliadači, alebo nastavte kontrolu v aplikácii pre Android.",
                },
                {
                  question: "Prečo je platba preplatená?",
                  answer:
                    "Prišli dva prevody, alebo ste k platbe ručne priradili väčší. Prevod, ktorý ste potvrdili ručne, sa počíta raz, aj keď potom dorazí z banky s rovnakým symbolom a sumou. Rozdiel vyriešte so zákazníkom.",
                },
              ],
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
                    "Nie. Z banky len číta výpis pohybov, a s tokenom len na sledovanie účtu by ani nič iné nešlo.",
                },
                {
                  question: "Musím token vložiť na každom zariadení?",
                  answer:
                    "Nie. Nastavenia aj tokeny sa prenesú na všetky zariadenia účtu. Proxy v prehliadači sa však povoľuje na každom zariadení zvlášť.",
                },
                {
                  question: "Čo sa stane s ostatnými prevodmi?",
                  answer: `Každý nový pohyb sa zapíše do ${sk("settings.accountTransactions.title")}. Prevod, ktorý na žiadnu platbu nesedí, tam len zostane.`,
                },
                {
                  question: "Ako kontrolu vypnem?",
                  answer: `Vypnite ${sk("settings.fioPlugin.active.label")}. Token odoberiete v zozname ${sk("settings.fioPlugin.tokens.title")} tlačidlom ${sk("settings.fioPlugin.tokens.remove")}; v banke ho potom zrušte tiež.`,
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Connecting Fio banka",
      description:
        "With a token from Fio's internet banking, {appName} watches incoming transfers itself and marks QR code payments paid as soon as the money arrives.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                "Create a token for watching the account only in Fio's internet banking.",
                `Paste it in ${en("nav.settings")} › ${en("settings.paymentAccounts.title")} › ${en("settings.paymentAccounts.method.iban")} › ${en("settings.fioPlugin.title")} and turn on ${en("settings.fioPlugin.active.label")}.`,
                "Every 30 seconds the app looks for new transactions, and a transfer that matches a payment pays it.",
                "In a browser you need to allow the proxy for that; the Android app does not need it.",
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
                `A Fio banka account set up as ${en("settings.paymentAccounts.method.iban")}.`,
                "Access to Fio's internet banking.",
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
              text: "A token is a long code the bank lets the app read the account's transactions with. You create it in Fio's internet banking under Nastavení › API, for the account you take payments to. Choose the right to watch the account only: the app only reads transactions and never needs to enter payments.",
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
                  text: `Open ${en("nav.settings")} › ${en("settings.paymentAccounts.title")} and tap ${en("settings.paymentAccounts.method.iban")}. The ${en("settings.fiatBankAccount.iban.label")} field must hold a Fio banka account, with the bank code 2010 (8330 in Slovakia).`,
                },
                {
                  text: `Tap ${en("settings.fioPlugin.title")}. The screen with the check's settings and the tokens opens.`,
                },
                {
                  text: `Paste the token into ${en("settings.fioPlugin.token.label")} and tap ${en("settings.fioPlugin.tokens.add.submit")}. The token appears under ${en("settings.fioPlugin.tokens.title")}, hidden behind asterisks.`,
                },
                {
                  text: `Turn on ${en("settings.fioPlugin.active.label")}. From then on the app checks incoming transfers and marks the payments they match paid.`,
                  shot: {
                    name: "fio",
                    alt: "The Fio Plugin screen with the check on and a token saved",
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
              text: `Once every ${en("settings.fioPlugin.interval.label")} (30 by default) the app asks Fio banka for new transactions. A transfer pays a payment when the account, the variable and the specific symbol and the exact amount in the same currency all match. The QR code carries both symbols, so all it takes is that the customer does not change them in their banking app.`,
            },
            {
              kind: "paragraph",
              text: `While a payment waits, its screen shows ${en("paymentWait.bankWatch.waiting")} under ${en("paymentWait.ibanDetails.more")}, and the payment is marked paid at the first check after Fio banka lists the transfer. The checks run while the app is open on any device. Each device checks on its own, and all of them see the result.`,
            },
            {
              kind: "paragraph",
              text: `The first time, the last two months of transactions are read. After that, each check reads from the ${en("settings.fioPlugin.lastSyncedDate.label")} less the ${en("settings.fioPlugin.syncLookbackDays.label")}. Move the date back to read older transactions. Every transaction is listed under ${en("settings.accountTransactions.title")} on the ${en("settings.paymentAccounts.method.iban")} screen.`,
            },
            {
              kind: "note",
              tone: "tip",
              text: "Fio banka answers a request with one token at most once every 30 seconds. Set a shorter interval only after adding more tokens: the app then takes turns with them.",
            },
          ],
        },
        {
          id: "v-prohlizeci",
          title: "In a browser",
          blocks: [
            {
              kind: "paragraph",
              text: `The Android app asks Fio banka directly. The bank does not let a browser ask it directly, so the screen shows ${en("settings.fioPlugin.nativeRuntimeWarning.title")} and the switch cannot be turned on. On such a device, turn on ${en("settings.privacy.serviceProxy.title")} in ${en("nav.settings")} › ${en("settings.about.title")} › ${en("settings.about.privacy.title")}. The proxy stores nothing, and the consent applies to that one device only.`,
            },
            {
              kind: "paragraph",
              text: "You need no proxy when you leave the check to a phone with the Android app: paid payments reach every device.",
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
                  question: "Payments are not confirmed by themselves",
                  answer: `Check that ${en("settings.fioPlugin.active.label")} is on, that ${en("settings.fioPlugin.tokens.title")} lists a token for the same account as the bank transfer, and that the app is open on some device. If the customer sent more and leaves you the difference as a tip, confirm the transfer on its payment with ${en("paymentWait.ibanReceived.action")}. Match any other transfer with a changed symbol or amount to its payment as [Transactions and matching payments](transakce) describes.`,
                },
                {
                  question: `“${enText("settings.fioPlugin.notFioIbanShort")}”`,
                  answer: `The account under ${en("settings.paymentAccounts.method.iban")} does not have Fio banka's bank code (2010, or 8330 in Slovakia), so the plugin will not find its payments. Enter a Fio banka account there.`,
                },
                {
                  question: `“${enText("settings.fioPlugin.nativeRuntimeWarning.title")}”`,
                  answer:
                    "You have the app open in a browser. Allow the proxy as In a browser describes, or set up the check in the Android app.",
                },
                {
                  question: "Why is a payment overpaid?",
                  answer:
                    "Two transfers arrived, or you matched a larger one by hand. A transfer you confirmed by hand counts once, even when the bank then lists it with the same symbol and amount. Settle the difference with the customer.",
                },
              ],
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
                    "No. It only reads the account statement from the bank, and a token for watching the account allows nothing else anyway.",
                },
                {
                  question: "Do I paste the token on every device?",
                  answer:
                    "No. The settings and the tokens reach every device of the account. The proxy in a browser, though, is allowed on each device separately.",
                },
                {
                  question: "What happens to other transfers?",
                  answer: `Every new transaction is recorded under ${en("settings.accountTransactions.title")}. A transfer that matches no payment simply stays there.`,
                },
                {
                  question: "How do I turn the check off?",
                  answer: `Turn off ${en("settings.fioPlugin.active.label")}. Remove the token under ${en("settings.fioPlugin.tokens.title")} with ${en("settings.fioPlugin.tokens.remove")}, then revoke it in the bank too.`,
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
