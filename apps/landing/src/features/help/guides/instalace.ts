import { appLabels, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")

/** Where to get the app on each kind of device (landing/0032). */
export const instalace: HelpGuide = {
  category: "account",
  updated: "2027-01-02",
  related: ["zaloha-uctu"],
  content: {
    cs: {
      title: "Jak nainstalovat {appName} na telefon, tablet a počítač",
      description:
        "{appName} pro Android stáhnete z Google Play. Na iPhone, iPad a počítač se instaluje rovnou z prohlížeče, bez obchodu s aplikacemi.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                "Telefon, tablet nebo platební terminál s Androidem: aplikace z Google Play, ze Zapstore nebo jako soubor APK.",
                "iPhone, iPad a počítač: webová aplikace, kterou nainstalujete z prohlížeče. Ukáže vám to [průvodce instalací](https://{appHost}/install?lang=cs).",
                "Platby kartou přes platební terminál umí jen aplikace pro Android. Co k nim potřebujete, popisuje návod [Platby kartou](platby-kartou).",
                "Aplikace i webová aplikace otevřou stejný účet, takže ho můžete mít na více zařízeních najednou.",
              ],
            },
            { kind: "getApp" },
          ],
        },
        {
          id: "android",
          title: "Android",
          blocks: [
            {
              kind: "paragraph",
              text: "Nejjednodušší je Google Play, odkud se aplikace aktualizuje sama. Stejně tak ze Zapstore. Soubor APK je tatáž aplikace, jen si větší nové verze stahujete sami.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: "V telefonu klepněte výše na Google Play, nebo v obchodě Google Play vyhledejte {appName}.",
                },
                {
                  text: "Klepněte na Instalovat a po instalaci na Otevřít.",
                },
                {
                  text: "Pokračujte [prvním spuštěním](zaciname#podnik): založíte podnik, nebo otevřete účet, který už máte.",
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Při instalaci APK se Android zeptá, jestli smí prohlížeč instalovat aplikace. Povolte to a po instalaci to můžete zase vypnout.",
            },
          ],
        },
        {
          id: "iphone-a-ipad",
          title: "iPhone a iPad",
          blocks: [
            {
              kind: "paragraph",
              text: "V App Storu {appName} není. Na iPhonu a iPadu si ho přidáte na plochu z prohlížeče, v Safari i v Chromu, a pak se otevírá jako každá jiná aplikace, přes celou obrazovku.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: "Na iPhonu otevřete [průvodce instalací](https://{appHost}/install?lang=cs). Ukáže na tlačítko, na které máte klepnout.",
                },
                {
                  text: "Klepněte na tlačítko Sdílet, čtvereček se šipkou nahoru. V Safari na novějším iPhonu je pod třemi tečkami vpravo dole.",
                },
                {
                  text: "Vyberte Přidat na plochu a potvrďte Přidat. Když volbu nevidíte, posuňte seznam dolů.",
                },
                {
                  text: "Na ploše přibude ikona {appNameGen}. Odteď aplikaci otevírejte z ní.",
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Účet si založte až v aplikaci z plochy. Ten, který založíte v prohlížeči, se do ní sám nepřenese.",
            },
          ],
        },
        {
          id: "pocitac",
          title: "Počítač",
          blocks: [
            {
              kind: "paragraph",
              text: "Otevřete [průvodce instalací](https://{appHost}/install?lang=cs). V Chrome a Edge klikněte na Nainstalovat a potvrďte dialog. V Safari na Macu vyberte v horní liště Soubor a Přidat do Docku. Aplikace se pak otevírá ve vlastním okně. Jen vyzkoušet ji můžete i bez instalace na [{appHost}](https://{appHost}).",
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
                  question: "Musím se registrovat?",
                  answer:
                    "Ne. Účet vznikne přímo v aplikaci při prvním spuštění, bez e-mailu a hesla. Jeho klíčem je obnovovací fráze, a proto si ji hned [zazálohujte](zaloha-uctu).",
                },
                {
                  question: "Můžu mít jeden účet na více zařízeních?",
                  answer: `Ano. Na dalším zařízení zvolte při prvním spuštění ${cs("onboarding.welcome.restore")} a účet přeneste. Postup popisuje návod [Záloha účtu a nový telefon](zaloha-uctu).`,
                },
                {
                  question: "Jak aplikaci aktualizuji?",
                  answer: `Menší aktualizace si aplikace stáhne sama, ať je odkudkoli. Když je připravená, ukáže ${cs("appUpdate.available")}: klepněte na ${cs("appUpdate.action")} a aplikace se s ní znovu spustí. Větší verze přijdou samy z Google Play a ze Zapstore, u APK si stáhnete a nainstalujete novější soubor.`,
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Ako nainštalovať {appName} do telefónu, tabletu a počítača",
      description:
        "{appName} pre Android stiahnete z Google Play. Na iPhone, iPad a počítač sa inštaluje rovno z prehliadača, bez obchodu s aplikáciami.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                "Telefón, tablet alebo platobný terminál s Androidom: aplikácia z Google Play, zo Zapstore alebo ako súbor APK.",
                "iPhone, iPad a počítač: webová aplikácia, ktorú nainštalujete z prehliadača. Ukáže vám to [sprievodca inštaláciou](https://{appHost}/install?lang=sk).",
                "Platby kartou cez platobný terminál vie len aplikácia pre Android. Čo k nim potrebujete, opisuje návod [Platby kartou](platby-kartou).",
                "Aplikácia aj webová aplikácia otvoria ten istý účet, takže ho môžete mať na viacerých zariadeniach naraz.",
              ],
            },
            { kind: "getApp" },
          ],
        },
        {
          id: "android",
          title: "Android",
          blocks: [
            {
              kind: "paragraph",
              text: "Najjednoduchšie je Google Play, odkiaľ sa aplikácia aktualizuje sama. Rovnako tak zo Zapstore. Súbor APK je tá istá aplikácia, len si väčšie nové verzie sťahujete sami.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: "V telefóne ťuknite vyššie na Google Play, alebo v obchode Google Play vyhľadajte {appName}.",
                },
                {
                  text: "Ťuknite na Inštalovať a po inštalácii na Otvoriť.",
                },
                {
                  text: "Pokračujte [prvým spustením](zaciname#podnik): založíte podnik alebo otvoríte účet, ktorý už máte.",
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Pri inštalácii APK sa Android opýta, či smie prehliadač inštalovať aplikácie. Povoľte to a po inštalácii to môžete opäť vypnúť.",
            },
          ],
        },
        {
          id: "iphone-a-ipad",
          title: "iPhone a iPad",
          blocks: [
            {
              kind: "paragraph",
              text: "V App Store {appName} nie je. Na iPhone a iPade si ho pridáte na plochu z prehliadača, v Safari aj v Chrome, a potom sa otvára ako každá iná aplikácia, na celú obrazovku.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: "Na iPhone otvorte [sprievodcu inštaláciou](https://{appHost}/install?lang=sk). Ukáže na tlačidlo, na ktoré máte ťuknúť.",
                },
                {
                  text: "Ťuknite na tlačidlo Zdieľať, štvorček so šípkou nahor. V Safari na novšom iPhone je pod tromi bodkami vpravo dole.",
                },
                {
                  text: "Vyberte Pridať na plochu a potvrďte Pridať. Keď voľbu nevidíte, posuňte zoznam nadol.",
                },
                {
                  text: "Na ploche pribudne ikona {appNameGen}. Odteraz aplikáciu otvárajte z nej.",
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Účet si založte až v aplikácii z plochy. Ten, ktorý založíte v prehliadači, sa do nej sám neprenesie.",
            },
          ],
        },
        {
          id: "pocitac",
          title: "Počítač",
          blocks: [
            {
              kind: "paragraph",
              text: "Otvorte [sprievodcu inštaláciou](https://{appHost}/install?lang=sk). V Chrome a Edge kliknite na Nainštalovať a potvrďte dialóg. V Safari na Macu vyberte v hornej lište Súbor a Pridať do Docku. Aplikácia sa potom otvára vo vlastnom okne. Len vyskúšať ju môžete aj bez inštalácie na [{appHost}](https://{appHost}).",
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
                  question: "Musím sa registrovať?",
                  answer:
                    "Nie. Účet vznikne priamo v aplikácii pri prvom spustení, bez e-mailu a hesla. Jeho kľúčom je obnovovacia fráza, a preto si ju hneď [zálohujte](zaloha-uctu).",
                },
                {
                  question: "Môžem mať jeden účet na viacerých zariadeniach?",
                  answer: `Áno. Na ďalšom zariadení zvoľte pri prvom spustení ${sk("onboarding.welcome.restore")} a účet preneste. Postup opisuje návod [Záloha účtu a nový telefón](zaloha-uctu).`,
                },
                {
                  question: "Ako aplikáciu aktualizujem?",
                  answer: `Menšie aktualizácie si aplikácia stiahne sama, nech je odkiaľkoľvek. Keď je pripravená, ukáže ${sk("appUpdate.available")}: ťuknite na ${sk("appUpdate.action")} a aplikácia sa s ňou znova spustí. Väčšie verzie prídu samy z Google Play a zo Zapstore, pri APK si stiahnete a nainštalujete novší súbor.`,
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "How to install {appName} on a phone, tablet or computer",
      description:
        "Get {appName} for Android from Google Play. On an iPhone, iPad or computer it installs straight from the browser, with no app store.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                "An Android phone, tablet or payment terminal: the app from Google Play, from Zapstore or as an APK file.",
                "An iPhone, iPad or computer: the web app, which you install from the browser. The [install guide](https://{appHost}/install?lang=en) shows you how.",
                "Only the Android app takes card payments through a payment terminal. The [card payments](platby-kartou) guide explains what you need.",
                "The app and the web app open the same account, so you can have it on several devices at once.",
              ],
            },
            { kind: "getApp" },
          ],
        },
        {
          id: "android",
          title: "Android",
          blocks: [
            {
              kind: "paragraph",
              text: "Google Play is the easiest: the app updates itself from there. So it does from Zapstore. The APK file is the same app, but you download the bigger new versions yourself.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: "On your phone, tap Google Play above, or search for {appName} in the Google Play store.",
                },
                { text: "Tap Install, and Open once it is installed." },
                {
                  text: "Go on with [the first start](zaciname#podnik): set up your business, or open the account you already have.",
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Installing the APK, Android asks whether your browser may install apps. Allow it, and turn it off again once the app is installed if you like.",
            },
          ],
        },
        {
          id: "iphone-a-ipad",
          title: "iPhone and iPad",
          blocks: [
            {
              kind: "paragraph",
              text: "{appName} is not in the App Store. On an iPhone or iPad you add it to the home screen from the browser, Safari or Chrome, and it then opens like any other app, full screen.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: "On your iPhone, open the [install guide](https://{appHost}/install?lang=en). It points at the button to tap.",
                },
                {
                  text: "Tap the Share button, the square with an arrow pointing up. In Safari on a newer iPhone it is under the three dots at the bottom right.",
                },
                {
                  text: "Choose Add to Home Screen and confirm with Add. If you can't see it, scroll the list down.",
                },
                {
                  text: "The {appName} icon appears on your home screen. Open the app from there from now on.",
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Set your account up only in the app on the home screen. One you set up in the browser does not move there by itself.",
            },
          ],
        },
        {
          id: "pocitac",
          title: "Computer",
          blocks: [
            {
              kind: "paragraph",
              text: "Open the [install guide](https://{appHost}/install?lang=en). In Chrome and Edge, click Install and confirm the dialog. In Safari on a Mac, choose File in the menu bar and Add to Dock. The app then opens in a window of its own. To just try it, [{appHost}](https://{appHost}) works without installing.",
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
                  question: "Do I have to sign up?",
                  answer:
                    "No. The account is made right in the app on its first start, with no e-mail or password. Its recovery phrase is its key, so [back it up](zaloha-uctu) straight away.",
                },
                {
                  question: "Can I have one account on several devices?",
                  answer: `Yes. On the other device, choose ${en("onboarding.welcome.restore")} on its first start and transfer the account. The guide [Account backup and a new phone](zaloha-uctu) shows how.`,
                },
                {
                  question: "How do I update the app?",
                  answer: `The app downloads smaller updates by itself, wherever you got it. Once one is ready it says ${en("appUpdate.available")}: tap ${en("appUpdate.action")} and the app restarts with it. Bigger versions come by themselves from Google Play and Zapstore; with the APK, download and install the newer file.`,
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
