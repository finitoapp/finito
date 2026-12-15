import { appLabels, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")

/**
 * The numbering of documents and payments: a series per device code
 * (device/0001), format settings, collisions and payment numbers.
 */
export const cislovaniDokladu: HelpGuide = {
  category: "eet",
  updated: "2026-12-15",
  related: ["doklady", "vice-zarizeni"],
  content: {
    cs: {
      title: "Číslování dokladů",
      description:
        "Jak aplikace čísluje doklady a platby na každém zařízení, jak nastavit formát čísla dokladu a jak řešit shodu kódů.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                "Zařízení používají pro platby a doklady vlastní kódy A, B, C a další. Pokud si dvě zařízení zvolí stejný kód před synchronizací, mohou vydat stejné číslo.",
                "Zařízení dostane kód při první platbě nebo při vystavení prvního dokladu podle toho, co nastane dřív.",
                "Číslo dokladu je rok, kód zařízení a pořadí, třeba 2027-A-000042. Ve výchozím nastavení začíná každý rok od 1.",
                `Číslování najdete v ${cs("nav.settings")} › ${cs("settings.taxesGroup")} › ${cs("settings.receipts.title")} › ${cs("settings.documentNumbering.title")}.`,
              ],
            },
          ],
        },
        {
          id: "format",
          title: "Formát čísla dokladu",
          blocks: [
            {
              kind: "paragraph",
              text: "Formát platí pro všechna zařízení podniku. Nad formulářem vidíte ukázku čísla dokladu.",
            },
            {
              kind: "list",
              items: [
                `${cs("settings.documentNumbering.digits.label")}: kolik číslic má pořadí, od 1 do 12. Výchozích je 6.`,
                `${cs("settings.documentNumbering.year.label")}: ${cs("settings.documentNumbering.year.default.title")} (2027), nebo ${cs("settings.documentNumbering.year.short.title")} (27).`,
                `${cs("settings.documentNumbering.reset.label")}: ${cs("settings.documentNumbering.reset.yearly")} (2027-A-000001), ${cs("settings.documentNumbering.reset.monthly")} (202712-A-000001), ${cs("settings.documentNumbering.reset.daily")} (20271215-A-000001).`,
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Formát měňte k 1. lednu. Žádné číslo se nezopakuje ani po změně uprostřed roku, účetní ale uvidí novou řadu.",
            },
          ],
        },
        {
          id: "nahrada",
          title: "Nové zařízení místo starého",
          blocks: [
            {
              kind: "paragraph",
              text: "Zařízení obnovené ze zálohy nebo nově přidané je pro aplikaci nové a dostane nový kód. Každá nová instalace začíná vlastní řadu.",
            },
          ],
        },
        {
          id: "stejny-kod",
          title: "Dvě zařízení se stejným kódem",
          blocks: [
            {
              kind: "paragraph",
              text: `Když dvě zařízení dostanou kód ve stejné chvíli a ještě o sobě nevědí, číslují pod jedním kódem a mohla by dát jedno číslo dvakrát. Aplikace to ukáže upozorněním na úvodní obrazovce a v ${cs("settings.documentNumbering.title")}. Stiskněte ${cs("settings.documentNumbering.collision.takeNew")} a zařízení bude dál číslovat pod novým kódem.`,
            },
          ],
        },
        {
          id: "platby",
          title: "Čísla plateb",
          blocks: [
            {
              kind: "list",
              items: [
                "Každé zařízení čísluje platby každý den od 1. Číslo platby obsahuje datum, kód zařízení a pořadí, třeba 261215-A-17.",
                "Pořadí platby je variabilní symbol převodu, datum a kód zařízení jsou ve specifickém symbolu.",
                "Čísla plateb nemají žádné nastavení. Číslo dokladu je jiné než číslo platby, popisuje ho návod [Účtenky a daňové doklady](doklady).",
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
                  question: "Proč je v čísle dokladu písmeno?",
                  answer:
                    "Je to kód zařízení, které doklad vystavilo. Díky němu má každé zařízení vlastní řadu.",
                },
                {
                  question: "Posílá se číslo platby do EET?",
                  answer:
                    "Ne. Pro [evidenci tržeb](nastaveni-eet) má každá platba vlastní jedinečné označení, číslování na něj nemá vliv.",
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Číslovanie dokladov",
      description:
        "Ako aplikácia čísluje doklady a platby na každom zariadení, ako nastaviť formát čísla dokladu a ako riešiť zhodu kódov.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                "Zariadenia používajú pre platby a doklady vlastné kódy A, B, C a ďalšie. Ak si dve zariadenia zvolia rovnaký kód pred synchronizáciou, môžu vydať rovnaké číslo.",
                "Zariadenie dostane kód pri prvej platbe alebo pri vystavení prvého dokladu podľa toho, čo nastane skôr.",
                "Číslo dokladu je rok, kód zariadenia a poradie, napríklad 2027-A-000042. V predvolenom nastavení začína každý rok od 1.",
                `Číslovanie nájdete v ${sk("nav.settings")} › ${sk("settings.taxesGroup")} › ${sk("settings.receipts.title")} › ${sk("settings.documentNumbering.title")}.`,
              ],
            },
          ],
        },
        {
          id: "format",
          title: "Formát čísla dokladu",
          blocks: [
            {
              kind: "paragraph",
              text: "Formát platí pre všetky zariadenia podniku. Nad formulárom vidíte ukážku čísla dokladu.",
            },
            {
              kind: "list",
              items: [
                `${sk("settings.documentNumbering.digits.label")}: koľko číslic má poradie, od 1 do 12. Predvolených je 6.`,
                `${sk("settings.documentNumbering.year.label")}: ${sk("settings.documentNumbering.year.default.title")} (2027), alebo ${sk("settings.documentNumbering.year.short.title")} (27).`,
                `${sk("settings.documentNumbering.reset.label")}: ${sk("settings.documentNumbering.reset.yearly")} (2027-A-000001), ${sk("settings.documentNumbering.reset.monthly")} (202712-A-000001), ${sk("settings.documentNumbering.reset.daily")} (20271215-A-000001).`,
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Formát meňte k 1. januáru. Žiadne číslo sa nezopakuje ani po zmene uprostred roka, účtovník však uvidí nový rad.",
            },
          ],
        },
        {
          id: "nahrada",
          title: "Nové zariadenie namiesto starého",
          blocks: [
            {
              kind: "paragraph",
              text: "Zariadenie obnovené zo zálohy alebo novo pridané je pre aplikáciu nové a dostane nový kód. Každá nová inštalácia začína vlastný rad.",
            },
          ],
        },
        {
          id: "stejny-kod",
          title: "Dve zariadenia s rovnakým kódom",
          blocks: [
            {
              kind: "paragraph",
              text: `Keď dve zariadenia dostanú kód v rovnakej chvíli a ešte o sebe nevedia, číslujú pod jedným kódom a mohli by dať jedno číslo dvakrát. Aplikácia to ukáže upozornením na úvodnej obrazovke a v ${sk("settings.documentNumbering.title")}. Stlačte ${sk("settings.documentNumbering.collision.takeNew")} a zariadenie bude ďalej číslovať pod novým kódom.`,
            },
          ],
        },
        {
          id: "platby",
          title: "Čísla platieb",
          blocks: [
            {
              kind: "list",
              items: [
                "Každé zariadenie čísluje platby každý deň od 1. Číslo platby obsahuje dátum, kód zariadenia a poradie, napríklad 261215-A-17.",
                "Poradie platby je variabilný symbol prevodu, dátum a kód zariadenia sú v špecifickom symbole.",
                "Čísla platieb nemajú žiadne nastavenie. Číslo dokladu je iné ako číslo platby, opisuje ho návod [Účtenky a daňové doklady](doklady).",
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
                  question: "Prečo je v čísle dokladu písmeno?",
                  answer:
                    "Je to kód zariadenia, ktoré doklad vystavilo. Vďaka nemu má každé zariadenie vlastný rad.",
                },
                {
                  question: "Posiela sa číslo platby do EET?",
                  answer:
                    "Nie. Pre [evidenciu tržieb](nastaveni-eet) má každá platba vlastné jedinečné označenie, číslovanie naň nemá vplyv.",
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Document numbering",
      description:
        "How the app numbers documents and payments on each device, how to set the document number's format, and how to resolve a code collision.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                "Each device uses its own code for payments and documents, starting with A, B, C and so on. Two devices that choose the same code before syncing can issue duplicate numbers.",
                "A device gets its code when it creates its first payment or issues its first document, whichever comes first.",
                "A document number is the year, the device's code and a serial, such as 2027-A-000042. By default, numbering restarts at 1 each year.",
                `You find it in ${en("nav.settings")} › ${en("settings.taxesGroup")} › ${en("settings.receipts.title")} › ${en("settings.documentNumbering.title")}.`,
              ],
            },
          ],
        },
        {
          id: "format",
          title: "The document number's format",
          blocks: [
            {
              kind: "paragraph",
              text: "The format applies to all devices in your business. The form shows an example document number.",
            },
            {
              kind: "list",
              items: [
                `${en("settings.documentNumbering.digits.label")}: how many digits the serial has, from 1 to 12. The default is 6.`,
                `${en("settings.documentNumbering.year.label")}: ${en("settings.documentNumbering.year.default.title")} (2027) or ${en("settings.documentNumbering.year.short.title")} (27).`,
                `${en("settings.documentNumbering.reset.label")}: ${en("settings.documentNumbering.reset.yearly")} (2027-A-000001), ${en("settings.documentNumbering.reset.monthly")} (202712-A-000001), ${en("settings.documentNumbering.reset.daily")} (20271215-A-000001).`,
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Change the format on 1 January. No number repeats even after a change in the middle of a year, but your accountant sees a new series.",
            },
          ],
        },
        {
          id: "nahrada",
          title: "A new device in place of an old one",
          blocks: [
            {
              kind: "paragraph",
              text: "A device restored from a backup or newly added is a new device to the app and gets a new code. Each new installation starts its own series.",
            },
          ],
        },
        {
          id: "stejny-kod",
          title: "Two devices with one code",
          blocks: [
            {
              kind: "paragraph",
              text: `When two devices get a code at the same moment, before they know of each other, they number under one code and could give one number twice. The app shows a warning on the home screen and in ${en("settings.documentNumbering.title")}. Press ${en("settings.documentNumbering.collision.takeNew")} and the device numbers under a new code from then on.`,
            },
          ],
        },
        {
          id: "platby",
          title: "Payment numbers",
          blocks: [
            {
              kind: "list",
              items: [
                "Each device starts numbering payments from 1 every day. A payment number includes the date, device code and serial, for example 261215-A-17.",
                "A payment's serial is the transfer's variable symbol; the date and the device's code are in the specific symbol.",
                "Payment numbers have no settings. A document number is not the payment number; see [Receipts and tax documents](doklady) for it.",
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
                  question: "Why is there a letter in a document number?",
                  answer:
                    "It is the code of the device that issued the document. It gives each device a series of its own.",
                },
                {
                  question: "Is the payment number sent to EET?",
                  answer:
                    "No. For [EET](nastaveni-eet), each payment has a unique reference of its own, which numbering doesn't affect.",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
