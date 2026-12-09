import { appLabels, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")

/** A payment by bank transfer from the keypad, the QR code and its confirmation. */
export const prvniPlatba: HelpGuide = {
  category: "start",
  updated: "2026-12-09",
  related: ["prvni-spusteni", "vraceni-penez"],
  content: {
    cs: {
      title: "První platba QR kódem",
      description:
        "Zadáte částku, zákazník naskenuje QR kód v aplikaci své banky a peníze jdou přímo na váš účet. Jak platbu přijmout a jak poznat, že je zaplaceno.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                `Zkontrolujte, že je v ${cs("nav.settings")} zapnutá platební metoda ${cs("settings.paymentAccounts.method.iban")}.`,
                `Zadejte částku a klepněte na ${cs("home.pay")}.`,
                "Zákazník naskenuje QR kód v aplikaci své banky a převod odešle.",
                "Peníze jdou přímo na váš bankovní účet, bez prostředníka.",
                `Když převod dorazí, klepněte na ${cs("paymentWait.ibanPaid.action")}. S propojenou Fio bankou nebo MONETA Money Bank se platba označí jako zaplacená sama.`,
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
                "Dokončené [první spuštění](prvni-spusteni).",
                "Číslo vašeho bankovního účtu, pokud jste ho při prvním spuštění nezadali.",
                "Zákazníka, jehož bankovní aplikace umí QR platby.",
              ],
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
                  text: `Zkontrolujte, že je zapnutý ${cs("settings.paymentAccounts.method.iban")}. Otevřete ${cs("nav.settings")} › ${cs("settings.paymentAccounts.title")}. Pokud jste bankovní účet zadali při prvním spuštění, přepínač u ${cs("settings.paymentAccounts.method.iban")} už je zapnutý. Pokud ne, je řádek šedý s poznámkou ${cs("settings.paymentAccounts.status.missingIban")}: klepněte na něj a vyplňte ${cs("settings.fiatBankAccount.iban.label")}. Metoda se tím zapne sama. Je-li účet vyplněný, ale přepínač vypnutý, zapněte ho.`,
                },
                {
                  text: `Na hlavní obrazovce zadejte částku a klepněte na ${cs("home.pay")}.`,
                  shot: {
                    name: "home",
                    alt: "Hlavní obrazovka se zadanou částkou",
                  },
                },
                {
                  text: `Pokud máte zapnuté spropitné, objeví se otázka ${cs("paymentTip.title")} Zákazník vybere výši spropitného, nebo klepněte na ${cs("paymentTip.none")}.`,
                },
                {
                  text: `Na kartě ${cs("paymentWait.method.iban")} se ukáže QR kód s částkou a vaším účtem. Zákazník ho naskenuje v aplikaci své banky a převod odešle. Údaje k ručnímu zadání najdete pod ${cs("paymentWait.ibanDetails.more")}.`,
                  shot: {
                    name: "payment",
                    alt: "Platba s QR kódem na kartě Převod",
                  },
                },
                {
                  text: `Když převod dorazí, klepněte na ${cs("paymentWait.ibanPaid.action")}. Aplikace ukáže ${cs("paymentWait.paid")}.`,
                  shot: {
                    name: "paid",
                    alt: "Potvrzení přijaté platby",
                  },
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `Platí-li zákazník hotově, přepněte na kartu ${cs("paymentWait.method.cash")} a klepněte na ${cs("paymentWait.cashPaid.action")}.`,
            },
          ],
        },
        {
          id: "jak-poznat-ze-je-zaplaceno",
          title: "Jak poznat, že je zaplaceno",
          blocks: [
            {
              kind: "paragraph",
              text: "Okamžitá platba dorazí během pár vteřin, běžný převod může trvat i do dalšího pracovního dne. Jistotu dává příchozí platba na vašem účtu, ne obrazovka v telefonu zákazníka.",
            },
            {
              kind: "paragraph",
              text: `Pokud aplikaci propojíte s [Fio bankou](fio-banka) nebo [MONETA Money Bank](moneta-money-bank), uvidíte při čekání ${cs("paymentWait.bankWatch.waiting")} a platba se označí jako zaplacená sama, jakmile ji banka ohlásí.`,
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
                  question: "Kam peníze přijdou?",
                  answer: `Přímo na bankovní účet zadaný u platební metody ${cs("settings.paymentAccounts.method.iban")}. Aplikace je nedrží ani nepřeposílá.`,
                },
                {
                  question: "Musí mít zákazník účet ve stejné bance?",
                  answer:
                    "Ne. QR platba funguje mezi bankami, stačí, aby ji zákazníkova bankovní aplikace uměla.",
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Prvá platba QR kódom",
      description:
        "Zadáte sumu, zákazník naskenuje QR kód v aplikácii svojej banky a peniaze idú priamo na váš účet. Ako platbu prijať a ako zistiť, že je zaplatené.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                `Skontrolujte, že je v ${sk("nav.settings")} zapnutá platobná metóda ${sk("settings.paymentAccounts.method.iban")}.`,
                `Zadajte sumu a ťuknite na ${sk("home.pay")}.`,
                "Zákazník naskenuje QR kód v aplikácii svojej banky a prevod odošle.",
                "Peniaze idú priamo na váš bankový účet, bez sprostredkovateľa.",
                `Keď prevod príde, ťuknite na ${sk("paymentWait.ibanPaid.action")}. S prepojenou Fio bankou alebo MONETA Money Bank sa platba označí ako zaplatená sama.`,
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
                "Dokončené [prvé spustenie](prvni-spusteni).",
                "Číslo vášho bankového účtu, ak ste ho pri prvom spustení nezadali.",
                "Zákazníka, ktorého bankovná aplikácia vie QR platby.",
              ],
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
                  text: `Skontrolujte, že je zapnutý ${sk("settings.paymentAccounts.method.iban")}. Otvorte ${sk("nav.settings")} › ${sk("settings.paymentAccounts.title")}. Ak ste bankový účet zadali pri prvom spustení, prepínač pri ${sk("settings.paymentAccounts.method.iban")} je už zapnutý. Ak nie, riadok je sivý s poznámkou ${sk("settings.paymentAccounts.status.missingIban")}: ťuknite naň a vyplňte ${sk("settings.fiatBankAccount.iban.label")}. Metóda sa tým zapne sama. Ak je účet vyplnený, ale prepínač vypnutý, zapnite ho.`,
                },
                {
                  text: `Na hlavnej obrazovke zadajte sumu a ťuknite na ${sk("home.pay")}.`,
                  shot: {
                    name: "home",
                    alt: "Hlavná obrazovka so zadanou sumou",
                  },
                },
                {
                  text: `Ak máte zapnuté prepitné, objaví sa otázka ${sk("paymentTip.title")} Zákazník vyberie výšku prepitného, alebo ťuknite na ${sk("paymentTip.none")}.`,
                },
                {
                  text: `Na karte ${sk("paymentWait.method.iban")} sa ukáže QR kód so sumou a vaším účtom. Zákazník ho naskenuje v aplikácii svojej banky a prevod odošle. Údaje na ručné zadanie nájdete pod ${sk("paymentWait.ibanDetails.more")}.`,
                  shot: {
                    name: "payment",
                    alt: "Platba s QR kódom na karte Prevod",
                  },
                },
                {
                  text: `Keď prevod príde, ťuknite na ${sk("paymentWait.ibanPaid.action")}. Aplikácia ukáže ${sk("paymentWait.paid")}.`,
                  shot: {
                    name: "paid",
                    alt: "Potvrdenie prijatej platby",
                  },
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `Ak zákazník platí v hotovosti, prepnite na kartu ${sk("paymentWait.method.cash")} a ťuknite na ${sk("paymentWait.cashPaid.action")}.`,
            },
          ],
        },
        {
          id: "jak-poznat-ze-je-zaplaceno",
          title: "Ako zistiť, že je zaplatené",
          blocks: [
            {
              kind: "paragraph",
              text: "Okamžitá platba príde v priebehu pár sekúnd, bežný prevod môže trvať aj do ďalšieho pracovného dňa. Istotu dáva prichádzajúca platba na vašom účte, nie obrazovka v telefóne zákazníka.",
            },
            {
              kind: "paragraph",
              text: `Ak aplikáciu prepojíte s [Fio bankou](fio-banka) alebo [MONETA Money Bank](moneta-money-bank), uvidíte pri čakaní ${sk("paymentWait.bankWatch.waiting")} a platba sa označí ako zaplatená sama, hneď ako ju banka ohlási.`,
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
                  question: "Kam peniaze prídu?",
                  answer: `Priamo na bankový účet zadaný pri platobnej metóde ${sk("settings.paymentAccounts.method.iban")}. Aplikácia ich nedrží ani nepreposiela.`,
                },
                {
                  question: "Musí mať zákazník účet v tej istej banke?",
                  answer:
                    "Nie. QR platba funguje medzi bankami, stačí, aby ju zákazníkova bankovná aplikácia vedela.",
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Your first QR code payment",
      description:
        "You type the amount, the customer scans the QR code in their banking app, and the money goes straight to your account. How to take the payment and how to tell it is paid.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                `Check that the ${en("settings.paymentAccounts.method.iban")} payment method is on in ${en("nav.settings")}.`,
                `Type the amount and tap ${en("home.pay")}.`,
                "The customer scans the QR code in their banking app and sends the transfer.",
                "The money goes straight to your bank account, with nobody in between.",
                `Once the transfer arrives, tap ${en("paymentWait.ibanPaid.action")}. With Fio banka or MONETA Money Bank connected, the payment is marked paid by itself.`,
              ],
            },
          ],
        },
        {
          id: "co-budete-potrebovat",
          title: "What you need",
          blocks: [
            {
              kind: "list",
              items: [
                "[The first start](prvni-spusteni) done.",
                "Your bank account number, if you did not enter it on the first start.",
                "A customer whose banking app reads QR payments.",
              ],
            },
          ],
        },
        {
          id: "postup",
          title: "Step by step",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Check that ${en("settings.paymentAccounts.method.iban")} is on. Open ${en("nav.settings")} › ${en("settings.paymentAccounts.title")}. If you entered your bank account on the first start, the switch next to ${en("settings.paymentAccounts.method.iban")} is already on. If not, the row is greyed out with the note ${en("settings.paymentAccounts.status.missingIban")}: tap it and fill in ${en("settings.fiatBankAccount.iban.label")}. That turns the method on by itself. If the account is filled in but the switch is off, turn it on.`,
                },
                {
                  text: `On the main screen, type the amount and tap ${en("home.pay")}.`,
                  shot: {
                    name: "home",
                    alt: "The main screen with an amount typed in",
                  },
                },
                {
                  text: `If tips are on, the app asks ${en("paymentTip.title")} The customer picks a tip, or tap ${en("paymentTip.none")}.`,
                },
                {
                  text: `The ${en("paymentWait.method.iban")} tab shows a QR code with the amount and your account. The customer scans it in their banking app and sends the transfer. The details for typing it in by hand are under ${en("paymentWait.ibanDetails.more")}.`,
                  shot: {
                    name: "payment",
                    alt: "A payment with its QR code on the Transfer tab",
                  },
                },
                {
                  text: `Once the transfer arrives, tap ${en("paymentWait.ibanPaid.action")}. The app shows ${en("paymentWait.paid")}.`,
                  shot: {
                    name: "paid",
                    alt: "The payment received",
                  },
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `If the customer pays in cash, switch to the ${en("paymentWait.method.cash")} tab and tap ${en("paymentWait.cashPaid.action")}.`,
            },
          ],
        },
        {
          id: "jak-poznat-ze-je-zaplaceno",
          title: "How to tell it is paid",
          blocks: [
            {
              kind: "paragraph",
              text: "An instant payment arrives within seconds; an ordinary transfer can take until the next working day. The payment arriving in your account is what counts, not the screen of the customer's phone.",
            },
            {
              kind: "paragraph",
              text: `If you connect the app to [Fio banka](fio-banka) or [MONETA Money Bank](moneta-money-bank), you see ${en("paymentWait.bankWatch.waiting")} while you wait, and the payment is marked paid by itself as soon as the bank reports it.`,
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
                  question: "Where does the money go?",
                  answer: `Straight to the bank account set up under the ${en("settings.paymentAccounts.method.iban")} payment method. The app neither holds it nor passes it on.`,
                },
                {
                  question:
                    "Does the customer need an account at the same bank?",
                  answer:
                    "No. QR payments work between banks, as long as the customer's banking app reads them.",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
