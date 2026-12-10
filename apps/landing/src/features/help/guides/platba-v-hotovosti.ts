import { appLabels, appTexts, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")
const csText = appTexts("cs")
const skText = appTexts("sk")
const enText = appTexts("en")

/** Cash: the method, taking it, rounding, tips, EET, refunds and the drawer. */
export const platbaVHotovosti: HelpGuide = {
  category: "payments",
  updated: "2026-12-10",
  related: ["prvni-platba", "spropitne", "vraceni-penez", "statistiky"],
  content: {
    cs: {
      title: "Platba v hotovosti",
      description:
        "Jak zapnout hotovost a přijmout ji, jak aplikace zaokrouhluje na celé koruny, co se stane, když vám zákazník nechá drobné, a jak hotovost vrátit.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                `Hotovost je platební metoda v ${cs("nav.settings")} › ${cs("settings.payments")} › ${cs("settings.paymentAccounts.title")}. Nový podnik ji má zapnutou.`,
                `Na obrazovce platby zvolte ${cs("paymentWait.method.cash")}, převezměte peníze a klepněte na ${cs("paymentWait.cashPaid.action")}.`,
                "Platbu v korunách aplikace zaokrouhlí na celé koruny. Kolik vrátit zákazníkovi, nepočítá.",
                "Do EET jde hotovost, kterou jste opravdu přijali. Vrácení z pokladny vydáte také v celých korunách.",
              ],
            },
          ],
        },
        {
          id: "zapnuti",
          title: "Zapnutí a pořadí metod",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.payments")} › ${cs("settings.paymentAccounts.title")}.`,
                },
                {
                  text: `Přepínačem u ${cs("settings.paymentAccounts.method.cashRegister")} hotovost zapnete nebo vypnete. Vypnutá hotovost se na obrazovce platby nenabízí.`,
                },
                {
                  text: `Pořadí změníte přetažením řádku. ${csText("settings.paymentAccounts.order.description")} Ta má u sebe štítek ${cs("settings.paymentAccounts.default")}.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Platí-li u vás většina zákazníků hotově, dejte hotovost na první místo. Každá platba se pak otevře rovnou na ní.",
            },
          ],
        },
        {
          id: "postup",
          title: "Jak přijmout hotovost",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Naúčtujte. Zadejte částku na klávesnici, nebo otevřete účet, a klepněte na ${cs("home.pay")}. Máte-li zapnuté spropitné, aplikace se na něj nejdřív zeptá.`,
                },
                {
                  text: `Na obrazovce platby zvolte ${cs("paymentWait.method.cash")}, pokud už není vybraná.`,
                },
                {
                  text: `Zkontrolujte pole ${cs("paymentWait.cashPaid.received")}. Je předvyplněné cenou zaokrouhlenou pro hotovost. Když vám zákazník nechá drobné, částku zvyšte; pod polem uvidíte rozdíl proti ceně.`,
                },
                {
                  text: `Klepněte na ${cs("paymentWait.cashPaid.action")}. Aplikace ukáže ${cs("paymentWait.paid")}.`,
                  shot: {
                    name: "paid",
                    alt: "Potvrzení přijaté platby v hotovosti",
                  },
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: `Do pole ${cs("paymentWait.cashPaid.received")} nepište bankovku, kterou vám zákazník podal, ale kolik si necháváte. Platí-li 79 Kč pětistovkou a vy vracíte 421 Kč, nechte v poli 79. Kolik vrátit, aplikace nepočítá.`,
            },
            {
              kind: "paragraph",
              text: `Přijatá hotovost, která se liší od ceny, je pak vidět v detailu platby v ${cs("nav.activity")} › ${cs("activity.tabs.payments")}.`,
            },
          ],
        },
        {
          id: "zaokrouhleni",
          title: "Zaokrouhlení na celé koruny",
          blocks: [
            {
              kind: "list",
              items: [
                "Platbu v korunách aplikace zaokrouhlí na celé koruny, od 50 haléřů nahoru: 78,90 Kč na 79 Kč, 78,40 Kč na 78 Kč.",
                "Méně než zaokrouhlenou cenu zadat nejde. Víc ano, když vám zákazník nechá drobné.",
                "Platba v jiné měně se nezaokrouhluje, pole začíná přesnou částkou.",
                `Platbu, která po zaokrouhlení vychází na nulu, třeba za 0,40 Kč, hotově přijmout nejde. Karta ${cs("paymentWait.method.cash")} je pak šedá a pod ní stojí: „${csText("paymentWait.cashPaid.notPayable")}“`,
              ],
            },
          ],
        },
        {
          id: "spropitne",
          title: "Hotovost a spropitné",
          blocks: [
            {
              kind: "list",
              items: [
                "Pole s přijatou hotovostí je předvyplněné cenou i se spropitným, zaokrouhlenou jako celek.",
                "Má-li platba spropitné, je spropitným všechno, co zákazník dal nad cenu zboží zaokrouhlenou na koruny. Drobné, které vám nechá, se k němu přičtou.",
                "Platba bez spropitného nechá drobné navíc jako přeplatek. Spropitné se z nich nestane.",
                "Spropitné v hotovosti se proto může od zvoleného lišit o drobné. Detail platby ukazuje to, které jste opravdu dostali.",
              ],
            },
            {
              kind: "paragraph",
              text: "Jak spropitné nastavit a kdo ho zadává, popisuje návod [Spropitné](spropitne).",
            },
          ],
        },
        {
          id: "cast-hotove",
          title: "Část hotově, část jinak",
          blocks: [
            {
              kind: "paragraph",
              text: `Jedna platba se platí jedním způsobem a zaplatit jen část účtu nejde. Chce-li host část zaplatit hotově a zbytek kartou, rozdělte účet tlačítkem ${cs("bill.split.button.aria")} a každý účet zaplaťte zvlášť. Postup je v návodu [Prodej na účty](prodej-na-ucty).`,
            },
          ],
        },
        {
          id: "eet",
          title: "Hotovost a EET",
          blocks: [
            {
              kind: "list",
              items: [
                "Se zapnutou evidencí tržeb se hotovost eviduje jako každá jiná platba v korunách, jakmile ji označíte jako zaplacenou.",
                "Eviduje se přijatá hotovost, ne přesná cena: platba za 78,90 Kč jako 79 Kč, a nechá-li vám zákazník drobné, i s nimi.",
                `Při volbě ${cs("settings.eet.tip.employees.title")} se eviduje jen cena zboží zaokrouhlená na koruny, bez spropitného.`,
              ],
            },
            {
              kind: "paragraph",
              text: "Jak evidenci zapnout, popisuje návod [Nastavení EET](nastaveni-eet).",
            },
          ],
        },
        {
          id: "vraceni",
          title: "Vrácení hotovosti",
          blocks: [
            {
              kind: "paragraph",
              text: `Hotovost vrátíte v detailu platby tlačítkem ${cs("paymentDetail.refunds.action")} a způsobem ${cs("refund.dialog.method.cashRegister")}. Aplikace vám řekne, kolik vydat z pokladny: v korunách vždy celé koruny, zaokrouhlené od 50 haléřů nahoru. Stejnou částku pošle do EET jako storno. Celý postup je v návodu [Vrácení peněz a zrušení platby](vraceni-penez).`,
            },
          ],
        },
        {
          id: "doklady",
          title: "Hotovost na dokladech",
          blocks: [
            {
              kind: "paragraph",
              text: "Na dokladu k hotovostní platbě je zboží za přesnou cenu. Pod celkem je řádek „Zaokrouhlení“ s rozdílem do celých korun a drobné navíc jako „Spropitné“, nebo, u platby bez spropitného, „Přeplatek“. Do základu DPH nic z toho nepatří. Doklad uvádí, že se platilo hotově. Víc v návodu [Doklady](doklady).",
            },
          ],
        },
        {
          id: "konec-dne",
          title: "Pokladna na konci dne",
          blocks: [
            {
              kind: "paragraph",
              text: `Kolik má být v pokladně, ukáže očekávaná hotovost v ${cs("nav.activity")} › ${cs("activity.tabs.stats")}. Počítá s cenou plateb, ne s přijatou hotovostí, takže zaokrouhlení a drobné navíc v ní nejsou. Uzávěrku dne aplikace nemá. Jak pokladnu spočítat, popisuje návod [Statistiky a konec dne](statistiky).`,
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
                  question: `Proč na obrazovce platby chybí ${csText("paymentWait.method.cash")}?`,
                  answer: `Hotovost je vypnutá v ${cs("nav.settings")} › ${cs("settings.payments")} › ${cs("settings.paymentAccounts.title")}, nebo je nastavená v jiné měně, než platíte; to nastavení ukáže u řádku. Šedá karta znamená, že platba po zaokrouhlení vychází na nulu.`,
                },
                {
                  question: "Proč nejde zadat méně, než je cena?",
                  answer:
                    "Přijatá hotovost nesmí být nižší než cena zaokrouhlená na celé koruny. Méně by byl nedoplatek. Chybějící peníze řešte se zákazníkem, nebo platbu zrušte a naúčtujte znovu.",
                },
                {
                  question:
                    "Proč mobil obsluhy chce PIN, když označím hotovost?",
                  answer: `Označit hotovost jako zaplacenou smí zařízení s oprávněním ${cs("access.permission.confirm")}. ${cs("access.role.waiter")} ho nemá, ${cs("access.role.counter")} ano. Víc v návodu [Více zařízení, PIN a oprávnění](vice-zarizeni).`,
                },
                {
                  question: "Proč pokladna nesedí o pár korun?",
                  answer:
                    "Očekávaná hotovost počítá s přesnou cenou plateb. Zaokrouhlení a drobné, které vám zákazníci nechali, v ní nejsou.",
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Platba v hotovosti",
      description:
        "Ako zapnúť hotovosť a prijať ju, ako aplikácia zaokrúhľuje na celé koruny, čo sa stane, keď vám zákazník nechá drobné, a ako hotovosť vrátiť.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                `Hotovosť je platobná metóda v ${sk("nav.settings")} › ${sk("settings.payments")} › ${sk("settings.paymentAccounts.title")}. Nový podnik ju má zapnutú.`,
                `Na obrazovke platby zvoľte ${sk("paymentWait.method.cash")}, prevezmite peniaze a ťuknite na ${sk("paymentWait.cashPaid.action")}.`,
                "Platbu v českých korunách aplikácia zaokrúhli na celé koruny. Koľko vrátiť zákazníkovi, nepočíta.",
                "Do EET ide hotovosť, ktorú ste naozaj prijali. Vrátenie z pokladne vydáte tiež v celých korunách.",
              ],
            },
          ],
        },
        {
          id: "zapnuti",
          title: "Zapnutie a poradie metód",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.payments")} › ${sk("settings.paymentAccounts.title")}.`,
                },
                {
                  text: `Prepínačom pri ${sk("settings.paymentAccounts.method.cashRegister")} hotovosť zapnete alebo vypnete. Vypnutá hotovosť sa na obrazovke platby neponúka.`,
                },
                {
                  text: `Poradie zmeníte pretiahnutím riadku. ${skText("settings.paymentAccounts.order.description")} Tá má pri sebe štítok ${sk("settings.paymentAccounts.default")}.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Ak u vás väčšina zákazníkov platí v hotovosti, dajte hotovosť na prvé miesto. Každá platba sa potom otvorí rovno na nej.",
            },
          ],
        },
        {
          id: "postup",
          title: "Ako prijať hotovosť",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Naúčtujte. Zadajte sumu na klávesnici alebo otvorte účet a ťuknite na ${sk("home.pay")}. Ak máte zapnuté prepitné, aplikácia sa naň najprv opýta.`,
                },
                {
                  text: `Na obrazovke platby zvoľte ${sk("paymentWait.method.cash")}, ak už nie je vybraná.`,
                },
                {
                  text: `Skontrolujte pole ${sk("paymentWait.cashPaid.received")}. Je predvyplnené cenou zaokrúhlenou pre hotovosť. Keď vám zákazník nechá drobné, sumu zvýšte; pod poľom uvidíte rozdiel oproti cene.`,
                },
                {
                  text: `Ťuknite na ${sk("paymentWait.cashPaid.action")}. Aplikácia ukáže ${sk("paymentWait.paid")}.`,
                  shot: {
                    name: "paid",
                    alt: "Potvrdenie prijatej platby v hotovosti",
                  },
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: `Do poľa ${sk("paymentWait.cashPaid.received")} nepíšte bankovku, ktorú vám zákazník podal, ale koľko si necháte. Ak platí 79 Kč päťstovkou a vy vraciate 421 Kč, nechajte v poli 79. Koľko vrátiť, aplikácia nepočíta.`,
            },
            {
              kind: "paragraph",
              text: `Prijatá hotovosť, ktorá sa líši od ceny, je potom vidieť v detaile platby v ${sk("nav.activity")} › ${sk("activity.tabs.payments")}.`,
            },
          ],
        },
        {
          id: "zaokrouhleni",
          title: "Zaokrúhlenie na celé koruny",
          blocks: [
            {
              kind: "list",
              items: [
                "Platbu v českých korunách aplikácia zaokrúhli na celé koruny, od 50 halierov nahor: 78,90 Kč na 79 Kč, 78,40 Kč na 78 Kč.",
                "Menej než zaokrúhlenú cenu zadať nejde. Viac áno, keď vám zákazník nechá drobné.",
                "Platba v eurách alebo inej mene sa nezaokrúhľuje, pole začína presnou sumou.",
                `Platbu, ktorá po zaokrúhlení vychádza na nulu, napríklad za 0,40 Kč, v hotovosti prijať nejde. Karta ${sk("paymentWait.method.cash")} je potom sivá a pod ňou stojí: „${skText("paymentWait.cashPaid.notPayable")}“`,
              ],
            },
          ],
        },
        {
          id: "spropitne",
          title: "Hotovosť a prepitné",
          blocks: [
            {
              kind: "list",
              items: [
                "Pole s prijatou hotovosťou je predvyplnené cenou aj s prepitným, zaokrúhlenou ako celok.",
                "Ak má platba prepitné, je prepitným všetko, čo zákazník dal nad cenu tovaru zaokrúhlenú na koruny. Drobné, ktoré vám nechá, sa k nemu pripočítajú.",
                "Platba bez prepitného nechá drobné navyše ako preplatok. Prepitné sa z nich nestane.",
                "Prepitné v hotovosti sa preto môže od zvoleného líšiť o drobné. Detail platby ukazuje to, ktoré ste naozaj dostali.",
              ],
            },
            {
              kind: "paragraph",
              text: "Ako prepitné nastaviť a kto ho zadáva, opisuje návod [Prepitné](spropitne).",
            },
          ],
        },
        {
          id: "cast-hotove",
          title: "Časť v hotovosti, časť inak",
          blocks: [
            {
              kind: "paragraph",
              text: `Jedna platba sa platí jedným spôsobom a zaplatiť len časť účtu nejde. Ak chce hosť časť zaplatiť v hotovosti a zvyšok kartou, rozdeľte účet tlačidlom ${sk("bill.split.button.aria")} a každý účet zaplaťte zvlášť. Postup je v návode [Predaj na účty](prodej-na-ucty).`,
            },
          ],
        },
        {
          id: "eet",
          title: "Hotovosť a EET",
          blocks: [
            {
              kind: "list",
              items: [
                "So zapnutou evidenciou tržieb sa hotovosť eviduje ako každá iná platba v českých korunách, hneď ako ju označíte ako zaplatenú.",
                "Eviduje sa prijatá hotovosť, nie presná cena: platba za 78,90 Kč ako 79 Kč, a ak vám zákazník nechá drobné, aj s nimi.",
                `Pri voľbe ${sk("settings.eet.tip.employees.title")} sa eviduje len cena tovaru zaokrúhlená na koruny, bez prepitného.`,
              ],
            },
            {
              kind: "paragraph",
              text: "Ako evidenciu zapnúť, opisuje návod [Nastavenie EET](nastaveni-eet).",
            },
          ],
        },
        {
          id: "vraceni",
          title: "Vrátenie hotovosti",
          blocks: [
            {
              kind: "paragraph",
              text: `Hotovosť vrátite v detaile platby tlačidlom ${sk("paymentDetail.refunds.action")} a spôsobom ${sk("refund.dialog.method.cashRegister")}. Aplikácia vám povie, koľko vydať z pokladne: v českých korunách vždy celé koruny, zaokrúhlené od 50 halierov nahor. Rovnakú sumu pošle do EET ako storno. Celý postup je v návode [Vrátenie peňazí a zrušenie platby](vraceni-penez).`,
            },
          ],
        },
        {
          id: "doklady",
          title: "Hotovosť na dokladoch",
          blocks: [
            {
              kind: "paragraph",
              text: "Na doklade k hotovostnej platbe je tovar za presnú cenu. Pod celkom je riadok „Zaokrouhlení“ s rozdielom do celých korún a drobné navyše ako „Spropitné“, alebo, pri platbe bez prepitného, „Přeplatek“. Do základu DPH nič z toho nepatrí. Doklad uvádza, že sa platilo v hotovosti. Viac v návode [Doklady](doklady).",
            },
          ],
        },
        {
          id: "konec-dne",
          title: "Pokladnica na konci dňa",
          blocks: [
            {
              kind: "paragraph",
              text: `Koľko má byť v pokladnici, ukáže očakávaná hotovosť v ${sk("nav.activity")} › ${sk("activity.tabs.stats")}. Počíta s cenou platieb, nie s prijatou hotovosťou, takže zaokrúhlenie a drobné navyše v nej nie sú. Uzávierku dňa aplikácia nemá. Ako pokladnicu spočítať, opisuje návod [Štatistiky a koniec dňa](statistiky).`,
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
                  question: `Prečo na obrazovke platby chýba ${skText("paymentWait.method.cash")}?`,
                  answer: `Hotovosť je vypnutá v ${sk("nav.settings")} › ${sk("settings.payments")} › ${sk("settings.paymentAccounts.title")}, alebo je nastavená v inej mene, než platíte; to nastavenie ukáže pri riadku. Sivá karta znamená, že platba po zaokrúhlení vychádza na nulu.`,
                },
                {
                  question: "Prečo nejde zadať menej, než je cena?",
                  answer:
                    "Prijatá hotovosť nesmie byť nižšia než cena zaokrúhlená na celé koruny. Menej by bol nedoplatok. Chýbajúce peniaze riešte so zákazníkom, alebo platbu zrušte a naúčtujte znova.",
                },
                {
                  question:
                    "Prečo mobil obsluhy chce PIN, keď označím hotovosť?",
                  answer: `Označiť hotovosť ako zaplatenú smie zariadenie s oprávnením ${sk("access.permission.confirm")}. ${sk("access.role.waiter")} ho nemá, ${sk("access.role.counter")} áno. Viac v návode [Viac zariadení, PIN a oprávnenia](vice-zarizeni).`,
                },
                {
                  question: "Prečo pokladnica nesedí o pár korún?",
                  answer:
                    "Očakávaná hotovosť počíta s presnou cenou platieb. Zaokrúhlenie a drobné, ktoré vám zákazníci nechali, v nej nie sú.",
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Cash payments",
      description:
        "How to turn cash on and take it, how the app rounds to whole crowns, what happens when the customer leaves the change, and how to give cash back.",
      sections: [
        {
          id: "v-kostce",
          title: "In brief",
          blocks: [
            {
              kind: "list",
              items: [
                `Cash is a payment method in ${en("nav.settings")} › ${en("settings.payments")} › ${en("settings.paymentAccounts.title")}. A new business has it on.`,
                `On the payment screen choose ${en("paymentWait.method.cash")}, take the money and tap ${en("paymentWait.cashPaid.action")}.`,
                "The app rounds a payment in Czech crowns to whole crowns. It does not work out the change to give back.",
                "EET is sent the cash you actually received. Cash refunds are handed out in whole crowns too.",
              ],
            },
          ],
        },
        {
          id: "zapnuti",
          title: "Turning it on and the order of methods",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.payments")} › ${en("settings.paymentAccounts.title")}.`,
                },
                {
                  text: `The switch next to ${en("settings.paymentAccounts.method.cashRegister")} turns cash on or off. When it is off, the payment screen does not offer cash.`,
                },
                {
                  text: `Drag a row to change the order. ${enText("settings.paymentAccounts.order.description")} That one is marked ${en("settings.paymentAccounts.default")}.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "If most of your customers pay in cash, put cash first. Every payment then opens on it.",
            },
          ],
        },
        {
          id: "postup",
          title: "How to take cash",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Charge. Enter the amount on the keypad, or open a bill, and tap ${en("home.pay")}. If tips are on, the app asks about the tip first.`,
                },
                {
                  text: `On the payment screen choose ${en("paymentWait.method.cash")}, if it is not chosen already.`,
                },
                {
                  text: `Check the ${en("paymentWait.cashPaid.received")} field. It starts at the price rounded for cash. When the customer leaves the change, raise the amount; the field then shows the difference from the price.`,
                },
                {
                  text: `Tap ${en("paymentWait.cashPaid.action")}. The app shows ${en("paymentWait.paid")}.`,
                  shot: {
                    name: "paid",
                    alt: "A cash payment confirmed as received",
                  },
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: `In ${en("paymentWait.cashPaid.received")}, enter what you keep, not the note the customer handed you. If they pay 79 Kč with a 500 note and you give back 421 Kč, leave 79 in the field. The app does not work out the change.`,
            },
            {
              kind: "paragraph",
              text: `Cash received that differs from the price shows in the payment's detail in ${en("nav.activity")} › ${en("activity.tabs.payments")}.`,
            },
          ],
        },
        {
          id: "zaokrouhleni",
          title: "Rounding to whole crowns",
          blocks: [
            {
              kind: "list",
              items: [
                "The app rounds a payment in Czech crowns to whole crowns, 50 haléř and up rounding up: 78.90 Kč to 79 Kč, 78.40 Kč to 78 Kč.",
                "You cannot enter less than the rounded price. You can enter more, when the customer leaves the change.",
                "A payment in any other currency is not rounded: the field starts at the exact amount.",
                `A payment that rounds to nothing, such as 0.40 Kč, cannot be taken in cash. The ${en("paymentWait.method.cash")} tab is then greyed out, with this below it: “${enText("paymentWait.cashPaid.notPayable")}”`,
              ],
            },
          ],
        },
        {
          id: "spropitne",
          title: "Cash and tips",
          blocks: [
            {
              kind: "list",
              items: [
                "The cash received field starts at the price with the tip, rounded as a whole.",
                "When a payment has a tip, everything the customer gave above the price of the goods, rounded to crowns, is the tip. Change they leave you is added to it.",
                "A payment without a tip keeps extra change as an overpayment. It does not become a tip.",
                "A cash tip can therefore differ from the one chosen by small change. The payment's detail shows the tip you actually received.",
              ],
            },
            {
              kind: "paragraph",
              text: "How to set up tips and who enters them is in the guide [Tips](spropitne).",
            },
          ],
        },
        {
          id: "cast-hotove",
          title: "Part in cash, part another way",
          blocks: [
            {
              kind: "paragraph",
              text: `One payment is paid one way, and you cannot pay only part of a bill. If a guest wants to pay part in cash and the rest by card, split the bill with ${en("bill.split.button.aria")} and pay each bill on its own. The guide [Selling on bills](prodej-na-ucty) shows how.`,
            },
          ],
        },
        {
          id: "eet",
          title: "Cash and EET",
          blocks: [
            {
              kind: "list",
              items: [
                "With sales reporting on, cash is reported like any other payment in Czech crowns, as soon as you mark it paid.",
                "What is reported is the cash received, not the exact price: a payment of 78.90 Kč as 79 Kč, and with the change if the customer leaves it.",
                `With ${en("settings.eet.tip.employees.title")} chosen, only the price of the goods, rounded to crowns, is reported, without the tip.`,
              ],
            },
            {
              kind: "paragraph",
              text: "How to turn reporting on is in the guide [Setting up EET](nastaveni-eet).",
            },
          ],
        },
        {
          id: "vraceni",
          title: "Giving cash back",
          blocks: [
            {
              kind: "paragraph",
              text: `Give cash back from the payment's detail with ${en("paymentDetail.refunds.action")} and ${en("refund.dialog.method.cashRegister")}. The app tells you how much to hand out of the drawer: in Czech crowns always whole crowns, 50 haléř and up rounding up. It sends the same amount to EET as the reversal. The whole flow is in the guide [Refunds and cancelling a payment](vraceni-penez).`,
            },
          ],
        },
        {
          id: "doklady",
          title: "Cash on documents",
          blocks: [
            {
              kind: "paragraph",
              text: "A document for a cash payment lists the goods at their exact price. Below the total, the row “Zaokrouhlení” shows the difference to whole crowns, and extra change shows as “Spropitné” or, on a payment without a tip, “Přeplatek”. None of it is in the VAT base. The document says the payment was in cash. More in the guide [Documents](doklady).",
            },
          ],
        },
        {
          id: "konec-dne",
          title: "The drawer at the end of the day",
          blocks: [
            {
              kind: "paragraph",
              text: `The expected cash in ${en("nav.activity")} › ${en("activity.tabs.stats")} tells you what should be in the drawer. It counts the price of the payments, not the cash received, so rounding and extra change are not in it. The app has no end-of-day closing. How to count the drawer is in the guide [Statistics and the end of the day](statistiky).`,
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
                  question: `Why is ${enText("paymentWait.method.cash")} missing from the payment screen?`,
                  answer: `Cash is off in ${en("nav.settings")} › ${en("settings.payments")} › ${en("settings.paymentAccounts.title")}, or it is set up in another currency than the payment; the settings say so next to the row. A greyed-out tab means the payment rounds to nothing.`,
                },
                {
                  question: "Why can't I enter less than the price?",
                  answer:
                    "The cash received cannot be below the price rounded to whole crowns. Anything less would be an underpayment. Settle the missing money with the customer, or cancel the payment and charge again.",
                },
                {
                  question:
                    "Why does a waiter's phone ask for a PIN when I mark cash paid?",
                  answer: `Marking cash paid needs the ${en("access.permission.confirm")} permission. A ${en("access.role.waiter")} does not have it, the ${en("access.role.counter")} does. More in the guide [Several devices, PIN and permissions](vice-zarizeni).`,
                },
                {
                  question: "Why is the drawer a few crowns off?",
                  answer:
                    "The expected cash counts the exact price of the payments. Rounding and change customers left you are not in it.",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
