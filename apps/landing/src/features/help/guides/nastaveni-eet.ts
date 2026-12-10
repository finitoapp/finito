import { appLabels, appTexts, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")
const csText = appTexts("cs")
const skText = appTexts("sk")
const enText = appTexts("en")

/**
 * EET 2.0 from the app's wizard: the portal, the establishment, the cash
 * register certificate and the check before going live.
 */
export const nastaveniEet: HelpGuide = {
  category: "eet",
  updated: "2026-12-09",
  related: ["zaloha-uctu"],
  content: {
    cs: {
      title: "Nastavení EET",
      description:
        "Jak v aplikaci {appName} zapnout evidenci tržeb EET 2.0: evidenční jednotka a pokladní certifikát z portálu MOJE daně, kontrola u finanční správy a co se pak s tržbami děje.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                `Otevřete ${cs("nav.settings")} › ${cs("settings.eet.title")}: průvodce vás provede pěti kroky.`,
                "Na portálu MOJE daně aktivujete evidenci, založíte evidenční jednotku a stáhnete pokladní certifikát. Certifikát je zdarma a platí rok.",
                "Aplikace pošle zkušební zprávu a pak evidenci zapnete jedním tlačítkem.",
                "Každá platba přijatá po zapnutí se eviduje sama na pozadí a pokladna kvůli EET nikdy nečeká.",
              ],
            },
          ],
        },
        {
          id: "co-budete-potrebovat",
          title: "Co budete potřebovat",
          blocks: [
            {
              kind: "list",
              items: [
                "Přihlášení do MOJE daně: bankovní identitu, eObčanku, Mobilní klíč nebo datovou schránku.",
                "Asi 10 minut. Kdo se na portál přihlašuje poprvé, čeká na aktivaci až 48 hodin.",
                "Telefon nebo počítač pro portál a e-mail pro upozornění na konec platnosti certifikátu.",
                "PIN vlastníka, pokud máte zamykání zapnuté.",
              ],
            },
          ],
        },
        {
          id: "postup",
          title: "Postup",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.eet.title")}. Průvodce začne otázkou ${cs("settings.eet.setup.intro.title")}, kde shrne, koho se evidence týká. Klepněte na ${cs("settings.eet.setup.intro.start")}.`,
                  shot: {
                    name: "eet-intro",
                    alt: "Úvod průvodce EET s otázkou Musím evidovat?",
                  },
                },
                {
                  text: `Přihlaste se do MOJE daně. Tlačítko ${cs("settings.eet.setup.portal.open")} na kartě portálu otevře mojedane.gov.cz. Vidíte-li tlačítko AKTIVOVAT, vaše daňová schránka ještě není aktivní: klikněte na něj a do průvodce se vraťte, až bude aktivace hotová. Pak klepněte na ${cs("settings.eet.setup.done")}.`,
                },
                {
                  text: `Zapněte na portálu evidenci tržeb. Na úvodní stránce klikněte na AKTIVOVAT EET, v okně to potvrďte znovu a poučení zavřete tlačítkem ROZUMÍM. Tlačítko nevidíte? Aktivaci jste možná odložili, najdete ji na záložce EVIDENCE TRŽEB.`,
                },
                {
                  text: `Založte evidenční jednotku. Na záložce EVIDENCE TRŽEB klikněte na NOVÁ EVIDENČNÍ JEDNOTKA, zvolte Pevná provozovna pro kavárnu nebo obchod, či Mobilní provozovna pro stánek, vyberte činnost a adresu a klikněte na DOKONČIT A PŘIDAT. Číslo, které jednotka dostane, zadejte do ${cs("settings.eet.establishment.label")} a klepněte na ${cs("settings.eet.setup.unit.save")}.`,
                },
                {
                  text: `Vytvořte pokladní certifikát. Na záložce EVIDENCE TRŽEB otevřete POKLADNÍ CERTIFIKÁTY a klikněte na VYTVOŘIT NOVÝ POKLADNÍ CERTIFIKÁT. Vyplňte e-mail pro upozornění, do Označení certifikátu vložte text, který nabídne aplikace, klikněte na VYTVOŘIT CERTIFIKÁT a asi po 30 vteřinách na ZOBRAZIT HESLO A STÁHNOUT CERTIFIKÁT. Heslo zkopírujte ikonou vedle něj.`,
                  shot: {
                    name: "eet-certificate",
                    alt: "Krok průvodce s vytvořením pokladního certifikátu",
                  },
                },
                {
                  text: `Nahrajte certifikát do aplikace. Stáhli jste ho na zařízení, kde aplikaci máte? Zvolte ${cs("settings.eet.setup.certificate.where.thisDevice.title")}, vyberte stažený soubor, vložte heslo a klepněte na ${cs("settings.eet.setup.phone.upload")}. Aplikace ukáže DIČ z certifikátu: je-li vaše, klepněte na ${cs("settings.eet.setup.result.continue")}. Certifikát stažený jinde, třeba v počítači, pošlete do aplikace, jak popisuje část Certifikát z jiného zařízení.`,
                },
                {
                  text: `Zkontrolujte a zapněte evidenci. Aplikace pošle finanční správě zkušební zprávu, která se do tržeb nepočítá, a ukáže „${csText("settings.eet.setup.enable.verify.ok")}“ Pod ${cs("settings.eet.tip.label")} zvolte podnik, nebo zaměstnance, a klepněte na ${cs("settings.eet.setup.enable.action")}.`,
                  shot: {
                    name: "eet-enable",
                    alt: "Poslední krok průvodce s prošlou zkušební zprávou a tlačítkem Zapnout evidenci tržeb",
                  },
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "E-mail pro upozornění na portálu později doplnit nejde. Přijde na něj připomínka, než certifikát vyprší.",
            },
          ],
        },
        {
          id: "certifikat-z-pocitace",
          title: "Certifikát z jiného zařízení",
          blocks: [
            {
              kind: "paragraph",
              text: `Stáhli jste certifikát jinde, než máte aplikaci, třeba v počítači? V kroku s certifikátem zvolte ${cs("settings.eet.setup.certificate.where.otherDevice.title")}. Na zařízení s certifikátem otevřete [{siteHost}/eet](/eet), přetáhněte na stránku stažený soubor a vložte heslo. Stránka ukáže QR kód: v aplikaci klepněte na ${cs("settings.eet.setup.computer.scan")} a naskenujte ho. Aplikace pak ukáže šestimístný kód, který opíšete na stránce.`,
            },
            {
              kind: "paragraph",
              text: "Certifikát putuje šifrovaně rovnou do aplikace a druhé zařízení se k vašemu účtu nepřipojí. Na portálu můžete stažení také odložit tlačítkem VYŘÍDÍM POZDĚJI a certifikát si stáhnout až na zařízení s aplikací: na portálu počká 30 dní.",
            },
          ],
        },
        {
          id: "nanecisto",
          title: "Vyzkoušení nanečisto",
          blocks: [
            {
              kind: "paragraph",
              text: `Na úvodu průvodce klepněte na ${cs("settings.eet.setup.intro.trial")}. Aplikace použije oficiální testovací certifikát finanční správy a tržby posílá jen do jejího testovacího prostředí, takže se nic neeviduje. Dokud zkoušíte, ukazuje pokladna nahoře ${cs("eet.sandbox.banner")}.`,
            },
            {
              kind: "paragraph",
              text: `Naostro přejdete v ${cs("nav.settings")} › ${cs("settings.eet.title")} tlačítkem ${cs("settings.eet.overview.sandbox.goLive")}, které spustí průvodce. Tržby z testovacího prostředí se finanční správě nikdy neodešlou.`,
            },
          ],
        },
        {
          id: "po-zapnuti",
          title: "Co se děje po zapnutí",
          blocks: [
            {
              kind: "list",
              items: [
                "Eviduje se každá platba v korunách přijatá po zapnutí: hotovost, karta, QR platba i bitcoin.",
                "Tržbu posílá na pozadí zařízení, které peníze přijalo. Platba zůstane zaplacená, i když je EET zrovna nedostupná, a aplikace to zkouší znovu sama, dokud tržbu nepotvrdí.",
                "Každé zařízení je samostatná pokladna. Když zařízení, které platbu přijalo, tržbu do 10 minut neodešle, převezme to jiné zařízení účtu.",
                `Stav tržby najdete v detailu platby na kartě ${cs("paymentDetail.eet.title")}: ${cs("eet.status.confirmed")} i s kódem POK, nebo ${cs("eet.status.pending")}. Tržby, které EET zatím nepotvrdila, ukazuje ${cs("settings.eet.unconfirmed.title")} v nastavení EET.`,
                "Vrácené peníze se odešlou jako záporná tržba, jakmile EET potvrdí tu původní.",
                `Certifikát platí rok. Tři týdny předem vám aplikace připomene obnovu; nový nahrajete tlačítkem ${cs("settings.eet.overview.replaceCertificate")}.`,
              ],
            },
          ],
        },
        {
          id: "kdyz-neco-nejde",
          title: "Když něco nejde",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: `„${csText("settings.eet.setup.phone.wrongPassword")}“`,
                  answer:
                    "Heslo se kopíruje ikonou vedle něj na portálu. Zkopírujte ho znovu a vložte celé.",
                },
                {
                  question: `„${csText("settings.eet.certificate.error.unreadable")}“`,
                  answer:
                    "Vyberte soubor .p12, který portál stáhl u pokladního certifikátu.",
                },
                {
                  question: `„${csText("settings.eet.setup.enable.verify.warning.eic")}“`,
                  answer:
                    "Stáhli jste certifikát jiného podnikatele. Na portálu vytvořte certifikát pro své DIČ.",
                },
                {
                  question: `„${csText("settings.eet.setup.enable.verify.warning.clock")}“`,
                  answer:
                    "EET kontroluje čas tržby. Zapněte v telefonu automatické datum a čas a ověřte to znovu.",
                },
                {
                  question: `Tržba má stav ${cs("eet.status.rejected")}`,
                  answer: `Odmítnutou tržbu aplikace sama znovu neposílá. Opravte, co EET v detailu platby hlásí, třeba certifikát nebo číslo jednotky, a klepněte na ${cs("paymentDetail.eet.retry")}.`,
                },
                {
                  question: `„${csText("paymentDetail.eet.overdue")}“`,
                  answer:
                    "Tržba se nepodařila odeslat do 48 hodin. Aplikace ji dál zkouší sama; zkontrolujte, že má některé zařízení účtu internet.",
                },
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
                  question: "Musím evidovat?",
                  answer:
                    "Od 1. 1. 2027 se evidují platby přijaté osobně nebo v provozovně. Termíny, výjimky a EET OFF shrnuje stránka [Co přináší EET 2.0](/eet-2-0).",
                },
                {
                  question: "Kolik to stojí?",
                  answer:
                    "Nic. Evidence v aplikaci je zdarma a pokladní certifikát od finanční správy také.",
                },
                {
                  question: "Mám víc provozoven. Jak postupovat?",
                  answer:
                    "Jeden účet eviduje do jedné evidenční jednotky. Pro každou další provozovnu založte nový účet, certifikát můžete použít stejný.",
                },
                {
                  question: "Eviduje se spropitné?",
                  answer: `Ve výchozím nastavení patří podniku a eviduje se s platbou. Když patří zaměstnancům, nastavte to u ${cs("settings.eet.tip.label")} a aplikace ho do tržby nezapočítá.`,
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Nastavenie EET",
      description:
        "Ako v aplikácii {appName} zapnúť českú evidenciu tržieb EET 2.0: evidenčná jednotka a pokladničný certifikát z portálu MOJE daně, kontrola na finančnej správe a čo sa potom s tržbami deje.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                `Otvorte ${sk("nav.settings")} › ${sk("settings.eet.title")}: sprievodca vás prevedie piatimi krokmi.`,
                "Na portáli MOJE daně aktivujete evidenciu, založíte evidenčnú jednotku a stiahnete pokladničný certifikát. Certifikát je zadarmo a platí rok.",
                "Aplikácia pošle skúšobnú správu a potom evidenciu zapnete jedným tlačidlom.",
                "Každá platba prijatá po zapnutí sa eviduje sama na pozadí a pokladnica kvôli EET nikdy nečaká.",
              ],
            },
          ],
        },
        {
          id: "co-budete-potrebovat",
          title: "Čo budete potrebovať",
          blocks: [
            {
              kind: "list",
              items: [
                "Prihlásenie do MOJE daně: bankovú identitu, eObčanku, Mobilní klíč alebo dátovú schránku.",
                "Asi 10 minút. Kto sa na portál prihlasuje prvýkrát, čaká na aktiváciu až 48 hodín.",
                "Telefón alebo počítač pre portál a e-mail pre upozornenie na koniec platnosti certifikátu.",
                "PIN vlastníka, ak máte zamykanie zapnuté.",
              ],
            },
          ],
        },
        {
          id: "postup",
          title: "Postup",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.eet.title")}. Sprievodca začne otázkou ${sk("settings.eet.setup.intro.title")}, kde zhrnie, koho sa evidencia týka. Ťuknite na ${sk("settings.eet.setup.intro.start")}.`,
                  shot: {
                    name: "eet-intro",
                    alt: "Úvod sprievodcu EET s otázkou Musím evidovať?",
                  },
                },
                {
                  text: `Prihláste sa do MOJE daně. Tlačidlo ${sk("settings.eet.setup.portal.open")} na karte portálu otvorí mojedane.gov.cz. Ak vidíte tlačidlo AKTIVOVAT, vaša daňová schránka ešte nie je aktívna: kliknite naň a do sprievodcu sa vráťte, keď bude aktivácia hotová. Potom ťuknite na ${sk("settings.eet.setup.done")}.`,
                },
                {
                  text: `Zapnite na portáli evidenciu tržieb. Na úvodnej stránke kliknite na AKTIVOVAT EET, v okne to znova potvrďte a poučenie zatvorte tlačidlom ROZUMÍM. Tlačidlo nevidíte? Aktiváciu ste možno odložili, nájdete ju na záložke EVIDENCE TRŽEB.`,
                },
                {
                  text: `Založte evidenčnú jednotku. Na záložke EVIDENCE TRŽEB kliknite na NOVÁ EVIDENČNÍ JEDNOTKA, zvoľte Pevná provozovna pre kaviareň alebo obchod, či Mobilní provozovna pre stánok, vyberte činnosť a adresu a kliknite na DOKONČIT A PŘIDAT. Číslo, ktoré jednotka dostane, zadajte do ${sk("settings.eet.establishment.label")} a ťuknite na ${sk("settings.eet.setup.unit.save")}.`,
                },
                {
                  text: `Vytvorte pokladničný certifikát. Na záložke EVIDENCE TRŽEB otvorte POKLADNÍ CERTIFIKÁTY a kliknite na VYTVOŘIT NOVÝ POKLADNÍ CERTIFIKÁT. Vyplňte e-mail pre upozornenia, do Označení certifikátu vložte text, ktorý ponúkne aplikácia, kliknite na VYTVOŘIT CERTIFIKÁT a asi po 30 sekundách na ZOBRAZIT HESLO A STÁHNOUT CERTIFIKÁT. Heslo skopírujte ikonou vedľa neho.`,
                  shot: {
                    name: "eet-certificate",
                    alt: "Krok sprievodcu s vytvorením pokladničného certifikátu",
                  },
                },
                {
                  text: `Nahrajte certifikát do aplikácie. Stiahli ste ho na zariadenie, kde aplikáciu máte? Zvoľte ${sk("settings.eet.setup.certificate.where.thisDevice.title")}, vyberte stiahnutý súbor, vložte heslo a ťuknite na ${sk("settings.eet.setup.phone.upload")}. Aplikácia ukáže DIČ z certifikátu: ak je vaše, ťuknite na ${sk("settings.eet.setup.result.continue")}. Certifikát stiahnutý inde, napríklad v počítači, pošlite do aplikácie, ako popisuje časť Certifikát z iného zariadenia.`,
                },
                {
                  text: `Skontrolujte a zapnite evidenciu. Aplikácia pošle finančnej správe skúšobnú správu, ktorá sa do tržieb nepočíta, a ukáže „${skText("settings.eet.setup.enable.verify.ok")}“ Pod ${sk("settings.eet.tip.label")} zvoľte podnik alebo zamestnancov a ťuknite na ${sk("settings.eet.setup.enable.action")}.`,
                  shot: {
                    name: "eet-enable",
                    alt: "Posledný krok sprievodcu s prešlou skúšobnou správou a tlačidlom Zapnúť evidenciu tržieb",
                  },
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "E-mail pre upozornenia na portáli neskôr doplniť nejde. Príde naň pripomienka, než certifikát vyprší.",
            },
          ],
        },
        {
          id: "certifikat-z-pocitace",
          title: "Certifikát z iného zariadenia",
          blocks: [
            {
              kind: "paragraph",
              text: `Stiahli ste certifikát inde, než máte aplikáciu, napríklad v počítači? V kroku s certifikátom zvoľte ${sk("settings.eet.setup.certificate.where.otherDevice.title")}. Na zariadení s certifikátom otvorte [{siteHost}/sk/eet](/sk/eet), pretiahnite na stránku stiahnutý súbor a vložte heslo. Stránka ukáže QR kód: v aplikácii ťuknite na ${sk("settings.eet.setup.computer.scan")} a naskenujte ho. Aplikácia potom ukáže šesťmiestny kód, ktorý opíšete na stránke.`,
            },
            {
              kind: "paragraph",
              text: "Certifikát putuje šifrovane rovno do aplikácie a druhé zariadenie sa k vášmu účtu nepripojí. Na portáli môžete stiahnutie aj odložiť tlačidlom VYŘÍDÍM POZDĚJI a certifikát si stiahnuť až na zariadení s aplikáciou: na portáli počká 30 dní.",
            },
          ],
        },
        {
          id: "nanecisto",
          title: "Vyskúšanie nanečisto",
          blocks: [
            {
              kind: "paragraph",
              text: `Na úvode sprievodcu ťuknite na ${sk("settings.eet.setup.intro.trial")}. Aplikácia použije oficiálny testovací certifikát finančnej správy a tržby posiela len do jej testovacieho prostredia, takže sa nič neeviduje. Kým skúšate, ukazuje pokladnica hore ${sk("eet.sandbox.banner")}.`,
            },
            {
              kind: "paragraph",
              text: `Naostro prejdete v ${sk("nav.settings")} › ${sk("settings.eet.title")} tlačidlom ${sk("settings.eet.overview.sandbox.goLive")}, ktoré spustí sprievodcu. Tržby z testovacieho prostredia sa finančnej správe nikdy neodošlú.`,
            },
          ],
        },
        {
          id: "po-zapnuti",
          title: "Čo sa deje po zapnutí",
          blocks: [
            {
              kind: "list",
              items: [
                "Eviduje sa každá platba v českých korunách prijatá po zapnutí: hotovosť, karta, QR platba aj bitcoin.",
                "Tržbu posiela na pozadí zariadenie, ktoré peniaze prijalo. Platba zostane zaplatená, aj keď je EET práve nedostupná, a aplikácia to skúša znova sama, kým tržbu nepotvrdí.",
                "Každé zariadenie je samostatná pokladnica. Keď zariadenie, ktoré platbu prijalo, tržbu do 10 minút neodošle, prevezme to iné zariadenie účtu.",
                `Stav tržby nájdete v detaile platby na karte ${sk("paymentDetail.eet.title")}: ${sk("eet.status.confirmed")} aj s kódom POK, alebo ${sk("eet.status.pending")}. Tržby, ktoré EET zatiaľ nepotvrdila, ukazuje ${sk("settings.eet.unconfirmed.title")} v nastaveniach EET.`,
                "Vrátené peniaze sa odošlú ako záporná tržba, len čo EET potvrdí tú pôvodnú.",
                `Certifikát platí rok. Tri týždne vopred vám aplikácia pripomenie obnovu; nový nahráte tlačidlom ${sk("settings.eet.overview.replaceCertificate")}.`,
              ],
            },
          ],
        },
        {
          id: "kdyz-neco-nejde",
          title: "Keď niečo nejde",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: `„${skText("settings.eet.setup.phone.wrongPassword")}“`,
                  answer:
                    "Heslo sa kopíruje ikonou vedľa neho na portáli. Skopírujte ho znova a vložte celé.",
                },
                {
                  question: `„${skText("settings.eet.certificate.error.unreadable")}“`,
                  answer:
                    "Vyberte súbor .p12, ktorý portál stiahol pri pokladničnom certifikáte.",
                },
                {
                  question: `„${skText("settings.eet.setup.enable.verify.warning.eic")}“`,
                  answer:
                    "Stiahli ste certifikát iného podnikateľa. Na portáli vytvorte certifikát pre svoje DIČ.",
                },
                {
                  question: `„${skText("settings.eet.setup.enable.verify.warning.clock")}“`,
                  answer:
                    "EET kontroluje čas tržby. Zapnite v telefóne automatický dátum a čas a overte to znova.",
                },
                {
                  question: `Tržba má stav ${sk("eet.status.rejected")}`,
                  answer: `Odmietnutú tržbu aplikácia sama znova neposiela. Opravte, čo EET v detaile platby hlási, napríklad certifikát alebo číslo jednotky, a ťuknite na ${sk("paymentDetail.eet.retry")}.`,
                },
                {
                  question: `„${skText("paymentDetail.eet.overdue")}“`,
                  answer:
                    "Tržbu sa nepodarilo odoslať do 48 hodín. Aplikácia ju ďalej skúša sama; skontrolujte, že má niektoré zariadenie účtu internet.",
                },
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
                  question: "Musím evidovať?",
                  answer:
                    "Od 1. 1. 2027 sa v Česku evidujú platby prijaté osobne alebo v prevádzke. Termíny, výnimky a EET OFF zhŕňa stránka [Čo prináša EET 2.0](/sk/eet-2-0).",
                },
                {
                  question: "Koľko to stojí?",
                  answer:
                    "Nič. Evidencia v aplikácii je zadarmo a pokladničný certifikát od finančnej správy tiež.",
                },
                {
                  question: "Mám viac prevádzok. Ako postupovať?",
                  answer:
                    "Jeden účet eviduje do jednej evidenčnej jednotky. Pre každú ďalšiu prevádzku založte nový účet, certifikát môžete použiť rovnaký.",
                },
                {
                  question: "Eviduje sa prepitné?",
                  answer: `Predvolene patrí podniku a eviduje sa s platbou. Keď patrí zamestnancom, nastavte to pri ${sk("settings.eet.tip.label")} a aplikácia ho do tržby nezapočíta.`,
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Setting up EET",
      description:
        "How to turn on Czech EET 2.0 sales reporting in {appName}: the establishment and the cash register certificate from the MOJE daně portal, the check with the tax administration, and what then happens to your sales.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                `Open ${en("nav.settings")} › ${en("settings.eet.title")}: a wizard takes you through five steps.`,
                "On the MOJE daně portal you activate reporting, create an establishment and download a cash register certificate. The certificate is free and valid for a year.",
                "The app sends a check message, and then one button turns reporting on.",
                "Every payment taken after that is reported by itself in the background, and the till never waits for EET.",
              ],
            },
          ],
        },
        {
          id: "co-budete-potrebovat",
          title: "What you will need",
          blocks: [
            {
              kind: "list",
              items: [
                "A login to MOJE daně: bank identity, eObčanka, Mobilní klíč or a data box.",
                "About 10 minutes. Logging in to the portal for the first time may take up to 48 hours to activate.",
                "A phone or a computer for the portal, and an email address for the certificate's expiry notice.",
                "The owner's PIN, if locking is on.",
              ],
            },
          ],
        },
        {
          id: "postup",
          title: "Steps",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.eet.title")}. The wizard starts with ${en("settings.eet.setup.intro.title")}, a summary of who has to report. Tap ${en("settings.eet.setup.intro.start")}.`,
                  shot: {
                    name: "eet-intro",
                    alt: "The start of the EET wizard, asking Do I have to report sales?",
                  },
                },
                {
                  text: `Log in to MOJE daně. ${en("settings.eet.setup.portal.open")} on the portal's card opens mojedane.gov.cz. If you see AKTIVOVAT, your tax box is not active yet: click it, and come back to the wizard once the activation is done. Then tap ${en("settings.eet.setup.done")}.`,
                },
                {
                  text: "Turn on sales reporting on the portal. On the home page click AKTIVOVAT EET, confirm it again in the window and close the notice with ROZUMÍM. Can't see the button? You may have postponed the activation; it is on the EVIDENCE TRŽEB tab.",
                },
                {
                  text: `Create an establishment. On the EVIDENCE TRŽEB tab click NOVÁ EVIDENČNÍ JEDNOTKA, choose Pevná provozovna for a café or shop, or Mobilní provozovna for a stall, pick the activity and the address, and click DOKONČIT A PŘIDAT. Type the number the establishment gets into ${en("settings.eet.establishment.label")} and tap ${en("settings.eet.setup.unit.save")}.`,
                },
                {
                  text: "Create a cash register certificate. On the EVIDENCE TRŽEB tab open POKLADNÍ CERTIFIKÁTY and click VYTVOŘIT NOVÝ POKLADNÍ CERTIFIKÁT. Fill in the email for notices, paste the text the app offers into Označení certifikátu, click VYTVOŘIT CERTIFIKÁT and after about 30 seconds ZOBRAZIT HESLO A STÁHNOUT CERTIFIKÁT. Copy the password with the icon next to it.",
                  shot: {
                    name: "eet-certificate",
                    alt: "The wizard's step for creating the cash register certificate",
                  },
                },
                {
                  text: `Upload the certificate to the app. Downloaded it on the device the app runs on? Choose ${en("settings.eet.setup.certificate.where.thisDevice.title")}, pick the downloaded file, paste the password and tap ${en("settings.eet.setup.phone.upload")}. The app shows the certificate's tax ID: if it is yours, tap ${en("settings.eet.setup.result.continue")}. Send a certificate downloaded elsewhere, on a computer say, to the app as Certificate from another device describes.`,
                },
                {
                  text: `Check and turn on reporting. The app sends the tax administration a check message, which does not count as a sale, and shows “${enText("settings.eet.setup.enable.verify.ok")}” Under ${en("settings.eet.tip.label")}, choose the business or the employees, and tap ${en("settings.eet.setup.enable.action")}.`,
                  shot: {
                    name: "eet-enable",
                    alt: "The wizard's last step with the check passed and the Turn on sales reporting button",
                  },
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "The email for notices cannot be added on the portal later. A reminder comes to it before the certificate expires.",
            },
          ],
        },
        {
          id: "certifikat-z-pocitace",
          title: "Certificate from another device",
          blocks: [
            {
              kind: "paragraph",
              text: `Downloaded the certificate somewhere other than the app, on a computer say? At the certificate step, choose ${en("settings.eet.setup.certificate.where.otherDevice.title")}. On the device with the certificate open [{siteHost}/en/eet](/en/eet), drop the downloaded file onto the page and paste the password. The page shows a QR code: in the app tap ${en("settings.eet.setup.computer.scan")} and scan it. The app then shows a six-digit code, which you type on the page.`,
            },
            {
              kind: "paragraph",
              text: "The certificate travels encrypted straight to the app, and the other device gets no access to your account. On the portal you can also put the download off with VYŘÍDÍM POZDĚJI and download the certificate on the device with the app instead: it waits on the portal for 30 days.",
            },
          ],
        },
        {
          id: "nanecisto",
          title: "Trying it out first",
          blocks: [
            {
              kind: "paragraph",
              text: `At the start of the wizard, tap ${en("settings.eet.setup.intro.trial")}. The app uses the tax administration's official test certificate and sends sales only to its test environment, so nothing is reported. While you are trying it, the till shows ${en("eet.sandbox.banner")} at the top.`,
            },
            {
              kind: "paragraph",
              text: `To go live, tap ${en("settings.eet.overview.sandbox.goLive")} in ${en("nav.settings")} › ${en("settings.eet.title")}, which starts the wizard. Sales from the test environment are never sent to the tax administration.`,
            },
          ],
        },
        {
          id: "po-zapnuti",
          title: "What happens once it is on",
          blocks: [
            {
              kind: "list",
              items: [
                "Every payment in Czech crowns taken after reporting is on is reported: cash, card, QR payment and bitcoin alike.",
                "The device that took the money sends the sale in the background. The payment stays paid even when EET is unavailable, and the app keeps trying by itself until EET confirms the sale.",
                "Each device is a cash register of its own. When the device that took a payment has not sent its sale within 10 minutes, another device of the account takes over.",
                `A sale's state is on the payment's detail, in the ${en("paymentDetail.eet.title")} card: ${en("eet.status.confirmed")} with its POK code, or ${en("eet.status.pending")}. Sales EET has not confirmed yet are listed under ${en("settings.eet.unconfirmed.title")} in the EET settings.`,
                "Money given back is sent as a negative sale once EET has confirmed the original one.",
                `The certificate is valid for a year. The app reminds you to renew it three weeks before; upload the new one with ${en("settings.eet.overview.replaceCertificate")}.`,
              ],
            },
          ],
        },
        {
          id: "kdyz-neco-nejde",
          title: "When something does not work",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: `“${enText("settings.eet.setup.phone.wrongPassword")}”`,
                  answer:
                    "The password is copied with the icon next to it on the portal. Copy it again and paste all of it.",
                },
                {
                  question: `“${enText("settings.eet.certificate.error.unreadable")}”`,
                  answer:
                    "Pick the .p12 file the portal downloaded for the cash register certificate.",
                },
                {
                  question: `“${enText("settings.eet.setup.enable.verify.warning.eic")}”`,
                  answer:
                    "You downloaded another taxpayer's certificate. Create a certificate for your own tax ID on the portal.",
                },
                {
                  question: `“${enText("settings.eet.setup.enable.verify.warning.clock")}”`,
                  answer:
                    "EET checks the time of the sale. Turn on automatic date and time on the phone and check again.",
                },
                {
                  question: `A sale reads ${en("eet.status.rejected")}`,
                  answer: `The app does not resend a rejected sale by itself. Fix what EET reports on the payment's detail, such as the certificate or the establishment number, and tap ${en("paymentDetail.eet.retry")}.`,
                },
                {
                  question: `“${enText("paymentDetail.eet.overdue")}”`,
                  answer:
                    "The sale could not be sent within 48 hours. The app keeps trying by itself; check that some device of the account is online.",
                },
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
                  question: "Do I have to report sales?",
                  answer:
                    "From 1 January 2027, payments taken in person or at your premises in Czechia are reported. The dates, the exemptions and EET OFF are on [What EET 2.0 brings](/en/eet-2-0).",
                },
                {
                  question: "What does it cost?",
                  answer:
                    "Nothing. Reporting in the app is free, and so is the cash register certificate from the tax administration.",
                },
                {
                  question: "I have several premises. What do I do?",
                  answer:
                    "One account reports to one establishment. Create a new account for each further premises; you can use the same certificate.",
                },
                {
                  question: "Are tips reported?",
                  answer: `By default they belong to the business and are reported with the payment. When they belong to employees, set that under ${en("settings.eet.tip.label")} and the app leaves them out of the sale.`,
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
