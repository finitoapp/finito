import { appLabels, appTexts, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")
const csText = appTexts("cs")
const skText = appTexts("sk")
const enText = appTexts("en")

/** Activity's statistics, and the expected cash at the end of the day. */
export const statistiky: HelpGuide = {
  category: "reports",
  updated: "2026-12-28",
  related: ["prehled-prodeju", "podklady-pro-ucetni", "spropitne"],
  content: {
    cs: {
      title: "Statistiky a konec dne",
      description:
        "Kde najdete tržby, spropitné a nejprodávanější položky, kolik má být večer v pokladně a co se kam počítá.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                `Statistiky najdete v ${cs("nav.activity")} › ${cs("activity.tabs.stats")}. Počítají platby ze všech zařízení podniku.`,
                "Ukazují tržby, spropitné, vratky, platební metody, nejprodávanější položky a rekapitulaci DPH za zvolené období.",
                "Každé číslo se srovnává se stejně dlouhým obdobím předtím.",
                "Kolik má být v pokladně, ukáže očekávaná hotovost. Uzávěrku dne dělat nemusíte.",
              ],
            },
          ],
        },
        {
          id: "prehled",
          title: "Přehled za období",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.activity")} › ${cs("activity.tabs.stats")}. Se zapnutým zámkem PINem je bez PINu vidí jen zařízení s oprávněním ${cs("access.permission.stats")}.`,
                },
                {
                  text: `Zvolte období. ${cs("stats.period.today")}, ${cs("stats.period.yesterday")}, ${cs("stats.period.last7Days")}, ${cs("stats.period.monthToDate")} od prvního dne v měsíci, nebo ${cs("stats.period.custom")} s datem od a do. Pod dlaždicemi je změna proti srovnávacímu období.`,
                  shot: {
                    name: "stats",
                    alt: "Statistiky za 7 dní s čistou tržbou a srovnáním",
                  },
                },
                {
                  text: `Sjeďte níž. Následují graf tržeb, platební metody, nejprodávanější položky a další přehledy.`,
                  shot: {
                    name: "stats-charts",
                    alt: "Graf tržeb po dnech a rozdělení podle platebních metod",
                  },
                },
              ],
            },
            {
              kind: "paragraph",
              text: `Dnešek se srovnává se stejným dnem před týdnem do stejné hodiny a čísla se průběžně obnovují. Ostatní období se načtou při otevření a znovu při každém návratu na obrazovku.`,
            },
          ],
        },
        {
          id: "co-ukazuji",
          title: "Co statistiky ukazují",
          blocks: [
            {
              kind: "list",
              items: [
                `${cs("stats.kpi.netRevenue")}: prodeje bez spropitného minus vratky. ${cs("stats.kpi.howCalculated")} ukáže výpočet.`,
                `${cs("stats.kpi.salesCount")} a ${cs("stats.kpi.averageSale")}: rozdělený účet se počítá za každou platbu zvlášť.`,
                `${cs("stats.kpi.breakdown.tips")} a ${cs("stats.kpi.breakdown.refunds")} mají vlastní dlaždice.`,
                `${cs("stats.openBills.title")}: kolik účtů je otevřených a co na nich je, bez ohledu na období.`,
                `${cs("stats.chart.title")}: po hodinách za jeden den, jinak po dnech. Spropitné leží nad prodeji a srovnání je v pozadí.`,
                `${cs("stats.methods.title")}: kolik přišlo hotově, kartou, převodem nebo bitcoinem.`,
                `${cs("stats.top.title")}: položky podle tržby nebo množství a kategorie. ${csText("stats.categories.note")}`,
                `${cs("stats.devices.title")}: tržby a počet prodejů každého zařízení.`,
                `${cs("stats.heatmap.title")}: dny v týdnu a hodiny, u období od 7 dní.`,
                `${cs("stats.signals.title")}: zrušené platby, zrušené účty s položkami a převody potvrzené ručně.`,
                `${cs("taxRecap.title")}: základ a DPH podle sazeb z uzavřených účtů.`,
              ],
            },
          ],
        },
        {
          id: "co-se-pocita",
          title: "Co se kam počítá",
          blocks: [
            {
              kind: "list",
              items: [
                "Platba se počítá do dne, kdy vznikla, i když peníze dorazily později.",
                "Vratka se počítá do dne, kdy jste peníze vrátili.",
                "Čekající a zrušené platby se nepočítají. Vypršelá platba, na kterou peníze přesto dorazily, se počítá.",
                "Položky, kategorie a DPH se berou z uzavřených účtů podle dne uzavření. Prodej z klávesnice položky nemá.",
                "Každá měna má vlastní čísla, mezi měnami se nic nesčítá.",
                `Zavíráte až po půlnoci? V ${cs("nav.settings")} › ${cs("settings.salesGroup")} › ${cs("settings.dayEnd.title")} zvolte hodinu a prodeje před ní se počítají do předchozího dne. Doklady a exporty zůstávají po kalendářních dnech.`,
              ],
            },
          ],
        },
        {
          id: "konec-dne",
          title: "Konec dne a hotovost",
          blocks: [
            {
              kind: "paragraph",
              text: "Uzávěrku dne dělat nemusíte, dny se počítají samy. Počáteční stav pokladny ani ruční vklad a výběr hotovosti aplikace zatím nemá. Na konci dne vám poslouží statistiky za dnešek.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete statistiky za dnešek. V ${cs("nav.activity")} › ${cs("activity.tabs.stats")} zvolte ${cs("stats.period.today")}.`,
                },
                {
                  text: `Najděte ${cs("stats.cash.title")}. ${cs("stats.cash.expected")} je ${cs("stats.cash.in")} i se spropitným minus ${cs("stats.cash.refunds")}.`,
                },
                {
                  text: "Spočítejte pokladnu. K očekávané hotovosti přičtěte hotovost, se kterou jste den začínali, a porovnejte se skutečností.",
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Zaokrouhlení i drobné, které vám zákazníci nechali, už v očekávané hotovosti jsou. Rozdíl o pár korun bývá tím, že zákazník nechal drobné a nikdo je nezadal jako spropitné.",
            },
            {
              kind: "paragraph",
              text: `Platební terminál uzavírá dávku zvlášť, v ${cs("nav.settings")} › ${cs("settings.payments")} › ${cs("settings.cardClosure.title")}. Na stav pokladny nemá vliv.`,
            },
          ],
        },
        {
          id: "historie",
          title: "Jednotlivé prodeje",
          blocks: [
            {
              kind: "paragraph",
              text: `Vedle statistik je v ${cs("nav.activity")} seznam ${cs("activity.tabs.sales")}: účty a prodeje z klávesnice po dnech, i s filtry na to, co potřebuje pozornost. Popisuje ho návod [Přehled prodejů](prehled-prodeju).`,
            },
          ],
        },
        {
          id: "export",
          title: "Podklady pro účetní",
          blocks: [
            {
              kind: "paragraph",
              text: `Účetní nepředávejte statistiky, ale soubor s doklady. Stáhnete ho po měsících v části ${cs("accounting.title")}, postup je v návodu [Podklady pro účetní](podklady-pro-ucetni). Prodeje pro vlastní kontrolu vyexportujete v ${cs("nav.activity")}.`,
            },
            {
              kind: "paragraph",
              text: `S [evidencí tržeb](nastaveni-eet) jde stáhnout seznam odeslaných tržeb: ${cs("nav.settings")} › ${cs("settings.taxesGroup")} › EET › ${cs("settings.eet.overview.advanced.title")} › ${cs("settings.eet.log.title")} › ${cs("settings.eet.log.export")}.`,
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
                  question: "Proč čistá tržba nesedí s hotovostí v pokladně?",
                  answer:
                    "Čistá tržba zahrnuje všechny platební metody a nezahrnuje spropitné. Pro pokladnu sledujte očekávanou hotovost, ke které přičtěte počáteční stav pokladny.",
                },
                {
                  question:
                    "Proč včerejší platba spadla do včerejška, i když zaplatila dnes?",
                  answer:
                    "Platba se počítá do dne, kdy vznikla. Den zaplacení rozhoduje jen u vratek.",
                },
                {
                  question: "Proč položky nedávají dohromady čistou tržbu?",
                  answer: csText("stats.categories.note"),
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Štatistiky a koniec dňa",
      description:
        "Kde nájdete tržby, prepitné a najpredávanejšie položky, koľko má byť večer v pokladnici a čo sa kam počíta.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                `Štatistiky nájdete v ${sk("nav.activity")} › ${sk("activity.tabs.stats")}. Počítajú platby zo všetkých zariadení podniku.`,
                "Ukazujú tržby, prepitné, vratky, platobné metódy, najpredávanejšie položky a rekapituláciu DPH za zvolené obdobie.",
                "Každé číslo sa porovnáva s rovnako dlhým obdobím predtým.",
                "Koľko má byť v pokladnici, ukáže očakávaná hotovosť. Uzávierku dňa robiť nemusíte.",
              ],
            },
          ],
        },
        {
          id: "prehled",
          title: "Prehľad za obdobie",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.activity")} › ${sk("activity.tabs.stats")}. So zapnutým zámkom PINom ich bez PINu vidí len zariadenie s oprávnením ${sk("access.permission.stats")}.`,
                },
                {
                  text: `Zvoľte obdobie. ${sk("stats.period.today")}, ${sk("stats.period.yesterday")}, ${sk("stats.period.last7Days")}, ${sk("stats.period.monthToDate")} od prvého dňa v mesiaci, alebo ${sk("stats.period.custom")} s dátumom od a do. Pod dlaždicami je zmena oproti porovnávaciemu obdobiu.`,
                  shot: {
                    name: "stats",
                    alt: "Štatistiky za 7 dní s čistou tržbou a porovnaním",
                  },
                },
                {
                  text: "Posuňte sa nižšie. Nasledujú graf tržieb, platobné metódy, najpredávanejšie položky a ďalšie prehľady.",
                  shot: {
                    name: "stats-charts",
                    alt: "Graf tržieb po dňoch a rozdelenie podľa platobných metód",
                  },
                },
              ],
            },
            {
              kind: "paragraph",
              text: "Dnešok sa porovnáva s rovnakým dňom pred týždňom do rovnakej hodiny a čísla sa priebežne obnovujú. Ostatné obdobia sa načítajú pri otvorení a znova pri každom návrate na obrazovku.",
            },
          ],
        },
        {
          id: "co-ukazuji",
          title: "Čo štatistiky ukazujú",
          blocks: [
            {
              kind: "list",
              items: [
                `${sk("stats.kpi.netRevenue")}: predaje bez prepitného mínus vratky. ${sk("stats.kpi.howCalculated")} ukáže výpočet.`,
                `${sk("stats.kpi.salesCount")} a ${sk("stats.kpi.averageSale")}: rozdelený účet sa počíta za každú platbu zvlášť.`,
                `${sk("stats.kpi.breakdown.tips")} a ${sk("stats.kpi.breakdown.refunds")} majú vlastné dlaždice.`,
                `${sk("stats.openBills.title")}: koľko účtov je otvorených a čo na nich je, bez ohľadu na obdobie.`,
                `${sk("stats.chart.title")}: po hodinách za jeden deň, inak po dňoch. Prepitné leží nad predajmi a porovnanie je v pozadí.`,
                `${sk("stats.methods.title")}: koľko prišlo v hotovosti, kartou, prevodom alebo bitcoinom.`,
                `${sk("stats.top.title")}: položky podľa tržby alebo množstva a kategórie. ${skText("stats.categories.note")}`,
                `${sk("stats.devices.title")}: tržby a počet predajov každého zariadenia.`,
                `${sk("stats.heatmap.title")}: dni v týždni a hodiny, pri obdobiach od 7 dní.`,
                `${sk("stats.signals.title")}: zrušené platby, zrušené účty s položkami a prevody potvrdené ručne.`,
                `${sk("taxRecap.title")}: základ a DPH podľa sadzieb z uzavretých účtov.`,
              ],
            },
          ],
        },
        {
          id: "co-se-pocita",
          title: "Čo sa kam počíta",
          blocks: [
            {
              kind: "list",
              items: [
                "Platba sa počíta do dňa, keď vznikla, aj keď peniaze prišli neskôr.",
                "Vratka sa počíta do dňa, keď ste peniaze vrátili.",
                "Čakajúce a zrušené platby sa nepočítajú. Vypršaná platba, na ktorú peniaze aj tak prišli, sa počíta.",
                "Položky, kategórie a DPH sa berú z uzavretých účtov podľa dňa uzavretia. Predaj z klávesnice položky nemá.",
                "Každá mena má vlastné čísla, medzi menami sa nič nesčítava.",
                `Zatvárate až po polnoci? V ${sk("nav.settings")} › ${sk("settings.salesGroup")} › ${sk("settings.dayEnd.title")} zvoľte hodinu a predaje pred ňou sa počítajú do predchádzajúceho dňa. Doklady a exporty zostávajú po kalendárnych dňoch.`,
              ],
            },
          ],
        },
        {
          id: "konec-dne",
          title: "Koniec dňa a hotovosť",
          blocks: [
            {
              kind: "paragraph",
              text: "Uzávierku dňa robiť nemusíte, dni sa počítajú samy. Počiatočný stav pokladnice ani ručný vklad a výber hotovosti aplikácia zatiaľ nemá. Na konci dňa vám poslúžia štatistiky za dnešok.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte štatistiky za dnešok. V ${sk("nav.activity")} › ${sk("activity.tabs.stats")} zvoľte ${sk("stats.period.today")}.`,
                },
                {
                  text: `Nájdite ${sk("stats.cash.title")}. ${sk("stats.cash.expected")} je ${sk("stats.cash.in")} aj s prepitným mínus ${sk("stats.cash.refunds")}.`,
                },
                {
                  text: "Spočítajte pokladnicu. K očakávanej hotovosti pripočítajte hotovosť, s ktorou ste deň začínali, a porovnajte so skutočnosťou.",
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Zaokrúhlenie aj drobné, ktoré vám zákazníci nechali, už v očakávanej hotovosti sú. Malý rozdiel býva tým, že zákazník nechal drobné a nikto ich nezadal ako prepitné.",
            },
            {
              kind: "paragraph",
              text: `Platobný terminál uzatvára dávku zvlášť, v ${sk("nav.settings")} › ${sk("settings.payments")} › ${sk("settings.cardClosure.title")}. Na stav pokladnice nemá vplyv.`,
            },
          ],
        },
        {
          id: "historie",
          title: "Jednotlivé predaje",
          blocks: [
            {
              kind: "paragraph",
              text: `Vedľa štatistík je v ${sk("nav.activity")} zoznam ${sk("activity.tabs.sales")}: účty a predaje z klávesnice po dňoch, aj s filtrami na to, čo potrebuje pozornosť. Opisuje ho návod [Prehľad predajov](prehled-prodeju).`,
            },
          ],
        },
        {
          id: "export",
          title: "Podklady pre účtovníka",
          blocks: [
            {
              kind: "paragraph",
              text: `Účtovníkovi nedávajte štatistiky, ale súbor s dokladmi. Stiahnete ho po mesiacoch v časti ${sk("accounting.title")}, postup je v návode [Podklady pre účtovníka](podklady-pro-ucetni). Predaje pre vlastnú kontrolu vyexportujete v ${sk("nav.activity")}.`,
            },
            {
              kind: "paragraph",
              text: `S [evidenciou tržieb](nastaveni-eet) sa dá stiahnuť zoznam odoslaných tržieb: ${sk("nav.settings")} › ${sk("settings.taxesGroup")} › EET › ${sk("settings.eet.overview.advanced.title")} › ${sk("settings.eet.log.title")} › ${sk("settings.eet.log.export")}.`,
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
                  question:
                    "Prečo čistá tržba nesedí s hotovosťou v pokladnici?",
                  answer:
                    "Čistá tržba zahŕňa všetky platobné metódy a nezahŕňa prepitné. Pre pokladnicu sledujte očakávanú hotovosť, ku ktorej pripočítajte počiatočný stav pokladnice.",
                },
                {
                  question:
                    "Prečo včerajšia platba patrí do včerajška, hoci ju zaplatili dnes?",
                  answer:
                    "Platba sa počíta do dňa, keď vznikla. Deň zaplatenia rozhoduje len pri vratkách.",
                },
                {
                  question: "Prečo položky nedávajú dokopy čistú tržbu?",
                  answer: skText("stats.categories.note"),
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Statistics and the end of the day",
      description:
        "Where to find sales, tips and best sellers, how much cash should be in the drawer at night, and what counts where.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                `Statistics are in ${en("nav.activity")} › ${en("activity.tabs.stats")}. They count the payments of every device of your business.`,
                "They show sales, tips, refunds, payment methods, best sellers and the VAT breakdown for the period you choose.",
                "Each figure is compared with an equally long period just before.",
                "The expected cash tells you what should be in the drawer. You don't have to close the day.",
              ],
            },
          ],
        },
        {
          id: "prehled",
          title: "An overview of a period",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.activity")} › ${en("activity.tabs.stats")}. With the PIN lock on, only a device with the ${en("access.permission.stats")} permission sees them without the PIN.`,
                },
                {
                  text: `Choose a period. ${en("stats.period.today")}, ${en("stats.period.yesterday")}, ${en("stats.period.last7Days")}, ${en("stats.period.monthToDate")} from the first of the month, or ${en("stats.period.custom")} with a from and a to date. Each tile shows the change against the comparison period.`,
                  shot: {
                    name: "stats",
                    alt: "Statistics for 7 days with net revenue and the comparison",
                  },
                },
                {
                  text: "Scroll down. Next come the sales chart, the payment methods, the best sellers and more.",
                  shot: {
                    name: "stats-charts",
                    alt: "The daily sales chart and the split by payment method",
                  },
                },
              ],
            },
            {
              kind: "paragraph",
              text: "Today is compared with the same weekday a week earlier, up to the same time, and its figures update as you sell. Other periods load when you open them and again each time you come back to the screen.",
            },
          ],
        },
        {
          id: "co-ukazuji",
          title: "What the statistics show",
          blocks: [
            {
              kind: "list",
              items: [
                `${en("stats.kpi.netRevenue")}: sales without tips, minus refunds. ${en("stats.kpi.howCalculated")} shows the sum.`,
                `${en("stats.kpi.salesCount")} and ${en("stats.kpi.averageSale")}: a split bill counts once for each of its payments.`,
                `${en("stats.kpi.breakdown.tips")} and ${en("stats.kpi.breakdown.refunds")} have tiles of their own.`,
                `${en("stats.openBills.title")}: how many bills are open and what is on them, whatever the period.`,
                `${en("stats.chart.title")}: by the hour for a single day, by the day otherwise. Tips sit on top of sales, with the comparison behind.`,
                `${en("stats.methods.title")}: how much came in cash, by card, by transfer or in bitcoin.`,
                `${en("stats.top.title")}: items by revenue or by quantity, and categories. ${enText("stats.categories.note")}`,
                `${en("stats.devices.title")}: the sales and number of sales of each device.`,
                `${en("stats.heatmap.title")}: weekdays by hour, for periods of 7 days or more.`,
                `${en("stats.signals.title")}: cancelled payments, cancelled bills with items on them, and transfers confirmed by hand.`,
                `${en("taxRecap.title")}: the base and VAT per rate, from closed bills.`,
              ],
            },
          ],
        },
        {
          id: "co-se-pocita",
          title: "What counts where",
          blocks: [
            {
              kind: "list",
              items: [
                "A payment counts on the day it was created, even if the money arrived later.",
                "A refund counts on the day you paid it out.",
                "Pending and cancelled payments don't count. An expired payment that still received money does.",
                "Items, categories and VAT come from closed bills, by the day they closed. A sale from the keypad has no items.",
                "Each currency has figures of its own; nothing is added across currencies.",
                `Do you close after midnight? In ${en("nav.settings")} › ${en("settings.salesGroup")} › ${en("settings.dayEnd.title")}, pick an hour, and sales before it count to the day before. Documents and exports keep calendar days.`,
              ],
            },
          ],
        },
        {
          id: "konec-dne",
          title: "The end of the day and cash",
          blocks: [
            {
              kind: "paragraph",
              text: "You don't have to close the day, days count themselves. The app has no opening float or recording of cash put in or taken out yet. At the end of the day, use the statistics for today.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Open today's statistics. In ${en("nav.activity")} › ${en("activity.tabs.stats")}, choose ${en("stats.period.today")}.`,
                },
                {
                  text: `Find ${en("stats.cash.title")}. ${en("stats.cash.expected")} is ${en("stats.cash.in")}, tips included, minus ${en("stats.cash.refunds")}.`,
                },
                {
                  text: "Count the drawer. Add the cash you started the day with to the expected cash, and compare with what is there.",
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Rounding and the change customers left you are already in the expected cash. A small difference usually means a customer left the change and nobody entered it as a tip.",
            },
            {
              kind: "paragraph",
              text: `A card terminal closes its batch separately, in ${en("nav.settings")} › ${en("settings.payments")} › ${en("settings.cardClosure.title")}. That doesn't affect the drawer.`,
            },
          ],
        },
        {
          id: "historie",
          title: "Single sales",
          blocks: [
            {
              kind: "paragraph",
              text: `Next to the statistics, ${en("nav.activity")} has the ${en("activity.tabs.sales")} list: bills and keypad sales by day, with filters for whatever needs attention. The guide [Your sales](prehled-prodeju) describes it.`,
            },
          ],
        },
        {
          id: "export",
          title: "Records for your accountant",
          blocks: [
            {
              kind: "paragraph",
              text: `Don't send your accountant the statistics; send the file with your documents. You download it month by month under ${en("accounting.title")}, as [Records for your accountant](podklady-pro-ucetni) explains. Sales for a check of your own are exported in ${en("nav.activity")}.`,
            },
            {
              kind: "paragraph",
              text: `With [EET](nastaveni-eet) on, you can download the list of reported sales: ${en("nav.settings")} › ${en("settings.taxesGroup")} › EET › ${en("settings.eet.overview.advanced.title")} › ${en("settings.eet.log.title")} › ${en("settings.eet.log.export")}.`,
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
                  question:
                    "Why doesn't net revenue match the cash in the drawer?",
                  answer:
                    "Net revenue covers every payment method and leaves tips out. For the drawer, look at the expected cash and add the cash you started with.",
                },
                {
                  question:
                    "Why does yesterday's payment count for yesterday when it was paid today?",
                  answer:
                    "A payment counts on the day it was created. The day money moved matters only for refunds.",
                },
                {
                  question: "Why don't the items add up to net revenue?",
                  answer: enText("stats.categories.note"),
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
