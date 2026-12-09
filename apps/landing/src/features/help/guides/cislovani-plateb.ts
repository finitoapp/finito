import { appLabels, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")

/** The payment number series: its serial, when it starts again, and its settings. */
export const cislovaniPlateb: HelpGuide = {
  category: "reports",
  updated: "2026-12-09",
  related: ["statistiky", "nastaveni-eet"],
  content: {
    cs: {
      title: "Číslování plateb",
      description:
        "Jak aplikace čísluje platby, kdy začíná znovu od jedničky a jak navázat na dřívější číselnou řadu.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                "Každá platba dostane pořadové číslo, které vidíte v jejím detailu a v seznamu plateb.",
                "Ve výchozím nastavení začíná číslování každý den znovu od 1.",
                `Číslování nastavíte v ${cs("nav.settings")} › ${cs("settings.taxesGroup")} › ${cs("settings.paymentNumberSeries.title")}.`,
                "Číselná řada je společná pro všechna zařízení podniku. O pořadí rozhoduje datum na zařízení, na kterém platba vzniká.",
              ],
            },
          ],
        },
        {
          id: "od-jednicky",
          title: "Kdy číslování začne od 1",
          blocks: [
            {
              kind: "paragraph",
              text: `Den a měsíc v části ${cs("settings.paymentNumberSeries.form.title")} určují, jak často se začíná znovu:`,
            },
            {
              kind: "list",
              items: [
                `${cs("settings.paymentNumberSeries.day.default.title")}: každý den.`,
                `${cs("settings.paymentNumberSeries.day.hidden.title")} a ${cs("settings.paymentNumberSeries.month.default.title")}: každý měsíc.`,
                `${cs("settings.paymentNumberSeries.day.hidden.title")} a ${cs("settings.paymentNumberSeries.month.hidden.title")}: každý rok.`,
              ],
            },
          ],
        },
        {
          id: "nastaveni",
          title: "Nastavení",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.taxesGroup")} › ${cs("settings.paymentNumberSeries.title")}. Obrazovka má části ${cs("settings.paymentNumberSeries.lastNumber.title")} a ${cs("settings.paymentNumberSeries.form.title")}.`,
                },
                {
                  text: `Zvolte, jak často se začíná znovu. Přepínače dne a měsíce se uloží hned.`,
                },
                {
                  text: `Navažte na dřívější řadu. Do pole ${cs("settings.paymentNumberSeries.lastNumber.serialNumber.label")} zadejte poslední použité číslo, třeba 499, a další platba dostane 500. Jako ${cs("settings.paymentNumberSeries.lastNumber.date.label")} nastavte dnešek; s datem z jiného dne, měsíce nebo roku začne další platba znovu od 1.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: "Textová pole uložíte tlačítkem pro uložení nebo klávesou Enter.",
            },
            {
              kind: "note",
              tone: "warning",
              text: `${cs("settings.paymentNumberSeries.prefix.label")}, ${cs("settings.paymentNumberSeries.serialNumberDigits.label")} a ${cs("settings.paymentNumberSeries.year.label")} si aplikace uloží, zatím se ale nikde neukazují. V aplikaci uvidíte jen pořadové číslo.`,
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
                  question: "Proč má první dnešní platba zase číslo 1?",
                  answer: `Ve výchozím nastavení začíná číslování každý den znovu. Když chcete jednu řadu na celý měsíc, zvolte ${cs("settings.paymentNumberSeries.day.hidden.title")}.`,
                },
                {
                  question: "Posílá se číslo platby do EET?",
                  answer:
                    "Ne. Pro [evidenci tržeb](nastaveni-eet) má každá platba vlastní jedinečné označení, číselná řada na něj nemá vliv.",
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Číslovanie platieb",
      description:
        "Ako aplikácia čísluje platby, kedy začína znova od jednotky a ako nadviazať na skorší číselný rad.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                "Každá platba dostane poradové číslo, ktoré vidíte v jej detaile a v zozname platieb.",
                "V predvolenom nastavení začína číslovanie každý deň znova od 1.",
                `Číslovanie nastavíte v ${sk("nav.settings")} › ${sk("settings.taxesGroup")} › ${sk("settings.paymentNumberSeries.title")}.`,
                "Číselný rad je spoločný pre všetky zariadenia podniku. O poradí rozhoduje dátum na zariadení, na ktorom platba vzniká.",
              ],
            },
          ],
        },
        {
          id: "od-jednicky",
          title: "Kedy číslovanie začne od 1",
          blocks: [
            {
              kind: "paragraph",
              text: `Deň a mesiac v časti ${sk("settings.paymentNumberSeries.form.title")} určujú, ako často sa začína znova:`,
            },
            {
              kind: "list",
              items: [
                `${sk("settings.paymentNumberSeries.day.default.title")}: každý deň.`,
                `${sk("settings.paymentNumberSeries.day.hidden.title")} a ${sk("settings.paymentNumberSeries.month.default.title")}: každý mesiac.`,
                `${sk("settings.paymentNumberSeries.day.hidden.title")} a ${sk("settings.paymentNumberSeries.month.hidden.title")}: každý rok.`,
              ],
            },
          ],
        },
        {
          id: "nastaveni",
          title: "Nastavenie",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.taxesGroup")} › ${sk("settings.paymentNumberSeries.title")}. Obrazovka má časti ${sk("settings.paymentNumberSeries.lastNumber.title")} a ${sk("settings.paymentNumberSeries.form.title")}.`,
                },
                {
                  text: "Zvoľte, ako často sa začína znova. Prepínače dňa a mesiaca sa uložia hneď.",
                },
                {
                  text: `Nadviažte na skorší rad. Do poľa ${sk("settings.paymentNumberSeries.lastNumber.serialNumber.label")} zadajte posledné použité číslo, napríklad 499, a ďalšia platba dostane 500. Ako ${sk("settings.paymentNumberSeries.lastNumber.date.label")} nastavte dnešok; s dátumom z iného dňa, mesiaca alebo roka začne ďalšia platba znova od 1.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: "Textové polia uložíte tlačidlom na uloženie alebo klávesom Enter.",
            },
            {
              kind: "note",
              tone: "warning",
              text: `${sk("settings.paymentNumberSeries.prefix.label")}, ${sk("settings.paymentNumberSeries.serialNumberDigits.label")} a ${sk("settings.paymentNumberSeries.year.label")} si aplikácia uloží, zatiaľ sa však nikde neukazujú. V aplikácii uvidíte len poradové číslo.`,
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
                  question: "Prečo má prvá dnešná platba zase číslo 1?",
                  answer: `V predvolenom nastavení začína číslovanie každý deň znova. Keď chcete jeden rad na celý mesiac, zvoľte ${sk("settings.paymentNumberSeries.day.hidden.title")}.`,
                },
                {
                  question: "Posiela sa číslo platby do EET?",
                  answer:
                    "Nie. Pre [evidenciu tržieb](nastaveni-eet) má každá platba vlastné jedinečné označenie, číselný rad naň nemá vplyv.",
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Payment numbering",
      description:
        "How the app numbers payments, when it starts again from one, and how to carry on an earlier number series.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                "Each payment gets a serial number, which you see in its detail and in the list of payments.",
                "By default, numbering starts again from 1 every day.",
                `You set it up in ${en("nav.settings")} › ${en("settings.taxesGroup")} › ${en("settings.paymentNumberSeries.title")}.`,
                "The number series is shared by every device of your business. The date on the device that creates the payment decides where it falls.",
              ],
            },
          ],
        },
        {
          id: "od-jednicky",
          title: "When numbering starts from 1",
          blocks: [
            {
              kind: "paragraph",
              text: `The day and the month under ${en("settings.paymentNumberSeries.form.title")} decide how often it starts again:`,
            },
            {
              kind: "list",
              items: [
                `${en("settings.paymentNumberSeries.day.default.title")}: every day.`,
                `${en("settings.paymentNumberSeries.day.hidden.title")} and ${en("settings.paymentNumberSeries.month.default.title")}: every month.`,
                `${en("settings.paymentNumberSeries.day.hidden.title")} and ${en("settings.paymentNumberSeries.month.hidden.title")}: every year.`,
              ],
            },
          ],
        },
        {
          id: "nastaveni",
          title: "Settings",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.taxesGroup")} › ${en("settings.paymentNumberSeries.title")}. The screen has two parts, ${en("settings.paymentNumberSeries.lastNumber.title")} and ${en("settings.paymentNumberSeries.form.title")}.`,
                },
                {
                  text: "Choose how often it starts again. The day and month switches save straight away.",
                },
                {
                  text: `Carry on an earlier series. Enter the last number used in ${en("settings.paymentNumberSeries.lastNumber.serialNumber.label")}, such as 499, and the next payment gets 500. Set the ${en("settings.paymentNumberSeries.lastNumber.date.label")} to today; with a date from another day, month or year, the next payment starts from 1 again.`,
                },
              ],
            },
            {
              kind: "paragraph",
              text: "Save a text field with its save button or the Enter key.",
            },
            {
              kind: "note",
              tone: "warning",
              text: `The app saves the ${en("settings.paymentNumberSeries.prefix.label")}, the ${en("settings.paymentNumberSeries.serialNumberDigits.label")} and the ${en("settings.paymentNumberSeries.year.label")}, but doesn't show them anywhere yet. The app shows only the serial number.`,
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
                  question: "Why is today's first payment number 1 again?",
                  answer: `By default, numbering starts again every day. For one series for the whole month, choose ${en("settings.paymentNumberSeries.day.hidden.title")}.`,
                },
                {
                  question: "Is the payment number sent to EET?",
                  answer:
                    "No. For [EET](nastaveni-eet), each payment has a unique reference of its own, which the number series doesn't affect.",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
