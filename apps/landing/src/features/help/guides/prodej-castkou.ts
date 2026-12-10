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
  updated: "2026-12-10",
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
                "Plátce DPH, který v aplikaci vydává doklady, ještě vybere, co prodal. Podle toho dostane prodej název a sazbu DPH.",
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
                  text: `Jste-li plátce DPH a vydáváte doklady, objeví se otázka ${cs("taxRatePrompt.keypad.title")}. Vyberte, co jste prodali. U každé volby je i sazba DPH. ${cs("taxRatePrompt.cancel")} prodej nenaúčtuje a částka zůstane zadaná.`,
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
              text: `Daňový doklad musí uvést, co se prodalo a s jakou sazbou. Proto se aplikace plátce DPH, který v ní vydává [doklady](doklady), ptá: ${csText("taxRatePrompt.keypad.description")} Neplátce ani plátce bez dokladů se aplikace neptá.`,
            },
            {
              kind: "list",
              items: [
                `Co obsluha nabízí, nastavíte v ${cs("nav.settings")} › ${cs("settings.taxesGroup")} › ${cs("settings.taxRates.title")} › ${cs("settings.taxRates.generalItems.title")}. Každá aktivní sazba má vlastní pole a názvy v něm oddělíte čárkou, třeba „Káva, Čaj, Limonáda 0,5 l“. Čárka před číslicí patří k názvu.`,
                `Dokud sazbu nenastavíte, nabízí výchozí názvy: ${cs("taxRatePrompt.generalItem.food")} a ${cs("taxRatePrompt.generalItem.nonAlcoholicDrinks")} u sazby 12 %, ${cs("taxRatePrompt.generalItem.alcoholicDrinks")} u sazby 21 %.`,
                "Sazba s prázdným polem nenabízí nic, archivovaná sazba také ne. Otázka řadí názvy od nejnižší sazby.",
                "Vybraný název platí jen pro tento prodej, nastavení se tím nemění.",
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Když otázka nenabídne nic, z klávesnice nic nenaúčtujete. Přidejte sazbu DPH nebo k některé sazbě doplňte názvy.",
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
                `Na dokladu je prodej pod názvem, který obsluha vybrala, se svou sazbou. Spropitné je na dokladu zvlášť. Prodej bez názvu doklad uvede jako „Zboží a služby“. Víc v návodu [Účtenky a daňové doklady](doklady).`,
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
                `Prodej, kterému obsluha vybrala název, vrátíte i jako položku: ${cs("refund.page.choice.part")} › ${cs("refund.dialog.mode.items")}. Opravný doklad ho pak uvede pod stejným názvem a se stejnou sazbou.`,
                "Položka se vrací celá. Jen část ceny vrátíte částkou.",
                "Prodej bez názvu vrátíte částkou.",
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
                "jeden nákup obsahuje zboží s různými sazbami DPH. Z klávesnice má prodej vždy jednu sazbu,",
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
                  answer: `Se zapnutým zámkem PINem zařízení s oprávněním ${cs("access.permission.sell")}. Režimy hlavní obrazovky a názvy u sazeb mění zařízení s oprávněním ${cs("access.permission.settings")}, vracet peníze smí to s oprávněním ${cs("access.permission.refund")}. Víc v návodu [Více zařízení, PIN a oprávnění](vice-zarizeni).`,
                },
                {
                  question: "Prodávám jídlo i alkohol najednou. Co vybrat?",
                  answer:
                    "Z klávesnice má prodej jednu sazbu DPH. Nákup se zbožím s různými sazbami naúčtujte přes účet, nebo ho rozdělte na dva prodeje.",
                },
                {
                  question:
                    "Proč je na slovenském nebo anglickém displeji název jinak než na dokladu?",
                  answer:
                    "Výchozí názvy aplikace ukazuje v jazyce, který máte nastavený, na dokladu jsou vždy česky. Názvy, které napíšete sami, jsou všude stejné.",
                },
                {
                  question: "Doklad čeká, protože nezná sazbu. Co s tím?",
                  answer:
                    "Výjimečně si prodej název nezapamatuje, třeba když se aplikace během spropitného zavřela. Sazbu pak doplníte v detailu platby, víc v návodu [Účtenky a daňové doklady](doklady).",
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
                "Platiteľ DPH, ktorý v aplikácii vydáva doklady, ešte vyberie, čo predal. Podľa toho dostane predaj názov a sadzbu DPH.",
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
                  text: `Ak ste platiteľ DPH a vydávate doklady, objaví sa otázka ${sk("taxRatePrompt.keypad.title")}. Vyberte, čo ste predali. Pri každej voľbe je aj sadzba DPH. ${sk("taxRatePrompt.cancel")} predaj nenaúčtuje a suma zostane zadaná.`,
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
              text: `Daňový doklad musí uviesť, čo sa predalo a s akou sadzbou. Preto sa aplikácia platiteľa DPH, ktorý v nej vydáva [doklady](doklady), pýta: ${skText("taxRatePrompt.keypad.description")} Neplatiteľa ani platiteľa bez dokladov sa aplikácia nepýta.`,
            },
            {
              kind: "list",
              items: [
                `Čo obsluha ponúka, nastavíte v ${sk("nav.settings")} › ${sk("settings.taxesGroup")} › ${sk("settings.taxRates.title")} › ${sk("settings.taxRates.generalItems.title")}. Každá aktívna sadzba má vlastné pole a názvy v ňom oddelíte čiarkou, napríklad „Káva, Čaj, Limonáda 0,5 l“. Čiarka pred číslicou patrí k názvu.`,
                `Kým sadzbu nenastavíte, ponúka predvolené názvy: ${sk("taxRatePrompt.generalItem.food")} a ${sk("taxRatePrompt.generalItem.nonAlcoholicDrinks")} pri sadzbe 12 %, ${sk("taxRatePrompt.generalItem.alcoholicDrinks")} pri sadzbe 21 %.`,
                "Sadzba s prázdnym poľom neponúka nič, archivovaná sadzba tiež nie. Otázka radí názvy od najnižšej sadzby.",
                "Vybraný názov platí len pre tento predaj, nastavenie sa tým nemení.",
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Keď otázka neponúkne nič, z klávesnice nič nenaúčtujete. Pridajte sadzbu DPH alebo k niektorej sadzbe doplňte názvy.",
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
                "Na doklade je predaj pod názvom, ktorý obsluha vybrala, so svojou sadzbou. Prepitné je na doklade zvlášť. Predaj bez názvu doklad uvedie ako „Zboží a služby“. Viac v návode [Účtenky a daňové doklady](doklady).",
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
                `Predaj, ktorému obsluha vybrala názov, vrátite aj ako položku: ${sk("refund.page.choice.part")} › ${sk("refund.dialog.mode.items")}. Opravný doklad ho potom uvedie pod rovnakým názvom a s rovnakou sadzbou.`,
                "Položka sa vracia celá. Len časť ceny vrátite sumou.",
                "Predaj bez názvu vrátite sumou.",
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
                "jeden nákup obsahuje tovar s rôznymi sadzbami DPH. Z klávesnice má predaj vždy jednu sadzbu,",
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
                  answer: `So zapnutým zámkom PINom zariadenie s oprávnením ${sk("access.permission.sell")}. Režimy hlavnej obrazovky a názvy pri sadzbách mení zariadenie s oprávnením ${sk("access.permission.settings")}, vracať peniaze smie to s oprávnením ${sk("access.permission.refund")}. Viac v návode [Viac zariadení, PIN a oprávnenia](vice-zarizeni).`,
                },
                {
                  question: "Predávam jedlo aj alkohol naraz. Čo vybrať?",
                  answer:
                    "Z klávesnice má predaj jednu sadzbu DPH. Nákup s tovarom s rôznymi sadzbami naúčtujte cez účet, alebo ho rozdeľte na dva predaje.",
                },
                {
                  question: "Prečo je na displeji názov inak než na doklade?",
                  answer:
                    "Predvolené názvy aplikácia ukazuje v jazyku, ktorý máte nastavený, na doklade sú vždy po česky. Názvy, ktoré napíšete sami, sú všade rovnaké.",
                },
                {
                  question: "Doklad čaká, pretože nepozná sadzbu. Čo s tým?",
                  answer:
                    "Výnimočne si predaj názov nezapamätá, napríklad keď sa aplikácia počas prepitného zavrela. Sadzbu potom doplníte v detaile platby, viac v návode [Účtenky a daňové doklady](doklady).",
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
                "A VAT payer that issues documents in the app also picks what was sold. That gives the sale its name and its VAT rate.",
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
                  text: `If you are a VAT payer and issue documents, the app asks ${en("taxRatePrompt.keypad.title")}. Pick what you sold; each choice shows its VAT rate. ${en("taxRatePrompt.cancel")} charges nothing and keeps the amount typed in.`,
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
              text: `A tax document has to say what was sold and at which rate. That is why the app of a VAT payer that issues [documents](doklady) in it asks: ${enText("taxRatePrompt.keypad.description")} A non-payer, or a VAT payer without documents, is not asked.`,
            },
            {
              kind: "list",
              items: [
                `You set what staff can choose in ${en("nav.settings")} › ${en("settings.taxesGroup")} › ${en("settings.taxRates.title")} › ${en("settings.taxRates.generalItems.title")}. Each active rate has its own field; separate the names with commas, for example "Coffee, Tea, Lemonade 0,5 l". A comma before a digit belongs to the name.`,
                `Until you set a rate, it offers the default names: ${en("taxRatePrompt.generalItem.food")} and ${en("taxRatePrompt.generalItem.nonAlcoholicDrinks")} at 12 %, ${en("taxRatePrompt.generalItem.alcoholicDrinks")} at 21 %.`,
                "A rate with an empty field offers nothing, and neither does an archived rate. The question lists the names from the lowest rate up.",
                "The name you pick applies to this one sale; no setting changes.",
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "If the question offers nothing, you cannot charge from the keypad. Add a VAT rate or give one of your rates some names.",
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
                'The document lists the sale under the name staff picked, at its rate, with any tip on a line of its own. A sale without a name is listed as "Zboží a služby" (goods and services). See [Receipts and tax documents](doklady).',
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
                `A sale that staff gave a name can also be refunded as an item: ${en("refund.page.choice.part")} › ${en("refund.dialog.mode.items")}. The corrective document then lists it under the same name and rate.`,
                "The item comes back whole. To return only part of the price, refund an amount.",
                "A sale without a name is refunded by amount.",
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
                "one purchase mixes goods at different VAT rates, as a keypad sale always has a single rate,",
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
                  answer: `With the PIN lock on, a device with the ${en("access.permission.sell")} permission. The home screen modes and the names at the rates need ${en("access.permission.settings")}, refunds need ${en("access.permission.refund")}. More in [Several devices, PIN and permissions](vice-zarizeni).`,
                },
                {
                  question:
                    "I sell food and alcohol in one go. What do I pick?",
                  answer:
                    "A keypad sale has one VAT rate. Charge a purchase with goods at different rates through a bill, or split it into two sales.",
                },
                {
                  question:
                    "Why does the screen name a sale differently from its document?",
                  answer:
                    "The app shows the default names in your language, while the document always has them in Czech. Names you type yourself are the same everywhere.",
                },
                {
                  question:
                    "A document is waiting because it lacks a rate. What now?",
                  answer:
                    "Now and then a sale does not keep its name, for example when the app closed during the tip step. You then add the rate in the payment's detail; see [Receipts and tax documents](doklady).",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
