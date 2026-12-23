import { appLabels, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")

/** Items sold in a unit, by an amount typed at the sale, or at a price typed then. */
export const prodejNaVahu: HelpGuide = {
  category: "selling",
  updated: "2026-12-22",
  related: ["polozky-a-dph", "prodej-na-ucty", "prodej-castkou"],
  content: {
    cs: {
      title: "Prodej na váhu a za volnou cenu",
      description:
        "Jak prodávat sýr na kila, látku na metry nebo práci na hodiny. A jak zadat cenu až při prodeji, když ji předem neznáte.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                "Položce v katalogu nastavíte jednotku, třeba kg, l, m nebo hod. Cena pak platí za jednu jednotku.",
                `${cs("catalog.items.form.customUnitQuantity.label")}: pokladna se při každém prodeji zeptá, kolik toho je.`,
                `${cs("catalog.items.form.customPrice.label")}: pokladna se při každém prodeji zeptá na cenu.`,
                "Na účtu i na dokladu je množství s jednotkou, třeba 0,35 kg.",
              ],
            },
          ],
        },
        {
          id: "nastaveni",
          title: "Nastavení položky",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.salesGroup")} › ${cs("catalog.items.title")} a klepněte na položku. Novou založíte přes ⋯ › ${cs("catalog.editor.addFull")}.`,
                },
                {
                  text: `Vyberte jednotku. Pole ${cs("catalog.items.form.unit.label")} je pod cenou a sazbou DPH, cenu zadejte za jednu jednotku, třeba 389 Kč za kg.`,
                  shot: {
                    name: "item-unit",
                    alt: "Formulář položky s jednotkou kg a zapnutým vlastním množstvím",
                  },
                },
                {
                  text: `Zapněte ${cs("catalog.items.form.customUnitQuantity.label")}, pokud se množství pokaždé liší.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: "Na výběr je ks, g, kg, t, ml, l, m, m², m³ a hod. Kusy se prodávají jen celé, ostatní jednotky až na tři desetinná místa.",
            },
            {
              kind: "note",
              tone: "tip",
              text: `Prodáváte-li pořád stejné balení, třeba 25kg pytel, nechte ${cs("catalog.items.form.customUnitQuantity.label")} vypnuté a do pole ${cs("catalog.items.form.unitQuantity.label")} napište 25. Jedno klepnutí pak přidá celý pytel.`,
            },
          ],
        },
        {
          id: "prodej",
          title: "Prodej na váhu",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: "Na účtu klepněte na položku. Aplikace se zeptá na množství.",
                },
                {
                  text: `Napište, co ukazuje váha, třeba 0,35. Cenu aplikace spočítá hned a tlačítkem ${cs("bill.brick.quantity.confirm")} ji dáte na účet.`,
                  shot: {
                    name: "bill-quantity",
                    alt: "Dotaz na množství s 0,35 kg a spočítanou cenou",
                  },
                },
                { text: `Zaplaťte jako obvykle tlačítkem ${cs("home.pay")}.` },
              ],
            },
            {
              kind: "list",
              items: [
                "Další kus téhož vážíte zvlášť: obě množství se sečtou do jednoho řádku a cena se zaokrouhlí jednou z celku.",
                "Dotaz otevřete i u položky, která se sama neptá: klepněte na štítek s počtem.",
                "Na účtu s jednotkami jde rozdělit i vrátit jen část množství.",
              ],
            },
          ],
        },
        {
          id: "volna-cena",
          title: "Volná cena",
          blocks: [
            {
              kind: "paragraph",
              text: `Hodí se pro dopravu, opravu nebo zboží, které pokaždé stojí jinak. V položce zapněte ${cs("catalog.items.form.customPrice.label")}. Pole s cenou může zůstat prázdné a v nabídce bude místo ceny ${cs("catalog.items.priceAtSale")}. Vyplněnou cenu dotaz předvyplní a obsluha ji může změnit.`,
            },
            {
              kind: "list",
              items: [
                "Zadaná cena platí jen pro tento prodej, v katalogu se nic nezmění.",
                "Stejná položka za dvě různé ceny jsou na účtu dva řádky. Plus u řádku ho zopakuje za stejnou cenu.",
                "Zapnete-li vlastní cenu i množství, zeptá se aplikace na obojí najednou.",
                "Funguje to i u slevy: její výši napíšete až na účtu, bez znaménka minus.",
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
                  question: "Umí se aplikace propojit s váhou?",
                  answer: "Ne. Zvažte zboží na své váze a množství opište.",
                },
                {
                  question: "Prodávám bez účtů, jen na klávesnici. Můžu vážit?",
                  answer:
                    "Na klávesnici zadáváte rovnou konečnou částku, množství se tam nepočítá. Na váhu prodávejte přes účet. Víc v návodu [Prodej finální částkou](prodej-castkou).",
                },
                {
                  question: "Co uvidím ve statistikách?",
                  answer: "Každou jednotku zvlášť, kila s kusy se nesčítají.",
                },
                {
                  question: "Mám víc zařízení. Na co si dát pozor?",
                  answer:
                    "Aktualizujte aplikaci na všech. Starší verze jednotku neukáže a místo nastaveného množství prodá jen 1.",
                },
                {
                  question: "Zdraží se staré účty, když změním cenu?",
                  answer:
                    "Ne. Prodaná položka si nese cenu i jednotku z doby prodeje.",
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Predaj na váhu a za voľnú cenu",
      description:
        "Ako predávať syr na kilá, látku na metre alebo prácu na hodiny. A ako zadať cenu až pri predaji, keď ju vopred nepoznáte.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                "Položke v katalógu nastavíte jednotku, napríklad kg, l, m alebo hod. Cena potom platí za jednu jednotku.",
                `${sk("catalog.items.form.customUnitQuantity.label")}: pokladnica sa pri každom predaji opýta, koľko toho je.`,
                `${sk("catalog.items.form.customPrice.label")}: pokladnica sa pri každom predaji opýta na cenu.`,
                "Na účte aj na doklade je množstvo s jednotkou, napríklad 0,35 kg.",
              ],
            },
          ],
        },
        {
          id: "nastaveni",
          title: "Nastavenie položky",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.salesGroup")} › ${sk("catalog.items.title")} a ťuknite na položku. Novú založíte cez ⋯ › ${sk("catalog.editor.addFull")}.`,
                },
                {
                  text: `Vyberte jednotku. Pole ${sk("catalog.items.form.unit.label")} je pod cenou a sadzbou DPH, cenu zadajte za jednu jednotku, napríklad 389 Kč za kg.`,
                  shot: {
                    name: "item-unit",
                    alt: "Formulár položky s jednotkou kg a zapnutým vlastným množstvom",
                  },
                },
                {
                  text: `Zapnite ${sk("catalog.items.form.customUnitQuantity.label")}, ak sa množstvo zakaždým líši.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: "Na výber je ks, g, kg, t, ml, l, m, m², m³ a hod. Kusy sa predávajú len celé, ostatné jednotky až na tri desatinné miesta.",
            },
            {
              kind: "note",
              tone: "tip",
              text: `Ak predávate stále rovnaké balenie, napríklad 25 kg vrece, nechajte ${sk("catalog.items.form.customUnitQuantity.label")} vypnuté a do poľa ${sk("catalog.items.form.unitQuantity.label")} napíšte 25. Jedno ťuknutie potom pridá celé vrece.`,
            },
          ],
        },
        {
          id: "prodej",
          title: "Predaj na váhu",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: "Na účte ťuknite na položku. Aplikácia sa opýta na množstvo.",
                },
                {
                  text: `Napíšte, čo ukazuje váha, napríklad 0,35. Cenu aplikácia spočíta hneď a tlačidlom ${sk("bill.brick.quantity.confirm")} ju dáte na účet.`,
                  shot: {
                    name: "bill-quantity",
                    alt: "Otázka na množstvo s 0,35 kg a spočítanou cenou",
                  },
                },
                { text: `Zaplaťte ako obvykle tlačidlom ${sk("home.pay")}.` },
              ],
            },
            {
              kind: "list",
              items: [
                "Ďalší kus toho istého vážite zvlášť: obe množstvá sa spočítajú do jedného riadka a cena sa zaokrúhli raz z celku.",
                "Otázku otvoríte aj pri položke, ktorá sa sama nepýta: ťuknite na štítok s počtom.",
                "Na účte s jednotkami sa dá rozdeliť aj vrátiť len časť množstva.",
              ],
            },
          ],
        },
        {
          id: "volna-cena",
          title: "Voľná cena",
          blocks: [
            {
              kind: "paragraph",
              text: `Hodí sa pre dopravu, opravu alebo tovar, ktorý zakaždým stojí inak. V položke zapnite ${sk("catalog.items.form.customPrice.label")}. Pole s cenou môže zostať prázdne a v ponuke bude namiesto ceny ${sk("catalog.items.priceAtSale")}. Vyplnenú cenu otázka predvyplní a obsluha ju môže zmeniť.`,
            },
            {
              kind: "list",
              items: [
                "Zadaná cena platí len pre tento predaj, v katalógu sa nič nezmení.",
                "Rovnaká položka za dve rôzne ceny sú na účte dva riadky. Plus pri riadku ho zopakuje za rovnakú cenu.",
                "Ak zapnete vlastnú cenu aj množstvo, opýta sa aplikácia na oboje naraz.",
                "Funguje to aj pri zľave: jej výšku napíšete až na účte, bez znamienka mínus.",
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
                  question: "Vie sa aplikácia prepojiť s váhou?",
                  answer:
                    "Nie. Zvážte tovar na svojej váhe a množstvo prepíšte.",
                },
                {
                  question:
                    "Predávam bez účtov, len na klávesnici. Môžem vážiť?",
                  answer:
                    "Na klávesnici zadávate rovno konečnú sumu, množstvo sa tam nepočíta. Na váhu predávajte cez účet. Viac v návode [Predaj konečnou sumou](prodej-castkou).",
                },
                {
                  question: "Čo uvidím v štatistikách?",
                  answer: "Každú jednotku zvlášť, kilá s kusmi sa nesčítavajú.",
                },
                {
                  question: "Mám viac zariadení. Na čo si dať pozor?",
                  answer:
                    "Aktualizujte aplikáciu na všetkých. Staršia verzia jednotku neukáže a namiesto nastaveného množstva predá len 1.",
                },
                {
                  question: "Zdražia sa staré účty, keď zmením cenu?",
                  answer:
                    "Nie. Predaná položka si nesie cenu aj jednotku z času predaja.",
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Selling by weight and at an open price",
      description:
        "How to sell cheese by the kilogram, fabric by the metre or work by the hour. And how to type the price at the sale when you don't know it ahead.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                "Give a catalog item a unit, such as kg, l, m or hours. Its price is then for one unit.",
                `${en("catalog.items.form.customUnitQuantity.label")}: the till asks how much at every sale.`,
                `${en("catalog.items.form.customPrice.label")}: the till asks for the price at every sale.`,
                "The bill and the document show the quantity with its unit, 0.35 kg for instance.",
              ],
            },
          ],
        },
        {
          id: "nastaveni",
          title: "Setting the item up",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.salesGroup")} › ${en("catalog.items.title")} and tap the item. Add a new one through ⋯ › ${en("catalog.editor.addFull")}.`,
                },
                {
                  text: `Pick the unit. The ${en("catalog.items.form.unit.label")} field is below the price and the VAT rate; type the price of one unit, CZK 389 per kg for instance.`,
                  shot: {
                    name: "item-unit",
                    alt: "The item form with the unit kg and custom quantity on",
                  },
                },
                {
                  text: `Turn on ${en("catalog.items.form.customUnitQuantity.label")} if the quantity differs every time.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: "You can pick pieces, g, kg, t, ml, l, m, m², m³ and hours. Pieces sell only whole, the other units with up to three decimals.",
            },
            {
              kind: "note",
              tone: "tip",
              text: `If you always sell the same pack, a 25 kg bag for instance, leave ${en("catalog.items.form.customUnitQuantity.label")} off and type 25 into ${en("catalog.items.form.unitQuantity.label")}. One tap then adds the whole bag.`,
            },
          ],
        },
        {
          id: "prodej",
          title: "Selling by weight",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: "On the bill, tap the item. The app asks for the quantity.",
                },
                {
                  text: `Type what the scale shows, 0.35 for instance. The app works out the price at once, and ${en("bill.brick.quantity.confirm")} puts it on the bill.`,
                  shot: {
                    name: "bill-quantity",
                    alt: "The quantity question with 0.35 kg and the price worked out",
                  },
                },
                { text: `Take the payment as usual with ${en("home.pay")}.` },
              ],
            },
            {
              kind: "list",
              items: [
                "Weigh another piece of the same on its own: the two quantities add up on one line, and the price is rounded once, from the whole.",
                "The question opens for an item that doesn't ask by itself too: tap the badge with its count.",
                "You can split or refund just a part of such a quantity.",
              ],
            },
          ],
        },
        {
          id: "volna-cena",
          title: "An open price",
          blocks: [
            {
              kind: "paragraph",
              text: `It suits delivery, repairs or goods that cost something else every time. Turn on ${en("catalog.items.form.customPrice.label")} for the item. The price can stay empty, and the menu then says ${en("catalog.items.priceAtSale")} instead. A price you fill in is offered at the sale, and staff can change it.`,
            },
            {
              kind: "list",
              items: [
                "The price typed applies to this sale only; nothing changes in the catalog.",
                "The same item at two prices makes two lines on the bill. Plus on a line repeats it at the same price.",
                "With both custom price and custom quantity on, the app asks for both at once.",
                "It works for discounts too: type the amount on the bill, without a minus sign.",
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
                  question: "Does the app connect to a scale?",
                  answer:
                    "No. Weigh the goods on your own scale and type the quantity.",
                },
                {
                  question:
                    "I sell without bills, on the keypad only. Can I weigh?",
                  answer:
                    "On the keypad you type the final amount, with no quantities. Sell by weight on a bill. More in [Selling by the final amount](prodej-castkou).",
                },
                {
                  question: "What do the statistics show?",
                  answer:
                    "Every unit apart; kilograms are never added to pieces.",
                },
                {
                  question: "I have several devices. Anything to watch for?",
                  answer:
                    "Update the app on all of them. An older version shows no unit and sells 1 instead of the quantity you set.",
                },
                {
                  question: "Do old bills change when I change a price?",
                  answer:
                    "No. A sold item carries the price and the unit it had when it was sold.",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
