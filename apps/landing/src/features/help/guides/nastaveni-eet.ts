import { csCertificate } from "@/i18n/cs/certificate.ts"
import { enCertificate } from "@/i18n/en/certificate.ts"
import { skCertificate } from "@/i18n/sk/certificate.ts"
import { appLabels, appTexts, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")
const csText = appTexts("cs")
const skText = appTexts("sk")
const enText = appTexts("en")

/**
 * EET 2.0 on the app's one page: the documents it reports, the portal, the
 * establishment, the cash register certificate and the switch.
 */
export const nastaveniEet: HelpGuide = {
  category: "eet",
  updated: "2027-01-02",
  related: ["doklady", "kdy-vystavit-doklad", "spropitne", "zaloha-uctu"],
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
                `V ${cs("nav.settings")} › ${cs("settings.eet.title")} vyplníte číslo evidenční jednotky, nahrajete certifikát a zapnete ${cs("settings.eet.enabled.label")}. Všechno je na jedné stránce.`,
                "Číslo i certifikát získáte na portálu MOJE daně. Certifikát je zdarma a platí rok.",
                "EET eviduje jen platby, které dostanou doklad. Zapněte proto i [účtenky a daňové doklady](doklady).",
                "Máte {appName} na platebním terminálu od Comgate? Certifikát na něj [přenesete QR kódem](nastaveni-eet#certifikat-z-pocitace) z počítače nebo telefonu.",
                "Tržby se evidují samy na pozadí. Ostrý provoz EET začíná 1. 1. 2027, dřívější platby se neposílají.",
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
                "Nastavujete-li platební terminál, ještě počítač nebo telefon, na kterém certifikát stáhnete.",
                "PIN vlastníka, pokud máte zamykání zapnuté.",
                `Zapnuté doklady v ${cs("nav.settings")} › ${cs("settings.receipts.title")}. Bez nich se nic neeviduje.`,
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
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.eet.title")}. Stránka má nahoře stav a přepínač, pod ním řádek pro certifikát a pro číslo evidenční jednotky. Postup na portálu máte i v aplikaci pod odkazem ${cs("settings.eet.portal.where")}`,
                  shot: {
                    name: "eet-intro",
                    alt: "Stránka EET v Nastavení před vyplněním certifikátu a čísla evidenční jednotky",
                  },
                },
                {
                  text: "Přihlaste se na portál MOJE daně na adrese [mojedane.gov.cz](https://mojedane.gov.cz). Vidíte-li tlačítko AKTIVOVAT, vaše daňová schránka ještě není aktivní: klikněte na něj a pokračujte, až bude aktivace hotová.",
                },
                {
                  text: "Zapněte na portálu evidenci tržeb. Na úvodní stránce klikněte na AKTIVOVAT EET, v okně to potvrďte znovu a poučení zavřete tlačítkem ROZUMÍM. Tlačítko nevidíte? Aktivaci jste možná odložili, najdete ji na záložce EVIDENCE TRŽEB.",
                },
                {
                  text: `Založte evidenční jednotku. Na záložce EVIDENCE TRŽEB klikněte na NOVÁ EVIDENČNÍ JEDNOTKA, zvolte Pevná provozovna pro kavárnu nebo obchod, či Mobilní provozovna pro stánek, vyberte činnost a adresu a klikněte na DOKONČIT A PŘIDAT. Číslo, které jednotka dostane, opište v aplikaci do řádku ${cs("settings.eet.establishment.label")}.`,
                },
                {
                  text: "Vytvořte pokladní certifikát. Na záložce EVIDENCE TRŽEB otevřete POKLADNÍ CERTIFIKÁTY a klikněte na VYTVOŘIT NOVÝ POKLADNÍ CERTIFIKÁT. Vyplňte e-mail pro upozornění a Označení certifikátu, klikněte na VYTVOŘIT CERTIFIKÁT a asi po 30 vteřinách na ZOBRAZIT HESLO A STÁHNOUT CERTIFIKÁT. Heslo zkopírujte ikonou vedle něj. Nastavujete-li platební terminál, udělejte to v počítači nebo telefonu, ne na terminálu.",
                },
                {
                  text: `Nahrajte certifikát do aplikace. Klepněte na řádek ${cs("settings.eet.certificateScreen.title")}. Máte-li stažený soubor na stejném zařízení jako aplikaci, zvolte ${cs("settings.eet.certificateScreen.thisDevice")}, vyberte ho, vložte heslo a klepněte na ${cs("settings.eet.certificateScreen.load")}. Je-li zobrazené DIČ vaše, klepněte na ${cs("settings.eet.certificateScreen.save")}. Na platebním terminálu zvolte ${cs("settings.eet.certificateScreen.otherDevice")} a pokračujte podle části [Certifikát na terminál a z jiného zařízení](nastaveni-eet#certifikat-z-pocitace).`,
                  shot: {
                    name: "eet-certificate",
                    alt: "Obrazovka certifikátu s volbou, odkud ho nahrát",
                  },
                },
                {
                  text: `Zapněte ${cs("settings.eet.enabled.label")}. Aplikace pošle finanční správě zkušební zprávu, která se do tržeb nepočítá. Nahoře pak uvidíte ${cs("settings.eet.status.reporting.title")}, a kdykoli později tam spojení ověříte tlačítkem ${cs("settings.eet.connection.test")}.`,
                  shot: {
                    name: "eet-enable",
                    alt: "Stránka EET s vyplněným certifikátem a číslem jednotky a zapnutou evidencí",
                  },
                },
                {
                  text: `Nastavte spropitné. Pod ${cs("settings.eet.tip.label")} zvolte ${cs("settings.eet.tip.business.short")}, nebo ${cs("settings.eet.tip.employees.short")}. Spropitné zaměstnanců se do tržby nezapočítá.`,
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
          id: "co-se-eviduje",
          title: "Které platby se evidují",
          blocks: [
            {
              kind: "paragraph",
              text: `EET eviduje platbu v korunách, která dostane doklad. Když doklady vystavujete jen k některým platbám, evidují se jen ty. Dokud jsou doklady vypnuté, neodešle se žádná tržba a stránka EET ukáže ${cs("settings.eetPolicy.documentsOff.title")}.`,
            },
            {
              kind: "list",
              items: [
                `Ve výchozím nastavení se zaeviduje každá platba s dokladem. Změníte to na stránce EET pod ${cs("settings.eet.overview.advanced.title")} › ${cs("settings.eetPolicy.title")}: ${cs("settings.methodPolicy.always")}, ${cs("settings.methodPolicy.never")}, ${cs("settings.methodPolicy.ask")}, nebo ${cs("settings.methodPolicy.perMethod")}.`,
                "Kterým platbám se doklad vystaví, popisuje návod [Kdy vystavit doklad](kdy-vystavit-doklad).",
                "Vystavíte-li doklad k platbě později ručně, zaeviduje se s datem a časem původního zaplacení.",
                "Platby přijaté před začátkem ostrého provozu a před zapnutím evidence se neposílají ani dodatečně.",
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Co evidovat musíte, určuje zákon, ne aplikace. Povinné platby proto z evidence nevyřazujte. Kdy se evidence týká vás, shrnuje stránka [Co přináší EET 2.0](/eet-2-0).",
            },
          ],
        },
        {
          id: "certifikat-z-pocitace",
          title: "Certifikát na terminál a z jiného zařízení",
          blocks: [
            {
              kind: "paragraph",
              text: "Na platebním terminálu soubor s certifikátem nestáhnete ani nevyberete. Stáhněte ho v počítači nebo telefonu a do terminálu ho pošlete přes QR kód. Stejně pošlete certifikát z počítače i do telefonu.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: "Otevřete stránku pro přenos. Na zařízení, kde máte stažený certifikát, otevřete [{siteHost}/eet](/eet).",
                },
                {
                  text: `Vložte certifikát. Vyberte stažený soubor .p12, vložte heslo a klepněte na **${csCertificate["landing.certificate.check"]}**. Stránka ukáže QR kód, nechte ji otevřenou.`,
                },
                {
                  text: `Otevřete skener v aplikaci. Na terminálu nebo telefonu jděte do ${cs("nav.settings")} › ${cs("settings.eet.title")} › ${cs("settings.eet.certificateScreen.title")} a zvolte ${cs("settings.eet.certificateScreen.otherDevice")}. Když se aplikace zeptá na přístup ke kameře, povolte ho.`,
                  shot: {
                    name: "eet-transfer",
                    alt: "Obrazovka pro přenos certifikátu z jiného zařízení s návodem a fotoaparátem namířeným na QR kód",
                  },
                },
                {
                  text: "Naskenujte QR kód. Namiřte na něj fotoaparát a aplikace ukáže šestimístný kód.",
                },
                {
                  text: `Opište kód na stránce. Pak klepněte na **${csCertificate["landing.certificate.send"]}**.`,
                },
                {
                  text: `Uložte certifikát. V aplikaci zkontrolujte, že zobrazené DIČ je vaše, a klepněte na ${cs("settings.eet.certificateScreen.save")}.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Máte stejný účet i na telefonu? Nahrajte certifikát tam. Na terminál se přenese sám jako ostatní nastavení účtu.",
            },
            {
              kind: "paragraph",
              text: "Certifikát putuje šifrovaně rovnou do aplikace a druhé zařízení se k vašemu účtu nepřipojí. Máte-li aplikaci v telefonu nebo počítači, můžete stažení na portálu také odložit tlačítkem VYŘÍDÍM POZDĚJI a certifikát si stáhnout až tam: na portálu počká 30 dní.",
            },
          ],
        },
        {
          id: "nanecisto",
          title: "Vyzkoušení nanečisto",
          blocks: [
            {
              kind: "paragraph",
              text: `Certifikát ještě nemáte a chcete si evidenci vyzkoušet? Na obrazovce ${cs("settings.eet.certificateScreen.title")} klepněte na ${cs("settings.eet.certificateScreen.trial")}. Aplikace použije oficiální testovací certifikát finanční správy a tržby posílá jen do jejího testovacího prostředí, takže se nic neeviduje. Dokud zkoušíte, ukazuje pokladna nahoře ${cs("eet.sandbox.banner")}.`,
            },
            {
              kind: "paragraph",
              text: `Naostro přejdete v ${cs("nav.settings")} › ${cs("settings.eet.title")} tlačítkem ${cs("settings.eet.overview.sandbox.goLive")}: nahrajete vlastní certifikát a zkontrolujete číslo evidenční jednotky. Tržby z testovacího prostředí se finanční správě nikdy neodešlou.`,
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
                "Tržbu posílá na pozadí zařízení, které peníze přijalo. Platba zůstane zaplacená, i když je EET zrovna nedostupná, a aplikace to zkouší znovu sama, dokud tržbu nepotvrdí.",
                "Každé zařízení je samostatná pokladna. Když zařízení, které platbu přijalo, tržbu do 10 minut neodešle, převezme to jiné zařízení účtu.",
                `Stav tržby najdete v detailu platby na kartě ${cs("paymentDetail.eet.title")}: ${cs("eet.status.confirmed")} i s kódem POK, nebo ${cs("eet.status.pending")}. Všechny tržby i s jejich stavem ukazuje ${cs("settings.eet.reports.title")} v nastavení EET; ty, které EET zatím nepotvrdila, tam vybere ${cs("settings.eet.reports.filter.waiting")}.`,
                "Vrácené peníze se odešlou jako záporná tržba, jakmile EET potvrdí tu původní.",
                `Certifikát platí rok. Tři týdny předem vám aplikace připomene obnovu; nový nahrajete tlačítkem ${cs("settings.eet.overview.replaceCertificate")}.`,
                `EET dostává stejné číslo, jaké má doklad. Kód POK na účtenku tisknout nemusíte, zapíná se v Účtenkách přepínačem ${cs("settings.receipts.eetCode.label")}.`,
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
                  question: `„${csText("settings.eetPolicy.documentsOff.title")}“`,
                  answer: `EET eviduje jen platby s dokladem. Otevřete ${cs("nav.settings")} › ${cs("settings.receipts.title")} a klepněte na ${cs("settings.receipts.off.switchOn")}.`,
                },
                {
                  question: "Evidence nejde zapnout",
                  answer:
                    "Chybí číslo evidenční jednotky nebo platný certifikát. Aplikace napíše, co doplnit.",
                },
                {
                  question: `„${csText("settings.eet.status.verification.title")}“`,
                  answer: `Stránka EET pod tím ukáže, co finanční správa odpověděla. Klepněte na ${cs("settings.eet.status.verifyAgain")}; celou zprávu najdete pod ${cs("settings.eet.overview.advanced.title")} › ${cs("settings.eet.log.title")}.`,
                },
                {
                  question: `„${csText("settings.eet.status.verification.unit.title")}“`,
                  answer: `Finanční správa zprávu přijala, ale to číslo nevypadá jako z portálu. Klepněte na ${cs("settings.eet.setup.enable.verify.fixUnit")} a opište ho ze seznamu evidenčních jednotek.`,
                },
                {
                  question: `„${csText("settings.eet.status.unanswered.title")}“`,
                  answer:
                    "Zkontrolujte internet a dál přijímejte platby. Aplikace tržby odešle sama, až bude EET zase dostupné.",
                },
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
                  question: "Na terminálu nejde vybrat soubor s certifikátem",
                  answer:
                    "Terminál certifikát ze souboru nenahraje. Pošlete ho tam z počítače nebo telefonu [přes QR kód](nastaveni-eet#certifikat-z-pocitace).",
                },
                {
                  question: "QR kód vypršel nebo se přenos zastavil",
                  answer: `Na stránce klepněte na **${csCertificate["landing.certificate.qr.renew"]}** nebo **${csCertificate["landing.certificate.restart"]}** a kód naskenujte znovu. Stránku nechte otevřenou a zkontrolujte, že mají obě zařízení internet.`,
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
                  question: "Kolik stojí certifikát?",
                  answer:
                    "Nic, finanční správa ho vydává zdarma. Platí rok, pak si vygenerujete nový.",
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
                {
                  question: "Musím zadat číslo evidenční jednotky přesně?",
                  answer: `Ano, eviduje se pod ním každá tržba. Najdete ho na portálu v seznamu jednotek na záložce EVIDENCE TRŽEB, cestu ukáže v aplikaci odkaz ${cs("settings.eet.portal.where")}`,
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
                `V ${sk("nav.settings")} › ${sk("settings.eet.title")} vyplníte číslo evidenčnej jednotky, nahráte certifikát a zapnete ${sk("settings.eet.enabled.label")}. Všetko je na jednej stránke.`,
                "Číslo aj certifikát získate na portáli MOJE daně. Certifikát je zadarmo a platí rok.",
                "EET eviduje len platby, ktoré dostanú doklad. Zapnite preto aj [účtenky a daňové doklady](doklady).",
                "Máte {appName} na platobnom termináli od Comgate? Certifikát naň [prenesiete QR kódom](nastaveni-eet#certifikat-z-pocitace) z počítača alebo telefónu.",
                "Tržby sa evidujú samy na pozadí. Ostrá prevádzka EET sa začína 1. 1. 2027, skoršie platby sa neposielajú.",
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
                "Ak nastavujete platobný terminál, ešte počítač alebo telefón, na ktorom certifikát stiahnete.",
                "PIN vlastníka, ak máte zamykanie zapnuté.",
                `Zapnuté doklady v ${sk("nav.settings")} › ${sk("settings.receipts.title")}. Bez nich sa nič neeviduje.`,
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
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.eet.title")}. Stránka má hore stav a prepínač, pod ním riadok pre certifikát a pre číslo evidenčnej jednotky. Postup na portáli máte aj v aplikácii pod odkazom ${sk("settings.eet.portal.where")}`,
                  shot: {
                    name: "eet-intro",
                    alt: "Stránka EET v Nastaveniach pred vyplnením certifikátu a čísla evidenčnej jednotky",
                  },
                },
                {
                  text: "Prihláste sa na portál MOJE daně na adrese [mojedane.gov.cz](https://mojedane.gov.cz). Ak vidíte tlačidlo AKTIVOVAT, vaša daňová schránka ešte nie je aktívna: kliknite naň a pokračujte, až bude aktivácia hotová.",
                },
                {
                  text: "Zapnite na portáli evidenciu tržieb. Na úvodnej stránke kliknite na AKTIVOVAT EET, v okne to potvrďte znova a poučenie zatvorte tlačidlom ROZUMÍM. Tlačidlo nevidíte? Aktiváciu ste možno odložili, nájdete ju na záložke EVIDENCE TRŽEB.",
                },
                {
                  text: `Založte evidenčnú jednotku. Na záložke EVIDENCE TRŽEB kliknite na NOVÁ EVIDENČNÍ JEDNOTKA, zvoľte Pevná provozovna pre kaviareň alebo obchod, či Mobilní provozovna pre stánok, vyberte činnosť a adresu a kliknite na DOKONČIT A PŘIDAT. Číslo, ktoré jednotka dostane, odpíšte v aplikácii do riadka ${sk("settings.eet.establishment.label")}.`,
                },
                {
                  text: "Vytvorte pokladničný certifikát. Na záložke EVIDENCE TRŽEB otvorte POKLADNÍ CERTIFIKÁTY a kliknite na VYTVOŘIT NOVÝ POKLADNÍ CERTIFIKÁT. Vyplňte e-mail pre upozornenia a Označení certifikátu, kliknite na VYTVOŘIT CERTIFIKÁT a asi po 30 sekundách na ZOBRAZIT HESLO A STÁHNOUT CERTIFIKÁT. Heslo skopírujte ikonou vedľa neho. Ak nastavujete platobný terminál, urobte to v počítači alebo telefóne, nie na termináli.",
                },
                {
                  text: `Nahrajte certifikát do aplikácie. Ťuknite na riadok ${sk("settings.eet.certificateScreen.title")}. Ak máte stiahnutý súbor na rovnakom zariadení ako aplikáciu, zvoľte ${sk("settings.eet.certificateScreen.thisDevice")}, vyberte ho, vložte heslo a ťuknite na ${sk("settings.eet.certificateScreen.load")}. Ak je zobrazené DIČ vaše, ťuknite na ${sk("settings.eet.certificateScreen.save")}. Na platobnom termináli zvoľte ${sk("settings.eet.certificateScreen.otherDevice")} a pokračujte podľa časti [Certifikát na terminál a z iného zariadenia](nastaveni-eet#certifikat-z-pocitace).`,
                  shot: {
                    name: "eet-certificate",
                    alt: "Obrazovka certifikátu s voľbou, odkiaľ ho nahrať",
                  },
                },
                {
                  text: `Zapnite ${sk("settings.eet.enabled.label")}. Aplikácia pošle finančnej správe skúšobnú správu, ktorá sa do tržieb nepočíta. Hore potom uvidíte ${sk("settings.eet.status.reporting.title")}, a kedykoľvek neskôr tam spojenie overíte tlačidlom ${sk("settings.eet.connection.test")}.`,
                  shot: {
                    name: "eet-enable",
                    alt: "Stránka EET s vyplneným certifikátom a číslom jednotky a zapnutou evidenciou",
                  },
                },
                {
                  text: `Nastavte prepitné. Pod ${sk("settings.eet.tip.label")} zvoľte ${sk("settings.eet.tip.business.short")} alebo ${sk("settings.eet.tip.employees.short")}. Prepitné zamestnancov sa do tržby nezapočíta.`,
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
          id: "co-se-eviduje",
          title: "Ktoré platby sa evidujú",
          blocks: [
            {
              kind: "paragraph",
              text: `EET eviduje platbu v českých korunách, ktorá dostane doklad. Keď doklady vystavujete len k niektorým platbám, evidujú sa len tie. Kým sú doklady vypnuté, neodošle sa žiadna tržba a stránka EET ukáže ${sk("settings.eetPolicy.documentsOff.title")}.`,
            },
            {
              kind: "list",
              items: [
                `Predvolene sa zaeviduje každá platba s dokladom. Zmeníte to na stránke EET pod ${sk("settings.eet.overview.advanced.title")} › ${sk("settings.eetPolicy.title")}: ${sk("settings.methodPolicy.always")}, ${sk("settings.methodPolicy.never")}, ${sk("settings.methodPolicy.ask")} alebo ${sk("settings.methodPolicy.perMethod")}.`,
                "Ktorým platbám sa doklad vystaví, opisuje návod [Kedy vystaviť doklad](kdy-vystavit-doklad).",
                "Ak vystavíte doklad k platbe neskôr ručne, zaeviduje sa s dátumom a časom pôvodného zaplatenia.",
                "Platby prijaté pred začiatkom ostrej prevádzky a pred zapnutím evidencie sa neposielajú ani dodatočne.",
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Čo evidovať musíte, určuje český zákon, nie aplikácia. Povinné platby preto z evidencie nevyraďujte. Kedy sa evidencia týka vás, zhŕňa stránka [Čo prináša EET 2.0](/sk/eet-2-0).",
            },
          ],
        },
        {
          id: "certifikat-z-pocitace",
          title: "Certifikát na terminál a z iného zariadenia",
          blocks: [
            {
              kind: "paragraph",
              text: "Na platobnom termináli súbor s certifikátom nestiahnete ani nevyberiete. Stiahnite ho v počítači alebo telefóne a do terminálu ho pošlite cez QR kód. Rovnako pošlete certifikát z počítača aj do telefónu.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: "Otvorte stránku na prenos. Na zariadení, kde máte stiahnutý certifikát, otvorte [{siteHost}/sk/eet](/sk/eet).",
                },
                {
                  text: `Vložte certifikát. Vyberte stiahnutý súbor .p12, vložte heslo a ťuknite na **${skCertificate["landing.certificate.check"]}**. Stránka ukáže QR kód, nechajte ju otvorenú.`,
                },
                {
                  text: `Otvorte skener v aplikácii. Na termináli alebo telefóne choďte do ${sk("nav.settings")} › ${sk("settings.eet.title")} › ${sk("settings.eet.certificateScreen.title")} a zvoľte ${sk("settings.eet.certificateScreen.otherDevice")}. Keď sa aplikácia opýta na prístup ku kamere, povoľte ho.`,
                  shot: {
                    name: "eet-transfer",
                    alt: "Obrazovka na prenos certifikátu z iného zariadenia s návodom a fotoaparátom namiereným na QR kód",
                  },
                },
                {
                  text: "Naskenujte QR kód. Namierte naň fotoaparát a aplikácia ukáže šesťmiestny kód.",
                },
                {
                  text: `Odpíšte kód na stránke. Potom ťuknite na **${skCertificate["landing.certificate.send"]}**.`,
                },
                {
                  text: `Uložte certifikát. V aplikácii skontrolujte, že zobrazené DIČ je vaše, a ťuknite na ${sk("settings.eet.certificateScreen.save")}.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Máte rovnaký účet aj v telefóne? Nahrajte certifikát tam. Na terminál sa prenesie sám ako ostatné nastavenia účtu.",
            },
            {
              kind: "paragraph",
              text: "Certifikát putuje šifrovane rovno do aplikácie a druhé zariadenie sa k vášmu účtu nepripojí. Ak máte aplikáciu v telefóne alebo počítači, môžete stiahnutie na portáli aj odložiť tlačidlom VYŘÍDÍM POZDĚJI a certifikát si stiahnuť až tam: na portáli počká 30 dní.",
            },
          ],
        },
        {
          id: "nanecisto",
          title: "Vyskúšanie nanečisto",
          blocks: [
            {
              kind: "paragraph",
              text: `Certifikát ešte nemáte a chcete si evidenciu vyskúšať? Na obrazovke ${sk("settings.eet.certificateScreen.title")} ťuknite na ${sk("settings.eet.certificateScreen.trial")}. Aplikácia použije oficiálny testovací certifikát finančnej správy a tržby posiela len do jej testovacieho prostredia, takže sa nič neeviduje. Kým skúšate, ukazuje pokladnica hore ${sk("eet.sandbox.banner")}.`,
            },
            {
              kind: "paragraph",
              text: `Naostro prejdete v ${sk("nav.settings")} › ${sk("settings.eet.title")} tlačidlom ${sk("settings.eet.overview.sandbox.goLive")}: nahráte vlastný certifikát a skontrolujete číslo evidenčnej jednotky. Tržby z testovacieho prostredia sa finančnej správe nikdy neodošlú.`,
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
                "Tržbu posiela na pozadí zariadenie, ktoré peniaze prijalo. Platba zostane zaplatená, aj keď je EET práve nedostupná, a aplikácia to skúša znova sama, kým tržbu nepotvrdí.",
                "Každé zariadenie je samostatná pokladnica. Keď zariadenie, ktoré platbu prijalo, tržbu do 10 minút neodošle, prevezme to iné zariadenie účtu.",
                `Stav tržby nájdete v detaile platby na karte ${sk("paymentDetail.eet.title")}: ${sk("eet.status.confirmed")} aj s kódom POK, alebo ${sk("eet.status.pending")}. Všetky tržby aj s ich stavom ukazuje ${sk("settings.eet.reports.title")} v nastaveniach EET; tie, ktoré EET zatiaľ nepotvrdila, tam vyberie ${sk("settings.eet.reports.filter.waiting")}.`,
                "Vrátené peniaze sa odošlú ako záporná tržba, len čo EET potvrdí tú pôvodnú.",
                `Certifikát platí rok. Tri týždne vopred vám aplikácia pripomenie obnovu; nový nahráte tlačidlom ${sk("settings.eet.overview.replaceCertificate")}.`,
                `EET dostáva rovnaké číslo, aké má doklad. Kód POK na účtenku tlačiť nemusíte, zapína sa v Účtenkách prepínačom ${sk("settings.receipts.eetCode.label")}.`,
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
                  question: `„${skText("settings.eetPolicy.documentsOff.title")}“`,
                  answer: `EET eviduje len platby s dokladom. Otvorte ${sk("nav.settings")} › ${sk("settings.receipts.title")} a ťuknite na ${sk("settings.receipts.off.switchOn")}.`,
                },
                {
                  question: "Evidencia sa nedá zapnúť",
                  answer:
                    "Chýba číslo evidenčnej jednotky alebo platný certifikát. Aplikácia napíše, čo doplniť.",
                },
                {
                  question: `„${skText("settings.eet.status.verification.title")}“`,
                  answer: `Stránka EET pod tým ukáže, čo finančná správa odpovedala. Ťuknite na ${sk("settings.eet.status.verifyAgain")}; celú správu nájdete pod ${sk("settings.eet.overview.advanced.title")} › ${sk("settings.eet.log.title")}.`,
                },
                {
                  question: `„${skText("settings.eet.status.verification.unit.title")}“`,
                  answer: `Finančná správa správu prijala, ale to číslo nevyzerá ako z portálu. Ťuknite na ${sk("settings.eet.setup.enable.verify.fixUnit")} a odpíšte ho zo zoznamu evidenčných jednotiek.`,
                },
                {
                  question: `„${skText("settings.eet.status.unanswered.title")}“`,
                  answer:
                    "Skontrolujte internet a ďalej prijímajte platby. Aplikácia tržby odošle sama, keď bude EET zase dostupné.",
                },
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
                  question: "Na termináli sa nedá vybrať súbor s certifikátom",
                  answer:
                    "Terminál certifikát zo súboru nenahrá. Pošlite ho tam z počítača alebo telefónu [cez QR kód](nastaveni-eet#certifikat-z-pocitace).",
                },
                {
                  question: "QR kód vypršal alebo sa prenos zastavil",
                  answer: `Na stránke ťuknite na **${skCertificate["landing.certificate.qr.renew"]}** alebo **${skCertificate["landing.certificate.restart"]}** a kód naskenujte znova. Stránku nechajte otvorenú a skontrolujte, že majú obe zariadenia internet.`,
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
                  question: "Koľko stojí certifikát?",
                  answer:
                    "Nič, finančná správa ho vydáva zadarmo. Platí rok, potom si vygenerujete nový.",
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
                {
                  question: "Musím zadať číslo evidenčnej jednotky presne?",
                  answer: `Áno, eviduje sa pod ním každá tržba. Nájdete ho na portáli v zozname jednotiek na záložke EVIDENCE TRŽEB, cestu ukáže v aplikácii odkaz ${sk("settings.eet.portal.where")}`,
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
                `In ${en("nav.settings")} › ${en("settings.eet.title")} you type the establishment number, upload the certificate and turn on ${en("settings.eet.enabled.label")}. It is all on one page.`,
                "Both the number and the certificate come from the MOJE daně portal. The certificate is free and valid for a year.",
                "EET only reports payments that get a document, so switch on [receipts and tax documents](doklady) too.",
                "{appName} on a payment terminal from Comgate? The certificate [gets there by a QR code](nastaveni-eet#certifikat-z-pocitace) from a computer or a phone.",
                "Sales are reported by themselves in the background. Live reporting starts on 1 January 2027; earlier payments are not sent.",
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
                "For a payment terminal, also a computer or a phone to download the certificate on.",
                "The owner's PIN, if locking is on.",
                `Documents switched on in ${en("nav.settings")} › ${en("settings.receipts.title")}. Without them nothing is reported.`,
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
                  text: `Open ${en("nav.settings")} › ${en("settings.eet.title")}. The page shows the state and a switch at the top, with a row for the certificate and one for the establishment number below. The app explains the portal too, under ${en("settings.eet.portal.where")}`,
                  shot: {
                    name: "eet-intro",
                    alt: "The EET page in Settings before the certificate and the establishment number are filled in",
                  },
                },
                {
                  text: "Log in to the MOJE daně portal at [mojedane.gov.cz](https://mojedane.gov.cz). If you see AKTIVOVAT, your tax box is not active yet: click it, and carry on once the activation is done.",
                },
                {
                  text: "Turn on sales reporting on the portal. On the home page click AKTIVOVAT EET, confirm it again in the window and close the notice with ROZUMÍM. Can't see the button? You may have postponed the activation; it is on the EVIDENCE TRŽEB tab.",
                },
                {
                  text: `Create an establishment. On the EVIDENCE TRŽEB tab click NOVÁ EVIDENČNÍ JEDNOTKA, choose Pevná provozovna for a café or shop, or Mobilní provozovna for a stall, pick the activity and the address, and click DOKONČIT A PŘIDAT. In the app, type the number the establishment gets into the ${en("settings.eet.establishment.label")} row.`,
                },
                {
                  text: "Create a cash register certificate. On the EVIDENCE TRŽEB tab open POKLADNÍ CERTIFIKÁTY and click VYTVOŘIT NOVÝ POKLADNÍ CERTIFIKÁT. Fill in the email for notices and Označení certifikátu, click VYTVOŘIT CERTIFIKÁT and after about 30 seconds ZOBRAZIT HESLO A STÁHNOUT CERTIFIKÁT. Copy the password with the icon next to it. Setting up a payment terminal? Do this on a computer or a phone, not on the terminal.",
                },
                {
                  text: `Upload the certificate to the app. Tap the ${en("settings.eet.certificateScreen.title")} row. If the downloaded file is on the same device as the app, choose ${en("settings.eet.certificateScreen.thisDevice")}, pick the file, paste the password and tap ${en("settings.eet.certificateScreen.load")}. If the tax ID shown is yours, tap ${en("settings.eet.certificateScreen.save")}. On a payment terminal choose ${en("settings.eet.certificateScreen.otherDevice")} and follow [Certificate to a terminal or from another device](nastaveni-eet#certifikat-z-pocitace).`,
                  shot: {
                    name: "eet-certificate",
                    alt: "The certificate screen, asking where to upload it from",
                  },
                },
                {
                  text: `Turn on ${en("settings.eet.enabled.label")}. The app sends the tax administration a check message, which does not count as a sale. The top of the page then reads ${en("settings.eet.status.reporting.title")}, and ${en("settings.eet.connection.test")} there checks the connection whenever you need to.`,
                  shot: {
                    name: "eet-enable",
                    alt: "The EET page with the certificate and the establishment number in place and reporting on",
                  },
                },
                {
                  text: `Set up tips. Under ${en("settings.eet.tip.label")}, choose ${en("settings.eet.tip.business.short")} or ${en("settings.eet.tip.employees.short")}. Employees' tips are left out of the sale.`,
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
          id: "co-se-eviduje",
          title: "Which payments are reported",
          blocks: [
            {
              kind: "paragraph",
              text: `EET reports a payment in Czech crowns that gets a document. If only some of your payments get one, only those are reported. While documents are off, no sale is sent and the EET page reads ${en("settings.eetPolicy.documentsOff.title")}.`,
            },
            {
              kind: "list",
              items: [
                `By default every payment with a document is reported. Change that on the EET page under ${en("settings.eet.overview.advanced.title")} › ${en("settings.eetPolicy.title")}: ${en("settings.methodPolicy.always")}, ${en("settings.methodPolicy.never")}, ${en("settings.methodPolicy.ask")} or ${en("settings.methodPolicy.perMethod")}.`,
                "Which payments get a document is described in [When to issue a document](kdy-vystavit-doklad).",
                "If you issue a payment's document by hand later, the sale is reported with the date and time it was originally paid.",
                "Payments taken before live reporting starts, or before you turned reporting on, are never sent, not even later.",
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "What you have to report is set by Czech law, not by the app, so do not leave out payments you must report. When reporting applies to you is on [What EET 2.0 brings](/en/eet-2-0).",
            },
          ],
        },
        {
          id: "certifikat-z-pocitace",
          title: "Certificate to a terminal or from another device",
          blocks: [
            {
              kind: "paragraph",
              text: "A payment terminal cannot download the certificate file or pick it. Download it on a computer or a phone and send it to the terminal with a QR code. A certificate gets from a computer to a phone the same way.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: "Open the transfer page. On the device with the downloaded certificate, open [{siteHost}/en/eet](/en/eet).",
                },
                {
                  text: `Add the certificate. Choose the downloaded .p12 file, paste the password and tap **${enCertificate["landing.certificate.check"]}**. The page shows a QR code; keep it open.`,
                },
                {
                  text: `Open the scanner in the app. On the terminal or phone go to ${en("nav.settings")} › ${en("settings.eet.title")} › ${en("settings.eet.certificateScreen.title")} and choose ${en("settings.eet.certificateScreen.otherDevice")}. If the app asks for camera access, allow it.`,
                  shot: {
                    name: "eet-transfer",
                    alt: "The screen for a certificate from another device, with the instructions and the camera pointed at the QR code",
                  },
                },
                {
                  text: "Scan the QR code. Point the camera at it and the app shows a six-digit code.",
                },
                {
                  text: `Type the code on the page. Then tap **${enCertificate["landing.certificate.send"]}**.`,
                },
                {
                  text: `Save the certificate. In the app check that the tax ID shown is yours and tap ${en("settings.eet.certificateScreen.save")}.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Have the same account on a phone too? Upload the certificate there. It reaches the terminal by itself, like the account's other settings.",
            },
            {
              kind: "paragraph",
              text: "The certificate travels encrypted straight to the app, and the other device gets no access to your account. With the app on a phone or a computer, you can also put the download off on the portal with VYŘÍDÍM POZDĚJI and download the certificate there instead: it waits on the portal for 30 days.",
            },
          ],
        },
        {
          id: "nanecisto",
          title: "Trying it out first",
          blocks: [
            {
              kind: "paragraph",
              text: `No certificate yet, and you want to see how reporting works? On the ${en("settings.eet.certificateScreen.title")} screen, tap ${en("settings.eet.certificateScreen.trial")}. The app uses the tax administration's official test certificate and sends sales only to its test environment, so nothing is reported. While you are trying it, the till shows ${en("eet.sandbox.banner")} at the top.`,
            },
            {
              kind: "paragraph",
              text: `To go live, tap ${en("settings.eet.overview.sandbox.goLive")} in ${en("nav.settings")} › ${en("settings.eet.title")}: you upload your own certificate and check the establishment number. Sales from the test environment are never sent to the tax administration.`,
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
                "The device that took the money sends the sale in the background. The payment stays paid even when EET is unavailable, and the app keeps trying by itself until EET confirms the sale.",
                "Each device is a cash register of its own. When the device that took a payment has not sent its sale within 10 minutes, another device of the account takes over.",
                `A sale's state is on the payment's detail, in the ${en("paymentDetail.eet.title")} card: ${en("eet.status.confirmed")} with its POK code, or ${en("eet.status.pending")}. Every sale and its state is listed under ${en("settings.eet.reports.title")} in the EET settings; ${en("settings.eet.reports.filter.waiting")} there picks those EET has not confirmed yet.`,
                "Money given back is sent as a negative sale once EET has confirmed the original one.",
                `The certificate is valid for a year. The app reminds you to renew it three weeks before; upload the new one with ${en("settings.eet.overview.replaceCertificate")}.`,
                `EET gets the same number the document has. You don't have to print the POK code on receipts; the ${en("settings.receipts.eetCode.label")} switch in Receipts turns it on.`,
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
                  question: `“${enText("settings.eetPolicy.documentsOff.title")}”`,
                  answer: `EET only reports payments with a document. Open ${en("nav.settings")} › ${en("settings.receipts.title")} and tap ${en("settings.receipts.off.switchOn")}.`,
                },
                {
                  question: "Reporting won't turn on",
                  answer:
                    "The establishment number or a valid certificate is missing. The app says what to add.",
                },
                {
                  question: `“${enText("settings.eet.status.verification.title")}”`,
                  answer: `The EET page shows below it what the tax administration answered. Tap ${en("settings.eet.status.verifyAgain")}; the whole message is under ${en("settings.eet.overview.advanced.title")} › ${en("settings.eet.log.title")}.`,
                },
                {
                  question: `“${enText("settings.eet.status.verification.unit.title")}”`,
                  answer: `The tax administration accepted the message, but the number does not look like one from the portal. Tap ${en("settings.eet.setup.enable.verify.fixUnit")} and copy it from the list of establishments.`,
                },
                {
                  question: `“${enText("settings.eet.status.unanswered.title")}”`,
                  answer:
                    "Check the internet connection and keep taking payments. The app sends the sales by itself once EET is available again.",
                },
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
                  question:
                    "The terminal won't let me pick the certificate file",
                  answer:
                    "A terminal does not load the certificate from a file. Send it there from a computer or a phone [with a QR code](nastaveni-eet#certifikat-z-pocitace).",
                },
                {
                  question: "The QR code expired or the transfer stopped",
                  answer: `On the page tap **${enCertificate["landing.certificate.qr.renew"]}** or **${enCertificate["landing.certificate.restart"]}** and scan the code again. Keep the page open and check that both devices are online.`,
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
                  question: "What does the certificate cost?",
                  answer:
                    "Nothing, the tax administration issues it for free. It is valid for a year; then you generate a new one.",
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
                {
                  question: "Does the establishment number have to be exact?",
                  answer: `Yes, every sale is reported under it. It is on the portal in the list of establishments on the EVIDENCE TRŽEB tab; in the app, ${en("settings.eet.portal.where")} shows the way.`,
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
