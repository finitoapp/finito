import { appLabels, appTexts, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")
const csText = appTexts("cs")
const skText = appTexts("sk")
const enText = appTexts("en")

/** Card payments: the contract with Comgate, SwitchioPay and the app. */
export const platbyKartou: HelpGuide = {
  category: "payments",
  updated: "2026-12-23",
  related: ["vraceni-penez", "spropitne", "instalace", "vice-zarizeni"],
  content: {
    cs: {
      title: "Platby kartou",
      description:
        "Co potřebujete, abyste mohli přijímat karty: smlouvu s Comgate, terminál nebo telefon se SwitchioPay a zapnutí v aplikaci. A jak pak proběhne platba, vrácení na kartu a uzávěrka.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                "Karty přijímáte přes Comgate. Uzavřete s ním smlouvu a řekněte mu, že integraci zprostředkovává tým {appNameGen}.",
                "Platbu přijme platební terminál NEXGO s aplikací SwitchioPay. Kartu přijme i telefon s Androidem a SwitchioPay.",
                "Z každé platby kartou je poplatek 1 %. Terminál stojí 300 Kč měsíčně, při měsíčním obratu z karet nad 100 000 Kč je zdarma.",
                "Je to nepovinné. Svůj terminál si můžete nechat a {appName} používat na ostatní platby.",
                `Platby kartou zapnete v ${cs("nav.settings")} › ${cs("settings.payments")} › ${cs("settings.paymentAccounts.title")}. Fungují jen v aplikaci pro Android.`,
              ],
            },
          ],
        },
        {
          id: "co-potrebujete",
          title: "Co budete potřebovat",
          blocks: [
            {
              kind: "list",
              items: [
                "Smlouvu o přijímání karet s Comgate.",
                "Platební terminál NEXGO s aplikací SwitchioPay, nebo telefon s Androidem a aplikací SwitchioPay.",
                "Aplikaci {appName} na tom zařízení, kde budete karty přijímat.",
              ],
            },
          ],
        },
        {
          id: "smlouva",
          title: "Smlouva s Comgate",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: "Uzavřete s Comgate smlouvu o přijímání plateb kartou. Začněte na [www.comgate.cz](https://www.comgate.cz).",
                },
                {
                  text: "Ve smlouvě nás uveďte jako subjekt, který vám integraci zprostředkovává: tým {appNameGen}.",
                },
                {
                  text: "Připravte si zařízení se SwitchioPay: terminál NEXGO, nebo telefon s Androidem. SwitchioPay musí být aktivovaný, jinak platbu sám odmítne.",
                },
                {
                  text: "Nainstalujte {appName}. Na terminál ze Switchio Store, do telefonu podle návodu [Instalace](instalace).",
                },
                {
                  text: `Zapněte platby kartou v ${cs("nav.settings")} › ${cs("settings.payments")} › ${cs("settings.paymentAccounts.title")}. Postup je níže.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Nevíte si rady se smlouvou nebo nastavením? [Napište nám](/#contact) a pomůžeme vám.",
            },
          ],
        },
        {
          id: "cena",
          title: "Kolik to stojí",
          blocks: [
            {
              kind: "list",
              items: [
                "Z každé platby kartou je poplatek 1 %.",
                "Terminál stojí 300 Kč měsíčně. Při měsíčním obratu z karet nad 100 000 Kč je zdarma.",
              ],
            },
            {
              kind: "paragraph",
              text: "Nic z toho není podmínkou. Pokud už karty přijímáte jinak, nechte si své řešení a {appName} používejte vedle něj na hotovost, převody a ostatní způsoby placení.",
            },
          ],
        },
        {
          id: "zarizeni",
          title: "Terminál, nebo telefon",
          blocks: [
            {
              kind: "list",
              items: [
                "Platební terminál NEXGO: {appName} na něm běží vedle aplikace SwitchioPay. Nainstalujete ho ze Switchio Store. Potvrzení o platbě kartou tiskne SwitchioPay podle svého nastavení, doklad na NEXGO N92 vytiskne {appName} na [tiskárně terminálu](tiskarna-uctenek).",
                "Evidujete tržby v EET? Certifikát na terminál [přenesete QR kódem](nastaveni-eet#certifikat-z-pocitace) z počítače nebo telefonu.",
                "Telefon: kartu přijme i telefon s Androidem, na kterém je SwitchioPay.",
                "{appName} předá SwitchioPay jen částku. S údaji z karty vůbec nepracuje.",
                "SwitchioPay potřebuje k přijetí karty internet.",
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: `Platby kartou fungují jen v aplikaci pro Android. Webová verze v prohlížeči SwitchioPay spustit neumí, u platební karty v nastavení proto uvidíte ${cs("settings.paymentAccounts.status.nativeOnly")}.`,
            },
          ],
        },
        {
          id: "zapnuti",
          title: "Zapnutí plateb kartou",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.payments")} › ${cs("settings.paymentAccounts.title")}.`,
                },
                {
                  text: `Zapněte přepínač u ${cs("settings.paymentAccounts.method.cardSwitchio")}. Když na zařízení SwitchioPay chybí, napíše vám to: „${csText("settings.cardSwitchioAccount.notInstalledWarning")}“`,
                },
                {
                  text: `Klepnutím na ${cs("settings.paymentAccounts.method.cardSwitchio")} otevřete její nastavení. V ${cs("settings.cardSwitchioAccount.autoLaunch.title")} zvolíte, kdy se SwitchioPay otevře sám: ${cs("settings.cardSwitchioAccount.autoLaunch.select.title")} (výchozí), ${cs("settings.cardSwitchioAccount.autoLaunch.open.title")}, nebo ${cs("settings.cardSwitchioAccount.autoLaunch.button.title")}.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: "Zapnutí platí pro všechna zařízení podniku. Když podnik založíte na zařízení, kde už SwitchioPay je, má platby kartou zapnuté rovnou.",
            },
            {
              kind: "note",
              tone: "tip",
              text: `Platební metody smí měnit zařízení s oprávněním ${cs("access.permission.admin")}. Víc v návodu [Více zařízení, PIN a oprávnění](vice-zarizeni).`,
            },
          ],
        },
        {
          id: "platba",
          title: "Platba kartou",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Zadejte částku nebo otevřete účet a klepněte na ${cs("home.pay")}.`,
                },
                {
                  text: `Na platební obrazovce vyberte ${cs("paymentWait.method.card")}. Podle nastavení se SwitchioPay otevře sám, nebo klepněte na ${cs("paymentWait.cardPaid.action")}.`,
                },
                {
                  text: "Dál pokračuje SwitchioPay: zákazník přiloží kartu, a když o to terminál požádá, zadá PIN.",
                },
                {
                  text: "Po návratu do aplikace je platba zaplacená. V jejím detailu najdete maskované číslo karty, typ karty, autorizační kód, ID transakce a ID terminálu.",
                },
              ],
            },
            {
              kind: "paragraph",
              text: `Když banka kartu odmítne, aplikace napíše „${csText("paymentWait.cardPaid.error.declined")}“ Zkuste kartu znovu, nebo ať zákazník zaplatí jinak.`,
            },
          ],
        },
        {
          id: "spropitne-kartou",
          title: "Spropitné kartou",
          blocks: [
            {
              kind: "paragraph",
              text: "Máte-li zapnuté spropitné, zákazník si ho vybere ještě před platbou. Terminál dostane cenu a spropitné zvlášť a strhne je najednou. Spropitné jde později vrátit i samostatně. Víc v návodu [Spropitné](spropitne).",
            },
          ],
        },
        {
          id: "vraceni",
          title: "Storno a vrácení na kartu",
          blocks: [
            {
              kind: "paragraph",
              text: `Platbu kartou vrátíte v ${cs("nav.activity")} › ${cs("activity.tabs.sales")}: otevřete ji a klepněte na ${cs("paymentDetail.refunds.action")}. Způsob vybere aplikace sama:`,
            },
            {
              kind: "list",
              items: [
                "Storno: terminál zruší celou platbu a karta k tomu není potřeba. Použije se, když vracíte celou platbu i se spropitným, z platby se ještě nic nevracelo, jste na terminálu, kde platba proběhla, a od platby tam neproběhla uzávěrka spuštěná z aplikace.",
                "Vrácení na kartu: jindy pošle SwitchioPay peníze zpátky na kartu, kterou zákazník platil. Klidně jen část nebo jen spropitné. Dál postupujte podle pokynů na terminálu.",
              ],
            },
            {
              kind: "paragraph",
              text: `Když byla dávka uzavřená mimo aplikaci, terminál storno odmítne a uvidíte „${csText("refund.switchio.reversalDeclined.title")}“. Klepněte na ${cs("refund.switchio.reversalDeclined.confirm")}. Vracet smí zařízení s oprávněním ${cs("access.permission.refund")}. Víc v návodu [Vrácení peněz a zrušení platby](vraceni-penez).`,
            },
          ],
        },
        {
          id: "uzaverka",
          title: "Uzávěrka",
          blocks: [
            {
              kind: "paragraph",
              text: "Uzávěrka odešle platby kartou z terminálu k vypořádání. Dělejte ji každý den po skončení směny, na každém terminálu zvlášť. Každý terminál uzavírá jen svou dávku, a to přímo na sobě.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.payments")} › ${cs("settings.cardClosure.title")}. Položka se objeví po zapnutí plateb kartou.`,
                },
                {
                  text: `Klepněte na ${cs("settings.cardClosure.action")} a potvrďte. SwitchioPay uzavře dávku.`,
                },
                {
                  text: "Aplikace uloží souhrn uzávěrky: platby včetně spropitného, vrácené platby a úpravy plateb. Historii uzávěrek a přehled všech terminálů podniku uvidí každé zařízení.",
                },
              ],
            },
            {
              kind: "list",
              items: [
                `Uzávěrku smí udělat zařízení s oprávněním ${cs("access.permission.confirm")}, třeba vedoucí směny bez PINu majitele.`,
                "O uzávěrce spuštěné přímo ve SwitchioPay nebo provedené automaticky aplikace neví.",
                "Součty z uzávěrky aplikace zatím neporovnává se svými platbami.",
              ],
            },
          ],
        },
        {
          id: "bez-odpovedi",
          title: "Když aplikace nedostane odpověď",
          blocks: [
            {
              kind: "paragraph",
              text: "Někdy SwitchioPay nevrátí srozumitelný výsledek, třeba když spadne nebo ho ukončí Android. Aplikace pak platbu nepočítá jako zaplacenou ani jako odmítnutou: výsledek je neznámý a peníze z karty už mohly odejít.",
            },
            {
              kind: "list",
              items: [
                `Aplikace se SwitchioPay zeptá sama, hned a pak při návratu do aplikace. Zeptat se můžete i tlačítkem ${cs("paymentWait.cardPaid.check")}. Umí to jen zařízení, na kterém platba proběhla.`,
                "Když SwitchioPay platbu potvrdí, uloží se jako zaplacená. Když ne, zkontrolujte transakci přímo ve SwitchioPay.",
                `Znovu strhnout kartu jde až po potvrzení ${cs("paymentWait.cardPaid.retryUnresolved.confirm")}. Potvrzení chce i zrušení takové platby. Potvrďte, až když ve SwitchioPay ověříte, že platba neprošla.`,
                "Když Android aplikaci ukončí ve chvíli, kdy je na obrazovce SwitchioPay, výsledek se neztratí. Zpracuje se, jakmile aplikaci znovu otevřete.",
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `Ruční potvrzení: v nastavení platební karty můžete zapnout ${cs("settings.cardSwitchioAccount.manualConfirm.label")}. Na platební obrazovce pak přibude ${cs("paymentWait.cardManual.action")}. Hodí se, když SwitchioPay nejde otevřít nebo zákazník zaplatil na jiném terminálu. Potvrďte jen platbu, kterou terminál schválil. Takovou platbu z aplikace na kartu nevrátíte, vrátíte ji v hotovosti nebo mimo aplikaci.`,
            },
          ],
        },
        {
          id: "podrobny-navod",
          title: "Podrobný návod se snímky",
          blocks: [
            {
              kind: "paragraph",
              text: "Každý krok na terminálu se snímky obrazovky najdete na stránce [{siteHost}/terminal](/terminal): platbu, storno, vrácení na kartu, uzávěrku i nestandardní situace.",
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
                  question: "Musím mít smlouvu s Comgate?",
                  answer:
                    "Ano. Bez smlouvy a aktivovaného SwitchioPay kartu nepřijmete. Při sjednávání uveďte, že integraci zprostředkovává tým {appNameGen}.",
                },
                {
                  question: "Můžu si nechat svůj terminál?",
                  answer:
                    "Ano. Platby kartou nejsou podmínkou. Platby na svém terminálu přijímejte dál a {appName} používejte na ostatní způsoby placení.",
                },
                {
                  question: "Jde to ve webové verzi?",
                  answer:
                    "Ne. Kartu přijmete jen v aplikaci pro Android na terminálu nebo v telefonu se SwitchioPay.",
                },
                {
                  question: "Jde zaplatit kartou v demo účtu?",
                  answer: `Ne. „${csText("paymentWait.cardPaid.error.demo")}“`,
                },
                {
                  question: `Nevidím ${csText("settings.cardClosure.title")}.`,
                  answer:
                    "Položka se objeví až po zapnutí plateb kartou. A zařízení potřebuje oprávnění k potvrzování plateb.",
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Platby kartou",
      description:
        "Čo potrebujete, aby ste mohli prijímať karty: zmluvu s Comgate, terminál alebo telefón so SwitchioPay a zapnutie v aplikácii. A ako potom prebehne platba, vrátenie na kartu a uzávierka.",
      sections: [
        {
          id: "v-kostce",
          title: "V kocke",
          blocks: [
            {
              kind: "list",
              items: [
                "Karty prijímate cez Comgate. Uzavrite s ním zmluvu a povedzte mu, že integráciu sprostredkúva tím {appNameGen}.",
                "Platbu prijme platobný terminál NEXGO s aplikáciou SwitchioPay. Kartu prijme aj telefón s Androidom a SwitchioPay.",
                "Z každej platby kartou je poplatok 1 %. Terminál stojí 300 Kč mesačne, pri mesačnom obrate z kariet nad 100 000 Kč je zadarmo.",
                "Je to nepovinné. Svoj terminál si môžete nechať a {appName} používať na ostatné platby.",
                `Platby kartou zapnete v ${sk("nav.settings")} › ${sk("settings.payments")} › ${sk("settings.paymentAccounts.title")}. Fungujú len v aplikácii pre Android.`,
              ],
            },
          ],
        },
        {
          id: "co-potrebujete",
          title: "Čo budete potrebovať",
          blocks: [
            {
              kind: "list",
              items: [
                "Zmluvu o prijímaní kariet s Comgate.",
                "Platobný terminál NEXGO s aplikáciou SwitchioPay, alebo telefón s Androidom a aplikáciou SwitchioPay.",
                "Aplikáciu {appName} na tom zariadení, kde budete karty prijímať.",
              ],
            },
          ],
        },
        {
          id: "smlouva",
          title: "Zmluva s Comgate",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: "Uzavrite s Comgate zmluvu o prijímaní platieb kartou. Začnite na [www.comgate.cz](https://www.comgate.cz).",
                },
                {
                  text: "V zmluve nás uveďte ako subjekt, ktorý vám integráciu sprostredkúva: tím {appNameGen}.",
                },
                {
                  text: "Pripravte si zariadenie so SwitchioPay: terminál NEXGO, alebo telefón s Androidom. SwitchioPay musí byť aktivovaný, inak platbu sám odmietne.",
                },
                {
                  text: "Nainštalujte {appName}. Na terminál zo Switchio Store, do telefónu podľa návodu [Inštalácia](instalace).",
                },
                {
                  text: `Zapnite platby kartou v ${sk("nav.settings")} › ${sk("settings.payments")} › ${sk("settings.paymentAccounts.title")}. Postup je nižšie.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Neviete si rady so zmluvou alebo nastavením? [Napíšte nám](/sk#contact) a pomôžeme vám.",
            },
          ],
        },
        {
          id: "cena",
          title: "Koľko to stojí",
          blocks: [
            {
              kind: "list",
              items: [
                "Z každej platby kartou je poplatok 1 %.",
                "Terminál stojí 300 Kč mesačne. Pri mesačnom obrate z kariet nad 100 000 Kč je zadarmo.",
              ],
            },
            {
              kind: "paragraph",
              text: "Nič z toho nie je podmienkou. Ak už karty prijímate inak, nechajte si svoje riešenie a {appName} používajte popri ňom na hotovosť, prevody a ostatné spôsoby platenia.",
            },
          ],
        },
        {
          id: "zarizeni",
          title: "Terminál, alebo telefón",
          blocks: [
            {
              kind: "list",
              items: [
                "Platobný terminál NEXGO: {appName} na ňom beží vedľa aplikácie SwitchioPay. Nainštalujete ho zo Switchio Store. Potvrdenie o platbe kartou tlačí SwitchioPay podľa svojho nastavenia, doklad na NEXGO N92 vytlačí {appName} na [tlačiarni terminálu](tiskarna-uctenek).",
                "Evidujete tržby v EET? Certifikát na terminál [prenesiete QR kódom](nastaveni-eet#certifikat-z-pocitace) z počítača alebo telefónu.",
                "Telefón: kartu prijme aj telefón s Androidom, na ktorom je SwitchioPay.",
                "{appName} odovzdá SwitchioPay len sumu. S údajmi z karty vôbec nepracuje.",
                "SwitchioPay potrebuje na prijatie karty internet.",
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: `Platby kartou fungujú len v aplikácii pre Android. Webová verzia v prehliadači SwitchioPay spustiť nevie, pri platobnej karte v nastaveniach preto uvidíte ${sk("settings.paymentAccounts.status.nativeOnly")}.`,
            },
          ],
        },
        {
          id: "zapnuti",
          title: "Zapnutie platieb kartou",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.payments")} › ${sk("settings.paymentAccounts.title")}.`,
                },
                {
                  text: `Zapnite prepínač pri ${sk("settings.paymentAccounts.method.cardSwitchio")}. Keď na zariadení SwitchioPay chýba, napíše vám to: „${skText("settings.cardSwitchioAccount.notInstalledWarning")}“`,
                },
                {
                  text: `Ťuknutím na ${sk("settings.paymentAccounts.method.cardSwitchio")} otvoríte jej nastavenie. V ${sk("settings.cardSwitchioAccount.autoLaunch.title")} zvolíte, kedy sa SwitchioPay otvorí sám: ${sk("settings.cardSwitchioAccount.autoLaunch.select.title")} (predvolené), ${sk("settings.cardSwitchioAccount.autoLaunch.open.title")}, alebo ${sk("settings.cardSwitchioAccount.autoLaunch.button.title")}.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: "Zapnutie platí pre všetky zariadenia podniku. Keď podnik založíte na zariadení, kde už SwitchioPay je, má platby kartou zapnuté rovno.",
            },
            {
              kind: "note",
              tone: "tip",
              text: `Platobné metódy smie meniť zariadenie s oprávnením ${sk("access.permission.admin")}. Viac v návode [Viac zariadení, PIN a oprávnenia](vice-zarizeni).`,
            },
          ],
        },
        {
          id: "platba",
          title: "Platba kartou",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Zadajte sumu alebo otvorte účet a ťuknite na ${sk("home.pay")}.`,
                },
                {
                  text: `Na platobnej obrazovke vyberte ${sk("paymentWait.method.card")}. Podľa nastavenia sa SwitchioPay otvorí sám, alebo ťuknite na ${sk("paymentWait.cardPaid.action")}.`,
                },
                {
                  text: "Ďalej pokračuje SwitchioPay: zákazník priloží kartu, a keď o to terminál požiada, zadá PIN.",
                },
                {
                  text: "Po návrate do aplikácie je platba zaplatená. V jej detaile nájdete maskované číslo karty, typ karty, autorizačný kód, ID transakcie a ID terminálu.",
                },
              ],
            },
            {
              kind: "paragraph",
              text: `Keď banka kartu odmietne, aplikácia napíše „${skText("paymentWait.cardPaid.error.declined")}“ Skúste kartu znova, alebo nech zákazník zaplatí inak.`,
            },
          ],
        },
        {
          id: "spropitne-kartou",
          title: "Prepitné kartou",
          blocks: [
            {
              kind: "paragraph",
              text: "Ak máte zapnuté prepitné, zákazník si ho vyberie ešte pred platbou. Terminál dostane cenu a prepitné zvlášť a strhne ich naraz. Prepitné ide neskôr vrátiť aj samostatne. Viac v návode [Prepitné](spropitne).",
            },
          ],
        },
        {
          id: "vraceni",
          title: "Storno a vrátenie na kartu",
          blocks: [
            {
              kind: "paragraph",
              text: `Platbu kartou vrátite v ${sk("nav.activity")} › ${sk("activity.tabs.sales")}: otvorte ju a ťuknite na ${sk("paymentDetail.refunds.action")}. Spôsob vyberie aplikácia sama:`,
            },
            {
              kind: "list",
              items: [
                "Storno: terminál zruší celú platbu a karta na to nie je potrebná. Použije sa, keď vraciate celú platbu aj s prepitným, z platby sa ešte nič nevracalo, ste na termináli, kde platba prebehla, a od platby tam neprebehla uzávierka spustená z aplikácie.",
                "Vrátenie na kartu: inokedy pošle SwitchioPay peniaze späť na kartu, ktorou zákazník platil. Pokojne len časť alebo len prepitné. Ďalej postupujte podľa pokynov na termináli.",
              ],
            },
            {
              kind: "paragraph",
              text: `Keď bola dávka uzavretá mimo aplikácie, terminál storno odmietne a uvidíte „${skText("refund.switchio.reversalDeclined.title")}“. Ťuknite na ${sk("refund.switchio.reversalDeclined.confirm")}. Vracať smie zariadenie s oprávnením ${sk("access.permission.refund")}. Viac v návode [Vrátenie peňazí a zrušenie platby](vraceni-penez).`,
            },
          ],
        },
        {
          id: "uzaverka",
          title: "Uzávierka",
          blocks: [
            {
              kind: "paragraph",
              text: "Uzávierka odošle platby kartou z terminálu na vyrovnanie. Robte ju každý deň po skončení zmeny, na každom termináli zvlášť. Každý terminál uzatvára len svoju dávku, a to priamo na sebe.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.payments")} › ${sk("settings.cardClosure.title")}. Položka sa objaví po zapnutí platieb kartou.`,
                },
                {
                  text: `Ťuknite na ${sk("settings.cardClosure.action")} a potvrďte. SwitchioPay uzavrie dávku.`,
                },
                {
                  text: "Aplikácia uloží súhrn uzávierky: platby vrátane prepitného, vrátené platby a úpravy platieb. Históriu uzávierok a prehľad všetkých terminálov podniku uvidí každé zariadenie.",
                },
              ],
            },
            {
              kind: "list",
              items: [
                `Uzávierku smie urobiť zariadenie s oprávnením ${sk("access.permission.confirm")}, napríklad vedúci zmeny bez PINu majiteľa.`,
                "O uzávierke spustenej priamo v SwitchioPay alebo vykonanej automaticky aplikácia nevie.",
                "Súčty z uzávierky aplikácia zatiaľ neporovnáva so svojimi platbami.",
              ],
            },
          ],
        },
        {
          id: "bez-odpovedi",
          title: "Keď aplikácia nedostane odpoveď",
          blocks: [
            {
              kind: "paragraph",
              text: "Niekedy SwitchioPay nevráti zrozumiteľný výsledok, napríklad keď spadne alebo ho ukončí Android. Aplikácia potom platbu nepočíta ako zaplatenú ani ako odmietnutú: výsledok je neznámy a peniaze z karty už mohli odísť.",
            },
            {
              kind: "list",
              items: [
                `Aplikácia sa SwitchioPay opýta sama, hneď a potom pri návrate do aplikácie. Opýtať sa môžete aj tlačidlom ${sk("paymentWait.cardPaid.check")}. Vie to len zariadenie, na ktorom platba prebehla.`,
                "Keď SwitchioPay platbu potvrdí, uloží sa ako zaplatená. Keď nie, skontrolujte transakciu priamo v SwitchioPay.",
                `Znova strhnúť kartu ide až po potvrdení ${sk("paymentWait.cardPaid.retryUnresolved.confirm")}. Potvrdenie chce aj zrušenie takej platby. Potvrďte, až keď v SwitchioPay overíte, že platba neprešla.`,
                "Keď Android aplikáciu ukončí vo chvíli, keď je na obrazovke SwitchioPay, výsledok sa nestratí. Spracuje sa, hneď ako aplikáciu znova otvoríte.",
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `Ručné potvrdenie: v nastavení platobnej karty môžete zapnúť ${sk("settings.cardSwitchioAccount.manualConfirm.label")}. Na platobnej obrazovke potom pribudne ${sk("paymentWait.cardManual.action")}. Hodí sa, keď SwitchioPay nejde otvoriť alebo zákazník zaplatil na inom termináli. Potvrďte len platbu, ktorú terminál schválil. Takú platbu z aplikácie na kartu nevrátite, vrátite ju v hotovosti alebo mimo aplikácie.`,
            },
          ],
        },
        {
          id: "podrobny-navod",
          title: "Podrobný návod so snímkami",
          blocks: [
            {
              kind: "paragraph",
              text: "Každý krok na termináli so snímkami obrazovky nájdete na stránke [{siteHost}/sk/terminal](/sk/terminal): platbu, storno, vrátenie na kartu, uzávierku aj neštandardné situácie.",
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
                  question: "Musím mať zmluvu s Comgate?",
                  answer:
                    "Áno. Bez zmluvy a aktivovaného SwitchioPay kartu neprijmete. Pri dojednávaní uveďte, že integráciu sprostredkúva tím {appNameGen}.",
                },
                {
                  question: "Môžem si nechať svoj terminál?",
                  answer:
                    "Áno. Platby kartou nie sú podmienkou. Platby na svojom termináli prijímajte ďalej a {appName} používajte na ostatné spôsoby platenia.",
                },
                {
                  question: "Ide to vo webovej verzii?",
                  answer:
                    "Nie. Kartu prijmete len v aplikácii pre Android na termináli alebo v telefóne so SwitchioPay.",
                },
                {
                  question: "Dá sa zaplatiť kartou v demo účte?",
                  answer: `Nie. „${skText("paymentWait.cardPaid.error.demo")}“`,
                },
                {
                  question: `Nevidím ${skText("settings.cardClosure.title")}.`,
                  answer:
                    "Položka sa objaví až po zapnutí platieb kartou. A zariadenie potrebuje oprávnenie na potvrdzovanie platieb.",
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Card payments",
      description:
        "What you need to take cards: a contract with Comgate, a terminal or phone with SwitchioPay, and switching it on in the app. Then how a payment, a refund to the card and the closure work.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                "You take cards through Comgate. Sign a contract with Comgate and tell them the integration is provided by the {appName} team.",
                "A NEXGO payment terminal with the SwitchioPay app takes the payment. An Android phone with SwitchioPay takes cards too.",
                "Each card payment carries a 1% fee. The terminal costs CZK 300 a month, free when your card sales are over CZK 100,000 a month.",
                "It is optional. Keep your own terminal and use {appName} for the other payments.",
                `You switch card payments on in ${en("nav.settings")} › ${en("settings.payments")} › ${en("settings.paymentAccounts.title")}. They work only in the Android app.`,
              ],
            },
          ],
        },
        {
          id: "co-potrebujete",
          title: "What you need",
          blocks: [
            {
              kind: "list",
              items: [
                "A card acceptance contract with Comgate.",
                "A NEXGO payment terminal with the SwitchioPay app, or an Android phone with the SwitchioPay app.",
                "The {appName} app on the device that takes the cards.",
              ],
            },
          ],
        },
        {
          id: "smlouva",
          title: "The contract with Comgate",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: "Sign a contract with Comgate to take card payments. Start at [www.comgate.cz](https://www.comgate.cz).",
                },
                {
                  text: "In the contract, name us as the party providing your integration: the {appName} team.",
                },
                {
                  text: "Get a device with SwitchioPay ready: a NEXGO terminal or an Android phone. SwitchioPay has to be activated, or it refuses the payment itself.",
                },
                {
                  text: "Install {appName}. On the terminal from the Switchio Store, on a phone as in [Installation](instalace).",
                },
                {
                  text: `Switch card payments on in ${en("nav.settings")} › ${en("settings.payments")} › ${en("settings.paymentAccounts.title")}. The steps are below.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Stuck with the contract or the setup? [Write to us](/en#contact) and we will help.",
            },
          ],
        },
        {
          id: "cena",
          title: "What it costs",
          blocks: [
            {
              kind: "list",
              items: [
                "Each card payment carries a 1% fee.",
                "The terminal costs CZK 300 a month. It is free when your card sales are over CZK 100,000 a month.",
              ],
            },
            {
              kind: "paragraph",
              text: "None of this is required. If you already take cards another way, keep your setup and use {appName} next to it for cash, transfers and every other way of paying.",
            },
          ],
        },
        {
          id: "zarizeni",
          title: "A terminal or a phone",
          blocks: [
            {
              kind: "list",
              items: [
                "A NEXGO payment terminal: {appName} runs on it next to the SwitchioPay app. You install it from the Switchio Store. SwitchioPay prints the card slip, as it is set up; on a NEXGO N92, {appName} prints the document on the [terminal's printer](tiskarna-uctenek).",
                "Reporting sales to EET? The certificate [gets to the terminal by a QR code](nastaveni-eet#certifikat-z-pocitace) from a computer or a phone.",
                "A phone: an Android phone with SwitchioPay takes cards too.",
                "{appName} hands SwitchioPay only the amount. It never touches the card's details.",
                "SwitchioPay needs the internet to take a card.",
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: `Card payments work only in the Android app. The web version in a browser cannot open SwitchioPay, so the payment card in settings shows ${en("settings.paymentAccounts.status.nativeOnly")}.`,
            },
          ],
        },
        {
          id: "zapnuti",
          title: "Switching card payments on",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.payments")} › ${en("settings.paymentAccounts.title")}.`,
                },
                {
                  text: `Turn on the switch by ${en("settings.paymentAccounts.method.cardSwitchio")}. When the device has no SwitchioPay, it tells you: “${enText("settings.cardSwitchioAccount.notInstalledWarning")}”`,
                },
                {
                  text: `Tap ${en("settings.paymentAccounts.method.cardSwitchio")} to open its settings. Under ${en("settings.cardSwitchioAccount.autoLaunch.title")} choose when SwitchioPay opens by itself: ${en("settings.cardSwitchioAccount.autoLaunch.select.title")} (the default), ${en("settings.cardSwitchioAccount.autoLaunch.open.title")}, or ${en("settings.cardSwitchioAccount.autoLaunch.button.title")}.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: "It applies to every device of the business. A business set up on a device that already has SwitchioPay starts with card payments on.",
            },
            {
              kind: "note",
              tone: "tip",
              text: `A device needs the ${en("access.permission.admin")} permission to change payment methods. More in [Several devices, PIN and permissions](vice-zarizeni).`,
            },
          ],
        },
        {
          id: "platba",
          title: "A card payment",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Type the amount or open a bill and tap ${en("home.pay")}.`,
                },
                {
                  text: `On the payment screen pick ${en("paymentWait.method.card")}. Depending on the settings, SwitchioPay opens by itself, or tap ${en("paymentWait.cardPaid.action")}.`,
                },
                {
                  text: "SwitchioPay takes over: the customer taps the card and, if the terminal asks, enters the PIN.",
                },
                {
                  text: "Back in the app, the payment is paid. Its detail shows the masked card number, the card type, the authorization code, the transaction ID and the terminal ID.",
                },
              ],
            },
            {
              kind: "paragraph",
              text: `When the bank declines the card, the app says “${enText("paymentWait.cardPaid.error.declined")}” Try the card again, or let the customer pay another way.`,
            },
          ],
        },
        {
          id: "spropitne-kartou",
          title: "Tips by card",
          blocks: [
            {
              kind: "paragraph",
              text: "With tips on, the customer picks one before paying. The terminal gets the price and the tip separately and charges them together. The tip can later be refunded on its own. More in [Tips](spropitne).",
            },
          ],
        },
        {
          id: "vraceni",
          title: "Reversal and refund to the card",
          blocks: [
            {
              kind: "paragraph",
              text: `You refund a card payment in ${en("nav.activity")} › ${en("activity.tabs.sales")}: open it and tap ${en("paymentDetail.refunds.action")}. The app picks the way itself:`,
            },
            {
              kind: "list",
              items: [
                "Reversal: the terminal cancels the whole payment, and no card is needed. It is used when you refund the whole payment including the tip, nothing has been refunded from it yet, you are on the terminal that took it, and no closure run from the app has happened there since.",
                "Refund to the card: otherwise SwitchioPay sends the money back to the card the customer paid with. Part of it or just the tip is fine too. Then follow the terminal's instructions.",
              ],
            },
            {
              kind: "paragraph",
              text: `When the batch was closed outside the app, the terminal declines the reversal and you see “${enText("refund.switchio.reversalDeclined.title")}”. Tap ${en("refund.switchio.reversalDeclined.confirm")}. A device needs the ${en("access.permission.refund")} permission to refund. More in [Refunds and cancelling a payment](vraceni-penez).`,
            },
          ],
        },
        {
          id: "uzaverka",
          title: "The closure",
          blocks: [
            {
              kind: "paragraph",
              text: "A closure sends the terminal's card payments for settlement. Run one every day at the end of the shift, on each terminal separately. Each terminal closes only its own batch, on itself.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.payments")} › ${en("settings.cardClosure.title")}. It appears once card payments are on.`,
                },
                {
                  text: `Tap ${en("settings.cardClosure.action")} and confirm. SwitchioPay closes the batch.`,
                },
                {
                  text: "The app keeps the closure's summary: payments including tips, refunded payments and payment adjustments. Every device sees the closure history and an overview of all the business's terminals.",
                },
              ],
            },
            {
              kind: "list",
              items: [
                `A device with the ${en("access.permission.confirm")} permission can run it, a shift lead for example, without the owner's PIN.`,
                "The app does not know about a closure run directly in SwitchioPay or done automatically.",
                "The app does not yet compare the closure's totals with its own payments.",
              ],
            },
          ],
        },
        {
          id: "bez-odpovedi",
          title: "When the app gets no answer",
          blocks: [
            {
              kind: "paragraph",
              text: "Sometimes SwitchioPay returns no clear result, for example when it crashes or Android closes it. The app then counts the payment as neither paid nor declined: the outcome is unknown, and the card may already have been charged.",
            },
            {
              kind: "list",
              items: [
                `The app asks SwitchioPay by itself, right away and again when you come back to the app. You can also ask with ${en("paymentWait.cardPaid.check")}. Only the device that took the payment can ask.`,
                "When SwitchioPay confirms the payment, it is recorded as paid. When it does not, check the transaction directly in SwitchioPay.",
                `Charging the card again takes a confirmation, ${en("paymentWait.cardPaid.retryUnresolved.confirm")}. Cancelling such a payment asks for one too. Confirm only once you have checked in SwitchioPay that the payment did not go through.`,
                "When Android closes the app while SwitchioPay is on screen, the result is not lost. It is processed as soon as you open the app again.",
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `Confirming by hand: in the payment card's settings you can turn on ${en("settings.cardSwitchioAccount.manualConfirm.label")}. The payment screen then offers ${en("paymentWait.cardManual.action")}. It helps when SwitchioPay will not open or the customer paid on another terminal. Confirm only a payment the terminal approved. Such a payment cannot be refunded to the card from the app: refund it in cash or outside the app.`,
            },
          ],
        },
        {
          id: "podrobny-navod",
          title: "Step by step with screenshots",
          blocks: [
            {
              kind: "paragraph",
              text: "Every step on the terminal, with screenshots, is on [{siteHost}/en/terminal](/en/terminal): the payment, the reversal, the refund to the card, the closure and the unusual situations.",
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
                  question: "Do I need a contract with Comgate?",
                  answer:
                    "Yes. Without a contract and an activated SwitchioPay you cannot take cards. When you arrange it, say the integration is provided by the {appName} team.",
                },
                {
                  question: "Can I keep my own terminal?",
                  answer:
                    "Yes. Card payments are not required. Keep taking cards on your terminal and use {appName} for every other way of paying.",
                },
                {
                  question: "Does it work in the web version?",
                  answer:
                    "No. You take cards only in the Android app, on a terminal or a phone with SwitchioPay.",
                },
                {
                  question: "Can a demo account take a card?",
                  answer: `No. “${enText("paymentWait.cardPaid.error.demo")}”`,
                },
                {
                  question: `I don't see ${enText("settings.cardClosure.title")}.`,
                  answer:
                    "It appears only once card payments are on. And the device needs the permission to confirm payments.",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
