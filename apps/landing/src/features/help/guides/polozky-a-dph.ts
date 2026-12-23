import { appLabels, appTexts, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")
const csText = appTexts("cs")
const skText = appTexts("sk")
const enText = appTexts("en")

/** The catalog editor, categories, the product library, VAT rates and scanning. */
export const polozkyADph: HelpGuide = {
  category: "selling",
  updated: "2026-12-22",
  related: ["prodej-na-vahu", "prodej-na-ucty"],
  content: {
    cs: {
      title: "Položky, kategorie a DPH",
      description:
        "Jak sestavit nabídku: položky s cenou a sazbou DPH, kategorie, startovní balíček z knihovny produktů, slevy a čárové kódy.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                `Položky spravujete v ${cs("nav.settings")} › ${cs("settings.salesGroup")} › ${cs("catalog.items.title")}. Položka je řádek s názvem, cenou a sazbou DPH.`,
                "Ceny zadáváte včetně DPH. DPH z nich aplikace spočítá sama.",
                "Kategorie třídí položky v účtu. Novou založíte pod seznamem položek.",
                "Nejrychlejší start je startovní balíček z knihovny produktů: názvy, obrázky a DPH doplní aplikace, vy jen ceny.",
              ],
            },
          ],
        },
        {
          id: "pridani",
          title: "Přidání položky",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.salesGroup")} › ${cs("catalog.items.title")}. Položky jsou v sekcích podle kategorií, na konci každé je prázdný řádek pro novou.`,
                },
                {
                  text: `Napište název. ${csText("catalog.editor.newItem.hint")}`,
                },
                {
                  text: "Zadejte cenu a potvrďte Enterem. Sazbu DPH předvyplní výchozí, jinou vyberete na konci řádku. Položka se uloží hned a kurzor skočí na další.",
                  shot: {
                    name: "items",
                    alt: "Seznam položek s cenou a DPH a prázdným řádkem pro další",
                  },
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `Popis, interní název pro obsluhu, EAN nebo SKU vyplníte v plném formuláři: ⋯ (${cs("catalog.editor.more")}) › ${cs("catalog.editor.addFull")}.`,
            },
          ],
        },
        {
          id: "uprava",
          title: "Úprava a smazání položky",
          blocks: [
            {
              kind: "list",
              items: [
                `Klepnutím na položku otevřete její formulář. Každé pole se uloží samo, formulář zavřete tlačítkem ${cs("catalog.items.form.done")}.`,
                `${cs("catalog.items.form.internalName.label")} v části ${cs("catalog.items.form.section.staff")} uvidí obsluha místo veřejného názvu, v účtu i v seznamu položek.`,
                `Do jiné kategorie položku přesunete polem ${cs("catalog.items.form.category.label")}. Pořadí položek měnit nejde, nové přibývají na konec.`,
                "Změna ceny nebo DPH platí pro nové prodeje. Účty a platby, které už položku mají, si nechají její původní cenu a sazbu.",
                `${cs("catalog.items.delete")} je dole ve formuláři. Účty a platby, ve kterých položka už je, si ponechají vlastní kopii. Dočasně skrýt položku nejde.`,
              ],
            },
          ],
        },
        {
          id: "kategorie",
          title: "Kategorie",
          blocks: [
            {
              kind: "list",
              items: [
                `Novou kategorii založíte v poli „${csText("catalog.editor.newCategory.placeholder")}“ na konci seznamu. Po Enteru se přidá na konec a kurzor skočí do jejího prvního řádku.`,
                `Kategorii přejmenujete klepnutím na její název nebo tužkou. Pořadí kategorií měníte v jejím menu ⋯: ${cs("catalog.editor.section.moveUp")} a ${cs("catalog.editor.section.moveDown")}.`,
                `${cs("catalog.categories.delete")} je ve stejném menu. Položky se nesmažou, jen přejdou do ${cs("catalog.items.category.uncategorized")}.`,
                "V účtu jsou kategorie jako štítky nad položkami. Ukáže se jen kategorie, která má nějakou položku.",
              ],
            },
          ],
        },
        {
          id: "knihovna",
          title: "Knihovna produktů a startovní balíček",
          blocks: [
            {
              kind: "paragraph",
              text: "Aplikace zná sdílenou knihovnu produktů kaváren, bister a barů: názvy, obrázky a sazby DPH. Ceny v ní nejsou, ty zadáváte vy. Knihovna se stáhne do zařízení a hledá se v ní tam, takže co píšete, nikam neodchází.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete startovní balíček. Na prázdném seznamu položek je karta ${cs("catalog.editor.empty.packs.title")}, jindy ho najdete v ⋯ › ${cs("catalog.starterPack.title")}. Při založení podniku ho nabízí i poslední krok.`,
                },
                {
                  text: `Doplňte ceny. ${csText("catalog.starterPack.description")} Prázdná cena produkt přeskočí, nula je povolená.`,
                  shot: {
                    name: "starter-pack",
                    alt: "Startovní balíček s cenami produktů",
                  },
                },
                {
                  text: "Potvrďte tlačítkem s počtem položek. Chybějící kategorie se založí samy.",
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Když píšete název položky, nabídne knihovna návrhy. Výběr doplní název, obrázek, DPH a kategorii, cenu nikdy.",
                `Po uložení produktu z knihovny se objeví ${cs("catalog.editor.related.title")} s příbuznými produkty. Klepnutý produkt dostane štítek ${cs("catalog.library.pending")} a uloží se, až mu zadáte cenu.`,
                `Obrázek položky je vždy z knihovny, vlastní fotku nahrát nejde. ${cs("catalog.library.unlink")} obrázek odebere.`,
              ],
            },
          ],
        },
        {
          id: "dph",
          title: "Sazby DPH",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.taxesGroup")} › ${cs("settings.taxRates.title")}. Nový podnik tu má Základní sazbu 21 %, Sníženou sazbu 12 % a Osvobozeno od DPH 0 %.`,
                  shot: {
                    name: "tax-rates",
                    alt: "Daňové sazby nového podniku a formulář pro další",
                  },
                },
                {
                  text: "Hvězdičkou zvolte výchozí sazbu. Tu dostane každá nová položka. Výchozí je 21 %.",
                },
                {
                  text: `Další sazbu přidáte formulářem dole. Vyplňte název a procento a klepněte na ${cs("settings.taxRates.add")}.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: `${csText("settings.taxRates.description")} Archivovanou sazbu nové položky nenabízí, stávající položky ji mají dál. Když archivujete výchozí sazbu, nové položky začnou ${cs("catalog.editor.vat.none")}.`,
            },
            {
              kind: "note",
              tone: "tip",
              text: "Podnik na Slovensku si sazby přidá sám: nový podnik dostane vždy české. Slovenské sazby jsou 23 %, 19 % a 5 %. Pak je nastavte jako výchozí a české archivujte.",
            },
          ],
        },
        {
          id: "vypocet-dph",
          title: "Jak aplikace počítá DPH",
          blocks: [
            {
              kind: "list",
              items: [
                "Ceny položek jsou včetně DPH. Aplikace z nich DPH vypočítá po řádcích účtu.",
                `${cs("taxRecap.title")} je v detailu účtu a platby v ${cs("nav.activity")} a ve statistikách.`,
                `Přepínač ${cs("settings.profile.vatPayer")} najdete v ${cs("nav.settings")} › ${cs("settings.business.title")}. Plátce DPH nemůže uložit položku zdarma bez sazby DPH.`,
                "EET dostává jen celkovou tržbu, bez rozpisu DPH.",
              ],
            },
          ],
        },
        {
          id: "slevy",
          title: "Slevy",
          blocks: [
            {
              kind: "paragraph",
              text: `Slevu přidáte přes ⋯ › ${cs("catalog.editor.addDiscount")}. Je to položka se zápornou cenou, kterou naúčtujete jako každou jinou. ${csText("catalog.items.form.discount.description")}`,
            },
            {
              kind: "note",
              tone: "warning",
              text: "Než slevu založíte, aktualizujte aplikaci na všech zařízeních podniku. Starší verze slevy nepočítají správně.",
            },
          ],
        },
        {
          id: "ceny",
          title: "Ceny, měna a počet kusů",
          blocks: [
            {
              kind: "list",
              items: [
                "Ceny jsou v korunách, eurech nebo dolarech, nejvýš na dvě desetinná místa. Desetinná čárka i tečka fungují.",
                `Položka v jiné měně, než má účet, se v účtu neukáže. Měnu podniku nastavíte v ${cs("nav.settings")} › ${cs("settings.business.title")} › ${cs("settings.business.countryAndCurrency")}.`,
                `Cena 0 je povolená. Cenu, kterou předem neznáte, zadáte až při prodeji: zapněte u položky ${cs("catalog.items.form.customPrice.label")}.`,
                "Položka se prodává po kusech, nebo v jednotce, kterou jí nastavíte, třeba v kg, litrech nebo hodinách. Cena pak platí za jednu jednotku. Jak na to, popisuje návod [Prodej na váhu a za volnou cenu](prodej-na-vahu).",
                `Klepnutí na položku v účtu přidá jeden kus, klepnutím na počet zadáte víc najednou: „${csText("bill.brick.quantity.description")}“`,
              ],
            },
          ],
        },
        {
          id: "carove-kody",
          title: "Čárové kódy",
          blocks: [
            {
              kind: "list",
              items: [
                `Kód položky napište nebo naskenujte kamerou do pole ${cs("catalog.items.form.scanCode.label")} v plném formuláři.`,
                `V účtu zapnete kameru tlačítkem ${cs("bill.scan.toggle.aria")}. Kód, který nezná (${cs("bill.scan.unknown.title")}), nabídne rovnou založit jako položku.`,
                "Čtečka čárových kódů přes USB nebo Bluetooth funguje jako klávesnice. Na hlavní obrazovce otevře nový účet s naskenovanou položkou, v seznamu položek položku najde nebo založí.",
                `Název podle kódu umí aplikace dohledat v databázi Open Food Facts. Je to vypnuté, zapnete to v ${cs("nav.settings")} › ${cs("settings.about.title")} › ${cs("settings.about.privacy.title")} › ${cs("settings.privacy.productLookup.title")}.`,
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
                  question: `„${csText("catalog.items.form.price.invalid")}“`,
                  answer:
                    "Cena má nejvýš dvě desetinná místa a jen číslice s čárkou nebo tečkou.",
                },
                {
                  question: `„${csText("catalog.editor.newItem.discount")}“`,
                  answer:
                    "Do řádku jste napsali zápornou cenu. Slevu založíte jen přes menu ⋯.",
                },
                {
                  question: `„${csText("catalog.items.form.price.zeroWithoutTaxRate")}“`,
                  answer:
                    "Jste plátce DPH a položka za 0 nemá sazbu. Vyberte sazbu, třeba 0 %, nebo zadejte cenu.",
                },
                {
                  question: `„${csText("catalog.items.form.price.signChange")}“`,
                  answer:
                    "Jestli je položka sleva, se určuje jen při založení. Založte novou položku a starou smažte.",
                },
                {
                  question: `„${csText("catalog.categories.form.name.taken")}“`,
                  answer: "Zvolte jiný název, nebo použijte tu existující.",
                },
                {
                  question: `„${csText("settings.taxRates.rate.invalid")}“`,
                  answer:
                    "Sazba je procento od 0 do 100, nejvýš na dvě desetinná místa.",
                },
                {
                  question: "Položka se v účtu neukazuje",
                  answer: `Je v jiné měně než účet, nebo je vybraná jiná kategorie. Klepněte na ${cs("bill.category.all")}.`,
                },
                {
                  question: "Knihovna nic nenabízí",
                  answer:
                    "Knihovna se nenačetla, nejspíš bez internetu. Chybu aplikace neukazuje, jen chybí návrhy, obrázky a balíčky. Zkuste to po připojení.",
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
                  question: "Můžu k položce nahrát vlastní fotku?",
                  answer: "Ne. Obrázek položky je vždy z knihovny produktů.",
                },
                {
                  question: "Jak prodávat na váhu?",
                  answer:
                    "Nastavte položce jednotku kg a cenu za kilogram. Pokladna se pak při prodeji zeptá na váhu. Postup je v návodu [Prodej na váhu a za volnou cenu](prodej-na-vahu).",
                },
                {
                  question: "Změní se staré účty, když změním cenu?",
                  answer:
                    "Ne. Prodaná položka si nese cenu i sazbu DPH z doby prodeje.",
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Položky, kategórie a DPH",
      description:
        "Ako zostaviť ponuku: položky s cenou a sadzbou DPH, kategórie, štartovací balíček z knižnice produktov, zľavy a čiarové kódy.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                `Položky spravujete v ${sk("nav.settings")} › ${sk("settings.salesGroup")} › ${sk("catalog.items.title")}. Položka je riadok s názvom, cenou a sadzbou DPH.`,
                "Ceny zadávate vrátane DPH. DPH z nich aplikácia spočíta sama.",
                "Kategórie triedia položky v účte. Novú založíte pod zoznamom položiek.",
                "Najrýchlejší štart je štartovací balíček z knižnice produktov: názvy, obrázky a DPH doplní aplikácia, vy len ceny.",
              ],
            },
          ],
        },
        {
          id: "pridani",
          title: "Pridanie položky",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.salesGroup")} › ${sk("catalog.items.title")}. Položky sú v sekciách podľa kategórií, na konci každej je prázdny riadok pre novú.`,
                },
                {
                  text: `Napíšte názov. ${skText("catalog.editor.newItem.hint")}`,
                },
                {
                  text: "Zadajte cenu a potvrďte Enterom. Sadzbu DPH predvyplní predvolená, inú vyberiete na konci riadku. Položka sa uloží hneď a kurzor skočí na ďalšiu.",
                  shot: {
                    name: "items",
                    alt: "Zoznam položiek s cenou a DPH a prázdnym riadkom pre ďalšiu",
                  },
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `Popis, interný názov pre obsluhu, EAN alebo SKU vyplníte v úplnom formulári: ⋯ (${sk("catalog.editor.more")}) › ${sk("catalog.editor.addFull")}.`,
            },
          ],
        },
        {
          id: "uprava",
          title: "Úprava a vymazanie položky",
          blocks: [
            {
              kind: "list",
              items: [
                `Ťuknutím na položku otvoríte jej formulár. Každé pole sa uloží samo, formulár zatvoríte tlačidlom ${sk("catalog.items.form.done")}.`,
                `${sk("catalog.items.form.internalName.label")} v časti ${sk("catalog.items.form.section.staff")} uvidí obsluha namiesto verejného názvu, v účte aj v zozname položiek.`,
                `Do inej kategórie položku presuniete poľom ${sk("catalog.items.form.category.label")}. Poradie položiek meniť nemožno, nové pribúdajú na koniec.`,
                "Zmena ceny alebo DPH platí pre nové predaje. Účty a platby, ktoré už položku majú, si nechajú jej pôvodnú cenu a sadzbu.",
                `${sk("catalog.items.delete")} je dole vo formulári. Účty a platby, v ktorých položka už je, si zachovajú vlastnú kópiu. Dočasne skryť položku nemožno.`,
              ],
            },
          ],
        },
        {
          id: "kategorie",
          title: "Kategórie",
          blocks: [
            {
              kind: "list",
              items: [
                `Novú kategóriu založíte v poli „${skText("catalog.editor.newCategory.placeholder")}“ na konci zoznamu. Po Enteri sa pridá na koniec a kurzor skočí do jej prvého riadku.`,
                `Kategóriu premenujete ťuknutím na jej názov alebo ceruzkou. Poradie kategórií meníte v jej menu ⋯: ${sk("catalog.editor.section.moveUp")} a ${sk("catalog.editor.section.moveDown")}.`,
                `${sk("catalog.categories.delete")} je v rovnakom menu. Položky sa nevymažú, len prejdú do ${sk("catalog.items.category.uncategorized")}.`,
                "V účte sú kategórie ako štítky nad položkami. Ukáže sa len kategória, ktorá má nejakú položku.",
              ],
            },
          ],
        },
        {
          id: "knihovna",
          title: "Knižnica produktov a štartovací balíček",
          blocks: [
            {
              kind: "paragraph",
              text: "Aplikácia pozná zdieľanú knižnicu produktov kaviarní, bistier a barov: názvy, obrázky a sadzby DPH. Ceny v nej nie sú, tie zadávate vy. Knižnica sa stiahne do zariadenia a hľadá sa v nej tam, takže čo píšete, nikam neodchádza.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte štartovací balíček. Na prázdnom zozname položiek je karta ${sk("catalog.editor.empty.packs.title")}, inokedy ho nájdete v ⋯ › ${sk("catalog.starterPack.title")}. Pri založení podniku ho ponúka aj posledný krok.`,
                },
                {
                  text: `Doplňte ceny. ${skText("catalog.starterPack.description")} Prázdna cena produkt preskočí, nula je povolená.`,
                  shot: {
                    name: "starter-pack",
                    alt: "Štartovací balíček s cenami produktov",
                  },
                },
                {
                  text: "Potvrďte tlačidlom s počtom položiek. Chýbajúce kategórie sa založia samy.",
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Keď píšete názov položky, ponúkne knižnica návrhy. Výber doplní názov, obrázok, DPH a kategóriu, cenu nikdy.",
                `Po uložení produktu z knižnice sa objaví ${sk("catalog.editor.related.title")} s príbuznými produktmi. Ťuknutý produkt dostane štítok ${sk("catalog.library.pending")} a uloží sa, keď mu zadáte cenu.`,
                `Obrázok položky je vždy z knižnice, vlastnú fotku nahrať nemožno. ${sk("catalog.library.unlink")} obrázok odoberie.`,
              ],
            },
          ],
        },
        {
          id: "dph",
          title: "Sadzby DPH",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.taxesGroup")} › ${sk("settings.taxRates.title")}. Nový podnik tu má české sadzby: Základní sazba 21 %, Snížená sazba 12 % a Osvobozeno od DPH 0 %.`,
                  shot: {
                    name: "tax-rates",
                    alt: "Daňové sadzby nového podniku a formulár pre ďalšiu",
                  },
                },
                {
                  text: "Hviezdičkou zvoľte predvolenú sadzbu. Tú dostane každá nová položka. Predvolená je 21 %.",
                },
                {
                  text: `Ďalšiu sadzbu pridáte formulárom dole. Vyplňte názov a percento a ťuknite na ${sk("settings.taxRates.add")}.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: `${skText("settings.taxRates.description")} Archivovanú sadzbu nové položky neponúkajú, existujúce položky ju majú ďalej. Keď archivujete predvolenú sadzbu, nové položky začnú ${sk("catalog.editor.vat.none")}.`,
            },
            {
              kind: "note",
              tone: "tip",
              text: "Podnik na Slovensku si sadzby pridá sám: nový podnik dostane vždy české. Slovenské sadzby sú 23 %, 19 % a 5 %. Potom ich nastavte ako predvolené a české archivujte.",
            },
          ],
        },
        {
          id: "vypocet-dph",
          title: "Ako aplikácia počíta DPH",
          blocks: [
            {
              kind: "list",
              items: [
                "Ceny položiek sú vrátane DPH. Aplikácia z nich DPH vypočíta po riadkoch účtu.",
                `${sk("taxRecap.title")} je v detaile účtu a platby v ${sk("nav.activity")} a v štatistikách.`,
                `Prepínač ${sk("settings.profile.vatPayer")} nájdete v ${sk("nav.settings")} › ${sk("settings.business.title")}. Platiteľ DPH nemôže uložiť položku zadarmo bez sadzby DPH.`,
                "EET dostáva len celkovú tržbu, bez rozpisu DPH.",
              ],
            },
          ],
        },
        {
          id: "slevy",
          title: "Zľavy",
          blocks: [
            {
              kind: "paragraph",
              text: `Zľavu pridáte cez ⋯ › ${sk("catalog.editor.addDiscount")}. Je to položka so zápornou cenou, ktorú naúčtujete ako každú inú. ${skText("catalog.items.form.discount.description")}`,
            },
            {
              kind: "note",
              tone: "warning",
              text: "Kým zľavu založíte, aktualizujte aplikáciu na všetkých zariadeniach podniku. Staršie verzie zľavy nepočítajú správne.",
            },
          ],
        },
        {
          id: "ceny",
          title: "Ceny, mena a počet kusov",
          blocks: [
            {
              kind: "list",
              items: [
                "Ceny sú v korunách, eurách alebo dolároch, najviac na dve desatinné miesta. Desatinná čiarka aj bodka fungujú.",
                `Položka v inej mene, než má účet, sa v účte neukáže. Menu podniku nastavíte v ${sk("nav.settings")} › ${sk("settings.business.title")} › ${sk("settings.business.countryAndCurrency")}.`,
                `Cena 0 je povolená. Cenu, ktorú vopred nepoznáte, zadáte až pri predaji: zapnite pri položke ${sk("catalog.items.form.customPrice.label")}.`,
                "Položka sa predáva po kusoch, alebo v jednotke, ktorú jej nastavíte, napríklad v kg, litroch alebo hodinách. Cena potom platí za jednu jednotku. Ako na to, opisuje návod [Predaj na váhu a za voľnú cenu](prodej-na-vahu).",
                `Ťuknutie na položku v účte pridá jeden kus, ťuknutím na počet zadáte viac naraz: „${skText("bill.brick.quantity.description")}“`,
              ],
            },
          ],
        },
        {
          id: "carove-kody",
          title: "Čiarové kódy",
          blocks: [
            {
              kind: "list",
              items: [
                `Kód položky napíšte alebo naskenujte kamerou do poľa ${sk("catalog.items.form.scanCode.label")} v úplnom formulári.`,
                `V účte zapnete kameru tlačidlom ${sk("bill.scan.toggle.aria")}. Kód, ktorý nepozná (${sk("bill.scan.unknown.title")}), ponúkne rovno založiť ako položku.`,
                "Čítačka čiarových kódov cez USB alebo Bluetooth funguje ako klávesnica. Na hlavnej obrazovke otvorí nový účet s naskenovanou položkou, v zozname položiek položku nájde alebo založí.",
                `Názov podľa kódu vie aplikácia dohľadať v databáze Open Food Facts. Je to vypnuté, zapnete to v ${sk("nav.settings")} › ${sk("settings.about.title")} › ${sk("settings.about.privacy.title")} › ${sk("settings.privacy.productLookup.title")}.`,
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
                  question: `„${skText("catalog.items.form.price.invalid")}“`,
                  answer:
                    "Cena má najviac dve desatinné miesta a len číslice s čiarkou alebo bodkou.",
                },
                {
                  question: `„${skText("catalog.editor.newItem.discount")}“`,
                  answer:
                    "Do riadku ste napísali zápornú cenu. Zľavu založíte len cez menu ⋯.",
                },
                {
                  question: `„${skText("catalog.items.form.price.zeroWithoutTaxRate")}“`,
                  answer:
                    "Ste platiteľ DPH a položka za 0 nemá sadzbu. Vyberte sadzbu, napríklad 0 %, alebo zadajte cenu.",
                },
                {
                  question: `„${skText("catalog.items.form.price.signChange")}“`,
                  answer:
                    "Či je položka zľava, sa určuje len pri založení. Založte novú položku a starú vymažte.",
                },
                {
                  question: `„${skText("catalog.categories.form.name.taken")}“`,
                  answer: "Zvoľte iný názov, alebo použite tú existujúcu.",
                },
                {
                  question: `„${skText("settings.taxRates.rate.invalid")}“`,
                  answer:
                    "Sadzba je percento od 0 do 100, najviac na dve desatinné miesta.",
                },
                {
                  question: "Položka sa v účte neukazuje",
                  answer: `Je v inej mene ako účet, alebo je vybraná iná kategória. Ťuknite na ${sk("bill.category.all")}.`,
                },
                {
                  question: "Knižnica nič neponúka",
                  answer:
                    "Knižnica sa nenačítala, najskôr bez internetu. Chybu aplikácia neukazuje, len chýbajú návrhy, obrázky a balíčky. Skúste to po pripojení.",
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
                  question: "Môžem k položke nahrať vlastnú fotku?",
                  answer: "Nie. Obrázok položky je vždy z knižnice produktov.",
                },
                {
                  question: "Ako predávať na váhu?",
                  answer:
                    "Nastavte položke jednotku kg a cenu za kilogram. Pokladnica sa potom pri predaji opýta na váhu. Postup je v návode [Predaj na váhu a za voľnú cenu](prodej-na-vahu).",
                },
                {
                  question: "Zmenia sa staré účty, keď zmením cenu?",
                  answer:
                    "Nie. Predaná položka si nesie cenu aj sadzbu DPH z času predaja.",
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Items, categories and VAT",
      description:
        "How to build your menu: items with a price and a VAT rate, categories, a starter pack from the product library, discounts and barcodes.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                `Items live in ${en("nav.settings")} › ${en("settings.salesGroup")} › ${en("catalog.items.title")}. An item is a row with a name, a price and a VAT rate.`,
                "Prices include VAT. The app works the VAT out of them itself.",
                "Categories sort the items on a bill. Add a new one below the list of items.",
                "The quickest start is a starter pack from the product library: the app fills in names, pictures and VAT, you only add prices.",
              ],
            },
          ],
        },
        {
          id: "pridani",
          title: "Adding an item",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.salesGroup")} › ${en("catalog.items.title")}. Items sit in sections by category, each ending with an empty row for a new one.`,
                },
                {
                  text: `Type the name. ${enText("catalog.editor.newItem.hint")}`,
                },
                {
                  text: "Type the price and press Enter. The VAT starts on the default rate; pick another at the end of the row. The item is saved at once and the cursor moves on to the next.",
                  shot: {
                    name: "items",
                    alt: "The list of items with prices and VAT and an empty row for the next",
                  },
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `A description, an internal name for staff, a barcode or a SKU go into the full form: ⋯ (${en("catalog.editor.more")}) › ${en("catalog.editor.addFull")}.`,
            },
          ],
        },
        {
          id: "uprava",
          title: "Changing and deleting an item",
          blocks: [
            {
              kind: "list",
              items: [
                `Tap an item to open its form. Each field saves itself; close the form with ${en("catalog.items.form.done")}.`,
                `Staff see the ${en("catalog.items.form.internalName.label")} under ${en("catalog.items.form.section.staff")} instead of the public name, on the bill and in the list of items.`,
                `Move an item to another category with its ${en("catalog.items.form.category.label")} field. Items can't be reordered; new ones are added at the end.`,
                "A new price or VAT rate applies to new sales. Bills and payments that already have the item keep its old price and rate.",
                `${en("catalog.items.delete")} is at the bottom of the form. Bills and payments that already have the item keep their own copy. An item can't be hidden for a while.`,
              ],
            },
          ],
        },
        {
          id: "kategorie",
          title: "Categories",
          blocks: [
            {
              kind: "list",
              items: [
                `Add a category in the “${enText("catalog.editor.newCategory.placeholder")}” field at the end of the list. Enter adds it at the end and puts the cursor in its first row.`,
                `Rename a category by tapping its name or the pencil. Reorder categories from their ⋯ menu: ${en("catalog.editor.section.moveUp")} and ${en("catalog.editor.section.moveDown")}.`,
                `${en("catalog.categories.delete")} is in the same menu. The items are not deleted; they move to ${en("catalog.items.category.uncategorized")}.`,
                "On a bill, categories are chips above the items. Only a category with items shows.",
              ],
            },
          ],
        },
        {
          id: "knihovna",
          title: "The product library and starter packs",
          blocks: [
            {
              kind: "paragraph",
              text: "The app knows a shared library of café, bistro and bar products: names, pictures and VAT rates. It has no prices; those are yours. The library is downloaded to the device and searched there, so nothing you type leaves it.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Open a starter pack. An empty list of items shows a ${en("catalog.editor.empty.packs.title")} card; otherwise it is under ⋯ › ${en("catalog.starterPack.title")}. The last step of setting up a business offers it too.`,
                },
                {
                  text: `Fill in the prices. ${enText("catalog.starterPack.description")} A blank price skips the product; zero is allowed.`,
                  shot: {
                    name: "starter-pack",
                    alt: "A starter pack with product prices",
                  },
                },
                {
                  text: "Confirm with the button showing the number of items. Missing categories are created along the way.",
                },
              ],
            },
            {
              kind: "list",
              items: [
                "While you type an item's name, the library suggests products. A pick fills in the name, picture, VAT and category, never the price.",
                `After you save a library product, ${en("catalog.editor.related.title")} offers related ones. A product you tap is marked ${en("catalog.library.pending")} and saved once you give it a price.`,
                `An item's picture always comes from the library; you can't upload your own photo. ${en("catalog.library.unlink")} removes the picture.`,
              ],
            },
          ],
        },
        {
          id: "dph",
          title: "VAT rates",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.taxesGroup")} › ${en("settings.taxRates.title")}. A new business has the Czech rates, named in Czech: Základní sazba 21 %, Snížená sazba 12 % and Osvobozeno od DPH 0 %.`,
                  shot: {
                    name: "tax-rates",
                    alt: "A new business's tax rates and the form for another",
                  },
                },
                {
                  text: "Pick the default rate with the star. Every new item gets it. The default is 21 %.",
                },
                {
                  text: `Add another rate with the form at the bottom. Fill in a name and the percentage and tap ${en("settings.taxRates.add")}.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: `${enText("settings.taxRates.description")} New items don't offer an archived rate; existing items keep it. Archiving the default rate makes new items start on ${en("catalog.editor.vat.none")}.`,
            },
            {
              kind: "note",
              tone: "tip",
              text: "A business in Slovakia adds its rates by hand: a new business always gets the Czech ones. The Slovak rates are 23 %, 19 % and 5 %. Then make them the default and archive the Czech ones.",
            },
          ],
        },
        {
          id: "vypocet-dph",
          title: "How the app counts VAT",
          blocks: [
            {
              kind: "list",
              items: [
                "Item prices include VAT. The app works the VAT out per line of the bill.",
                `The ${en("taxRecap.title")} is in a bill's and a payment's detail in ${en("nav.activity")}, and in the statistics.`,
                `The ${en("settings.profile.vatPayer")} switch is in ${en("nav.settings")} › ${en("settings.business.title")}. A VAT payer can't save a free item without a VAT rate.`,
                "EET receives only the total, with no VAT breakdown.",
              ],
            },
          ],
        },
        {
          id: "slevy",
          title: "Discounts",
          blocks: [
            {
              kind: "paragraph",
              text: `Add a discount through ⋯ › ${en("catalog.editor.addDiscount")}. It is an item with a negative price that you ring up like any other. ${enText("catalog.items.form.discount.description")}`,
            },
            {
              kind: "note",
              tone: "warning",
              text: "Update the app on every device of the business before you add a discount. Older versions count discounts wrong.",
            },
          ],
        },
        {
          id: "ceny",
          title: "Prices, currency and quantities",
          blocks: [
            {
              kind: "list",
              items: [
                "Prices are in Czech crowns, euros or dollars, with at most two decimals. A decimal comma or point both work.",
                `An item in a currency other than the bill's doesn't show on that bill. Set the business's currency in ${en("nav.settings")} › ${en("settings.business.title")} › ${en("settings.business.countryAndCurrency")}.`,
                `A price of 0 is allowed. A price you don't know ahead is typed at the sale: turn on ${en("catalog.items.form.customPrice.label")} for the item.`,
                "An item sells by the piece or in a unit you give it, such as kg, litres or hours. Its price is then for one unit. See [Selling by weight and at an open price](prodej-na-vahu).",
                `Tapping an item on a bill adds one; tap the count to add several at once: “${enText("bill.brick.quantity.description")}”`,
              ],
            },
          ],
        },
        {
          id: "carove-kody",
          title: "Barcodes",
          blocks: [
            {
              kind: "list",
              items: [
                `Type an item's code, or scan it with the camera, into ${en("catalog.items.form.scanCode.label")} in the full form.`,
                `On a bill, ${en("bill.scan.toggle.aria")} turns the camera on. A code it doesn't know (${en("bill.scan.unknown.title")}) can be added as an item straight away.`,
                "A USB or Bluetooth barcode reader works as a keyboard. On the home screen it opens a new bill with the scanned item; in the list of items it finds the item or starts a new one.",
                `The app can look a code's name up in the Open Food Facts database. It is off; turn it on in ${en("nav.settings")} › ${en("settings.about.title")} › ${en("settings.about.privacy.title")} › ${en("settings.privacy.productLookup.title")}.`,
              ],
            },
          ],
        },
        {
          id: "kdyz-neco-nejde",
          title: "When something goes wrong",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: `“${enText("catalog.items.form.price.invalid")}”`,
                  answer:
                    "A price has at most two decimals and only digits with a comma or a point.",
                },
                {
                  question: `“${enText("catalog.editor.newItem.discount")}”`,
                  answer:
                    "You typed a negative price into the row. A discount is added only through the ⋯ menu.",
                },
                {
                  question: `“${enText("catalog.items.form.price.zeroWithoutTaxRate")}”`,
                  answer:
                    "You are a VAT payer and the item at 0 has no rate. Pick a rate, 0 % for instance, or type a price.",
                },
                {
                  question: `“${enText("catalog.items.form.price.signChange")}”`,
                  answer:
                    "Whether an item is a discount is set only when it is added. Add a new item and delete the old one.",
                },
                {
                  question: `“${enText("catalog.categories.form.name.taken")}”`,
                  answer: "Choose another name, or use the existing category.",
                },
                {
                  question: `“${enText("settings.taxRates.rate.invalid")}”`,
                  answer:
                    "A rate is a percentage from 0 to 100, with at most two decimals.",
                },
                {
                  question: "An item doesn't show on the bill",
                  answer: `It is in another currency than the bill, or another category is selected. Tap ${en("bill.category.all")}.`,
                },
                {
                  question: "The library suggests nothing",
                  answer:
                    "The library didn't load, most likely without internet. The app shows no error; only the suggestions, pictures and packs are missing. Try again once online.",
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
                  question: "Can I upload my own photo for an item?",
                  answer:
                    "No. An item's picture always comes from the product library.",
                },
                {
                  question: "How do I sell by weight?",
                  answer:
                    "Give the item the unit kg and a price per kilogram. The till then asks for the weight at the sale. The steps are in [Selling by weight and at an open price](prodej-na-vahu).",
                },
                {
                  question: "Do old bills change when I change a price?",
                  answer:
                    "No. A sold item carries the price and VAT rate it had when it was sold.",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
