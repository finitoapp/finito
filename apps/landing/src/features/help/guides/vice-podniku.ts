import { appLabels, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")

/** Several businesses in one app, switching between them, and the demo café. */
export const vicePodniku: HelpGuide = {
  category: "advanced",
  updated: "2026-12-23",
  related: ["zaloha-uctu", "vice-cinnosti"],
  content: {
    cs: {
      title: "Více podniků a demo účet",
      description:
        "Jak mít v jedné aplikaci víc podniků, přepínat mezi nimi a vyzkoušet si aplikaci na demo kavárně s vymyšlenými prodeji.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                `Podniky spravujete v ${cs("nav.settings")} › ${cs("settings.accountAndSync")} › ${cs("settings.accounts.title")}.`,
                "Každý podnik je samostatný účet s vlastními položkami, platbami, zařízeními a obnovovací frází.",
                "Otevřený je vždy jen jeden podnik. Ostatní se mezitím nesynchronizují a nesledují příchozí platby.",
                "Pro vyzkoušení aplikace si vytvoříte demo účet s vymyšlenými prodeji.",
              ],
            },
          ],
        },
        {
          id: "pridani",
          title: "Přidání podniku",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.accountAndSync")} › ${cs("settings.accounts.title")}. Seznam ukazuje všechny podniky v tomto zařízení, otevřený má štítek ${cs("settings.accounts.list.active")}.`,
                  shot: {
                    name: "accounts",
                    alt: "Seznam účtů s podnikem a demo kavárnou",
                  },
                },
                {
                  text: `Klepněte na ${cs("settings.accounts.add.title")}. Otevře se úvodní obrazovka jako při prvním spuštění.`,
                },
                {
                  text: `Zvolte, odkud podnik bude. ${cs("onboarding.welcome.new")} nastavíte jako při [prvním spuštění](zaciname#podnik). ${cs("onboarding.welcome.restore")} otevře podnik z jiného zařízení nebo z obnovovací fráze.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `Rozmysleli jste si to? ${cs("onboarding.cancelSetup")} nový účet zahodí a vrátí vás do předchozího podniku.`,
            },
          ],
        },
        {
          id: "prepinani",
          title: "Přepínání a co má každý podnik svoje",
          blocks: [
            {
              kind: "list",
              items: [
                `Do jiného podniku přepnete tlačítkem ${cs("settings.accounts.list.switch")}. Se zapnutým zámkem PINem chce přepnutí PIN majitele podniku, ze kterého odcházíte; PIN druhého podniku ne.`,
                "Každý podnik má své položky, stoly, platby, platební metody, sazby DPH, spropitné, EET a zařízení s PINem.",
                "Jazyk a vzhled aplikace platí pro celé zařízení, pro všechny podniky v něm.",
                "Chat s podporou i rozhovor s AI asistentem má každý podnik vlastní.",
                "Neotevřený podnik se nesynchronizuje a nesleduje příchozí platby. Dožene to, až ho zase otevřete.",
              ],
            },
          ],
        },
        {
          id: "odebrani",
          title: "Odebrání podniku",
          blocks: [
            {
              kind: "list",
              items: [
                `Ikona koše (${cs("settings.accounts.list.remove")}) smaže data podniku z tohoto zařízení. Změny, které z něj ještě neodešly, se už neodešlou.`,
                "Je-li podnik i v jiném zařízení, zůstane tam. Jinak ho vrátí jen jeho obnovovací fráze.",
                `Otevřený podnik, který není v žádném jiném zařízení a nemá zálohovanou frázi, aplikace neodebere a nabídne ${cs("settings.accounts.remove.backupFirst.confirm")}.`,
                "Po odebrání otevřeného podniku se otevře naposledy používaný. Po odebrání posledního se aplikace vrátí na úvodní obrazovku.",
              ],
            },
          ],
        },
        {
          id: "demo",
          title: "Demo účet",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.support")} › ${cs("settings.about.title")} › ${cs("settings.developers")} › ${cs("settings.demoData.title")}.`,
                },
                {
                  text: `Vytvořte demo účet. Přečtěte si upozornění a klepněte na ${cs("settings.demoData.action")}. Vznikne nový účet ${cs("settings.demoData.accountName")} a hned se otevře; vaše podniky zůstanou, jak byly.`,
                },
                {
                  text: `Počkejte na vygenerování. Aplikace vytváří historii den po dni, až 90 dní nazpět. Tři měsíce trvají asi půl hodiny, na telefonu i déle; ${cs("demoData.stop")} ponechá, co už vzniklo.`,
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Demo kavárna má položky, stoly, tři zařízení a platby všemi metodami i se spropitným a vratkami.",
                "Demo účet se nikdy nesynchronizuje, nesleduje platby a nemá volitelné funkce. Kartou v něm zaplatit nejde a EET zůstává vypnuté.",
                `Zpět do svého podniku přepnete v ${cs("settings.accounts.title")}, kde demo účet také odeberete.`,
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Demo účet je jen na prohlížení. QR kódy z něj nikomu nedávejte k zaplacení: bitcoinová peněženka demo účtu je skutečná a převod by odešel na cizí bankovní účet.",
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
                  question: "Uvidí podniky navzájem svá data?",
                  answer:
                    "Ne. Každý podnik má vlastní klíč i data. Společné jsou jen nastavení zařízení, třeba jazyk a vzhled.",
                },
                {
                  question: "Musím každý podnik zálohovat zvlášť?",
                  answer:
                    "Ano. Každý podnik má vlastní obnovovací frázi, zálohujte ji v otevřeném podniku podle návodu [Záloha účtu](zaloha-uctu).",
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Viac podnikov a demo účet",
      description:
        "Ako mať v jednej aplikácii viac podnikov, prepínať medzi nimi a vyskúšať si aplikáciu na demo kaviarni s vymyslenými predajmi.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                `Prevádzky spravujete v ${sk("nav.settings")} › ${sk("settings.accountAndSync")} › ${sk("settings.accounts.title")}.`,
                "Každý podnik je samostatný účet s vlastnými položkami, platbami, zariadeniami a obnovovacou frázou.",
                "Otvorený je vždy len jeden podnik. Ostatné sa medzitým nesynchronizujú a nesledujú prichádzajúce platby.",
                "Na vyskúšanie aplikácie si vytvoríte demo účet s vymyslenými predajmi.",
              ],
            },
          ],
        },
        {
          id: "pridani",
          title: "Pridanie podniku",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.accountAndSync")} › ${sk("settings.accounts.title")}. Zoznam ukazuje všetky podniky v tomto zariadení, otvorený má štítok ${sk("settings.accounts.list.active")}.`,
                  shot: {
                    name: "accounts",
                    alt: "Zoznam účtov s podnikom a demo kaviarňou",
                  },
                },
                {
                  text: `Ťuknite na ${sk("settings.accounts.add.title")}. Otvorí sa úvodná obrazovka ako pri prvom spustení.`,
                },
                {
                  text: `Zvoľte, odkiaľ podnik bude. ${sk("onboarding.welcome.new")} nastavíte ako pri [prvom spustení](zaciname#podnik). ${sk("onboarding.welcome.restore")} otvorí podnik z iného zariadenia alebo z obnovovacej frázy.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `Rozmysleli ste si to? ${sk("onboarding.cancelSetup")} nový účet zahodí a vráti vás do predchádzajúceho podniku.`,
            },
          ],
        },
        {
          id: "prepinani",
          title: "Prepínanie a čo má každý podnik svoje",
          blocks: [
            {
              kind: "list",
              items: [
                `Do iného podniku prepnete tlačidlom ${sk("settings.accounts.list.switch")}. So zapnutým zámkom PINom chce prepnutie PIN majiteľa podniku, z ktorého odchádzate; PIN druhého podniku nie.`,
                "Každý podnik má svoje položky, stoly, platby, platobné metódy, sadzby DPH, prepitné, EET a zariadenia s PINom.",
                "Jazyk a vzhľad aplikácie platia pre celé zariadenie, pre všetky podniky v ňom.",
                "Chat s podporou aj rozhovor s AI asistentom má každý podnik vlastný.",
                "Neotvorený podnik sa nesynchronizuje a nesleduje prichádzajúce platby. Dobehne to, keď ho znova otvoríte.",
              ],
            },
          ],
        },
        {
          id: "odebrani",
          title: "Odobratie podniku",
          blocks: [
            {
              kind: "list",
              items: [
                `Ikona koša (${sk("settings.accounts.list.remove")}) vymaže údaje podniku z tohto zariadenia. Zmeny, ktoré z neho ešte neodišli, sa už neodošlú.`,
                "Ak je podnik aj v inom zariadení, zostane tam. Inak ho vráti len jeho obnovovacia fráza.",
                `Otvorený podnik, ktorý nie je v žiadnom inom zariadení a nemá zálohovanú frázu, aplikácia neodoberie a ponúkne ${sk("settings.accounts.remove.backupFirst.confirm")}.`,
                "Po odobratí otvoreného podniku sa otvorí naposledy používaný. Po odobratí posledného sa aplikácia vráti na úvodnú obrazovku.",
              ],
            },
          ],
        },
        {
          id: "demo",
          title: "Demo účet",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.support")} › ${sk("settings.about.title")} › ${sk("settings.developers")} › ${sk("settings.demoData.title")}.`,
                },
                {
                  text: `Vytvorte demo účet. Prečítajte si upozornenie a ťuknite na ${sk("settings.demoData.action")}. Vznikne nový účet ${sk("settings.demoData.accountName")} a hneď sa otvorí; vaše podniky zostanú, ako boli.`,
                },
                {
                  text: `Počkajte na vygenerovanie. Aplikácia vytvára históriu deň po dni, až 90 dní dozadu. Tri mesiace trvajú asi pol hodiny, na telefóne aj dlhšie; ${sk("demoData.stop")} ponechá, čo už vzniklo.`,
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Demo kaviareň má položky, stoly, tri zariadenia a platby všetkými metódami aj s prepitným a vratkami.",
                "Demo účet sa nikdy nesynchronizuje, nesleduje platby a nemá voliteľné funkcie. Kartou sa v ňom zaplatiť nedá a EET zostáva vypnuté.",
                `Späť do svojho podniku prepnete v ${sk("settings.accounts.title")}, kde demo účet aj odoberiete.`,
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Demo účet je len na prezeranie. QR kódy z neho nikomu nedávajte na zaplatenie: bitcoinová peňaženka demo účtu je skutočná a prevod by odišiel na cudzí bankový účet.",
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
                  question: "Uvidia podniky navzájom svoje údaje?",
                  answer:
                    "Nie. Každý podnik má vlastný kľúč aj údaje. Spoločné sú len nastavenia zariadenia, napríklad jazyk a vzhľad.",
                },
                {
                  question: "Musím každý podnik zálohovať zvlášť?",
                  answer:
                    "Áno. Každý podnik má vlastnú obnovovaciu frázu, zálohujte ju v otvorenom podniku podľa návodu [Záloha účtu](zaloha-uctu).",
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Several businesses and the demo account",
      description:
        "How to keep several businesses in one app, switch between them, and try the app on a demo café with made-up sales.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                `You manage businesses in ${en("nav.settings")} › ${en("settings.accountAndSync")} › ${en("settings.accounts.title")}.`,
                "Each business is an account of its own, with its own items, payments, devices and recovery phrase.",
                "Only one business is open at a time. The others don't sync or watch for incoming payments meanwhile.",
                "To try the app out, create a demo account with made-up sales.",
              ],
            },
          ],
        },
        {
          id: "pridani",
          title: "Adding a business",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.accountAndSync")} › ${en("settings.accounts.title")}. The list shows every business on this device; the open one is marked ${en("settings.accounts.list.active")}.`,
                  shot: {
                    name: "accounts",
                    alt: "The list of accounts with a business and the demo café",
                  },
                },
                {
                  text: `Tap ${en("settings.accounts.add.title")}. The welcome screen opens, as on the first start.`,
                },
                {
                  text: `Choose where the business comes from. Set up a ${en("onboarding.welcome.new")} as on the [first start](zaciname#podnik). ${en("onboarding.welcome.restore")} opens a business from another device or from its recovery phrase.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `Changed your mind? ${en("onboarding.cancelSetup")} discards the new account and takes you back to the business you came from.`,
            },
          ],
        },
        {
          id: "prepinani",
          title: "Switching, and what each business keeps",
          blocks: [
            {
              kind: "list",
              items: [
                `Switch to another business with ${en("settings.accounts.list.switch")}. With the PIN lock on, switching asks for the owner's PIN of the business you leave, never the other business's PIN.`,
                "Each business has its own items, tables, payments, payment methods, VAT rates, tips, EET, and devices with their PIN.",
                "The app's language and theme apply to the whole device, for every business on it.",
                "The support chat and the AI assistant's conversation are separate for each business.",
                "A business that isn't open doesn't sync or watch for incoming payments. It catches up when you open it again.",
              ],
            },
          ],
        },
        {
          id: "odebrani",
          title: "Removing a business",
          blocks: [
            {
              kind: "list",
              items: [
                `The bin icon (${en("settings.accounts.list.remove")}) deletes the business's data from this device. Changes it hasn't sent yet are never sent.`,
                "If the business is on another device too, it stays there. Otherwise only its recovery phrase brings it back.",
                `The app won't remove the open business if it is on no other device and its phrase isn't backed up; it offers ${en("settings.accounts.remove.backupFirst.confirm")} instead.`,
                "After you remove the open business, the one you used last opens. After you remove the last one, the app goes back to the welcome screen.",
              ],
            },
          ],
        },
        {
          id: "demo",
          title: "The demo account",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.support")} › ${en("settings.about.title")} › ${en("settings.developers")} › ${en("settings.demoData.title")}.`,
                },
                {
                  text: `Create the demo account. Read the warning and tap ${en("settings.demoData.action")}. A new account, ${en("settings.demoData.accountName")}, is created and opens straight away; your businesses stay as they were.`,
                },
                {
                  text: `Wait while it is generated. The app builds the history day by day, up to 90 days back. Three months take about half an hour, longer on a phone; ${en("demoData.stop")} keeps what has been made so far.`,
                },
              ],
            },
            {
              kind: "list",
              items: [
                "The demo café has items, tables, three devices, and payments by every method, with tips and refunds.",
                "A demo account never syncs, watches no payments and has no optional features. It can't take a card payment, and EET stays off.",
                `Switch back to your business in ${en("settings.accounts.title")}, where you can also remove the demo account.`,
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "The demo account is for looking around only. Never let anyone pay one of its QR codes: the demo's bitcoin wallet is real, and a transfer would go to someone else's bank account.",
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
                  question: "Can one business see another's data?",
                  answer:
                    "No. Each business has its own key and its own data. Only device settings, such as the language and theme, are shared.",
                },
                {
                  question: "Do I back up each business separately?",
                  answer:
                    "Yes. Each business has its own recovery phrase; back it up while that business is open, as [Backing up your account](zaloha-uctu) describes.",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
