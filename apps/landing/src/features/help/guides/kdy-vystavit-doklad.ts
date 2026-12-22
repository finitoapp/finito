import { appLabels, appTexts, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")
const csText = appTexts("cs")
const skText = appTexts("sk")
const enText = appTexts("en")

/** Which payments get a document: by themselves, never, or as staff says. */
export const kdyVystavitDoklad: HelpGuide = {
  category: "eet",
  updated: "2026-12-22",
  related: ["doklady", "nastaveni-eet", "uctenka-do-mobilu"],
  content: {
    cs: {
      title: "Kdy vystavit doklad",
      description:
        "Jak v aplikaci {appName} nastavit, které platby dostanou doklad samy a kdy se má aplikace po zaplacení zeptat. A jak doklad vystavit dodatečně.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                `V ${cs("nav.settings")} › ${cs("settings.receipts.title")} pod ${cs("settings.documentPolicy.title")} zvolíte ${cs("settings.methodPolicy.always")}, ${cs("settings.methodPolicy.never")}, ${cs("settings.methodPolicy.ask")}, nebo ${cs("settings.methodPolicy.perMethod")}.`,
                "Dokud nic nezvolíte, aplikace se po každé platbě zeptá.",
                "Změna platí pro platby zaplacené od té chvíle. Starší platby nechá být.",
                "Platbě bez dokladu ho vystavíte i později v jejím detailu.",
                "EET eviduje jen platby, které doklad dostanou.",
              ],
            },
          ],
        },
        {
          id: "volby",
          title: "Čtyři možnosti",
          blocks: [
            {
              kind: "list",
              items: [
                `${cs("settings.methodPolicy.always")}: doklad se vystaví sám hned po zaplacení a obsluha nic nemačká.`,
                `${cs("settings.methodPolicy.never")}: doklad se sám nevystaví. Ručně ho vystavíte v detailu platby.`,
                `${cs("settings.methodPolicy.ask")}: po zaplacení rozhodne obsluha.`,
                `${cs("settings.methodPolicy.perMethod")}: hotovost, kartu, převod a bitcoin nastavíte každé zvlášť. Hodí se třeba tehdy, když k převodům vystavujete faktury jinde.`,
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `Kdy doklad vystavit musíte, určuje zákon. Když si nejste jistí, zvolte ${cs("settings.methodPolicy.always")}, nebo se zeptejte účetní.`,
            },
          ],
        },
        {
          id: "nastaveni",
          title: "Jak to nastavit",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.taxesGroup")} › ${cs("settings.receipts.title")}. Doklady musí být zapnuté, jak popisuje návod [Účtenky a daňové doklady](doklady). Nastavení smí měnit zařízení s oprávněním ${cs("access.permission.settings")}.`,
                },
                {
                  text: `Pod ${cs("settings.documentPolicy.title")} vyberte jednu z možností. Uloží se hned a platí pro všechna zařízení.`,
                  shot: {
                    name: "receipts-settings",
                    alt: "Stránka Účtenky s možnostmi, kdy vystavit doklad",
                  },
                },
                {
                  text: `Chcete-li každý způsob platby jinak, zvolte ${cs("settings.methodPolicy.perMethod")}. Pod volbou se otevře tabulka, kde pro každý způsob platby vyberete ${cs("settings.methodPolicy.always")}, ${cs("settings.methodPolicy.never")}, nebo ${cs("settings.methodPolicy.ask")}.`,
                },
              ],
            },
          ],
        },
        {
          id: "otazka-po-zaplaceni",
          title: "Otázka po zaplacení",
          blocks: [
            {
              kind: "paragraph",
              text: `Když se má aplikace zeptat, objeví se na obrazovce po zaplacení ${cs("documentQuestion.issue.title")} Odpovíte rovnou tím, co chcete s dokladem udělat:`,
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Zákazník chce doklad: klepněte na ${cs("paymentDetail.taxDocument.print")}, nebo na ${cs("paymentDetail.taxDocument.digitalReceipt.toPhone")}. Obojí doklad rovnou vystaví. Tisk se nabízí jen na zařízení s nastavenou [tiskárnou účtenek](tiskarna-uctenek).`,
                  shot: {
                    name: "document-question",
                    alt: "Obrazovka po zaplacení s otázkou, jestli vystavit doklad",
                  },
                },
                {
                  text: `Zákazník doklad nechce, ale vy ho potřebujete: klepněte na ${cs("documentQuestion.issueOnly")}.`,
                },
                {
                  text: `Platba má zůstat bez dokladu: klepněte na ${cs("documentQuestion.answer.withoutDocument")}. Platba se jen zapíše.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: "Otázka pokladnu nezdržuje. Můžete se vrátit na hlavní obrazovku bez odpovědi a rozhodnout později.",
            },
            {
              kind: "paragraph",
              text: `Dokud u způsobu platby nemáte nic zvoleno, nabídne aplikace po první odpovědi i volbu pro příště: ${cs("documentQuestion.nextTime.alwaysWith")} nebo ${cs("documentQuestion.nextTime.alwaysWithout")}, podle toho, jak jste odpověděli, a ${cs("documentQuestion.nextTime.ask")}. Nabídku vidí jen zařízení s oprávněním ${cs("access.permission.settings")}.`,
            },
          ],
        },
        {
          id: "dodatecne",
          title: "Doklad dodatečně",
          blocks: [
            {
              kind: "list",
              items: [
                `Platby, o kterých ještě nikdo nerozhodl, najdete v ${cs("nav.activity")} › ${cs("activity.sales.title")} pod filtrem ${cs("activity.filter.missingDocument")}. Jsou tam i platby, jejichž doklad na něco čeká.`,
                `Platba bez dokladu: otevřete její detail a klepněte na ${cs("documentQuestion.answer.issue")}. Zařízení k tomu potřebuje oprávnění ${cs("access.permission.confirm")}.`,
                "Jednou vystavený doklad už zrušit volbou nejde. Opravuje se jen vrácením peněz.",
              ],
            },
          ],
        },
        {
          id: "eet",
          title: "Doklady a EET",
          blocks: [
            {
              kind: "paragraph",
              text: `EET eviduje jen platby s dokladem. Musíte-li evidovat každou platbu, zvolte ${cs("settings.methodPolicy.always")}. Platba bez dokladu se do EET neodešle.`,
            },
            {
              kind: "paragraph",
              text: `Které platby s dokladem se zaevidují, řídí samostatná volba ${cs("settings.eetPolicy.title")} v nastavení EET. Ve výchozím nastavení to jsou všechny. Když tam zvolíte ${cs("settings.methodPolicy.ask")}, přibude u otázky po zaplacení přepínač ${cs("documentQuestion.answer.reportEet")}. Víc v návodu [Nastavení EET](nastaveni-eet).`,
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
                  question: `Co znamená „${csText("settings.methodPolicy.unset")}“?`,
                  answer:
                    "Zatím jste nic nevybrali. Aplikace se ptá po každé platbě a po první odpovědi nabídne, co dělat příště.",
                },
                {
                  question: `Proč po změně na „${csText("settings.methodPolicy.always")}“ starší platby doklad nemají?`,
                  answer:
                    "Rozhoduje nastavení, které platilo ve chvíli zaplacení. Starším platbám vystavíte doklad ručně v jejich detailu.",
                },
                {
                  question: "Vytiskne se účtenka sama?",
                  answer:
                    "Ne. Sám se doklad jen vystaví. Tisk i účtenku do mobilu spustíte vždy tlačítkem.",
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Kedy vystaviť doklad",
      description:
        "Ako v aplikácii {appName} nastaviť, ktoré platby dostanú doklad samy a kedy sa má aplikácia po zaplatení opýtať. A ako doklad vystaviť dodatočne.",
      sections: [
        {
          id: "v-kostce",
          title: "V kocke",
          blocks: [
            {
              kind: "list",
              items: [
                `V ${sk("nav.settings")} › ${sk("settings.receipts.title")} pod ${sk("settings.documentPolicy.title")} zvolíte ${sk("settings.methodPolicy.always")}, ${sk("settings.methodPolicy.never")}, ${sk("settings.methodPolicy.ask")} alebo ${sk("settings.methodPolicy.perMethod")}.`,
                "Kým nič nezvolíte, aplikácia sa po každej platbe opýta.",
                "Zmena platí pre platby zaplatené od tej chvíle. Staršie platby nechá tak.",
                "Platbe bez dokladu ho vystavíte aj neskôr v jej detaile.",
                "EET eviduje len platby, ktoré doklad dostanú.",
              ],
            },
          ],
        },
        {
          id: "volby",
          title: "Štyri možnosti",
          blocks: [
            {
              kind: "list",
              items: [
                `${sk("settings.methodPolicy.always")}: doklad sa vystaví sám hneď po zaplatení a obsluha nič nestláča.`,
                `${sk("settings.methodPolicy.never")}: doklad sa sám nevystaví. Ručne ho vystavíte v detaile platby.`,
                `${sk("settings.methodPolicy.ask")}: po zaplatení rozhodne obsluha.`,
                `${sk("settings.methodPolicy.perMethod")}: hotovosť, kartu, prevod a bitcoin nastavíte každé zvlášť. Hodí sa napríklad vtedy, keď k prevodom vystavujete faktúry inde.`,
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `Kedy doklad vystaviť musíte, určuje zákon. Keď si nie ste istí, zvoľte ${sk("settings.methodPolicy.always")} alebo sa poraďte s účtovníčkou.`,
            },
          ],
        },
        {
          id: "nastaveni",
          title: "Ako to nastaviť",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.taxesGroup")} › ${sk("settings.receipts.title")}. Doklady musia byť zapnuté, ako opisuje návod [Účtenky a daňové doklady](doklady). Nastavenie smie meniť zariadenie s oprávnením ${sk("access.permission.settings")}.`,
                },
                {
                  text: `Pod ${sk("settings.documentPolicy.title")} vyberte jednu z možností. Uloží sa hneď a platí pre všetky zariadenia.`,
                  shot: {
                    name: "receipts-settings",
                    alt: "Stránka Účtenky s možnosťami, kedy vystaviť doklad",
                  },
                },
                {
                  text: `Ak chcete každý spôsob platby inak, zvoľte ${sk("settings.methodPolicy.perMethod")}. Pod voľbou sa otvorí tabuľka, kde pre každý spôsob platby vyberiete ${sk("settings.methodPolicy.always")}, ${sk("settings.methodPolicy.never")} alebo ${sk("settings.methodPolicy.ask")}.`,
                },
              ],
            },
          ],
        },
        {
          id: "otazka-po-zaplaceni",
          title: "Otázka po zaplatení",
          blocks: [
            {
              kind: "paragraph",
              text: `Keď sa má aplikácia opýtať, objaví sa na obrazovke po zaplatení ${sk("documentQuestion.issue.title")} Odpoviete rovno tým, čo chcete s dokladom urobiť:`,
            },
            {
              kind: "steps",
              items: [
                {
                  text: `Zákazník chce doklad: ťuknite na ${sk("paymentDetail.taxDocument.print")} alebo na ${sk("paymentDetail.taxDocument.digitalReceipt.toPhone")}. Oboje doklad rovno vystaví. Tlač sa ponúka len na zariadení s nastavenou [tlačiarňou účteniek](tiskarna-uctenek).`,
                  shot: {
                    name: "document-question",
                    alt: "Obrazovka po zaplatení s otázkou, či vystaviť doklad",
                  },
                },
                {
                  text: `Zákazník doklad nechce, ale vy ho potrebujete: ťuknite na ${sk("documentQuestion.issueOnly")}.`,
                },
                {
                  text: `Platba má zostať bez dokladu: ťuknite na ${sk("documentQuestion.answer.withoutDocument")}. Platba sa len zapíše.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: "Otázka pokladnicu nezdržuje. Môžete sa vrátiť na hlavnú obrazovku bez odpovede a rozhodnúť neskôr.",
            },
            {
              kind: "paragraph",
              text: `Kým pri spôsobe platby nemáte nič zvolené, ponúkne aplikácia po prvej odpovedi aj voľbu na nabudúce: ${sk("documentQuestion.nextTime.alwaysWith")} alebo ${sk("documentQuestion.nextTime.alwaysWithout")}, podľa toho, ako ste odpovedali, a ${sk("documentQuestion.nextTime.ask")}. Ponuku vidí len zariadenie s oprávnením ${sk("access.permission.settings")}.`,
            },
          ],
        },
        {
          id: "dodatecne",
          title: "Doklad dodatočne",
          blocks: [
            {
              kind: "list",
              items: [
                `Platby, o ktorých ešte nikto nerozhodol, nájdete v ${sk("nav.activity")} › ${sk("activity.sales.title")} pod filtrom ${sk("activity.filter.missingDocument")}. Sú tam aj platby, ktorých doklad na niečo čaká.`,
                `Platba bez dokladu: otvorte jej detail a ťuknite na ${sk("documentQuestion.answer.issue")}. Zariadenie na to potrebuje oprávnenie ${sk("access.permission.confirm")}.`,
                "Raz vystavený doklad už zrušiť voľbou nejde. Opravuje sa len vrátením peňazí.",
              ],
            },
          ],
        },
        {
          id: "eet",
          title: "Doklady a EET",
          blocks: [
            {
              kind: "paragraph",
              text: `EET eviduje len platby s dokladom. Ak musíte evidovať každú platbu, zvoľte ${sk("settings.methodPolicy.always")}. Platba bez dokladu sa do EET neodošle.`,
            },
            {
              kind: "paragraph",
              text: `Ktoré platby s dokladom sa zaevidujú, riadi samostatná voľba ${sk("settings.eetPolicy.title")} v nastaveniach EET. Predvolene sú to všetky. Keď tam zvolíte ${sk("settings.methodPolicy.ask")}, pribudne pri otázke po zaplatení prepínač ${sk("documentQuestion.answer.reportEet")}. Viac v návode [Nastavenie EET](nastaveni-eet).`,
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
                  question: `Čo znamená „${skText("settings.methodPolicy.unset")}“?`,
                  answer:
                    "Zatiaľ ste nič nevybrali. Aplikácia sa pýta po každej platbe a po prvej odpovedi ponúkne, čo robiť nabudúce.",
                },
                {
                  question: `Prečo po zmene na „${skText("settings.methodPolicy.always")}“ staršie platby doklad nemajú?`,
                  answer:
                    "Rozhoduje nastavenie, ktoré platilo vo chvíli zaplatenia. Starším platbám vystavíte doklad ručne v ich detaile.",
                },
                {
                  question: "Vytlačí sa účtenka sama?",
                  answer:
                    "Nie. Sám sa doklad len vystaví. Tlač aj účtenku do mobilu spustíte vždy tlačidlom.",
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "When to issue a document",
      description:
        "How to set which payments get a document by themselves in {appName}, and when the app asks after a payment. And how to issue a document later.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                `In ${en("nav.settings")} › ${en("settings.receipts.title")}, under ${en("settings.documentPolicy.title")}, choose ${en("settings.methodPolicy.always")}, ${en("settings.methodPolicy.never")}, ${en("settings.methodPolicy.ask")} or ${en("settings.methodPolicy.perMethod")}.`,
                "Until you choose, the app asks after every payment.",
                "A change applies to payments paid from then on. Earlier payments stay as they are.",
                "You can still issue a document later, in the payment detail.",
                "EET only reports payments that get a document.",
              ],
            },
          ],
        },
        {
          id: "volby",
          title: "The four options",
          blocks: [
            {
              kind: "list",
              items: [
                `${en("settings.methodPolicy.always")}: the document is issued by itself right after payment. Staff presses nothing.`,
                `${en("settings.methodPolicy.never")}: no document is issued by itself. Issue one by hand in the payment detail.`,
                `${en("settings.methodPolicy.ask")}: staff decides after each payment.`,
                `${en("settings.methodPolicy.perMethod")}: set cash, card, bank transfer and bitcoin each on its own. Useful when you invoice bank transfers elsewhere, for example.`,
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `When you have to issue a document is set by law. If you're not sure, choose ${en("settings.methodPolicy.always")} or ask your accountant.`,
            },
          ],
        },
        {
          id: "nastaveni",
          title: "Setting it up",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.taxesGroup")} › ${en("settings.receipts.title")}. Documents have to be on, as [Receipts and tax documents](doklady) describes. A device needs the ${en("access.permission.settings")} permission to change this.`,
                },
                {
                  text: `Pick an option under ${en("settings.documentPolicy.title")}. It's saved at once and applies to every device.`,
                  shot: {
                    name: "receipts-settings",
                    alt: "The Receipts page with the options for when to issue a document",
                  },
                },
                {
                  text: `To treat each payment method differently, choose ${en("settings.methodPolicy.perMethod")}. A table opens below it, where each method gets ${en("settings.methodPolicy.always")}, ${en("settings.methodPolicy.never")} or ${en("settings.methodPolicy.ask")}.`,
                },
              ],
            },
          ],
        },
        {
          id: "otazka-po-zaplaceni",
          title: "The question after payment",
          blocks: [
            {
              kind: "paragraph",
              text: `When the app is set to ask, the screen after payment shows ${en("documentQuestion.issue.title")} You answer with what you want to do with the document:`,
            },
            {
              kind: "steps",
              items: [
                {
                  text: `The customer wants a document: tap ${en("paymentDetail.taxDocument.print")} or ${en("paymentDetail.taxDocument.digitalReceipt.toPhone")}. Either one issues the document right away. Printing is offered only on a device with a [receipt printer](tiskarna-uctenek) set up.`,
                  shot: {
                    name: "document-question",
                    alt: "The screen after payment, asking whether to issue a document",
                  },
                },
                {
                  text: `The customer doesn't want it, but you need it: tap ${en("documentQuestion.issueOnly")}.`,
                },
                {
                  text: `The payment should stay without a document: tap ${en("documentQuestion.answer.withoutDocument")}. The payment is only recorded.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: "The question never holds up the till. You can go back to the home screen without answering and decide later.",
            },
            {
              kind: "paragraph",
              text: `While nothing is chosen for a payment method, the app follows your first answer with a choice for next time: ${en("documentQuestion.nextTime.alwaysWith")} or ${en("documentQuestion.nextTime.alwaysWithout")}, matching your answer, and ${en("documentQuestion.nextTime.ask")}. Only a device with the ${en("access.permission.settings")} permission sees it.`,
            },
          ],
        },
        {
          id: "dodatecne",
          title: "Issuing a document later",
          blocks: [
            {
              kind: "list",
              items: [
                `Payments nobody has decided on yet are in ${en("nav.activity")} › ${en("activity.sales.title")}, under the ${en("activity.filter.missingDocument")} filter. Payments whose document is waiting for something are there too.`,
                `A payment without a document: open its detail and tap ${en("documentQuestion.answer.issue")}. The device needs the ${en("access.permission.confirm")} permission.`,
                "Once issued, a document can't be taken back by changing your mind. It's corrected only by refunding the money.",
              ],
            },
          ],
        },
        {
          id: "eet",
          title: "Documents and EET",
          blocks: [
            {
              kind: "paragraph",
              text: `EET only reports payments with a document. If you have to report every payment, choose ${en("settings.methodPolicy.always")}. A payment without a document is not sent to EET.`,
            },
            {
              kind: "paragraph",
              text: `Which payments with a document are reported is a choice of its own, ${en("settings.eetPolicy.title")} in the EET settings. By default it's all of them. If you choose ${en("settings.methodPolicy.ask")} there, the question after payment gets a ${en("documentQuestion.answer.reportEet")} switch. See [Setting up EET](nastaveni-eet).`,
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
                  question: `What does "${enText("settings.methodPolicy.unset")}" mean?`,
                  answer:
                    "You haven't chosen anything yet. The app asks after every payment, and after the first answer offers what to do next time.",
                },
                {
                  question: `I changed it to ${enText("settings.methodPolicy.always")}. Why do earlier payments have no document?`,
                  answer:
                    "What counts is the setting at the moment of payment. Issue documents for earlier payments by hand in their detail.",
                },
                {
                  question: "Does the receipt print by itself?",
                  answer:
                    "No. The document is only issued by itself. Printing and the receipt to phone always start with a press.",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
