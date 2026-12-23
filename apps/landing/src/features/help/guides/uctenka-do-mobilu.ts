import { appLabels, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")

/** The digital receipt: a document handed to the customer's phone as a QR. */
export const uctenkaDoMobilu: HelpGuide = {
  category: "eet",
  updated: "2026-12-22",
  related: ["kdy-vystavit-doklad", "tiskarna-uctenek", "vzhled-uctenky"],
  content: {
    cs: {
      title: "Účtenka do mobilu",
      description:
        "Jak dát zákazníkovi účtenku do telefonu: naskenuje QR kód a účtenka se mu otevře v prohlížeči. Bez tiskárny, bez aplikace a bez registrace.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                `Po zaplacení klepněte na ${cs("paymentDetail.taxDocument.digitalReceipt.toPhone")} a ukažte zákazníkovi QR kód.`,
                "Zákazník ho naskenuje fotoaparátem a účtenka se mu otevře v prohlížeči.",
                "Potřebujete zapnuté [doklady](doklady) a internet. Tiskárnu ne.",
                "Účtenka se odešle, teprve když tlačítko stisknete. Sama se neposílá žádná.",
                "Odkaz po čase přestane fungovat. Zákazník si proto účtenku uloží jako PDF.",
              ],
            },
          ],
        },
        {
          id: "postup",
          title: "Jak účtenku předat",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Na obrazovce po zaplacení klepněte na ${cs("paymentDetail.taxDocument.digitalReceipt.toPhone")}. Pokud se aplikace ptá, jestli doklad vystavit, tlačítko ho rovnou i vystaví.`,
                  shot: {
                    name: "document-question",
                    alt: "Obrazovka po zaplacení s tlačítkem Účtenka do mobilu",
                  },
                },
                {
                  text: `Počkejte, až se účtenka odešle. Pak se ukáže QR kód s výzvou „Naskenujte fotoaparátem telefonu“ a pod ním odkaz.`,
                },
                {
                  text: "Ukažte kód zákazníkovi. Naskenuje ho fotoaparátem telefonu a otevře odkaz, který telefon nabídne.",
                },
                {
                  text: `Zákazník není u vás? Zkopírujte odkaz tlačítkem vedle něj (${cs("paymentDetail.taxDocument.digitalReceipt.copyLink")}) a pošlete ho, jak jste zvyklí.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: `Tisknete-li na účtenku i kód POK z EET, je tlačítko chvíli neaktivní a píše ${cs("paymentDetail.taxDocument.sendingToEet")} Aplikace čeká na odpověď nejvýš 10 sekund.`,
            },
          ],
        },
        {
          id: "pozdeji",
          title: "Účtenka později",
          blocks: [
            {
              kind: "list",
              items: [
                `V ${cs("nav.activity")} › ${cs("activity.sales.title")} otevřete platbu. Tlačítko je u každého jejího dokladu.`,
                `V ${cs("nav.accounting")} › ${cs("accounting.tabs.documents")} otevřete doklad. Tlačítko je dole vedle tisku a PDF.`,
                "Když odkaz přestane fungovat, stačí klepnout znovu. Zákazníkovi začne fungovat i ten původní, protože odkaz je vždy stejný.",
              ],
            },
          ],
        },
        {
          id: "co-zakaznik-uvidi",
          title: "Co zákazník uvidí",
          blocks: [
            {
              kind: "list",
              items: [
                "Stejný doklad, jaký byste vytiskli, jen bez loga. Kód POK obsahuje, když ho máte v Účtenkách zapnutý.",
                "Tlačítka Stáhnout PDF a Sdílet.",
                "Upozornění, že platným dokladem je kopie, kterou máte v aplikaci vy.",
              ],
            },
          ],
        },
        {
          id: "soukromi",
          title: "Soukromí",
          blocks: [
            {
              kind: "list",
              items: [
                "Účtenka je na serverech zašifrovaná. Klíč je jen v odkazu, takže ji provozovatel serverů nepřečte.",
                "Kdo má odkaz, vidí celou účtenku, u daňového dokladu pro firmu i údaje odběratele. Posílejte ho jen tomu, komu patří.",
                "Zákazník nic neinstaluje, nikde se neregistruje a nezadává e-mail ani telefon.",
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
                  question:
                    "„Účtenku se nepodařilo odeslat. Zkuste to znovu, nebo ji vytiskněte.“",
                  answer: `Zařízení se nepřipojilo k serverům. Zkontrolujte internet a klepněte na ${cs("paymentDetail.taxDocument.digitalReceipt.retry")}. Na platbu ani na doklad to nemá vliv.`,
                },
                {
                  question: "Zákazník vidí „Účtenka už není dostupná“",
                  answer:
                    "Odkaz už vypršel. Otevřete platbu, klepněte na tlačítko znovu a odkaz zase funguje.",
                },
                {
                  question: "Tlačítko na obrazovce po zaplacení není",
                  answer:
                    "Platba nemá doklad. Buď máte doklady vypnuté, nebo platba podle nastavení doklad nedostává, nebo doklad na něco čeká. Víc v návodu [Kdy vystavit doklad](kdy-vystavit-doklad).",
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
                  question: "Jak dlouho odkaz funguje?",
                  answer:
                    "Jen omezenou dobu, přesný termín neslibujeme. Berte ho jako předání účtenky, ne jako archiv. Vaše doklady zůstávají v aplikaci.",
                },
                {
                  question: "Musím ještě tisknout?",
                  answer:
                    "Papír nabídněte tomu, kdo ho chce nebo nemá telefon po ruce. Bez [tiskárny](tiskarna-uctenek) doklad předáte i jako PDF.",
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Účtenka do mobilu",
      description:
        "Ako dať zákazníkovi účtenku do telefónu: naskenuje QR kód a účtenka sa mu otvorí v prehliadači. Bez tlačiarne, bez aplikácie a bez registrácie.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                `Po zaplatení ťuknite na ${sk("paymentDetail.taxDocument.digitalReceipt.toPhone")} a ukážte zákazníkovi QR kód.`,
                "Zákazník ho naskenuje fotoaparátom a účtenka sa mu otvorí v prehliadači.",
                "Potrebujete zapnuté [doklady](doklady) a internet. Tlačiareň nie.",
                "Účtenka sa odošle, až keď tlačidlo stlačíte. Sama sa neposiela žiadna.",
                "Odkaz po čase prestane fungovať. Zákazník si preto účtenku uloží ako PDF.",
              ],
            },
          ],
        },
        {
          id: "postup",
          title: "Ako účtenku odovzdať",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Na obrazovke po zaplatení ťuknite na ${sk("paymentDetail.taxDocument.digitalReceipt.toPhone")}. Ak sa aplikácia pýta, či doklad vystaviť, tlačidlo ho rovno aj vystaví.`,
                  shot: {
                    name: "document-question",
                    alt: "Obrazovka po zaplatení s tlačidlom na účtenku do mobilu",
                  },
                },
                {
                  text: "Počkajte, kým sa účtenka odošle. Potom sa ukáže QR kód s výzvou na naskenovanie a pod ním odkaz.",
                },
                {
                  text: "Ukážte kód zákazníkovi. Naskenuje ho fotoaparátom telefónu a otvorí odkaz, ktorý telefón ponúkne.",
                },
                {
                  text: `Zákazník nie je u vás? Skopírujte odkaz tlačidlom vedľa neho (${sk("paymentDetail.taxDocument.digitalReceipt.copyLink")}) a pošlite ho, ako ste zvyknutí.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: `Ak na účtenku tlačíte aj kód POK z EET, je tlačidlo chvíľu neaktívne a píše ${sk("paymentDetail.taxDocument.sendingToEet")} Aplikácia čaká na odpoveď najviac 10 sekúnd.`,
            },
          ],
        },
        {
          id: "pozdeji",
          title: "Účtenka neskôr",
          blocks: [
            {
              kind: "list",
              items: [
                `V ${sk("nav.activity")} › ${sk("activity.sales.title")} otvorte platbu. Tlačidlo je pri každom jej doklade.`,
                `V ${sk("nav.accounting")} › ${sk("accounting.tabs.documents")} otvorte doklad. Tlačidlo je dole vedľa tlače a PDF.`,
                "Keď odkaz prestane fungovať, stačí ťuknúť znova. Zákazníkovi začne fungovať aj ten pôvodný, lebo odkaz je vždy rovnaký.",
              ],
            },
          ],
        },
        {
          id: "co-zakaznik-uvidi",
          title: "Čo zákazník uvidí",
          blocks: [
            {
              kind: "list",
              items: [
                "Rovnaký doklad, aký by ste vytlačili, len bez loga. Kód POK obsahuje, keď ho máte v Účtenkách zapnutý.",
                "Tlačidlá Stiahnuť PDF a Zdieľať.",
                "Upozornenie, že platným dokladom je kópia, ktorú máte v aplikácii vy.",
              ],
            },
          ],
        },
        {
          id: "soukromi",
          title: "Súkromie",
          blocks: [
            {
              kind: "list",
              items: [
                "Účtenka je na serveroch zašifrovaná. Kľúč je len v odkaze, takže ju prevádzkovateľ serverov neprečíta.",
                "Kto má odkaz, vidí celú účtenku, pri daňovom doklade pre firmu aj údaje odberateľa. Posielajte ho len tomu, komu patrí.",
                "Zákazník nič neinštaluje, nikde sa neregistruje a nezadáva e-mail ani telefón.",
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
                  question: "Účtenku sa nepodarilo odoslať",
                  answer: `Zariadenie sa nepripojilo k serverom. Skontrolujte internet a ťuknite na ${sk("paymentDetail.taxDocument.digitalReceipt.retry")}. Na platbu ani na doklad to nemá vplyv.`,
                },
                {
                  question: "Zákazník vidí „Doklad už nie je dostupný“",
                  answer:
                    "Odkaz už vypršal. Otvorte platbu, ťuknite na tlačidlo znova a odkaz zase funguje.",
                },
                {
                  question: "Tlačidlo na obrazovke po zaplatení nie je",
                  answer:
                    "Platba nemá doklad. Buď máte doklady vypnuté, alebo platba podľa nastavenia doklad nedostáva, alebo doklad na niečo čaká. Viac v návode [Kedy vystaviť doklad](kdy-vystavit-doklad).",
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
                  question: "Ako dlho odkaz funguje?",
                  answer:
                    "Len obmedzený čas, presný termín nesľubujeme. Berte ho ako odovzdanie účtenky, nie ako archív. Vaše doklady zostávajú v aplikácii.",
                },
                {
                  question: "Musím ešte tlačiť?",
                  answer:
                    "Papier ponúknite tomu, kto ho chce alebo nemá telefón poruke. Bez [tlačiarne](tiskarna-uctenek) doklad odovzdáte aj ako PDF.",
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Receipt to phone",
      description:
        "How to put a receipt on the customer's phone: they scan a QR code and it opens in their browser. No printer, no app and no sign-up.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                `Once paid, tap ${en("paymentDetail.taxDocument.digitalReceipt.toPhone")} and show the customer the QR code.`,
                "They scan it with their camera and the receipt opens in their browser.",
                "You need [documents](doklady) switched on and internet. No printer.",
                "A receipt is sent only when you press the button. None goes out by itself.",
                "The link stops working after a while, so the customer saves the receipt as a PDF.",
              ],
            },
          ],
        },
        {
          id: "postup",
          title: "Handing the receipt over",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `On the screen after a payment, tap ${en("paymentDetail.taxDocument.digitalReceipt.toPhone")}. If the app is asking whether to issue a document, the button issues it too.`,
                  shot: {
                    name: "document-question",
                    alt: "The screen after a payment with the Receipt to phone button",
                  },
                },
                {
                  text: "Wait for the receipt to be sent. The QR code then appears with a line asking to scan it, and the link below.",
                },
                {
                  text: "Show the code to the customer. They scan it with their phone's camera and open the link the phone offers.",
                },
                {
                  text: `Customer not there? Copy the link with the button beside it (${en("paymentDetail.taxDocument.digitalReceipt.copyLink")}) and send it the way you usually do.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: `If your receipts also show the POK code from EET, the button is off for a moment and says ${en("paymentDetail.taxDocument.sendingToEet")} The app waits for the answer 10 seconds at most.`,
            },
          ],
        },
        {
          id: "pozdeji",
          title: "A receipt later on",
          blocks: [
            {
              kind: "list",
              items: [
                `Open the payment in ${en("nav.activity")} › ${en("activity.sales.title")}. The button is by each of its documents.`,
                `Open the document in ${en("nav.accounting")} › ${en("accounting.tabs.documents")}. The button is at the bottom beside the printout and the PDF.`,
                "When the link stops working, just tap again. The customer's old link starts working too, because it is always the same one.",
              ],
            },
          ],
        },
        {
          id: "co-zakaznik-uvidi",
          title: "What the customer sees",
          blocks: [
            {
              kind: "list",
              items: [
                "The same document you would print, only without the logo. It carries the POK code when you have it switched on in Receipts.",
                "The Download PDF and Share buttons.",
                "A note that the valid document is the copy you keep in the app.",
              ],
            },
          ],
        },
        {
          id: "soukromi",
          title: "Privacy",
          blocks: [
            {
              kind: "list",
              items: [
                "The receipt is encrypted on the servers. The key is only in the link, so whoever runs the servers cannot read it.",
                "Anyone with the link sees the whole receipt, and on a tax document for a company the buyer's details too. Send it only to the person it belongs to.",
                "The customer installs nothing, signs up nowhere and gives no e-mail or phone number.",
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
                  question: "The receipt could not be sent",
                  answer: `The device did not reach the servers. Check the internet and tap ${en("paymentDetail.taxDocument.digitalReceipt.retry")}. The payment and the document are not affected.`,
                },
                {
                  question:
                    "The customer sees “The receipt is no longer available”",
                  answer:
                    "The link has expired. Open the payment, tap the button again and the link works once more.",
                },
                {
                  question: "There is no button after a payment",
                  answer:
                    "The payment has no document. Either documents are off, or your settings give this payment none, or the document waits for something. More in [When to issue a document](kdy-vystavit-doklad).",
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
                  question: "How long does the link work?",
                  answer:
                    "For a limited time, and we promise no exact date. Treat it as handing the receipt over, not as an archive. Your documents stay in the app.",
                },
                {
                  question: "Do I still have to print?",
                  answer:
                    "Offer paper to anyone who wants it or has no phone at hand. Without a [printer](tiskarna-uctenek) you can also hand the document over as a PDF.",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
