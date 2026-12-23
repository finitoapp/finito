import { appLabels, appTexts, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")
const csText = appTexts("cs")
const skText = appTexts("sk")
const enText = appTexts("en")

/** The Bills home mode: items, bills on tables or without, splitting and paying. */
export const prodejNaUcty: HelpGuide = {
  category: "selling",
  updated: "2026-12-22",
  related: ["stoly-a-planek", "polozky-a-dph", "prodej-na-vahu"],
  content: {
    cs: {
      title: "Prodej na účty",
      description:
        "Účet otevřete, přidáváte na něj položky z nabídky a zaplatíte ho, až host odchází. Jak prodávat na účty u stolů i bez nich, jak účet rozdělit a co smí obsluha.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                `Zapněte režim ${cs("nav.pos")} a připravte si položky, stoly jsou volitelné.`,
                `Účet založíte tlačítkem ${cs("tables.tile.newBill")} nebo klepnutím na volný stůl a položky přidáváte klepnutím na dlaždice.`,
                `${cs("home.pay")} naúčtuje, co na účtu zbývá. Zaplacený účet se uzavře a stůl se uvolní.`,
                `Platí-li každý zvlášť, účet nejdřív rozdělte tlačítkem ${cs("bill.split.button.aria")}.`,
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
                  text: `Zapněte režim ${cs("nav.pos")}. Při prvním spuštění ho zvolíte u otázky ${cs("onboarding.selling.title")}, později v ${cs("nav.settings")} › ${cs("settings.salesGroup")} › ${cs("settings.homeScreen.title")}. Když necháte zapnuté oba režimy, přepínáte je vlevo nahoře na hlavní obrazovce.`,
                  shot: {
                    name: "selling",
                    alt: "Volba Účty při prvním spuštění",
                  },
                },
                {
                  text: `Připravte položky. V ${cs("nav.settings")} › ${cs("settings.salesGroup")} › ${cs("catalog.items.title")} napište kategorii a pod ni položky: název, cenu a DPH. Hotové menu přidáte přes ${cs("catalog.editor.more")} › ${cs("catalog.starterPack.title")}.`,
                  shot: {
                    name: "items",
                    alt: "Seznam položek s cenami a sazbou DPH",
                  },
                },
                {
                  text: `Založte účet. Na hlavní obrazovce klepněte na ${cs("tables.tile.newBill")}, nebo na volný stůl. Klepnutím na název účtu ho můžete pojmenovat po hostovi, ať ho v seznamu rychle najdete.`,
                  shot: {
                    name: "tables",
                    alt: "Hlavní obrazovka s otevřenými účty a stoly",
                  },
                },
                {
                  text: `Přidejte položky. Každé klepnutí na dlaždici přidá jeden kus a zlatý štítek ukáže, kolik jich na účtu je; minus jeden odebere. Položku najdete i lupou nahoře nebo podle kategorie.`,
                  shot: {
                    name: "bill",
                    alt: "Účet s položkami z nabídky a tlačítkem Zaplatit",
                  },
                },
                {
                  text: `Zaplaťte. Klepněte na ${cs("home.pay")}: aplikace naúčtuje, co na účtu zbývá, a se zapnutým spropitným se nejdřív zeptá na spropitné. Platbu přijmete jako [první platbu](zaciname#platba) a zaplacený účet zmizí z hlavní obrazovky.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `Hosta, který odchází později, můžete nechat čekat: ${cs("tables.tile.newBill")} otevírá další účty a rozpracované účty zůstávají na hlavní obrazovce, dokud je nezaplatíte.`,
            },
          ],
        },
        {
          id: "stoly-a-oblasti",
          title: "Stoly a oblasti",
          blocks: [
            {
              kind: "paragraph",
              text: `Stoly přidáte v ${cs("nav.settings")} › ${cs("settings.salesGroup")} › ${cs("catalog.tables.areasTitle")} tlačítkem ${cs("catalog.tables.add")}: název, počet míst a tvar. ${cs("catalog.areas.add")} je rozdělí třeba na sál, terasu a bar, každou oblast s vlastním plánkem.`,
            },
            {
              kind: "paragraph",
              text: `Hlavní obrazovka pak ukazuje stoly po oblastech: volný, obsazený s útratou a dobou od otevření, nebo ${cs("home.sales.tile.paying")}. Klepnutí na volný stůl založí účet u něj, na obsazený otevře jeho účet. Má-li stůl víc účtů, nebo ho podržíte, ukáže je všechny i s tlačítkem ${cs("home.sales.table.newBill")}.`,
            },
            {
              kind: "paragraph",
              text: `Účet přesunete k jinému stolu tlačítkem se jménem stolu v účtu, nebo ${cs("bill.table.assign")} u účtu bez stolu. Oblasti, plánek a režimy hlavní obrazovky popisuje návod [Stoly, oblasti a plánek](stoly-a-planek).`,
            },
          ],
        },
        {
          id: "rozdeleni-uctu",
          title: "Rozdělení účtu",
          blocks: [
            {
              kind: "paragraph",
              text: "Zaplatit jen část účtu nejde. Když každý platí za své, účet nejdřív rozdělte a pak zaplaťte každý zvlášť.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete rozdělení. V účtu klepněte na ${cs("bill.split.button.aria")}.`,
                },
                {
                  text: `Vyberte, co se přesune. U každé položky zvolte počet kusů a nahoře ${cs("bill.split.destination.new")}, nebo ${cs("bill.split.destination.existing")}.`,
                  shot: {
                    name: "split",
                    alt: "Rozdělení účtu s vybranými položkami",
                  },
                },
                {
                  text: `Klepněte na ${cs("bill.split.confirm")}. Nový účet zůstane u stejného stolu a aplikace ho rovnou otevře.`,
                },
              ],
            },
          ],
        },
        {
          id: "upravy-a-opravneni",
          title: "Úpravy a oprávnění",
          blocks: [
            {
              kind: "list",
              items: [
                `Kus odeberete minusem u položky, celý řádek nebo celý účet ve shrnutí dole. Hned potom jde změna vrátit tlačítkem ${cs("bill.summary.undo")}.`,
                `${cs("bill.discard")} (ikona koše) účet zruší i se všemi položkami.`,
                `Účet za nulu, třeba celý ve slevě, uzavřete tlačítkem ${cs("bill.finish")} bez platby.`,
                `Odebrat položky, zahodit účet a zrušit platbu smí zařízení s oprávněním ${cs("access.permission.discard")}, potvrdit hotovost to s oprávněním ${cs("access.permission.confirm")}. Jinde aplikace požádá o PIN vlastníka, třeba u hotovosti na zařízení ${cs("access.role.waiter")}.`,
              ],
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
                  question: `„${csText("bill.locked")}“`,
                  answer: `K účtu se právě platí. Klepněte na ${cs("bill.locked.viewPayment")} a platbu dokončete, nebo ji zrušte tlačítkem ${cs("paymentWait.cancel")}.`,
                },
                {
                  question: "„Účet je částečně zaplacený…“",
                  answer:
                    "Část účtu už je zaplacená, takže pod tuto částku nejde. Peníze vrátíte u platby v aktivitě.",
                },
                {
                  question: "Stůl nejde smazat",
                  answer:
                    "Stůl má otevřený účet, i kdyby byl prázdný. Účet nejdřív zaplaťte, zahoďte, nebo přesuňte k jinému stolu.",
                },
                {
                  question: `Stůl ukazuje ${cs("home.sales.tile.emptyBill")}`,
                  answer:
                    "Účet bez položek, jména i plateb stůl neobsazuje a na hlavní obrazovce se nepočítá. Klepnutím ho znovu otevřete.",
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
                  question: "Můžu prodávat na účty bez stolů?",
                  answer:
                    "Ano. Bez stolů je hlavní obrazovka seznam otevřených účtů a stoly můžete přidat kdykoli později.",
                },
                {
                  question: "Kde najdu zaplacené účty?",
                  answer: `V ${cs("nav.activity")} › ${cs("activity.tabs.sales")}, včetně toho, jestli je účet doplacený, nebo přeplacený.`,
                },
                {
                  question:
                    "Prodáváme na víc zařízeních. Uvidí obsluha stejné účty?",
                  answer:
                    "Ano, účty se mezi zařízeními účtu synchronizují. Režim, vybranou oblast a zobrazení stolů si pamatuje každé zařízení samo.",
                },
                {
                  question: "Změní úprava ceny položky staré účty?",
                  answer:
                    "Ne. Účty a platby si ponechají cenu, za kterou se položka prodala.",
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Predaj na účty",
      description:
        "Účet otvoríte, pridávate naň položky z ponuky a zaplatíte ho, keď hosť odchádza. Ako predávať na účty pri stoloch aj bez nich, ako účet rozdeliť a čo smie obsluha.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                `Zapnite režim ${sk("nav.pos")} a pripravte si položky, stoly sú voliteľné.`,
                `Účet založíte tlačidlom ${sk("tables.tile.newBill")} alebo ťuknutím na voľný stôl a položky pridávate ťuknutím na dlaždice.`,
                `${sk("home.pay")} naúčtuje, čo na účte zostáva. Zaplatený účet sa uzavrie a stôl sa uvoľní.`,
                `Ak platí každý zvlášť, účet najprv rozdeľte tlačidlom ${sk("bill.split.button.aria")}.`,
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
                  text: `Zapnite režim ${sk("nav.pos")}. Pri prvom spustení ho zvolíte pri otázke ${sk("onboarding.selling.title")}, neskôr v ${sk("nav.settings")} › ${sk("settings.salesGroup")} › ${sk("settings.homeScreen.title")}. Keď necháte zapnuté oba režimy, prepínate ich vľavo hore na hlavnej obrazovke.`,
                  shot: {
                    name: "selling",
                    alt: "Voľba Účty pri prvom spustení",
                  },
                },
                {
                  text: `Pripravte položky. V ${sk("nav.settings")} › ${sk("settings.salesGroup")} › ${sk("catalog.items.title")} napíšte kategóriu a pod ňu položky: názov, cenu a DPH. Hotové menu pridáte cez ${sk("catalog.editor.more")} › ${sk("catalog.starterPack.title")}.`,
                  shot: {
                    name: "items",
                    alt: "Zoznam položiek s cenami a sadzbou DPH",
                  },
                },
                {
                  text: `Založte účet. Na hlavnej obrazovke ťuknite na ${sk("tables.tile.newBill")} alebo na voľný stôl. Ťuknutím na názov účtu ho môžete pomenovať podľa hosťa, nech ho v zozname rýchlo nájdete.`,
                  shot: {
                    name: "tables",
                    alt: "Hlavná obrazovka s otvorenými účtami a stolmi",
                  },
                },
                {
                  text: `Pridajte položky. Každé ťuknutie na dlaždicu pridá jeden kus a zlatý štítok ukáže, koľko ich na účte je; mínus jeden odoberie. Položku nájdete aj lupou hore alebo podľa kategórie.`,
                  shot: {
                    name: "bill",
                    alt: "Účet s položkami z ponuky a tlačidlom Zaplatiť",
                  },
                },
                {
                  text: `Zaplaťte. Ťuknite na ${sk("home.pay")}: aplikácia naúčtuje, čo na účte zostáva, a so zapnutým prepitným sa najprv opýta na prepitné. Platbu prijmete ako [prvú platbu](zaciname#platba) a zaplatený účet zmizne z hlavnej obrazovky.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `Hosťa, ktorý odchádza neskôr, môžete nechať čakať: ${sk("tables.tile.newBill")} otvára ďalšie účty a rozpracované účty zostávajú na hlavnej obrazovke, kým ich nezaplatíte.`,
            },
          ],
        },
        {
          id: "stoly-a-oblasti",
          title: "Stoly a oblasti",
          blocks: [
            {
              kind: "paragraph",
              text: `Stoly pridáte v ${sk("nav.settings")} › ${sk("settings.salesGroup")} › ${sk("catalog.tables.areasTitle")} tlačidlom ${sk("catalog.tables.add")}: názov, počet miest a tvar. ${sk("catalog.areas.add")} ich rozdelí napríklad na sálu, terasu a bar, každú oblasť s vlastným plánom.`,
            },
            {
              kind: "paragraph",
              text: `Hlavná obrazovka potom ukazuje stoly podľa oblastí: voľný, obsadený s útratou a časom od otvorenia, alebo ${sk("home.sales.tile.paying")}. Ťuknutie na voľný stôl založí účet pri ňom, na obsadený otvorí jeho účet. Ak má stôl viac účtov alebo ho podržíte, ukáže ich všetky aj s tlačidlom ${sk("home.sales.table.newBill")}.`,
            },
            {
              kind: "paragraph",
              text: `Účet presuniete k inému stolu tlačidlom s menom stola v účte, alebo ${sk("bill.table.assign")} pri účte bez stola. Oblasti, plán a režimy hlavnej obrazovky opisuje návod [Stoly, oblasti a plán](stoly-a-planek).`,
            },
          ],
        },
        {
          id: "rozdeleni-uctu",
          title: "Rozdelenie účtu",
          blocks: [
            {
              kind: "paragraph",
              text: "Zaplatiť len časť účtu nejde. Keď každý platí za svoje, účet najprv rozdeľte a potom zaplaťte každý zvlášť.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte rozdelenie. V účte ťuknite na ${sk("bill.split.button.aria")}.`,
                },
                {
                  text: `Vyberte, čo sa presunie. Pri každej položke zvoľte počet kusov a hore ${sk("bill.split.destination.new")} alebo ${sk("bill.split.destination.existing")}.`,
                  shot: {
                    name: "split",
                    alt: "Rozdelenie účtu s vybranými položkami",
                  },
                },
                {
                  text: `Ťuknite na ${sk("bill.split.confirm")}. Nový účet zostane pri rovnakom stole a aplikácia ho rovno otvorí.`,
                },
              ],
            },
          ],
        },
        {
          id: "upravy-a-opravneni",
          title: "Úpravy a oprávnenia",
          blocks: [
            {
              kind: "list",
              items: [
                `Kus odoberiete mínusom pri položke, celý riadok alebo celý účet v súhrne dole. Hneď potom ide zmena vrátiť tlačidlom ${sk("bill.summary.undo")}.`,
                `${sk("bill.discard")} (ikona koša) účet zruší aj so všetkými položkami.`,
                `Účet za nulu, napríklad celý v zľave, uzavriete tlačidlom ${sk("bill.finish")} bez platby.`,
                `Odobrať položky, zahodiť účet a zrušiť platbu smie zariadenie s oprávnením ${sk("access.permission.discard")}, potvrdiť hotovosť to s oprávnením ${sk("access.permission.confirm")}. Inde aplikácia požiada o PIN vlastníka, napríklad pri hotovosti na zariadení ${sk("access.role.waiter")}.`,
              ],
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
                  question: `„${skText("bill.locked")}“`,
                  answer: `K účtu sa práve platí. Ťuknite na ${sk("bill.locked.viewPayment")} a platbu dokončite, alebo ju zrušte tlačidlom ${sk("paymentWait.cancel")}.`,
                },
                {
                  question: "„Účet je čiastočne zaplatený…“",
                  answer:
                    "Časť účtu už je zaplatená, takže pod túto sumu nejde. Peniaze vrátite pri platbe v aktivite.",
                },
                {
                  question: "Stôl nejde vymazať",
                  answer:
                    "Stôl má otvorený účet, aj keby bol prázdny. Účet najprv zaplaťte, zahoďte alebo presuňte k inému stolu.",
                },
                {
                  question: `Stôl ukazuje ${sk("home.sales.tile.emptyBill")}`,
                  answer:
                    "Účet bez položiek, mena aj platieb stôl neobsadzuje a na hlavnej obrazovke sa nepočíta. Ťuknutím ho znova otvoríte.",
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
                  question: "Môžem predávať na účty bez stolov?",
                  answer:
                    "Áno. Bez stolov je hlavná obrazovka zoznam otvorených účtov a stoly môžete pridať kedykoľvek neskôr.",
                },
                {
                  question: "Kde nájdem zaplatené účty?",
                  answer: `V ${sk("nav.activity")} › ${sk("activity.tabs.sales")}, vrátane toho, či je účet doplatený alebo preplatený.`,
                },
                {
                  question:
                    "Predávame na viacerých zariadeniach. Uvidí obsluha rovnaké účty?",
                  answer:
                    "Áno, účty sa medzi zariadeniami účtu synchronizujú. Režim, vybranú oblasť a zobrazenie stolov si pamätá každé zariadenie samo.",
                },
                {
                  question: "Zmení úprava ceny položky staré účty?",
                  answer:
                    "Nie. Účty a platby si zachovajú cenu, za ktorú sa položka predala.",
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Selling on bills",
      description:
        "Open a bill, add items from the menu to it and charge it when the guest leaves. How to sell on bills at tables or without them, how to split a bill, and what staff may do.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                `Turn on the ${en("nav.pos")} mode and set up your items; tables are optional.`,
                `Start a bill with ${en("tables.tile.newBill")} or by tapping a free table, and add items by tapping their tiles.`,
                `${en("home.pay")} charges what is left on the bill. A paid bill closes and its table is free again.`,
                `When everyone pays separately, split the bill first with ${en("bill.split.button.aria")}.`,
              ],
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
                  text: `Turn on the ${en("nav.pos")} mode. On the first start you choose it at ${en("onboarding.selling.title")}, later in ${en("nav.settings")} › ${en("settings.salesGroup")} › ${en("settings.homeScreen.title")}. With both modes on, you switch between them at the top left of the home screen.`,
                  shot: {
                    name: "selling",
                    alt: "Choosing Bills on the first start",
                  },
                },
                {
                  text: `Set up your items. In ${en("nav.settings")} › ${en("settings.salesGroup")} › ${en("catalog.items.title")}, type a category and the items under it: name, price and VAT. Add a ready menu through ${en("catalog.editor.more")} › ${en("catalog.starterPack.title")}.`,
                  shot: {
                    name: "items",
                    alt: "The list of items with their prices and VAT rate",
                  },
                },
                {
                  text: `Start a bill. On the home screen tap ${en("tables.tile.newBill")}, or a free table. Tap the bill's name to name it after the guest, so you find it quickly in the list.`,
                  shot: {
                    name: "tables",
                    alt: "The home screen with open bills and tables",
                  },
                },
                {
                  text: "Add items. Each tap on a tile adds one, and a gold label shows how many are on the bill; its minus takes one off. You also find an item with the magnifier at the top or by category.",
                  shot: {
                    name: "bill",
                    alt: "A bill with items from the menu and the Pay button",
                  },
                },
                {
                  text: `Charge it. Tap ${en("home.pay")}: the app charges what is left on the bill, asking for a tip first when tips are on. Take the payment as in [the first payment](zaciname#platba), and the paid bill leaves the home screen.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `A guest who leaves later can wait: ${en("tables.tile.newBill")} opens more bills, and unpaid bills stay on the home screen until you charge them.`,
            },
          ],
        },
        {
          id: "stoly-a-oblasti",
          title: "Tables and areas",
          blocks: [
            {
              kind: "paragraph",
              text: `Add tables in ${en("nav.settings")} › ${en("settings.salesGroup")} › ${en("catalog.tables.areasTitle")} with ${en("catalog.tables.add")}: name, seats and shape. ${en("catalog.areas.add")} groups them into, say, the hall, the terrace and the bar, each area with a floor plan of its own.`,
            },
            {
              kind: "paragraph",
              text: `The home screen then shows the tables by area: free, occupied with the amount and how long the bill has been open, or ${en("home.sales.tile.paying")}. Tapping a free table starts a bill on it; tapping an occupied one opens its bill. A table with several bills, or one you press and hold, shows them all with ${en("home.sales.table.newBill")}.`,
            },
            {
              kind: "paragraph",
              text: `Move a bill to another table with the button showing the table's name on the bill, or ${en("bill.table.assign")} on a bill without a table. Areas, the floor plan and the home screen's modes are in [Tables, areas and the floor plan](stoly-a-planek).`,
            },
          ],
        },
        {
          id: "rozdeleni-uctu",
          title: "Splitting a bill",
          blocks: [
            {
              kind: "paragraph",
              text: "Only a whole bill can be charged. When everyone pays for their own, split the bill first and then charge each one separately.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Open the split. On the bill, tap ${en("bill.split.button.aria")}.`,
                },
                {
                  text: `Choose what moves. Set how many of each item to move, and at the top ${en("bill.split.destination.new")} or ${en("bill.split.destination.existing")}.`,
                  shot: {
                    name: "split",
                    alt: "Splitting a bill with items chosen",
                  },
                },
                {
                  text: `Tap ${en("bill.split.confirm")}. The new bill stays at the same table, and the app opens it straight away.`,
                },
              ],
            },
          ],
        },
        {
          id: "upravy-a-opravneni",
          title: "Changes and permissions",
          blocks: [
            {
              kind: "list",
              items: [
                `Take one off with an item's minus, and a whole line or the whole bill in the summary at the bottom. Right after, ${en("bill.summary.undo")} brings it back.`,
                `${en("bill.discard")} (the bin icon) cancels the bill with all its items.`,
                `Close a bill that comes to zero, say one fully discounted, with ${en("bill.finish")}, without a payment.`,
                `Removing items, discarding a bill and canceling a payment take the ${en("access.permission.discard")} permission, and taking cash the ${en("access.permission.confirm")} one. Elsewhere the app asks for the owner's PIN, as it does for cash on a ${en("access.role.waiter")}.`,
              ],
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
                  question: `“${enText("bill.locked")}”`,
                  answer: `The bill is being paid. Tap ${en("bill.locked.viewPayment")} and finish the payment, or cancel it with ${en("paymentWait.cancel")}.`,
                },
                {
                  question: "“This bill is partly paid…”",
                  answer:
                    "Part of the bill is already paid, so it cannot drop below that. Give money back on the payment in Activity.",
                },
                {
                  question: "A table cannot be deleted",
                  answer:
                    "The table has an open bill, even an empty one. Charge the bill, discard it or move it to another table first.",
                },
                {
                  question: `A table shows ${en("home.sales.tile.emptyBill")}`,
                  answer:
                    "A bill with no items, name or payments does not occupy its table and is not counted on the home screen. Tap the table to open it again.",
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
                  question: "Can I sell on bills without tables?",
                  answer:
                    "Yes. Without tables the home screen is a list of open bills, and you can add tables any time later.",
                },
                {
                  question: "Where do I find paid bills?",
                  answer: `In ${en("nav.activity")} › ${en("activity.tabs.sales")}, which also says whether a bill is fully paid or overpaid.`,
                },
                {
                  question:
                    "We sell on several devices. Do the staff see the same bills?",
                  answer:
                    "Yes, bills sync between the account's devices. The mode, the chosen area and the tables view are kept by each device for itself.",
                },
                {
                  question: "Does changing an item's price change old bills?",
                  answer:
                    "No. Bills and payments keep the price the item was sold at.",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
