import { appLabels, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")

/** Where to get the app on each kind of device (landing/0016). */
export const instalace: HelpGuide = {
  category: "start",
  updated: "2026-12-09",
  related: ["prvni-spusteni", "zaloha-uctu"],
  content: {
    cs: {
      title: "Jak nainstalovat {appName} na telefon, tablet a počítač",
      description:
        "{appName} pro Android stáhnete z Google Play. Na iPhonu, iPadu a počítači běží jako webová aplikace v prohlížeči, kterou si přidáte na plochu.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                "Telefon, tablet nebo platební terminál s Androidem: aplikace z Google Play, ze Zapstore nebo jako soubor APK.",
                "iPhone, iPad a počítač: webová aplikace na [{appHost}](https://{appHost}), kterou si přidáte na plochu.",
                "Platby kartou přes platební terminál umí jen aplikace pro Android. Jak se terminál nastavuje, popisuje [stránka o platebním terminálu](/terminal).",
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
              text: "Nejjednodušší je Google Play, odkud se aplikace aktualizuje sama. Stejně tak ze Zapstore. Soubor APK je tatáž aplikace, jen si každou novou verzi stahujete sami.",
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
                  text: "Pokračujte [prvním spuštěním](prvni-spusteni): založíte podnik, nebo otevřete účet, který už máte.",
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
              text: "V App Storu {appName} není. Na iPhonu a iPadu běží v Safari jako webová aplikace a po přidání na plochu se otevírá jako každá jiná aplikace, přes celou obrazovku.",
            },
            {
              kind: "steps",
              items: [
                { text: "V Safari otevřete [{appHost}](https://{appHost})." },
                {
                  text: "Klepněte na tlačítko Sdílet, čtvereček se šipkou nahoru.",
                },
                { text: "Vyberte Přidat na plochu a potvrďte Přidat." },
                {
                  text: "Na ploše přibude ikona {appNameGen}. Odteď aplikaci otevírejte z ní.",
                },
              ],
            },
          ],
        },
        {
          id: "pocitac",
          title: "Počítač",
          blocks: [
            {
              kind: "paragraph",
              text: "Na počítači stačí otevřít [{appHost}](https://{appHost}) v prohlížeči. Chrome a Edge nabízejí i instalaci: v adresním řádku klepněte na ikonu instalace a aplikace se pak otevírá ve vlastním okně.",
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
                  answer:
                    "Z Google Play a ze Zapstore se aktualizuje sama, webová aplikace také. Verzi z APK aktualizujete tak, že stáhnete a nainstalujete novější APK.",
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
        "{appName} pre Android stiahnete z Google Play. Na iPhone, iPade a počítači beží ako webová aplikácia v prehliadači, ktorú si pridáte na plochu.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                "Telefón, tablet alebo platobný terminál s Androidom: aplikácia z Google Play, zo Zapstore alebo ako súbor APK.",
                "iPhone, iPad a počítač: webová aplikácia na [{appHost}](https://{appHost}), ktorú si pridáte na plochu.",
                "Platby kartou cez platobný terminál vie len aplikácia pre Android. Ako sa terminál nastavuje, opisuje [stránka o platobnom termináli](/sk/terminal).",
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
              text: "Najjednoduchšie je Google Play, odkiaľ sa aplikácia aktualizuje sama. Rovnako tak zo Zapstore. Súbor APK je tá istá aplikácia, len si každú novú verziu sťahujete sami.",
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
                  text: "Pokračujte [prvým spustením](prvni-spusteni): založíte podnik alebo otvoríte účet, ktorý už máte.",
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
              text: "V App Store {appName} nie je. Na iPhone a iPade beží v Safari ako webová aplikácia a po pridaní na plochu sa otvára ako každá iná aplikácia, na celú obrazovku.",
            },
            {
              kind: "steps",
              items: [
                { text: "V Safari otvorte [{appHost}](https://{appHost})." },
                {
                  text: "Ťuknite na tlačidlo Zdieľať, štvorček so šípkou nahor.",
                },
                { text: "Vyberte Pridať na plochu a potvrďte Pridať." },
                {
                  text: "Na ploche pribudne ikona {appNameGen}. Odteraz aplikáciu otvárajte z nej.",
                },
              ],
            },
          ],
        },
        {
          id: "pocitac",
          title: "Počítač",
          blocks: [
            {
              kind: "paragraph",
              text: "Na počítači stačí otvoriť [{appHost}](https://{appHost}) v prehliadači. Chrome a Edge ponúkajú aj inštaláciu: v paneli s adresou kliknite na ikonu inštalácie a aplikácia sa potom otvára vo vlastnom okne.",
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
                  answer:
                    "Z Google Play a zo Zapstore sa aktualizuje sama, webová aplikácia tiež. Verziu z APK aktualizujete tak, že stiahnete a nainštalujete novšie APK.",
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
        "Get {appName} for Android from Google Play. On an iPhone, iPad or computer it runs as a web app in the browser, which you add to your home screen.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                "An Android phone, tablet or payment terminal: the app from Google Play, from Zapstore or as an APK file.",
                "An iPhone, iPad or computer: the web app at [{appHost}](https://{appHost}), which you add to your home screen.",
                "Only the Android app takes card payments through a payment terminal. The [payment terminal page](/en/terminal) explains how to set one up.",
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
              text: "Google Play is the easiest: the app updates itself from there. So it does from Zapstore. The APK file is the same app, but you download every new version yourself.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: "On your phone, tap Google Play above, or search for {appName} in the Google Play store.",
                },
                { text: "Tap Install, and Open once it is installed." },
                {
                  text: "Go on with [the first start](prvni-spusteni): set up your business, or open the account you already have.",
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
              text: "{appName} is not in the App Store. On an iPhone or iPad it runs in Safari as a web app, and once added to the home screen it opens like any other app, full screen.",
            },
            {
              kind: "steps",
              items: [
                { text: "Open [{appHost}](https://{appHost}) in Safari." },
                {
                  text: "Tap the Share button, the square with an arrow pointing up.",
                },
                { text: "Choose Add to Home Screen and confirm with Add." },
                {
                  text: "The {appName} icon appears on your home screen. Open the app from there from now on.",
                },
              ],
            },
          ],
        },
        {
          id: "pocitac",
          title: "Computer",
          blocks: [
            {
              kind: "paragraph",
              text: "On a computer, open [{appHost}](https://{appHost}) in the browser. Chrome and Edge also install it: click the install icon in the address bar, and the app then opens in a window of its own.",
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
                  answer:
                    "From Google Play and Zapstore it updates itself, and so does the web app. To update the APK version, download and install a newer APK.",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
