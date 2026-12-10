import type { ShotName } from "@payky/doc-mockups/compose-mockup"
import type { HelpSlug } from "@/features/help/help-guide.ts"
import { appLabels, appTexts } from "@/features/help/help-guide.ts"
import type { Language } from "@/i18n/resources.ts"

/**
 * Getting started (landing/0021): its four sections in order, each an
 * anchor of the page. `podnik` and `platba` are where the guides it replaced
 * redirect to.
 */
export const startSections = [
  "instalace",
  "podnik",
  "platba",
  "zaloha",
] as const

export type StartSection = (typeof startSections)[number]

export type StartDevice = "android" | "ios" | "pc"

/** A place on the app's screen, in percent of the screen's width and height. */
export interface ScreenBox {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

/**
 * The page's text: brand and host placeholders as the landing's copy has
 * them, `**label**` for a label the app shows, `[text](target)` for a link
 * to a guide's slug or an address, as the help center's guides have them.
 */
export interface StartContent {
  readonly eyebrow: string
  readonly title: string
  readonly lead: string
  readonly begin: string
  readonly haveApp: string
  readonly sectionsLabel: string
  readonly progress: (done: number, total: number) => string
  readonly allDone: string
  readonly markDone: string
  readonly marked: string
  readonly nextSection: Readonly<
    Record<Exclude<StartSection, "zaloha">, string>
  >
  readonly install: {
    readonly name: string
    readonly title: string
    readonly time: string
    readonly question: string
    readonly devicesLabel: string
    readonly devices: Readonly<
      Record<
        StartDevice,
        {
          readonly name: string
          readonly steps: ReadonlyArray<string>
          readonly action: string
        }
      >
    >
    readonly sameAccount: string
    /** The guide with every other way to install, the APK and Zapstore too. */
    readonly otherWays: string
    /** iOS's share sheet, in the language its own menu speaks. */
    readonly shareSheet: readonly [string, string, string]
    readonly androidAlt: string
  }
  readonly setup: {
    readonly name: string
    readonly title: string
    readonly time: string
    readonly lead: string
    readonly steps: ReadonlyArray<{
      readonly text: string
      readonly detail: string
      /** Said beside the step when only one way of selling has it. */
      readonly badge?: string
      readonly shot: ShotName
      readonly alt: string
      /** Where to tap on the shot, pulsing. */
      readonly targets: ReadonlyArray<ScreenBox>
    }>
    readonly back: string
    readonly next: string
    readonly finish: string
    readonly finished: string
    readonly hint: string
  }
  readonly payment: {
    readonly name: string
    readonly title: string
    readonly time: string
    readonly tryIt: string
    readonly lead: string
    /** What the demo charges: the amount the documentation's payment shows. */
    readonly amount: string
    readonly currency: string
    readonly currencyFirst: boolean
    readonly decimalSeparator: "," | "."
    readonly tasks: readonly [string, string, string]
    /** What the bubble over the phone says at each stage, then after a wrong amount. */
    readonly coach: readonly [string, string, string, string]
    readonly nudge: string
    readonly paidTitle: string
    readonly paidBody: string
    readonly again: string
    readonly facts: readonly [string, string]
    readonly deleteKey: string
    readonly decimalKey: string
    readonly back: string
    readonly paymentAlt: string
    readonly paidAlt: string
  }
  readonly backup: {
    readonly name: string
    readonly title: string
    readonly time: string
    readonly warning: string
    readonly lead: string
    readonly steps: readonly [string, string, string]
    readonly newPhone: string
    readonly phrase: string
  }
  readonly finish: {
    readonly titleDone: string
    readonly titleOpen: string
    readonly textDone: string
    readonly textOpen: (done: number, total: number) => string
    readonly next: ReadonlyArray<{
      readonly slug: HelpSlug
      readonly title: string
      readonly body: string
    }>
    readonly help: string
    readonly contact: string
  }
}

/** The places to tap, measured on the documentation's screens per language. */
const welcomeNew = (top: number): ScreenBox => ({
  left: 3.5,
  top,
  width: 93,
  height: 7.4,
})
const setupFields = (top: number): ScreenBox => ({
  left: 3.5,
  top,
  width: 93,
  height: 20.4,
})
const setupContinue = (top: number): ScreenBox => ({
  left: 3.5,
  top,
  width: 93,
  height: 6.5,
})
const sellingModes: ScreenBox = {
  left: 3.5,
  top: 19.4,
  width: 93,
  height: 25.6,
}
const starterPackPreset: ScreenBox = {
  left: 50,
  top: 38.5,
  width: 46.5,
  height: 6.6,
}
const starterPackPrices: ScreenBox = {
  left: 62.5,
  top: 54.8,
  width: 32,
  height: 22.6,
}

/** The demo's phone, in percent of the screen (`start-demo.tsx`). */
export const paymentConfirmBox: ScreenBox = {
  left: 9.5,
  top: 75,
  width: 81,
  height: 7.1,
}
export const paymentBackBox: ScreenBox = {
  left: 2,
  top: 4,
  width: 14,
  height: 5.5,
}
export const paidBackBox: ScreenBox = {
  left: 9.5,
  top: 55.5,
  width: 81,
  height: 8.8,
}

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")
const csText = appTexts("cs")
const skText = appTexts("sk")
const enText = appTexts("en")

export const startContent: Readonly<Record<Language, StartContent>> = {
  cs: {
    eyebrow: "Začínáme",
    title: "Od instalace k první platbě za 10 minut",
    lead: "Čtyři kroky na jedné stránce. Klikejte, zkoušejte nanečisto a odškrtávejte. Bez e-mailu a registrace.",
    begin: "Začít prvním krokem",
    haveApp: "{appName} už mám v telefonu",
    sectionsLabel: "Kroky",
    progress: (done, total) => `Hotovo ${done} ze ${total}`,
    allDone: "Všechno hotovo",
    markDone: "Mám hotovo",
    marked: "Hotovo",
    nextSection: {
      instalace: "Další: Založte podnik",
      podnik: "Další: Přijměte první platbu",
      platba: "Další: Zazálohujte účet",
    },
    install: {
      name: "Instalace",
      title: "Nainstalujte {appName}",
      time: "1 minuta",
      question: "Na čem budete prodávat?",
      devicesLabel: "Zařízení",
      devices: {
        android: {
          name: "Android",
          steps: [
            "Otevřete Google Play a vyhledejte {appName}.",
            "Klepněte na Instalovat a pak na Otevřít.",
          ],
          action: "Stáhnout z Google Play",
        },
        ios: {
          name: "iPhone a iPad",
          steps: [
            "V Safari otevřete {appHost}.",
            "Klepněte na Sdílet, čtvereček se šipkou.",
            "Vyberte Přidat na plochu.",
          ],
          action: "Otevřít {appHost}",
        },
        pc: {
          name: "Počítač",
          steps: [
            "V prohlížeči otevřete {appHost}.",
            "V Chrome nebo Edge ho můžete nainstalovat ikonou v adresním řádku.",
          ],
          action: "Otevřít {appHost}",
        },
      },
      sameAccount: "Všude otevřete stejný účet.",
      otherWays: "Další možnosti instalace",
      shareSheet: ["Kopírovat", "Přidat do záložek", "Přidat na plochu"],
      androidAlt: "{appName} po instalaci: úvodní obrazovka",
    },
    setup: {
      name: "Založení podniku",
      title: "Založte podnik",
      time: "2 minuty",
      lead: "Pět obrazovek. Klepněte na krok a telefon ukáže, kam v aplikaci sáhnout.",
      steps: [
        {
          text: `Klepněte na ${cs("onboarding.welcome.new")}`,
          detail: `Účet už máte na jiném zařízení? Zvolte ${cs("onboarding.welcome.restore")} a přeneste ho.`,
          shot: "welcome",
          alt: "Úvodní obrazovka s volbami Nový podnik a Už mám účet",
          targets: [welcomeNew(61.7)],
        },
        {
          text: `Vyplňte název a číslo účtu, pak ${cs("onboarding.continue")}`,
          detail:
            "Název uvidí zákazník jako příjemce platby. Na účet vám budou chodit QR platby. Účet je nepovinný.",
          shot: "business-setup",
          alt: "Založit podnik: název podniku a číslo účtu",
          targets: [setupFields(19), setupContinue(42.2)],
        },
        {
          text: "Vyberte, jak prodáváte",
          detail: `${cs("onboarding.selling.numpad.title")}: jen napíšete, kolik zákazník platí. ${cs("onboarding.selling.pos.title")}: skládáte účet z položek nabídky. Změníte to kdykoli v nastavení.`,
          shot: "selling",
          alt: "Jak prodáváte: Částka, nebo Účty",
          targets: [sellingModes],
        },
        {
          text: "Vyberte hotovou nabídku a doplňte ceny",
          detail: `Produkty bez ceny se nepřidají. Nabídka vám nesedí? Zvolte ${cs("onboarding.starterPack.empty")}.`,
          badge: `jen v režimu ${csText("onboarding.selling.pos.title")}`,
          shot: "starter-pack",
          alt: "Hotová nabídka s poli pro ceny",
          targets: [starterPackPreset, starterPackPrices],
        },
        {
          text: `Klepněte na ${cs("onboarding.finish")}`,
          detail:
            "Hotovo. Otevře se hlavní obrazovka a můžete přijmout první platbu.",
          shot: "home",
          alt: "Hlavní obrazovka s klávesnicí",
          targets: [],
        },
      ],
      back: "Zpět",
      next: "Další krok",
      finish: "Mám hotovo, další krok",
      finished: "Podnik je založený",
      hint: "Žlutě je, kam v aplikaci klepnout",
    },
    payment: {
      name: "První platba",
      title: "Přijměte první platbu",
      time: "1 minuta",
      tryIt: "Vyzkoušejte si nanečisto",
      lead: "Telefon na stránce funguje jako {appName}. Klepejte na něj, nic se neplatí.",
      amount: "249",
      currency: "Kč",
      currencyFirst: false,
      decimalSeparator: ",",
      tasks: [
        "Zadejte **249 Kč**",
        `Klepněte na ${cs("home.pay")}`,
        `Až peníze dorazí, klepněte na ${cs("paymentWait.ibanPaid.action")}`,
      ],
      coach: [
        "Zadejte na klávesnici 249.",
        `Teď klepněte na ${csText("home.pay")}.`,
        `Zákazník naskenuje QR kód v bance. Peníze dorazily? Klepněte na ${csText("paymentWait.ibanPaid.action")}.`,
        "Zaplaceno. Takhle to vypadá i v aplikaci.",
      ],
      nudge: `Pro ukázku zadejte 249, pak ${csText("home.pay")}.`,
      paidTitle: "Zaplaceno. Víc na tom není.",
      paidBody: "V aplikaci to vypadá přesně takhle.",
      again: "Zkusit znovu",
      facts: [
        "Peníze jdou přímo na váš účet. QR platba funguje mezi bankami.",
        `Platí hotově? Přepněte na ${cs("paymentWait.method.cash")} a klepněte na ${cs("paymentWait.cashPaid.action")}.`,
      ],
      deleteKey: "Smazat",
      decimalKey: "Desetinná čárka",
      back: "Zpět",
      paymentAlt: "Čekání na platbu: QR kód na 249 Kč",
      paidAlt: "Platba přijata",
    },
    backup: {
      name: "Záloha účtu",
      title: "Zazálohujte účet",
      time: "3 minuty",
      warning: "Nepřeskakujte",
      lead: "Celý účet chrání 20 slov. Bez nich ho po ztrátě telefonu neobnovíte.",
      steps: [
        `Otevřete ${cs("nav.settings")} › ${cs("settings.backup.title")}`,
        "Opište 20 slov na papír, ve stejném pořadí. Nefoťte je.",
        "Zálohu v aplikaci ověřte a papír schovejte.",
      ],
      newPhone: "Nový telefon? Přenos účtu najdete v Nápovědě",
      phrase: csText("settings.security.mnemonic.title"),
    },
    finish: {
      titleDone: "Hotovo. Můžete prodávat.",
      titleOpen: "Až budete mít hotovo",
      textDone:
        "{appName} je připravené. Až budete chtít víc, tady je kam dál.",
      textOpen: (done, total) =>
        `Máte hotovo ${done} ze ${total}. Pak se můžete pustit do dalších věcí.`,
      next: [
        {
          slug: "prodej-na-ucty",
          title: "Prodej na účty a stoly",
          body: "Účty, plánek stolů, položky a DPH",
        },
        {
          slug: "fio-banka",
          title: "Platby se označí samy",
          body: "Propojení s Fio bankou a MONETA",
        },
        {
          slug: "vice-zarizeni",
          title: "Další telefony v podniku",
          body: "Více zařízení, PIN a oprávnění",
        },
      ],
      help: "Všechno ostatní najdete v Nápovědě",
      contact: "Zaseknete se? Napište nám",
    },
  },
  sk: {
    eyebrow: "Začíname",
    title: "Od inštalácie k prvej platbe za 10 minút",
    lead: "Štyri kroky na jednej stránke. Klikajte, skúšajte nanečisto a odškrtávajte. Bez e-mailu a registrácie.",
    begin: "Začať prvým krokom",
    haveApp: "{appName} už mám v telefóne",
    sectionsLabel: "Kroky",
    progress: (done, total) => `Hotovo ${done} zo ${total}`,
    allDone: "Všetko hotovo",
    markDone: "Mám hotovo",
    marked: "Hotovo",
    nextSection: {
      instalace: "Ďalej: Založte podnik",
      podnik: "Ďalej: Prijmite prvú platbu",
      platba: "Ďalej: Zazálohujte účet",
    },
    install: {
      name: "Inštalácia",
      title: "Nainštalujte {appName}",
      time: "1 minúta",
      question: "Na čom budete predávať?",
      devicesLabel: "Zariadenie",
      devices: {
        android: {
          name: "Android",
          steps: [
            "Otvorte Google Play a vyhľadajte {appName}.",
            "Ťuknite na Inštalovať a potom na Otvoriť.",
          ],
          action: "Stiahnuť z Google Play",
        },
        ios: {
          name: "iPhone a iPad",
          steps: [
            "V Safari otvorte {appHost}.",
            "Ťuknite na Zdieľať, štvorček so šípkou.",
            "Vyberte Pridať na plochu.",
          ],
          action: "Otvoriť {appHost}",
        },
        pc: {
          name: "Počítač",
          steps: [
            "V prehliadači otvorte {appHost}.",
            "V Chrome alebo Edge ho môžete nainštalovať ikonou v paneli s adresou.",
          ],
          action: "Otvoriť {appHost}",
        },
      },
      sameAccount: "Všade otvoríte rovnaký účet.",
      otherWays: "Ďalšie možnosti inštalácie",
      shareSheet: ["Kopírovať", "Pridať záložku", "Pridať na plochu"],
      androidAlt: "{appName} po inštalácii: úvodná obrazovka",
    },
    setup: {
      name: "Založenie podniku",
      title: "Založte podnik",
      time: "2 minúty",
      lead: "Päť obrazoviek. Ťuknite na krok a telefón ukáže, kam v aplikácii siahnuť.",
      steps: [
        {
          text: `Ťuknite na ${sk("onboarding.welcome.new")}`,
          detail: `Účet už máte na inom zariadení? Zvoľte ${sk("onboarding.welcome.restore")} a preneste ho.`,
          shot: "welcome",
          alt: "Úvodná obrazovka s voľbami Nový podnik a Už mám účet",
          targets: [welcomeNew(63)],
        },
        {
          text: `Vyplňte názov a číslo účtu, potom ${sk("onboarding.continue")}`,
          detail:
            "Názov uvidí zákazník ako príjemcu platby. Na účet vám budú chodiť QR platby. Účet je nepovinný.",
          shot: "business-setup",
          alt: "Založiť podnik: názov podniku a číslo účtu",
          targets: [setupFields(19), setupContinue(42.2)],
        },
        {
          text: "Vyberte, ako predávate",
          detail: `${sk("onboarding.selling.numpad.title")}: len napíšete, koľko zákazník platí. ${sk("onboarding.selling.pos.title")}: skladáte účet z položiek ponuky. Zmeníte to kedykoľvek v nastaveniach.`,
          shot: "selling",
          alt: "Ako predávate: Suma, alebo Účty",
          targets: [sellingModes],
        },
        {
          text: "Vyberte hotovú ponuku a doplňte ceny",
          detail: `Produkty bez ceny sa nepridajú. Ponuka vám nesedí? Zvoľte ${sk("onboarding.starterPack.empty")}.`,
          badge: `len v režime ${skText("onboarding.selling.pos.title")}`,
          shot: "starter-pack",
          alt: "Hotová ponuka s poľami pre ceny",
          targets: [starterPackPreset, starterPackPrices],
        },
        {
          text: `Ťuknite na ${sk("onboarding.finish")}`,
          detail:
            "Hotovo. Otvorí sa hlavná obrazovka a môžete prijať prvú platbu.",
          shot: "home",
          alt: "Hlavná obrazovka s klávesnicou",
          targets: [],
        },
      ],
      back: "Späť",
      next: "Ďalší krok",
      finish: "Mám hotovo, ďalší krok",
      finished: "Podnik je založený",
      hint: "Žltou je, kam v aplikácii ťuknúť",
    },
    payment: {
      name: "Prvá platba",
      title: "Prijmite prvú platbu",
      time: "1 minúta",
      tryIt: "Vyskúšajte si nanečisto",
      lead: "Telefón na stránke funguje ako {appName}. Ťukajte naň, nič sa neplatí.",
      amount: "5,9",
      currency: "CZK",
      currencyFirst: false,
      decimalSeparator: ",",
      tasks: [
        "Zadajte **5,90 CZK**",
        `Ťuknite na ${sk("home.pay")}`,
        `Keď peniaze prídu, ťuknite na ${sk("paymentWait.ibanPaid.action")}`,
      ],
      coach: [
        "Zadajte na klávesnici 5,9.",
        `Teraz ťuknite na ${skText("home.pay")}.`,
        `Zákazník naskenuje QR kód v banke. Peniaze prišli? Ťuknite na ${skText("paymentWait.ibanPaid.action")}.`,
        "Zaplatené. Presne takto to vyzerá aj v aplikácii.",
      ],
      nudge: `Na ukážku zadajte 5,9, potom ${skText("home.pay")}.`,
      paidTitle: "Zaplatené. Viac na tom nie je.",
      paidBody: "V aplikácii to vyzerá presne takto.",
      again: "Skúsiť znova",
      facts: [
        "Peniaze idú priamo na váš účet. QR platba funguje medzi bankami.",
        `Platí v hotovosti? Prepnite na ${sk("paymentWait.method.cash")} a ťuknite na ${sk("paymentWait.cashPaid.action")}.`,
      ],
      deleteKey: "Zmazať",
      decimalKey: "Desatinná čiarka",
      back: "Späť",
      paymentAlt: "Čakanie na platbu: QR kód na 5,90 CZK",
      paidAlt: "Platba prijatá",
    },
    backup: {
      name: "Záloha účtu",
      title: "Zazálohujte účet",
      time: "3 minúty",
      warning: "Nepreskakujte",
      lead: "Celý účet chráni 20 slov. Bez nich ho po strate telefónu neobnovíte.",
      steps: [
        `Otvorte ${sk("nav.settings")} › ${sk("settings.backup.title")}`,
        "Odpíšte 20 slov na papier, v rovnakom poradí. Nefoťte ich.",
        "Zálohu v aplikácii overte a papier schovajte.",
      ],
      newPhone: "Nový telefón? Prenos účtu nájdete v Pomoci",
      phrase: skText("settings.security.mnemonic.title"),
    },
    finish: {
      titleDone: "Hotovo. Môžete predávať.",
      titleOpen: "Keď budete mať hotovo",
      textDone:
        "{appName} je pripravené. Keď budete chcieť viac, tu je kam ďalej.",
      textOpen: (done, total) =>
        `Máte hotovo ${done} zo ${total}. Potom sa môžete pustiť do ďalších vecí.`,
      next: [
        {
          slug: "prodej-na-ucty",
          title: "Predaj na účty a stoly",
          body: "Účty, plánik stolov, položky a DPH",
        },
        {
          slug: "fio-banka",
          title: "Platby sa označia samy",
          body: "Prepojenie s Fio bankou a MONETA",
        },
        {
          slug: "vice-zarizeni",
          title: "Ďalšie telefóny v podniku",
          body: "Viac zariadení, PIN a oprávnenia",
        },
      ],
      help: "Všetko ostatné nájdete v Pomoci",
      contact: "Zaseknete sa? Napíšte nám",
    },
  },
  en: {
    eyebrow: "Getting started",
    title: "From installing to your first payment in 10 minutes",
    lead: "Four steps on one page. Tap, try it out for free and tick them off. No email, no sign-up.",
    begin: "Start with step one",
    haveApp: "I already have {appName}",
    sectionsLabel: "Steps",
    progress: (done, total) => `${done} of ${total} done`,
    allDone: "All done",
    markDone: "Mark as done",
    marked: "Done",
    nextSection: {
      instalace: "Next: Set up your business",
      podnik: "Next: Take your first payment",
      platba: "Next: Back up your account",
    },
    install: {
      name: "Install",
      title: "Install {appName}",
      time: "1 minute",
      question: "What will you sell on?",
      devicesLabel: "Device",
      devices: {
        android: {
          name: "Android",
          steps: [
            "Open Google Play and search for {appName}.",
            "Tap Install, then Open.",
          ],
          action: "Get it on Google Play",
        },
        ios: {
          name: "iPhone and iPad",
          steps: [
            "Open {appHost} in Safari.",
            "Tap Share, the square with an arrow.",
            "Choose Add to Home Screen.",
          ],
          action: "Open {appHost}",
        },
        pc: {
          name: "Computer",
          steps: [
            "Open {appHost} in your browser.",
            "Chrome and Edge can install it from the icon in the address bar.",
          ],
          action: "Open {appHost}",
        },
      },
      sameAccount: "Everywhere you open the same account.",
      otherWays: "More ways to install",
      shareSheet: ["Copy", "Add Bookmark", "Add to Home Screen"],
      androidAlt: "{appName} after installing: the welcome screen",
    },
    setup: {
      name: "Your business",
      title: "Set up your business",
      time: "2 minutes",
      lead: "Five screens. Tap a step and the phone shows where to tap in the app.",
      steps: [
        {
          text: `Tap ${en("onboarding.welcome.new")}`,
          detail: `Already have the account on another device? Choose ${en("onboarding.welcome.restore")} and bring it over.`,
          shot: "welcome",
          alt: "The welcome screen with New business and I already have an account",
          targets: [welcomeNew(63)],
        },
        {
          text: `Fill in the name and the account number, then ${en("onboarding.continue")}`,
          detail:
            "Customers see the name as the payee. QR payments arrive in the account. The account is optional.",
          shot: "business-setup",
          alt: "Set up your business: its name and account number",
          targets: [setupFields(21.5), setupContinue(44.7)],
        },
        {
          text: "Choose how you sell",
          detail: `${en("onboarding.selling.numpad.title")}: you just type what the customer pays. ${en("onboarding.selling.pos.title")}: you build a bill from the items on your menu. You can change it any time in the settings.`,
          shot: "selling",
          alt: "How do you sell: Amount or Bills",
          targets: [sellingModes],
        },
        {
          text: "Pick a ready-made menu and fill in the prices",
          detail: `Products without a price are left out. Menu doesn't fit? Choose ${en("onboarding.starterPack.empty")}.`,
          badge: `${enText("onboarding.selling.pos.title")} only`,
          shot: "starter-pack",
          alt: "A ready-made menu with fields for the prices",
          targets: [starterPackPreset, starterPackPrices],
        },
        {
          text: `Tap ${en("onboarding.finish")}`,
          detail: "Done. The main screen opens, ready for your first payment.",
          shot: "home",
          alt: "The main screen with its keypad",
          targets: [],
        },
      ],
      back: "Back",
      next: "Next step",
      finish: "Done, next step",
      finished: "Your business is set up",
      hint: "Yellow shows where to tap in the app",
    },
    payment: {
      name: "First payment",
      title: "Take your first payment",
      time: "1 minute",
      tryIt: "Try it for free",
      lead: "The phone on this page works like {appName}. Tap away, nothing gets paid.",
      amount: "5.9",
      currency: "CZK",
      currencyFirst: true,
      decimalSeparator: ".",
      tasks: [
        "Type **CZK 5.90**",
        `Tap ${en("home.pay")}`,
        `When the money arrives, tap ${en("paymentWait.ibanPaid.action")}`,
      ],
      coach: [
        "Type 5.9 on the keypad.",
        `Now tap ${enText("home.pay")}.`,
        `The customer scans the QR code in their bank. Money in? Tap ${enText("paymentWait.ibanPaid.action")}.`,
        "Paid. This is exactly how it looks in the app.",
      ],
      nudge: `For the demo, type 5.9, then ${enText("home.pay")}.`,
      paidTitle: "Paid. That's all there is to it.",
      paidBody: "It looks exactly like this in the app.",
      again: "Try again",
      facts: [
        "The money goes straight to your account. QR payments work between banks.",
        `Paying in cash? Switch to ${en("paymentWait.method.cash")} and tap ${en("paymentWait.cashPaid.action")}.`,
      ],
      deleteKey: "Delete",
      decimalKey: "Decimal point",
      back: "Back",
      paymentAlt: "Waiting for the payment: a QR code for CZK 5.90",
      paidAlt: "Payment received",
    },
    backup: {
      name: "Backup",
      title: "Back up your account",
      time: "3 minutes",
      warning: "Don't skip this",
      lead: "20 words protect the whole account. Without them you can't restore it if you lose the phone.",
      steps: [
        `Open ${en("nav.settings")} › ${en("settings.backup.title")}`,
        "Write the 20 words down on paper, in the same order. Don't take a photo.",
        "Verify the backup in the app and put the paper away.",
      ],
      newPhone: "New phone? Moving the account is in the Help",
      phrase: enText("settings.security.mnemonic.title"),
    },
    finish: {
      titleDone: "Done. You can start selling.",
      titleOpen: "Once you're done",
      textDone: "{appName} is ready. When you want more, here's where to go.",
      textOpen: (done, total) =>
        `You have ${done} of ${total} done. Then you can move on to more.`,
      next: [
        {
          slug: "prodej-na-ucty",
          title: "Selling on bills and tables",
          body: "Bills, the floor plan, items and VAT",
        },
        {
          slug: "fio-banka",
          title: "Payments that mark themselves paid",
          body: "Connecting Fio banka and MONETA",
        },
        {
          slug: "vice-zarizeni",
          title: "More phones in your business",
          body: "Several devices, the PIN and permissions",
        },
      ],
      help: "Everything else is in the Help",
      contact: "Stuck? Write to us",
    },
  },
}
