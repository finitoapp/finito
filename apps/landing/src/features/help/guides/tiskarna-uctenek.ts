import { appLabels, appTexts, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")
const csText = appTexts("cs")
const skText = appTexts("sk")
const enText = appTexts("en")

/** The receipt printers, Bluetooth and the terminal's own, and PDFs. */
export const tiskarnaUctenek: HelpGuide = {
  category: "devices",
  updated: "2026-12-22",
  related: ["vzhled-uctenky", "uctenka-do-mobilu", "platby-kartou"],
  content: {
    cs: {
      title: "Tiskárna účtenek",
      description:
        "Jaká tiskárna funguje, jak ji připojit v telefonu i v prohlížeči, jak nastavit znaky a logo, co se tiskne a jak doklad předat bez tiskárny.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                "Tiskne se na přenosnou termotiskárnu ESC/POS na papír 58 mm přes Bluetooth, nebo na vestavěnou tiskárnu terminálu NEXGO N92.",
                `Bluetooth tiskárnu nejdřív spárujete v nastavení Bluetooth v telefonu, pak ji vyberete v ${cs("nav.settings")} › ${cs("settings.receiptPrinter.title")}.`,
                "Tiskárnu si volí každé zařízení samo. Volba se nesynchronizuje na ostatní zařízení podniku.",
                `Tiskne se daňový doklad, a jen když klepnete na ${cs("paymentDetail.taxDocument.print")}. Sám od sebe se netiskne nic.`,
                "Tisk nikdy nezmění platbu, účet ani doklad. Nepovedený tisk prostě zopakujete.",
                `Bez tiskárny doklad vytisknete z prohlížeče nebo pošlete jako PDF.`,
              ],
            },
          ],
        },
        {
          id: "jaka-tiskarna",
          title: "Jaká tiskárna funguje",
          blocks: [
            {
              kind: "paragraph",
              text: "Hodí se malá přenosná termotiskárna na papír 58 mm, která rozumí příkazům ESC/POS a připojí se přes Bluetooth. Takových prodávají obchody spoustu. Vyzkoušené jsou DIR-E58V a Goojprt PT-210.",
            },
            {
              kind: "list",
              items: [
                "V aplikaci pro Android se tiskárna připojí přes klasický Bluetooth (sériový port).",
                "V prohlížeči přes Bluetooth LE, nebo přes sériový port Bluetooth, podle toho, co prohlížeč umí.",
                "Doklad má na řádku 32 znaků, což je šíře papíru 58 mm. Tiskárna tak žádný řádek nezalomí sama.",
              ],
            },
          ],
        },
        {
          id: "pripojeni",
          title: "Jak tiskárnu připojit v aplikaci pro Android",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: "Zapněte tiskárnu a spárujte ji v nastavení Bluetooth v Androidu. PIN najdete v jejím návodu, často je to 0000. Aplikace sama tiskárny nehledá ani nepáruje.",
                },
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.receiptPrinter.title")}. Řádek je v části ${cs("settings.salesGroup")}.`,
                },
                {
                  text: `Vyberte tiskárnu ze seznamu spárovaných zařízení. Při prvním použití aplikace požádá o oprávnění Zařízení v okolí. Když tiskárnu v seznamu nevidíte, klepněte na ${cs("settings.receiptPrinter.showAll")}: levná tiskárna se někdy neohlásí jako tiskárna a v seznamu je jako ${cs("settings.receiptPrinter.notPrinter")}.`,
                },
                {
                  text: `Klepněte na ${cs("settings.receiptPrinter.testPage")} a podle ní nastavte ${cs("settings.receiptPrinter.charset.title")}, viz níže.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: `Když s telefonem není spárovaná žádná tiskárna, stránka nabídne ${cs("settings.receiptPrinter.openBluetoothSettings")}. Tiskárnu přestanete používat tlačítkem ${cs("settings.receiptPrinter.remove")}.`,
            },
            {
              kind: "note",
              tone: "tip",
              text: "Každý telefon si vybírá tiskárnu sám, takže v podniku s více zařízeními ji spárujte a vyberte na každém, ze kterého chcete tisknout. Víc v návodu [Více zařízení, PIN a oprávnění](vice-zarizeni).",
            },
          ],
        },
        {
          id: "prohlizec",
          title: "Tiskárna v prohlížeči",
          blocks: [
            {
              kind: "paragraph",
              text: `Webová verze tiskne v prohlížeči, který umí Bluetooth, třeba v Chrome na počítači nebo na Androidu. Prohlížeč, který Bluetooth nemá, řádek ${cs("settings.receiptPrinter.title")} v nastavení vůbec neukáže.`,
            },
            {
              kind: "steps",
              items: [
                {
                  text: `V ${cs("nav.settings")} › ${cs("settings.receiptPrinter.title")} klepněte na ${cs("settings.receiptPrinter.choosePrinter")}. Prohlížeč otevře své okno se zařízeními v okolí a tiskárnu vyberete v něm.`,
                },
                {
                  text: `Když tam tiskárna není, zkuste ${cs("settings.receiptPrinter.connectAnotherWay")}. To je spojení přes sériový port Bluetooth pro tiskárny, které Bluetooth LE neumí. Na Macu se přes něj tisknout nemusí podařit.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: `Chrome po obnovení stránky tiskárnu připojenou přes Bluetooth LE zapomene a první tisk se na ni zeptá znovu. Stránka tiskárny pak ukáže radu „${csText("settings.receiptPrinter.bluetoothFlag.title")}“: tlačítkem ${cs("settings.receiptPrinter.bluetoothFlag.copy")} si zkopírujete adresu nastavení Chrome, zapnete tam „Use the new permissions backend for Web Bluetooth“ a Chrome restartujete.`,
            },
          ],
        },
        {
          id: "znaky",
          title: "Znaky a zkušební stránka",
          blocks: [
            {
              kind: "paragraph",
              text: `Levné tiskárny nemají stejnou sadu znaků, a tak se česká písmena na každé tisknou jinak. V části ${cs("settings.receiptPrinter.charset.title")} vyberete, jak je tiskárna dostává:`,
            },
            {
              kind: "list",
              items: [
                `${cs("settings.receiptPrinter.charset.windows1250.title")}: ${csText("settings.receiptPrinter.charset.windows1250.description")} Tahle volba je výchozí.`,
                `${cs("settings.receiptPrinter.charset.cp852.title")}: ${csText("settings.receiptPrinter.charset.cp852.description")}`,
                `${cs("settings.receiptPrinter.charset.plain.title")}: ${csText("settings.receiptPrinter.charset.plain.description")}`,
              ],
            },
            {
              kind: "paragraph",
              text: `${cs("settings.receiptPrinter.testPage")} vytiskne ukázkový řádek v každé z možností, nadepsaný bez diakritiky. Vyberte tu, jejíž řádek se čte správně. Písmeno, které zvolená sada nemá, se vytiskne bez háčku a čárky a znak € jako EUR.`,
            },
            {
              kind: "note",
              tone: "warning",
              text: `Tiskárna Goojprt tiskne česká písmena až po přepnutí na Latin 2. Když zvolíte ${cs("settings.receiptPrinter.charset.cp852.title")}, objeví se karta ${cs("settings.receiptPrinter.goojprt.title")} s tlačítkem ${cs("settings.receiptPrinter.goojprt.action")}. Je experimentální a mění nastavení uložené přímo v tiskárně. Aplikace ho pošle jednou a jen po vašem potvrzení, žádný tisk ho neposílá sám. Na jiné tiskárně ho nepoužívejte.`,
            },
          ],
        },
        {
          id: "co-se-tiskne",
          title: "Co a kdy se tiskne",
          blocks: [
            {
              kind: "paragraph",
              text: `Tiskne se doklad k platbě. Jak doklady fungují a kdy je aplikace vystaví, popisuje návod [Daňové doklady](doklady). Platba bez dokladu tlačítko ${cs("paymentDetail.taxDocument.print")} nemá.`,
            },
            {
              kind: "list",
              items: [
                `Na obrazovce ${cs("paymentWait.paid")} se tlačítko ${cs("paymentDetail.taxDocument.print")} objeví, jakmile je doklad vystavený. Na doklad čekat nemusíte, z obrazovky můžete hned odejít.`,
                `Později doklad vytisknete z detailu platby v ${cs("nav.activity")}: tlačítko ${cs("paymentDetail.taxDocument.print")} je u každého jejího dokladu.`,
                "Tlačítko se ukazuje jen na zařízení, které má vybranou tiskárnu.",
                "Jedno klepnutí vytiskne jeden doklad. Sám od sebe se netiskne nic, ani po zaplacení.",
                "Každý výtisk je tentýž doklad se stejným číslem a obsahem, bez označení kopie. Tisknout ho můžete kolikrát chcete.",
                "Název podniku a celková částka se tisknou velkým písmem, nadpis dokladu tučně.",
              ],
            },
            {
              kind: "paragraph",
              text: `Tisk nic nezapisuje. Když se nepovede, aplikace ukáže „${csText("paymentDetail.taxDocument.printFailed")}“, ale platba, účet i doklad zůstanou, jak byly. Aplikace proto ani neví, jestli zákazník papír dostal.`,
            },
          ],
        },
        {
          id: "logo",
          title: "Logo na začátku dokladu",
          blocks: [
            {
              kind: "paragraph",
              text: `Logo podniku nahrajete v ${cs("nav.settings")} › ${cs("settings.taxesGroup")} › ${cs("settings.receipts.title")} › ${cs("settings.receipts.logo.title")}. Jaké se hodí a co dalšího jde na účtence nastavit, třeba patičku s heslem k Wi-Fi, popisuje návod [Vzhled účtenky](vzhled-uctenky).`,
            },
          ],
        },
        {
          id: "bez-tiskarny",
          title: "Doklad bez tiskárny: tisk z prohlížeče a PDF",
          blocks: [
            {
              kind: "paragraph",
              text: "Každý vystavený doklad v detailu platby jde předat i bez tiskárny, třeba zákazníkovi, který chce doklad e-mailem, nebo účetní.",
            },
            {
              kind: "list",
              items: [
                `Ve webové verzi klepněte na ${cs("paymentDetail.taxDocument.printInBrowser")}. Otevře se tiskové okno prohlížeče, kde doklad vytisknete na kteroukoli tiskárnu, nebo ho uložíte jako PDF.`,
                `V aplikaci pro Android klepněte na ${cs("paymentDetail.taxDocument.sharePdf")} a PDF pošlete, kam potřebujete.`,
                "Výtisk i PDF jsou široké 58 mm a vypadají stejně jako doklad z termotiskárny, logem počínaje.",
              ],
            },
          ],
        },
        {
          id: "terminal",
          title: "Vestavěná tiskárna terminálu",
          blocks: [
            {
              kind: "paragraph",
              text: "Na terminálu NEXGO N92 tiskne {appName} doklady rovnou na jeho tiskárně. Stačí mít {appName} ze Switchio Store, nic se nepáruje ani nenastavuje.",
            },
            {
              kind: "list",
              items: [
                `V ${cs("nav.settings")} › ${cs("settings.receiptPrinter.title")} je vybraná ${cs("settings.receiptPrinter.builtIn")}. ${cs("settings.receiptPrinter.otherPrinter")} místo ní připojí tiskárnu přes Bluetooth.`,
                "Česká písmena tiskne správně sama, sadu znaků nevybíráte.",
                `Tiskne se stejně jako jinde, až po klepnutí na ${cs("paymentDetail.taxDocument.print")}.`,
                "{appName} z Google Play a jiné terminály vestavěnou tiskárnu nepoužívají, tam připojte tiskárnu přes Bluetooth.",
                "Potvrzení o platbě kartou tiskne SwitchioPay podle svého nastavení. Doklad od {appNameGen} nenahrazuje. Víc v návodu [Platby kartou](platby-kartou).",
              ],
            },
          ],
        },
        {
          id: "kdyz-neco-nejde",
          title: "Když tisk nejde",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: `„${csText("settings.receiptPrinter.failure.bluetoothOff")}“`,
                  answer: `Zapněte Bluetooth, nejrychleji tlačítkem ${cs("settings.receiptPrinter.openBluetoothSettings")}, a klepněte na ${cs("settings.receiptPrinter.tryAgain")}.`,
                },
                {
                  question: `„${csText("settings.receiptPrinter.failure.permissionDenied")}“`,
                  answer: `Klepněte na ${cs("settings.receiptPrinter.openAppSettings")} a v oprávněních povolte Zařízení v okolí.`,
                },
                {
                  question: `„${csText("settings.receiptPrinter.failure.noAnswer")}“`,
                  answer:
                    "Tiskárna do 15 sekund neodpověděla. Bývá vypnutá, uspaná, daleko, nebo jí došel papír či baterie. Zapněte ji, přineste blíž a zkuste to znovu.",
                },
                {
                  question: `„${csText("settings.receiptPrinter.failure.outOfPaper")}“`,
                  answer:
                    "Hlásí to tiskárna terminálu. Doklad zůstal uložený, po výměně papíru ho vytisknete znovu.",
                },
                {
                  question: `„${csText("settings.receiptPrinter.failure.notPaired")}“`,
                  answer:
                    "Tiskárnu někdo odebral ze spárovaných zařízení v Androidu. Spárujte ji znovu, nebo v aplikaci vyberte jinou.",
                },
                {
                  question: `„${csText("settings.receiptPrinter.failure.accessWithdrawn")}“`,
                  answer: `Prohlížeč tiskárnu zapomněl. Klepněte na ${cs("settings.receiptPrinter.choosePrinter")} a vyberte ji znovu.`,
                },
                {
                  question: "Místo písmen s háčky tiskárna tiskne nesmysly",
                  answer: `Vytiskněte zkušební stránku a v části ${cs("settings.receiptPrinter.charset.title")} vyberte možnost, jejíž řádek se čte správně. Když se nečte žádný, zvolte ${cs("settings.receiptPrinter.charset.plain.title")}.`,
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
                  question: "Můžou na jednu tiskárnu tisknout dva telefony?",
                  answer:
                    "Ano, když ji každý z nich má spárovanou a vybranou. Volba tiskárny se mezi zařízeními nesynchronizuje.",
                },
                {
                  question: "Vytiskne aplikace účtenku sama po každé platbě?",
                  answer: `Ne. Doklad se tiskne jen na klepnutí na ${cs("paymentDetail.taxDocument.print")}, papír tak dostane jen ten, kdo ho chce. Nabídnout můžete i [účtenku do mobilu](uctenka-do-mobilu).`,
                },
                {
                  question: "Je vytištěný doklad znovu kopie?",
                  answer:
                    "Ne, je to tentýž doklad se stejným číslem. Označení kopie nenese.",
                },
                {
                  question: "Tiskne aplikace přes Wi-Fi nebo kabel?",
                  answer:
                    "Na termotiskárnu tiskne jen přes Bluetooth. Na jinou tiskárnu vytisknete doklad z prohlížeče, nebo ho pošlete jako PDF.",
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Tlačiareň bločkov",
      description:
        "Aká tlačiareň funguje, ako ju pripojiť v telefóne aj v prehliadači, ako nastaviť znaky a logo, čo sa tlačí a ako doklad odovzdať bez tlačiarne.",
      sections: [
        {
          id: "v-kostce",
          title: "V kocke",
          blocks: [
            {
              kind: "list",
              items: [
                "Tlačí sa na prenosnú termotlačiareň ESC/POS na papier 58 mm cez Bluetooth, alebo na vstavanú tlačiareň terminálu NEXGO N92.",
                `Bluetooth tlačiareň najprv spárujete v nastaveniach Bluetooth v telefóne, potom ju vyberiete v ${sk("nav.settings")} › ${sk("settings.receiptPrinter.title")}.`,
                "Tlačiareň si volí každé zariadenie samo. Voľba sa nesynchronizuje na ostatné zariadenia podniku.",
                `Tlačí sa daňový doklad, a len keď ťuknete na ${sk("paymentDetail.taxDocument.print")}. Samo od seba sa netlačí nič.`,
                "Tlač nikdy nezmení platbu, účet ani doklad. Nepodarenú tlač jednoducho zopakujete.",
                "Bez tlačiarne doklad vytlačíte z prehliadača alebo pošlete ako PDF.",
              ],
            },
          ],
        },
        {
          id: "jaka-tiskarna",
          title: "Aká tlačiareň funguje",
          blocks: [
            {
              kind: "paragraph",
              text: "Hodí sa malá prenosná termotlačiareň na papier 58 mm, ktorá rozumie príkazom ESC/POS a pripojí sa cez Bluetooth. Takých predávajú obchody veľa. Vyskúšané sú DIR-E58V a Goojprt PT-210.",
            },
            {
              kind: "list",
              items: [
                "V aplikácii pre Android sa tlačiareň pripojí cez klasický Bluetooth (sériový port).",
                "V prehliadači cez Bluetooth LE, alebo cez sériový port Bluetooth, podľa toho, čo prehliadač vie.",
                "Doklad má na riadku 32 znakov, čo je šírka papiera 58 mm. Tlačiareň tak žiadny riadok nezalomí sama.",
              ],
            },
          ],
        },
        {
          id: "pripojeni",
          title: "Ako tlačiareň pripojiť v aplikácii pre Android",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: "Zapnite tlačiareň a spárujte ju v nastaveniach Bluetooth v Androide. PIN nájdete v jej návode, často je to 0000. Aplikácia sama tlačiarne nehľadá ani nepáruje.",
                },
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.receiptPrinter.title")}. Riadok je v časti ${sk("settings.salesGroup")}.`,
                },
                {
                  text: `Vyberte tlačiareň zo zoznamu spárovaných zariadení. Pri prvom použití aplikácia požiada o povolenie Zariadenia v okolí. Keď tlačiareň v zozname nevidíte, ťuknite na ${sk("settings.receiptPrinter.showAll")}: lacná tlačiareň sa niekedy neohlási ako tlačiareň a v zozname je ako ${sk("settings.receiptPrinter.notPrinter")}.`,
                },
                {
                  text: `Ťuknite na ${sk("settings.receiptPrinter.testPage")} a podľa nej nastavte ${sk("settings.receiptPrinter.charset.title")}, pozri nižšie.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: `Keď s telefónom nie je spárovaná žiadna tlačiareň, stránka ponúkne ${sk("settings.receiptPrinter.openBluetoothSettings")}. Tlačiareň prestanete používať tlačidlom ${sk("settings.receiptPrinter.remove")}.`,
            },
            {
              kind: "note",
              tone: "tip",
              text: "Každý telefón si vyberá tlačiareň sám, takže v podniku s viacerými zariadeniami ju spárujte a vyberte na každom, z ktorého chcete tlačiť. Viac v návode [Viac zariadení, PIN a oprávnenia](vice-zarizeni).",
            },
          ],
        },
        {
          id: "prohlizec",
          title: "Tlačiareň v prehliadači",
          blocks: [
            {
              kind: "paragraph",
              text: `Webová verzia tlačí v prehliadači, ktorý vie Bluetooth, napríklad v Chrome na počítači alebo na Androide. Prehliadač, ktorý Bluetooth nemá, riadok ${sk("settings.receiptPrinter.title")} v nastaveniach vôbec neukáže.`,
            },
            {
              kind: "steps",
              items: [
                {
                  text: `V ${sk("nav.settings")} › ${sk("settings.receiptPrinter.title")} ťuknite na ${sk("settings.receiptPrinter.choosePrinter")}. Prehliadač otvorí svoje okno so zariadeniami v okolí a tlačiareň vyberiete v ňom.`,
                },
                {
                  text: `Keď tam tlačiareň nie je, skúste ${sk("settings.receiptPrinter.connectAnotherWay")}. To je spojenie cez sériový port Bluetooth pre tlačiarne, ktoré Bluetooth LE nevedia. Na Macu sa cez neho tlačiť nemusí podariť.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: `Chrome po obnovení stránky tlačiareň pripojenú cez Bluetooth LE zabudne a prvá tlač sa na ňu opýta znova. Stránka tlačiarne potom ukáže radu „${skText("settings.receiptPrinter.bluetoothFlag.title")}“: tlačidlom ${sk("settings.receiptPrinter.bluetoothFlag.copy")} si skopírujete adresu nastavení Chrome, zapnete tam „Use the new permissions backend for Web Bluetooth“ a Chrome reštartujete.`,
            },
          ],
        },
        {
          id: "znaky",
          title: "Znaky a skúšobná strana",
          blocks: [
            {
              kind: "paragraph",
              text: `Lacné tlačiarne nemajú rovnakú sadu znakov, a tak sa slovenské písmená na každej tlačia inak. V časti ${sk("settings.receiptPrinter.charset.title")} vyberiete, ako ich tlačiareň dostáva:`,
            },
            {
              kind: "list",
              items: [
                `${sk("settings.receiptPrinter.charset.windows1250.title")}: ${skText("settings.receiptPrinter.charset.windows1250.description")} Táto voľba je predvolená.`,
                `${sk("settings.receiptPrinter.charset.cp852.title")}: ${skText("settings.receiptPrinter.charset.cp852.description")}`,
                `${sk("settings.receiptPrinter.charset.plain.title")}: ${skText("settings.receiptPrinter.charset.plain.description")}`,
              ],
            },
            {
              kind: "paragraph",
              text: `${sk("settings.receiptPrinter.testPage")} vytlačí ukážkový riadok v každej z možností, nadpísaný bez diakritiky. Vyberte tú, ktorej riadok sa číta správne. Písmeno, ktoré zvolená sada nemá, sa vytlačí bez mäkčeňa a dĺžňa a znak € ako EUR.`,
            },
            {
              kind: "note",
              tone: "warning",
              text: `Tlačiareň Goojprt tlačí slovenské písmená až po prepnutí na Latin 2. Keď zvolíte ${sk("settings.receiptPrinter.charset.cp852.title")}, objaví sa karta ${sk("settings.receiptPrinter.goojprt.title")} s tlačidlom ${sk("settings.receiptPrinter.goojprt.action")}. Je experimentálne a mení nastavenie uložené priamo v tlačiarni. Aplikácia ho pošle raz a len po vašom potvrdení, žiadna tlač ho neposiela sama. Na inej tlačiarni ho nepoužívajte.`,
            },
          ],
        },
        {
          id: "co-se-tiskne",
          title: "Čo a kedy sa tlačí",
          blocks: [
            {
              kind: "paragraph",
              text: `Tlačí sa doklad k platbe. Ako doklady fungujú a kedy ich aplikácia vystaví, opisuje návod [Daňové doklady](doklady). Platba bez dokladu tlačidlo ${sk("paymentDetail.taxDocument.print")} nemá.`,
            },
            {
              kind: "list",
              items: [
                `Na obrazovke ${sk("paymentWait.paid")} sa tlačidlo ${sk("paymentDetail.taxDocument.print")} objaví, len čo je doklad vystavený. Na doklad čakať nemusíte, z obrazovky môžete hneď odísť.`,
                `Neskôr doklad vytlačíte z detailu platby v ${sk("nav.activity")}: tlačidlo ${sk("paymentDetail.taxDocument.print")} je pri každom jej doklade.`,
                "Tlačidlo sa ukazuje len na zariadení, ktoré má vybranú tlačiareň.",
                "Jedno ťuknutie vytlačí jeden doklad. Samo od seba sa netlačí nič, ani po zaplatení.",
                "Každý výtlačok je ten istý doklad s rovnakým číslom a obsahom, bez označenia kópie. Tlačiť ho môžete koľkokrát chcete.",
                "Názov podniku a celková suma sa tlačia veľkým písmom, nadpis dokladu tučne.",
              ],
            },
            {
              kind: "paragraph",
              text: `Tlač nič nezapisuje. Keď sa nepodarí, aplikácia ukáže „${skText("paymentDetail.taxDocument.printFailed")}“, ale platba, účet aj doklad zostanú, ako boli. Aplikácia preto ani nevie, či zákazník papier dostal.`,
            },
          ],
        },
        {
          id: "logo",
          title: "Logo na začiatku dokladu",
          blocks: [
            {
              kind: "paragraph",
              text: `Logo podniku nahráte v ${sk("nav.settings")} › ${sk("settings.taxesGroup")} › ${sk("settings.receipts.title")} › ${sk("settings.receipts.logo.title")}. Aké sa hodí a čo ďalšie sa na účtenke dá nastaviť, napríklad päta s heslom k Wi-Fi, opisuje návod [Vzhľad účtenky](vzhled-uctenky).`,
            },
          ],
        },
        {
          id: "bez-tiskarny",
          title: "Doklad bez tlačiarne: tlač z prehliadača a PDF",
          blocks: [
            {
              kind: "paragraph",
              text: "Každý vystavený doklad v detaile platby sa dá odovzdať aj bez tlačiarne, napríklad zákazníkovi, ktorý chce doklad e-mailom, alebo účtovníčke.",
            },
            {
              kind: "list",
              items: [
                `Vo webovej verzii ťuknite na ${sk("paymentDetail.taxDocument.printInBrowser")}. Otvorí sa tlačové okno prehliadača, kde doklad vytlačíte na ktorúkoľvek tlačiareň, alebo ho uložíte ako PDF.`,
                `V aplikácii pre Android ťuknite na ${sk("paymentDetail.taxDocument.sharePdf")} a PDF pošlite, kam potrebujete.`,
                "Výtlačok aj PDF sú široké 58 mm a vyzerajú rovnako ako doklad z termotlačiarne, logom počnúc.",
              ],
            },
          ],
        },
        {
          id: "terminal",
          title: "Vstavaná tlačiareň terminálu",
          blocks: [
            {
              kind: "paragraph",
              text: "Na termináli NEXGO N92 tlačí {appName} doklady priamo na jeho tlačiarni. Stačí mať {appName} zo Switchio Store, nič sa nepáruje ani nenastavuje.",
            },
            {
              kind: "list",
              items: [
                `V ${sk("nav.settings")} › ${sk("settings.receiptPrinter.title")} je vybraná ${sk("settings.receiptPrinter.builtIn")}. ${sk("settings.receiptPrinter.otherPrinter")} namiesto nej pripojí tlačiareň cez Bluetooth.`,
                "České a slovenské písmená tlačí správne sama, sadu znakov nevyberáte.",
                `Tlačí sa rovnako ako inde, až po ťuknutí na ${sk("paymentDetail.taxDocument.print")}.`,
                "{appName} z Google Play a iné terminály vstavanú tlačiareň nepoužívajú, tam pripojte tlačiareň cez Bluetooth.",
                "Potvrdenie o platbe kartou tlačí SwitchioPay podľa svojho nastavenia. Doklad od {appNameGen} nenahrádza. Viac v návode [Platby kartou](platby-kartou).",
              ],
            },
          ],
        },
        {
          id: "kdyz-neco-nejde",
          title: "Keď tlač nejde",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: `„${skText("settings.receiptPrinter.failure.bluetoothOff")}“`,
                  answer: `Zapnite Bluetooth, najrýchlejšie tlačidlom ${sk("settings.receiptPrinter.openBluetoothSettings")}, a ťuknite na ${sk("settings.receiptPrinter.tryAgain")}.`,
                },
                {
                  question: `„${skText("settings.receiptPrinter.failure.permissionDenied")}“`,
                  answer: `Ťuknite na ${sk("settings.receiptPrinter.openAppSettings")} a v povoleniach povoľte Zariadenia v okolí.`,
                },
                {
                  question: `„${skText("settings.receiptPrinter.failure.noAnswer")}“`,
                  answer:
                    "Tlačiareň do 15 sekúnd neodpovedala. Býva vypnutá, uspaná, ďaleko, alebo jej došiel papier či batéria. Zapnite ju, prineste bližšie a skúste to znova.",
                },
                {
                  question: `„${skText("settings.receiptPrinter.failure.outOfPaper")}“`,
                  answer:
                    "Hlási to tlačiareň terminálu. Doklad zostal uložený, po výmene papiera ho vytlačíte znova.",
                },
                {
                  question: `„${skText("settings.receiptPrinter.failure.notPaired")}“`,
                  answer:
                    "Tlačiareň niekto odobral zo spárovaných zariadení v Androide. Spárujte ju znova, alebo v aplikácii vyberte inú.",
                },
                {
                  question: `„${skText("settings.receiptPrinter.failure.accessWithdrawn")}“`,
                  answer: `Prehliadač tlačiareň zabudol. Ťuknite na ${sk("settings.receiptPrinter.choosePrinter")} a vyberte ju znova.`,
                },
                {
                  question:
                    "Namiesto písmen s mäkčeňmi tlačiareň tlačí nezmysly",
                  answer: `Vytlačte skúšobnú stranu a v časti ${sk("settings.receiptPrinter.charset.title")} vyberte možnosť, ktorej riadok sa číta správne. Keď sa nečíta žiadny, zvoľte ${sk("settings.receiptPrinter.charset.plain.title")}.`,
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
                  question: "Môžu na jednu tlačiareň tlačiť dva telefóny?",
                  answer:
                    "Áno, keď ju každý z nich má spárovanú a vybranú. Voľba tlačiarne sa medzi zariadeniami nesynchronizuje.",
                },
                {
                  question: "Vytlačí aplikácia bloček sama po každej platbe?",
                  answer: `Nie. Doklad sa tlačí len po ťuknutí na ${sk("paymentDetail.taxDocument.print")}, papier tak dostane len ten, kto ho chce. Ponúknuť môžete aj [účtenku do mobilu](uctenka-do-mobilu).`,
                },
                {
                  question: "Je znova vytlačený doklad kópia?",
                  answer:
                    "Nie, je to ten istý doklad s rovnakým číslom. Označenie kópie nenesie.",
                },
                {
                  question: "Tlačí aplikácia cez Wi-Fi alebo kábel?",
                  answer:
                    "Na termotlačiareň tlačí len cez Bluetooth. Na inú tlačiareň vytlačíte doklad z prehliadača, alebo ho pošlete ako PDF.",
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Receipt printer",
      description:
        "Which printer works, how to connect it on a phone and in a browser, how to set its characters and your logo, what prints, and how to hand over a document without a printer.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                "The app prints on a portable ESC/POS thermal printer with 58 mm paper over Bluetooth, or on the built-in printer of a NEXGO N92 terminal.",
                `Pair a Bluetooth printer in the phone's Bluetooth settings first, then choose it under ${en("nav.settings")} › ${en("settings.receiptPrinter.title")}.`,
                "Each device chooses its own printer. The choice never syncs to the business's other devices.",
                `What prints is the tax document, and only when you tap ${en("paymentDetail.taxDocument.print")}. Nothing prints by itself.`,
                "A print never changes a payment, a bill or a document. If a print fails, just print again.",
                "Without a printer, print the document from the browser or send it as a PDF.",
              ],
            },
          ],
        },
        {
          id: "jaka-tiskarna",
          title: "Which printer works",
          blocks: [
            {
              kind: "paragraph",
              text: "A small portable thermal printer for 58 mm paper that understands ESC/POS commands and connects over Bluetooth. Shops sell plenty of them. The DIR-E58V and the Goojprt PT-210 have been tried.",
            },
            {
              kind: "list",
              items: [
                "The Android app connects to the printer over classic Bluetooth (serial port).",
                "A browser connects over Bluetooth LE, or over the Bluetooth serial port, whichever it supports.",
                "A document is 32 characters wide, the width of 58 mm paper, so the printer never wraps a row by itself.",
              ],
            },
          ],
        },
        {
          id: "pripojeni",
          title: "Connecting the printer in the Android app",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: "Turn the printer on and pair it in Android's Bluetooth settings. Its manual gives the PIN, often 0000. The app does not search for printers or pair them itself.",
                },
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.receiptPrinter.title")}. The row is under ${en("settings.salesGroup")}.`,
                },
                {
                  text: `Choose the printer from the paired devices. On first use the app asks for the Nearby devices permission. If the printer is not listed, tap ${en("settings.receiptPrinter.showAll")}: a cheap printer sometimes does not announce itself as a printer and shows as ${en("settings.receiptPrinter.notPrinter")}.`,
                },
                {
                  text: `Tap ${en("settings.receiptPrinter.testPage")} and use it to set ${en("settings.receiptPrinter.charset.title")}, see below.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: `When no printer is paired with the phone, the page offers ${en("settings.receiptPrinter.openBluetoothSettings")}. To stop using a printer, tap ${en("settings.receiptPrinter.remove")}.`,
            },
            {
              kind: "note",
              tone: "tip",
              text: "Each phone chooses its printer on its own, so in a business with several devices pair and choose it on every one you want to print from. More in [Several devices, PIN and permissions](vice-zarizeni).",
            },
          ],
        },
        {
          id: "prohlizec",
          title: "The printer in a browser",
          blocks: [
            {
              kind: "paragraph",
              text: `The web version prints from a browser that supports Bluetooth, such as Chrome on a computer or on Android. A browser without Bluetooth does not show the ${en("settings.receiptPrinter.title")} row in Settings at all.`,
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Under ${en("nav.settings")} › ${en("settings.receiptPrinter.title")}, tap ${en("settings.receiptPrinter.choosePrinter")}. The browser opens its own window of nearby devices, and you choose the printer there.`,
                },
                {
                  text: `If the printer is not there, try ${en("settings.receiptPrinter.connectAnotherWay")}. That connects over the Bluetooth serial port, for printers without Bluetooth LE. On a Mac, printing this way may not work.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: `After a page reload, Chrome forgets a printer connected over Bluetooth LE, and the first print asks for it again. The printer page then shows the hint “${enText("settings.receiptPrinter.bluetoothFlag.title")}”: ${en("settings.receiptPrinter.bluetoothFlag.copy")} copies the address of the Chrome setting, where you turn on “Use the new permissions backend for Web Bluetooth” and restart Chrome.`,
            },
          ],
        },
        {
          id: "znaky",
          title: "Characters and the test page",
          blocks: [
            {
              kind: "paragraph",
              text: `Cheap printers do not share one character set, so Czech and Slovak letters print differently on each. Under ${en("settings.receiptPrinter.charset.title")} you choose how the printer receives them:`,
            },
            {
              kind: "list",
              items: [
                `${en("settings.receiptPrinter.charset.windows1250.title")}: ${enText("settings.receiptPrinter.charset.windows1250.description")} This is the default.`,
                `${en("settings.receiptPrinter.charset.cp852.title")}: ${enText("settings.receiptPrinter.charset.cp852.description")}`,
                `${en("settings.receiptPrinter.charset.plain.title")}: ${enText("settings.receiptPrinter.charset.plain.description")}`,
              ],
            },
            {
              kind: "paragraph",
              text: `${en("settings.receiptPrinter.testPage")} prints a sample line in each option, labeled without diacritics. Choose the one whose line reads right. A letter the chosen set lacks prints without its accent, and € prints as EUR.`,
            },
            {
              kind: "note",
              tone: "warning",
              text: `A Goojprt printer prints Czech and Slovak letters only once switched to Latin 2. When you choose ${en("settings.receiptPrinter.charset.cp852.title")}, a ${en("settings.receiptPrinter.goojprt.title")} card appears with ${en("settings.receiptPrinter.goojprt.action")}. It is experimental and changes a setting stored in the printer itself. The app sends it once, only after you confirm, and no print ever sends it. Do not use it on another printer.`,
            },
          ],
        },
        {
          id: "co-se-tiskne",
          title: "What prints and when",
          blocks: [
            {
              kind: "paragraph",
              text: `What prints is the payment's document. How documents work and when the app issues them is in [Tax documents](doklady). A payment without a document has no ${en("paymentDetail.taxDocument.print")} button.`,
            },
            {
              kind: "list",
              items: [
                `On the ${en("paymentWait.paid")} screen, ${en("paymentDetail.taxDocument.print")} appears as soon as the document is issued. You need not wait for it; you can leave the screen at once.`,
                `Later, print the document from the payment's detail in ${en("nav.activity")}: each of its documents has a ${en("paymentDetail.taxDocument.print")} button.`,
                "The button shows only on a device that has a printer chosen.",
                "One tap prints one document. Nothing prints by itself, not even after a payment.",
                "Every print is the same document with the same number and content, with no copy mark. Print it as often as you need.",
                "The business's name and the total print in large type, the document's heading in bold.",
              ],
            },
            {
              kind: "paragraph",
              text: `A print records nothing. If it fails, the app says “${enText("paymentDetail.taxDocument.printFailed")}”, but the payment, the bill and the document stay as they were. That is also why the app does not know whether the guest got the paper.`,
            },
          ],
        },
        {
          id: "logo",
          title: "Your logo at the top of a document",
          blocks: [
            {
              kind: "paragraph",
              text: `Upload your business's logo under ${en("nav.settings")} › ${en("settings.taxesGroup")} › ${en("settings.receipts.title")} › ${en("settings.receipts.logo.title")}. Which logo works best, and what else a receipt can carry, such as a footer with the Wi-Fi password, is in [How the receipt looks](vzhled-uctenky).`,
            },
          ],
        },
        {
          id: "bez-tiskarny",
          title: "A document without a printer: browser print and PDF",
          blocks: [
            {
              kind: "paragraph",
              text: "Every issued document in a payment's detail can be handed over without a printer too, for a guest who wants it by e-mail, or for your accountant.",
            },
            {
              kind: "list",
              items: [
                `In the web version, tap ${en("paymentDetail.taxDocument.printInBrowser")}. The browser's print window opens, where you print the document on any printer or save it as a PDF.`,
                `In the Android app, tap ${en("paymentDetail.taxDocument.sharePdf")} and send the PDF wherever you need.`,
                "The printout and the PDF are 58 mm wide and look the same as the thermal printer's document, logo included.",
              ],
            },
          ],
        },
        {
          id: "terminal",
          title: "The terminal's built-in printer",
          blocks: [
            {
              kind: "paragraph",
              text: "On a NEXGO N92 terminal, {appName} prints documents straight on the terminal's own printer. All it takes is {appName} from the Switchio Store; there is nothing to pair or set up.",
            },
            {
              kind: "list",
              items: [
                `${en("nav.settings")} › ${en("settings.receiptPrinter.title")} has ${en("settings.receiptPrinter.builtIn")} chosen. ${en("settings.receiptPrinter.otherPrinter")} connects a Bluetooth printer instead.`,
                "It prints Czech letters right by itself, with no character set to choose.",
                `It prints as anywhere else, only when you tap ${en("paymentDetail.taxDocument.print")}.`,
                "{appName} from Google Play and other terminals do not use the built-in printer; connect a Bluetooth one there.",
                "SwitchioPay prints the card slip, as its own settings say. It does not replace the document from {appName}. More in [Card payments](platby-kartou).",
              ],
            },
          ],
        },
        {
          id: "kdyz-neco-nejde",
          title: "When printing fails",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: `“${enText("settings.receiptPrinter.failure.bluetoothOff")}”`,
                  answer: `Turn Bluetooth on, quickest through ${en("settings.receiptPrinter.openBluetoothSettings")}, and tap ${en("settings.receiptPrinter.tryAgain")}.`,
                },
                {
                  question: `“${enText("settings.receiptPrinter.failure.permissionDenied")}”`,
                  answer: `Tap ${en("settings.receiptPrinter.openAppSettings")} and allow Nearby devices in the permissions.`,
                },
                {
                  question: `“${enText("settings.receiptPrinter.failure.noAnswer")}”`,
                  answer:
                    "The printer gave no answer within 15 seconds. It is usually off, asleep, too far away, or out of paper or battery. Turn it on, bring it closer and try again.",
                },
                {
                  question: `“${enText("settings.receiptPrinter.failure.outOfPaper")}”`,
                  answer:
                    "The terminal's printer says so. The document is saved; print it again once the paper is replaced.",
                },
                {
                  question: `“${enText("settings.receiptPrinter.failure.notPaired")}”`,
                  answer:
                    "The printer was removed from Android's paired devices. Pair it again, or choose another one in the app.",
                },
                {
                  question: `“${enText("settings.receiptPrinter.failure.accessWithdrawn")}”`,
                  answer: `The browser forgot the printer. Tap ${en("settings.receiptPrinter.choosePrinter")} and choose it again.`,
                },
                {
                  question:
                    "The printer prints gibberish instead of accented letters",
                  answer: `Print the test page and under ${en("settings.receiptPrinter.charset.title")} choose the option whose line reads right. If none does, choose ${en("settings.receiptPrinter.charset.plain.title")}.`,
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
                  question: "Can two phones print on one printer?",
                  answer:
                    "Yes, when each of them has it paired and chosen. The printer choice does not sync between devices.",
                },
                {
                  question: "Does the app print a receipt after every payment?",
                  answer: `No. A document prints only when you tap ${en("paymentDetail.taxDocument.print")}. That way only those who want paper get it. You can also offer a [receipt to phone](uctenka-do-mobilu).`,
                },
                {
                  question: "Is a document printed again a copy?",
                  answer:
                    "No, it is the same document with the same number. It carries no copy mark.",
                },
                {
                  question: "Does the app print over Wi-Fi or a cable?",
                  answer:
                    "To a thermal printer, only over Bluetooth. On any other printer, print the document from the browser, or send it as a PDF.",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
