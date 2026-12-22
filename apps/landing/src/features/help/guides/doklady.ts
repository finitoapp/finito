import { appLabels, appTexts, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")
const csText = appTexts("cs")
const skText = appTexts("sk")
const enText = appTexts("en")

/** Tax documents: receipts, invoices and corrective documents. */
export const doklady: HelpGuide = {
  category: "eet",
  updated: "2026-12-22",
  related: [
    "kdy-vystavit-doklad",
    "cislovani-dokladu",
    "vraceni-penez",
    "vzhled-uctenky",
    "podklady-pro-ucetni",
    "nastaveni-eet",
  ],
  content: {
    cs: {
      title: "Účtenky a daňové doklady",
      description:
        "Jak zapnout vystavování dokladů, kdy a na kterém zařízení doklad vznikne, co na něm je, kdy potřebuje odběratele a jak se k vrácení peněz vystaví opravný doklad.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                `Doklady zapnete v ${cs("nav.settings")} › ${cs("settings.receipts.title")}. Stačí IČO, zbytek se doplní z ARES. Jde to u českého podniku, který účtuje v korunách.`,
                "Doklad může vznikat sám ke každé platbě, jen k některým, nebo se aplikace po zaplacení zeptá. Vyberete si v návodu [Kdy vystavit doklad](kdy-vystavit-doklad).",
                "Plátce DPH vydává zjednodušený daňový doklad, neplátce doklad o zaplacení. Nad 10 000 Kč chce daňový doklad odběratele.",
                "K vrácení peněz za zboží aplikace sama vystaví opravný doklad.",
                "Zákazníkovi doklad vytisknete, pošlete jako PDF, nebo mu ho ukážete jako účtenku do mobilu.",
              ],
            },
          ],
        },
        {
          id: "zapnuti",
          title: "Jak doklady zapnout",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.taxesGroup")} › ${cs("settings.receipts.title")} a klepněte na ${cs("settings.receipts.off.switchOn")}. Zapnout a vypnout doklady smí zařízení s oprávněním ${cs("access.permission.admin")}.`,
                },
                {
                  text: "Zadejte IČO, nebo název firmy. Aplikace najde podnik v registru ARES a doplní název, sídlo, DIČ, plátcovství DPH i zápis v rejstříku. Kdo má údaje firmy už vyplněné, tyhle kroky neuvidí a doklady se zapnou hned.",
                },
                {
                  text: `Zkontrolujte, že je to vaše firma. Takhle ji uvede každý doklad. Chybějící nebo jiný údaj opravíte tlačítkem ${cs("settings.business.edit")}.`,
                },
                {
                  text: `Vyberte, kde zákazníci nakupují. Provozovnu nabídne ARES, nebo ji napíšete sami. Prodáváte-li v sídle firmy, nechte ${cs("settings.receipts.setup.premisesSeat")}.`,
                },
                {
                  text: `Klepněte na ${cs("settings.receipts.setup.switchOn")}. Stránka ${cs("settings.receipts.title")} pak ukáže, od kdy se doklady vystavují, a náhled vaší účtenky.`,
                  shot: {
                    name: "receipts-settings",
                    alt: "Stránka Účtenky se zapnutými doklady a volbou, kdy doklad vystavit",
                  },
                },
              ],
            },
            {
              kind: "paragraph",
              text: "Doklady dostanou jen platby zaplacené od toho okamžiku. Starším platbám aplikace doklad zpětně nevystaví. Když doklady vypnete a znovu zapnete, platí nový okamžik.",
            },
            {
              kind: "list",
              items: [
                `Do ARES odchází přímo z vašeho zařízení jen IČO nebo název, který napíšete.`,
                "Firma, která nahrála certifikát EET, dostane IČO rovnou z něj.",
                `Údaje firmy se zadávají jednou a platí pro všechna zařízení. Změníte je v ${cs("nav.settings")} › ${cs("settings.business.title")}, kartě úplně nahoře. Dokud jsou doklady zapnuté, nejde změnit IČO, zemi, měnu ani smazat povinný údaj. Nejdřív doklady vypněte.`,
                `V části ${cs("settings.receipts.onReceipt")} přidáte logo, provozovnu a text v patičce. Změna platí pro doklady vystavené potom.`,
                `Doklady vypnete úplně dole tlačítkem ${cs("settings.receipts.switchOff.label")}`,
              ],
            },
          ],
        },
        {
          id: "kdy-vznikne",
          title: "Kdy doklad vznikne",
          blocks: [
            {
              kind: "paragraph",
              text: "Doklad vznikne, jakmile je platba zaplacená a peníze pokryly celé zboží. Spropitné se do toho nepočítá. U hotovosti a karty je to hned po zaplacení, u převodu až ve chvíli, kdy aplikace peníze na účtu spáruje.",
            },
            {
              kind: "list",
              items: [
                `Které platby doklad dostanou samy a u kterých se aplikace zeptá, nastavíte pod ${cs("settings.documentPolicy.title")}. Podrobně to popisuje návod [Kdy vystavit doklad](kdy-vystavit-doklad).`,
                "Platba v korunách má nejvýš jeden doklad. Platba v bitcoinu ho dostane taky, částky na dokladu jsou v korunách.",
                `Platba, která přinesla méně, než žádala, doklad sama nedostane. Detail platby ukáže „${csText("paymentDetail.taxDocument.broughtLess")}“ a nabídne určit, co zaplatila (viz část Účet placený po částech).`,
                `Peníze, které přišly až po vystavení dokladu, další doklad nedostanou. Detail platby to napíše.`,
                "Zrušená platba, na kterou peníze přesto přišly, dostane doklad, až ji obsluha potvrdí jako zaplacenou.",
                "Demo účet doklady nevystavuje.",
              ],
            },
          ],
        },
        {
          id: "ktere-zarizeni",
          title: "Které zařízení doklad vystaví",
          blocks: [
            {
              kind: "paragraph",
              text: "Doklad vystaví zařízení, na kterém se platba přijala. U převodu, který aplikace spárovala sama, je to zařízení, kde platba vznikla. Když je to zařízení zrovna vypnuté nebo bez internetu, vystaví doklad, jakmile se zase připojí.",
            },
            {
              kind: "paragraph",
              text: `Jiné zařízení doklad samo nevystaví. Detail platby napíše, které zařízení ho vystaví. Když se to do 10 minut nestane, nabídne každé zařízení podniku tlačítko ${cs("paymentDetail.taxDocument.issueHere")} a platba dostane v seznamu štítek ${cs("paymentHistory.documentNotIssued")}. Stiskem vystavíte doklad na zařízení, které právě držíte. Smí to zařízení s oprávněním ${cs("access.permission.confirm")}.`,
            },
          ],
        },
        {
          id: "cislo",
          title: "Číslo dokladu",
          blocks: [
            {
              kind: "paragraph",
              text: `Každé zařízení vystavuje doklady ve vlastní číselné řadě pod svým kódem. Číslo je rok, kód zařízení a pořadí, třeba 2027-A-000042, a každý rok začíná od 1. Formát čísla, kódy zařízení a čísla plateb popisuje návod [Číslování dokladů](cislovani-dokladu).`,
            },
          ],
        },
        {
          id: "druhy",
          title: "Účtenka, nebo daňový doklad",
          blocks: [
            {
              kind: "list",
              items: [
                "Plátce DPH vydává „Zjednodušený daňový doklad“: položky se sazbou a rozpis základu a DPH podle sazeb.",
                "Neplátce vydává „Doklad o zaplacení“ s poznámkou „Neplátce DPH“, bez sazeb a bez DPH.",
                "Daňový doklad plátce má nahoře jen svůj druh. Ostatní doklady říkají, co se stalo s penězi: „Doklad o zaplacení“, „Doklad o vrácení platby“, nebo „Storno dokladu“, a pod tím druh dokladu, pokud nějaký mají.",
                "Doklad je vždy česky, ať má aplikace nastavený jakýkoli jazyk.",
              ],
            },
            {
              kind: "paragraph",
              text: `Plátci DPH počká doklad nad 10 000 Kč na odběratele. Detail platby ukáže „${csText("paymentDetail.taxDocument.wait.buyer")}“ a připomene, že daňový doklad je třeba vystavit do 15 dnů od platby. Hranice se počítá ze zboží včetně DPH. Spropitné, zaokrouhlení ani přeplatek se do ní nepočítají a přesně 10 000,00 Kč je ještě pod ní.`,
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Zákazník je firma: vyplňte ${cs("paymentDetail.taxDocument.buyer.title")} a klepněte na ${cs("paymentDetail.taxDocument.buyer.save")}. Stačí zadat IČO a zbytek se doplní z ARES. IČO se vytiskne na doklad, DIČ je nepovinné. Vznikne „Daňový doklad“ s odběratelem a cenou za kus bez DPH.`,
                },
                {
                  text: `Zákazník není firma: klepněte na ${cs("paymentDetail.taxDocument.withoutBuyer.issue")}. Vznikne „Doklad o zaplacení“ s poznámkou „Není daňovým dokladem“, bez rozpisu DPH.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: `Když si zákazník o daňový doklad řekne později, otevřete platbu a klepněte na ${cs("paymentDetail.taxDocument.afterReceipt.issue")}. Nový daňový doklad uvede, který doklad nahrazuje, a původní zůstane. Do EET se nic neposílá. Když to aplikace nenabídne, třeba protože původní doklad už opravilo vrácení peněz, napíše, že daňový doklad vystavíte mimo aplikaci.`,
            },
            {
              kind: "note",
              tone: "tip",
              text: `Odběratele, prodej bez odběratele, sazbu i položky dokladu smí zadat zařízení s oprávněním ${cs("access.permission.confirm")}. Doklad pak vystaví zařízení, na kterém je někdo zadal.`,
            },
          ],
        },
        {
          id: "co-na-dokladu-je",
          title: "Co doklad uvádí",
          blocks: [
            {
              kind: "list",
              items: [
                "Prodávajícího: obchodní firmu, sídlo, IČO, DIČ a zápis v rejstříku. Pokud se veřejný název podniku liší, je nahoře i ten.",
                "Číslo, datum a čas vystavení. Když se platilo jiný den, než platba vznikla, i den plnění.",
                "Položky, které platba zaplatila, s množstvím, cenou a slevou. U plátce DPH i sazbu a souhrn základu a DPH za každou sazbu.",
                `Prodej z klávesnice pod názvem dlaždice, kterou obsluha při prodeji vybrala. Dlaždice nastavíte v ${cs("nav.settings")} › ${cs("settings.homeScreen.title")} › ${cs("settings.keypadTiles.title")}. Prodej bez dlaždice doklad uvede jako „Zboží a služby“.`,
                "Pod součtem zboží zvlášť zaokrouhlení hotovosti, spropitné a přeplatek. Ty nevstupují do základu DPH. Nakonec vždy řádek „Zaplaceno“.",
                "Jak se platilo: hotově, kartou, převodem, nebo bitcoinem.",
                `Kód POK z EET, když v Účtenkách zapnete ${cs("settings.receipts.eetCode.label")}. Povinný není. Víc v návodu [Nastavení EET](nastaveni-eet).`,
                `Vaše logo nahoře a text v patičce, když je v Účtenkách nastavíte.`,
              ],
            },
            {
              kind: "paragraph",
              text: "Vystavený doklad se už nemění. Když později přejmenujete položku nebo změníte adresu, starý doklad zůstane, jak byl.",
            },
          ],
        },
        {
          id: "kdyz-doklad-ceka",
          title: "Když doklad čeká",
          blocks: [
            {
              kind: "paragraph",
              text: `Když něco chybí, doklad počká. Detail platby napíše, na co čeká, a v seznamu plateb má platba štítek ${cs("activity.attention.missingDocument")}.`,
            },
            {
              kind: "faq",
              items: [
                {
                  question: `„${csText("paymentDetail.taxDocument.wait.identity").replace(": {values}.", "")}“`,
                  answer: `Chybí údaj podniku. Doplňte ho v ${cs("nav.settings")} › ${cs("settings.business.title")} a doklad se vystaví sám.`,
                },
                {
                  question: `„${csText("paymentDetail.taxDocument.wait.lineWithoutRate").replace(" {lines}.", " …")}“`,
                  answer: `Plátce DPH prodal položku bez sazby. Klepněte na ${cs("paymentDetail.taxDocument.chooseRates")} a vyberte ji. Účet ani katalog se tím nezmění.`,
                },
                {
                  question: `„${csText("paymentDetail.taxDocument.wait.buyer")}“`,
                  answer:
                    "Zadejte odběratele, nebo vystavte doklad bez něj. Viz výše.",
                },
                {
                  question: `„${csText("paymentDetail.taxDocument.wait.items")}“`,
                  answer:
                    "Účet se platil po částech a aplikace neví, co zaplatila která platba. Viz další část.",
                },
              ],
            },
            {
              kind: "paragraph",
              text: `Když aplikace doklad vystavit neumí, napíše „${csText("paymentDetail.taxDocument.outsideApp")}“`,
            },
          ],
        },
        {
          id: "placeni-po-castech",
          title: "Účet placený po částech",
          blocks: [
            {
              kind: "paragraph",
              text: "Když se účet platí jednou platbou, doklad uvede všechno z účtu. Když se platí po částech, každá platba dostane svůj doklad. Poslední platba uvede, co předchozí doklady ještě neuvedly.",
            },
            {
              kind: "paragraph",
              text: `U ostatních částí doklad počká, až určíte, co platba zaplatila. V detailu platby vyberte u položek kusy nebo částku. Aplikace průběžně ukazuje, kolik zbývá určit, a ${cs("paymentDetail.taxDocument.items.save")} pustí, až vybrané položky dají přesně zaplacenou částku bez spropitného. Po uložení se doklad vystaví a už nejde změnit.`,
            },
            {
              kind: "paragraph",
              text: "Stejně určíte položky u platby, která přinesla méně, než žádala. Doklad pak uvede jen to, co skutečně přišlo. Spropitné se jako položka neurčuje.",
            },
          ],
        },
        {
          id: "vraceni",
          title: "Vrácení peněz a opravný doklad",
          blocks: [
            {
              kind: "paragraph",
              text: `Když vrátíte peníze za zboží, vystaví aplikace sama opravný doklad na vrácenou částku, se svým číslem a s odkazem na původní doklad. Najdete ho v detailu vrácení pod ${cs("refundDetail.correction.title")} a v detailu platby pod původním dokladem. Jak se peníze vracejí, popisuje návod [Vrácení peněz a zrušení platby](vraceni-penez).`,
            },
            {
              kind: "list",
              items: [
                "Ke zjednodušenému i plnému daňovému dokladu vznikne „Opravný daňový doklad“. K dokladu o zaplacení „Doklad o vrácení platby“, bez DPH.",
                "Vrácení po položkách vypíše vrácené položky. Vrácení částkou nejdřív vrací peníze mimo základ DPH, třeba přeplatek nebo zaokrouhlení, a teprve zbytek opraví zboží.",
                "Vrácené spropitné doklad neopravuje.",
                `Opravný doklad vystaví zařízení, na kterém jste peníze vrátili. Jiné zařízení ho vystaví jen tlačítkem ${cs("paymentDetail.taxDocument.issueHere")}, stejně jako doklad k platbě.`,
                "Opravné doklady vznikají i po vypnutí dokladů, dokud podnik nějaký doklad má.",
              ],
            },
            {
              kind: "paragraph",
              text: `Vrácení zapsané ve starší verzi aplikace opravný doklad samo nedostane. V jeho detailu je tlačítko ${cs("refundDetail.correction.issue")}. Stiskněte ho, jen pokud jste doklad neopravili jinak.`,
            },
          ],
        },
        {
          id: "kde-doklad-najdete",
          title: "Kde doklad najdete, tisk a PDF",
          blocks: [
            {
              kind: "list",
              items: [
                `Doklad je v detailu platby: ${cs("nav.activity")} › ${cs("activity.sales.title")}, klepněte na platbu. Vidí ho každé zařízení podniku.`,
                `Všechny doklady pohromadě jsou v ${cs("nav.accounting")} › ${cs("accounting.tabs.documents")}. Vidí je zařízení s oprávněním ${cs("access.permission.admin")}.`,
                `${cs("paymentDetail.taxDocument.digitalReceipt.toPhone")} ukáže zákazníkovi QR kód. Naskenuje ho fotoaparátem telefonu a účtenka se mu otevře v prohlížeči, bez aplikace a bez registrace. Odkaz můžete i zkopírovat a poslat. Účtenka se zveřejní, teprve když tlačítko stisknete.`,
                `Na zařízení s vybranou tiskárnou účtenek je u dokladu tlačítko ${cs("paymentDetail.taxDocument.print")}. Nabídne se i na obrazovce po zaplacení, jakmile doklad vznikne. Sám se nikdy netiskne. Tiskárnu nastavíte podle návodu [Tiskárna účtenek](tiskarna-uctenek).`,
                `Doklad pošlete i jako PDF, s tiskárnou i bez ní: v aplikaci pro Android tlačítkem ${cs("paymentDetail.taxDocument.sharePdf")}, ve webové verzi tlačítkem ${cs("paymentDetail.taxDocument.printInBrowser")}.`,
                "Každý tisk je stejný doklad se stejným číslem, bez označení kopie.",
              ],
            },
            {
              kind: "paragraph",
              text: `Vaši vlastní kopii všech dokladů obsahuje export databáze: ${cs("nav.settings")} › ${cs("settings.support")} › ${cs("settings.about.title")} › ${cs("settings.developers")} › ${cs("settings.evoluExport.title")}.`,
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
                  question: `„${csText("settings.receipts.notOffered")}“`,
                  answer: `Zkontrolujte zemi a měnu v ${cs("nav.settings")} › ${cs("settings.business.title")} › ${cs("settings.business.countryAndCurrency")}: patří tam Česko a CZK.`,
                },
                {
                  question: "Proč platba doklad nemá?",
                  answer:
                    "Byla zaplacená dřív, než jste doklady zapnuli, její způsob platby doklad sám nedostává, obsluha zvolila platbu bez dokladu, není v korunách, přinesla méně, než žádala, nebo doklad na něco čeká. Detail platby napíše, o který případ jde.",
                },
                {
                  question: `„${csText("paymentDetail.taxDocument.two")}“`,
                  answer: `Dvě zařízení bez spojení vystavila každé svůj doklad. Klepněte u nadbytečného na ${cs("paymentDetail.taxDocument.cancel")} a aplikace k němu vystaví storno na celou částku. Smí to zařízení s oprávněním ${cs("access.permission.refund")}.`,
                },
                {
                  question: "Můžu doklad opravit nebo smazat?",
                  answer:
                    "Ne. Vystavený doklad zůstává, jak byl. Opravuje se jen opravným dokladem k vrácení peněz, nebo stornem nadbytečného dokladu.",
                },
                {
                  question: "Co se stane, když doklady vypnu?",
                  answer: `Nové platby doklad nedostanou a ani platby, které na doklad ještě čekají. Opravné doklady k vrácení peněz vznikají dál.`,
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Účtenky a daňové doklady",
      description:
        "Ako zapnúť vystavovanie dokladov, kedy a na ktorom zariadení doklad vznikne, čo na ňom je, kedy potrebuje odberateľa a ako sa k vráteniu peňazí vystaví opravný doklad.",
      sections: [
        {
          id: "v-kostce",
          title: "V kocke",
          blocks: [
            {
              kind: "list",
              items: [
                `Doklady zapnete v ${sk("nav.settings")} › ${sk("settings.receipts.title")}. Stačí IČO, zvyšok sa doplní z ARES. Ide to pri českom podniku, ktorý účtuje v českých korunách.`,
                "Doklad môže vznikať sám ku každej platbe, len k niektorým, alebo sa aplikácia po zaplatení opýta. Vyberiete si v návode [Kedy vystaviť doklad](kdy-vystavit-doklad).",
                "Platiteľ DPH vydáva zjednodušený daňový doklad, neplatiteľ doklad o zaplatení. Nad 10 000 Kč chce daňový doklad odberateľa.",
                "K vráteniu peňazí za tovar aplikácia sama vystaví opravný doklad.",
                "Zákazníkovi doklad vytlačíte, pošlete ako PDF alebo mu ho ukážete ako účtenku do mobilu.",
              ],
            },
          ],
        },
        {
          id: "zapnuti",
          title: "Ako doklady zapnúť",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.taxesGroup")} › ${sk("settings.receipts.title")} a ťuknite na ${sk("settings.receipts.off.switchOn")}. Zapnúť a vypnúť doklady smie zariadenie s oprávnením ${sk("access.permission.admin")}.`,
                },
                {
                  text: "Zadajte IČO alebo názov firmy. Aplikácia nájde podnik v českom registri ARES a doplní názov, sídlo, DIČ, platiteľstvo DPH aj zápis v registri. Kto má údaje firmy už vyplnené, tieto kroky neuvidí a doklady sa zapnú hneď.",
                },
                {
                  text: `Skontrolujte, že je to vaša firma. Takto ju uvedie každý doklad. Chýbajúci alebo iný údaj opravíte tlačidlom ${sk("settings.business.edit")}.`,
                },
                {
                  text: `Vyberte, kde zákazníci nakupujú. Prevádzku ponúkne ARES alebo ju napíšete sami. Ak predávate v sídle firmy, nechajte ${sk("settings.receipts.setup.premisesSeat")}.`,
                },
                {
                  text: `Ťuknite na ${sk("settings.receipts.setup.switchOn")}. Stránka ${sk("settings.receipts.title")} potom ukáže, odkedy sa doklady vystavujú, a náhľad vašej účtenky.`,
                  shot: {
                    name: "receipts-settings",
                    alt: "Stránka Účtenky so zapnutými dokladmi a voľbou, kedy doklad vystaviť",
                  },
                },
              ],
            },
            {
              kind: "paragraph",
              text: "Doklady dostanú len platby zaplatené od toho okamihu. Starším platbám aplikácia doklad spätne nevystaví. Keď doklady vypnete a znova zapnete, platí nový okamih.",
            },
            {
              kind: "list",
              items: [
                `Do ARES odchádza priamo z vášho zariadenia len IČO alebo názov, ktorý napíšete.`,
                "Firma, ktorá nahrala certifikát EET, dostane IČO rovno z neho.",
                `Údaje firmy sa zadávajú raz a platia pre všetky zariadenia. Zmeníte ich v ${sk("nav.settings")} › ${sk("settings.business.title")}, karte úplne hore. Kým sú doklady zapnuté, nejde zmeniť IČO, krajinu, menu ani zmazať povinný údaj. Najprv doklady vypnite.`,
                `V časti ${sk("settings.receipts.onReceipt")} pridáte logo, prevádzku a text v päte. Zmena platí pre doklady vystavené potom.`,
                `Doklady vypnete úplne dole tlačidlom ${sk("settings.receipts.switchOff.label")}`,
              ],
            },
          ],
        },
        {
          id: "kdy-vznikne",
          title: "Kedy doklad vznikne",
          blocks: [
            {
              kind: "paragraph",
              text: "Doklad vznikne, hneď ako je platba zaplatená a peniaze pokryli celý tovar. Prepitné sa do toho nepočíta. Pri hotovosti a karte je to hneď po zaplatení, pri prevode až vo chvíli, keď aplikácia peniaze na účte spáruje.",
            },
            {
              kind: "list",
              items: [
                `Ktoré platby dostanú doklad samy a pri ktorých sa aplikácia opýta, nastavíte pod ${sk("settings.documentPolicy.title")}. Podrobne to opisuje návod [Kedy vystaviť doklad](kdy-vystavit-doklad).`,
                "Platba v korunách má najviac jeden doklad. Platba v bitcoinoch ho dostane tiež, sumy na doklade sú v korunách.",
                `Platba, ktorá priniesla menej, než žiadala, doklad sama nedostane. Detail platby ukáže „${skText("paymentDetail.taxDocument.broughtLess")}“ a ponúkne určiť, čo zaplatila (pozri časť Účet platený po častiach).`,
                "Peniaze, ktoré prišli až po vystavení dokladu, ďalší doklad nedostanú. Detail platby to napíše.",
                "Zrušená platba, na ktorú peniaze aj tak prišli, dostane doklad, až ju obsluha potvrdí ako zaplatenú.",
                "Demo účet doklady nevystavuje.",
              ],
            },
          ],
        },
        {
          id: "ktere-zarizeni",
          title: "Ktoré zariadenie doklad vystaví",
          blocks: [
            {
              kind: "paragraph",
              text: "Doklad vystaví zariadenie, na ktorom sa platba prijala. Pri prevode, ktorý aplikácia spárovala sama, je to zariadenie, kde platba vznikla. Keď je to zariadenie práve vypnuté alebo bez internetu, vystaví doklad, hneď ako sa znova pripojí.",
            },
            {
              kind: "paragraph",
              text: `Iné zariadenie doklad samo nevystaví. Detail platby napíše, ktoré zariadenie ho vystaví. Keď sa to do 10 minút nestane, ponúkne každé zariadenie podniku tlačidlo ${sk("paymentDetail.taxDocument.issueHere")} a platba dostane v zozname štítok ${sk("paymentHistory.documentNotIssued")}. Stlačením vystavíte doklad na zariadení, ktoré práve držíte. Smie to zariadenie s oprávnením ${sk("access.permission.confirm")}.`,
            },
          ],
        },
        {
          id: "cislo",
          title: "Číslo dokladu",
          blocks: [
            {
              kind: "paragraph",
              text: "Každé zariadenie vystavuje doklady vo vlastnom číselnom rade pod svojím kódom. Číslo je rok, kód zariadenia a poradie, napríklad 2027-A-000042, a každý rok začína od 1. Formát čísla, kódy zariadení a čísla platieb opisuje návod [Číslovanie dokladov](cislovani-dokladu).",
            },
          ],
        },
        {
          id: "druhy",
          title: "Účtenka, alebo daňový doklad",
          blocks: [
            {
              kind: "list",
              items: [
                "Platiteľ DPH vydáva „Zjednodušený daňový doklad“: položky so sadzbou a rozpis základu a DPH podľa sadzieb.",
                "Neplatiteľ vydáva „Doklad o zaplacení“ s poznámkou „Neplátce DPH“, bez sadzieb a bez DPH.",
                "Daňový doklad platiteľa má hore len svoj druh. Ostatné doklady hovoria, čo sa stalo s peniazmi: „Doklad o zaplacení“, „Doklad o vrácení platby“ alebo „Storno dokladu“, a pod tým druh dokladu, ak nejaký majú.",
                "Doklad je vždy po česky, nech má aplikácia nastavený akýkoľvek jazyk.",
              ],
            },
            {
              kind: "paragraph",
              text: `Platiteľovi DPH počká doklad nad 10 000 Kč na odberateľa. Detail platby ukáže „${skText("paymentDetail.taxDocument.wait.buyer")}“ a pripomenie, že daňový doklad treba vystaviť do 15 dní od platby. Hranica sa počíta z tovaru vrátane DPH. Prepitné, zaokrúhlenie ani preplatok sa do nej nepočítajú a presne 10 000,00 Kč je ešte pod ňou.`,
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Zákazník je firma: vyplňte ${sk("paymentDetail.taxDocument.buyer.title")} a ťuknite na ${sk("paymentDetail.taxDocument.buyer.save")}. Stačí zadať IČO a zvyšok sa doplní z ARES. IČO sa vytlačí na doklad, DIČ je nepovinné. Vznikne „Daňový doklad“ s odberateľom a cenou za kus bez DPH.`,
                },
                {
                  text: `Zákazník nie je firma: ťuknite na ${sk("paymentDetail.taxDocument.withoutBuyer.issue")}. Vznikne „Doklad o zaplacení“ s poznámkou „Není daňovým dokladem“, bez rozpisu DPH.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: `Keď si zákazník o daňový doklad povie neskôr, otvorte platbu a ťuknite na ${sk("paymentDetail.taxDocument.afterReceipt.issue")}. Nový daňový doklad uvedie, ktorý doklad nahrádza, a pôvodný zostane. Do EET sa nič neposiela. Keď to aplikácia neponúkne, napríklad preto, že pôvodný doklad už opravilo vrátenie peňazí, napíše, že daňový doklad vystavíte mimo aplikácie.`,
            },
            {
              kind: "note",
              tone: "tip",
              text: `Odberateľa, predaj bez odberateľa, sadzbu aj položky dokladu smie zadať zariadenie s oprávnením ${sk("access.permission.confirm")}. Doklad potom vystaví zariadenie, na ktorom ich niekto zadal.`,
            },
          ],
        },
        {
          id: "co-na-dokladu-je",
          title: "Čo doklad uvádza",
          blocks: [
            {
              kind: "list",
              items: [
                "Predávajúceho: obchodné meno, sídlo, IČO, DIČ a zápis v registri. Ak sa verejný názov podniku líši, je hore aj ten.",
                "Číslo, dátum a čas vystavenia. Keď sa platilo iný deň, než platba vznikla, aj deň plnenia.",
                "Položky, ktoré platba zaplatila, s množstvom, cenou a zľavou. Pri platiteľovi DPH aj sadzbu a súhrn základu a DPH za každú sadzbu.",
                `Predaj z klávesnice pod názvom dlaždice, ktorú obsluha pri predaji vybrala. Dlaždice nastavíte v ${sk("nav.settings")} › ${sk("settings.homeScreen.title")} › ${sk("settings.keypadTiles.title")}. Predaj bez dlaždice doklad uvedie ako „Zboží a služby“.`,
                "Pod súčtom tovaru zvlášť zaokrúhlenie hotovosti, prepitné a preplatok. Tie nevstupujú do základu DPH. Nakoniec vždy riadok „Zaplaceno“.",
                "Ako sa platilo: v hotovosti, kartou, prevodom alebo bitcoinom.",
                `Kód POK z EET, keď v Účtenkách zapnete ${sk("settings.receipts.eetCode.label")}. Povinný nie je. Viac v návode [Nastavenie EET](nastaveni-eet).`,
                `Vaše logo hore a text v päte, keď ich v Účtenkách nastavíte.`,
              ],
            },
            {
              kind: "paragraph",
              text: "Vystavený doklad sa už nemení. Keď neskôr premenujete položku alebo zmeníte adresu, starý doklad zostane, ako bol.",
            },
          ],
        },
        {
          id: "kdyz-doklad-ceka",
          title: "Keď doklad čaká",
          blocks: [
            {
              kind: "paragraph",
              text: `Keď niečo chýba, doklad počká. Detail platby napíše, na čo čaká, a v zozname platieb má platba štítok ${sk("activity.attention.missingDocument")}.`,
            },
            {
              kind: "faq",
              items: [
                {
                  question: `„${skText("paymentDetail.taxDocument.wait.identity").replace(": {values}.", "")}“`,
                  answer: `Chýba údaj podniku. Doplňte ho v ${sk("nav.settings")} › ${sk("settings.business.title")} a doklad sa vystaví sám.`,
                },
                {
                  question: `„${skText("paymentDetail.taxDocument.wait.lineWithoutRate").replace(" {lines}.", " …")}“`,
                  answer: `Platiteľ DPH predal položku bez sadzby. Ťuknite na ${sk("paymentDetail.taxDocument.chooseRates")} a vyberte ju. Účet ani katalóg sa tým nezmenia.`,
                },
                {
                  question: `„${skText("paymentDetail.taxDocument.wait.buyer")}“`,
                  answer:
                    "Zadajte odberateľa alebo vystavte doklad bez neho. Pozri vyššie.",
                },
                {
                  question: `„${skText("paymentDetail.taxDocument.wait.items")}“`,
                  answer:
                    "Účet sa platil po častiach a aplikácia nevie, čo zaplatila ktorá platba. Pozri ďalšiu časť.",
                },
              ],
            },
            {
              kind: "paragraph",
              text: `Keď aplikácia doklad vystaviť nevie, napíše „${skText("paymentDetail.taxDocument.outsideApp")}“`,
            },
          ],
        },
        {
          id: "placeni-po-castech",
          title: "Účet platený po častiach",
          blocks: [
            {
              kind: "paragraph",
              text: "Keď sa účet platí jednou platbou, doklad uvedie všetko z účtu. Keď sa platí po častiach, každá platba dostane svoj doklad. Posledná platba uvedie, čo predchádzajúce doklady ešte neuviedli.",
            },
            {
              kind: "paragraph",
              text: `Pri ostatných častiach doklad počká, až určíte, čo platba zaplatila. V detaile platby vyberte pri položkách kusy alebo sumu. Aplikácia priebežne ukazuje, koľko zostáva určiť, a ${sk("paymentDetail.taxDocument.items.save")} pustí, až vybrané položky dajú presne zaplatenú sumu bez prepitného. Po uložení sa doklad vystaví a už nejde zmeniť.`,
            },
            {
              kind: "paragraph",
              text: "Rovnako určíte položky pri platbe, ktorá priniesla menej, než žiadala. Doklad potom uvedie len to, čo skutočne prišlo. Prepitné sa ako položka neurčuje.",
            },
          ],
        },
        {
          id: "vraceni",
          title: "Vrátenie peňazí a opravný doklad",
          blocks: [
            {
              kind: "paragraph",
              text: `Keď vrátite peniaze za tovar, vystaví aplikácia sama opravný doklad na vrátenú sumu, so svojím číslom a s odkazom na pôvodný doklad. Nájdete ho v detaile vrátenia pod ${sk("refundDetail.correction.title")} a v detaile platby pod pôvodným dokladom. Ako sa peniaze vracajú, opisuje návod [Vrátenie peňazí a zrušenie platby](vraceni-penez).`,
            },
            {
              kind: "list",
              items: [
                "K zjednodušenému aj plnému daňovému dokladu vznikne „Opravný daňový doklad“. K dokladu o zaplatení „Doklad o vrácení platby“, bez DPH.",
                "Vrátenie po položkách vypíše vrátené položky. Vrátenie sumou najprv vracia peniaze mimo základu DPH, napríklad preplatok alebo zaokrúhlenie, a až zvyšok opraví tovar.",
                "Vrátené prepitné doklad neopravuje.",
                `Opravný doklad vystaví zariadenie, na ktorom ste peniaze vrátili. Iné zariadenie ho vystaví len tlačidlom ${sk("paymentDetail.taxDocument.issueHere")}, rovnako ako doklad k platbe.`,
                "Opravné doklady vznikajú aj po vypnutí dokladov, kým podnik nejaký doklad má.",
              ],
            },
            {
              kind: "paragraph",
              text: `Vrátenie zapísané v staršej verzii aplikácie opravný doklad samo nedostane. V jeho detaile je tlačidlo ${sk("refundDetail.correction.issue")}. Stlačte ho, len ak ste doklad neopravili inak.`,
            },
          ],
        },
        {
          id: "kde-doklad-najdete",
          title: "Kde doklad nájdete, tlač a PDF",
          blocks: [
            {
              kind: "list",
              items: [
                `Doklad je v detaile platby: ${sk("nav.activity")} › ${sk("activity.sales.title")}, ťuknite na platbu. Vidí ho každé zariadenie podniku.`,
                `Všetky doklady pohromade sú v ${sk("nav.accounting")} › ${sk("accounting.tabs.documents")}. Vidí ich zariadenie s oprávnením ${sk("access.permission.admin")}.`,
                `${sk("paymentDetail.taxDocument.digitalReceipt.toPhone")} ukáže zákazníkovi QR kód. Naskenuje ho fotoaparátom telefónu a účtenka sa mu otvorí v prehliadači, bez aplikácie a bez registrácie. Odkaz môžete aj skopírovať a poslať. Účtenka sa zverejní, až keď tlačidlo stlačíte.`,
                `Na zariadení s vybranou tlačiarňou účteniek je pri doklade tlačidlo ${sk("paymentDetail.taxDocument.print")}. Ponúkne sa aj na obrazovke po zaplatení, hneď ako doklad vznikne. Sám sa nikdy netlačí. Tlačiareň nastavíte podľa návodu [Tlačiareň účteniek](tiskarna-uctenek).`,
                `Doklad pošlete aj ako PDF, s tlačiarňou aj bez nej: v aplikácii pre Android tlačidlom ${sk("paymentDetail.taxDocument.sharePdf")}, vo webovej verzii tlačidlom ${sk("paymentDetail.taxDocument.printInBrowser")}.`,
                "Každá tlač je rovnaký doklad s rovnakým číslom, bez označenia kópie.",
              ],
            },
            {
              kind: "paragraph",
              text: `Vašu vlastnú kópiu všetkých dokladov obsahuje export databázy: ${sk("nav.settings")} › ${sk("settings.support")} › ${sk("settings.about.title")} › ${sk("settings.developers")} › ${sk("settings.evoluExport.title")}.`,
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
                  question: `„${skText("settings.receipts.notOffered")}“`,
                  answer: `Skontrolujte krajinu a menu v ${sk("nav.settings")} › ${sk("settings.business.title")} › ${sk("settings.business.countryAndCurrency")}: patrí tam Česko a CZK.`,
                },
                {
                  question: "Prečo platba doklad nemá?",
                  answer:
                    "Bola zaplatená skôr, než ste doklady zapli, jej spôsob platby doklad sám nedostáva, obsluha zvolila platbu bez dokladu, nie je v korunách, priniesla menej, než žiadala, alebo doklad na niečo čaká. Detail platby napíše, o ktorý prípad ide.",
                },
                {
                  question: `„${skText("paymentDetail.taxDocument.two")}“`,
                  answer: `Dve zariadenia bez spojenia vystavili každé svoj doklad. Ťuknite pri nadbytočnom na ${sk("paymentDetail.taxDocument.cancel")} a aplikácia k nemu vystaví storno na celú sumu. Smie to zariadenie s oprávnením ${sk("access.permission.refund")}.`,
                },
                {
                  question: "Môžem doklad opraviť alebo zmazať?",
                  answer:
                    "Nie. Vystavený doklad zostáva, ako bol. Opravuje sa len opravným dokladom k vráteniu peňazí alebo stornom nadbytočného dokladu.",
                },
                {
                  question: "Čo sa stane, keď doklady vypnem?",
                  answer: `Nové platby doklad nedostanú a ani platby, ktoré na doklad ešte čakajú. Opravné doklady k vráteniu peňazí vznikajú ďalej.`,
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Receipts and tax documents",
      description:
        "How to switch documents on, when and on which device a document is issued, what it shows, when it needs a buyer, and how a refund gets a corrective document.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                `Switch documents on in ${en("nav.settings")} › ${en("settings.receipts.title")}. The IČO is enough; the rest comes from ARES. It's offered to a Czech business that charges in Czech crowns.`,
                "A document can be issued by itself for every payment, only for some, or the app asks after each payment. Choose with [When to issue a document](kdy-vystavit-doklad).",
                "A VAT payer issues a simplified tax document, a non-payer a receipt. Above 10 000 Kč a tax document needs the buyer.",
                "When you refund goods, the app issues a corrective document by itself.",
                "Print the document for the customer, send it as a PDF, or show it as a receipt to their phone.",
              ],
            },
          ],
        },
        {
          id: "zapnuti",
          title: "Switching documents on",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.taxesGroup")} › ${en("settings.receipts.title")} and tap ${en("settings.receipts.off.switchOn")}. A device needs the ${en("access.permission.admin")} permission to switch documents on or off.`,
                },
                {
                  text: "Enter the IČO or the company's name. The app finds the business in the Czech ARES register and fills in its name, registered office, DIČ, VAT status and register entry. If your company details are already filled in, you won't see these steps and documents go on at once.",
                },
                {
                  text: `Check that it's your company. Every document names it like this. Fix a missing or different value with ${en("settings.business.edit")}.`,
                },
                {
                  text: `Choose where customers buy. ARES offers your premises, or you type an address. If you sell at the registered office, keep ${en("settings.receipts.setup.premisesSeat")}.`,
                },
                {
                  text: `Tap ${en("settings.receipts.setup.switchOn")}. ${en("settings.receipts.title")} then shows since when documents are issued, and a preview of your receipt.`,
                  shot: {
                    name: "receipts-settings",
                    alt: "The Receipts page with documents on and the choice of when to issue one",
                  },
                },
              ],
            },
            {
              kind: "paragraph",
              text: "Only payments paid from that moment get documents. The app never issues one for an older payment. If you switch documents off and on again, the new moment counts.",
            },
            {
              kind: "list",
              items: [
                "Only the IČO or the name you type goes to ARES, straight from your device.",
                "A company that has uploaded its EET certificate gets its IČO from it.",
                `Company details are entered once and apply to every device. Change them in ${en("nav.settings")} › ${en("settings.business.title")}, the card at the very top. While documents are on, you can't change the IČO, the country or the currency, or clear a required value. Switch documents off first.`,
                `Under ${en("settings.receipts.onReceipt")} you add a logo, your premises and a footer text. A change applies to documents issued after it.`,
                `Switch documents off at the very bottom with ${en("settings.receipts.switchOff.label")}`,
              ],
            },
          ],
        },
        {
          id: "kdy-vznikne",
          title: "When a document is issued",
          blocks: [
            {
              kind: "paragraph",
              text: "A document is issued once the payment is paid and the money covers all the goods. The tip doesn't count. For cash and card that's right after the payment; for a bank transfer it's when the app matches the money in the account.",
            },
            {
              kind: "list",
              items: [
                `Set which payments get a document by themselves, and when the app asks, under ${en("settings.documentPolicy.title")}. [When to issue a document](kdy-vystavit-doklad) has the details.`,
                "A payment in crowns has one document at most. A bitcoin payment gets one too; the amounts on it are in crowns.",
                `A payment that brought less than it asked gets no document by itself. The payment detail says "${enText("paymentDetail.taxDocument.broughtLess")}" and offers to name what it paid for (see A bill paid in parts below).`,
                "Money that arrives after the document is issued gets no further document. The payment detail says so.",
                "A cancelled payment whose money arrived anyway gets a document once staff confirms it as paid.",
                "A demo account issues no documents.",
              ],
            },
          ],
        },
        {
          id: "ktere-zarizeni",
          title: "Which device issues the document",
          blocks: [
            {
              kind: "paragraph",
              text: "The document is issued by the device that took the payment. For a bank transfer the app matched by itself, it's the device where the payment was created. If that device is off or offline, it issues the document once it's back online.",
            },
            {
              kind: "paragraph",
              text: `No other device issues it by itself. The payment detail says which device will. If that hasn't happened within 10 minutes, every device of the business offers ${en("paymentDetail.taxDocument.issueHere")}, and the payment is marked ${en("paymentHistory.documentNotIssued")} in the list. Pressing it issues the document on the device in your hand. A device needs the ${en("access.permission.confirm")} permission for that.`,
            },
          ],
        },
        {
          id: "cislo",
          title: "Document numbers",
          blocks: [
            {
              kind: "paragraph",
              text: "Each device issues documents in a number series of its own, under its code. A number is the year, the device's code and a serial, such as 2027-A-000042, and every year starts at 1. See [Document numbering](cislovani-dokladu) for the number's format, the devices' codes and payment numbers.",
            },
          ],
        },
        {
          id: "druhy",
          title: "Receipt or tax document",
          blocks: [
            {
              kind: "list",
              items: [
                'A VAT payer issues a "Zjednodušený daňový doklad" (simplified tax document): the lines with their rates, and the base and VAT per rate.',
                'A non-payer issues a "Doklad o zaplacení" (receipt) marked "Neplátce DPH", with no rates and no VAT.',
                'A VAT payer\'s tax document is headed by its kind alone. Every other document is headed by what happened to the money: "Doklad o zaplacení" (payment), "Doklad o vrácení platby" (refund) or "Storno dokladu" (cancellation), with its kind below it where it has one.',
                "A document is always in Czech, whatever language the app is set to.",
              ],
            },
            {
              kind: "paragraph",
              text: `For a VAT payer, a document above 10 000 Kč waits for its buyer. The payment detail says "${enText("paymentDetail.taxDocument.wait.buyer")}" and reminds you that a tax document is due within 15 days of the payment. The limit is measured on the goods including VAT. The tip, rounding and overpayment don't count, and exactly 10 000.00 Kč is still below it.`,
            },
            {
              kind: "steps",
              items: [
                {
                  text: `The customer is a business: fill in the ${en("paymentDetail.taxDocument.buyer.title")} and tap ${en("paymentDetail.taxDocument.buyer.save")}. The IČO alone is enough; the rest comes from ARES. The IČO prints on the document, and the DIČ is optional. The result is a "Daňový doklad" (full tax document) with the buyer and each unit price without VAT.`,
                },
                {
                  text: `The customer isn't a business: tap ${en("paymentDetail.taxDocument.withoutBuyer.issue")}. The result is a "Doklad o zaplacení" marked "Není daňovým dokladem" (not a tax document), with no VAT breakdown.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: `If the customer asks for a tax document later, open the payment and tap ${en("paymentDetail.taxDocument.afterReceipt.issue")}. The new tax document names the one it replaces, and the original stays. Nothing is sent to EET. When the app doesn't offer it, for example because a refund already corrected the original, it says to issue the tax document outside the app.`,
            },
            {
              kind: "note",
              tone: "tip",
              text: `Giving the buyer, issuing without one, choosing a rate and naming items need the ${en("access.permission.confirm")} permission. The document is then issued by the device where they were given.`,
            },
          ],
        },
        {
          id: "co-na-dokladu-je",
          title: "What a document shows",
          blocks: [
            {
              kind: "list",
              items: [
                "The seller: registered name, registered office, IČO, DIČ and register entry. If the business's public name differs, that's at the top too.",
                "The number and the date and time of issue. When the payment was made on another day than it was created, also the day of supply.",
                "The items the payment paid, with quantity, price and discount. For a VAT payer also the rate, and the base and VAT summed per rate.",
                `A keypad sale under the name of the tile staff chose when selling. You set the tiles in ${en("nav.settings")} › ${en("settings.homeScreen.title")} › ${en("settings.keypadTiles.title")}. A sale without a tile is listed as "Zboží a služby" (goods and services).`,
                'Below the goods total, set apart: cash rounding, the tip and any overpayment. None of them enters the VAT base. Last always comes "Zaplaceno" (paid).',
                "How it was paid: cash, card, bank transfer or bitcoin.",
                `The POK code from EET, if you turn on ${en("settings.receipts.eetCode.label")} in Receipts. It isn't required. See [Setting up EET](nastaveni-eet).`,
                "Your logo at the top and a footer text, if you set them in Receipts.",
              ],
            },
            {
              kind: "paragraph",
              text: "An issued document never changes. If you later rename an item or change your address, the old document stays as it was.",
            },
          ],
        },
        {
          id: "kdyz-doklad-ceka",
          title: "When a document waits",
          blocks: [
            {
              kind: "paragraph",
              text: `When something is missing, the document waits. The payment detail says what for, and the payment is marked ${en("activity.attention.missingDocument")} in the list.`,
            },
            {
              kind: "faq",
              items: [
                {
                  question: `"${enText("paymentDetail.taxDocument.wait.identity").replace(": {values}.", "")}"`,
                  answer: `A business detail is missing. Fill it in under ${en("nav.settings")} › ${en("settings.business.title")}, and the document is issued by itself.`,
                },
                {
                  question: `"${enText("paymentDetail.taxDocument.wait.lineWithoutRate").replace(" {lines}.", " …")}"`,
                  answer: `A VAT payer sold an item without a rate. Tap ${en("paymentDetail.taxDocument.chooseRates")} and choose it. The bill and the catalog stay as they are.`,
                },
                {
                  question: `"${enText("paymentDetail.taxDocument.wait.buyer")}"`,
                  answer:
                    "Give the buyer, or issue the document without one. See above.",
                },
                {
                  question: `"${enText("paymentDetail.taxDocument.wait.items")}"`,
                  answer:
                    "The bill was paid in parts and the app doesn't know which payment paid for what. See the next section.",
                },
              ],
            },
            {
              kind: "paragraph",
              text: `When the app can't issue a document, it says "${enText("paymentDetail.taxDocument.outsideApp")}"`,
            },
          ],
        },
        {
          id: "placeni-po-castech",
          title: "A bill paid in parts",
          blocks: [
            {
              kind: "paragraph",
              text: "When a bill is paid with one payment, the document lists everything on the bill. When it's paid in parts, each payment gets its own document. The last payment lists what the earlier documents haven't.",
            },
            {
              kind: "paragraph",
              text: `For the other parts, the document waits until you name what the payment paid for. In the payment detail, choose pieces or an amount of each item. The app shows how much is still to name, and ${en("paymentDetail.taxDocument.items.save")} only works once the chosen items add up exactly to what was paid without the tip. After saving, the document is issued and can't be changed.`,
            },
            {
              kind: "paragraph",
              text: "You name items the same way for a payment that brought less than it asked. The document then lists only what actually arrived. The tip is never named as an item.",
            },
          ],
        },
        {
          id: "vraceni",
          title: "Refunds and corrective documents",
          blocks: [
            {
              kind: "paragraph",
              text: `When you refund goods, the app issues a corrective document for the refunded amount by itself, with its own number and a reference to the original. You'll find it in the refund detail under ${en("refundDetail.correction.title")}, and in the payment detail under the original document. How money is refunded is in [Refunds and cancelling a payment](vraceni-penez).`,
            },
            {
              kind: "list",
              items: [
                'A simplified or full tax document gets an "Opravný daňový doklad" (corrective tax document). A receipt gets a "Doklad o vrácení platby" (refund receipt) with no VAT.',
                "A refund by items lists the returned items. A refund by amount first returns money outside the VAT base, such as an overpayment or rounding, and only the rest corrects the goods.",
                "A refunded tip corrects nothing.",
                `The corrective document is issued by the device where you refunded. Another device issues it only with ${en("paymentDetail.taxDocument.issueHere")}, just like a payment's document.`,
                "Corrective documents keep coming after documents are switched off, as long as the business has any document.",
              ],
            },
            {
              kind: "paragraph",
              text: `A refund recorded in an older version of the app gets no corrective document by itself. Its detail offers ${en("refundDetail.correction.issue")}. Press it only if you haven't corrected the document another way.`,
            },
          ],
        },
        {
          id: "kde-doklad-najdete",
          title: "Finding, printing and sharing a document",
          blocks: [
            {
              kind: "list",
              items: [
                `The document is in the payment detail: ${en("nav.activity")} › ${en("activity.sales.title")}, tap the payment. Every device of the business sees it.`,
                `All documents together are in ${en("nav.accounting")} › ${en("accounting.tabs.documents")}, for devices with the ${en("access.permission.admin")} permission.`,
                `${en("paymentDetail.taxDocument.digitalReceipt.toPhone")} shows the customer a QR code. They scan it with the phone's camera and the receipt opens in the browser, with no app and no sign-up. You can also copy the link and send it. The receipt is published only when you press the button.`,
                `On a device with a receipt printer chosen, the document has a ${en("paymentDetail.taxDocument.print")} button. It's also offered on the screen after payment, once the document is issued. Nothing ever prints by itself. Set up the printer with [Receipt printer](tiskarna-uctenek).`,
                `With or without a printer, you can send the document as a PDF: ${en("paymentDetail.taxDocument.sharePdf")} in the Android app, ${en("paymentDetail.taxDocument.printInBrowser")} in the web version.`,
                "Every print is the same document with the same number, without a copy mark.",
              ],
            },
            {
              kind: "paragraph",
              text: `Your own copy of every document is in the database export: ${en("nav.settings")} › ${en("settings.support")} › ${en("settings.about.title")} › ${en("settings.developers")} › ${en("settings.evoluExport.title")}.`,
            },
          ],
        },
        {
          id: "caste-otazky",
          title: "FAQ",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: `"${enText("settings.receipts.notOffered")}"`,
                  answer: `Check the country and the currency in ${en("nav.settings")} › ${en("settings.business.title")} › ${en("settings.business.countryAndCurrency")}: they have to be Czechia and CZK.`,
                },
                {
                  question: "Why does a payment have no document?",
                  answer:
                    "It was paid before you switched documents on, its payment method gets no document by itself, staff chose to go without one, it isn't in crowns, it brought less than it asked, or its document is waiting for something. The payment detail says which.",
                },
                {
                  question: `"${enText("paymentDetail.taxDocument.two")}"`,
                  answer: `Two devices without a connection each issued a document. Tap ${en("paymentDetail.taxDocument.cancel")} on the surplus one, and the app issues a cancellation for all of it. A device needs the ${en("access.permission.refund")} permission for that.`,
                },
                {
                  question: "Can I edit or delete a document?",
                  answer:
                    "No. An issued document stays as it was. It's corrected only by a corrective document for a refund, or by cancelling a surplus document.",
                },
                {
                  question: "What happens when I switch documents off?",
                  answer: `New payments get no document, and neither do payments still waiting for one. Corrective documents for refunds keep coming.`,
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
