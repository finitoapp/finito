import { appLabels, appTexts, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")
const csText = appTexts("cs")
const skText = appTexts("sk")
const enText = appTexts("en")

/** Tips: the settings, the tip step, payment methods, reports and EET. */
export const spropitne: HelpGuide = {
  category: "payments",
  updated: "2026-12-30",
  related: ["vraceni-penez"],
  content: {
    cs: {
      title: "Spropitné",
      description:
        "Jak nastavit spropitné, které vybírá zákazník nebo zadává obsluha, jak se projeví v platbě a v přehledech a komu patří při evidenci tržeb.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                `Spropitné nastavíte v ${cs("nav.settings")} › ${cs("settings.payments")} › ${cs("settings.tips.title")}. Nový podnik ho má zapnuté.`,
                `Na spropitné se aplikace zeptá po klepnutí na ${cs("home.pay")}, ještě před výběrem platební metody. Platba pak zní na cenu i se spropitným.`,
                "Spropitné vybírá buď zákazník na displeji, nebo ho obsluha zadá jako celkovou částku.",
                "V přehledech je spropitné vždy zvlášť a do čisté tržby se nepočítá.",
              ],
            },
          ],
        },
        {
          id: "nastaveni",
          title: "Nastavení",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.payments")} › ${cs("settings.tips.title")}. Každá změna se uloží hned.`,
                },
                {
                  text: `Zapněte ${cs("settings.tips.enabled.label")}. Když je spropitné vypnuté, vede ${cs("home.pay")} rovnou k platbě.`,
                },
                {
                  text: `Zvolte, kdo spropitné zadává. ${cs("settings.tips.entry.customer.label")}: ${csText("settings.tips.entry.customer.description")} ${cs("settings.tips.entry.staff.label")}: ${csText("settings.tips.entry.staff.description")}`,
                  shot: {
                    name: "tip-settings",
                    alt: "Nastavení spropitného s předvolbami 5, 10 a 15 %",
                  },
                },
              ],
            },
          ],
        },
        {
          id: "zakaznik",
          title: "Spropitné vybírá zákazník",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Klepněte na ${cs("home.pay")}. Na klávesnici i v účtu se nejdřív ukáže otázka „${csText("paymentTip.title")}“ s cenou objednávky.`,
                },
                {
                  text: `Otočte displej k zákazníkovi. Vybere dlaždici s procenty nebo pevnou částkou, ${cs("paymentTip.custom.label")}, nebo ${cs("paymentTip.none")}. Jedno klepnutí volbu potvrdí.`,
                  shot: {
                    name: "tip-step",
                    alt: "Otázka na spropitné s dlaždicemi 5, 10 a 15 %",
                  },
                },
                {
                  text: "Přijměte platbu. Platba zní na cenu i se spropitným, ať zákazník platí jakkoli.",
                },
              ],
            },
            {
              kind: "list",
              items: [
                `Výchozí předvolby jsou 5, 10 a 15 %. V nastavení můžete mít nejvýš čtyři ${cs("settings.tips.percentages.label")} a čtyři ${cs("settings.tips.fixedAmounts.label")}; předvolbu odeberete klepnutím na ni.`,
                `Náhled ${cs("settings.tips.preview.title")} ukazuje otázku přesně tak, jak ji zákazník uvidí.`,
                `${cs("settings.tips.reset")} vrátí 5, 10 a 15 % a odebere pevné částky.`,
              ],
            },
          ],
        },
        {
          id: "obsluha",
          title: "Spropitné zadává obsluha",
          blocks: [
            {
              kind: "paragraph",
              text: `Po klepnutí na ${cs("home.pay")} se otevře klávesnice s cenou objednávky. Zadáte, kolik zákazník zaplatí celkem, a rozdíl je spropitné. Pod částkou vidíte spropitné v penězích i v procentech; méně, než je cena objednávky, zadat nejde.`,
            },
            {
              kind: "list",
              items: [
                `${cs("settings.tips.staff.roundUp.label")} nabídne zaokrouhlené částky, třeba k objednávce za 180 částky 190, 200 a 250. Ve výchozím stavu je zapnuté.`,
                `${cs("settings.tips.staff.confirm.label")}: když spropitné přesáhne zvolenou část objednávky (20, 30 nebo 50 %), aplikace se před platbou zeptá. Zachytí tak překlep jako 2 000 místo 200. Výchozí hranice je 30 %.`,
                "Předvolby pro zákazníka se v tomto režimu nezobrazují, ale zůstanou uložené.",
              ],
            },
          ],
        },
        {
          id: "platebni-metody",
          title: "Spropitné a platební metody",
          blocks: [
            {
              kind: "list",
              items: [
                `Hotovost: nechá-li vám zákazník víc, klepněte na ${cs("paymentWait.cashReceived.action")} a zadejte, kolik si necháváte. Rozdíl nad cenu zaokrouhlenou na koruny je spropitné.`,
                "QR platba a bitcoin: QR kód zní na celou částku i se spropitným.",
                `Bankovní převod: pošle-li vám zákazník víc a rozdíl vám nechá, klepněte pod QR kódem na ${cs("paymentWait.ibanReceived.action")} a zadejte, kolik přišlo na účet. Rozdíl nad cenu je spropitné.`,
                "Větší částku, hotově nebo převodem, zapíšete i s vypnutým spropitným. U spropitného nad 30 % ceny, nebo nad hranicí z nastavení, se aplikace před zápisem zeptá.",
                "Platební karta: terminál dostane cenu a spropitné zvlášť a strhne je najednou.",
                `Rozmyslí-li si to zákazník dřív, než zaplatí, klepněte na obrazovce platby pod částkou na spropitné, nebo na ${cs("paymentWait.tip.add")}, a zadejte, kolik platí celkem. Aplikace původní platbu zruší a založí novou, takže zákazník musí naskenovat nový QR kód. Zatímco platí kartou na terminálu, spropitné změnit nejde.`,
              ],
            },
          ],
        },
        {
          id: "prehledy",
          title: "Kde spropitné uvidíte",
          blocks: [
            {
              kind: "list",
              items: [
                "Detail platby ukazuje spropitné pod částkou i v rozpisu účtu.",
                "V seznamech plateb a účtů má platba se spropitným jeho částku u sebe.",
                `V ${cs("nav.activity")} › ${cs("activity.tabs.stats")} má spropitné vlastní dlaždici a v grafu tržeb leží nad prodeji. Čistá tržba ani průměrný prodej ho nezahrnují.`,
                `Vrátit jde i samotné spropitné: v detailu platby ${cs("paymentDetail.refunds.action")} › ${cs("refund.page.choice.tip")}. Víc v návodu [Vrácení peněz a zrušení platby](vraceni-penez).`,
              ],
            },
          ],
        },
        {
          id: "eet",
          title: "Spropitné a EET",
          blocks: [
            {
              kind: "paragraph",
              text: `Komu spropitné patří, zvolíte při zapnutí [evidence tržeb](nastaveni-eet) a později v ${cs("nav.settings")} › ${cs("settings.taxesGroup")} › ${cs("settings.eet.title")} › ${cs("settings.eet.tip.label")}. Změna platí pro platby přijaté od té chvíle.`,
            },
            {
              kind: "list",
              items: [
                `${cs("settings.eet.tip.business.short")}: eviduje se celá platba i se spropitným. Výchozí volba.`,
                `${cs("settings.eet.tip.employees.short")}: eviduje se platba bez spropitného.`,
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: csText("settings.eet.tip.note"),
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
                  question: "Proč se aplikace na spropitné neptá?",
                  answer: `Spropitné je vypnuté. Zapnete ho v ${cs("nav.settings")} › ${cs("settings.payments")} › ${cs("settings.tips.title")}.`,
                },
                {
                  question: "Proč se spropitné u hotovosti liší od zvoleného?",
                  answer:
                    "U hotovosti se počítá skutečně přijatá hotovost bez ceny zboží zaokrouhlené pro hotovost. Spropitné se tak může od zvoleného lišit o drobné.",
                },
                {
                  question: "Kdo smí měnit nastavení spropitného?",
                  answer: `Se zapnutým zámkem PINem zařízení s oprávněním ${cs("access.permission.settings")}. Jiné zařízení si řekne o PIN majitele. Víc v návodu [Více zařízení, PIN a oprávnění](vice-zarizeni).`,
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Prepitné",
      description:
        "Ako nastaviť prepitné, ktoré vyberá zákazník alebo zadáva obsluha, ako sa prejaví v platbe a v prehľadoch a komu patrí pri evidencii tržieb.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                `Prepitné nastavíte v ${sk("nav.settings")} › ${sk("settings.payments")} › ${sk("settings.tips.title")}. Nový podnik ho má zapnuté.`,
                `Na prepitné sa aplikácia opýta po ťuknutí na ${sk("home.pay")}, ešte pred výberom platobnej metódy. Platba potom znie na cenu aj s prepitným.`,
                "Prepitné vyberá buď zákazník na displeji, alebo ho obsluha zadá ako celkovú sumu.",
                "V prehľadoch je prepitné vždy zvlášť a do čistej tržby sa nepočíta.",
              ],
            },
          ],
        },
        {
          id: "nastaveni",
          title: "Nastavenie",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.payments")} › ${sk("settings.tips.title")}. Každá zmena sa uloží hneď.`,
                },
                {
                  text: `Zapnite ${sk("settings.tips.enabled.label")}. Keď je prepitné vypnuté, vedie ${sk("home.pay")} rovno k platbe.`,
                },
                {
                  text: `Zvoľte, kto prepitné zadáva. ${sk("settings.tips.entry.customer.label")}: ${skText("settings.tips.entry.customer.description")} ${sk("settings.tips.entry.staff.label")}: ${skText("settings.tips.entry.staff.description")}`,
                  shot: {
                    name: "tip-settings",
                    alt: "Nastavenie prepitného s predvoľbami 5, 10 a 15 %",
                  },
                },
              ],
            },
          ],
        },
        {
          id: "zakaznik",
          title: "Prepitné vyberá zákazník",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Ťuknite na ${sk("home.pay")}. Na klávesnici aj v účte sa najprv ukáže otázka „${skText("paymentTip.title")}“ s cenou objednávky.`,
                },
                {
                  text: `Otočte displej k zákazníkovi. Vyberie dlaždicu s percentami alebo pevnou sumou, ${sk("paymentTip.custom.label")}, alebo ${sk("paymentTip.none")}. Jedno ťuknutie voľbu potvrdí.`,
                  shot: {
                    name: "tip-step",
                    alt: "Otázka na prepitné s dlaždicami 5, 10 a 15 %",
                  },
                },
                {
                  text: "Prijmite platbu. Platba znie na cenu aj s prepitným, nech zákazník platí akokoľvek.",
                },
              ],
            },
            {
              kind: "list",
              items: [
                `Predvolené voľby sú 5, 10 a 15 %. V nastavení môžete mať najviac štyri ${sk("settings.tips.percentages.label")} a štyri ${sk("settings.tips.fixedAmounts.label")}; voľbu odoberiete ťuknutím na ňu.`,
                `Náhľad ${sk("settings.tips.preview.title")} ukazuje otázku presne tak, ako ju zákazník uvidí.`,
                `${sk("settings.tips.reset")} vráti 5, 10 a 15 % a odoberie pevné sumy.`,
              ],
            },
          ],
        },
        {
          id: "obsluha",
          title: "Prepitné zadáva obsluha",
          blocks: [
            {
              kind: "paragraph",
              text: `Po ťuknutí na ${sk("home.pay")} sa otvorí klávesnica s cenou objednávky. Zadáte, koľko zákazník zaplatí celkom, a rozdiel je prepitné. Pod sumou vidíte prepitné v peniazoch aj v percentách; menej, ako je cena objednávky, zadať nejde.`,
            },
            {
              kind: "list",
              items: [
                `${sk("settings.tips.staff.roundUp.label")} ponúkne zaokrúhlené sumy, napríklad k objednávke za 180 sumy 190, 200 a 250. V predvolenom stave je zapnuté.`,
                `${sk("settings.tips.staff.confirm.label")}: keď prepitné prekročí zvolenú časť objednávky (20, 30 alebo 50 %), aplikácia sa pred platbou opýta. Zachytí tak preklep ako 2 000 namiesto 200. Predvolená hranica je 30 %.`,
                "Predvoľby pre zákazníka sa v tomto režime nezobrazujú, ale zostanú uložené.",
              ],
            },
          ],
        },
        {
          id: "platebni-metody",
          title: "Prepitné a platobné metódy",
          blocks: [
            {
              kind: "list",
              items: [
                `Hotovosť: ak vám zákazník nechá viac, ťuknite na ${sk("paymentWait.cashReceived.action")} a zadajte, koľko si nechávate. Rozdiel nad cenu zaokrúhlenú na koruny je prepitné.`,
                "QR platba a bitcoin: QR kód znie na celú sumu aj s prepitným.",
                `Bankový prevod: ak vám zákazník pošle viac a rozdiel vám nechá, ťuknite pod QR kódom na ${sk("paymentWait.ibanReceived.action")} a zadajte, koľko prišlo na účet. Rozdiel nad cenu je prepitné.`,
                "Väčšiu sumu, v hotovosti alebo prevodom, zapíšete aj s vypnutým prepitným. Pri prepitnom nad 30 % ceny, alebo nad hranicou z nastavenia, sa aplikácia pred zápisom opýta.",
                "Platobná karta: terminál dostane cenu a prepitné zvlášť a strhne ich naraz.",
                `Ak si to zákazník rozmyslí skôr, než zaplatí, ťuknite na obrazovke platby pod sumou na prepitné, alebo na ${sk("paymentWait.tip.add")}, a zadajte, koľko platí celkom. Aplikácia pôvodnú platbu zruší a založí novú, takže zákazník musí naskenovať nový QR kód. Kým platí kartou na termináli, prepitné zmeniť nejde.`,
              ],
            },
          ],
        },
        {
          id: "prehledy",
          title: "Kde prepitné uvidíte",
          blocks: [
            {
              kind: "list",
              items: [
                "Detail platby ukazuje prepitné pod sumou aj v rozpise účtu.",
                "V zoznamoch platieb a účtov má platba s prepitným jeho sumu pri sebe.",
                `V ${sk("nav.activity")} › ${sk("activity.tabs.stats")} má prepitné vlastnú dlaždicu a v grafe tržieb leží nad predajmi. Čistá tržba ani priemerný predaj ho nezahŕňajú.`,
                `Vrátiť sa dá aj samotné prepitné: v detaile platby ${sk("paymentDetail.refunds.action")} › ${sk("refund.page.choice.tip")}. Viac v návode [Vrátenie peňazí a zrušenie platby](vraceni-penez).`,
              ],
            },
          ],
        },
        {
          id: "eet",
          title: "Prepitné a EET",
          blocks: [
            {
              kind: "paragraph",
              text: `Komu prepitné patrí, zvolíte pri zapnutí [evidencie tržieb](nastaveni-eet) a neskôr v ${sk("nav.settings")} › ${sk("settings.taxesGroup")} › ${sk("settings.eet.title")} › ${sk("settings.eet.tip.label")}. Zmena platí pre platby prijaté od tej chvíle.`,
            },
            {
              kind: "list",
              items: [
                `${sk("settings.eet.tip.business.short")}: eviduje sa celá platba aj s prepitným. Predvolená voľba.`,
                `${sk("settings.eet.tip.employees.short")}: eviduje sa platba bez prepitného.`,
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: skText("settings.eet.tip.note"),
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
                  question: "Prečo sa aplikácia na prepitné nepýta?",
                  answer: `Prepitné je vypnuté. Zapnete ho v ${sk("nav.settings")} › ${sk("settings.payments")} › ${sk("settings.tips.title")}.`,
                },
                {
                  question:
                    "Prečo sa prepitné pri hotovosti líši od zvoleného?",
                  answer:
                    "Pri hotovosti sa počíta skutočne prijatá hotovosť bez ceny tovaru zaokrúhlenej pre hotovosť. Prepitné sa tak môže od zvoleného líšiť o drobné.",
                },
                {
                  question: "Kto smie meniť nastavenie prepitného?",
                  answer: `So zapnutým zámkom PINom zariadenie s oprávnením ${sk("access.permission.settings")}. Iné zariadenie si vypýta PIN majiteľa. Viac v návode [Viac zariadení, PIN a oprávnenia](vice-zarizeni).`,
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Tips",
      description:
        "How to set up tips that the customer picks or the staff types in, and how they show in the payment, in the reports and in EET.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                `You set up tips in ${en("nav.settings")} › ${en("settings.payments")} › ${en("settings.tips.title")}. A new business has them on.`,
                `The app asks for the tip after you tap ${en("home.pay")}, before the payment method is chosen. The payment then covers the price plus the tip.`,
                "Either the customer picks the tip on the screen, or the staff type it in as the total.",
                "Reports always show tips separately and leave them out of net revenue.",
              ],
            },
          ],
        },
        {
          id: "nastaveni",
          title: "Settings",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.payments")} › ${en("settings.tips.title")}. Every change is saved straight away.`,
                },
                {
                  text: `Turn on ${en("settings.tips.enabled.label")}. With tips off, ${en("home.pay")} goes straight to the payment.`,
                },
                {
                  text: `Choose who enters the tip. ${en("settings.tips.entry.customer.label")}: ${enText("settings.tips.entry.customer.description")} ${en("settings.tips.entry.staff.label")}: ${enText("settings.tips.entry.staff.description")}`,
                  shot: {
                    name: "tip-settings",
                    alt: "Tip settings with the 5, 10 and 15 % presets",
                  },
                },
              ],
            },
          ],
        },
        {
          id: "zakaznik",
          title: "The customer picks the tip",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Tap ${en("home.pay")}. On the keypad and on a bill alike, the question "${enText("paymentTip.title")}" comes first, with the order total.`,
                },
                {
                  text: `Turn the screen to the customer. They pick a tile with a percentage or a fixed amount, ${en("paymentTip.custom.label")}, or ${en("paymentTip.none")}. One tap confirms the choice.`,
                  shot: {
                    name: "tip-step",
                    alt: "The tip question with 5, 10 and 15 % tiles",
                  },
                },
                {
                  text: "Take the payment. It covers the price plus the tip, however the customer pays.",
                },
              ],
            },
            {
              kind: "list",
              items: [
                `The default presets are 5, 10 and 15 %. In the settings you can have up to four ${en("settings.tips.percentages.label")} and four ${en("settings.tips.fixedAmounts.label")}; tap a preset to remove it.`,
                `The ${en("settings.tips.preview.title")} preview shows the question exactly as the customer sees it.`,
                `${en("settings.tips.reset")} brings back 5, 10 and 15 % and removes the fixed amounts.`,
              ],
            },
          ],
        },
        {
          id: "obsluha",
          title: "The staff type the tip",
          blocks: [
            {
              kind: "paragraph",
              text: `After ${en("home.pay")}, a keypad opens at the order total. Type what the customer pays in total, and the difference is the tip. Below the amount you see the tip in money and as a percentage; you can't enter less than the order.`,
            },
            {
              kind: "list",
              items: [
                `${en("settings.tips.staff.roundUp.label")} offers rounded totals, such as 190, 200 and 250 for an order of 180. It is on by default.`,
                `${en("settings.tips.staff.confirm.label")}: when the tip goes above the share of the order you choose (20, 30 or 50 %), the app asks before charging. That catches a typo like 2,000 instead of 200. The default is 30 %.`,
                "The customer presets are hidden in this mode, but they stay saved.",
              ],
            },
          ],
        },
        {
          id: "platebni-metody",
          title: "Tips and payment methods",
          blocks: [
            {
              kind: "list",
              items: [
                `Cash: if the customer leaves you more, tap ${en("paymentWait.cashReceived.action")} and enter how much you keep. The difference above the price rounded to crowns is the tip.`,
                "QR payment and bitcoin: the QR code is for the full amount, tip included.",
                `Bank transfer: if the customer sends more and leaves you the difference, tap ${en("paymentWait.ibanReceived.action")} under the QR code and enter how much arrived. The difference above the price is the tip.`,
                "You can record a larger amount, in cash or by transfer, with tips switched off too. For a tip above 30 % of the price, or above the limit in your settings, the app asks before it records the payment.",
                "Payment card: the terminal gets the price and the tip separately and charges them together.",
                `If the customer changes their mind before paying, tap the tip below the amount on the payment screen, or ${en("paymentWait.tip.add")}, and type what they pay in total. The app cancels the payment and creates a new one, so the customer has to scan the new QR code. The tip can't be changed while they are paying by card on the terminal.`,
              ],
            },
          ],
        },
        {
          id: "prehledy",
          title: "Where you see tips",
          blocks: [
            {
              kind: "list",
              items: [
                "The payment detail shows the tip under the amount and in the bill's breakdown.",
                "In the lists of payments and bills, a payment with a tip shows its amount.",
                `In ${en("nav.activity")} › ${en("activity.tabs.stats")}, tips have a tile of their own and sit on top of sales in the revenue chart. Net revenue and the average sale leave them out.`,
                `You can refund just the tip: in the payment detail, ${en("paymentDetail.refunds.action")} › ${en("refund.page.choice.tip")}. More in [Refunds and cancelling a payment](vraceni-penez).`,
              ],
            },
          ],
        },
        {
          id: "eet",
          title: "Tips and EET",
          blocks: [
            {
              kind: "paragraph",
              text: `Who tips belong to is chosen when you turn on [EET](nastaveni-eet), and later in ${en("nav.settings")} › ${en("settings.taxesGroup")} › ${en("settings.eet.title")} › ${en("settings.eet.tip.label")}. A change applies to payments received from then on.`,
            },
            {
              kind: "list",
              items: [
                `${en("settings.eet.tip.business.short")}: the whole payment, tip included, is reported. This is the default.`,
                `${en("settings.eet.tip.employees.short")}: the payment is reported without the tip.`,
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: enText("settings.eet.tip.note"),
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
                  question: "Why doesn't the app ask for a tip?",
                  answer: `Tips are off. Turn them on in ${en("nav.settings")} › ${en("settings.payments")} › ${en("settings.tips.title")}.`,
                },
                {
                  question: "Why does a cash tip differ from the one chosen?",
                  answer:
                    "For cash, the tip is the cash actually received minus the price of the goods rounded for cash. It can differ from the chosen tip by small change.",
                },
                {
                  question: "Who may change the tip settings?",
                  answer: `With the PIN lock on, a device with the ${en("access.permission.settings")} permission. Any other device asks for the owner's PIN. More in [Several devices, PIN and permissions](vice-zarizeni).`,
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
