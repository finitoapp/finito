import { appLabels, appTexts, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")
const csText = appTexts("cs")
const skText = appTexts("sk")
const enText = appTexts("en")

/** Refunds by method, cancelling a waiting payment and discarding a bill. */
export const vraceniPenez: HelpGuide = {
  category: "payments",
  updated: "2026-12-22",
  related: ["nastaveni-eet"],
  content: {
    cs: {
      title: "Vrácení peněz a zrušení platby",
      description:
        "Jak zákazníkovi vrátit celou platbu, její část nebo jen spropitné, jak zrušit platbu, na kterou peníze ještě nepřišly, a jak zahodit účet. A co se přitom stane s EET.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                `Peníze vrátíte v ${cs("nav.activity")} › ${cs("activity.tabs.sales")}: otevřete platbu a klepněte na ${cs("paymentDetail.refunds.action")}.`,
                "Vrátit jde celou platbu, její část, nebo jen spropitné. Lhůtu na to aplikace nemá.",
                "Hotovost vydáte z pokladny a platbu kartou vrátí terminál SwitchioPay. Převod a bitcoin vrátíte sami mimo aplikaci, ta vrácení jen zapíše.",
                `Platbu, na kterou ještě nepřišly peníze, zrušíte tlačítkem ${cs("paymentWait.cancel")}. Účet, který nikdo nezaplatí, zahodíte ikonou koše.`,
              ],
            },
          ],
        },
        {
          id: "postup",
          title: "Jak vrátit peníze",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete platbu. V ${cs("nav.activity")} › ${cs("activity.tabs.sales")} klepněte na prodej. U účtu se otevře jeho detail a v něm najdete platbu, u prodeje z klávesnice rovnou platba.`,
                },
                {
                  text: `Klepněte na ${cs("paymentDetail.refunds.action")}. Tlačítko má jen zaplacená platba, ze které ještě zbývá co vracet.`,
                },
                {
                  text: `Vyberte, co vracíte. ${cs("refund.page.choice.whole")} vrátí zboží i spropitné, ${cs("refund.page.choice.part")} jen zboží a ${cs("refund.page.choice.tip")} celé spropitné. U části zadáte částku, nebo přepnete na ${cs("refund.dialog.mode.items")} a vyberete kusy.`,
                  shot: {
                    name: "refund",
                    alt: "Vrácení části platby v hotovosti",
                  },
                },
                {
                  text: "Zvolte, jak peníze vracíte. Pod každou možností je věta, co se po potvrzení stane. Aplikace sama nabídne způsob, kterým zákazník platil.",
                },
                {
                  text: `Potvrďte tlačítkem ${cs("refund.dialog.confirmEmpty")} s částkou. Aplikace ukáže „${csText("refund.created")}“ a vrácení najdete v detailu platby pod ${cs("paymentDetail.refunds.title")}.`,
                  shot: {
                    name: "refunds",
                    alt: "Detail platby se zapsaným vrácením",
                  },
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: `Po položkách vracíte jen platbu účtu, který se platil jednou platbou. Položku prodeje z klávesnice vrátíte také jako položku. Rozdělený účet a prodej z klávesnice bez položky vrátíte částkou. Položka se vrací za cenu po slevě účtu.`,
            },
          ],
        },
        {
          id: "zpusoby-vraceni",
          title: "Jak se peníze vrátí",
          blocks: [
            {
              kind: "list",
              items: [
                `${cs("refund.dialog.method.cashRegister")}: peníze vydáte z pokladny. V korunách je aplikace zaokrouhlí na celé koruny a zapíše je jako výdej z pokladny.`,
                `${cs("refund.dialog.method.cardSwitchio")}: peníze vrátí terminál a karta zákazníka u toho být nemusí. Nabízí se u platby, kterou přijal terminál SwitchioPay, na zařízení s aplikací SwitchioPay.`,
                `${cs("refund.dialog.method.outside")}: aplikace vrácení jen zapíše a peníze pošlete sami, třeba převodem ze svého bankovnictví. Takhle vracíte bankovní převody, platby bitcoinem a platby kartou potvrzené ručně.`,
              ],
            },
            {
              kind: "paragraph",
              text: "Celou platbu kartou vrácenou poprvé, na stejném telefonu a ještě před uzávěrkou terminálu, terminál stornuje. Jindy pošle peníze zpátky na kartu, klidně jen část. Rozhoduje to aplikace sama.",
            },
          ],
        },
        {
          id: "kde-je-vraceni",
          title: "Kde vrácení uvidíte",
          blocks: [
            {
              kind: "list",
              items: [
                `V detailu platby přibude karta ${cs("paymentDetail.refunds.title")}: částka, způsob, čas a stav v EET. Klepnutím otevřete detail vrácení.`,
                "Platba v seznamu dostane štítek „Částečně vráceno“, nebo „Vráceno“, s vrácenou částkou.",
                "Platba zůstává zaplacená a účet uzavřený. Vrácení je záznam u platby, ne nový stav.",
                `Ve statistikách se vrácení odečte od ${cs("stats.kpi.netRevenue")} v den, kdy jste peníze vrátili, ne v den prodeje.`,
              ],
            },
          ],
        },
        {
          id: "eet",
          title: "Vrácení a EET",
          blocks: [
            {
              kind: "paragraph",
              text: "Když platbu evidovala EET, pošle aplikace k vrácení zápornou tržbu, storno. U hotovosti je to částka, kterou jste vydali, zaokrouhlená na koruny. Vrácené spropitné se stornuje jen tehdy, když spropitné patří podniku.",
            },
            {
              kind: "paragraph",
              text: `Storno odejde, až EET potvrdí původní tržbu. Prvních 10 minut ho posílá jen zařízení, které vrácení zapsalo, potom kterékoli zařízení podniku. Vrácení na EET nikdy nečeká: zapíše se hned a storno se zkouší odeslat, dokud neprojde. V detailu vrácení ho pošlete i ručně tlačítkem ${cs("paymentDetail.eet.retry")}. Víc v návodu [Nastavení EET](nastaveni-eet).`,
            },
          ],
        },
        {
          id: "zruseni-platby",
          title: "Zrušení čekající platby",
          blocks: [
            {
              kind: "paragraph",
              text: `Platbu, na kterou ještě nepřišly peníze, zrušíte na obrazovce čekání tlačítkem ${cs("paymentWait.cancel")} dole. U bankovního převodu je pod ⋯ (${cs("paymentWait.ibanDetails.more")}). Účet se odemkne a aplikace vás do něj vrátí, platba z klávesnice skončí na hlavní obrazovce.`,
            },
            {
              kind: "paragraph",
              text: "Platbu, na kterou už peníze dorazily, zrušit nejde, peníze vraťte. Kdyby zákazník zrušenou platbu přece jen zaplatil, peníze se k ní spárují a detail platby na to upozorní.",
            },
            {
              kind: "paragraph",
              text: `Sama vyprší jen platba, kterou šlo zaplatit pouze bitcoinem: faktura Lightning platí 15 minut. Jakmile u platby otevřete hotovost, kartu nebo převod, čeká, dokud ji nezrušíte. Nezaplacenou, zrušenou nebo prošlou platbu smažete ikonou koše v detailu platby (${cs("paymentDetail.delete")}).`,
            },
          ],
        },
        {
          id: "zahozeni-uctu",
          title: "Zahození účtu",
          blocks: [
            {
              kind: "paragraph",
              text: `Rozpracovaný účet, který nikdo nezaplatí, zahodíte červenou ikonou koše v účtu (${cs("bill.discard")}). Po potvrzení zmizí i se všemi položkami a v ${cs("nav.activity")} bude jako ${cs("bill.status.canceled")}.`,
            },
            {
              kind: "list",
              items: [
                "Na účet, za který se právě platí, koš není. Nejdřív zrušte platbu.",
                `Zaplacený účet zahodit ani znovu otevřít nejde. Peníze vrátíte tlačítkem ${cs("paymentDetail.refunds.action")} u jeho platby.`,
                "Částečně zaplacený účet nejde zmenšit pod zaplacenou částku. Přeplatek vraťte u platby.",
              ],
            },
          ],
        },
        {
          id: "preplatky",
          title: "Přeplatky a peníze po zrušení",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: `„${csText("paymentDetail.excessCollision.title")}“`,
                  answer: `Zákazník zaplatil víckrát. Klepněte na ${cs("paymentDetail.collision.refund")} a aplikace předvyplní přeplatek. Když jde o převod, který jste potvrdili ručně a potom ho vypsala i banka, klepněte na ${cs("paymentDetail.repeatedTransfer.merge")}. Když jste to vyřešili jinak, klepněte na ${cs("paymentDetail.excessCollision.acknowledge")}.`,
                },
                {
                  question: `„${csText("paymentDetail.collision.title")}“`,
                  answer: `Nejdřív klepněte na ${cs("paymentDetail.collision.markPaid")}. Pak platbu vrátíte jako každou jinou.`,
                },
                {
                  question: `„${csText("bill.collision.title")}“`,
                  answer: `Zrušený účet platby přesto pokrývají. Klepněte na ${cs("bill.collision.markClosed")}, nebo otevřete platbu přes ${cs("bill.collision.viewPayment")} a peníze vraťte u ní.`,
                },
                {
                  question: `„${csText("paymentDetail.bill.coverage.overpaid.title")}“ u účtu`,
                  answer: `Platby jsou vyšší než účet. Rozdíl vrátíte tlačítkem ${cs("paymentDetail.refunds.action")} u platby, sám se nevyrovná.`,
                },
              ],
            },
          ],
        },
        {
          id: "opravneni",
          title: "Kdo smí vracet a rušit",
          blocks: [
            {
              kind: "paragraph",
              text: `Vracet peníze smí zařízení s oprávněním ${cs("access.permission.refund")}, rušit platby a zahazovat účty s oprávněním ${cs("access.permission.discard")}. ${cs("access.role.counter")} smí obojí, ${cs("access.role.waiter")} jen rušit: u vrácení si řekne o PIN majitele. Dokud zámek PINem nezapnete, smí všechno každé zařízení. Víc v návodu [Více zařízení, PIN a oprávnění](vice-zarizeni).`,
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
                  question: `„${csText("refund.page.empty")}“`,
                  answer: `Z platby už se vrátilo všechno. Zrušenou platbu, na kterou peníze přesto dorazily, nejdřív označte tlačítkem ${cs("paymentDetail.collision.markPaid")}.`,
                },
                {
                  question: `„${csText("refund.error.amount")}“`,
                  answer: `Vracíte víc, než z platby zbývá. Spropitné se do části nepočítá, vrátíte ho zvlášť volbou ${cs("refund.page.choice.tip")}.`,
                },
                {
                  question: `„${csText("refund.switchio.reversalDeclined.title")}“`,
                  answer: `Terminál má platbu v uzavřené dávce, nejspíš po uzávěrce mimo aplikaci. Klepněte na ${cs("refund.switchio.reversalDeclined.confirm")} a peníze se vrátí na kartu zákazníka.`,
                },
                {
                  question: "Výsledek vrácení na kartu není známý",
                  answer: `Peníze se možná už vrátily. Než to zkusíte znovu, ověřte vrácení ve SwitchioPay: v detailu platby klepněte na ${cs("refund.switchio.check")}, nebo po kontrole na ${cs("refund.qerko.dismissUnresolved")}.`,
                },
                {
                  question: `„${csText("paymentDetail.delete.error.notDeletable")}“`,
                  answer: `Platba už má peníze, takže ji nejde smazat ani zrušit. Peníze vrátíte tlačítkem ${cs("paymentDetail.refunds.action")}.`,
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
                  question: "Jak dlouho po prodeji jde platbu vrátit?",
                  answer:
                    "Kdykoli. Jen storno platby kartou na terminálu jde do uzávěrky, potom terminál peníze vrací na kartu.",
                },
                {
                  question: "Pošle aplikace peníze zpátky na účet zákazníka?",
                  answer:
                    "Ne. Převod i bitcoin vracíte sami a v aplikaci vrácení jen zapíšete, aby sedělo v přehledech i v EET.",
                },
                {
                  question: "Jde zaplacený účet znovu otevřít?",
                  answer:
                    "Ne. Chybějící položku naúčtujte na nový účet, přeplatek vraťte u platby.",
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Vrátenie peňazí a zrušenie platby",
      description:
        "Ako zákazníkovi vrátiť celú platbu, jej časť alebo len prepitné, ako zrušiť platbu, na ktorú peniaze ešte neprišli, a ako zahodiť účet. A čo sa pritom stane s EET.",
      sections: [
        {
          id: "v-kostce",
          title: "V kocke",
          blocks: [
            {
              kind: "list",
              items: [
                `Peniaze vrátite v ${sk("nav.activity")} › ${sk("activity.tabs.sales")}: otvorte platbu a ťuknite na ${sk("paymentDetail.refunds.action")}.`,
                "Vrátiť sa dá celá platba, jej časť, alebo len prepitné. Lehotu na to aplikácia nemá.",
                "Hotovosť vydáte z pokladne a platbu kartou vráti terminál SwitchioPay. Prevod a bitcoin vrátite sami mimo aplikácie, tá vrátenie len zapíše.",
                `Platbu, na ktorú ešte neprišli peniaze, zrušíte tlačidlom ${sk("paymentWait.cancel")}. Účet, ktorý nikto nezaplatí, zahodíte ikonou koša.`,
              ],
            },
          ],
        },
        {
          id: "postup",
          title: "Ako vrátiť peniaze",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte platbu. V ${sk("nav.activity")} › ${sk("activity.tabs.sales")} ťuknite na predaj. Pri účte sa otvorí jeho detail a v ňom nájdete platbu, pri predaji z klávesnice rovno platba.`,
                },
                {
                  text: `Ťuknite na ${sk("paymentDetail.refunds.action")}. Tlačidlo má len zaplatená platba, z ktorej ešte zostáva čo vracať.`,
                },
                {
                  text: `Vyberte, čo vraciate. ${sk("refund.page.choice.whole")} vráti tovar aj prepitné, ${sk("refund.page.choice.part")} len tovar a ${sk("refund.page.choice.tip")} celé prepitné. Pri časti zadáte sumu, alebo prepnete na ${sk("refund.dialog.mode.items")} a vyberiete kusy.`,
                  shot: {
                    name: "refund",
                    alt: "Vrátenie časti platby v hotovosti",
                  },
                },
                {
                  text: "Zvoľte, ako peniaze vraciate. Pod každou možnosťou je veta, čo sa po potvrdení stane. Aplikácia sama ponúkne spôsob, ktorým zákazník platil.",
                },
                {
                  text: `Potvrďte tlačidlom ${sk("refund.dialog.confirmEmpty")} so sumou. Aplikácia ukáže „${skText("refund.created")}“ a vrátenie nájdete v detaile platby pod ${sk("paymentDetail.refunds.title")}.`,
                  shot: {
                    name: "refunds",
                    alt: "Detail platby so zapísaným vrátením",
                  },
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Po položkách vraciate len platbu účtu, ktorý sa platil jednou platbou. Položku predaja z klávesnice vrátite tiež ako položku. Rozdelený účet a predaj z klávesnice bez položky vrátite sumou. Položka sa vracia za cenu po zľave účtu.",
            },
          ],
        },
        {
          id: "zpusoby-vraceni",
          title: "Ako sa peniaze vrátia",
          blocks: [
            {
              kind: "list",
              items: [
                `${sk("refund.dialog.method.cashRegister")}: peniaze vydáte z pokladne. V korunách ich aplikácia zaokrúhli na celé koruny a zapíše ich ako výdaj z pokladne.`,
                `${sk("refund.dialog.method.cardSwitchio")}: peniaze vráti terminál a karta zákazníka pri tom byť nemusí. Ponúka sa pri platbe, ktorú prijal terminál SwitchioPay, na zariadení s aplikáciou SwitchioPay.`,
                `${sk("refund.dialog.method.outside")}: aplikácia vrátenie len zapíše a peniaze pošlete sami, napríklad prevodom zo svojho bankovníctva. Takto vraciate bankové prevody, platby bitcoinom a platby kartou potvrdené ručne.`,
              ],
            },
            {
              kind: "paragraph",
              text: "Celú platbu kartou vrátenú prvýkrát, na rovnakom telefóne a ešte pred uzávierkou terminálu, terminál stornuje. Inokedy pošle peniaze späť na kartu, pokojne len časť. Rozhoduje o tom aplikácia sama.",
            },
          ],
        },
        {
          id: "kde-je-vraceni",
          title: "Kde vrátenie uvidíte",
          blocks: [
            {
              kind: "list",
              items: [
                `V detaile platby pribudne karta ${sk("paymentDetail.refunds.title")}: suma, spôsob, čas a stav v EET. Ťuknutím otvoríte detail vrátenia.`,
                "Platba v zozname dostane štítok „Čiastočne vrátené“, alebo „Vrátené“, s vrátenou sumou.",
                "Platba zostáva zaplatená a účet uzavretý. Vrátenie je záznam pri platbe, nie nový stav.",
                `V štatistikách sa vrátenie odpočíta od ${sk("stats.kpi.netRevenue")} v deň, keď ste peniaze vrátili, nie v deň predaja.`,
              ],
            },
          ],
        },
        {
          id: "eet",
          title: "Vrátenie a EET",
          blocks: [
            {
              kind: "paragraph",
              text: "Keď platbu evidovala EET, pošle aplikácia k vráteniu zápornú tržbu, storno. Pri hotovosti je to suma, ktorú ste vydali, zaokrúhlená na koruny. Vrátené prepitné sa stornuje len vtedy, keď prepitné patrí podniku.",
            },
            {
              kind: "paragraph",
              text: `Storno odíde, až keď EET potvrdí pôvodnú tržbu. Prvých 10 minút ho posiela len zariadenie, ktoré vrátenie zapísalo, potom ktorékoľvek zariadenie podniku. Vrátenie na EET nikdy nečaká: zapíše sa hneď a storno sa skúša odoslať, kým neprejde. V detaile vrátenia ho pošlete aj ručne tlačidlom ${sk("paymentDetail.eet.retry")}. Viac v návode [Nastavenie EET](nastaveni-eet).`,
            },
          ],
        },
        {
          id: "zruseni-platby",
          title: "Zrušenie čakajúcej platby",
          blocks: [
            {
              kind: "paragraph",
              text: `Platbu, na ktorú ešte neprišli peniaze, zrušíte na obrazovke čakania tlačidlom ${sk("paymentWait.cancel")} dole. Pri bankovom prevode je pod ⋯ (${sk("paymentWait.ibanDetails.more")}). Účet sa odomkne a aplikácia vás doň vráti, platba z klávesnice skončí na hlavnej obrazovke.`,
            },
            {
              kind: "paragraph",
              text: "Platbu, na ktorú už peniaze dorazili, zrušiť nemožno, peniaze vráťte. Keby zákazník zrušenú platbu predsa zaplatil, peniaze sa k nej spárujú a detail platby na to upozorní.",
            },
            {
              kind: "paragraph",
              text: `Sama vyprší len platba, ktorú šlo zaplatiť iba bitcoinom: faktúra Lightning platí 15 minút. Hneď ako pri platbe otvoríte hotovosť, kartu alebo prevod, čaká, kým ju nezrušíte. Nezaplatenú, zrušenú alebo prepadnutú platbu zmažete ikonou koša v detaile platby (${sk("paymentDetail.delete")}).`,
            },
          ],
        },
        {
          id: "zahozeni-uctu",
          title: "Zahodenie účtu",
          blocks: [
            {
              kind: "paragraph",
              text: `Rozpracovaný účet, ktorý nikto nezaplatí, zahodíte červenou ikonou koša v účte (${sk("bill.discard")}). Po potvrdení zmizne aj so všetkými položkami a v ${sk("nav.activity")} bude ako ${sk("bill.status.canceled")}.`,
            },
            {
              kind: "list",
              items: [
                "Na účte, za ktorý sa práve platí, kôš nie je. Najprv zrušte platbu.",
                `Zaplatený účet zahodiť ani znovu otvoriť nemožno. Peniaze vrátite tlačidlom ${sk("paymentDetail.refunds.action")} pri jeho platbe.`,
                "Čiastočne zaplatený účet nemožno zmenšiť pod zaplatenú sumu. Preplatok vráťte pri platbe.",
              ],
            },
          ],
        },
        {
          id: "preplatky",
          title: "Preplatky a peniaze po zrušení",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: `„${skText("paymentDetail.excessCollision.title")}“`,
                  answer: `Zákazník zaplatil viackrát. Ťuknite na ${sk("paymentDetail.collision.refund")} a aplikácia predvyplní preplatok. Keď ide o prevod, ktorý ste potvrdili ručne a potom ho vypísala aj banka, ťuknite na ${sk("paymentDetail.repeatedTransfer.merge")}. Keď ste to vyriešili inak, ťuknite na ${sk("paymentDetail.excessCollision.acknowledge")}.`,
                },
                {
                  question: `„${skText("paymentDetail.collision.title")}“`,
                  answer: `Najprv ťuknite na ${sk("paymentDetail.collision.markPaid")}. Potom platbu vrátite ako každú inú.`,
                },
                {
                  question: `„${skText("bill.collision.title")}“`,
                  answer: `Zrušený účet platby napriek tomu pokrývajú. Ťuknite na ${sk("bill.collision.markClosed")}, alebo otvorte platbu cez ${sk("bill.collision.viewPayment")} a peniaze vráťte pri nej.`,
                },
                {
                  question: `„${skText("paymentDetail.bill.coverage.overpaid.title")}“ pri účte`,
                  answer: `Platby sú vyššie ako účet. Rozdiel vrátite tlačidlom ${sk("paymentDetail.refunds.action")} pri platbe, sám sa nevyrovná.`,
                },
              ],
            },
          ],
        },
        {
          id: "opravneni",
          title: "Kto smie vracať a rušiť",
          blocks: [
            {
              kind: "paragraph",
              text: `Vracať peniaze smie zariadenie s oprávnením ${sk("access.permission.refund")}, rušiť platby a zahadzovať účty s oprávnením ${sk("access.permission.discard")}. ${sk("access.role.counter")} smie oboje, ${sk("access.role.waiter")} len rušiť: pri vrátení si vypýta PIN majiteľa. Kým zámok PINom nezapnete, smie všetko každé zariadenie. Viac v návode [Viac zariadení, PIN a oprávnenia](vice-zarizeni).`,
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
                  question: `„${skText("refund.page.empty")}“`,
                  answer: `Z platby sa už vrátilo všetko. Zrušenú platbu, na ktorú peniaze napriek tomu dorazili, najprv označte tlačidlom ${sk("paymentDetail.collision.markPaid")}.`,
                },
                {
                  question: `„${skText("refund.error.amount")}“`,
                  answer: `Vraciate viac, než z platby zostáva. Prepitné sa do časti nepočíta, vrátite ho zvlášť voľbou ${sk("refund.page.choice.tip")}.`,
                },
                {
                  question: `„${skText("refund.switchio.reversalDeclined.title")}“`,
                  answer: `Terminál má platbu v uzavretej dávke, najskôr po uzávierke mimo aplikácie. Ťuknite na ${sk("refund.switchio.reversalDeclined.confirm")} a peniaze sa vrátia na kartu zákazníka.`,
                },
                {
                  question: "Výsledok vrátenia na kartu nie je známy",
                  answer: `Peniaze sa možno už vrátili. Kým to skúsite znova, overte vrátenie v SwitchioPay: v detaile platby ťuknite na ${sk("refund.switchio.check")}, alebo po kontrole na ${sk("refund.qerko.dismissUnresolved")}.`,
                },
                {
                  question: `„${skText("paymentDetail.delete.error.notDeletable")}“`,
                  answer: `Platba už má peniaze, takže ju nemožno zmazať ani zrušiť. Peniaze vrátite tlačidlom ${sk("paymentDetail.refunds.action")}.`,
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
                  question: "Ako dlho po predaji sa dá platba vrátiť?",
                  answer:
                    "Kedykoľvek. Len storno platby kartou na termináli ide do uzávierky, potom terminál peniaze vracia na kartu.",
                },
                {
                  question: "Pošle aplikácia peniaze späť na účet zákazníka?",
                  answer:
                    "Nie. Prevod aj bitcoin vraciate sami a v aplikácii vrátenie len zapíšete, aby sedelo v prehľadoch aj v EET.",
                },
                {
                  question: "Dá sa zaplatený účet znovu otvoriť?",
                  answer:
                    "Nie. Chýbajúcu položku naúčtujte na nový účet, preplatok vráťte pri platbe.",
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Refunds and cancelling a payment",
      description:
        "How to give a customer back a whole payment, part of it or only the tip, how to cancel a payment no money has come for yet, and how to discard a bill. And what happens with EET along the way.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                `Refunds start in ${en("nav.activity")} › ${en("activity.tabs.sales")}: open the payment and tap ${en("paymentDetail.refunds.action")}.`,
                "You can refund the whole payment, part of it, or only the tip. There is no time limit.",
                "Cash comes out of the register and a card payment goes back through the SwitchioPay terminal. A transfer or bitcoin you return yourself outside the app, which only records the refund.",
                `A payment no money has come for yet is cancelled with ${en("paymentWait.cancel")}. A bill nobody will pay is discarded with the bin icon.`,
              ],
            },
          ],
        },
        {
          id: "postup",
          title: "How to refund",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open the payment. In ${en("nav.activity")} › ${en("activity.tabs.sales")} tap the sale. A bill opens with its payments listed; a keypad sale opens the payment itself.`,
                },
                {
                  text: `Tap ${en("paymentDetail.refunds.action")}. Only a paid payment with something left to refund has the button.`,
                },
                {
                  text: `Choose what to refund. ${en("refund.page.choice.whole")} returns the goods and the tip, ${en("refund.page.choice.part")} only goods, and ${en("refund.page.choice.tip")} the whole tip. For a part, type the amount, or switch to ${en("refund.dialog.mode.items")} and pick the pieces.`,
                  shot: {
                    name: "refund",
                    alt: "Refunding part of a payment in cash",
                  },
                },
                {
                  text: "Choose how the money goes back. Under each option a sentence says what confirming will do. The app starts on the way the customer paid.",
                },
                {
                  text: `Confirm with ${en("refund.dialog.confirmEmpty")} and the amount. The app says “${enText("refund.created")}” and the refund is listed in the payment's detail under ${en("paymentDetail.refunds.title")}.`,
                  shot: {
                    name: "refunds",
                    alt: "The payment's detail with the refund recorded",
                  },
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: "Refunding by items works only for the payment of a bill paid in one payment. The item of a keypad sale is refunded as an item too. A split bill, or a keypad sale with no item, is refunded by amount. An item is refunded at its price after the bill's discount.",
            },
          ],
        },
        {
          id: "zpusoby-vraceni",
          title: "How the money goes back",
          blocks: [
            {
              kind: "list",
              items: [
                `${en("refund.dialog.method.cashRegister")}: you hand the money out of the register. In Czech crowns the app rounds it to whole crowns and records it as cash out of the register.`,
                `${en("refund.dialog.method.cardSwitchio")}: the terminal returns the money and the customer's card need not be there. It is offered for a payment the SwitchioPay terminal took, on a device that has the SwitchioPay app.`,
                `${en("refund.dialog.method.outside")}: the app only records the refund and you send the money yourself, for example by a transfer from your bank. This is how you refund bank transfers, bitcoin payments and card payments confirmed by hand.`,
              ],
            },
            {
              kind: "paragraph",
              text: "A whole card payment refunded for the first time, on the same phone and before the terminal's closure, is reversed by the terminal. Otherwise the terminal sends the money back to the card, a part of it too. The app decides this by itself.",
            },
          ],
        },
        {
          id: "kde-je-vraceni",
          title: "Where you see the refund",
          blocks: [
            {
              kind: "list",
              items: [
                `The payment's detail gets a ${en("paymentDetail.refunds.title")} card: the amount, the way, the time and the EET status. Tap a refund to open its detail.`,
                "In the list the payment is labelled “Partly refunded” or “Refunded”, with the amount returned.",
                "The payment stays paid and the bill closed. A refund is a record on the payment, not a new status.",
                `In the statistics the refund comes off ${en("stats.kpi.netRevenue")} on the day you returned the money, not on the day of the sale.`,
              ],
            },
          ],
        },
        {
          id: "eet",
          title: "Refunds and EET",
          blocks: [
            {
              kind: "paragraph",
              text: "When EET reported the payment, the app sends a negative sale, a reversal, for the refund. For cash it is the amount you handed out, rounded to crowns. A refunded tip is reversed only while tips belong to the business.",
            },
            {
              kind: "paragraph",
              text: `The reversal goes out once EET has confirmed the original sale. For the first 10 minutes only the device that recorded the refund sends it, then any device of the business. A refund never waits for EET: it is recorded at once and the reversal is retried until it gets through. You can also send it by hand from the refund's detail with ${en("paymentDetail.eet.retry")}. More in [Setting up EET](nastaveni-eet).`,
            },
          ],
        },
        {
          id: "zruseni-platby",
          title: "Cancelling a waiting payment",
          blocks: [
            {
              kind: "paragraph",
              text: `A payment no money has come for yet is cancelled on the waiting screen with ${en("paymentWait.cancel")} at the bottom. For a bank transfer it sits under ⋯ (${en("paymentWait.ibanDetails.more")}). The bill unlocks and the app takes you back to it; a keypad payment ends on the home screen.`,
            },
            {
              kind: "paragraph",
              text: "A payment money has already come for cannot be cancelled: refund the money instead. If a customer still pays a cancelled payment, the money is matched to it and the payment's detail points it out.",
            },
            {
              kind: "paragraph",
              text: `Only a payment that could be paid by bitcoin alone expires by itself: a Lightning invoice is valid for 15 minutes. Once cash, the card or a transfer has been opened for a payment, it waits until you cancel it. An unpaid, cancelled or expired payment is deleted with the bin icon in its detail (${en("paymentDetail.delete")}).`,
            },
          ],
        },
        {
          id: "zahozeni-uctu",
          title: "Discarding a bill",
          blocks: [
            {
              kind: "paragraph",
              text: `An open bill nobody will pay is discarded with the red bin icon in the bill (${en("bill.discard")}). Once confirmed it disappears with all its items and ${en("nav.activity")} shows it as ${en("bill.status.canceled")}.`,
            },
            {
              kind: "list",
              items: [
                "A bill being paid right now has no bin. Cancel the payment first.",
                `A paid bill can be neither discarded nor opened again. Give money back with ${en("paymentDetail.refunds.action")} on its payment.`,
                "A partly paid bill cannot drop below what has been paid. Refund the excess on the payment.",
              ],
            },
          ],
        },
        {
          id: "preplatky",
          title: "Excess payments and money after cancelling",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: `“${enText("paymentDetail.excessCollision.title")}”`,
                  answer: `The customer paid more than once. Tap ${en("paymentDetail.collision.refund")} and the app fills in the extra money. If it is a transfer you confirmed by hand and the bank then listed too, tap ${en("paymentDetail.repeatedTransfer.merge")}. If you settled it another way, tap ${en("paymentDetail.excessCollision.acknowledge")}.`,
                },
                {
                  question: `“${enText("paymentDetail.collision.title")}”`,
                  answer: `Tap ${en("paymentDetail.collision.markPaid")} first. Then refund the payment like any other.`,
                },
                {
                  question: `“${enText("bill.collision.title")}”`,
                  answer: `Payments cover a discarded bill anyway. Tap ${en("bill.collision.markClosed")}, or open the payment with ${en("bill.collision.viewPayment")} and refund the money there.`,
                },
                {
                  question: `“${enText("paymentDetail.bill.coverage.overpaid.title")}” on a bill`,
                  answer: `The payments add up to more than the bill. Return the difference with ${en("paymentDetail.refunds.action")} on the payment; it does not settle by itself.`,
                },
              ],
            },
          ],
        },
        {
          id: "opravneni",
          title: "Who may refund and cancel",
          blocks: [
            {
              kind: "paragraph",
              text: `Refunding needs the ${en("access.permission.refund")} permission; cancelling payments and discarding bills need ${en("access.permission.discard")}. A ${en("access.role.counter")} may do both, a ${en("access.role.waiter")} only cancel: for a refund it asks for the owner's PIN. Until you turn the PIN lock on, every device may do everything. More in [Several devices, PIN and permissions](vice-zarizeni).`,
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
                  question: `“${enText("refund.page.empty")}”`,
                  answer: `Everything has been refunded already. A cancelled payment money still came for has to be marked with ${en("paymentDetail.collision.markPaid")} first.`,
                },
                {
                  question: `“${enText("refund.error.amount")}”`,
                  answer: `You are refunding more than the payment has left. A part leaves out the tip; refund that separately with ${en("refund.page.choice.tip")}.`,
                },
                {
                  question: `“${enText("refund.switchio.reversalDeclined.title")}”`,
                  answer: `The terminal has the payment in a closed batch, most likely after a closure outside the app. Tap ${en("refund.switchio.reversalDeclined.confirm")} and the money goes back to the customer's card.`,
                },
                {
                  question: "The result of a card refund is unknown",
                  answer: `The money may already be back. Check the refund in SwitchioPay before trying again: in the payment's detail tap ${en("refund.switchio.check")}, or after checking, ${en("refund.qerko.dismissUnresolved")}.`,
                },
                {
                  question: `“${enText("paymentDetail.delete.error.notDeletable")}”`,
                  answer: `The payment has money, so it can be neither deleted nor cancelled. Give the money back with ${en("paymentDetail.refunds.action")}.`,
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
                  question: "How long after a sale can a payment be refunded?",
                  answer:
                    "Any time. Only reversing a card payment on the terminal works until the closure; after that the terminal returns the money to the card.",
                },
                {
                  question:
                    "Does the app send money back to the customer's account?",
                  answer:
                    "No. You return a transfer or bitcoin yourself and only record the refund in the app, so the overviews and EET add up.",
                },
                {
                  question: "Can a paid bill be opened again?",
                  answer:
                    "No. Ring a missing item up on a new bill and refund an excess on the payment.",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
