import { appLabels, appTexts, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")
const csText = appTexts("cs")
const skText = appTexts("sk")
const enText = appTexts("en")

/** The support chat, inside the app. */
export const pomocVAplikaci: HelpGuide = {
  category: "account",
  updated: "2026-12-09",
  related: ["vice-zarizeni", "zaloha-uctu"],
  content: {
    cs: {
      title: "Pomoc v aplikaci: chat s podporou",
      description:
        "Jak napsat podpoře přímo z aplikace, co podpora uvidí a jak jí poslat technický výpis.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                `Podpoře napíšete v ${cs("nav.settings")} › ${cs("settings.support")} › ${cs("settings.supportChat.title")}. Odpovídá tým {appNameGen}.`,
                "Chat potřebuje připojení k internetu.",
              ],
            },
          ],
        },
        {
          id: "podpora",
          title: "Chat s podporou",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.support")} › ${cs("settings.supportChat.title")}. Se zapnutým zámkem PINem chce chat oprávnění ${cs("access.permission.settings")}.`,
                },
                {
                  text: `Napište, s čím potřebujete pomoct, a klepněte na ${cs("settings.supportChat.send")}. Zpráva dostane fajfku, jakmile ji převezme server.`,
                },
                {
                  text: "Počkejte na odpověď. Odpovědi se ukážou v otevřeném chatu; upozornění na ně aplikace zatím neposílá.",
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Chat je šifrovaný end-to-end a každý podnik má vlastní konverzaci.",
                "Podpora uvidí název a obrázek podniku a verzi aplikace, ze které píšete.",
                "Chat ukazuje zprávy za posledních 90 dní.",
                `Hláška „${csText("settings.supportChat.teamUnavailable")}“ znamená, že se aplikace nespojila se serverem podpory.`,
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `Když podpora požádá o technický výpis, pošlete ho z ${cs("settings.about.title")} › ${cs("settings.developers")} › ${cs("settings.debugConsole.title")} tlačítkem ${cs("settings.debugConsole.sendToSupport")}. Hesla a klíče se z výpisu vynechají.`,
            },
          ],
        },
      ],
    },
    sk: {
      title: "Pomoc v aplikácii: chat s podporou",
      description:
        "Ako napísať podpore priamo z aplikácie, čo podpora uvidí a ako jej poslať technický výpis.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                `Podpore napíšete v ${sk("nav.settings")} › ${sk("settings.support")} › ${sk("settings.supportChat.title")}. Odpovedá tím {appNameGen}.`,
                "Chat potrebuje pripojenie na internet.",
              ],
            },
          ],
        },
        {
          id: "podpora",
          title: "Chat s podporou",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.support")} › ${sk("settings.supportChat.title")}. So zapnutým zámkom PINom chce chat oprávnenie ${sk("access.permission.settings")}.`,
                },
                {
                  text: `Napíšte, s čím potrebujete pomôcť, a ťuknite na ${sk("settings.supportChat.send")}. Správa dostane fajku, hneď ako ju prevezme server.`,
                },
                {
                  text: "Počkajte na odpoveď. Odpovede sa ukážu v otvorenom chate; upozornenia na ne aplikácia zatiaľ neposiela.",
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Chat je šifrovaný end-to-end a každý podnik má vlastnú konverzáciu.",
                "Podpora uvidí názov a obrázok podniku a verziu aplikácie, z ktorej píšete.",
                "Chat ukazuje správy za posledných 90 dní.",
                `Hlásenie „${skText("settings.supportChat.teamUnavailable")}“ znamená, že sa aplikácia nespojila so serverom podpory.`,
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `Keď podpora požiada o technický výpis, pošlite ho z ${sk("settings.about.title")} › ${sk("settings.developers")} › ${sk("settings.debugConsole.title")} tlačidlom ${sk("settings.debugConsole.sendToSupport")}. Heslá a kľúče sa z výpisu vynechajú.`,
            },
          ],
        },
      ],
    },
    en: {
      title: "Help in the app: the support chat",
      description:
        "How to write to support straight from the app, what support sees and how to send it a technical log.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                `Write to support in ${en("nav.settings")} › ${en("settings.support")} › ${en("settings.supportChat.title")}. The {appName} team replies.`,
                "The chat needs an internet connection.",
              ],
            },
          ],
        },
        {
          id: "podpora",
          title: "The support chat",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.support")} › ${en("settings.supportChat.title")}. With the PIN lock on, the chat needs the ${en("access.permission.settings")} permission.`,
                },
                {
                  text: `Describe what you need help with and tap ${en("settings.supportChat.send")}. The message gets a tick once the server has it.`,
                },
                {
                  text: "Wait for the reply. Replies show while the chat is open; the app doesn't notify you of them yet.",
                },
              ],
            },
            {
              kind: "list",
              items: [
                "The chat is end-to-end encrypted, and each business has a conversation of its own.",
                "Support sees your business's name and picture and the version of the app you write from.",
                "The chat shows the last 90 days of messages.",
                `The message "${enText("settings.supportChat.teamUnavailable")}" means the app couldn't reach the support server.`,
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `If support asks for a technical log, send it from ${en("settings.about.title")} › ${en("settings.developers")} › ${en("settings.debugConsole.title")} with ${en("settings.debugConsole.sendToSupport")}. Passwords and keys are left out of it.`,
            },
          ],
        },
      ],
    },
  },
}
