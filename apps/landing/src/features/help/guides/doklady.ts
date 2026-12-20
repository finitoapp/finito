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
  updated: "2026-12-15",
  related: [
    "cislovani-dokladu",
    "vraceni-penez",
    "tiskarna-uctenek",
    "polozky-a-dph",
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
                `Doklady zapnete v ${cs("nav.settings")} › ${cs("settings.profile.title")} v části ${cs("settings.documents.title")}. Jde to u českého podniku, který účtuje v korunách.`,
                "Doklad vznikne sám, jakmile je platba zaplacená celá. Obsluha nic nemačká.",
                "Plátce DPH vydává zjednodušený daňový doklad, neplátce doklad o zaplacení. Nad 10 000 Kč chce daňový doklad odběratele.",
                "K vrácení peněz za zboží aplikace sama vystaví opravný doklad.",
                `Doklad najdete v detailu platby. Vytisknete ho na tiskárně účtenek, nebo ho pošlete jako PDF.`,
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
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.profile.title")}, kartu podniku úplně nahoře. Profil smí měnit jen majitel.`,
                },
                {
                  text: `V části ${cs("settings.legalEntity.title")} musí být země Česko a měna CZK. Jinak se část ${cs("settings.documents.title")} vůbec neukáže. Když jste plátce DPH, zapněte tu i ${cs("settings.profile.vatPayer")}.`,
                },
                {
                  text: `V části ${cs("settings.documents.title")} zadejte ${cs("settings.documents.registrationNumber")}. Aplikace se zeptá rejstříku ARES a doplní obchodní firmu, sídlo, DIČ a zápis v rejstříku. Údaje zkontrolujte.`,
                },
                {
                  text: `Doplňte, co chybí. Povinné jsou ${cs("settings.documents.legalName")}, ${cs("settings.documents.addressLine")}, ${cs("settings.documents.city")}, ${cs("settings.documents.postalCode")}, ${cs("settings.documents.registrationNumber")} a ${cs("settings.documents.registerEntry")}, plátce DPH navíc ${cs("settings.documents.vatNumber")}. Co ještě chybí, vypíše řádek „${csText("settings.documents.missing").replace(": {values}", "")}“.`,
                },
                {
                  text: `Zapněte ${cs("settings.documents.switch")}. Pod přepínačem se objeví „${csText("settings.documents.issuedFrom").replace("{moment}", "…")}“ s datem a časem.`,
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
                `ARES se ptá rovnou z telefonu a dozví se jen IČO. Údaje, které už máte vyplněné, nepřepíše: jiný údaj z ARES jen nabídne vedle pole. Převezmete ho tlačítkem ${cs("settings.documents.aresTake")}, nebo všechno najednou přes ${cs("settings.documents.aresTakeAll")}.`,
                "Firma, která posílá tržby do EET, dostane IČO rovnou z certifikátu EET.",
                `Údaje se zadávají jednou a platí pro všechna zařízení podniku. Dokud jsou doklady zapnuté, nejde změnit IČO, zemi, měnu ani smazat povinný údaj. Nejdřív doklady vypněte.`,
                `V ${cs("settings.documents.image")} můžete přidat logo. Tiskne se černobíle nad každým dokladem, nejvýš 48 × 30 mm.`,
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
                "Každá platba v korunách dostane jeden doklad. Platba v bitcoinu taky, částky na dokladu jsou v korunách.",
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
                  text: `Zákazník je firma: vyplňte ${cs("paymentDetail.taxDocument.buyer.title")} a klepněte na ${cs("paymentDetail.taxDocument.buyer.save")}. Stačí zadat IČO a zbytek se doplní z ARES. IČO se na doklad netiskne, DIČ je nepovinné. Vznikne „Daňový doklad“ s odběratelem a cenou za kus bez DPH.`,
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
                `Prodej z klávesnice pod názvem, který obsluha při prodeji vybrala. Názvy nastavíte v ${cs("nav.settings")} › ${cs("settings.taxesGroup")} › ${cs("settings.taxRates.title")} › ${cs("settings.taxRates.generalItems.title")}, víc v návodu [Položky a DPH](polozky-a-dph). Prodej bez názvu doklad uvede jako „Zboží a služby“.`,
                "Pod součtem zboží zvlášť zaokrouhlení hotovosti, spropitné a přeplatek. Ty nevstupují do základu DPH. Nakonec vždy řádek „Zaplaceno“.",
                "Jak se platilo: hotově, kartou, převodem, nebo bitcoinem.",
                "Kód EET, jakmile EET tržbu potvrdí. Víc v návodu [Nastavení EET](nastaveni-eet).",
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
              text: `Když něco chybí, doklad počká. Detail platby napíše, na co čeká, a v seznamu plateb má platba štítek ${cs("paymentHistory.documentWaits")}.`,
            },
            {
              kind: "faq",
              items: [
                {
                  question: `„${csText("paymentDetail.taxDocument.wait.identity").replace(": {values}.", "")}“`,
                  answer: `Chybí údaj podniku. Doplňte ho v ${cs("nav.settings")} › ${cs("settings.profile.title")} › ${cs("settings.documents.title")} a doklad se vystaví sám.`,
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
                `Doklad je v detailu platby: ${cs("nav.activity")} › ${cs("activity.tabs.payments")}, klepněte na platbu a sjeďte na ${cs("paymentDetail.taxDocument.title")}. Vidí ho každé zařízení podniku.`,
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
                  question: `Proč v Nastavení nevidím ${csText("settings.documents.title")}?`,
                  answer: `Doklady se nabízejí jen podniku se zemí Česko a měnou CZK. Zkontrolujte část ${cs("settings.legalEntity.title")} v ${cs("settings.profile.title")}.`,
                },
                {
                  question: "Proč platba doklad nemá?",
                  answer:
                    "Byla zaplacená dřív, než jste doklady zapnuli, není v korunách, přinesla méně, než žádala, nebo doklad na něco čeká. Detail platby napíše, o který případ jde.",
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
                `Doklady zapnete v ${sk("nav.settings")} › ${sk("settings.profile.title")} v časti ${sk("settings.documents.title")}. Ide to pri českom podniku, ktorý účtuje v českých korunách.`,
                "Doklad vznikne sám, hneď ako je platba zaplatená celá. Obsluha nič nestláča.",
                "Platiteľ DPH vydáva zjednodušený daňový doklad, neplatiteľ doklad o zaplatení. Nad 10 000 Kč chce daňový doklad odberateľa.",
                "K vráteniu peňazí za tovar aplikácia sama vystaví opravný doklad.",
                "Doklad nájdete v detaile platby. Vytlačíte ho na tlačiarni účteniek alebo ho pošlete ako PDF.",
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
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.profile.title")}, kartu podniku úplne hore. Profil smie meniť len majiteľ.`,
                },
                {
                  text: `V časti ${sk("settings.legalEntity.title")} musí byť krajina Česko a mena CZK. Inak sa časť ${sk("settings.documents.title")} vôbec neukáže. Keď ste platiteľ DPH, zapnite tu aj ${sk("settings.profile.vatPayer")}.`,
                },
                {
                  text: `V časti ${sk("settings.documents.title")} zadajte ${sk("settings.documents.registrationNumber")}. Aplikácia sa opýta registra ARES a doplní obchodné meno, sídlo, DIČ a zápis v registri. Údaje skontrolujte.`,
                },
                {
                  text: `Doplňte, čo chýba. Povinné sú ${sk("settings.documents.legalName")}, ${sk("settings.documents.addressLine")}, ${sk("settings.documents.city")}, ${sk("settings.documents.postalCode")}, ${sk("settings.documents.registrationNumber")} a ${sk("settings.documents.registerEntry")}, platiteľ DPH navyše ${sk("settings.documents.vatNumber")}. Čo ešte chýba, vypíše riadok „${skText("settings.documents.missing").replace(": {values}", "")}“.`,
                },
                {
                  text: `Zapnite ${sk("settings.documents.switch")}. Pod prepínačom sa objaví „${skText("settings.documents.issuedFrom").replace("{moment}", "…")}“ s dátumom a časom.`,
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
                `ARES sa pýta priamo z telefónu a dozvie sa len IČO. Údaje, ktoré už máte vyplnené, neprepíše: iný údaj z ARES len ponúkne vedľa poľa. Prevezmete ho tlačidlom ${sk("settings.documents.aresTake")} alebo všetko naraz cez ${sk("settings.documents.aresTakeAll")}.`,
                "Firma, ktorá posiela tržby do EET, dostane IČO rovno z certifikátu EET.",
                "Údaje sa zadávajú raz a platia pre všetky zariadenia podniku. Kým sú doklady zapnuté, nejde zmeniť IČO, krajinu, menu ani zmazať povinný údaj. Najprv doklady vypnite.",
                `V ${sk("settings.documents.image")} môžete pridať logo. Tlačí sa čiernobielo nad každým dokladom, najviac 48 × 30 mm.`,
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
                "Každá platba v korunách dostane jeden doklad. Platba v bitcoinoch tiež, sumy na doklade sú v korunách.",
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
                  text: `Zákazník je firma: vyplňte ${sk("paymentDetail.taxDocument.buyer.title")} a ťuknite na ${sk("paymentDetail.taxDocument.buyer.save")}. Stačí zadať IČO a zvyšok sa doplní z ARES. IČO sa na doklad netlačí, DIČ je nepovinné. Vznikne „Daňový doklad“ s odberateľom a cenou za kus bez DPH.`,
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
                `Predaj z klávesnice pod názvom, ktorý obsluha pri predaji vybrala. Názvy nastavíte v ${sk("nav.settings")} › ${sk("settings.taxesGroup")} › ${sk("settings.taxRates.title")} › ${sk("settings.taxRates.generalItems.title")}, viac v návode [Položky a DPH](polozky-a-dph). Predaj bez názvu doklad uvedie ako „Zboží a služby“.`,
                "Pod súčtom tovaru zvlášť zaokrúhlenie hotovosti, prepitné a preplatok. Tie nevstupujú do základu DPH. Nakoniec vždy riadok „Zaplaceno“.",
                "Ako sa platilo: v hotovosti, kartou, prevodom alebo bitcoinom.",
                "Kód EET, hneď ako EET tržbu potvrdí. Viac v návode [Nastavenie EET](nastaveni-eet).",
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
              text: `Keď niečo chýba, doklad počká. Detail platby napíše, na čo čaká, a v zozname platieb má platba štítok ${sk("paymentHistory.documentWaits")}.`,
            },
            {
              kind: "faq",
              items: [
                {
                  question: `„${skText("paymentDetail.taxDocument.wait.identity").replace(": {values}.", "")}“`,
                  answer: `Chýba údaj podniku. Doplňte ho v ${sk("nav.settings")} › ${sk("settings.profile.title")} › ${sk("settings.documents.title")} a doklad sa vystaví sám.`,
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
                `Doklad je v detaile platby: ${sk("nav.activity")} › ${sk("activity.tabs.payments")}, ťuknite na platbu a zíďte na ${sk("paymentDetail.taxDocument.title")}. Vidí ho každé zariadenie podniku.`,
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
                  question: `Prečo v Nastaveniach nevidím ${skText("settings.documents.title")}?`,
                  answer: `Doklady sa ponúkajú len podniku s krajinou Česko a menou CZK. Skontrolujte časť ${sk("settings.legalEntity.title")} v ${sk("settings.profile.title")}.`,
                },
                {
                  question: "Prečo platba doklad nemá?",
                  answer:
                    "Bola zaplatená skôr, než ste doklady zapli, nie je v korunách, priniesla menej, než žiadala, alebo doklad na niečo čaká. Detail platby napíše, o ktorý prípad ide.",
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
                `Switch documents on in ${en("nav.settings")} › ${en("settings.profile.title")}, under ${en("settings.documents.title")}. It's offered to a Czech business that charges in Czech crowns.`,
                "A document is issued by itself as soon as a payment is paid in full. Staff presses nothing.",
                "A VAT payer issues a simplified tax document, a non-payer a receipt. Above 10 000 Kč a tax document needs the buyer.",
                "When you refund goods, the app issues a corrective document by itself.",
                "You'll find the document in the payment detail. Print it on the receipt printer or send it as a PDF.",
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
                  text: `Open ${en("nav.settings")} › ${en("settings.profile.title")}, the business card at the very top. Only the owner can change the profile.`,
                },
                {
                  text: `Under ${en("settings.legalEntity.title")}, the country has to be Czechia and the currency CZK. Otherwise ${en("settings.documents.title")} doesn't show at all. If you're a VAT payer, turn on ${en("settings.profile.vatPayer")} here too.`,
                },
                {
                  text: `Under ${en("settings.documents.title")}, enter the ${en("settings.documents.registrationNumber")}. The app asks the ARES register and fills in the registered name, the registered office, the DIČ and the register entry. Check them.`,
                },
                {
                  text: `Fill in what's missing. Required are ${en("settings.documents.legalName")}, ${en("settings.documents.addressLine")}, ${en("settings.documents.city")}, ${en("settings.documents.postalCode")}, ${en("settings.documents.registrationNumber")} and ${en("settings.documents.registerEntry")}, plus ${en("settings.documents.vatNumber")} for a VAT payer. The line "${enText("settings.documents.missing").replace(": {values}", "")}" lists what's still missing.`,
                },
                {
                  text: `Turn on ${en("settings.documents.switch")}. Below the switch you'll see "${enText("settings.documents.issuedFrom").replace("{moment}", "…")}" with the date and time.`,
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
                `The phone asks ARES directly, and ARES learns only the IČO. Values you've already filled in aren't overwritten: a different value from ARES is only offered beside the field. Take it with ${en("settings.documents.aresTake")}, or all at once with ${en("settings.documents.aresTakeAll")}.`,
                "A company that reports sales to EET gets its IČO straight from the EET certificate.",
                "The values are entered once and apply to every device of the business. While documents are on, you can't change the IČO, the country or the currency, or clear a required value. Switch documents off first.",
                `Under ${en("settings.documents.image")} you can add a logo. It prints in black and white above every document, at most 48 × 30 mm.`,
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
                "Every payment in crowns gets one document. So does a bitcoin payment; the amounts on the document are in crowns.",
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
                  text: `The customer is a business: fill in the ${en("paymentDetail.taxDocument.buyer.title")} and tap ${en("paymentDetail.taxDocument.buyer.save")}. The IČO alone is enough; the rest comes from ARES. The IČO doesn't print, and the DIČ is optional. The result is a "Daňový doklad" (full tax document) with the buyer and each unit price without VAT.`,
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
                `A keypad sale under the name staff chose when selling. You set the names in ${en("nav.settings")} › ${en("settings.taxesGroup")} › ${en("settings.taxRates.title")} › ${en("settings.taxRates.generalItems.title")}; see [Items and VAT](polozky-a-dph). A sale without a name is listed as "Zboží a služby" (goods and services).`,
                'Below the goods total, set apart: cash rounding, the tip and any overpayment. None of them enters the VAT base. Last always comes "Zaplaceno" (paid).',
                "How it was paid: cash, card, bank transfer or bitcoin.",
                "The EET code, once EET confirms the sale. See [EET settings](nastaveni-eet).",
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
              text: `When something is missing, the document waits. The payment detail says what for, and the payment is marked ${en("paymentHistory.documentWaits")} in the list.`,
            },
            {
              kind: "faq",
              items: [
                {
                  question: `"${enText("paymentDetail.taxDocument.wait.identity").replace(": {values}.", "")}"`,
                  answer: `A business detail is missing. Fill it in under ${en("nav.settings")} › ${en("settings.profile.title")} › ${en("settings.documents.title")}, and the document is issued by itself.`,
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
                `The document is in the payment detail: ${en("nav.activity")} › ${en("activity.tabs.payments")}, tap the payment and scroll to ${en("paymentDetail.taxDocument.title")}. Every device of the business sees it.`,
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
                  question: `Why don't I see ${enText("settings.documents.title")} in Settings?`,
                  answer: `Documents are offered only to a business whose country is Czechia and whose currency is CZK. Check ${en("settings.legalEntity.title")} in ${en("settings.profile.title")}.`,
                },
                {
                  question: "Why does a payment have no document?",
                  answer:
                    "It was paid before you switched documents on, it isn't in crowns, it brought less than it asked, or its document is waiting for something. The payment detail says which.",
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
