import { appLabels, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")

/** Activity's sales by day, their filters, and the sales export. */
export const prehledProdeju: HelpGuide = {
  category: "reports",
  updated: "2026-12-28",
  related: ["statistiky", "transakce", "podklady-pro-ucetni"],
  content: {
    cs: {
      title: "Přehled prodejů",
      description:
        "Kde najdete všechny účty a prodeje z klávesnice, jak poznáte, že něco chybí, a jak prodeje stáhnout do Excelu.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                `Všechny prodeje jsou v ${cs("nav.activity")} › ${cs("activity.tabs.sales")}, nejnovější nahoře a po dnech.`,
                "Prodej je účet se všemi platbami, nebo platba z klávesnice.",
                "Oranžový štítek má jen prodej, se kterým je potřeba něco udělat.",
                "Seznam je společný pro všechna zařízení podniku.",
              ],
            },
          ],
        },
        {
          id: "seznam",
          title: "Jak seznam číst",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.activity")}. Každý den má svou kartu a dole součet: kolik prodejů je zaplacených, kolik přišlo kterým způsobem a celkem.`,
                  shot: {
                    name: "sales",
                    alt: "Prodeje po dnech s účty, prodeji z klávesnice a filtry",
                  },
                },
                {
                  text: "U každého prodeje vidíte čas, účet se stolem, způsob platby a částku. Účet zaplacený několika platbami ukáže, čím vším se platilo.",
                },
                {
                  text: "Klepnutím na řádek otevřete účet se všemi jeho platbami, u prodeje z klávesnice rovnou platbu.",
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `V detailu platby jsou ${cs("activity.links.title")}: účet, peníze, doklad i vrácení. Klepnutím mezi nimi přecházíte, nic nemusíte hledat.`,
            },
            {
              kind: "paragraph",
              text: "Účet je zařazený podle dne, kdy jste ho otevřeli, ale peníze se počítají do dne, kdy přišly. Účet otevřený ve 23:50 a zaplacený v 0:10 tak najdete ve včerejšku a jeho tržbu v dnešním součtu.",
            },
            {
              kind: "note",
              tone: "tip",
              text: `Zavíráte až po půlnoci? V ${cs("nav.settings")} › ${cs("settings.salesGroup")} › ${cs("settings.dayEnd.title")} zvolte hodinu, třeba 4:00. Všechno před ní pak patří do předchozího dne, i ve [statistikách](statistiky).`,
            },
          ],
        },
        {
          id: "co-chybi",
          title: "Co potřebuje pozornost",
          blocks: [
            {
              kind: "paragraph",
              text: "Zaplacený prodej, který má peníze i doklad, žádný štítek nemá. Ostatní poznáte hned, nebo si je vyberete filtrem nahoře:",
            },
            {
              kind: "list",
              items: [
                `${cs("activity.filter.missingDocument")}: prodej čeká na vaše rozhodnutí nebo na doplnění údaje. Víc v návodu [Kdy vystavit doklad](kdy-vystavit-doklad).`,
                `${cs("activity.filter.missingMoney")}: platba ještě není potvrzená, nejčastěji převod. Filtr hlídá posledních 40 dní. Jak peníze přiřadit, popisuje návod [Transakce a párování plateb](transakce).`,
                `${cs("activity.filter.refunded")}: prodeje, u kterých jste vraceli peníze.`,
                `${cs("activity.filter.open")}: účty, které ještě nejsou zaplacené.`,
                `${cs("activity.filter.discarded")}: účty zahozené za posledních 40 dní.`,
                `Štítky ${cs("paymentHistory.billUnderpaid")} a ${cs("paymentHistory.billOverpaid")} říkají, že zaplacená částka nesedí s účtem.`,
              ],
            },
          ],
        },
        {
          id: "export",
          title: "Export prodejů",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `V ${cs("nav.activity")} klepněte na ikonu stažení vpravo nahoře (${cs("activity.salesExport.title")}).`,
                },
                {
                  text: `Vyberte období, třeba ${cs("accountingExport.period.lastMonth")} nebo jeden ${cs("accountingExport.period.day")}.`,
                },
                {
                  text: `Zvolte ${cs("accountingExport.detail.summary")}, nebo ${cs("accountingExport.detail.records")}, a klepněte na ${cs("accountingExport.submit")}.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: "Soubor CSV otevřete v Excelu. Jsou v něm všechny zaplacené prodeje, s dokladem i bez něj, a vrácené peníze se záporným znaménkem. Účetní potřebuje jiný soubor, popisuje ho návod [Podklady pro účetní](podklady-pro-ucetni).",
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
                  question: "Kam zmizely karty Platby a Účty?",
                  answer: `Spojily se do ${cs("activity.tabs.sales")}. Platby najdete v detailu svého účtu, doklady a pohyby peněz v části ${cs("accounting.title")}.`,
                },
                {
                  question: "Kdo prodeje vidí?",
                  answer: `Se zapnutým zámkem PINem zařízení s oprávněním ${cs("access.permission.activity")}. Export potřebuje ${cs("access.permission.stats")}. Víc v návodu [Více zařízení, PIN a oprávnění](vice-zarizeni).`,
                },
                {
                  question: "Proč u některého dne není součet?",
                  answer:
                    "Den se ještě celý nenačetl, sjeďte níž. Součty se nezobrazují ani se zapnutým filtrem.",
                },
                {
                  question: "Kde uvidím tržby za měsíc?",
                  answer: "Ve [statistikách](statistiky), hned vedle prodejů.",
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Prehľad predajov",
      description:
        "Kde nájdete všetky účty a predaje z klávesnice, ako spoznáte, že niečo chýba, a ako predaje stiahnuť do Excelu.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                `Všetky predaje sú v ${sk("nav.activity")} › ${sk("activity.tabs.sales")}, najnovšie hore a po dňoch.`,
                "Predaj je účet so všetkými platbami, alebo platba z klávesnice.",
                "Oranžový štítok má len predaj, s ktorým treba niečo urobiť.",
                "Zoznam je spoločný pre všetky zariadenia podniku.",
              ],
            },
          ],
        },
        {
          id: "seznam",
          title: "Ako zoznam čítať",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.activity")}. Každý deň má svoju kartu a dole súčet: koľko predajov je zaplatených, koľko prišlo ktorým spôsobom a celkom.`,
                  shot: {
                    name: "sales",
                    alt: "Predaje po dňoch s účtami, predajmi z klávesnice a filtrami",
                  },
                },
                {
                  text: "Pri každom predaji vidíte čas, účet so stolom, spôsob platby a sumu. Účet zaplatený viacerými platbami ukáže, čím všetkým sa platilo.",
                },
                {
                  text: "Ťuknutím na riadok otvoríte účet so všetkými jeho platbami, pri predaji z klávesnice rovno platbu.",
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `V detaile platby sú ${sk("activity.links.title")}: účet, peniaze, doklad aj vrátenie. Ťuknutím medzi nimi prechádzate, nič nemusíte hľadať.`,
            },
            {
              kind: "paragraph",
              text: "Účet je zaradený podľa dňa, keď ste ho otvorili, ale peniaze sa počítajú do dňa, keď prišli. Účet otvorený o 23:50 a zaplatený o 0:10 tak nájdete vo včerajšku a jeho tržbu v dnešnom súčte.",
            },
            {
              kind: "note",
              tone: "tip",
              text: `Zatvárate až po polnoci? V ${sk("nav.settings")} › ${sk("settings.salesGroup")} › ${sk("settings.dayEnd.title")} zvoľte hodinu, napríklad 4:00. Všetko pred ňou potom patrí do predchádzajúceho dňa, aj v [štatistikách](statistiky).`,
            },
          ],
        },
        {
          id: "co-chybi",
          title: "Čo potrebuje pozornosť",
          blocks: [
            {
              kind: "paragraph",
              text: "Zaplatený predaj, ktorý má peniaze aj doklad, žiadny štítok nemá. Ostatné spoznáte hneď, alebo si ich vyberiete filtrom hore:",
            },
            {
              kind: "list",
              items: [
                `${sk("activity.filter.missingDocument")}: predaj čaká na vaše rozhodnutie alebo na doplnenie údaja. Viac v návode [Kedy vystaviť doklad](kdy-vystavit-doklad).`,
                `${sk("activity.filter.missingMoney")}: platba ešte nie je potvrdená, najčastejšie prevod. Filter stráži posledných 40 dní. Ako peniaze priradiť, opisuje návod [Transakcie a párovanie platieb](transakce).`,
                `${sk("activity.filter.refunded")}: predaje, pri ktorých ste vracali peniaze.`,
                `${sk("activity.filter.open")}: účty, ktoré ešte nie sú zaplatené.`,
                `${sk("activity.filter.discarded")}: účty zahodené za posledných 40 dní.`,
                `Štítky ${sk("paymentHistory.billUnderpaid")} a ${sk("paymentHistory.billOverpaid")} hovoria, že zaplatená suma nesedí s účtom.`,
              ],
            },
          ],
        },
        {
          id: "export",
          title: "Export predajov",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `V ${sk("nav.activity")} ťuknite na ikonu stiahnutia vpravo hore (${sk("activity.salesExport.title")}).`,
                },
                {
                  text: `Vyberte obdobie, napríklad ${sk("accountingExport.period.lastMonth")} alebo jeden ${sk("accountingExport.period.day")}.`,
                },
                {
                  text: `Zvoľte ${sk("accountingExport.detail.summary")}, alebo ${sk("accountingExport.detail.records")}, a ťuknite na ${sk("accountingExport.submit")}.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: "Súbor CSV otvoríte v Exceli. Sú v ňom všetky zaplatené predaje, s dokladom aj bez neho, a vrátené peniaze so záporným znamienkom. Účtovník potrebuje iný súbor, opisuje ho návod [Podklady pre účtovníka](podklady-pro-ucetni).",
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
                  question: "Kam zmizli karty Platby a Účty?",
                  answer: `Spojili sa do ${sk("activity.tabs.sales")}. Platby nájdete v detaile svojho účtu, doklady a pohyby peňazí v časti ${sk("accounting.title")}.`,
                },
                {
                  question: "Kto predaje vidí?",
                  answer: `So zapnutým zámkom PINom zariadenie s oprávnením ${sk("access.permission.activity")}. Export potrebuje ${sk("access.permission.stats")}. Viac v návode [Viac zariadení, PIN a oprávnenia](vice-zarizeni).`,
                },
                {
                  question: "Prečo pri niektorom dni nie je súčet?",
                  answer:
                    "Deň sa ešte celý nenačítal, posuňte sa nižšie. Súčty sa nezobrazujú ani so zapnutým filtrom.",
                },
                {
                  question: "Kde uvidím tržby za mesiac?",
                  answer: "V [štatistikách](statistiky), hneď vedľa predajov.",
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Your sales",
      description:
        "Where to find every bill and keypad sale, how to tell when something is missing, and how to download sales for Excel.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                `Every sale is in ${en("nav.activity")} › ${en("activity.tabs.sales")}, newest first and by day.`,
                "A sale is a bill with all its payments, or a payment from the keypad.",
                "Only a sale you need to do something about carries an amber label.",
                "The list is shared by every device of the business.",
              ],
            },
          ],
        },
        {
          id: "seznam",
          title: "Reading the list",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.activity")}. Each day has a card of its own with totals at its end: how many sales are paid, how much came in by which method, and the sum.`,
                  shot: {
                    name: "sales",
                    alt: "Sales by day with bills, keypad sales and filters",
                  },
                },
                {
                  text: "Each sale shows its time, the bill with its table, the payment method and the amount. A bill paid in several payments shows everything it was paid by.",
                },
                {
                  text: "Tap a row to open the bill with all its payments; a keypad sale opens the payment itself.",
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `A payment's detail has ${en("activity.links.title")}: its bill, money, document and refunds. Tap to move between them, with nothing to look up.`,
            },
            {
              kind: "paragraph",
              text: "A bill is listed on the day you opened it, but its money counts on the day it came in. A bill opened at 23:50 and paid at 0:10 is listed under yesterday, and its takings are in today's total.",
            },
            {
              kind: "note",
              tone: "tip",
              text: `Do you close after midnight? In ${en("nav.settings")} › ${en("settings.salesGroup")} › ${en("settings.dayEnd.title")}, pick an hour, such as 4:00. Everything before it then belongs to the day before, in [statistics](statistiky) too.`,
            },
          ],
        },
        {
          id: "co-chybi",
          title: "What needs attention",
          blocks: [
            {
              kind: "paragraph",
              text: "A paid sale with its money and its document has no label. The rest stands out at once, or you pick it with a filter at the top:",
            },
            {
              kind: "list",
              items: [
                `${en("activity.filter.missingDocument")}: the sale waits for your decision or for a missing detail. More in [When to issue a document](kdy-vystavit-doklad).`,
                `${en("activity.filter.missingMoney")}: the payment is not confirmed yet, most often a bank transfer. The filter covers the last 40 days. How to match the money is in [Transactions and matching payments](transakce).`,
                `${en("activity.filter.refunded")}: sales you gave money back for.`,
                `${en("activity.filter.open")}: bills not paid yet.`,
                `${en("activity.filter.discarded")}: bills discarded in the last 40 days.`,
                `The labels ${en("paymentHistory.billUnderpaid")} and ${en("paymentHistory.billOverpaid")} say that what was paid does not match the bill.`,
              ],
            },
          ],
        },
        {
          id: "export",
          title: "Exporting sales",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `In ${en("nav.activity")}, tap the download icon at the top right (${en("activity.salesExport.title")}).`,
                },
                {
                  text: `Pick a period, such as ${en("accountingExport.period.lastMonth")} or ${en("accountingExport.period.day")}.`,
                },
                {
                  text: `Choose ${en("accountingExport.detail.summary")} or ${en("accountingExport.detail.records")} and tap ${en("accountingExport.submit")}.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: "The CSV file opens in Excel. It holds every paid sale, with or without a document, and refunds as negative amounts. Your accountant needs a different file, described in [Records for your accountant](podklady-pro-ucetni).",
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
                  question: "Where did the Payments and Bills tabs go?",
                  answer: `They became one, ${en("activity.tabs.sales")}. Payments are in the detail of their bill; documents and money movements are under ${en("accounting.title")}.`,
                },
                {
                  question: "Who can see the sales?",
                  answer: `With the PIN lock on, a device with the ${en("access.permission.activity")} permission. The export needs ${en("access.permission.stats")}. More in [Several devices, PIN and permissions](vice-zarizeni).`,
                },
                {
                  question: "Why does a day have no totals?",
                  answer:
                    "The day is not fully loaded yet; scroll down. Totals are hidden while a filter is on, too.",
                },
                {
                  question: "Where do I see the takings of a month?",
                  answer:
                    "In [statistics](statistiky), right next to the sales.",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
