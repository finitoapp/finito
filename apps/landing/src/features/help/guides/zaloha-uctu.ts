import { appLabels, appTexts, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")
const csText = appTexts("cs")
const skText = appTexts("sk")
const enText = appTexts("en")

/** The recovery phrase, and opening the account on another device (account/0008). */
export const zalohaUctu: HelpGuide = {
  category: "account",
  updated: "2026-12-30",
  related: ["instalace"],
  content: {
    cs: {
      title: "Záloha účtu a přechod na nový telefon",
      description:
        "Celý účet chrání 20 slov obnovovací fráze. Kde je najdete, jak je bezpečně uložit a jak účet otevřít na novém telefonu nebo dalším zařízení.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                "Účet chrání 20 slov obnovovací fráze. Kdo je zná, má k účtu přístup.",
                `Frázi najdete v ${cs("nav.settings")} › ${cs("settings.backup.title")}.`,
                "Na nové zařízení účet přenesete z jiného zařízení přes QR kód, nebo ho obnovíte zadáním fráze.",
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: csText("settings.security.mnemonic.warning"),
            },
          ],
        },
        {
          id: "zalohovani",
          title: "Jak zálohovat obnovovací frázi",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} a v nich ${cs("settings.backup.title")}.`,
                  shot: {
                    name: "backup",
                    alt: "Záloha účtu v nastavení: 20 slov je skrytých",
                  },
                },
                {
                  text: `Klepněte na ${cs("settings.backup.save")} a uložení potvrďte. Slova se přitom neukážou. Prohlížeč, který to neumí, nabídne ${cs("settings.backup.copy")}.`,
                },
                {
                  text: `Nemáte správce hesel? Klepněte na ${cs("settings.backup.show")} a opište 20 slov na papír ve stejném pořadí. Obrazovku nefoťte a slova neposílejte v chatu ani e-mailem.`,
                },
                {
                  text: `Klepněte na ${cs("settings.backup.written")} a vyberte tři slova, na která se aplikace zeptá. Obrazovka pak ukáže, kdy jste účet zálohovali.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Papír s frází uložte tam, kde ho najdete i za rok, ale nikdo cizí se k němu nedostane.",
            },
          ],
        },
        {
          id: "novy-telefon",
          title: "Přechod na nový telefon nebo další zařízení",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Na novém zařízení [nainstalujte aplikaci](instalace) a při prvním spuštění zvolte ${cs("onboarding.welcome.restore")}.`,
                },
                {
                  text: `Na obrazovce ${cs("openAccount.title")} vyberte, odkud účet vezmete: ${cs("openAccount.transfer.title")}, když máte po ruce zařízení, kde účet už je, nebo ${cs("openAccount.phrase.title")}, když jiné zařízení nemáte.`,
                  shot: {
                    name: "open-account",
                    alt: "Volba, odkud otevřít existující účet",
                  },
                },
              ],
            },
          ],
        },
        {
          id: "prenos",
          title: "Přenos z jiného zařízení",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Na zařízení, kde účet máte, otevřete ${cs("nav.settings")} › ${cs("devices.title")} › ${cs("access.devices.add")} a klepněte na ${cs("accountTransfer.source.start")}.`,
                },
                {
                  text: `Na novém zařízení zvolte ${cs("openAccount.transfer.title")} a naskenujte QR kód. ${csText("accountTransfer.source.qr.reassurance")}`,
                },
                {
                  text: `Nové zařízení ukáže šestimístný kód. Opište ho na původním zařízení a klepněte na ${cs("accountTransfer.source.code.confirm")}.`,
                },
                {
                  text: `Účet se šifrovaně přenese. Co nové zařízení smí bez PINu, popisuje návod [Více zařízení, PIN a oprávnění](vice-zarizeni).`,
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: `${csText("accountTransfer.target.warning.description")} ${csText("accountTransfer.source.code.warning")}`,
            },
          ],
        },
        {
          id: "obnova-frazi",
          title: "Obnova obnovovací frází",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Zvolte ${cs("openAccount.phrase.title")}. Slova uložená ve správci hesel vloží tlačítko ${cs("onboarding.restore.fill")}, zkopírovaná ${cs("onboarding.restore.paste")}. Z papíru je opište ve správném pořadí.`,
                },
                {
                  text: `Klepněte na ${cs("onboarding.restore.action")}. Aplikace stáhne data účtu ze synchronizačních serverů, obvykle za pár sekund.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Funguje jen obnovovací fráze z této aplikace. Seed z jiné peněženky, třeba s 12 nebo 24 slovy, tady nefunguje.",
            },
          ],
        },
        {
          id: "kdyz-neco-nefunguje",
          title: "Když něco nefunguje",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: csText("accountTransfer.source.qr.expired"),
                  answer: `QR kód platí dvě minuty. Na původním zařízení vytvořte nový tlačítkem ${cs("accountTransfer.source.qr.renew")}.`,
                },
                {
                  question: "Kód nesouhlasí",
                  answer:
                    "Opisujte kód z nového zařízení, které držíte v ruce. Po třech chybných pokusech se přenos zastaví a je potřeba začít znovu.",
                },
                {
                  question: csText("accountRestore.empty.title"),
                  answer: `${csText("accountRestore.empty.description")} Zkontrolujte slova a jejich pořadí.`,
                },
                {
                  question: csText("accountRestore.failed.title"),
                  answer: `Některý synchronizační server neodpověděl. Zkontrolujte připojení k internetu a klepněte na ${cs("accountRestore.action.retry")}.`,
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Záloha účtu a prechod na nový telefón",
      description:
        "Celý účet chráni 20 slov obnovovacej frázy. Kde ich nájdete, ako ich bezpečne uložiť a ako účet otvoriť na novom telefóne alebo ďalšom zariadení.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                "Účet chráni 20 slov obnovovacej frázy. Kto ich pozná, má k účtu prístup.",
                `Frázu nájdete v ${sk("nav.settings")} › ${sk("settings.backup.title")}.`,
                "Na nové zariadenie účet prenesiete z iného zariadenia cez QR kód, alebo ho obnovíte zadaním frázy.",
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: skText("settings.security.mnemonic.warning"),
            },
          ],
        },
        {
          id: "zalohovani",
          title: "Ako zálohovať obnovovaciu frázu",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} a v nich ${sk("settings.backup.title")}.`,
                  shot: {
                    name: "backup",
                    alt: "Záloha účtu v nastaveniach: 20 slov je skrytých",
                  },
                },
                {
                  text: `Ťuknite na ${sk("settings.backup.save")} a uloženie potvrďte. Slová sa pritom neukážu. Prehliadač, ktorý to nevie, ponúkne ${sk("settings.backup.copy")}.`,
                },
                {
                  text: `Nemáte správcu hesiel? Ťuknite na ${sk("settings.backup.show")} a opíšte 20 slov na papier v rovnakom poradí. Obrazovku nefoťte a slová neposielajte v chate ani e-mailom.`,
                },
                {
                  text: `Ťuknite na ${sk("settings.backup.written")} a vyberte tri slová, na ktoré sa aplikácia opýta. Obrazovka potom ukáže, kedy ste účet zálohovali.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Papier s frázou uložte tam, kde ho nájdete aj o rok, ale nikto cudzí sa k nemu nedostane.",
            },
          ],
        },
        {
          id: "novy-telefon",
          title: "Prechod na nový telefón alebo ďalšie zariadenie",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Na novom zariadení [nainštalujte aplikáciu](instalace) a pri prvom spustení zvoľte ${sk("onboarding.welcome.restore")}.`,
                },
                {
                  text: `Na obrazovke ${sk("openAccount.title")} vyberte, odkiaľ účet vezmete: ${sk("openAccount.transfer.title")}, keď máte poruke zariadenie, kde účet už je, alebo ${sk("openAccount.phrase.title")}, keď iné zariadenie nemáte.`,
                  shot: {
                    name: "open-account",
                    alt: "Voľba, odkiaľ otvoriť existujúci účet",
                  },
                },
              ],
            },
          ],
        },
        {
          id: "prenos",
          title: "Prenos z iného zariadenia",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Na zariadení, kde účet máte, otvorte ${sk("nav.settings")} › ${sk("devices.title")} › ${sk("access.devices.add")} a ťuknite na ${sk("accountTransfer.source.start")}.`,
                },
                {
                  text: `Na novom zariadení zvoľte ${sk("openAccount.transfer.title")} a naskenujte QR kód. ${skText("accountTransfer.source.qr.reassurance")}`,
                },
                {
                  text: `Nové zariadenie ukáže šesťmiestny kód. Opíšte ho na pôvodnom zariadení a ťuknite na ${sk("accountTransfer.source.code.confirm")}.`,
                },
                {
                  text: `Účet sa šifrovane prenesie. Čo nové zariadenie smie bez PINu, popisuje návod [Viac zariadení, PIN a oprávnenia](vice-zarizeni).`,
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: `${skText("accountTransfer.target.warning.description")} ${skText("accountTransfer.source.code.warning")}`,
            },
          ],
        },
        {
          id: "obnova-frazi",
          title: "Obnova obnovovacou frázou",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Zvoľte ${sk("openAccount.phrase.title")}. Slová uložené v správcovi hesiel vloží tlačidlo ${sk("onboarding.restore.fill")}, skopírované ${sk("onboarding.restore.paste")}. Z papiera ich opíšte v správnom poradí.`,
                },
                {
                  text: `Ťuknite na ${sk("onboarding.restore.action")}. Aplikácia stiahne údaje účtu zo synchronizačných serverov, zvyčajne za pár sekúnd.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Funguje len obnovovacia fráza z tejto aplikácie. Seed z inej peňaženky, napríklad s 12 alebo 24 slovami, tu nefunguje.",
            },
          ],
        },
        {
          id: "kdyz-neco-nefunguje",
          title: "Keď niečo nefunguje",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: skText("accountTransfer.source.qr.expired"),
                  answer: `QR kód platí dve minúty. Na pôvodnom zariadení vytvorte nový tlačidlom ${sk("accountTransfer.source.qr.renew")}.`,
                },
                {
                  question: "Kód nesedí",
                  answer:
                    "Opisujte kód z nového zariadenia, ktoré držíte v ruke. Po troch chybných pokusoch sa prenos zastaví a treba začať znova.",
                },
                {
                  question: skText("accountRestore.empty.title"),
                  answer: `${skText("accountRestore.empty.description")} Skontrolujte slová a ich poradie.`,
                },
                {
                  question: skText("accountRestore.failed.title"),
                  answer: `Niektorý synchronizačný server neodpovedal. Skontrolujte pripojenie na internet a ťuknite na ${sk("accountRestore.action.retry")}.`,
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Account backup and moving to a new phone",
      description:
        "The whole account rests on its 20-word recovery phrase. Where to find it, how to keep it safe, and how to open the account on a new phone or another device.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                "The account rests on its 20-word recovery phrase. Whoever knows the words can open it.",
                `You find the phrase under ${en("nav.settings")} › ${en("settings.backup.title")}.`,
                "You move the account to a new device from another device with a QR code, or restore it by typing the phrase.",
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: enText("settings.security.mnemonic.warning"),
            },
          ],
        },
        {
          id: "zalohovani",
          title: "How to back up the recovery phrase",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} and then ${en("settings.backup.title")}.`,
                  shot: {
                    name: "backup",
                    alt: "The account backup in the settings, its 20 words hidden",
                  },
                },
                {
                  text: `Tap ${en("settings.backup.save")} and confirm the save. The words stay hidden. A browser that cannot do it offers ${en("settings.backup.copy")} instead.`,
                },
                {
                  text: `No password manager? Tap ${en("settings.backup.show")} and write the 20 words on paper in the same order. Do not photograph the screen or send the words in a chat or an e-mail.`,
                },
                {
                  text: `Tap ${en("settings.backup.written")} and pick the three words the app asks for. The screen then shows when you backed the account up.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Keep the paper where you will find it in a year's time and nobody else will.",
            },
          ],
        },
        {
          id: "novy-telefon",
          title: "Moving to a new phone or another device",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `On the new device, [install the app](instalace) and choose ${en("onboarding.welcome.restore")} on its first start.`,
                },
                {
                  text: `On ${en("openAccount.title")}, choose where the account comes from: ${en("openAccount.transfer.title")} when the device that has it is at hand, or ${en("openAccount.phrase.title")} when you have no other device.`,
                  shot: {
                    name: "open-account",
                    alt: "Choosing where to open an existing account from",
                  },
                },
              ],
            },
          ],
        },
        {
          id: "prenos",
          title: "Transfer from another device",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `On the device that has the account, open ${en("nav.settings")} › ${en("devices.title")} › ${en("access.devices.add")} and tap ${en("accountTransfer.source.start")}.`,
                },
                {
                  text: `On the new device, choose ${en("openAccount.transfer.title")} and scan the QR code. ${enText("accountTransfer.source.qr.reassurance")}`,
                },
                {
                  text: `The new device shows a six-digit code. Type it on the other device and tap ${en("accountTransfer.source.code.confirm")}.`,
                },
                {
                  text: `The account is transferred encrypted. What the new device may do without the PIN is in [Several devices, PIN and permissions](vice-zarizeni).`,
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: `${enText("accountTransfer.target.warning.description")} ${enText("accountTransfer.source.code.warning")}`,
            },
          ],
        },
        {
          id: "obnova-frazi",
          title: "Restoring with the recovery phrase",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Choose ${en("openAccount.phrase.title")}. ${en("onboarding.restore.fill")} fills in words saved in a password manager, ${en("onboarding.restore.paste")} words you copied. Type the ones on paper in their order.`,
                },
                {
                  text: `Tap ${en("onboarding.restore.action")}. The app fetches the account's data from its sync servers, usually within a few seconds.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Only a recovery phrase from this app works. A seed from another wallet, such as 12 or 24 words, does not.",
            },
          ],
        },
        {
          id: "kdyz-neco-nefunguje",
          title: "When something goes wrong",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: enText("accountTransfer.source.qr.expired"),
                  answer: `The QR code lasts two minutes. Make a new one on the other device with ${en("accountTransfer.source.qr.renew")}.`,
                },
                {
                  question: "The code does not match",
                  answer:
                    "Type the code from the new device you are holding. After three wrong tries the transfer stops, and you start again.",
                },
                {
                  question: enText("accountRestore.empty.title"),
                  answer: `${enText("accountRestore.empty.description")} Check the words and their order.`,
                },
                {
                  question: enText("accountRestore.failed.title"),
                  answer: `A sync server did not answer. Check the internet connection and tap ${en("accountRestore.action.retry")}.`,
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
