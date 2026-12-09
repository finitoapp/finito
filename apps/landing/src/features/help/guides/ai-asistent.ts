import { appLabels, appTexts, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")
const csText = appTexts("cs")
const skText = appTexts("sk")
const enText = appTexts("en")

/** The AI assistant inside the app, an advanced topic outside getting started. */
export const aiAsistent: HelpGuide = {
  category: "advanced",
  updated: "2026-12-09",
  related: ["pomoc-v-aplikaci", "vice-podniku"],
  content: {
    cs: {
      title: "AI asistent v aplikaci",
      description:
        "Jak asistenta povolit, na co se ho ptát a co z vašich dat smí číst.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                "AI asistent odpovídá na otázky o aplikaci, a když mu to dovolíte, i o vašich účtech a platbách.",
                "Nejdřív ho povolíte v nastavení; do té doby se v aplikaci neukáže.",
                "Potřebuje připojení k internetu a může se mýlit.",
              ],
            },
          ],
        },
        {
          id: "povoleni",
          title: "Povolení a první otázka",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Povolte asistenta. V ${cs("nav.settings")} › ${cs("settings.support")} › ${cs("settings.about.title")} › ${cs("settings.about.privacy.title")} zvolte v části ${cs("settings.privacy.aiAssistant.title")} ${cs("settings.privacy.aiAssistant.public.title")}, nebo ${cs("settings.privacy.aiAssistant.all.title")}.`,
                },
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.support")} › ${cs("settings.assistant.title")}. Řádek se ukáže, až je asistent povolený.`,
                },
                {
                  text: `Zeptejte se. Asistent odpovídá v jazyce otázky; ${cs("settings.assistant.newConversation")} začne od začátku.`,
                },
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
                `${cs("settings.privacy.aiAssistant.public.title")}: asistent čte jen dokumentaci a zdrojový kód aplikace.`,
                `${cs("settings.privacy.aiAssistant.all.title")}: ${csText("settings.privacy.aiAssistant.all.description")}`,
                csText("settings.privacy.aiAssistant.description"),
                "Volba platí pro celé zařízení. Se zapnutým zámkem PINem ji změní jen majitel.",
                "Rozhovor se nikam neukládá: zmizí po restartu aplikace i po přepnutí podniku.",
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Asistent se může mýlit. U peněz, vratek nebo EET si jeho odpověď ověřte, případně se zeptejte podpory.",
            },
          ],
        },
      ],
    },
    sk: {
      title: "AI asistent v aplikácii",
      description:
        "Ako asistenta povoliť, na čo sa ho pýtať a čo z vašich údajov smie čítať.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                "AI asistent odpovedá na otázky o aplikácii, a keď mu to dovolíte, aj o vašich účtoch a platbách.",
                "Najprv ho povolíte v nastaveniach; dovtedy sa v aplikácii neukáže.",
                "Potrebuje pripojenie na internet a môže sa mýliť.",
              ],
            },
          ],
        },
        {
          id: "povoleni",
          title: "Povolenie a prvá otázka",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Povoľte asistenta. V ${sk("nav.settings")} › ${sk("settings.support")} › ${sk("settings.about.title")} › ${sk("settings.about.privacy.title")} zvoľte v časti ${sk("settings.privacy.aiAssistant.title")} ${sk("settings.privacy.aiAssistant.public.title")} alebo ${sk("settings.privacy.aiAssistant.all.title")}.`,
                },
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.support")} › ${sk("settings.assistant.title")}. Riadok sa ukáže, až keď je asistent povolený.`,
                },
                {
                  text: `Opýtajte sa. Asistent odpovedá v jazyku otázky; ${sk("settings.assistant.newConversation")} začne od začiatku.`,
                },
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
                `${sk("settings.privacy.aiAssistant.public.title")}: asistent číta len dokumentáciu a zdrojový kód aplikácie.`,
                `${sk("settings.privacy.aiAssistant.all.title")}: ${skText("settings.privacy.aiAssistant.all.description")}`,
                skText("settings.privacy.aiAssistant.description"),
                "Voľba platí pre celé zariadenie. So zapnutým zámkom PINom ju zmení len majiteľ.",
                "Rozhovor sa nikam neukladá: zmizne po reštarte aplikácie aj po prepnutí podniku.",
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Asistent sa môže mýliť. Pri peniazoch, vratkách alebo EET si jeho odpoveď overte, prípadne sa opýtajte podpory.",
            },
          ],
        },
      ],
    },
    en: {
      title: "The AI assistant in the app",
      description:
        "How to allow the assistant, what to ask it and which of your data it may read.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                "The AI assistant answers questions about the app and, if you let it, about your bills and payments.",
                "You allow it in the settings first; until then the app doesn't show it.",
                "It needs an internet connection, and it can be wrong.",
              ],
            },
          ],
        },
        {
          id: "povoleni",
          title: "Allowing it and asking",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Allow the assistant. In ${en("nav.settings")} › ${en("settings.support")} › ${en("settings.about.title")} › ${en("settings.about.privacy.title")}, choose ${en("settings.privacy.aiAssistant.public.title")} or ${en("settings.privacy.aiAssistant.all.title")} under ${en("settings.privacy.aiAssistant.title")}.`,
                },
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.support")} › ${en("settings.assistant.title")}. The row appears once the assistant is allowed.`,
                },
                {
                  text: `Ask your question. The assistant replies in the language you ask in; ${en("settings.assistant.newConversation")} starts over.`,
                },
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
                `${en("settings.privacy.aiAssistant.public.title")}: the assistant reads only the app's documentation and source code.`,
                `${en("settings.privacy.aiAssistant.all.title")}: ${enText("settings.privacy.aiAssistant.all.description")}`,
                enText("settings.privacy.aiAssistant.description"),
                "The choice applies to the whole device. With the PIN lock on, only the owner can change it.",
                "The conversation isn't saved anywhere: it is gone after the app restarts or you switch business.",
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "The assistant can be wrong. For money, refunds or EET, check its answer, or ask support.",
            },
          ],
        },
      ],
    },
  },
}
