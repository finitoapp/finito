import type { Language } from "@/i18n/resources.ts"
import { appLabels, appTexts, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")
const csText = appTexts("cs")
const skText = appTexts("sk")
const enText = appTexts("en")

const permissions = [
  "access.permission.sell",
  "access.permission.activity",
  "access.permission.discard",
  "access.permission.refund",
  "access.permission.confirm",
  "access.permission.stats",
  "access.permission.catalog",
  "access.permission.settings",
  "access.permission.admin",
] as const

/** Every permission with what it unlocks, as the device's screen says it. */
const permissionList = (language: Language): ReadonlyArray<string> =>
  permissions.map(
    (key) =>
      `${appLabels(language)(key)}: ${appTexts(language)(`${key}.description`)}.`
  )

/** Adding devices, the owner's PIN, roles and permissions. */
export const viceZarizeni: HelpGuide = {
  category: "devices",
  updated: "2026-12-09",
  related: ["zaloha-uctu", "vraceni-penez"],
  content: {
    cs: {
      title: "Více zařízení, PIN a oprávnění",
      description:
        "Jak do podniku přidat další telefon nebo tablet, zamknout citlivé akce PINem majitele a určit, co které zařízení smí bez něj.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                "V jednom podniku může prodávat víc telefonů a tabletů najednou. Položky, účty, platby i nastavení mají všechna společné.",
                `Další zařízení přidáte v ${cs("nav.settings")} › ${cs("settings.accountAndSync")} › ${cs("devices.title")} › ${cs("access.devices.add")}: nové zařízení naskenuje QR kód.`,
                `Dokud nezapnete ${cs("access.list.lock.switch")}, smí každé zařízení všechno, i vracet peníze a měnit nastavení.`,
                "Se zámkem dostane každé zařízení roli, třeba hlavní pokladna nebo mobil obsluhy. Co role nedovolí, odemkne PIN majitele.",
              ],
            },
          ],
        },
        {
          id: "pridani",
          title: "Přidání dalšího zařízení",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Na novém zařízení nainstalujte aplikaci. Postup je v návodu [Instalace](instalace). Při prvním spuštění zvolte ${cs("onboarding.welcome.restore")} a pak ${cs("openAccount.transfer.title")}.`,
                },
                {
                  text: `Na zařízení s účtem klepněte na ${cs("access.devices.add")}. Najdete ho v ${cs("nav.settings")} › ${cs("settings.accountAndSync")} › ${cs("devices.title")}, poslední v seznamu.`,
                },
                {
                  text: `Vyberte, k čemu nové zařízení bude. Aplikace se ptá jen se zapnutým zámkem PINem a předvybere ${cs("access.role.waiter")}. Pod volbou vypíše, co bude zařízení smět bez PINu.`,
                  shot: {
                    name: "add-device",
                    alt: "Volba role nového zařízení",
                  },
                },
                {
                  text: `Klepněte na ${cs("accountTransfer.source.start")} a naskenujte ho novým zařízením. ${csText("accountTransfer.source.qr.reassurance")}`,
                },
                {
                  text: `Opište kód z nového zařízení. Nové zařízení ukáže šestimístný kód, opište ho na původním a klepněte na ${cs("accountTransfer.source.code.confirm")}. Nové zařízení si pak načte data účtu.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: csText("accountTransfer.source.warning.description"),
            },
            {
              kind: "paragraph",
              text: "Přenos potřebuje internet na obou zařízeních. Když zařízení s účtem po ruce nemáte, otevřete účet obnovovací frází, jak popisuje návod [Záloha účtu a přechod na nový telefon](zaloha-uctu). Zařízení obnovené frází začne bez oprávnění, roli mu pak dáte v jeho detailu.",
            },
          ],
        },
        {
          id: "zamek",
          title: "Zapnutí zámku PINem",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Zapněte ${cs("access.list.lock.switch")}. Přepínač je v ${cs("nav.settings")} › ${cs("devices.title")} pod seznamem zařízení.`,
                },
                {
                  text: `Zvolte PIN majitele. Má ${csText("access.wizard.pin.hint")} Zadejte ho dvakrát a klepněte na ${cs("access.wizard.next")}.`,
                },
                {
                  text: `Dejte každému zařízení roli. Zařízení bez oprávnění začínají jako ${cs("access.role.waiter")}, i to, které držíte. Svému telefonu dejte roli ${cs("access.role.owner")}.`,
                },
                {
                  text: `Klepněte na ${cs("access.wizard.turnOn")}. Ostatní zařízení se zamknou, jakmile se synchronizují.`,
                  shot: {
                    name: "devices",
                    alt: "Seznam zařízení s rolemi a zapnutým zámkem PINem",
                  },
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: csText("access.wizard.roles.missing"),
            },
            {
              kind: "note",
              tone: "warning",
              text: `${csText("access.list.lock.footer.on")} PIN je jeden pro celý podnik a zná ho jen majitel. Obsluha pracuje bez PINu v mezích role svého zařízení.`,
            },
          ],
        },
        {
          id: "role",
          title: "Role zařízení",
          blocks: [
            {
              kind: "paragraph",
              text: "Role říká, co zařízení smí bez PINu. Je to předvolba: zařízení podle ní dostane oprávnění a ta pak můžete upravit jedno po druhém.",
            },
            {
              kind: "list",
              items: [
                `${cs("access.role.counter")} (${csText("access.role.counter.description").toLowerCase()}): prodej, historie, rušení, vratky a potvrzování plateb.`,
                `${cs("access.role.waiter")} (${csText("access.role.waiter.description").toLowerCase()}): prodej, historie a rušení.`,
                `${cs("access.role.customerDisplay")} (${csText("access.role.customerDisplay.description").toLowerCase()}): nic. Zákaznickou obrazovku role zatím nezapíná, se zámkem zařízení ukáže jen PIN.`,
                `${cs("access.role.owner")} (váš telefon): všechno bez PINu.`,
              ],
            },
          ],
        },
        {
          id: "opravneni",
          title: "Co které oprávnění odemyká",
          blocks: [
            { kind: "list", items: permissionList("cs") },
            {
              kind: "paragraph",
              text: "Všechny záložky v menu zůstávají vidět. Zamčená obrazovka po otevření ukáže číselník a požádá o PIN.",
            },
          ],
        },
        {
          id: "detail-zarizeni",
          title: "Úprava a přejmenování zařízení",
          blocks: [
            {
              kind: "list",
              items: [
                `Klepněte na zařízení v seznamu. Nové zařízení se jmenuje podle výrobce a modelu, tužkou nahoře ho přejmenujete (${cs("access.device.rename")}). Nový název uvidí všechna zařízení.`,
                `V části ${cs("access.detail.role.title")} změníte roli, v části ${cs("access.detail.permissions.title")} jednotlivá oprávnění. ${csText("access.detail.permissions.description")}`,
                `Zařízení s upravenými oprávněními, která neodpovídají žádné roli, má v seznamu ${cs("access.preset.custom")}.`,
                "Dokud je zámek vypnutý, oprávnění neplatí a detail ukazuje jen roli.",
              ],
            },
          ],
        },
        {
          id: "kdy-pin",
          title: "Kdy aplikace chce PIN",
          blocks: [
            {
              kind: "paragraph",
              text: "Obrazovka, kterou zařízení nesmí, ukáže číselník. Po zadání PINu smí zařízení všechno, dokud neotevřete obrazovku, kterou mu role dovoluje, dokud 5 minut nikdo na displej nesáhne, dokud aplikace nepřejde na pozadí, nebo dokud nepřepnete účet.",
            },
            {
              kind: "paragraph",
              text: "Akce, třeba vrácení peněz, se ptá v okně a PIN odemkne jen ji. Pár akcí chce PIN vždy, i na telefonu majitele:",
            },
            {
              kind: "list",
              items: [
                "změna PINu a vypnutí zámku,",
                "odblokování a odebrání zařízení,",
                "každý výběr peněz z bitcoinové peněženky.",
              ],
            },
          ],
        },
        {
          id: "zmena-pinu",
          title: "Změna PINu a vypnutí zámku",
          blocks: [
            {
              kind: "paragraph",
              text: `V ${cs("devices.title")} klepněte na ${cs("access.list.lock.changePin")}. ${csText("access.changePin.description")}`,
            },
            {
              kind: "paragraph",
              text: `Smazat PIN nejde. Když zámek vypnete, aplikace PIN odloží a při dalším zapnutí nabídne ${cs("access.wizard.keepPin")}.`,
            },
          ],
        },
        {
          id: "spatny-pin",
          title: "Špatný PIN a zablokované zařízení",
          blocks: [
            {
              kind: "paragraph",
              text: `Po 5 špatných PINech za sebou se na zařízení zadávání PINu zablokuje, a to bez odpočtu, dokud ho někdo neodblokuje. Zařízení si mezitím drží svá oprávnění. Ostatní zařízení u něj ukážou ${cs("access.device.blocked")}.`,
            },
            {
              kind: "paragraph",
              text: `Odblokujete ho z jiného zařízení: v ${cs("devices.title")} klepněte u něj na ${cs("access.device.unblock")} a zadejte PIN. Odblokování platí, jakmile se zablokované zařízení synchronizuje. Přímo na něm ho odblokuje obnovovací fráze přes ${cs("access.pin.forgot")}.`,
            },
          ],
        },
        {
          id: "zapomenuty-pin",
          title: "Zapomenutý PIN",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Klepněte na ${cs("access.pin.forgot")}. Je pod číselníkem.`,
                },
                {
                  text: `Zadejte 20 slov obnovovací fráze a klepněte na ${cs("access.phrase.submit")}.`,
                },
                {
                  text: `Klepněte na ${cs("access.phrase.setNewPin")} a zvolte ${cs("access.list.lock.changePin")}. Když se aplikace zeptá na současný PIN, zvolte znovu ${cs("access.pin.forgot")} a zadejte frázi.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: `${csText("access.phrase.warning")} Bez obnovovací fráze PIN obnovit nejde, proto si ji [zapište předem](zaloha-uctu). Telefon s rolí ${cs("access.role.owner")} ji ukáže i bez PINu v ${cs("nav.settings")} › ${cs("settings.backup.title")}.`,
            },
          ],
        },
        {
          id: "odebrani",
          title: "Odebrání zařízení",
          blocks: [
            {
              kind: "paragraph",
              text: `V detailu zařízení klepněte na ${cs("access.detail.remove")}. Se zapnutým zámkem zadáte PIN. Zařízení, které držíte, odebrat nejde. ${csText("access.device.remove.description")}`,
            },
            {
              kind: "note",
              tone: "warning",
              text: "Odebrání není zámek na dálku. Dokud se zařízení nepřipojí k internetu, data na něm zůstanou. Když se do účtu vrátí, začne bez oprávnění.",
            },
          ],
        },
        {
          id: "synchronizace",
          title: "Co mají zařízení společné",
          blocks: [
            {
              kind: "list",
              items: [
                "Společné jsou položky, účty, platby, nastavení podniku, zámek s PINem a seznam zařízení s jejich oprávněními. Synchronizace je šifrovaná.",
                "Každé zařízení má svůj jazyk, vzhled, tiskárnu a seznam serverů pro synchronizaci.",
                "Data se ukládají přímo v zařízení a odešlou se, jakmile je internet.",
                "Terminál SwitchioPay běží na telefonu, kde je nainstalovaný. Uzávěrku děláte na každém takovém telefonu zvlášť.",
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
                  question: `„${csText("accountTransfer.source.qr.expired")}“`,
                  answer: `Kód platí dvě minuty. Klepněte na ${cs("accountTransfer.source.qr.renew")} a naskenujte ho hned.`,
                },
                {
                  question: `„${csText("accountTransfer.source.failed.network")}“`,
                  answer:
                    "Přenos potřebuje internet na obou zařízeních. Bez internetu otevřete účet obnovovací frází.",
                },
                {
                  question: `„${csText("accountTransfer.source.failed.codeMismatch")}“`,
                  answer:
                    "Šestimístný kód byl třikrát opsaný špatně. Začněte znovu s novým QR kódem.",
                },
                {
                  question: "Nové zařízení chce PIN na všechno",
                  answer:
                    "Oprávnění z role k němu dorazí synchronizací, chvíli počkejte s otevřenou aplikací. Zařízení obnovené frází začíná bez oprávnění: dejte mu roli v jeho detailu.",
                },
                {
                  question: `„${csText("access.newPin.mismatch")}“`,
                  answer: "PIN zadejte do obou polí stejně.",
                },
                {
                  question: `„${csText("access.phrase.wrong")}“`,
                  answer:
                    "Zkontrolujte pořadí a překlepy. Fráze jiného účtu nebo jiné peněženky PIN neodemkne.",
                },
                {
                  question: `„${csText("access.pin.blocked.title")}“`,
                  answer: `Padlo 5 špatných PINů. Odblokujte ho z jiného zařízení tlačítkem ${cs("access.device.unblock")}, nebo na něm obnovovací frází.`,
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
                  question: "Potřebuje každá obsluha vlastní PIN?",
                  answer:
                    "Ne. PIN je jeden a zná ho majitel. Oprávnění patří zařízení, ne člověku.",
                },
                {
                  question: "Jde zámek zase vypnout?",
                  answer: `Ano, přepínačem ${cs("access.list.lock.switch")}. Aplikace se zeptá na PIN a pak smí každé zařízení zase všechno.`,
                },
                {
                  question: "Co když telefon s účtem ztratím?",
                  answer:
                    "Z jiného zařízení ho odeberte z účtu. Když jiné nemáte, nainstalujte aplikaci na nový telefon, otevřete účet obnovovací frází a ztracený telefon odeberte z něj.",
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Viac zariadení, PIN a oprávnenia",
      description:
        "Ako do podniku pridať ďalší telefón alebo tablet, zamknúť citlivé akcie PINom majiteľa a určiť, čo ktoré zariadenie smie bez neho.",
      sections: [
        {
          id: "v-kostce",
          title: "V kocke",
          blocks: [
            {
              kind: "list",
              items: [
                "V jednom podniku môže predávať viac telefónov a tabletov naraz. Položky, účty, platby aj nastavenia majú všetky spoločné.",
                `Ďalšie zariadenie pridáte v ${sk("nav.settings")} › ${sk("settings.accountAndSync")} › ${sk("devices.title")} › ${sk("access.devices.add")}: nové zariadenie naskenuje QR kód.`,
                `Kým nezapnete ${sk("access.list.lock.switch")}, smie každé zariadenie všetko, aj vracať peniaze a meniť nastavenia.`,
                "So zámkom dostane každé zariadenie rolu, napríklad hlavná pokladňa alebo mobil obsluhy. Čo rola nedovolí, odomkne PIN majiteľa.",
              ],
            },
          ],
        },
        {
          id: "pridani",
          title: "Pridanie ďalšieho zariadenia",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Na novom zariadení nainštalujte aplikáciu. Postup je v návode [Inštalácia](instalace). Pri prvom spustení zvoľte ${sk("onboarding.welcome.restore")} a potom ${sk("openAccount.transfer.title")}.`,
                },
                {
                  text: `Na zariadení s účtom ťuknite na ${sk("access.devices.add")}. Nájdete ho v ${sk("nav.settings")} › ${sk("settings.accountAndSync")} › ${sk("devices.title")}, posledné v zozname.`,
                },
                {
                  text: `Vyberte, na čo bude nové zariadenie. Aplikácia sa pýta len so zapnutým zámkom PINom a predvyberie ${sk("access.role.waiter")}. Pod voľbou vypíše, čo bude zariadenie smieť bez PINu.`,
                  shot: {
                    name: "add-device",
                    alt: "Voľba roly nového zariadenia",
                  },
                },
                {
                  text: `Ťuknite na ${sk("accountTransfer.source.start")} a naskenujte ho novým zariadením. ${skText("accountTransfer.source.qr.reassurance")}`,
                },
                {
                  text: `Opíšte kód z nového zariadenia. Nové zariadenie ukáže šesťmiestny kód, opíšte ho na pôvodnom a ťuknite na ${sk("accountTransfer.source.code.confirm")}. Nové zariadenie si potom načíta dáta účtu.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: skText("accountTransfer.source.warning.description"),
            },
            {
              kind: "paragraph",
              text: "Prenos potrebuje internet na oboch zariadeniach. Keď zariadenie s účtom poruke nemáte, otvorte účet obnovovacou frázou, ako popisuje návod [Záloha účtu a prechod na nový telefón](zaloha-uctu). Zariadenie obnovené frázou začne bez oprávnení, rolu mu potom dáte v jeho detaile.",
            },
          ],
        },
        {
          id: "zamek",
          title: "Zapnutie zámku PINom",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Zapnite ${sk("access.list.lock.switch")}. Prepínač je v ${sk("nav.settings")} › ${sk("devices.title")} pod zoznamom zariadení.`,
                },
                {
                  text: `Zvoľte PIN majiteľa. Má ${skText("access.wizard.pin.hint")} Zadajte ho dvakrát a ťuknite na ${sk("access.wizard.next")}.`,
                },
                {
                  text: `Dajte každému zariadeniu rolu. Zariadenia bez oprávnení začínajú ako ${sk("access.role.waiter")}, aj to, ktoré držíte. Svojmu telefónu dajte rolu ${sk("access.role.owner")}.`,
                },
                {
                  text: `Ťuknite na ${sk("access.wizard.turnOn")}. Ostatné zariadenia sa zamknú, hneď ako sa zosynchronizujú.`,
                  shot: {
                    name: "devices",
                    alt: "Zoznam zariadení s rolami a zapnutým zámkom PINom",
                  },
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: skText("access.wizard.roles.missing"),
            },
            {
              kind: "note",
              tone: "warning",
              text: `${skText("access.list.lock.footer.on")} PIN je jeden pre celý podnik a pozná ho len majiteľ. Obsluha pracuje bez PINu v medziach roly svojho zariadenia.`,
            },
          ],
        },
        {
          id: "role",
          title: "Roly zariadení",
          blocks: [
            {
              kind: "paragraph",
              text: "Rola hovorí, čo zariadenie smie bez PINu. Je to predvoľba: zariadenie podľa nej dostane oprávnenia a tie potom môžete upraviť jedno po druhom.",
            },
            {
              kind: "list",
              items: [
                `${sk("access.role.counter")} (${skText("access.role.counter.description").toLowerCase()}): predaj, história, rušenie, vratky a potvrdzovanie platieb.`,
                `${sk("access.role.waiter")} (${skText("access.role.waiter.description").toLowerCase()}): predaj, história a rušenie.`,
                `${sk("access.role.customerDisplay")} (${skText("access.role.customerDisplay.description").toLowerCase()}): nič. Zákaznícku obrazovku rola zatiaľ nezapína, so zámkom zariadenie ukáže len PIN.`,
                `${sk("access.role.owner")} (váš telefón): všetko bez PINu.`,
              ],
            },
          ],
        },
        {
          id: "opravneni",
          title: "Čo ktoré oprávnenie odomyká",
          blocks: [
            { kind: "list", items: permissionList("sk") },
            {
              kind: "paragraph",
              text: "Všetky záložky v menu zostávajú viditeľné. Zamknutá obrazovka po otvorení ukáže číselník a požiada o PIN.",
            },
          ],
        },
        {
          id: "detail-zarizeni",
          title: "Úprava a premenovanie zariadenia",
          blocks: [
            {
              kind: "list",
              items: [
                `Ťuknite na zariadenie v zozname. Nové zariadenie sa volá podľa výrobcu a modelu, ceruzkou hore ho premenujete (${sk("access.device.rename")}). Nový názov uvidia všetky zariadenia.`,
                `V časti ${sk("access.detail.role.title")} zmeníte rolu, v časti ${sk("access.detail.permissions.title")} jednotlivé oprávnenia. ${skText("access.detail.permissions.description")}`,
                `Zariadenie s upravenými oprávneniami, ktoré nezodpovedajú žiadnej role, má v zozname ${sk("access.preset.custom")}.`,
                "Kým je zámok vypnutý, oprávnenia neplatia a detail ukazuje len rolu.",
              ],
            },
          ],
        },
        {
          id: "kdy-pin",
          title: "Kedy aplikácia chce PIN",
          blocks: [
            {
              kind: "paragraph",
              text: "Obrazovka, ktorú zariadenie nesmie, ukáže číselník. Po zadaní PINu smie zariadenie všetko, kým neotvoríte obrazovku, ktorú mu rola dovoľuje, kým sa 5 minút nikto nedotkne displeja, kým aplikácia neprejde na pozadie, alebo kým neprepnete účet.",
            },
            {
              kind: "paragraph",
              text: "Akcia, napríklad vrátenie peňazí, sa pýta v okne a PIN odomkne len ju. Pár akcií chce PIN vždy, aj na telefóne majiteľa:",
            },
            {
              kind: "list",
              items: [
                "zmena PINu a vypnutie zámku,",
                "odblokovanie a odobratie zariadenia,",
                "každý výber peňazí z bitcoinovej peňaženky.",
              ],
            },
          ],
        },
        {
          id: "zmena-pinu",
          title: "Zmena PINu a vypnutie zámku",
          blocks: [
            {
              kind: "paragraph",
              text: `V ${sk("devices.title")} ťuknite na ${sk("access.list.lock.changePin")}. ${skText("access.changePin.description")}`,
            },
            {
              kind: "paragraph",
              text: `Zmazať PIN nemožno. Keď zámok vypnete, aplikácia PIN odloží a pri ďalšom zapnutí ponúkne ${sk("access.wizard.keepPin")}.`,
            },
          ],
        },
        {
          id: "spatny-pin",
          title: "Nesprávny PIN a zablokované zariadenie",
          blocks: [
            {
              kind: "paragraph",
              text: `Po 5 nesprávnych PINoch za sebou sa na zariadení zadávanie PINu zablokuje, a to bez odpočtu, kým ho niekto neodblokuje. Zariadenie si medzitým drží svoje oprávnenia. Ostatné zariadenia pri ňom ukážu ${sk("access.device.blocked")}.`,
            },
            {
              kind: "paragraph",
              text: `Odblokujete ho z iného zariadenia: v ${sk("devices.title")} ťuknite pri ňom na ${sk("access.device.unblock")} a zadajte PIN. Odblokovanie platí, hneď ako sa zablokované zariadenie zosynchronizuje. Priamo na ňom ho odblokuje obnovovacia fráza cez ${sk("access.pin.forgot")}.`,
            },
          ],
        },
        {
          id: "zapomenuty-pin",
          title: "Zabudnutý PIN",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Ťuknite na ${sk("access.pin.forgot")}. Je pod číselníkom.`,
                },
                {
                  text: `Zadajte 20 slov obnovovacej frázy a ťuknite na ${sk("access.phrase.submit")}.`,
                },
                {
                  text: `Ťuknite na ${sk("access.phrase.setNewPin")} a zvoľte ${sk("access.list.lock.changePin")}. Keď sa aplikácia opýta na súčasný PIN, zvoľte znova ${sk("access.pin.forgot")} a zadajte frázu.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: `${skText("access.phrase.warning")} Bez obnovovacej frázy PIN obnoviť nemožno, preto si ju [zapíšte vopred](zaloha-uctu). Telefón s rolou ${sk("access.role.owner")} ju ukáže aj bez PINu v ${sk("nav.settings")} › ${sk("settings.backup.title")}.`,
            },
          ],
        },
        {
          id: "odebrani",
          title: "Odobratie zariadenia",
          blocks: [
            {
              kind: "paragraph",
              text: `V detaile zariadenia ťuknite na ${sk("access.detail.remove")}. So zapnutým zámkom zadáte PIN. Zariadenie, ktoré držíte, odobrať nemožno. ${skText("access.device.remove.description")}`,
            },
            {
              kind: "note",
              tone: "warning",
              text: "Odobratie nie je zámok na diaľku. Kým sa zariadenie nepripojí k internetu, dáta na ňom zostanú. Keď sa do účtu vráti, začne bez oprávnení.",
            },
          ],
        },
        {
          id: "synchronizace",
          title: "Čo majú zariadenia spoločné",
          blocks: [
            {
              kind: "list",
              items: [
                "Spoločné sú položky, účty, platby, nastavenia podniku, zámok s PINom a zoznam zariadení s ich oprávneniami. Synchronizácia je šifrovaná.",
                "Každé zariadenie má svoj jazyk, vzhľad, tlačiareň a zoznam serverov na synchronizáciu.",
                "Dáta sa ukladajú priamo v zariadení a odošlú sa, hneď ako je internet.",
                "Terminál SwitchioPay beží na telefóne, kde je nainštalovaný. Uzávierku robíte na každom takom telefóne zvlášť.",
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
                  question: `„${skText("accountTransfer.source.qr.expired")}“`,
                  answer: `Kód platí dve minúty. Ťuknite na ${sk("accountTransfer.source.qr.renew")} a naskenujte ho hneď.`,
                },
                {
                  question: `„${skText("accountTransfer.source.failed.network")}“`,
                  answer:
                    "Prenos potrebuje internet na oboch zariadeniach. Bez internetu otvorte účet obnovovacou frázou.",
                },
                {
                  question: `„${skText("accountTransfer.source.failed.codeMismatch")}“`,
                  answer:
                    "Šesťmiestny kód bol trikrát opísaný zle. Začnite znova s novým QR kódom.",
                },
                {
                  question: "Nové zariadenie chce PIN na všetko",
                  answer:
                    "Oprávnenia z roly k nemu prídu synchronizáciou, chvíľu počkajte s otvorenou aplikáciou. Zariadenie obnovené frázou začína bez oprávnení: dajte mu rolu v jeho detaile.",
                },
                {
                  question: `„${skText("access.newPin.mismatch")}“`,
                  answer: "PIN zadajte do oboch polí rovnako.",
                },
                {
                  question: `„${skText("access.phrase.wrong")}“`,
                  answer:
                    "Skontrolujte poradie a preklepy. Fráza iného účtu alebo inej peňaženky PIN neodomkne.",
                },
                {
                  question: `„${skText("access.pin.blocked.title")}“`,
                  answer: `Padlo 5 nesprávnych PINov. Odblokujte ho z iného zariadenia tlačidlom ${sk("access.device.unblock")}, alebo na ňom obnovovacou frázou.`,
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
                  question: "Potrebuje každá obsluha vlastný PIN?",
                  answer:
                    "Nie. PIN je jeden a pozná ho majiteľ. Oprávnenia patria zariadeniu, nie človeku.",
                },
                {
                  question: "Dá sa zámok znova vypnúť?",
                  answer: `Áno, prepínačom ${sk("access.list.lock.switch")}. Aplikácia sa opýta na PIN a potom smie každé zariadenie znova všetko.`,
                },
                {
                  question: "Čo keď telefón s účtom stratím?",
                  answer:
                    "Z iného zariadenia ho odoberte z účtu. Keď iné nemáte, nainštalujte aplikáciu na nový telefón, otvorte účet obnovovacou frázou a stratený telefón odoberte z neho.",
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Several devices, PIN and permissions",
      description:
        "How to add another phone or tablet to your business, lock sensitive actions behind the owner's PIN, and decide what each device may do without it.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                "Several phones and tablets can sell for one business at once. They share the items, bills, payments and settings.",
                `Add another device in ${en("nav.settings")} › ${en("settings.accountAndSync")} › ${en("devices.title")} › ${en("access.devices.add")}: the new device scans a QR code.`,
                `Until you turn on ${en("access.list.lock.switch")}, every device may do everything, refunds and settings included.`,
                "With the lock on, each device gets a role, such as the main till or a waiter's phone. What the role doesn't allow, the owner's PIN unlocks.",
              ],
            },
          ],
        },
        {
          id: "pridani",
          title: "Adding another device",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Install the app on the new device. [Installing the app](instalace) shows how. At first start, choose ${en("onboarding.welcome.restore")} and then ${en("openAccount.transfer.title")}.`,
                },
                {
                  text: `On the device with the account, tap ${en("access.devices.add")}. It is the last row in ${en("nav.settings")} › ${en("settings.accountAndSync")} › ${en("devices.title")}.`,
                },
                {
                  text: `Choose what the new device is for. The app asks only while the PIN lock is on and starts on ${en("access.role.waiter")}. Below the choice it lists what the device may do without the PIN.`,
                  shot: {
                    name: "add-device",
                    alt: "Choosing the new device's role",
                  },
                },
                {
                  text: `Tap ${en("accountTransfer.source.start")} and scan it with the new device. ${enText("accountTransfer.source.qr.reassurance")}`,
                },
                {
                  text: `Type the code from the new device. The new device shows a 6-digit code; type it on the old one and tap ${en("accountTransfer.source.code.confirm")}. The new device then loads the account's data.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: enText("accountTransfer.source.warning.description"),
            },
            {
              kind: "paragraph",
              text: "The transfer needs internet on both devices. Without the device that has the account, open the account with the recovery phrase as [Account backup and moving to a new phone](zaloha-uctu) describes. A device restored from the phrase starts with no permissions; give it a role in its detail.",
            },
          ],
        },
        {
          id: "zamek",
          title: "Turning on the PIN lock",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Turn on ${en("access.list.lock.switch")}. The switch is in ${en("nav.settings")} › ${en("devices.title")}, under the list of devices.`,
                },
                {
                  text: `Choose the owner PIN. Use ${enText("access.wizard.pin.hint")} Type it twice and tap ${en("access.wizard.next")}.`,
                },
                {
                  text: `Give each device a role. Devices without permissions start as ${en("access.role.waiter")}, the one you are holding too. Give your own phone the ${en("access.role.owner")} role.`,
                },
                {
                  text: `Tap ${en("access.wizard.turnOn")}. The other devices lock as soon as they sync.`,
                  shot: {
                    name: "devices",
                    alt: "The list of devices with their roles and the PIN lock on",
                  },
                },
              ],
            },
            {
              kind: "note",
              tone: "tip",
              text: enText("access.wizard.roles.missing"),
            },
            {
              kind: "note",
              tone: "warning",
              text: `${enText("access.list.lock.footer.on")} There is one PIN for the whole business and only the owner knows it. Staff work without the PIN, within their device's role.`,
            },
          ],
        },
        {
          id: "role",
          title: "Device roles",
          blocks: [
            {
              kind: "paragraph",
              text: "A role says what a device may do without the PIN. It is a preset: the device gets its permissions, and you can then change them one by one.",
            },
            {
              kind: "list",
              items: [
                `${en("access.role.counter")} (${enText("access.role.counter.description").toLowerCase()}): sell, history, discard, refunds and confirm payments.`,
                `${en("access.role.waiter")} (${enText("access.role.waiter.description").toLowerCase()}): sell, history and discard.`,
                `${en("access.role.customerDisplay")} (${enText("access.role.customerDisplay.description").toLowerCase()}): nothing. The role doesn't turn on a customer screen yet; with the lock on, the device only shows the PIN pad.`,
                `${en("access.role.owner")} (your own phone): everything without the PIN.`,
              ],
            },
          ],
        },
        {
          id: "opravneni",
          title: "What each permission unlocks",
          blocks: [
            { kind: "list", items: permissionList("en") },
            {
              kind: "paragraph",
              text: "Every tab in the menu stays visible. A locked screen shows the PIN pad when opened.",
            },
          ],
        },
        {
          id: "detail-zarizeni",
          title: "Changing and renaming a device",
          blocks: [
            {
              kind: "list",
              items: [
                `Tap a device in the list. A new device is named after its maker and model; the pencil at the top renames it (${en("access.device.rename")}). Every device sees the new name.`,
                `${en("access.detail.role.title")} changes the role, ${en("access.detail.permissions.title")} single permissions. ${enText("access.detail.permissions.description")}`,
                `A device whose permissions match no role is listed as ${en("access.preset.custom")}.`,
                "While the lock is off, permissions don't apply and the detail shows only the role.",
              ],
            },
          ],
        },
        {
          id: "kdy-pin",
          title: "When the app asks for the PIN",
          blocks: [
            {
              kind: "paragraph",
              text: "A screen the device may not open shows the PIN pad. After the PIN the device may do everything until you open a screen its role allows, nobody touches the screen for 5 minutes, the app goes to the background, or you switch accounts.",
            },
            {
              kind: "paragraph",
              text: "An action, such as a refund, asks in a pop-up and the PIN unlocks that action only. A few actions always ask, even on the owner's phone:",
            },
            {
              kind: "list",
              items: [
                "changing the PIN and turning the lock off,",
                "unblocking and removing a device,",
                "every withdrawal from the Bitcoin wallet.",
              ],
            },
          ],
        },
        {
          id: "zmena-pinu",
          title: "Changing the PIN and turning the lock off",
          blocks: [
            {
              kind: "paragraph",
              text: `In ${en("devices.title")} tap ${en("access.list.lock.changePin")}. ${enText("access.changePin.description")}`,
            },
            {
              kind: "paragraph",
              text: `The PIN can't be deleted. Turning the lock off puts it aside, and turning it on again offers ${en("access.wizard.keepPin")}.`,
            },
          ],
        },
        {
          id: "spatny-pin",
          title: "Wrong PINs and a blocked device",
          blocks: [
            {
              kind: "paragraph",
              text: `After 5 wrong PINs in a row, PIN entry on that device is blocked, with no countdown, until someone unblocks it. Meanwhile the device keeps its permissions. Other devices mark it ${en("access.device.blocked")}.`,
            },
            {
              kind: "paragraph",
              text: `Unblock it from another device: in ${en("devices.title")} tap ${en("access.device.unblock")} next to it and type the PIN. The unblock applies once the blocked device syncs. On the device itself, the recovery phrase unblocks it through ${en("access.pin.forgot")}.`,
            },
          ],
        },
        {
          id: "zapomenuty-pin",
          title: "Forgotten PIN",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Tap ${en("access.pin.forgot")}. It is under the PIN pad.`,
                },
                {
                  text: `Type the 20 words of the recovery phrase and tap ${en("access.phrase.submit")}.`,
                },
                {
                  text: `Tap ${en("access.phrase.setNewPin")} and choose ${en("access.list.lock.changePin")}. When the app asks for the current PIN, choose ${en("access.pin.forgot")} again and type the phrase.`,
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: `${enText("access.phrase.warning")} Without the recovery phrase the PIN can't be reset, so [write it down beforehand](zaloha-uctu). A phone with the ${en("access.role.owner")} role shows it without the PIN in ${en("nav.settings")} › ${en("settings.backup.title")}.`,
            },
          ],
        },
        {
          id: "odebrani",
          title: "Removing a device",
          blocks: [
            {
              kind: "paragraph",
              text: `In the device's detail tap ${en("access.detail.remove")}. With the lock on, you type the PIN. The device you are holding can't be removed. ${enText("access.device.remove.description")}`,
            },
            {
              kind: "note",
              tone: "warning",
              text: "Removing is not a remote lock. Until the device goes online, the data stays on it. If it rejoins the account, it starts with no permissions.",
            },
          ],
        },
        {
          id: "synchronizace",
          title: "What the devices share",
          blocks: [
            {
              kind: "list",
              items: [
                "They share the items, bills, payments, the business's settings, the PIN lock and the list of devices with their permissions. Sync is encrypted.",
                "Each device keeps its own language, theme, printer and list of sync servers.",
                "Data is saved on the device itself and sent once there is internet.",
                "The SwitchioPay terminal runs on the phone it is installed on. Each such phone does its own closure.",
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
                  question: `“${enText("accountTransfer.source.qr.expired")}”`,
                  answer: `The code is valid for two minutes. Tap ${en("accountTransfer.source.qr.renew")} and scan it right away.`,
                },
                {
                  question: `“${enText("accountTransfer.source.failed.network")}”`,
                  answer:
                    "The transfer needs internet on both devices. Without internet, open the account with the recovery phrase.",
                },
                {
                  question: `“${enText("accountTransfer.source.failed.codeMismatch")}”`,
                  answer:
                    "The 6-digit code was typed wrong three times. Start again with a new QR code.",
                },
                {
                  question: "The new device asks for the PIN everywhere",
                  answer:
                    "The role's permissions reach it by sync; wait a moment with the app open. A device restored from the phrase starts with no permissions: give it a role in its detail.",
                },
                {
                  question: `“${enText("access.newPin.mismatch")}”`,
                  answer: "Type the same PIN into both fields.",
                },
                {
                  question: `“${enText("access.phrase.wrong")}”`,
                  answer:
                    "Check the order and for typos. Another account's or another wallet's phrase doesn't unlock the PIN.",
                },
                {
                  question: `“${enText("access.pin.blocked.title")}”`,
                  answer: `Five wrong PINs were entered. Unblock it from another device with ${en("access.device.unblock")}, or on the device with the recovery phrase.`,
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
                  question: "Does every member of staff need their own PIN?",
                  answer:
                    "No. There is one PIN and the owner knows it. Permissions belong to the device, not to a person.",
                },
                {
                  question: "Can the lock be turned off again?",
                  answer: `Yes, with ${en("access.list.lock.switch")}. The app asks for the PIN, and then every device may do everything again.`,
                },
                {
                  question: "What if I lose the phone with the account?",
                  answer:
                    "Remove it from the account on another device. If you have no other, install the app on a new phone, open the account with the recovery phrase and remove the lost phone from there.",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
