import { appLabels, appTexts, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")
const csText = appTexts("cs")
const skText = appTexts("sk")
const enText = appTexts("en")

/**
 * Selling by the final amount, typed on the keypad: the home mode, the
 * keypad tiles a sale is made of, refunds, reports.
 */
export const prodejCastkou: HelpGuide = {
  category: "selling",
  updated: "2026-12-23",
  related: ["prodej-na-ucty", "polozky-a-dph", "doklady"],
  content: {
    cs: {
      title: "Prodej finální částkou",
      description:
        "Jak prodávat bez katalogu a bez účtu: obsluha na hlavní obrazovce zadá konečnou částku a naúčtuje ji. Jak prodávat po dlaždicích s vlastním názvem a sazbou DPH, jak se prodej vrací a kde ho uvidíte.",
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
                "Pod klávesnicí můžou být dlaždice, třeba Jídlo a Nápoje. Částka jde na dokladu pod názvem dlaždice a s její sazbou DPH. Plátce DPH je má hned od začátku.",
                "Prodej najdete v aktivitě. Účet k němu nevzniká.",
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
                  text: "Máte-li pod klávesnicí dlaždice, zvolte nejdřív, co prodáváte. Postup je v části „Prodej po dlaždicích“ níže.",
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
          title: "Prodej po dlaždicích",
          blocks: [
            {
              kind: "paragraph",
              text: "Dlaždice fungují jako tlačítka oddělení na pokladně: každá má název a sazbu DPH a na dokladu svůj řádek. Plátce DPH má tři hned od začátku, protože daňový doklad musí uvést, co se prodalo a s jakou sazbou. Neplátce zadává jen částku, dokud si vlastní dlaždice nepřidá.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: "Zadejte částku za jednu dlaždici, třeba 450 za jídlo.",
                },
                {
                  text: `Klepněte na dlaždici, třeba ${cs("taxRatePrompt.generalItem.food")}. Z částky je řádek prodeje a klávesnice je zase prázdná.`,
                },
                {
                  text: "Stejně přidejte další, třeba 120 za alkoholické nápoje. Tatáž dlaždice podruhé se přičte ke svému řádku.",
                },
                {
                  text: `Klepněte na ${cs("home.pay")}. Tlačítko ukazuje součet všech řádků. Dokud na klávesnici zůstává částka bez dlaždice, je vypnuté a říká ${cs("home.saleLines.chooseItemFirst")}. Použitá dlaždice má fajfku a svou částku, takže před placením vidíte, kam co patří.`,
                  shot: {
                    name: "keypad-lines",
                    alt: "Klávesnice s dlaždicemi, dvě z nich už mají svou částku",
                  },
                },
              ],
            },
            {
              kind: "list",
              items: [
                `Tlačítko s počtem řádků a jejich součtem nad částkou otevře přehled prodeje: řádky, DPH po sazbách a celkovou částku. Řádek smažete tlačítkem vedle něj, ${cs("home.saleLines.removeAll")} smaže všechny.`,
                "Máte-li jedinou vlastní dlaždici, klávesnice ji neukazuje a prodává pod ní každou částku sama.",
              ],
            },
          ],
        },
        {
          id: "dlazdice",
          title: "Vlastní dlaždice",
          blocks: [
            {
              kind: "paragraph",
              text: `Plátce DPH začíná s dlaždicemi ${cs("taxRatePrompt.generalItem.food")} a ${cs("taxRatePrompt.generalItem.nonAlcoholicDrinks")} se sazbou 12 % a ${cs("taxRatePrompt.generalItem.alcoholicDrinks")} se sazbou 21 %. Neprodáváte-li občerstvení, udělejte si své, třeba Květiny a Doprava. Neplátce si je může přidat taky.`,
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.salesGroup")} › ${cs("settings.homeScreen.title")} › ${cs("settings.keypadTiles.title")}.`,
                },
                {
                  text: `Klepněte na ${cs("settings.keypadTiles.add")}, napište název, vyberte sazbu DPH a uložte.`,
                },
                {
                  text: "Dlaždici, kterou nechcete, otevřete klepnutím a smažte. Pořadí změníte tažením, stejné bude na klávesnici.",
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Rychleji: podržte prst na dlaždici přímo na hlavní obrazovce a otevře se její úprava.",
                `Vlastní dlaždice je zároveň položka v katalogu, které se cena zadává při prodeji. Najdete ji v ${cs("nav.settings")} › ${cs("settings.salesGroup")} › ${cs("catalog.items.title")} a můžete ji prodat i na účet.`,
                `Smazáním dlaždice se smaže i její položka. ${cs("settings.keypadTiles.reset")} v menu naopak vrátí původní dlaždice a vaše položky nechá v katalogu.`,
                "Změna platí pro nové prodeje. Vystavené doklady se nemění.",
                "Rozdělujete tržby třeba na kavárnu a obchod? Dlaždici určíte i činnost, viz [Kavárna a obchod pod jedním IČO](vice-cinnosti).",
              ],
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
                `V ${cs("nav.activity")} › ${cs("activity.tabs.sales")} je prodej se jménem ${cs("activity.sales.keypad")}. Účet k němu nevzniká. Víc v návodu [Přehled prodejů](prehled-prodeju).`,
                `Na dokladu je každý řádek prodeje pod názvem své dlaždice a se svou sazbou. Spropitné je na dokladu zvlášť. Prodej bez řádků doklad uvede jako „Zboží a služby“. Víc v návodu [Účtenky a daňové doklady](doklady).`,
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
                  answer: `Se zapnutým zámkem PINem zařízení s oprávněním ${cs("access.permission.sell")}. Režimy hlavní obrazovky a dlaždice mění zařízení s oprávněním ${cs("access.permission.settings")}, vracet peníze smí to s oprávněním ${cs("access.permission.refund")}. Víc v návodu [Více zařízení, PIN a oprávnění](vice-zarizeni).`,
                },
                {
                  question: "Prodávám jídlo i alkohol najednou. Co vybrat?",
                  answer: `Obojí, každé na svém řádku. Zadejte částku za jídlo a zvolte ${cs("taxRatePrompt.generalItem.food")}, pak částku za alkohol a zvolte ${cs("taxRatePrompt.generalItem.alcoholicDrinks")}. Doklad uvede každý řádek s jeho sazbou.`,
                },
                {
                  question:
                    "Proč je na slovenském nebo anglickém displeji název jinak než na dokladu?",
                  answer:
                    "Výchozí dlaždice aplikace ukazuje v jazyce, který máte nastavený, na dokladu jsou vždy česky. Názvy, které napíšete sami, jsou všude stejné. Jakmile některou výchozí dlaždici upravíte, uloží se všechny česky a tak je aplikace od té doby ukazuje.",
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
        "Ako predávať bez katalógu a bez účtu: obsluha na hlavnej obrazovke zadá konečnú sumu a naúčtuje ju. Ako predávať po dlaždiciach s vlastným názvom a sadzbou DPH, ako sa predaj vracia a kde ho uvidíte.",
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
                "Pod klávesnicou môžu byť dlaždice, napríklad Jedlo a Nápoje. Suma ide na doklade pod názvom dlaždice a s jej sadzbou DPH. Platiteľ DPH ich má hneď od začiatku.",
                "Predaj nájdete v aktivite. Účet k nemu nevzniká.",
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
                  text: "Ak máte pod klávesnicou dlaždice, zvoľte najprv, čo predávate. Postup je v časti „Predaj po dlaždiciach“ nižšie.",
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
          title: "Predaj po dlaždiciach",
          blocks: [
            {
              kind: "paragraph",
              text: "Dlaždice fungujú ako tlačidlá oddelení na pokladnici: každá má názov a sadzbu DPH a na doklade svoj riadok. Platiteľ DPH má tri hneď od začiatku, pretože daňový doklad musí uviesť, čo sa predalo a s akou sadzbou. Neplatiteľ zadáva len sumu, kým si vlastné dlaždice nepridá.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: "Zadajte sumu za jednu dlaždicu, napríklad 450 za jedlo.",
                },
                {
                  text: `Ťuknite na dlaždicu, napríklad ${sk("taxRatePrompt.generalItem.food")}. Zo sumy je riadok predaja a klávesnica je zase prázdna.`,
                },
                {
                  text: "Rovnako pridajte ďalšie, napríklad 120 za alkoholické nápoje. Tá istá dlaždica druhýkrát sa pripočíta k svojmu riadku.",
                },
                {
                  text: `Ťuknite na ${sk("home.pay")}. Tlačidlo ukazuje súčet všetkých riadkov. Kým na klávesnici zostáva suma bez dlaždice, je vypnuté a hovorí ${sk("home.saleLines.chooseItemFirst")}. Použitá dlaždica má fajku a svoju sumu, takže pred platením vidíte, kam čo patrí.`,
                  shot: {
                    name: "keypad-lines",
                    alt: "Klávesnica s dlaždicami, dve z nich už majú svoju sumu",
                  },
                },
              ],
            },
            {
              kind: "list",
              items: [
                `Tlačidlo s počtom riadkov a ich súčtom nad sumou otvorí prehľad predaja: riadky, DPH po sadzbách a celkovú sumu. Riadok vymažete tlačidlom vedľa neho, ${sk("home.saleLines.removeAll")} vymaže všetky.`,
                "Ak máte jedinú vlastnú dlaždicu, klávesnica ju neukazuje a predáva pod ňou každú sumu sama.",
              ],
            },
          ],
        },
        {
          id: "dlazdice",
          title: "Vlastné dlaždice",
          blocks: [
            {
              kind: "paragraph",
              text: `Platiteľ DPH začína s dlaždicami ${sk("taxRatePrompt.generalItem.food")} a ${sk("taxRatePrompt.generalItem.nonAlcoholicDrinks")} so sadzbou 12 % a ${sk("taxRatePrompt.generalItem.alcoholicDrinks")} so sadzbou 21 %. Ak nepredávate občerstvenie, urobte si svoje, napríklad Kvety a Doprava. Neplatiteľ si ich môže pridať tiež.`,
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.salesGroup")} › ${sk("settings.homeScreen.title")} › ${sk("settings.keypadTiles.title")}.`,
                },
                {
                  text: `Ťuknite na ${sk("settings.keypadTiles.add")}, napíšte názov, vyberte sadzbu DPH a uložte.`,
                },
                {
                  text: "Dlaždicu, ktorú nechcete, otvorte ťuknutím a zmažte. Poradie zmeníte ťahaním, rovnaké bude na klávesnici.",
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Rýchlejšie: podržte prst na dlaždici priamo na hlavnej obrazovke a otvorí sa jej úprava.",
                `Vlastná dlaždica je zároveň položka v katalógu, ktorej sa cena zadáva pri predaji. Nájdete ju v ${sk("nav.settings")} › ${sk("settings.salesGroup")} › ${sk("catalog.items.title")} a môžete ju predať aj na účet.`,
                `Zmazaním dlaždice sa zmaže aj jej položka. ${sk("settings.keypadTiles.reset")} v menu naopak vráti pôvodné dlaždice a vaše položky nechá v katalógu.`,
                "Zmena platí pre nové predaje. Vystavené doklady sa nemenia.",
                "Rozdeľujete tržby napríklad na kaviareň a obchod? Dlaždici určíte aj činnosť, pozri [Kaviareň a obchod pod jedným IČO](vice-cinnosti).",
              ],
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
                `V ${sk("nav.activity")} › ${sk("activity.tabs.sales")} je predaj s menom ${sk("activity.sales.keypad")}. Účet k nemu nevzniká. Viac v návode [Prehľad predajov](prehled-prodeju).`,
                "Na doklade je každý riadok predaja pod názvom svojej dlaždice a so svojou sadzbou. Prepitné je na doklade zvlášť. Predaj bez riadkov doklad uvedie ako „Zboží a služby“. Viac v návode [Účtenky a daňové doklady](doklady).",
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
                  answer: `So zapnutým zámkom PINom zariadenie s oprávnením ${sk("access.permission.sell")}. Režimy hlavnej obrazovky a dlaždice mení zariadenie s oprávnením ${sk("access.permission.settings")}, vracať peniaze smie to s oprávnením ${sk("access.permission.refund")}. Viac v návode [Viac zariadení, PIN a oprávnenia](vice-zarizeni).`,
                },
                {
                  question: "Predávam jedlo aj alkohol naraz. Čo vybrať?",
                  answer: `Oboje, každé na svojom riadku. Zadajte sumu za jedlo a zvoľte ${sk("taxRatePrompt.generalItem.food")}, potom sumu za alkohol a zvoľte ${sk("taxRatePrompt.generalItem.alcoholicDrinks")}. Doklad uvedie každý riadok s jeho sadzbou.`,
                },
                {
                  question: "Prečo je na displeji názov inak než na doklade?",
                  answer:
                    "Predvolené dlaždice aplikácia ukazuje v jazyku, ktorý máte nastavený, na doklade sú vždy po česky. Názvy, ktoré napíšete sami, sú všade rovnaké. Keď niektorú predvolenú dlaždicu upravíte, uložia sa všetky po česky a tak ich aplikácia odvtedy ukazuje.",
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
        "How to sell without a catalog or a bill: staff types the final amount on the home screen and charges it. How to sell by tiles with a name and a VAT rate of their own, how such a sale is refunded and where you see it.",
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
                "The keypad can have tiles below it, such as Food and Drinks. The document then lists the amount under the tile's name, at its VAT rate. A VAT payer has them from the start.",
                "You find the sale in Activity. No bill is created for it.",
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
                  text: 'If there are tiles below the keypad, choose what you are selling first. The steps are under "Selling by tiles" below.',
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
          title: "Selling by tiles",
          blocks: [
            {
              kind: "paragraph",
              text: "Tiles work like the department keys of a cash register: each has a name and a VAT rate, and a line of its own on the document. A VAT payer has three from the start, because a tax document has to say what was sold and at which rate. A non-payer types just the amount until they add tiles of their own.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: "Type the amount for one tile, for example 450 for food.",
                },
                {
                  text: `Tap the tile, for example ${en("taxRatePrompt.generalItem.food")}. The amount becomes a line of the sale and the keypad is empty again.`,
                },
                {
                  text: "Add the others the same way, for example 120 for alcoholic drinks. The same tile tapped again adds to its line.",
                },
                {
                  text: `Tap ${en("home.pay")}. The button shows the total of all lines. While an amount is left on the keypad without a tile, it stays off and says ${en("home.saleLines.chooseItemFirst")}. A used tile has a check and its amount, so you see what goes where before the customer pays.`,
                  shot: {
                    name: "keypad-lines",
                    alt: "The keypad with its tiles, two of them already with an amount",
                  },
                },
              ],
            },
            {
              kind: "list",
              items: [
                `The button with the number of lines and their total, above the amount, opens the sale: its lines, the VAT per rate and the total. Delete a line with the button next to it; ${en("home.saleLines.removeAll")} deletes them all.`,
                "If you have just one tile of your own, the keypad does not show it and sells every amount under it by itself.",
              ],
            },
          ],
        },
        {
          id: "dlazdice",
          title: "Tiles of your own",
          blocks: [
            {
              kind: "paragraph",
              text: `A VAT payer starts with the tiles ${en("taxRatePrompt.generalItem.food")} and ${en("taxRatePrompt.generalItem.nonAlcoholicDrinks")} at 12 % and ${en("taxRatePrompt.generalItem.alcoholicDrinks")} at 21 %. If you do not sell food and drink, make your own, Flowers and Delivery for instance. A non-payer can add tiles too.`,
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.salesGroup")} › ${en("settings.homeScreen.title")} › ${en("settings.keypadTiles.title")}.`,
                },
                {
                  text: `Tap ${en("settings.keypadTiles.add")}, type a name, pick the VAT rate and save.`,
                },
                {
                  text: "Tap a tile you do not want and delete it. Drag the tiles to change their order; the keypad follows it.",
                },
              ],
            },
            {
              kind: "list",
              items: [
                "A quicker way: hold a tile on the home screen and its settings open.",
                `A tile of your own is also a catalog item whose price is typed at the sale. You find it in ${en("nav.settings")} › ${en("settings.salesGroup")} › ${en("catalog.items.title")} and can sell it on a bill as well.`,
                `Deleting a tile deletes its item too. ${en("settings.keypadTiles.reset")} in the menu brings the original tiles back instead and leaves your items in the catalog.`,
                "A change applies to new sales. Documents already issued stay as they are.",
                "Splitting your takings, say between a café and a shop? A tile can have a business activity too, see [A café and a shop in one business](vice-cinnosti).",
              ],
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
                `In ${en("nav.activity")} › ${en("activity.tabs.sales")} the sale is listed as ${en("activity.sales.keypad")}. No bill is created for it. More in [Your sales](prehled-prodeju).`,
                'The document lists each line of the sale under the name of its tile, at its rate, with any tip on a line of its own. A sale without lines is listed as "Zboží a služby" (goods and services). See [Receipts and tax documents](doklady).',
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
                  answer: `With the PIN lock on, a device with the ${en("access.permission.sell")} permission. The home screen modes and the tiles need ${en("access.permission.settings")}, refunds need ${en("access.permission.refund")}. More in [Several devices, PIN and permissions](vice-zarizeni).`,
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
                    "The app shows the default tiles in your language, while the document always has them in Czech. Names you type yourself are the same everywhere. Once you edit any default tile, all of them are saved in Czech, and the app shows them so from then on.",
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
