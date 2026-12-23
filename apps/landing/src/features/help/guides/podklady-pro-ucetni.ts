import { appLabels, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")

/** The accountant's documents of a month: seen in Accounting, exported as CSV. */
export const podkladyProUcetni: HelpGuide = {
  category: "reports",
  updated: "2026-12-23",
  related: ["doklady", "statistiky", "cislovani-dokladu", "vice-cinnosti"],
  content: {
    cs: {
      title: "Podklady pro účetní",
      description:
        "Jak z aplikace {appName} poslat účetní doklady za měsíc: souhrn po dnech k zaúčtování, jednotlivé doklady pro kontrolní hlášení a export prodejů.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                `Doklady za měsíc, DPH podle sazeb a číselné řady najdete v ${cs("nav.accounting")} › ${cs("accounting.tabs.documents")}.`,
                `Tlačítko ${cs("accountingExport.title")} z nich udělá soubor CSV, který účetní pošlete.`,
                `${cs("accountingExport.detail.summary")} slouží k zaúčtování denních tržeb, ${cs("accountingExport.detail.records")} ke kontrolnímu hlášení.`,
                `Export obsahuje jen vystavené doklady. Všechny zaplacené prodeje, i ty bez dokladu, stáhnete v ${cs("nav.activity")}.`,
                "Žádnou uzávěrku kvůli tomu dělat nemusíte. Období si vyberete podle data.",
              ],
            },
          ],
        },
        {
          id: "ucetnictvi",
          title: "Kde doklady najdete",
          blocks: [
            {
              kind: "paragraph",
              text: `Sekci ${cs("nav.accounting")} vidí zařízení s oprávněním ${cs("access.permission.admin")}. V nabídce se objeví, jakmile zapnete [doklady](doklady) nebo přijmete první peníze.`,
            },
            {
              kind: "list",
              items: [
                "Nahoře přepínáte měsíce. Pod nimi je základ a DPH každé sazby, celkem za měsíc podle způsobu platby a zvlášť spropitné, zaokrouhlení a přeplatky.",
                `${cs("activity.documents.series.title")} ukazují první a poslední číslo dokladu z každého zařízení a jestli řada nemá mezeru.`,
                `${cs("activity.documents.filter.all")} je seznam dokladů, ${cs("activity.documents.filter.corrective")} jen opravné doklady k vráceným penězům.`,
                `${cs("activity.documents.filter.summary")} ukáže přesně to, co bude v exportu: tržby každého dne sečtené podle druhu dokladu a způsobu platby.`,
                "Čekají-li některé platby na doklad, je u měsíce tlačítko s jejich počtem. Vyřešte je dřív, než export pošlete.",
              ],
            },
          ],
        },
        {
          id: "export",
          title: "Jak export poslat",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.accounting")} › ${cs("accounting.tabs.documents")} a vyberte měsíc.`,
                  shot: {
                    name: "accounting-documents",
                    alt: "Doklady za měsíc se součty DPH, číselnou řadou a tlačítkem exportu",
                  },
                },
                {
                  text: `Klepněte na ${cs("accountingExport.title")}. Období odpovídá zobrazenému měsíci. Můžete zvolit i ${cs("accountingExport.period.lastMonth")}, ${cs("accountingExport.period.thisMonth")}, jeden ${cs("accountingExport.period.day")}, nebo ${cs("accountingExport.period.custom")} období.`,
                },
                {
                  text: `Vyberte ${cs("accountingExport.detail.summary")}, nebo ${cs("accountingExport.detail.records")}. Rozdíl vysvětluje otazník vedle volby i další část návodu.`,
                  shot: {
                    name: "accounting-export",
                    alt: "Export pro účetní s volbou období a podrobnosti",
                  },
                },
                {
                  text: `Klepněte na ${cs("accountingExport.submit")}. V telefonu vyberete, kam soubor poslat, třeba do e-mailu. V prohlížeči se stáhne.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Zeptejte se účetní, který ze souborů chce dostávat. Když si nejste jistí, pošlete souhrn i jednotlivé záznamy.",
            },
          ],
        },
        {
          id: "souhrn-a-zaznamy",
          title: "Souhrn, nebo jednotlivé záznamy",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `${cs("accountingExport.detail.summary")}: jeden řádek za den, druh dokladu a způsob platby. Sloupce mají základ a DPH pro každou vaši sazbu, zvlášť je spropitné, zaokrouhlení a přeplatek. Den je den uskutečnění plnění (DUZP).`,
                  shot: {
                    name: "accounting-summary",
                    alt: "Souhrn po dnech s tržbami podle druhu dokladu a způsobu platby",
                  },
                },
                {
                  text: `${cs("accountingExport.detail.records")}: každý doklad zvlášť, s odběratelem, jeho IČO a DIČ a s číslem opravovaného dokladu. Z nich se dělá kontrolní hlášení.`,
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Daňový doklad pro firmu má i v souhrnu vlastní řádek s odběratelem. Do denní tržby se nepočítá, aby se nezaúčtoval dvakrát.",
                "Když účtenku později nahradí daňový doklad pro firmu, export s tím dokladem původní účtenku odečte záporným řádkem. Může proto obsahovat i den z dřívějšího měsíce.",
                "Názvy souborů se liší, třeba doklady-souhrn-… a doklady-…, takže si je nespletete.",
                "Soubor je CSV v češtině se středníky a desetinnou čárkou. Otevře ho Excel i LibreOffice.",
              ],
            },
          ],
        },
        {
          id: "export-prodeju",
          title: "Export prodejů",
          blocks: [
            {
              kind: "paragraph",
              text: `Pro vlastní přehled nebo kontrolu pokladny stáhnete i všechny zaplacené prodeje, s dokladem i bez něj. V ${cs("nav.activity")} klepněte vpravo nahoře na ikonu stažení (${cs("activity.salesExport.title")}). Období a podrobnost se volí stejně.`,
            },
            {
              kind: "list",
              items: [
                "Prodej patří do dne, kdy vznikl. Vrácené peníze do dne, kdy jste je vrátili, a mají zápornou částku.",
                "Jednotlivé záznamy uvádějí i čas, stůl, způsob platby a číslo dokladu.",
                `Export smí stáhnout zařízení s oprávněním ${cs("access.permission.stats")} a funguje v každé zemi, nejen v Česku.`,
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
                  question: "Proč v exportu pro účetní chybí platba?",
                  answer:
                    "Nemá doklad. Buď ho podle nastavení nedostala, nebo na něco čeká. Otevřete její detail, kde je důvod i tlačítko k vystavení. Víc v návodu [Kdy vystavit doklad](kdy-vystavit-doklad).",
                },
                {
                  question: "Tlačítko pro export nevidím. Proč?",
                  answer: `Export pro účetní je jen pro podnik v Česku. Zemi nastavíte v ${cs("nav.settings")} › ${cs("settings.business.title")}.`,
                },
                {
                  question: "Jde tržby rozdělit třeba na kavárnu a obchod?",
                  answer:
                    "Ano, podle činností. Je to zatím experimentální funkce. Postup je v návodu [Kavárna a obchod pod jedním IČO](vice-cinnosti).",
                },
                {
                  question: "Posílá se export účetní sám?",
                  answer:
                    "Ne. Každý měsíc ho vytvoříte a pošlete ručně. Můžete ho vytvořit kolikrát chcete, nic se tím nemění.",
                },
                {
                  question: "Sedí platby kartou s výpisem z banky?",
                  answer:
                    "Aplikace počítá platbu kartou ke dni zaplacení. Poskytovatel terminálu peníze posílá po své uzávěrce, takže na výpisu mohou být o den později a snížené o poplatek.",
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Podklady pre účtovníka",
      description:
        "Ako z aplikácie {appName} poslať účtovníkovi doklady za mesiac: súhrn po dňoch na zaúčtovanie, jednotlivé doklady pre kontrolné hlásenie a export predajov.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                `Doklady za mesiac, DPH podľa sadzieb a číselné rady nájdete v ${sk("nav.accounting")} › ${sk("accounting.tabs.documents")}.`,
                `Tlačidlo ${sk("accountingExport.title")} z nich urobí súbor CSV, ktorý účtovníkovi pošlete.`,
                `${sk("accountingExport.detail.summary")} slúži na zaúčtovanie denných tržieb, ${sk("accountingExport.detail.records")} na kontrolné hlásenie.`,
                `Export obsahuje len vystavené doklady. Všetky zaplatené predaje, aj tie bez dokladu, stiahnete v ${sk("nav.activity")}.`,
                "Žiadnu uzávierku kvôli tomu robiť nemusíte. Obdobie si vyberiete podľa dátumu.",
              ],
            },
          ],
        },
        {
          id: "ucetnictvi",
          title: "Kde doklady nájdete",
          blocks: [
            {
              kind: "paragraph",
              text: `Sekciu ${sk("nav.accounting")} vidí zariadenie s oprávnením ${sk("access.permission.admin")}. V ponuke sa objaví, hneď ako zapnete [doklady](doklady) alebo prijmete prvé peniaze.`,
            },
            {
              kind: "list",
              items: [
                "Hore prepínate mesiace. Pod nimi je základ a DPH každej sadzby, spolu za mesiac podľa spôsobu platby a zvlášť prepitné, zaokrúhlenie a preplatky.",
                `${sk("activity.documents.series.title")} ukazujú prvé a posledné číslo dokladu z každého zariadenia a či rad nemá medzeru.`,
                `${sk("activity.documents.filter.all")} je zoznam dokladov, ${sk("activity.documents.filter.corrective")} len opravné doklady k vráteným peniazom.`,
                `${sk("activity.documents.filter.summary")} ukáže presne to, čo bude v exporte: tržby každého dňa spočítané podľa druhu dokladu a spôsobu platby.`,
                "Ak niektoré platby čakajú na doklad, je pri mesiaci tlačidlo s ich počtom. Vyriešte ich skôr, ako export pošlete.",
              ],
            },
          ],
        },
        {
          id: "export",
          title: "Ako export poslať",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.accounting")} › ${sk("accounting.tabs.documents")} a vyberte mesiac.`,
                  shot: {
                    name: "accounting-documents",
                    alt: "Doklady za mesiac so súčtami DPH, číselným radom a tlačidlom exportu",
                  },
                },
                {
                  text: `Ťuknite na ${sk("accountingExport.title")}. Obdobie zodpovedá zobrazenému mesiacu. Môžete zvoliť aj ${sk("accountingExport.period.lastMonth")}, ${sk("accountingExport.period.thisMonth")}, jeden ${sk("accountingExport.period.day")} alebo ${sk("accountingExport.period.custom")} obdobie.`,
                },
                {
                  text: `Vyberte ${sk("accountingExport.detail.summary")} alebo ${sk("accountingExport.detail.records")}. Rozdiel vysvetľuje otáznik vedľa voľby aj ďalšia časť návodu.`,
                  shot: {
                    name: "accounting-export",
                    alt: "Export pre účtovníka s voľbou obdobia a podrobnosti",
                  },
                },
                {
                  text: `Ťuknite na ${sk("accountingExport.submit")}. V telefóne vyberiete, kam súbor poslať, napríklad do e-mailu. V prehliadači sa stiahne.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Opýtajte sa účtovníka, ktorý zo súborov chce dostávať. Ak si nie ste istí, pošlite súhrn aj jednotlivé záznamy.",
            },
          ],
        },
        {
          id: "souhrn-a-zaznamy",
          title: "Súhrn alebo jednotlivé záznamy",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `${sk("accountingExport.detail.summary")}: jeden riadok za deň, druh dokladu a spôsob platby. Stĺpce majú základ a DPH pre každú vašu sadzbu, zvlášť je prepitné, zaokrúhlenie a preplatok. Deň je deň uskutočnenia plnenia (DUZP).`,
                  shot: {
                    name: "accounting-summary",
                    alt: "Súhrn po dňoch s tržbami podľa druhu dokladu a spôsobu platby",
                  },
                },
                {
                  text: `${sk("accountingExport.detail.records")}: každý doklad zvlášť, s odberateľom, jeho IČO a DIČ a s číslom opravovaného dokladu. Z nich sa robí kontrolné hlásenie.`,
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Daňový doklad pre firmu má aj v súhrne vlastný riadok s odberateľom. Do dennej tržby sa nepočíta, aby sa nezaúčtoval dvakrát.",
                "Keď účtenku neskôr nahradí daňový doklad pre firmu, export s tým dokladom pôvodnú účtenku odpočíta záporným riadkom. Môže preto obsahovať aj deň zo skoršieho mesiaca.",
                "Názvy súborov sa líšia, napríklad doklady-souhrn-… a doklady-…, takže si ich nepomýlite.",
                "Súbor je CSV v češtine s bodkočiarkami a desatinnou čiarkou. Otvorí ho Excel aj LibreOffice.",
              ],
            },
          ],
        },
        {
          id: "export-prodeju",
          title: "Export predajov",
          blocks: [
            {
              kind: "paragraph",
              text: `Pre vlastný prehľad alebo kontrolu pokladnice stiahnete aj všetky zaplatené predaje, s dokladom aj bez neho. V ${sk("nav.activity")} ťuknite vpravo hore na ikonu stiahnutia (${sk("activity.salesExport.title")}). Obdobie a podrobnosť sa volia rovnako.`,
            },
            {
              kind: "list",
              items: [
                "Predaj patrí do dňa, keď vznikol. Vrátené peniaze do dňa, keď ste ich vrátili, a majú zápornú sumu.",
                "Jednotlivé záznamy uvádzajú aj čas, stôl, spôsob platby a číslo dokladu.",
                `Export smie stiahnuť zariadenie s oprávnením ${sk("access.permission.stats")} a funguje v každej krajine, nielen v Česku.`,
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
                  question: "Prečo v exporte pre účtovníka chýba platba?",
                  answer:
                    "Nemá doklad. Buď ho podľa nastavenia nedostala, alebo na niečo čaká. Otvorte jej detail, kde je dôvod aj tlačidlo na vystavenie. Viac v návode [Kedy vystaviť doklad](kdy-vystavit-doklad).",
                },
                {
                  question: "Tlačidlo na export nevidím. Prečo?",
                  answer: `Export pre účtovníka je len pre podnik v Česku. Krajinu nastavíte v ${sk("nav.settings")} › ${sk("settings.business.title")}.`,
                },
                {
                  question:
                    "Dajú sa tržby rozdeliť napríklad na kaviareň a obchod?",
                  answer:
                    "Áno, podľa činností. Je to zatiaľ experimentálna funkcia. Postup je v návode [Kaviareň a obchod pod jedným IČO](vice-cinnosti).",
                },
                {
                  question: "Posiela sa export účtovníkovi sám?",
                  answer:
                    "Nie. Každý mesiac ho vytvoríte a pošlete ručne. Môžete ho vytvoriť, koľkokrát chcete, nič sa tým nemení.",
                },
                {
                  question: "Sedia platby kartou s výpisom z banky?",
                  answer:
                    "Aplikácia počíta platbu kartou ku dňu zaplatenia. Poskytovateľ terminálu peniaze posiela po svojej uzávierke, takže na výpise môžu byť o deň neskôr a znížené o poplatok.",
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Papers for your accountant",
      description:
        "How to send your accountant a month's documents from {appName}: a summary by day to book, single documents for the VAT control statement, and an export of sales.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                `A month's documents, VAT by rate and number series are in ${en("nav.accounting")} › ${en("accounting.tabs.documents")}.`,
                `The ${en("accountingExport.title")} button turns them into a CSV file to send.`,
                `${en("accountingExport.detail.summary")} is for booking each day's takings, ${en("accountingExport.detail.records")} for the Czech VAT control statement.`,
                `The export holds issued documents only. Every paid sale, with a document or without, can be downloaded in ${en("nav.activity")}.`,
                "There is no closing to make first. You choose the period by date.",
              ],
            },
          ],
        },
        {
          id: "ucetnictvi",
          title: "Where the documents are",
          blocks: [
            {
              kind: "paragraph",
              text: `${en("nav.accounting")} is shown to devices with the ${en("access.permission.admin")} permission. It appears in the menu once you switch on [documents](doklady) or take your first money.`,
            },
            {
              kind: "list",
              items: [
                "Switch months at the top. Below are the base and VAT of each rate, the month's total by way of payment, and tips, rounding and overpayments apart.",
                `${en("activity.documents.series.title")} show the first and last document number of each device and whether the series has a gap.`,
                `${en("activity.documents.filter.all")} lists the documents, ${en("activity.documents.filter.corrective")} only those correcting refunded money.`,
                `${en("activity.documents.filter.summary")} shows exactly what the export will hold: each day's takings summed by kind of document and way of payment.`,
                "When payments still wait for a document, a button beside the month counts them. Settle them before you send the export.",
              ],
            },
          ],
        },
        {
          id: "export",
          title: "How to send the export",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.accounting")} › ${en("accounting.tabs.documents")} and pick the month.`,
                  shot: {
                    name: "accounting-documents",
                    alt: "A month's documents with VAT totals, the number series and the export button",
                  },
                },
                {
                  text: `Tap ${en("accountingExport.title")}. The period is the month you were looking at. You can also pick ${en("accountingExport.period.lastMonth")}, ${en("accountingExport.period.thisMonth")}, a single ${en("accountingExport.period.day")}, or ${en("accountingExport.period.custom")} dates.`,
                },
                {
                  text: `Choose ${en("accountingExport.detail.summary")} or ${en("accountingExport.detail.records")}. The question mark beside the choice explains the difference, and so does the next part of this guide.`,
                  shot: {
                    name: "accounting-export",
                    alt: "The export for the accountant with its period and detail",
                  },
                },
                {
                  text: `Tap ${en("accountingExport.submit")}. A phone asks where to send the file, by e-mail for instance. A browser downloads it.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Ask your accountant which of the files they want. When in doubt, send both the summary and the single records.",
            },
          ],
        },
        {
          id: "souhrn-a-zaznamy",
          title: "Summary or single records",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `${en("accountingExport.detail.summary")}: one row per day, kind of document and way of payment. It has a base and a VAT column for each of your rates, and tips, rounding and overpayments apart. The day is the day of supply.`,
                  shot: {
                    name: "accounting-summary",
                    alt: "The summary by day with takings by kind of document and way of payment",
                  },
                },
                {
                  text: `${en("accountingExport.detail.records")}: every document on its own, with the buyer, their company and VAT numbers and the number of the document it corrects. The control statement is made from these.`,
                },
              ],
            },
            {
              kind: "list",
              items: [
                "A tax document for a company has a row of its own in the summary too, naming the buyer. It is left out of the day's takings, so it is not booked twice.",
                "When a tax document for a company later replaces a receipt, the export holding it takes the receipt back on a negative row. So it may hold a day of an earlier month.",
                "The file names differ, doklady-souhrn-… and doklady-…, so you cannot mix them up.",
                "The file is a CSV in Czech, with semicolons and decimal commas. Excel and LibreOffice open it.",
              ],
            },
          ],
        },
        {
          id: "export-prodeju",
          title: "Exporting sales",
          blocks: [
            {
              kind: "paragraph",
              text: `For your own overview or to check the till, you can download every paid sale, with a document or without. In ${en("nav.activity")}, tap the download icon at the top right (${en("activity.salesExport.title")}). The period and the detail work the same way.`,
            },
            {
              kind: "list",
              items: [
                "A sale belongs to the day it was made. Refunded money belongs to the day you returned it and has a negative amount.",
                "Single records also give the time, table, way of payment and document number.",
                `A device with the ${en("access.permission.stats")} permission can download it, and it works in every country, not only in Czechia.`,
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
                  question:
                    "Why is a payment missing from the accountant's export?",
                  answer:
                    "It has no document. Either your settings gave it none, or it waits for something. Open its detail: the reason is there, and so is the button to issue one. More in [When to issue a document](kdy-vystavit-doklad).",
                },
                {
                  question: "I cannot see the export button. Why?",
                  answer: `The export for the accountant is for businesses in Czechia only. Set the country in ${en("nav.settings")} › ${en("settings.business.title")}.`,
                },
                {
                  question:
                    "Can takings be split, say between a café and a shop?",
                  answer:
                    "Yes, by business activity. It is still an experimental feature. The steps are in [A café and a shop in one business](vice-cinnosti).",
                },
                {
                  question: "Is the export sent to my accountant by itself?",
                  answer:
                    "No. You make it and send it each month. Make it as often as you like, it changes nothing.",
                },
                {
                  question: "Do card payments match the bank statement?",
                  answer:
                    "The app counts a card payment on the day it was paid. The terminal's provider sends the money after its own batch closes, so the statement may show it a day later and less a fee.",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
