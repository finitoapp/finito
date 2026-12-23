import { appLabels, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")

/** What a document looks like: its logo, premises, footer and EET code. */
export const vzhledUctenky: HelpGuide = {
  category: "eet",
  updated: "2026-12-22",
  related: ["doklady", "tiskarna-uctenek", "uctenka-do-mobilu"],
  content: {
    cs: {
      title: "Vzhled účtenky",
      description:
        "Jak na účtenku přidat logo, adresu provozovny a vlastní text v patičce, třeba heslo k Wi-Fi. A jak si účtenku prohlédnout, než ji dostane první zákazník.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                `Vše je na jednom místě: ${cs("nav.settings")} › ${cs("settings.taxesGroup")} › ${cs("settings.receipts.title")}, část ${cs("settings.receipts.onReceipt")}.`,
                "Přidat můžete logo, adresu provozovny, text v patičce a kód POK z EET.",
                "Nastavení platí pro celý podnik, všechna zařízení i tisk, PDF a účtenku do mobilu.",
                "Povinné údaje doplní aplikace sama. Smazat ani přeskládat je nejde.",
              ],
            },
          ],
        },
        {
          id: "nahled",
          title: "Náhled účtenky",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.taxesGroup")} › ${cs("settings.receipts.title")}. Pod ${cs("settings.receipts.preview.title")} je účtenka s vašimi údaji a vzorovou platbou.`,
                  shot: {
                    name: "receipts-settings",
                    alt: "Stránka Účtenky s náhledem účtenky",
                  },
                },
                {
                  text: `Klepněte na ${cs("settings.receipts.preview.expand")} a prohlédněte si ji až po patičku. Po každé změně se náhled hned upraví.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: "Doklady můžete mít zatím vypnuté. Logo, provozovnu i patičku si připravíte předem, jen náhled se ukáže až po zapnutí.",
            },
          ],
        },
        {
          id: "logo",
          title: "Logo",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Na stránce ${cs("settings.receipts.title")} klepněte na ${cs("settings.receipts.logo.title")} a pak na ${cs("settings.documents.imageChoose")}. Hodí se PNG nebo JPEG.`,
                },
                {
                  text: "Zkontrolujte náhled. Aplikace obrázek zmenší a převede na černobílé body, přesně jak ho vytiskne tiskárna.",
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Nejlépe vyjde jednoduché tmavé logo na bílém nebo průhledném pozadí. Fotka a jemné přechody se rozpadnou na tečky.",
                "Logo bude nejvýš 48 × 30 mm a je vždy nahoře uprostřed. Název, sídlo a IČO se pod ním tisknou dál textem.",
                "Vytisknete-li znovu starší doklad, bude na něm logo, které máte teď.",
                "Účtenka do mobilu logo nemá.",
              ],
            },
          ],
        },
        {
          id: "provozovna",
          title: "Adresa provozovny",
          blocks: [
            {
              kind: "paragraph",
              text: `Sídlo firmy je na účtence vždy. Prodáváte-li jinde, přidejte pod něj adresu, kam zákazníci chodí: klepněte na ${cs("settings.establishment.title")} a vyberte provozovnu, kterou nabídne ARES, nebo ${cs("settings.receipts.setup.premisesOther")}. ${cs("settings.receipts.premises.dontPrint")} ji z účtenky zase odebere, adresa ale zůstane uložená.`,
            },
          ],
        },
        {
          id: "paticka",
          title: "Text v patičce",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Klepněte na ${cs("settings.receipts.footer.label")} a napište, co má být na konci účtenky. Třeba poděkování, heslo k Wi-Fi nebo web. Začátek vám předvyplní tlačítka pod polem.`,
                  shot: {
                    name: "receipt-footer",
                    alt: "Text v patičce s poděkováním, Wi-Fi a webem a jeho náhled na účtence",
                  },
                },
                {
                  text: `Zkontrolujte náhled ${cs("settings.receipts.footer.previewTitle")} a klepněte na ${cs("settings.receipts.footer.save")}.`,
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Vejdou se nejvýš 4 řádky a 255 znaků. Na šířku účtenky je 32 znaků, delší řádek se zalomí.",
                "Prázdné pole patičku zruší.",
                "Nová patička je jen na dokladech vystavených od té chvíle. Starší doklady si nechají svou, i když je vytisknete znovu.",
              ],
            },
          ],
        },
        {
          id: "pok-a-cislo",
          title: "Kód POK a číslo dokladu",
          blocks: [
            {
              kind: "list",
              items: [
                `${cs("settings.receipts.eetCode.label")}: potvrzovací kód z EET. Na účtence být nemusí, a proto je ve výchozím stavu vypnutý. Když ho zapnete, aplikace s tiskem počká na odpověď EET, nejvýš 10 sekund. Přepínač platí i pro starší doklady.`,
                `${cs("settings.receipts.number.title")}: otevře nastavení číselné řady. Popisuje ji návod [Číslování dokladů](cislovani-dokladu).`,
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
                  question: "Kdo smí vzhled měnit?",
                  answer: `Zařízení s oprávněním ${cs("access.permission.settings")}. Víc v návodu [Více zařízení, PIN a oprávnění](vice-zarizeni).`,
                },
                {
                  question: "Můžu změnit písmo nebo pořadí údajů?",
                  answer:
                    "Ne. Název podniku a celková částka jsou větší, nadpis tučný a pořadí je pevné, aby byla účtenka čitelná na každé tiskárně.",
                },
                {
                  question: "Může být účtenka v angličtině?",
                  answer:
                    "Ne, doklad je vždy česky. Do patičky ale můžete napsat text v kterémkoli jazyce.",
                },
                {
                  question: "Kde změním název firmy nebo sídlo?",
                  answer: `V ${cs("nav.settings")} › ${cs("settings.business.title")}. Účtenky si údaje berou odtud.`,
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Vzhľad účtenky",
      description:
        "Ako na účtenku pridať logo, adresu prevádzky a vlastný text v päte, napríklad heslo k Wi-Fi. A ako si účtenku pozrieť skôr, ako ju dostane prvý zákazník.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                `Všetko je na jednom mieste: ${sk("nav.settings")} › ${sk("settings.taxesGroup")} › ${sk("settings.receipts.title")}, časť ${sk("settings.receipts.onReceipt")}.`,
                "Pridať môžete logo, adresu prevádzky, text v päte a kód POK z EET.",
                "Nastavenie platí pre celý podnik, všetky zariadenia aj tlač, PDF a účtenku do mobilu.",
                "Povinné údaje doplní aplikácia sama. Zmazať ani preskladať ich nejde.",
              ],
            },
          ],
        },
        {
          id: "nahled",
          title: "Náhľad účtenky",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.taxesGroup")} › ${sk("settings.receipts.title")}. Pod ${sk("settings.receipts.preview.title")} je účtenka s vašimi údajmi a vzorovou platbou.`,
                  shot: {
                    name: "receipts-settings",
                    alt: "Stránka Účtenky s náhľadom účtenky",
                  },
                },
                {
                  text: `Ťuknite na ${sk("settings.receipts.preview.expand")} a prezrite si ju až po pätu. Po každej zmene sa náhľad hneď upraví.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: "Doklady môžete mať zatiaľ vypnuté. Logo, prevádzku aj pätu si pripravíte vopred, len náhľad sa ukáže až po zapnutí.",
            },
          ],
        },
        {
          id: "logo",
          title: "Logo",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Na stránke ${sk("settings.receipts.title")} ťuknite na ${sk("settings.receipts.logo.title")} a potom na ${sk("settings.documents.imageChoose")}. Hodí sa PNG alebo JPEG.`,
                },
                {
                  text: "Skontrolujte náhľad. Aplikácia obrázok zmenší a prevedie na čiernobiele body, presne ako ho vytlačí tlačiareň.",
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Najlepšie vyjde jednoduché tmavé logo na bielom alebo priehľadnom pozadí. Fotka a jemné prechody sa rozpadnú na bodky.",
                "Logo bude najviac 48 × 30 mm a je vždy hore v strede. Názov, sídlo a IČO sa pod ním tlačia ďalej textom.",
                "Ak vytlačíte znova starší doklad, bude na ňom logo, ktoré máte teraz.",
                "Účtenka do mobilu logo nemá.",
              ],
            },
          ],
        },
        {
          id: "provozovna",
          title: "Adresa prevádzky",
          blocks: [
            {
              kind: "paragraph",
              text: `Sídlo firmy je na účtenke vždy. Ak predávate inde, pridajte pod neho adresu, kam zákazníci chodia: ťuknite na ${sk("settings.establishment.title")} a vyberte prevádzku, ktorú ponúkne ARES, alebo ${sk("settings.receipts.setup.premisesOther")}. ${sk("settings.receipts.premises.dontPrint")} ju z účtenky zase odoberie, adresa však zostane uložená.`,
            },
          ],
        },
        {
          id: "paticka",
          title: "Text v päte",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Ťuknite na ${sk("settings.receipts.footer.label")} a napíšte, čo má byť na konci účtenky. Napríklad poďakovanie, heslo k Wi-Fi alebo web. Začiatok vám predvyplnia tlačidlá pod poľom.`,
                  shot: {
                    name: "receipt-footer",
                    alt: "Text v päte s poďakovaním, Wi-Fi a webom a jeho náhľad na účtenke",
                  },
                },
                {
                  text: `Skontrolujte náhľad ${sk("settings.receipts.footer.previewTitle")} a ťuknite na ${sk("settings.receipts.footer.save")}.`,
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Zmestia sa najviac 4 riadky a 255 znakov. Na šírku účtenky je 32 znakov, dlhší riadok sa zalomí.",
                "Prázdne pole pätu zruší.",
                "Nová päta je len na dokladoch vystavených od tej chvíle. Staršie doklady si nechajú svoju, aj keď ich vytlačíte znova.",
              ],
            },
          ],
        },
        {
          id: "pok-a-cislo",
          title: "Kód POK a číslo dokladu",
          blocks: [
            {
              kind: "list",
              items: [
                `${sk("settings.receipts.eetCode.label")}: potvrdzovací kód z EET. Na účtenke byť nemusí, a preto je predvolene vypnutý. Keď ho zapnete, aplikácia s tlačou počká na odpoveď EET, najviac 10 sekúnd. Prepínač platí aj pre staršie doklady.`,
                `${sk("settings.receipts.number.title")}: otvorí nastavenie číselného radu. Opisuje ho návod [Číslovanie dokladov](cislovani-dokladu).`,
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
                  question: "Kto smie vzhľad meniť?",
                  answer: `Zariadenie s oprávnením ${sk("access.permission.settings")}. Viac v návode [Viac zariadení, PIN a oprávnenia](vice-zarizeni).`,
                },
                {
                  question: "Môžem zmeniť písmo alebo poradie údajov?",
                  answer:
                    "Nie. Názov podniku a celková suma sú väčšie, nadpis tučný a poradie je pevné, aby bola účtenka čitateľná na každej tlačiarni.",
                },
                {
                  question: "Môže byť účtenka po slovensky?",
                  answer:
                    "Nie, doklad je vždy po česky. Do päty však môžete napísať text v ktoromkoľvek jazyku.",
                },
                {
                  question: "Kde zmením názov firmy alebo sídlo?",
                  answer: `V ${sk("nav.settings")} › ${sk("settings.business.title")}. Účtenky si údaje berú odtiaľ.`,
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "How the receipt looks",
      description:
        "How to add your logo, the address of your premises and a footer of your own to the receipt, the Wi-Fi password for instance. And how to see it before the first customer does.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                `It is all in one place: ${en("nav.settings")} › ${en("settings.taxesGroup")} › ${en("settings.receipts.title")}, under ${en("settings.receipts.onReceipt")}.`,
                "You can add a logo, the address of your premises, a footer and the POK code from EET.",
                "It applies to the whole business, every device, and to prints, PDFs and receipts to phone alike.",
                "The app fills in what the law requires. That part cannot be removed or rearranged.",
              ],
            },
          ],
        },
        {
          id: "nahled",
          title: "Previewing the receipt",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.taxesGroup")} › ${en("settings.receipts.title")}. Under ${en("settings.receipts.preview.title")} is a receipt with your details and a sample payment.`,
                  shot: {
                    name: "receipts-settings",
                    alt: "The Receipts page with the receipt's preview",
                  },
                },
                {
                  text: `Tap ${en("settings.receipts.preview.expand")} to see it down to the footer. The preview follows every change at once.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: "Documents may still be off. You can prepare the logo, the premises and the footer ahead; only the preview waits until you switch documents on.",
            },
          ],
        },
        {
          id: "logo",
          title: "Logo",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `On the ${en("settings.receipts.title")} page tap ${en("settings.receipts.logo.title")}, then ${en("settings.documents.imageChoose")}. A PNG or a JPEG will do.`,
                },
                {
                  text: "Check the preview. The app scales the image down and turns it into black and white dots, exactly as the printer will print it.",
                },
              ],
            },
            {
              kind: "list",
              items: [
                "A simple dark logo on a white or transparent background works best. Photos and soft gradients break up into dots.",
                "The logo is at most 48 × 30 mm and always sits at the top, centered. The name, registered address and company number are still printed as text below it.",
                "An older document printed again carries the logo you have now.",
                "A receipt to phone has no logo.",
              ],
            },
          ],
        },
        {
          id: "provozovna",
          title: "The address of your premises",
          blocks: [
            {
              kind: "paragraph",
              text: `The company's registered address is always on the receipt. If you sell elsewhere, add the address customers come to: tap ${en("settings.establishment.title")} and pick the premises ARES offers, or ${en("settings.receipts.setup.premisesOther")}. ${en("settings.receipts.premises.dontPrint")} takes it off the receipt again but keeps the address saved.`,
            },
          ],
        },
        {
          id: "paticka",
          title: "The footer",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Tap ${en("settings.receipts.footer.label")} and write what the receipt should end with: a thank you, the Wi-Fi password or your website. The buttons below the field give you a start.`,
                  shot: {
                    name: "receipt-footer",
                    alt: "The footer with a thank you, Wi-Fi and a website, previewed on the receipt",
                  },
                },
                {
                  text: `Check the preview under ${en("settings.receipts.footer.previewTitle")} and tap ${en("settings.receipts.footer.save")}.`,
                },
              ],
            },
            {
              kind: "list",
              items: [
                "It holds up to 4 lines and 255 characters. The receipt is 32 characters wide, and a longer line wraps.",
                "An empty field removes the footer.",
                "A new footer appears only on documents issued from then on. Older ones keep theirs, even when printed again.",
              ],
            },
          ],
        },
        {
          id: "pok-a-cislo",
          title: "The POK code and the document number",
          blocks: [
            {
              kind: "list",
              items: [
                `${en("settings.receipts.eetCode.label")}: the confirmation code from EET. A receipt does not have to show it, so it is off by default. With it on, the app holds the print until EET answers, for 10 seconds at most. The switch applies to older documents too.`,
                `${en("settings.receipts.number.title")}: opens the settings of the number series. The guide [Document numbering](cislovani-dokladu) explains it.`,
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
                  question: "Who can change how it looks?",
                  answer: `A device with the ${en("access.permission.settings")} permission. More in [Several devices, PIN and permissions](vice-zarizeni).`,
                },
                {
                  question: "Can I change the font or the order?",
                  answer:
                    "No. The business name and the total are larger, the heading is bold and the order is fixed, so the receipt reads well from every printer.",
                },
                {
                  question: "Can the receipt be in English?",
                  answer:
                    "No, a document is always in Czech. The footer can be in any language you like.",
                },
                {
                  question: "Where do I change the company name or address?",
                  answer: `In ${en("nav.settings")} › ${en("settings.business.title")}. Receipts take the details from there.`,
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
