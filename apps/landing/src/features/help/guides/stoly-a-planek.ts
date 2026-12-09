import { appLabels, appTexts, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")
const csText = appTexts("cs")
const skText = appTexts("sk")
const enText = appTexts("en")

/** Tables, areas, the floor plan editor and home's Bills mode. */
export const stolyAPlanek: HelpGuide = {
  category: "selling",
  updated: "2026-12-09",
  related: ["prodej-na-ucty", "polozky-a-dph"],
  content: {
    cs: {
      title: "Stoly, oblasti a plánek",
      description:
        "Jak rozdělit podnik na oblasti, přidat stoly, nakreslit plánek místnosti a prodávat z hlavní obrazovky podle stolů.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                `Stoly a oblasti spravujete v ${cs("nav.settings")} › ${cs("settings.salesGroup")} › ${cs("catalog.tables.areasTitle")}.`,
                "Oblast je část podniku, třeba sál, terasa nebo bar. Každá má vlastní plánek místnosti.",
                "Stůl má název, nepovinný počet míst a tvar. Stoly bez oblasti fungují taky, jen nemají plánek.",
                `Na hlavní obrazovce v režimu ${cs("nav.pos")} vidíte stoly jako dlaždice, nebo rozmístěné v plánku oblasti.`,
              ],
            },
          ],
        },
        {
          id: "oblasti-a-stoly",
          title: "Oblasti a stoly",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.salesGroup")} › ${cs("catalog.tables.areasTitle")}. Nahoře jsou tlačítka ${cs("catalog.tables.add")} a ${cs("catalog.areas.add")}.`,
                },
                {
                  text: `Přidejte oblast. Klepněte na ${cs("catalog.areas.add")}, napište název a nastavte šířku a hloubku místnosti po půl metru. Velikost místnosti jde kdykoli změnit.`,
                },
                {
                  text: `Přidejte stoly. Na konci každé oblasti je řádek pro nový stůl, který oblast rovnou předvyplní. Vyplňte ${cs("catalog.tables.form.name.label")}, nepovinně ${cs("catalog.tables.form.seatCount.label")}, zvolte ${cs("catalog.tables.form.shape.label")} a potvrďte ${cs("catalog.tables.form.save.create")}.`,
                  shot: {
                    name: "table-areas",
                    alt: "Stoly rozdělené do oblastí Sál a Terasa",
                  },
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Klepnutím na stůl otevřete jeho formulář. Každé pole se uloží samo, jakmile ho opustíte.",
                `Pořadí měníte v menu ⋯ u stolu nebo oblasti: ${cs("catalog.tables.moveUp")} a ${cs("catalog.tables.moveDown")}. Ve stejném pořadí ukazuje stoly hlavní obrazovka.`,
                `Do jiné oblasti stůl přesunete polem ${cs("catalog.tables.form.area.label")}. Z plánku původní oblasti přitom zmizí.`,
                "Nový název stolu se ukáže i na účtech, které u něj už byly.",
                `${cs("catalog.tables.delete")} je dole ve formuláři stolu. Uzavřené účty si název smazaného stolu ponechají.`,
                `${cs("catalog.areas.delete")} je na stránce oblasti a smaže oblast i s plánkem. Její stoly zůstanou, přejdou do ${cs("catalog.tables.noArea")} a ztratí místo v plánku.`,
              ],
            },
          ],
        },
        {
          id: "planek",
          title: "Plánek oblasti",
          blocks: [
            {
              kind: "paragraph",
              text: "Plánek kreslí místnost oblasti shora i se stoly a jejich židlemi. Obsluha podle něj na hlavní obrazovce hned pozná, který stůl je který.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete plánek. V seznamu stolů klepněte u oblasti na ${cs("catalog.areas.plan")}.`,
                },
                {
                  text: `Rozmístěte stoly. V menu ⋯ zvolte ${cs("catalog.tablePlan.arrange")} a aplikace dá stoly oblasti na volná místa. Po jednom je přidáte přes ${cs("catalog.tablePlan.add")}, kde jsou i nové stoly s předvoleným tvarem a počtem míst.`,
                },
                {
                  text: "Upravte rozestavení. Stůl posunete tažením a za rohy změníte jeho velikost. Stoly se přichytávají k mřížce po 50 cm a nevyjedou za stěny.",
                  shot: {
                    name: "table-plan",
                    alt: "Editor plánku se stoly v sále",
                  },
                },
              ],
            },
            {
              kind: "list",
              items: [
                `Plánek nemá tlačítko pro uložení, každá změna se uloží hned. ${cs("catalog.tablePlan.undo")} a ${cs("catalog.tablePlan.redo")} fungují, dokud editor nezavřete; smazaný stůl ani plochu ale nevrátí.`,
                `Klepnutím vyberete stůl a změníte jeho název, počet míst nebo tvar. Najdete tu i ${cs("catalog.tablePlan.duplicate")} a ${cs("catalog.tablePlan.unplace")}.`,
                `Podržením stolu začnete vybírat víc stolů najednou. Vybrané stoly jde ${cs("catalog.tablePlan.align")} nebo ${cs("catalog.tablePlan.distribute")}.`,
                `${cs("catalog.tablePlan.numbering")} v menu ⋯ přejmenuje stoly v pořadí, v jakém na ně ťuknete. Nastavíte předponu a číslo, od kterého se začíná.`,
                `${cs("catalog.tablePlan.zone.add")} označí bar, pult nebo pódium. Stěny ani dveře plánek nekreslí a místnost je vždy obdélník.`,
                `Kontrola plánku hlídá překrývající se stoly, stoly za stěnou nebo na ploše, dva stoly se stejným názvem a průchody užší než 60 cm. ${csText("catalog.tablePlan.checks.footnote")}`,
                "Plánek jde upravovat i na telefonu. Na tabletu na šířku nebo na počítači má vedle sebe seznam stolů, plánek i panel vybraného stolu.",
              ],
            },
          ],
        },
        {
          id: "hlavni-obrazovka",
          title: "Stoly na hlavní obrazovce",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Zapněte režim ${cs("nav.pos")}. V ${cs("nav.settings")} › ${cs("settings.salesGroup")} › ${cs("settings.homeScreen.title")} zapnete ${cs("nav.numpad")}, ${cs("nav.pos")} nebo oba. Zapnuté režimy platí pro všechna zařízení účtu a se dvěma režimy je přepínač vlevo nahoře na hlavní obrazovce.`,
                },
                {
                  text: `Vyberte oblast. Nad stoly jsou štítky ${cs("home.pos.filter.all")}, ${cs("bill.table.dialog.none")} a jednotlivé oblasti s počtem obsazených stolů.`,
                },
                {
                  text: `Přepněte na plánek. Když je vybraná jedna oblast a má stoly v plánku, objeví se přepínač ${cs("home.sales.view.grid")} a ${cs("home.sales.view.plan")}. Stoly, které v plánku nejsou, najdete pod ním v části ${cs("home.sales.plan.unplaced")}.`,
                  shot: {
                    name: "home-plan",
                    alt: "Hlavní obrazovka s plánkem sálu a dvěma obsazenými stoly",
                  },
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Volný stůl je jen obrys. Obsazený je zlatý a ukazuje útratu, dobu od otevření a počet kusů.",
                `${cs("home.sales.tile.paying")} znamená, že se účet právě platí. ${cs("home.sales.tile.partiallyPaid")} má účet zaplacený jen zčásti.`,
                "Doba od otevření se po 2 hodinách zvýrazní jako upozornění, po 12 hodinách jako výstraha.",
                "Klepnutí na volný stůl založí účet, na obsazený ho otevře. Stůl s více účty nebo podržený stůl ukáže všechny své účty.",
                "Na tabletu na šířku se účty vybraného stolu ukážou v panelu vedle stolů.",
                "Účet bez položek, názvu a plateb stůl neobsadí.",
                "Zvolenou oblast i mřížku nebo plánek si pamatuje každé zařízení zvlášť. Z hlavní obrazovky plánek upravit nejde.",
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
                  question: "Proč nejde stůl smazat?",
                  answer:
                    "Na stole je otevřený účet, i kdyby byl prázdný. Zaplaťte ho, nebo ho přesuňte k jinému stolu tlačítkem se jménem stolu v účtu.",
                },
                {
                  question: "Proč na hlavní obrazovce nevidím oblasti?",
                  answer:
                    "Štítky oblastí se ukážou, až má aspoň jedna oblast nějaký stůl. Oblast bez stolů štítek nemá.",
                },
                {
                  question: "Proč nevidím přepínač na plánek?",
                  answer: `Přepínač je jen u vybrané oblasti, která má v plánku aspoň jeden stůl. U štítku ${cs("home.pos.filter.all")} ho nenajdete.`,
                },
                {
                  question: "Plánek hlásí chyby. Uložil se?",
                  answer:
                    "Ano. Kontrola jen upozorňuje, ukládání neblokuje. Klepnutím na hlášení otevřete seznam chyb a u každé tlačítkem ukážete, kde je.",
                },
                {
                  question:
                    "Aplikace píše, že v místnosti už není volné místo.",
                  answer: `Nový stůl se do plánku nevešel a zůstal mimo něj. Zvětšete místnost přes ⋯ › ${cs("catalog.tablePlan.roomSize")}, nebo stoly v plánku přisuňte k sobě.`,
                },
                {
                  question: "Musím mít stoly, abych mohl prodávat na účty?",
                  answer: `Nemusíte. Bez stolů ukazuje hlavní obrazovka seznam účtů a ${cs("tables.tile.newBill")} založí účet bez stolu.`,
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Stoly, oblasti a plán",
      description:
        "Ako rozdeliť podnik na oblasti, pridať stoly, nakresliť plán miestnosti a predávať z hlavnej obrazovky podľa stolov.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                `Stoly a oblasti spravujete v ${sk("nav.settings")} › ${sk("settings.salesGroup")} › ${sk("catalog.tables.areasTitle")}.`,
                "Oblasť je časť podniku, napríklad sála, terasa alebo bar. Každá má vlastný plán miestnosti.",
                "Stôl má názov, nepovinný počet miest a tvar. Stoly bez oblasti fungujú tiež, len nemajú plán.",
                `Na hlavnej obrazovke v režime ${sk("nav.pos")} vidíte stoly ako dlaždice alebo rozmiestnené na pláne oblasti.`,
              ],
            },
          ],
        },
        {
          id: "oblasti-a-stoly",
          title: "Oblasti a stoly",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.salesGroup")} › ${sk("catalog.tables.areasTitle")}. Hore sú tlačidlá ${sk("catalog.tables.add")} a ${sk("catalog.areas.add")}.`,
                },
                {
                  text: `Pridajte oblasť. Ťuknite na ${sk("catalog.areas.add")}, napíšte názov a nastavte šírku a hĺbku miestnosti po pol metri. Veľkosť miestnosti sa dá kedykoľvek zmeniť.`,
                },
                {
                  text: `Pridajte stoly. Na konci každej oblasti je riadok pre nový stôl, ktorý oblasť rovno predvyplní. Vyplňte ${sk("catalog.tables.form.name.label")}, nepovinne ${sk("catalog.tables.form.seatCount.label")}, zvoľte ${sk("catalog.tables.form.shape.label")} a potvrďte ${sk("catalog.tables.form.save.create")}.`,
                  shot: {
                    name: "table-areas",
                    alt: "Stoly rozdelené do oblastí Sála a Terasa",
                  },
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Ťuknutím na stôl otvoríte jeho formulár. Každé pole sa uloží samo, hneď ako ho opustíte.",
                `Poradie meníte v ponuke ⋯ pri stole alebo oblasti: ${sk("catalog.tables.moveUp")} a ${sk("catalog.tables.moveDown")}. V rovnakom poradí ukazuje stoly hlavná obrazovka.`,
                `Do inej oblasti stôl presuniete poľom ${sk("catalog.tables.form.area.label")}. Z plánu pôvodnej oblasti pritom zmizne.`,
                "Nový názov stola sa ukáže aj na účtoch, ktoré pri ňom už boli.",
                `${sk("catalog.tables.delete")} je dole vo formulári stola. Uzavreté účty si názov vymazaného stola ponechajú.`,
                `${sk("catalog.areas.delete")} je na stránke oblasti a vymaže oblasť aj s plánom. Jej stoly zostanú, prejdú do ${sk("catalog.tables.noArea")} a stratia miesto na pláne.`,
              ],
            },
          ],
        },
        {
          id: "planek",
          title: "Plán oblasti",
          blocks: [
            {
              kind: "paragraph",
              text: "Plán kreslí miestnosť oblasti zhora aj so stolmi a ich stoličkami. Obsluha podľa neho na hlavnej obrazovke hneď spozná, ktorý stôl je ktorý.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte plán. V zozname stolov ťuknite pri oblasti na ${sk("catalog.areas.plan")}.`,
                },
                {
                  text: `Rozmiestnite stoly. V ponuke ⋯ zvoľte ${sk("catalog.tablePlan.arrange")} a aplikácia dá stoly oblasti na voľné miesta. Po jednom ich pridáte cez ${sk("catalog.tablePlan.add")}, kde sú aj nové stoly s predvoleným tvarom a počtom miest.`,
                },
                {
                  text: "Upravte rozostavenie. Stôl posuniete ťahaním a za rohy zmeníte jeho veľkosť. Stoly sa prichytávajú k mriežke po 50 cm a nevyjdú za steny.",
                  shot: {
                    name: "table-plan",
                    alt: "Editor plánu so stolmi v sále",
                  },
                },
              ],
            },
            {
              kind: "list",
              items: [
                `Plán nemá tlačidlo na uloženie, každá zmena sa uloží hneď. ${sk("catalog.tablePlan.undo")} a ${sk("catalog.tablePlan.redo")} fungujú, kým editor nezavriete; vymazaný stôl ani plochu však nevrátia.`,
                `Ťuknutím vyberiete stôl a zmeníte jeho názov, počet miest alebo tvar. Nájdete tu aj ${sk("catalog.tablePlan.duplicate")} a ${sk("catalog.tablePlan.unplace")}.`,
                `Podržaním stola začnete vyberať viac stolov naraz. Vybrané stoly sa dajú ${sk("catalog.tablePlan.align")} alebo ${sk("catalog.tablePlan.distribute")}.`,
                `${sk("catalog.tablePlan.numbering")} v ponuke ⋯ premenuje stoly v poradí, v akom na ne ťuknete. Nastavíte predponu a číslo, od ktorého sa začína.`,
                `${sk("catalog.tablePlan.zone.add")} označí bar, pult alebo pódium. Steny ani dvere plán nekreslí a miestnosť je vždy obdĺžnik.`,
                `Kontrola plánu stráži prekrývajúce sa stoly, stoly za stenou alebo na ploche, dva stoly s rovnakým názvom a priechody užšie ako 60 cm. ${skText("catalog.tablePlan.checks.footnote")}`,
                "Plán sa dá upravovať aj na telefóne. Na tablete na šírku alebo na počítači má vedľa seba zoznam stolov, plán aj panel vybraného stola.",
              ],
            },
          ],
        },
        {
          id: "hlavni-obrazovka",
          title: "Stoly na hlavnej obrazovke",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Zapnite režim ${sk("nav.pos")}. V ${sk("nav.settings")} › ${sk("settings.salesGroup")} › ${sk("settings.homeScreen.title")} zapnete ${sk("nav.numpad")}, ${sk("nav.pos")} alebo oba. Zapnuté režimy platia pre všetky zariadenia účtu a s dvoma režimami je prepínač vľavo hore na hlavnej obrazovke.`,
                },
                {
                  text: `Vyberte oblasť. Nad stolmi sú štítky ${sk("home.pos.filter.all")}, ${sk("bill.table.dialog.none")} a jednotlivé oblasti s počtom obsadených stolov.`,
                },
                {
                  text: `Prepnite na plán. Keď je vybraná jedna oblasť a má stoly na pláne, objaví sa prepínač ${sk("home.sales.view.grid")} a ${sk("home.sales.view.plan")}. Stoly, ktoré na pláne nie sú, nájdete pod ním v časti ${sk("home.sales.plan.unplaced")}.`,
                  shot: {
                    name: "home-plan",
                    alt: "Hlavná obrazovka s plánom sály a dvoma obsadenými stolmi",
                  },
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Voľný stôl je len obrys. Obsadený je zlatý a ukazuje útratu, čas od otvorenia a počet kusov.",
                `${sk("home.sales.tile.paying")} znamená, že sa účet práve platí. ${sk("home.sales.tile.partiallyPaid")} má účet zaplatený len sčasti.`,
                "Čas od otvorenia sa po 2 hodinách zvýrazní ako upozornenie, po 12 hodinách ako výstraha.",
                "Ťuknutie na voľný stôl založí účet, na obsadený ho otvorí. Stôl s viacerými účtami alebo podržaný stôl ukáže všetky svoje účty.",
                "Na tablete na šírku sa účty vybraného stola ukážu v paneli vedľa stolov.",
                "Účet bez položiek, názvu a platieb stôl neobsadí.",
                "Zvolenú oblasť aj mriežku alebo plán si pamätá každé zariadenie zvlášť. Z hlavnej obrazovky sa plán upraviť nedá.",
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
                  question: "Prečo sa stôl nedá vymazať?",
                  answer:
                    "Na stole je otvorený účet, aj keby bol prázdny. Zaplaťte ho alebo ho presuňte k inému stolu tlačidlom s menom stola v účte.",
                },
                {
                  question: "Prečo na hlavnej obrazovke nevidím oblasti?",
                  answer:
                    "Štítky oblastí sa ukážu, až keď má aspoň jedna oblasť nejaký stôl. Oblasť bez stolov štítok nemá.",
                },
                {
                  question: "Prečo nevidím prepínač na plán?",
                  answer: `Prepínač je len pri vybranej oblasti, ktorá má na pláne aspoň jeden stôl. Pri štítku ${sk("home.pos.filter.all")} ho nenájdete.`,
                },
                {
                  question: "Plán hlási chyby. Uložil sa?",
                  answer:
                    "Áno. Kontrola len upozorňuje, ukladanie neblokuje. Ťuknutím na hlásenie otvoríte zoznam chýb a pri každej tlačidlom ukážete, kde je.",
                },
                {
                  question:
                    "Aplikácia píše, že v miestnosti už nie je voľné miesto.",
                  answer: `Nový stôl sa na plán nezmestil a zostal mimo neho. Zväčšite miestnosť cez ⋯ › ${sk("catalog.tablePlan.roomSize")} alebo stoly na pláne prisuňte k sebe.`,
                },
                {
                  question: "Musím mať stoly, aby som mohol predávať na účty?",
                  answer: `Nemusíte. Bez stolov ukazuje hlavná obrazovka zoznam účtov a ${sk("tables.tile.newBill")} založí účet bez stola.`,
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Tables, areas and the floor plan",
      description:
        "How to split your venue into areas, add tables, draw the room's floor plan and sell by table from the home screen.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                `You manage tables and areas in ${en("nav.settings")} › ${en("settings.salesGroup")} › ${en("catalog.tables.areasTitle")}.`,
                "An area is part of your venue, such as the hall, the terrace or the bar. Each has a floor plan of its own.",
                "A table has a name, an optional seat count and a shape. Tables without an area work too; they just have no plan.",
                `On the home screen in ${en("nav.pos")} mode you see the tables as tiles, or laid out on an area's plan.`,
              ],
            },
          ],
        },
        {
          id: "oblasti-a-stoly",
          title: "Areas and tables",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.salesGroup")} › ${en("catalog.tables.areasTitle")}. At the top are ${en("catalog.tables.add")} and ${en("catalog.areas.add")}.`,
                },
                {
                  text: `Add an area. Tap ${en("catalog.areas.add")}, type a name and set the room's width and depth in steps of half a metre. You can change the room's size at any time.`,
                },
                {
                  text: `Add tables. Each area ends with a row for a new table, which fills in the area for you. Fill in ${en("catalog.tables.form.name.label")}, optionally ${en("catalog.tables.form.seatCount.label")}, pick a ${en("catalog.tables.form.shape.label")} and confirm with ${en("catalog.tables.form.save.create")}.`,
                  shot: {
                    name: "table-areas",
                    alt: "Tables grouped into the areas Hall and Terrace",
                  },
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Tap a table to open its form. Each field saves itself as soon as you leave it.",
                `Change the order in the ⋯ menu of a table or an area: ${en("catalog.tables.moveUp")} and ${en("catalog.tables.moveDown")}. The home screen shows the tables in the same order.`,
                `Move a table to another area with the ${en("catalog.tables.form.area.label")} field. It leaves the old area's plan.`,
                "A table's new name also shows on the bills it already had.",
                `${en("catalog.tables.delete")} is at the bottom of the table's form. Closed bills keep a deleted table's name.`,
                `${en("catalog.areas.delete")} is on the area's page and deletes the area with its plan. Its tables stay, move to ${en("catalog.tables.noArea")} and lose their place on the plan.`,
              ],
            },
          ],
        },
        {
          id: "planek",
          title: "An area's floor plan",
          blocks: [
            {
              kind: "paragraph",
              text: "The plan draws the area's room from above, with its tables and their chairs. On the home screen, staff can tell at a glance which table is which.",
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Open the plan. In the list of tables, tap ${en("catalog.areas.plan")} next to the area.`,
                },
                {
                  text: `Lay out the tables. In the ⋯ menu choose ${en("catalog.tablePlan.arrange")} and the app puts the area's tables in free spots. To add them one by one, use ${en("catalog.tablePlan.add")}, which also offers new tables with a preset shape and seat count.`,
                },
                {
                  text: "Adjust the layout. Drag a table to move it and pull its corners to resize it. Tables snap to a 50 cm grid and stay inside the walls.",
                  shot: {
                    name: "table-plan",
                    alt: "The plan editor with the hall's tables",
                  },
                },
              ],
            },
            {
              kind: "list",
              items: [
                `The plan has no save button: every change is saved straight away. ${en("catalog.tablePlan.undo")} and ${en("catalog.tablePlan.redo")} work until you close the editor, but they don't bring back a deleted table or zone.`,
                `Tap a table to select it and change its name, seat count or shape. You'll also find ${en("catalog.tablePlan.duplicate")} and ${en("catalog.tablePlan.unplace")} there.`,
                `Hold a table to start selecting several at once. You can then ${en("catalog.tablePlan.align")} them or ${en("catalog.tablePlan.distribute")}.`,
                `${en("catalog.tablePlan.numbering")} in the ⋯ menu renames the tables in the order you tap them. You set a prefix and the number to start at.`,
                `A ${en("catalog.tablePlan.zone.add")} marks a bar, a counter or a stage. The plan draws no walls or doors, and the room is always a rectangle.`,
                `The plan check watches for overlapping tables, tables past the walls or on a zone, two tables with the same name and passages narrower than 60 cm. ${enText("catalog.tablePlan.checks.footnote")}`,
                "You can edit the plan on a phone too. On a tablet in landscape or a computer, the list of tables, the plan and the selected table's panel sit side by side.",
              ],
            },
          ],
        },
        {
          id: "hlavni-obrazovka",
          title: "Tables on the home screen",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Turn on ${en("nav.pos")} mode. In ${en("nav.settings")} › ${en("settings.salesGroup")} › ${en("settings.homeScreen.title")} you turn on ${en("nav.numpad")}, ${en("nav.pos")} or both. The modes you turn on apply to every device of the account, and with both on, the switch sits at the top left of the home screen.`,
                },
                {
                  text: `Pick an area. Above the tables are the chips ${en("home.pos.filter.all")}, ${en("bill.table.dialog.none")} and one for each area, with how many of its tables are taken.`,
                },
                {
                  text: `Switch to the plan. When a single area is selected and has tables on its plan, a switch between ${en("home.sales.view.grid")} and ${en("home.sales.view.plan")} appears. Tables that aren't on the plan are listed below it under ${en("home.sales.plan.unplaced")}.`,
                  shot: {
                    name: "home-plan",
                    alt: "The home screen with the hall's plan and two tables taken",
                  },
                },
              ],
            },
            {
              kind: "list",
              items: [
                "A free table is just an outline. A taken one is gold and shows the amount, how long it has been open and the number of items.",
                `${en("home.sales.tile.paying")} means the bill is being paid right now. ${en("home.sales.tile.partiallyPaid")} means it is only partly paid.`,
                "The time open is highlighted as a warning after 2 hours and as an alert after 12.",
                "Tapping a free table starts a bill; tapping a taken one opens it. A table with several bills, or one you hold, shows all its bills.",
                "On a tablet in landscape, the selected table's bills show in a panel beside the tables.",
                "A bill with no items, no name and no payment doesn't take its table.",
                "Each device remembers its own chosen area and whether it shows the grid or the plan. The plan can't be edited from the home screen.",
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
                  question: "Why can't I delete a table?",
                  answer:
                    "The table has an open bill, even if it is empty. Pay it, or move it to another table with the table button in the bill.",
                },
                {
                  question: "Why don't I see areas on the home screen?",
                  answer:
                    "The area chips appear once at least one area has a table. An area without tables gets no chip.",
                },
                {
                  question: "Why don't I see the switch to the plan?",
                  answer: `The switch is only there for a selected area with at least one table on its plan. You won't find it under ${en("home.pos.filter.all")}.`,
                },
                {
                  question: "The plan reports errors. Was it saved?",
                  answer:
                    "Yes. The check only warns you and never blocks saving. Tap the report to open the list of problems, and show each one with its button.",
                },
                {
                  question:
                    "The app says there is no free spot left in the room.",
                  answer: `A new table didn't fit on the plan and stayed off it. Make the room bigger under ⋯ › ${en("catalog.tablePlan.roomSize")}, or move the tables on the plan closer together.`,
                },
                {
                  question: "Do I need tables to sell on bills?",
                  answer: `No. Without tables the home screen shows a list of bills, and ${en("tables.tile.newBill")} starts a bill without a table.`,
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
