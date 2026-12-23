import { appLabels, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")

/** Business activities, an experimental feature: one business's takings split for the accountant. */
export const viceCinnosti: HelpGuide = {
  category: "advanced",
  updated: "2026-12-23",
  related: ["podklady-pro-ucetni", "polozky-a-dph", "prodej-castkou"],
  content: {
    cs: {
      title: "Kavárna a obchod pod jedním IČO",
      description:
        "Jak v aplikaci {appName} rozdělit tržby podle činností, třeba na kavárnu a obchod, a předat je účetní v jednom exportu.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "note",
              tone: "warning",
              text: "Činnosti jsou experimentální funkce. Ještě nejsou hotové a mohou se změnit. Než se na ně spolehnete v účetnictví, zkontrolujte s účetní první export.",
            },
            {
              kind: "list",
              items: [
                "Každé položce v katalogu nebo dlaždici numpadu určíte činnost, třeba Kavárna nebo Obchod.",
                "Prodáváte pořád stejně. Na jednom účtu může být káva i hrnek.",
                `Souhrn v ${cs("nav.accounting")} i exporty pak rozdělí tržby podle činností.`,
                `Co činnost nemá, patří pod výchozí. Ta se jmenuje ${cs("catalog.items.form.businessActivity.defaultName")}, dokud ji nepřejmenujete.`,
                "Máte-li dvě různá IČO, založte místo toho [dva podniky](vice-podniku).",
              ],
            },
          ],
        },
        {
          id: "zapnuti",
          title: "Jak činnosti zapnout",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.about.title")} a v části ${cs("settings.developers")} klepněte na ${cs("settings.features.title")}.`,
                },
                {
                  text: `Zapněte ${cs("settings.features.businessActivities")}. Platí to pro všechna zařízení účtu.`,
                  shot: {
                    name: "experimental-features",
                    alt: "Experimentální funkce se zapnutým přepínačem Činnosti",
                  },
                },
              ],
            },
          ],
        },
        {
          id: "polozky",
          title: "Jak položce určit činnost",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.salesGroup")} › ${cs("catalog.items.title")} a klepněte na položku. Pole ${cs("catalog.items.form.businessActivity.label")} je pod kategorií.`,
                },
                {
                  text: "Přejmenujte výchozí činnost. Klepněte na pole, pak na tužku u výchozí činnosti a napište, co děláte hlavně, třeba Kavárna.",
                },
                {
                  text: "Přidejte druhou činnost. Klepněte na pole znovu, napište její název, třeba Obchod, a vyberte řádek, který ji přidá.",
                  shot: {
                    name: "item-activity",
                    alt: "Výběr činnosti položky: výchozí Kavárna a vybraný Obchod",
                  },
                },
                {
                  text: "U dalších položek obchodu už činnost jen vyberete. Položky kavárny měnit nemusíte, patří pod výchozí.",
                },
              ],
            },
          ],
        },
        {
          id: "dlazdice",
          title: "Prodej částkou a dlaždicemi",
          blocks: [
            {
              kind: "paragraph",
              text: "Neprodáváte z katalogu, ale píšete na numpadu částku? Činnost pak určuje dlaždice, na kterou klepnete. Udělejte si pro každou činnost aspoň jednu.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.salesGroup")} › ${cs("settings.homeScreen.title")} › ${cs("settings.keypadTiles.title")}. Hlavní obrazovka musí mít zapnutý režim ${cs("nav.numpad")}.`,
                },
                {
                  text: "Klepněte na dlaždici, kterou už máte, a pojmenujte ji podle toho, co prodává hlavní činnost, třeba Občerstvení. Činnost nechte výchozí.",
                },
                {
                  text: `Klepněte na ${cs("settings.keypadTiles.add")} a napište název, třeba Keramika. Plátce DPH vybere i sazbu. V poli ${cs("catalog.items.form.businessActivity.label")} zvolte Obchod a uložte.`,
                  shot: {
                    name: "tile-activity",
                    alt: "Nová dlaždice Keramika s vybranou činností Obchod",
                  },
                },
                {
                  text: "Při prodeji zadejte částku a klepněte na dlaždici. Zákazník může zaplatit kávu i hrnek najednou, každá částka půjde pod svou činnost.",
                  shot: {
                    name: "keypad-activities",
                    alt: "Numpad se dvěma dlaždicemi, každá má svou částku",
                  },
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Seznam dlaždic v nastavení ukazuje u každé i její činnost.",
                "Plátce DPH potřebuje dlaždici pro každou sazbu, kterou v dané činnosti prodává.",
                "Máte-li jedinou vlastní dlaždici, numpad ji neukazuje a pod její činnost jde každá částka.",
                "Bez vlastních dlaždic patří celý prodej z numpadu pod výchozí činnost.",
                "Víc o dlaždicích je v návodu [Prodej finální částkou](prodej-castkou).",
              ],
            },
          ],
        },
        {
          id: "export",
          title: "Co dostane účetní",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `V ${cs("nav.accounting")} › ${cs("accounting.tabs.documents")} zvolte ${cs("activity.documents.filter.summary")}. Každá činnost tu má svůj řádek. Klepněte na něj a uvidíte tržbu jen za ni. Částka vpravo u prvního řádku je za všechny činnosti dohromady.`,
                  shot: {
                    name: "accounting-activities",
                    alt: "Souhrn po dnech s tržbami rozdělenými na kavárnu a obchod",
                  },
                },
                {
                  text: `Klepněte na ${cs("accountingExport.title")} a pošlete soubor účetní. Celý postup je v návodu [Podklady pro účetní](podklady-pro-ucetni).`,
                },
              ],
            },
            {
              kind: "list",
              items: [
                "V souboru přibude poslední sloupec Činnost. Ostatní sloupce zůstanou, kde byly.",
                "Doklad, na kterém je káva i hrnek, má v jednotlivých záznamech řádek pro každou činnost.",
                "Tržbu jedné činnosti sečtěte ze sloupců se základem a DPH, u neplátce ze sloupce Bez DPH. Sloupec Celkem je vyplněný jen jednou, za všechny činnosti dohromady.",
                "Spropitné, zaokrouhlení a přeplatky patří pod výchozí činnost.",
                `Sloupec Činnost má i export prodejů v ${cs("nav.activity")}.`,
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
                  question: "Rozdělí se i dřívější prodeje?",
                  answer:
                    "Ne. Prodej si pamatuje činnost, kterou položka měla, když jste ji prodali. Všechno starší patří pod výchozí činnost. Nejlepší je začít prvního dne v měsíci.",
                },
                {
                  question: "Co když činnost přejmenuju nebo smažu?",
                  answer:
                    "Nový název se objeví i v exportech za starší období. Po smazání patří položky pod výchozí činnost, ale dřívější prodeje si tu smazanou v exportu nechají. Výchozí činnost smazat nejde.",
                },
                {
                  question: "Co se stane, když činnosti zase vypnu?",
                  answer:
                    "Pole u položek i sloupec v exportu zmizí. Nastavení se neztratí, po zapnutí se vrátí.",
                },
                {
                  question: "Uvidí činnost zákazník na účtence?",
                  answer: "Ne. Je jen ve vašem souhrnu a v exportech.",
                },
                {
                  question: "Experimentální funkce v nastavení nevidím. Proč?",
                  answer:
                    "Nejspíš máte otevřený demo účet, který je nemá. Přepněte do svého podniku.",
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Kaviareň a obchod pod jedným IČO",
      description:
        "Ako v aplikácii {appName} rozdeliť tržby podľa činností, napríklad na kaviareň a obchod, a odovzdať ich účtovníkovi v jednom exporte.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "note",
              tone: "warning",
              text: "Činnosti sú experimentálna funkcia. Ešte nie sú hotové a môžu sa zmeniť. Než sa na ne spoľahnete v účtovníctve, skontrolujte s účtovníkom prvý export.",
            },
            {
              kind: "list",
              items: [
                "Každej položke v katalógu alebo dlaždici numpadu určíte činnosť, napríklad Kaviareň alebo Obchod.",
                "Predávate stále rovnako. Na jednom účte môže byť káva aj hrnček.",
                `Súhrn v ${sk("nav.accounting")} aj exporty potom rozdelia tržby podľa činností.`,
                `Čo činnosť nemá, patrí pod predvolenú. Tá sa volá ${sk("catalog.items.form.businessActivity.defaultName")}, kým ju nepremenujete.`,
                "Ak máte dve rôzne IČO, založte namiesto toho [dva podniky](vice-podniku).",
              ],
            },
          ],
        },
        {
          id: "zapnuti",
          title: "Ako činnosti zapnúť",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.about.title")} a v časti ${sk("settings.developers")} ťuknite na ${sk("settings.features.title")}.`,
                },
                {
                  text: `Zapnite ${sk("settings.features.businessActivities")}. Platí to pre všetky zariadenia účtu.`,
                  shot: {
                    name: "experimental-features",
                    alt: "Experimentálne funkcie so zapnutým prepínačom Činnosti",
                  },
                },
              ],
            },
          ],
        },
        {
          id: "polozky",
          title: "Ako položke určiť činnosť",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.salesGroup")} › ${sk("catalog.items.title")} a ťuknite na položku. Pole ${sk("catalog.items.form.businessActivity.label")} je pod kategóriou.`,
                },
                {
                  text: "Premenujte predvolenú činnosť. Ťuknite na pole, potom na ceruzku pri predvolenej činnosti a napíšte, čo robíte hlavne, napríklad Kaviareň.",
                },
                {
                  text: "Pridajte druhú činnosť. Ťuknite na pole znova, napíšte jej názov, napríklad Obchod, a vyberte riadok, ktorý ju pridá.",
                  shot: {
                    name: "item-activity",
                    alt: "Výber činnosti položky: predvolená Kaviareň a vybraný Obchod",
                  },
                },
                {
                  text: "Pri ďalších položkách obchodu už činnosť len vyberiete. Položky kaviarne meniť nemusíte, patria pod predvolenú.",
                },
              ],
            },
          ],
        },
        {
          id: "dlazdice",
          title: "Predaj sumou a dlaždicami",
          blocks: [
            {
              kind: "paragraph",
              text: "Nepredávate z katalógu, ale píšete na numpade sumu? Činnosť potom určuje dlaždica, na ktorú ťuknete. Urobte si pre každú činnosť aspoň jednu.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.salesGroup")} › ${sk("settings.homeScreen.title")} › ${sk("settings.keypadTiles.title")}. Hlavná obrazovka musí mať zapnutý režim ${sk("nav.numpad")}.`,
                },
                {
                  text: "Ťuknite na dlaždicu, ktorú už máte, a pomenujte ju podľa toho, čo predáva hlavná činnosť, napríklad Občerstvenie. Činnosť nechajte predvolenú.",
                },
                {
                  text: `Ťuknite na ${sk("settings.keypadTiles.add")} a napíšte názov, napríklad Keramika. Platiteľ DPH vyberie aj sadzbu. V poli ${sk("catalog.items.form.businessActivity.label")} zvoľte Obchod a uložte.`,
                  shot: {
                    name: "tile-activity",
                    alt: "Nová dlaždica Keramika s vybranou činnosťou Obchod",
                  },
                },
                {
                  text: "Pri predaji zadajte sumu a ťuknite na dlaždicu. Zákazník môže zaplatiť kávu aj hrnček naraz, každá suma pôjde pod svoju činnosť.",
                  shot: {
                    name: "keypad-activities",
                    alt: "Numpad s dvoma dlaždicami, každá má svoju sumu",
                  },
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Zoznam dlaždíc v nastaveniach ukazuje pri každej aj jej činnosť.",
                "Platiteľ DPH potrebuje dlaždicu pre každú sadzbu, ktorú v danej činnosti predáva.",
                "Ak máte jedinú vlastnú dlaždicu, numpad ju neukazuje a pod jej činnosť ide každá suma.",
                "Bez vlastných dlaždíc patrí celý predaj z numpadu pod predvolenú činnosť.",
                "Viac o dlaždiciach je v návode [Predaj konečnou sumou](prodej-castkou).",
              ],
            },
          ],
        },
        {
          id: "export",
          title: "Čo dostane účtovník",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `V ${sk("nav.accounting")} › ${sk("accounting.tabs.documents")} zvoľte ${sk("activity.documents.filter.summary")}. Každá činnosť tu má svoj riadok. Ťuknite naň a uvidíte tržbu len za ňu. Suma vpravo pri prvom riadku je za všetky činnosti spolu.`,
                  shot: {
                    name: "accounting-activities",
                    alt: "Súhrn po dňoch s tržbami rozdelenými na kaviareň a obchod",
                  },
                },
                {
                  text: `Ťuknite na ${sk("accountingExport.title")} a pošlite súbor účtovníkovi. Celý postup je v návode [Podklady pre účtovníka](podklady-pro-ucetni).`,
                },
              ],
            },
            {
              kind: "list",
              items: [
                "V súbore pribudne posledný stĺpec Činnost. Ostatné stĺpce zostanú, kde boli.",
                "Doklad, na ktorom je káva aj hrnček, má v jednotlivých záznamoch riadok pre každú činnosť.",
                "Tržbu jednej činnosti spočítajte zo stĺpcov so základom a DPH, pri neplatiteľovi zo stĺpca Bez DPH. Stĺpec Celkem je vyplnený len raz, za všetky činnosti spolu.",
                "Prepitné, zaokrúhlenie a preplatky patria pod predvolenú činnosť.",
                `Stĺpec Činnost má aj export predajov v ${sk("nav.activity")}.`,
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
                  question: "Rozdelia sa aj skoršie predaje?",
                  answer:
                    "Nie. Predaj si pamätá činnosť, ktorú položka mala, keď ste ju predali. Všetko staršie patrí pod predvolenú činnosť. Najlepšie je začať prvý deň v mesiaci.",
                },
                {
                  question: "Čo ak činnosť premenujem alebo vymažem?",
                  answer:
                    "Nový názov sa objaví aj v exportoch za staršie obdobia. Po vymazaní patria položky pod predvolenú činnosť, ale skoršie predaje si tú vymazanú v exporte nechajú. Predvolená činnosť sa vymazať nedá.",
                },
                {
                  question: "Čo sa stane, keď činnosti zase vypnem?",
                  answer:
                    "Pole pri položkách aj stĺpec v exporte zmiznú. Nastavenie sa nestratí, po zapnutí sa vráti.",
                },
                {
                  question: "Uvidí činnosť zákazník na účtenke?",
                  answer: "Nie. Je len vo vašom súhrne a v exportoch.",
                },
                {
                  question:
                    "Experimentálne funkcie v nastaveniach nevidím. Prečo?",
                  answer:
                    "Najskôr máte otvorený demo účet, ktorý ich nemá. Prepnite do svojho podniku.",
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "A café and a shop in one business",
      description:
        "How to split your takings in {appName} by business activity, such as a café and a shop, and hand them to your accountant in one export.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "note",
              tone: "warning",
              text: "Business activities are an experimental feature. They are not finished and may change. Go through the first export with your accountant before you rely on them in your books.",
            },
            {
              kind: "list",
              items: [
                "You give each catalog item or keypad tile a business activity, such as Café or Shop.",
                "You sell as before. One bill can hold both a coffee and a mug.",
                `The summary in ${en("nav.accounting")} and the exports then split your takings by business activity.`,
                `Anything without one belongs to the default, called ${en("catalog.items.form.businessActivity.defaultName")} until you rename it.`,
                "If you trade under two company numbers, set up [two businesses](vice-podniku) instead.",
              ],
            },
          ],
        },
        {
          id: "zapnuti",
          title: "Turning business activities on",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.about.title")} and, under ${en("settings.developers")}, tap ${en("settings.features.title")}.`,
                },
                {
                  text: `Turn on ${en("settings.features.businessActivities")}. It applies to every device of the account.`,
                  shot: {
                    name: "experimental-features",
                    alt: "Experimental features with the Business activities switch on",
                  },
                },
              ],
            },
          ],
        },
        {
          id: "polozky",
          title: "Giving an item its business activity",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.salesGroup")} › ${en("catalog.items.title")} and tap an item. ${en("catalog.items.form.businessActivity.label")} is below its category.`,
                },
                {
                  text: "Rename the default. Tap the field, then the pencil beside the default business activity, and type what you mainly do, such as Café.",
                },
                {
                  text: "Add the second one. Tap the field again, type its name, such as Shop, and choose the row that adds it.",
                  shot: {
                    name: "item-activity",
                    alt: "An item's business activity: the default Café and Shop, which is selected",
                  },
                },
                {
                  text: "For the shop's other items, just pick it. The café's items need no change, they belong to the default.",
                },
              ],
            },
          ],
        },
        {
          id: "dlazdice",
          title: "Selling by amount and tiles",
          blocks: [
            {
              kind: "paragraph",
              text: "Do you type an amount on the keypad instead of selling from the catalog? Then the tile you tap decides the business activity. Make at least one tile for each.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.salesGroup")} › ${en("settings.homeScreen.title")} › ${en("settings.keypadTiles.title")}. The home screen needs its ${en("nav.numpad")} mode on.`,
                },
                {
                  text: "Tap a tile you already have and name it after what your main activity sells, such as Refreshments. Leave its business activity at the default.",
                },
                {
                  text: `Tap ${en("settings.keypadTiles.add")} and type a name, such as Ceramics. If you charge VAT, pick the rate too. In ${en("catalog.items.form.businessActivity.label")}, choose Shop and save.`,
                  shot: {
                    name: "tile-activity",
                    alt: "A new tile Ceramics with the business activity Shop selected",
                  },
                },
                {
                  text: "At a sale, type the amount and tap a tile. A customer can pay for a coffee and a mug together, and each amount goes to its own business activity.",
                  shot: {
                    name: "keypad-activities",
                    alt: "The keypad with two tiles, each with its amount",
                  },
                },
              ],
            },
            {
              kind: "list",
              items: [
                "The list of tiles in the settings shows the business activity of each.",
                "If you charge VAT, you need a tile for every rate each activity sells at.",
                "With a single tile of your own, the keypad does not show it and every amount goes to its business activity.",
                "Without tiles of your own, everything sold on the keypad belongs to the default.",
                "More about tiles is in [Selling by the final amount](prodej-castkou).",
              ],
            },
          ],
        },
        {
          id: "export",
          title: "What your accountant gets",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `In ${en("nav.accounting")} › ${en("accounting.tabs.documents")}, choose ${en("activity.documents.filter.summary")}. Each business activity has a row of its own. Tap it to see its takings alone. The amount at the right of the first row is for all of them together.`,
                  shot: {
                    name: "accounting-activities",
                    alt: "Summary by day with the takings split between the café and the shop",
                  },
                },
                {
                  text: `Tap ${en("accountingExport.title")} and send the file to your accountant. The whole procedure is in [Papers for your accountant](podklady-pro-ucetni).`,
                },
              ],
            },
            {
              kind: "list",
              items: [
                "The file gains a last column, Činnost (business activity). The other columns stay where they were.",
                "Among the single records, a document with both a coffee and a mug has a row for each business activity.",
                "Add up one business activity from the columns with the base and VAT, or from Bez DPH (without VAT) if you do not charge VAT. The Celkem (total) column is filled in only once, for all of them together.",
                "Tips, rounding and overpayments belong to the default.",
                `The export of sales in ${en("nav.activity")} has the Činnost column too.`,
              ],
            },
          ],
        },
        {
          id: "caste-otazky",
          title: "Common questions",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: "Are earlier sales split too?",
                  answer:
                    "No. A sale keeps the business activity its item had when you sold it. Everything older belongs to the default. The first day of a month is the best time to start.",
                },
                {
                  question: "What if I rename or delete a business activity?",
                  answer:
                    "The new name shows in exports of past periods as well. After a delete, its items belong to the default, while earlier sales keep the deleted one in the export. The default cannot be deleted.",
                },
                {
                  question: "What happens when I turn them off again?",
                  answer:
                    "The field on items and the column in the export disappear. Your setup is kept and comes back when you turn them on.",
                },
                {
                  question:
                    "Does the customer see the business activity on the receipt?",
                  answer: "No. Only your summary and exports show it.",
                },
                {
                  question: "I can't see Experimental features. Why?",
                  answer:
                    "You probably have a demo account open, which has none. Switch to your own business.",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
