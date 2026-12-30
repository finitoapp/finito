import { appLabels, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")

/** Every movement of money, and pairing an incoming one with its payment by hand. */
export const transakce: HelpGuide = {
  category: "reports",
  updated: "2026-12-30",
  related: ["prehled-prodeju", "fio-banka", "moneta-money-bank"],
  content: {
    cs: {
      title: "Transakce a párování plateb",
      description:
        "Kde vidíte pohyby peněz ze všech účtů, jak k platbě přiřadit převod, který se nespároval sám, a co s penězi, které nejsou z prodeje.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                `Všechny pohyby peněz jsou v ${cs("nav.accounting")} › ${cs("accounting.tabs.transactions")}: banka, hotovost, karty i bitcoin.`,
                "Většinu příchozích peněz aplikace přiřadí k platbě sama.",
                `Co přiřadit neumí, označí ${cs("activity.transactions.unclaimed")}. Platbu k nim vyberete sami.`,
                "Peníze, které nejsou z prodeje, třeba vlastní vklad, označíte a mezi nespárovanými už nepřekáží.",
              ],
            },
          ],
        },
        {
          id: "seznam",
          title: "Kde transakce najdete",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.accounting")} › ${cs("accounting.tabs.transactions")}. U každé příchozí částky je, ke které platbě patří a jestli ji přiřadila aplikace (auto), nebo člověk (ručně).`,
                  shot: {
                    name: "transactions",
                    alt: "Transakce po dnech s filtry podle účtu a směru",
                  },
                },
                {
                  text: `Nahoře vyberte účet, nebo ${cs("activity.transactions.allAccounts")}. Druhý řádek filtrů ukáže ${cs("activity.transactions.filter.unclaimed")}, ${cs("activity.transactions.filter.incoming")} nebo ${cs("activity.transactions.filter.outgoing")}.`,
                },
                {
                  text: "Klepnutím na řádek otevřete podrobnosti: symboly, zprávu a s čím je pohyb spárovaný.",
                },
              ],
            },
            {
              kind: "paragraph",
              text: "Převody z banky se načítají samy, když máte připojenou [Fio banku](fio-banka) nebo [MONETA Money Bank](moneta-money-bank). Bez připojené banky je tu převod, až když ho u platby potvrdíte.",
            },
          ],
        },
        {
          id: "parovani",
          title: "Jak spárovat převod ručně",
          blocks: [
            {
              kind: "paragraph",
              text: "Převod se nespáruje sám, když zákazník přepíše symbol nebo částku, nebo zaplatí bez QR kódu. Větší převod, ze kterého vám zákazník nechává spropitné, tady nepárujte a potvrďte ho u čekající platby.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: `V ${cs("nav.accounting")} › ${cs("accounting.tabs.transactions")} zvolte ${cs("activity.transactions.filter.unclaimed")} a otevřete transakci.`,
                },
                {
                  text: `Pod otázkou ${cs("activity.transactions.pairing.title")} jsou nezaplacené platby s nejbližší částkou, od 30 dní před transakcí do dne po ní. U každé je ${cs("activity.transactions.pairing.sameAmount")}, nebo o kolik se liší.`,
                },
                {
                  text: `Vyberte platbu a potvrďte tlačítkem ${cs("activity.transactions.pairing.confirm.confirm")}. Platba je zaplacená a její účet se uzavře, pokud částka stačí.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Před potvrzením zkontrolujte částku i čas. Zrušit spárování v aplikaci nejde.",
            },
          ],
        },
        {
          id: "neni-prodej",
          title: "Peníze, které nejsou z prodeje",
          blocks: [
            {
              kind: "paragraph",
              text: `Vlastní vklad nebo vrácenou zálohu k platbě nepřiřazujte. V podrobnostech transakce vyberte v části ${cs("activity.transactions.purpose.title")} jednu z možností: ${cs("activity.transactions.purpose.deposit")}, ${cs("activity.transactions.purpose.depositReturn")}, nebo ${cs("activity.transactions.purpose.other")}. Zmizí z nespárovaných a do tržeb se nepočítá. Omyl opravíte tlačítkem ${cs("activity.transactions.purpose.undo")}.`,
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
                  question: "Část Účetnictví v nabídce nemám. Proč?",
                  answer: `Vidí ji zařízení s oprávněním ${cs("access.permission.admin")} a objeví se po zapnutí dokladů nebo s prvními penězi. Víc v návodu [Více zařízení, PIN a oprávnění](vice-zarizeni).`,
                },
                {
                  question: "Platba, kterou hledám, v nabídce není",
                  answer: `Je už zaplacená, zrušená, v jiné měně, nebo starší než 30 dní. Zrušenou naúčtujte znovu. Uděláte-li to nejpozději den po převodu, v nabídce ji najdete.`,
                },
                {
                  question: "Musím převod potvrdit hned u pokladny?",
                  answer: `S připojenou bankou ne, platba na převod počká a spáruje se sama. Tlačítko ${cs("paymentWait.ibanPaid.action")} použijte, když banku připojenou nemáte nebo nechcete čekat, převod se započítá jednou. Poslal-li zákazník víc a rozdíl vám nechává jako spropitné, klepněte na ${cs("paymentWait.ibanReceived.action")}. Poslal-li víc omylem, potvrďte převod jako obvykle a rozdíl mu vraťte z banky.`,
                },
                {
                  question: "Můžu ručně spárovat i bitcoin?",
                  answer: "Ne, bitcoinové platby aplikace přiřazuje sama.",
                },
                {
                  question: "Jak poznám vrácené peníze?",
                  answer:
                    "Vrácení je odchozí pohyb a u něj číslo platby, ke které patří.",
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Transakcie a párovanie platieb",
      description:
        "Kde vidíte pohyby peňazí zo všetkých účtov, ako k platbe priradiť prevod, ktorý sa nespároval sám, a čo s peniazmi, ktoré nie sú z predaja.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                `Všetky pohyby peňazí sú v ${sk("nav.accounting")} › ${sk("accounting.tabs.transactions")}: banka, hotovosť, karty aj bitcoin.`,
                "Väčšinu prichádzajúcich peňazí aplikácia priradí k platbe sama.",
                `Čo priradiť nevie, označí ${sk("activity.transactions.unclaimed")}. Platbu k nim vyberiete sami.`,
                "Peniaze, ktoré nie sú z predaja, napríklad vlastný vklad, označíte a medzi nespárovanými už neprekážajú.",
              ],
            },
          ],
        },
        {
          id: "seznam",
          title: "Kde transakcie nájdete",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.accounting")} › ${sk("accounting.tabs.transactions")}. Pri každej prichádzajúcej sume je, ku ktorej platbe patrí a či ju priradila aplikácia (auto), alebo človek (ručne).`,
                  shot: {
                    name: "transactions",
                    alt: "Transakcie po dňoch s filtrami podľa účtu a smeru",
                  },
                },
                {
                  text: `Hore vyberte účet, alebo ${sk("activity.transactions.allAccounts")}. Druhý riadok filtrov ukáže ${sk("activity.transactions.filter.unclaimed")}, ${sk("activity.transactions.filter.incoming")} alebo ${sk("activity.transactions.filter.outgoing")}.`,
                },
                {
                  text: "Ťuknutím na riadok otvoríte podrobnosti: symboly, správu a s čím je pohyb spárovaný.",
                },
              ],
            },
            {
              kind: "paragraph",
              text: "Prevody z banky sa načítavajú samy, keď máte pripojenú [Fio banku](fio-banka) alebo [MONETA Money Bank](moneta-money-bank). Bez pripojenej banky je tu prevod, až keď ho pri platbe potvrdíte.",
            },
          ],
        },
        {
          id: "parovani",
          title: "Ako spárovať prevod ručne",
          blocks: [
            {
              kind: "paragraph",
              text: "Prevod sa nespáruje sám, keď zákazník prepíše symbol alebo sumu, alebo zaplatí bez QR kódu. Väčší prevod, z ktorého vám zákazník necháva prepitné, tu nepárujte a potvrďte ho pri čakajúcej platbe.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: `V ${sk("nav.accounting")} › ${sk("accounting.tabs.transactions")} zvoľte ${sk("activity.transactions.filter.unclaimed")} a otvorte transakciu.`,
                },
                {
                  text: `Pod otázkou ${sk("activity.transactions.pairing.title")} sú nezaplatené platby s najbližšou sumou, od 30 dní pred transakciou do dňa po nej. Pri každej je ${sk("activity.transactions.pairing.sameAmount")}, alebo o koľko sa líši.`,
                },
                {
                  text: `Vyberte platbu a potvrďte tlačidlom ${sk("activity.transactions.pairing.confirm.confirm")}. Platba je zaplatená a jej účet sa uzavrie, ak suma stačí.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Pred potvrdením skontrolujte sumu aj čas. Zrušiť spárovanie v aplikácii nejde.",
            },
          ],
        },
        {
          id: "neni-prodej",
          title: "Peniaze, ktoré nie sú z predaja",
          blocks: [
            {
              kind: "paragraph",
              text: `Vlastný vklad alebo vrátenú zálohu k platbe nepriraďujte. V podrobnostiach transakcie vyberte v časti ${sk("activity.transactions.purpose.title")} jednu z možností: ${sk("activity.transactions.purpose.deposit")}, ${sk("activity.transactions.purpose.depositReturn")}, alebo ${sk("activity.transactions.purpose.other")}. Zmizne z nespárovaných a do tržieb sa nepočíta. Omyl opravíte tlačidlom ${sk("activity.transactions.purpose.undo")}.`,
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
                  question: "Časť Účtovníctvo v ponuke nemám. Prečo?",
                  answer: `Vidí ju zariadenie s oprávnením ${sk("access.permission.admin")} a objaví sa po zapnutí dokladov alebo s prvými peniazmi. Viac v návode [Viac zariadení, PIN a oprávnenia](vice-zarizeni).`,
                },
                {
                  question: "Platba, ktorú hľadám, v ponuke nie je",
                  answer: `Je už zaplatená, zrušená, v inej mene, alebo staršia ako 30 dní. Zrušenú naúčtujte znova. Ak to urobíte najneskôr deň po prevode, v ponuke ju nájdete.`,
                },
                {
                  question: "Musím prevod potvrdiť hneď pri pokladnici?",
                  answer: `S pripojenou bankou nie, platba na prevod počká a spáruje sa sama. Tlačidlo ${sk("paymentWait.ibanPaid.action")} použite, keď banku pripojenú nemáte alebo nechcete čakať, prevod sa započíta raz. Ak zákazník poslal viac a rozdiel vám necháva ako prepitné, ťuknite na ${sk("paymentWait.ibanReceived.action")}. Ak poslal viac omylom, potvrďte prevod ako obvykle a rozdiel mu vráťte z banky.`,
                },
                {
                  question: "Môžem ručne spárovať aj bitcoin?",
                  answer: "Nie, bitcoinové platby aplikácia priraďuje sama.",
                },
                {
                  question: "Ako spoznám vrátené peniaze?",
                  answer:
                    "Vrátenie je odchádzajúci pohyb a pri ňom číslo platby, ku ktorej patrí.",
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Transactions and matching payments",
      description:
        "Where you see money moving on every account, how to match a transfer the app couldn't, and what to do with money that isn't from a sale.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                `Every movement of money is in ${en("nav.accounting")} › ${en("accounting.tabs.transactions")}: bank, cash, cards and bitcoin.`,
                "The app matches most incoming money to its payment by itself.",
                `What it can't match, it marks ${en("activity.transactions.unclaimed")}. You pick the payment.`,
                "Money that isn't from a sale, such as your own deposit, can be marked so, and it no longer clutters the unpaired ones.",
              ],
            },
          ],
        },
        {
          id: "seznam",
          title: "Where to find transactions",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.accounting")} › ${en("accounting.tabs.transactions")}. Every incoming amount says which payment it belongs to, and whether the app matched it (auto) or a person did (by hand).`,
                  shot: {
                    name: "transactions",
                    alt: "Transactions by day with filters for the account and direction",
                  },
                },
                {
                  text: `Pick an account at the top, or ${en("activity.transactions.allAccounts")}. The second row of filters shows ${en("activity.transactions.filter.unclaimed")}, ${en("activity.transactions.filter.incoming")} or ${en("activity.transactions.filter.outgoing")}.`,
                },
                {
                  text: "Tap a row for the details: symbols, the message and what the movement is matched with.",
                },
              ],
            },
            {
              kind: "paragraph",
              text: "Bank transfers load by themselves once you connect [Fio banka](fio-banka) or [MONETA Money Bank](moneta-money-bank). Without a connected bank, a transfer appears here only when you confirm it on the payment.",
            },
          ],
        },
        {
          id: "parovani",
          title: "Matching a transfer by hand",
          blocks: [
            {
              kind: "paragraph",
              text: "A transfer isn't matched by itself when the customer changes the symbol or the amount, or pays without the QR code. Don't match a larger transfer with a tip in it here, confirm it on its waiting payment.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: `In ${en("nav.accounting")} › ${en("accounting.tabs.transactions")}, choose ${en("activity.transactions.filter.unclaimed")} and open the transaction.`,
                },
                {
                  text: `Under ${en("activity.transactions.pairing.title")} are the unpaid payments nearest in amount, from 30 days before the transaction to a day after it. Each says ${en("activity.transactions.pairing.sameAmount")}, or by how much it differs.`,
                },
                {
                  text: `Pick the payment and confirm with ${en("activity.transactions.pairing.confirm.confirm")}. The payment is paid, and its bill closes if the amount covers it.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Check the amount and the time before you confirm. The app can't undo a match.",
            },
          ],
        },
        {
          id: "neni-prodej",
          title: "Money that isn't from a sale",
          blocks: [
            {
              kind: "paragraph",
              text: `Don't match your own deposit or a returned one to a payment. In the transaction's details, under ${en("activity.transactions.purpose.title")}, pick ${en("activity.transactions.purpose.deposit")}, ${en("activity.transactions.purpose.depositReturn")} or ${en("activity.transactions.purpose.other")}. It leaves the unpaired ones and doesn't count as sales. ${en("activity.transactions.purpose.undo")} takes a mistake back.`,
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
                  question: "I have no Accounting in the menu. Why?",
                  answer: `Only a device with the ${en("access.permission.admin")} permission sees it, and it appears once documents are on or the first money comes in. More in [Several devices, PIN and permissions](vice-zarizeni).`,
                },
                {
                  question: "The payment I need is not offered",
                  answer: `It is already paid, cancelled, in another currency, or older than 30 days. Charge a cancelled one again; within a day of the transfer, it will be offered.`,
                },
                {
                  question: "Do I have to confirm a transfer at the till?",
                  answer: `Not with a connected bank: the payment waits for the transfer and matches it by itself. Use ${en("paymentWait.ibanPaid.action")} when no bank is connected or you don't want to wait, the transfer counts once. If the customer sent more and leaves you the difference as a tip, tap ${en("paymentWait.ibanReceived.action")}. If they sent more by mistake, confirm the transfer as usual and return the difference from your bank.`,
                },
                {
                  question: "Can I match bitcoin by hand?",
                  answer: "No, the app matches bitcoin payments by itself.",
                },
                {
                  question: "How do I tell refunds?",
                  answer:
                    "A refund is an outgoing movement with the number of the payment it belongs to.",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
