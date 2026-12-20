import { appLabels, appTexts, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")
const csText = appTexts("cs")
const skText = appTexts("sk")
const enText = appTexts("en")

/**
 * Selling by the final amount, typed on the keypad: the home mode, the
 * general item a VAT payer's sale is sold as, refunds, reports.
 */
export const prodejCastkou: HelpGuide = {
  category: "selling",
  updated: "2026-12-16",
  related: ["prodej-na-ucty", "polozky-a-dph", "doklady"],
  content: {
    cs: {
      title: "Prodej finální částkou",
      description:
        "Jak prodávat bez katalogu a bez účtu: obsluha na hlavní obrazovce zadá konečnou částku a naúčtuje ji. Co se u plátce DPH zeptá aplikace, jak se prodej vrací a kde ho uvidíte.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                `Zapněte režim ${cs("nav.numpad")} v ${cs("nav.settings")} › ${cs("settings.salesGroup")} › ${cs("settings.homeScreen.title")}.`,
                `Na hlavní obrazovce zadejte částku a klepněte na ${cs("home.pay")}. Dál platba pokračuje jako každá jiná.`,
                "Plátce DPH, který v aplikaci vydává doklady, prodává po řádcích: zadá částku a zvolí druh zboží. Každý druh dostane na dokladu svůj řádek se svou sazbou DPH.",
                "Prodej najdete v aktivitě mezi platbami. Účet k němu nevzniká.",
              ],
            },
          ],
        },
        {
          id: "zapnuti",
          title: "Zapnutí klávesnice",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.salesGroup")} › ${cs("settings.homeScreen.title")}.`,
                },
                {
                  text: `Zapněte ${cs("nav.numpad")}: ${csText("settings.homeScreen.numpad.description")} Změna se uloží hned a platí pro všechna zařízení podniku.`,
                },
                {
                  text: `Chcete-li prodávat i na účty, nechte zapnutý i režim ${cs("nav.pos")}. Na hlavní obrazovce pak vlevo nahoře přepínáte mezi ${cs("nav.numpad")} a ${cs("nav.pos")}. Každé zařízení si pamatuje, který režim ukazovalo naposled.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: `Nový podnik má zapnutý režim, který jste vybrali při [prvním spuštění](zaciname#podnik). Aspoň jeden režim musí zůstat zapnutý. Když vypnete poslední, aplikace ho nechá zapnutý a řekne proč. S jediným zapnutým režimem přepínač zmizí.`,
            },
          ],
        },
        {
          id: "prodej",
          title: "Jak prodat",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: "Na hlavní obrazovce zadejte konečnou částku, kterou má zákazník zaplatit. Desetinnou čárku i mazání poslední číslice najdete přímo na klávesnici.",
                  shot: {
                    name: "home",
                    alt: "Hlavní obrazovka se zadanou částkou",
                  },
                },
                {
                  text: `Klepněte na ${cs("home.pay")}.`,
                },
                {
                  text: "Jste-li plátce DPH a vydáváte doklady, prodáváte po řádcích podle druhů zboží. Postup je v části „Co se prodalo (plátci DPH)“ níže.",
                },
                {
                  text: "Máte-li zapnuté [spropitné](spropitne), aplikace se na něj zeptá. Spropitné se přičte k zadané částce.",
                },
                {
                  text: "Přijměte platbu. QR platbu si nanečisto vyzkoušíte na stránce [Začínáme](zaciname#platba), dál [platba v hotovosti](platba-v-hotovosti), [platby kartou](platby-kartou) a [platby bitcoinem](platby-bitcoinem).",
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `Rozmyslí-li si to zákazník dřív, než zaplatí, zrušte platbu tlačítkem ${cs("paymentWait.cancel")}. Aplikace vás vrátí na hlavní obrazovku.`,
            },
          ],
        },
        {
          id: "druh-zbozi",
          title: "Co se prodalo (plátci DPH)",
          blocks: [
            {
              kind: "paragraph",
              text: "Daňový doklad musí uvést, co se prodalo a s jakou sazbou. Proto plátce DPH, který v aplikaci vydává [doklady](doklady), prodává z klávesnice po řádcích, jako na pokladně s tlačítky oddělení: každý druh zboží má na dokladu svůj řádek se svou sazbou. Neplátce ani plátce bez dokladů zadává jen částku.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: "Zadejte částku za jeden druh zboží, třeba 450 za jídlo.",
                },
                {
                  text: `Pod klávesnicí zvolte druh zboží, třeba ${cs("taxRatePrompt.generalItem.food")}. U každého je jeho sazba DPH. Z částky je řádek prodeje a klávesnice je zase prázdná.`,
                },
                {
                  text: "Stejně přidejte další druhy, třeba 120 za alkoholické nápoje. Tentýž druh podruhé se přičte k jeho řádku.",
                },
                {
                  text: `Klepněte na ${cs("home.pay")}. Tlačítko ukazuje součet všech řádků. Dokud na klávesnici zůstává částka bez druhu, tlačítko je vypnuté a říká ${cs("home.saleLines.chooseItemFirst")}. Zvolený druh má fajfku a svou částku, takže před placením vidíte, kam co patří.`,
                },
              ],
            },
            {
              kind: "list",
              items: [
                `Tlačítko s počtem řádků a jejich součtem nad částkou otevře přehled prodeje: řádky, DPH po sazbách a celkovou částku. Řádek smažete tlačítkem vedle něj, ${cs("home.saleLines.removeAll")} smaže všechny.`,
                `Druhy zboží nastavíte v ${cs("nav.settings")} › ${cs("settings.taxesGroup")} › ${cs("settings.taxRates.title")} › ${cs("settings.generalItems.title")}. Každá aktivní sazba má svůj seznam. Druh přidáte tlačítkem pod seznamem sazby, klepnutím na druh ho přejmenujete, přesunete do jiné sazby nebo smažete a tažením změníte pořadí tlačítek na klávesnici. Poslední druh smazat nejde.`,
                "Čárka smí být v názvu jen v čísle, třeba „Limonáda 0,5 l“.",
                `Dokud druhy sazby neupravíte, nabízí výchozí: ${cs("taxRatePrompt.generalItem.food")} a ${cs("taxRatePrompt.generalItem.nonAlcoholicDrinks")} u sazby 12 %, ${cs("taxRatePrompt.generalItem.alcoholicDrinks")} u sazby 21 %.`,
                "Archivovaná sazba nenabízí nic. Tlačítka jsou seřazená od nejnižší sazby.",
                "Řádky platí jen pro tento prodej, nastavení se tím nemění.",
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Bez druhů zboží z klávesnice nic nenaúčtujete. Přidejte sazbu DPH a k ní druh zboží.",
            },
          ],
        },
        {
          id: "po-prodeji",
          title: "Kde prodej uvidíte",
          blocks: [
            {
              kind: "list",
              items: [
                `V ${cs("nav.activity")} › ${cs("activity.tabs.payments")} je prodej jako každá jiná platba. V ${cs("activity.tabs.bills")} ho nehledejte, účet k němu nevzniká.`,
                `Na dokladu je každý řádek prodeje pod názvem svého druhu zboží a se svou sazbou. Spropitné je na dokladu zvlášť. Prodej bez řádků doklad uvede jako „Zboží a služby“. Víc v návodu [Účtenky a daňové doklady](doklady).`,
                `V detailu platby jsou řádky prodeje v kartě ${cs("paymentDetail.paidLines.soldTitle")}.`,
                `Ve [statistikách](statistiky) se prodej počítá do tržeb. Mezi kategoriemi je jako ${cs("stats.categories.keypad")} a do nejprodávanějších položek ani rekapitulace DPH se nepočítá, ani když má název.`,
              ],
            },
          ],
        },
        {
          id: "vraceni",
          title: "Vrácení peněz",
          blocks: [
            {
              kind: "paragraph",
              text: `Peníze vrátíte v detailu platby tlačítkem ${cs("paymentDetail.refunds.action")}, celý postup je v návodu [Vrácení peněz a zrušení platby](vraceni-penez).`,
            },
            {
              kind: "list",
              items: [
                `Prodej s řádky vrátíte i po položkách: ${cs("refund.page.choice.part")} › ${cs("refund.dialog.mode.items")} a vyberte řádky, které vracíte. Opravný doklad je uvede pod stejnými názvy a se stejnými sazbami.`,
                "Řádek se vrací celý. Jen část ceny vrátíte částkou.",
                "Prodej bez řádků vrátíte částkou.",
              ],
            },
          ],
        },
        {
          id: "kdy-ucty",
          title: "Kdy raději účty a katalog",
          blocks: [
            {
              kind: "paragraph",
              text: "Klávesnice se hodí tam, kde známe jen konečnou cenu: stánek, služba, rychlý prodej přes pult. Účet a katalog se vyplatí, když:",
            },
            {
              kind: "list",
              items: [
                "zákazník objednává postupně nebo sedí u stolu, viz [Prodej na účty](prodej-na-ucty) a [Stoly a plánek](stoly-a-planek),",
                "chcete na dokladu a ve statistikách vidět jednotlivé položky a jejich počty, viz [Položky a DPH](polozky-a-dph),",
                "účet platí víc lidí zvlášť.",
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
                  question: "Kdo smí prodávat z klávesnice?",
                  answer: `Se zapnutým zámkem PINem zařízení s oprávněním ${cs("access.permission.sell")}. Režimy hlavní obrazovky a druhy zboží mění zařízení s oprávněním ${cs("access.permission.settings")}, vracet peníze smí to s oprávněním ${cs("access.permission.refund")}. Víc v návodu [Více zařízení, PIN a oprávnění](vice-zarizeni).`,
                },
                {
                  question: "Prodávám jídlo i alkohol najednou. Co vybrat?",
                  answer: `Obojí, každé na svém řádku. Zadejte částku za jídlo a zvolte ${cs("taxRatePrompt.generalItem.food")}, pak částku za alkohol a zvolte ${cs("taxRatePrompt.generalItem.alcoholicDrinks")}. Doklad uvede každý řádek s jeho sazbou.`,
                },
                {
                  question:
                    "Proč je na slovenském nebo anglickém displeji název jinak než na dokladu?",
                  answer:
                    "Výchozí názvy aplikace ukazuje v jazyce, který máte nastavený, na dokladu jsou vždy česky. Názvy, které napíšete sami, jsou všude stejné. Jakmile druhy některé sazby upravíte, uloží se i její výchozí názvy česky a tak je aplikace od té doby ukazuje.",
                },
                {
                  question: "Doklad čeká, protože nezná sazbu. Co s tím?",
                  answer:
                    "Výjimečně si prodej řádky nezapamatuje, třeba když se aplikace během spropitného zavřela. Sazbu pak doplníte v detailu platby, víc v návodu [Účtenky a daňové doklady](doklady).",
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Predaj konečnou sumou",
      description:
        "Ako predávať bez katalógu a bez účtu: obsluha na hlavnej obrazovke zadá konečnú sumu a naúčtuje ju. Na čo sa platiteľa DPH opýta aplikácia, ako sa predaj vracia a kde ho uvidíte.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                `Zapnite režim ${sk("nav.numpad")} v ${sk("nav.settings")} › ${sk("settings.salesGroup")} › ${sk("settings.homeScreen.title")}.`,
                `Na hlavnej obrazovke zadajte sumu a ťuknite na ${sk("home.pay")}. Ďalej platba pokračuje ako každá iná.`,
                "Platiteľ DPH, ktorý v aplikácii vydáva doklady, predáva po riadkoch: zadá sumu a zvolí druh tovaru. Každý druh dostane na doklade svoj riadok so svojou sadzbou DPH.",
                "Predaj nájdete v aktivite medzi platbami. Účet k nemu nevzniká.",
              ],
            },
          ],
        },
        {
          id: "zapnuti",
          title: "Zapnutie klávesnice",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.salesGroup")} › ${sk("settings.homeScreen.title")}.`,
                },
                {
                  text: `Zapnite ${sk("nav.numpad")}: ${skText("settings.homeScreen.numpad.description")} Zmena sa uloží hneď a platí pre všetky zariadenia podniku.`,
                },
                {
                  text: `Ak chcete predávať aj na účty, nechajte zapnutý aj režim ${sk("nav.pos")}. Na hlavnej obrazovke potom vľavo hore prepínate medzi ${sk("nav.numpad")} a ${sk("nav.pos")}. Každé zariadenie si pamätá, ktorý režim ukazovalo naposledy.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: "Nový podnik má zapnutý režim, ktorý ste vybrali pri [prvom spustení](zaciname#podnik). Aspoň jeden režim musí zostať zapnutý. Keď vypnete posledný, aplikácia ho nechá zapnutý a povie prečo. S jediným zapnutým režimom prepínač zmizne.",
            },
          ],
        },
        {
          id: "prodej",
          title: "Ako predať",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: "Na hlavnej obrazovke zadajte konečnú sumu, ktorú má zákazník zaplatiť. Desatinnú čiarku aj mazanie poslednej číslice nájdete priamo na klávesnici.",
                  shot: {
                    name: "home",
                    alt: "Hlavná obrazovka so zadanou sumou",
                  },
                },
                {
                  text: `Ťuknite na ${sk("home.pay")}.`,
                },
                {
                  text: "Ak ste platiteľ DPH a vydávate doklady, predávate po riadkoch podľa druhov tovaru. Postup je v časti „Čo sa predalo (platitelia DPH)“ nižšie.",
                },
                {
                  text: "Ak máte zapnuté [prepitné](spropitne), aplikácia sa naň opýta. Prepitné sa pripočíta k zadanej sume.",
                },
                {
                  text: "Prijmite platbu. QR platbu si nanečisto vyskúšate na stránke [Začíname](zaciname#platba), ďalej [platba v hotovosti](platba-v-hotovosti), [platby kartou](platby-kartou) a [platby bitcoinom](platby-bitcoinem).",
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `Ak si to zákazník rozmyslí skôr, ako zaplatí, zrušte platbu tlačidlom ${sk("paymentWait.cancel")}. Aplikácia vás vráti na hlavnú obrazovku.`,
            },
          ],
        },
        {
          id: "druh-zbozi",
          title: "Čo sa predalo (platitelia DPH)",
          blocks: [
            {
              kind: "paragraph",
              text: "Daňový doklad musí uviesť, čo sa predalo a s akou sadzbou. Preto platiteľ DPH, ktorý v aplikácii vydáva [doklady](doklady), predáva z klávesnice po riadkoch, ako na pokladnici s tlačidlami oddelení: každý druh tovaru má na doklade svoj riadok so svojou sadzbou. Neplatiteľ ani platiteľ bez dokladov zadáva len sumu.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: "Zadajte sumu za jeden druh tovaru, napríklad 450 za jedlo.",
                },
                {
                  text: `Pod klávesnicou zvoľte druh tovaru, napríklad ${sk("taxRatePrompt.generalItem.food")}. Pri každom je jeho sadzba DPH. Zo sumy je riadok predaja a klávesnica je zase prázdna.`,
                },
                {
                  text: "Rovnako pridajte ďalšie druhy, napríklad 120 za alkoholické nápoje. Ten istý druh druhýkrát sa pripočíta k jeho riadku.",
                },
                {
                  text: `Ťuknite na ${sk("home.pay")}. Tlačidlo ukazuje súčet všetkých riadkov. Ak na klávesnici zostala suma bez druhu, aplikácia sa ešte opýta ${sk("taxRatePrompt.keypad.title")} a pridá ju ako ďalší riadok. ${sk("taxRatePrompt.cancel")} nič nenaúčtuje.`,
                },
              ],
            },
            {
              kind: "list",
              items: [
                `Tlačidlo s počtom riadkov a ich súčtom nad sumou otvorí prehľad predaja: riadky, DPH po sadzbách a celkovú sumu. Riadok vymažete tlačidlom vedľa neho, ${sk("home.saleLines.removeAll")} vymaže všetky.`,
                `Druhy tovaru nastavíte v ${sk("nav.settings")} › ${sk("settings.taxesGroup")} › ${sk("settings.taxRates.title")} › ${sk("settings.generalItems.title")}. Každá aktívna sadzba má svoj zoznam. Druh pridáte tlačidlom pod zoznamom sadzby, ťuknutím na druh ho premenujete, presuniete do inej sadzby alebo vymažete a ťahaním zmeníte poradie tlačidiel na klávesnici. Posledný druh vymazať nejde.`,
                "Čiarka smie byť v názve len v čísle, napríklad „Limonáda 0,5 l“.",
                `Kým druhy sadzby neupravíte, ponúka predvolené: ${sk("taxRatePrompt.generalItem.food")} a ${sk("taxRatePrompt.generalItem.nonAlcoholicDrinks")} pri sadzbe 12 %, ${sk("taxRatePrompt.generalItem.alcoholicDrinks")} pri sadzbe 21 %.`,
                "Archivovaná sadzba neponúka nič. Tlačidlá sú zoradené od najnižšej sadzby.",
                "Riadky platia len pre tento predaj, nastavenie sa tým nemení.",
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Bez druhov tovaru z klávesnice nič nenaúčtujete. Pridajte sadzbu DPH a k nej druh tovaru.",
            },
          ],
        },
        {
          id: "po-prodeji",
          title: "Kde predaj uvidíte",
          blocks: [
            {
              kind: "list",
              items: [
                `V ${sk("nav.activity")} › ${sk("activity.tabs.payments")} je predaj ako každá iná platba. V ${sk("activity.tabs.bills")} ho nehľadajte, účet k nemu nevzniká.`,
                "Na doklade je každý riadok predaja pod názvom svojho druhu tovaru a so svojou sadzbou. Prepitné je na doklade zvlášť. Predaj bez riadkov doklad uvedie ako „Zboží a služby“. Viac v návode [Účtenky a daňové doklady](doklady).",
                `V detaile platby sú riadky predaja v karte ${sk("paymentDetail.paidLines.soldTitle")}.`,
                `V [štatistikách](statistiky) sa predaj počíta do tržieb. Medzi kategóriami je ako ${sk("stats.categories.keypad")} a do najpredávanejších položiek ani rekapitulácie DPH sa nepočíta, ani keď má názov.`,
              ],
            },
          ],
        },
        {
          id: "vraceni",
          title: "Vrátenie peňazí",
          blocks: [
            {
              kind: "paragraph",
              text: `Peniaze vrátite v detaile platby tlačidlom ${sk("paymentDetail.refunds.action")}, celý postup je v návode [Vrátenie peňazí a zrušenie platby](vraceni-penez).`,
            },
            {
              kind: "list",
              items: [
                `Predaj s riadkami vrátite aj po položkách: ${sk("refund.page.choice.part")} › ${sk("refund.dialog.mode.items")} a vyberte riadky, ktoré vraciate. Opravný doklad ich uvedie pod rovnakými názvami a s rovnakými sadzbami.`,
                "Riadok sa vracia celý. Len časť ceny vrátite sumou.",
                "Predaj bez riadkov vrátite sumou.",
              ],
            },
          ],
        },
        {
          id: "kdy-ucty",
          title: "Kedy radšej účty a katalóg",
          blocks: [
            {
              kind: "paragraph",
              text: "Klávesnica sa hodí tam, kde poznáte len konečnú cenu: stánok, služba, rýchly predaj cez pult. Účet a katalóg sa oplatia, keď:",
            },
            {
              kind: "list",
              items: [
                "zákazník objednáva postupne alebo sedí pri stole, pozri [Predaj na účty](prodej-na-ucty) a [Stoly a plánik](stoly-a-planek),",
                "chcete na doklade a v štatistikách vidieť jednotlivé položky a ich počty, pozri [Položky a DPH](polozky-a-dph),",
                "účet platí viac ľudí zvlášť.",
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
                  question: "Kto smie predávať z klávesnice?",
                  answer: `So zapnutým zámkom PINom zariadenie s oprávnením ${sk("access.permission.sell")}. Režimy hlavnej obrazovky a druhy tovaru mení zariadenie s oprávnením ${sk("access.permission.settings")}, vracať peniaze smie to s oprávnením ${sk("access.permission.refund")}. Viac v návode [Viac zariadení, PIN a oprávnenia](vice-zarizeni).`,
                },
                {
                  question: "Predávam jedlo aj alkohol naraz. Čo vybrať?",
                  answer: `Oboje, každé na svojom riadku. Zadajte sumu za jedlo a zvoľte ${sk("taxRatePrompt.generalItem.food")}, potom sumu za alkohol a zvoľte ${sk("taxRatePrompt.generalItem.alcoholicDrinks")}. Doklad uvedie každý riadok s jeho sadzbou.`,
                },
                {
                  question: "Prečo je na displeji názov inak než na doklade?",
                  answer:
                    "Predvolené názvy aplikácia ukazuje v jazyku, ktorý máte nastavený, na doklade sú vždy po česky. Názvy, ktoré napíšete sami, sú všade rovnaké. Keď druhy niektorej sadzby upravíte, uložia sa aj jej predvolené názvy po česky a tak ich aplikácia odvtedy ukazuje.",
                },
                {
                  question: "Doklad čaká, pretože nepozná sadzbu. Čo s tým?",
                  answer:
                    "Výnimočne si predaj riadky nezapamätá, napríklad keď sa aplikácia počas prepitného zavrela. Sadzbu potom doplníte v detaile platby, viac v návode [Účtenky a daňové doklady](doklady).",
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Selling by the final amount",
      description:
        "How to sell without a catalog or a bill: staff types the final amount on the home screen and charges it. What the app asks a VAT payer, how such a sale is refunded and where you see it.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                `Turn on ${en("nav.numpad")} mode in ${en("nav.settings")} › ${en("settings.salesGroup")} › ${en("settings.homeScreen.title")}.`,
                `On the home screen, type the amount and tap ${en("home.pay")}. From there the payment goes on like any other.`,
                "A VAT payer that issues documents in the app sells in lines: type an amount, then choose a kind of goods. Each kind gets a line of its own on the document, at its VAT rate.",
                "You find the sale in Activity among the payments. No bill is created for it.",
              ],
            },
          ],
        },
        {
          id: "zapnuti",
          title: "Turning the keypad on",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.salesGroup")} › ${en("settings.homeScreen.title")}.`,
                },
                {
                  text: `Turn on ${en("nav.numpad")}: ${enText("settings.homeScreen.numpad.description")} The change is saved at once and applies to every device of the business.`,
                },
                {
                  text: `To sell on bills as well, keep ${en("nav.pos")} on too. The home screen then has a switch at the top left between ${en("nav.numpad")} and ${en("nav.pos")}. Each device remembers which mode it showed last.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: "A new business has the mode you picked at the [first start](zaciname#podnik). At least one mode stays on: if you turn off the last one, the app keeps it on and says why. With only one mode on, the switch disappears.",
            },
          ],
        },
        {
          id: "prodej",
          title: "Making a sale",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: "On the home screen, type the final amount the customer pays. The decimal separator and the key that deletes the last digit are on the keypad.",
                  shot: {
                    name: "home",
                    alt: "The home screen with an amount typed in",
                  },
                },
                {
                  text: `Tap ${en("home.pay")}.`,
                },
                {
                  text: 'If you are a VAT payer and issue documents, you sell in lines by kind of goods. The steps are under "What was sold (VAT payers)" below.',
                },
                {
                  text: "If [tips](spropitne) are on, the app asks for one. The tip is added to the amount you typed.",
                },
                {
                  text: "Take the payment. Try a QR payment on the [Get started](zaciname#platba) page; see also [cash payments](platba-v-hotovosti), [card payments](platby-kartou) and [bitcoin payments](platby-bitcoinem).",
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `If the customer changes their mind before paying, cancel the payment with ${en("paymentWait.cancel")}. The app takes you back to the home screen.`,
            },
          ],
        },
        {
          id: "druh-zbozi",
          title: "What was sold (VAT payers)",
          blocks: [
            {
              kind: "paragraph",
              text: "A tax document has to say what was sold and at which rate. That is why a VAT payer that issues [documents](doklady) in the app sells from the keypad in lines, like a cash register with department keys: each kind of goods gets a line of its own on the document, at its rate. A non-payer, or a VAT payer without documents, types just the amount.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: "Type the amount for one kind of goods, for example 450 for food.",
                },
                {
                  text: `Under the keypad, choose that kind of goods, for example ${en("taxRatePrompt.generalItem.food")}. Each key shows its VAT rate. The amount becomes a line of the sale and the keypad is empty again.`,
                },
                {
                  text: "Add the other kinds the same way, for example 120 for alcoholic drinks. The same kind tapped again adds to its line.",
                },
                {
                  text: `Tap ${en("home.pay")}. The button shows the total of all lines. If an amount is left on the keypad without a kind, the app asks ${en("taxRatePrompt.keypad.title")} and adds it as one more line. ${en("taxRatePrompt.cancel")} charges nothing.`,
                },
              ],
            },
            {
              kind: "list",
              items: [
                `The button with the number of lines and their total, above the amount, opens the sale: its lines, the VAT per rate and the total. Delete a line with the button next to it; ${en("home.saleLines.removeAll")} deletes them all.`,
                `You set the kinds of goods in ${en("nav.settings")} › ${en("settings.taxesGroup")} › ${en("settings.taxRates.title")} › ${en("settings.generalItems.title")}. Each active rate has its own list. Add a kind with the button under its rate's list; tap a kind to rename it, move it to another rate or delete it; drag it to change the order of the keys. The last kind cannot be deleted.`,
                'A name may hold a comma only inside a number, as in "Lemonade 0,5 l".',
                `Until you edit a rate's kinds, it offers the defaults: ${en("taxRatePrompt.generalItem.food")} and ${en("taxRatePrompt.generalItem.nonAlcoholicDrinks")} at 12 %, ${en("taxRatePrompt.generalItem.alcoholicDrinks")} at 21 %.`,
                "An archived rate offers nothing. The keys run from the lowest rate up.",
                "The lines apply to this one sale; no setting changes.",
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Without any kind of goods you cannot charge from the keypad. Add a VAT rate and a kind of goods to it.",
            },
          ],
        },
        {
          id: "po-prodeji",
          title: "Where you see the sale",
          blocks: [
            {
              kind: "list",
              items: [
                `In ${en("nav.activity")} › ${en("activity.tabs.payments")} the sale is a payment like any other. It is not under ${en("activity.tabs.bills")}, since no bill is created for it.`,
                'The document lists each line of the sale under the name of its kind of goods, at its rate, with any tip on a line of its own. A sale without lines is listed as "Zboží a služby" (goods and services). See [Receipts and tax documents](doklady).',
                `The payment's detail shows the sale's lines in the ${en("paymentDetail.paidLines.soldTitle")} card.`,
                `In [statistics](statistiky) the sale counts towards sales. Among the categories it shows as ${en("stats.categories.keypad")}, and it is left out of the best-selling items and the VAT summary, even when it has a name.`,
              ],
            },
          ],
        },
        {
          id: "vraceni",
          title: "Refunds",
          blocks: [
            {
              kind: "paragraph",
              text: `You refund money from the payment's detail with ${en("paymentDetail.refunds.action")}; the whole procedure is in [Refunds and cancelled payments](vraceni-penez).`,
            },
            {
              kind: "list",
              items: [
                `A sale with lines can also be refunded by item: ${en("refund.page.choice.part")} › ${en("refund.dialog.mode.items")}, then pick the lines to return. The corrective document lists them under the same names and rates.`,
                "A line comes back whole. To return only part of the price, refund an amount.",
                "A sale without lines is refunded by amount.",
              ],
            },
          ],
        },
        {
          id: "kdy-ucty",
          title: "When bills and a catalog fit better",
          blocks: [
            {
              kind: "paragraph",
              text: "The keypad suits sales where only the final price matters: a stall, a service, a quick sale over the counter. A bill and a catalog pay off when:",
            },
            {
              kind: "list",
              items: [
                "the customer orders bit by bit or sits at a table, see [Selling on bills](prodej-na-ucty) and [Tables and floor plan](stoly-a-planek),",
                "you want the document and the statistics to show each item and how many were sold, see [Items and VAT](polozky-a-dph),",
                "several people pay the bill separately.",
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
                  question: "Who may sell from the keypad?",
                  answer: `With the PIN lock on, a device with the ${en("access.permission.sell")} permission. The home screen modes and the kinds of goods need ${en("access.permission.settings")}, refunds need ${en("access.permission.refund")}. More in [Several devices, PIN and permissions](vice-zarizeni).`,
                },
                {
                  question:
                    "I sell food and alcohol in one go. What do I pick?",
                  answer: `Both, each on its own line. Type the amount for the food and choose ${en("taxRatePrompt.generalItem.food")}, then the amount for the alcohol and choose ${en("taxRatePrompt.generalItem.alcoholicDrinks")}. The document lists each line at its rate.`,
                },
                {
                  question:
                    "Why does the screen name a sale differently from its document?",
                  answer:
                    "The app shows the default names in your language, while the document always has them in Czech. Names you type yourself are the same everywhere. Once you edit a rate's kinds, its default names are saved in Czech too, and the app shows them so from then on.",
                },
                {
                  question:
                    "A document is waiting because it lacks a rate. What now?",
                  answer:
                    "Now and then a sale does not keep its lines, for example when the app closed during the tip step. You then add the rate in the payment's detail; see [Receipts and tax documents](doklady).",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
