import type { enOnboarding } from "../en/onboarding.ts"

export const csOnboarding = {
  "accountRestore.action.addRelay": "Přidat synchronizační server",
  "accountRestore.action.otherPhrase": "Použít jinou obnovovací frázi",
  "accountRestore.action.retry": "Zkusit znovu",
  "accountRestore.action.setupNew": "Nastavit tento účet jako nový",
  "accountRestore.description":
    "Čekáme na synchronizaci dat účtu. Obvykle to trvá pár sekund.",
  "accountRestore.empty.description":
    "Všechny synchronizační servery dokončily synchronizaci, ale žádný z nich nemá data pro tuto obnovovací frázi. Data mohou být na serveru, který v seznamu není, nebo fráze patří k jinému účtu.",
  "accountRestore.empty.title": "Data účtu nenalezena",
  "accountRestore.failed.description":
    "S některými synchronizačními servery se nepodařilo synchronizovat, takže data účtu mohou existovat, jen zatím nedorazila. Zkontrolujte seznam a zkuste to znovu.",
  "accountRestore.failed.offline":
    "Zařízení je offline. Připojte se k internetu a zkuste to znovu.",
  "accountRestore.failed.title": "Účet se nepodařilo synchronizovat",
  "accountRestore.relays.title": "Synchronizační servery",
  "accountRestore.setupNew.confirm.cancel": "Zpět",
  "accountRestore.setupNew.confirm.confirm": "Nastavit jako nový",
  "accountRestore.setupNew.confirm.description":
    "Nedostupné synchronizační servery mohou data tohoto účtu stále mít. Pokud se později synchronizují, nastavení, které zvolíte teď, je přepíše.",
  "accountRestore.setupNew.confirm.title": "Nastavit bez dat účtu?",
  "accountRestore.syncing": "Synchronizace dat účtu…",
  "accountRestore.title": "Obnovování účtu",
  "accountTransfer.cancel": "Zrušit",
  "accountTransfer.close": "Zavřít",
  "accountTransfer.done": "Hotovo",
  "accountTransfer.source.code.confirm": "Potvrdit a přenést",
  "accountTransfer.source.code.connected": "Připojilo se zařízení.",
  "accountTransfer.source.code.instructions":
    "Opište šestimístný kód, který teď vidíte na novém zařízení.",
  "accountTransfer.source.code.label": "Kód z nového zařízení",
  "accountTransfer.source.code.mismatch":
    "Kód nesouhlasí. Zkontrolujte ho a zkuste to znovu. Zbývající pokusy: {count}.",
  "accountTransfer.source.code.warning":
    "Opisujte ho jen z displeje zařízení, které držíte v ruce. Pokud vám kód někdo diktuje, přenos zrušte.",
  "accountTransfer.source.done.acked":
    "Nové zařízení účet přijalo. Dokončete přenos na novém zařízení. Na tomto zařízení se nic nemění.",
  "accountTransfer.source.done.sent":
    "Odesláno. Dokončete přenos na novém zařízení.",
  "accountTransfer.source.done.title": "Účet odeslán",
  "accountTransfer.source.failed.cancelled":
    "Přenos byl zrušen na novém zařízení.",
  "accountTransfer.source.failed.codeMismatch": "Kód třikrát nesouhlasil.",
  "accountTransfer.source.failed.conflict":
    "Na kód odpovědělo víc zařízení, a proto byl přenos z bezpečnostních důvodů zastaven. Pokud to druhé nebylo vaše, mohl někdo vidět vaši obrazovku.",
  "accountTransfer.source.failed.network":
    "Nepodařilo se spojit s přenosovým serverem. Zkontrolujte připojení k internetu.",
  "accountTransfer.source.failed.nothingSent": "Nic nebylo odesláno.",
  "accountTransfer.source.failed.timeout":
    "Nové zařízení nestihlo přenos dokončit.",
  "accountTransfer.source.failed.title": "Přenos zastaven",
  "accountTransfer.source.permissions":
    "Nové zařízení začne bez oprávnění. Nastavte mu je v Nastavení → Zařízení, jakmile se tam objeví.",
  "accountTransfer.source.qr.expired": "Platnost kódu vypršela.",
  "accountTransfer.source.qr.instructions":
    "Na novém zařízení otevřete {appName}, zvolte „Přenést z jiného zařízení“ a naskenujte tento kód.",
  "accountTransfer.source.qr.label": "QR kód pro nové zařízení",
  "accountTransfer.source.qr.reassurance":
    "Kód platí dvě minuty a jen pro jedno zařízení.",
  "accountTransfer.source.qr.renew": "Vytvořit nový kód",
  "accountTransfer.source.qr.validFor": "Platí ještě {time}",
  "accountTransfer.source.qr.waiting": "Čekám na nové zařízení…",
  "accountTransfer.source.sending": "Odesílám účet…",
  "accountTransfer.source.start": "Zobrazit QR kód",
  "accountTransfer.source.startAgain": "Začít znovu",
  "accountTransfer.source.step.code": "Kód z nového zařízení opíšete sem.",
  "accountTransfer.source.step.scan": "Novým zařízením naskenujete QR kód.",
  "accountTransfer.source.step.transfer": "Účet se šifrovaně přenese.",
  "accountTransfer.source.title": "Přidat zařízení",
  "accountTransfer.source.warning.description":
    "Nové zařízení získá plný přístup k účtu včetně peněz v bitcoinové peněžence. Pokračujte jen se zařízením, které máte u sebe. Podpora {appNameGen} vás o to nikdy nežádá.",
  "accountTransfer.source.warning.title": "Plný přístup k účtu",
  "accountTransfer.target.added":
    "Účet „{name}“ byl přidán do tohoto zařízení a je nyní aktivní. Načítám data…",
  "accountTransfer.target.alreadyAdded":
    "Tento účet už na zařízení byl; nyní je aktivní.",
  "accountTransfer.target.code.instructions":
    "Opište tento kód na původním zařízení.",
  "accountTransfer.target.code.waiting": "Čekám na potvrzení…",
  "accountTransfer.target.code.warning":
    "Kód potvrzuje, že se účet přenáší právě do tohoto zařízení. Nikomu ho nesdělujte.",
  "accountTransfer.target.confirm.cancel": "Zrušit",
  "accountTransfer.target.confirm.confirm": "Přidat a přepnout",
  "accountTransfer.target.confirm.description":
    "Přidat účet „{name}“ do tohoto zařízení a přepnout na něj? Přijaté platby pak půjdou na tento účet.",
  "accountTransfer.target.confirm.title": "Přidat účet „{name}“?",
  "accountTransfer.target.connecting": "Připojuji se k původnímu zařízení…",
  "accountTransfer.target.description":
    "Naskenujte QR kód na zařízení, kde už {appName} používáte.",
  "accountTransfer.target.error.InvalidPaykyUri":
    "Kód je poškozený. Vytvořte nový.",
  "accountTransfer.target.error.NotPaykyUri": "Tohle není kód {appNameGen}.",
  "accountTransfer.target.error.UnknownPaykyUriType":
    "Tento kód {appNameGen} slouží k něčemu jinému, nebo je z novější verze. Aktualizujte aplikaci.",
  "accountTransfer.target.error.UnsupportedPaykyUriVersion":
    "Kód vytvořila novější verze {appNameGen}. Aktualizujte aplikaci.",
  "accountTransfer.target.error.WrongPaykyUriType":
    "Tento kód {appNameGen} slouží k něčemu jinému.",
  "accountTransfer.target.failed.cancelled":
    "Přenos byl zrušen na původním zařízení.",
  "accountTransfer.target.failed.codeMismatch":
    "Kód byl na původním zařízení třikrát opsán špatně.",
  "accountTransfer.target.failed.conflict":
    "Na kód odpovědělo víc zařízení, a proto byl přenos z bezpečnostních důvodů zastaven.",
  "accountTransfer.target.failed.invalid":
    "Původní zařízení poslalo data, která tu nelze použít. Nic nebylo přidáno.",
  "accountTransfer.target.failed.network":
    "Nepodařilo se spojit s přenosovým serverem. Zkontrolujte připojení k internetu.",
  "accountTransfer.target.failed.timeout":
    "Původní zařízení nestihlo přenos dokončit.",
  "accountTransfer.target.failed.title": "Přenos zastaven",
  "accountTransfer.target.fallback":
    "Nejde to naskenovat? Obnovte účet obnovovací frází.",
  "accountTransfer.target.instructions":
    "Na zařízení, kde účet máte, otevřete Nastavení → Zařízení → Přidat zařízení a naskenujte zobrazený QR kód.",
  "accountTransfer.target.scanAgain": "Skenovat znovu",
  "accountTransfer.target.title": "Přenést z jiného zařízení",
  "accountTransfer.target.warning.description":
    "Skenujte jen kód z vlastního zařízení, které máte právě před sebou. Kód od někoho jiného by sem přidal jeho účet a přijaté platby by šly jemu.",
  "accountTransfer.target.warning.title": "Jen vlastní zařízení",
  "installGuide.account.description":
    "Ten z prohlížeče se do ní sám nepřenese.",
  "installGuide.account.title": "Účet si založte až v aplikaci z plochy",
  "installGuide.android.action": "Stáhnout z Google Play",
  "installGuide.android.description":
    "Na Androidu si aplikaci stáhněte z Google Play. Aktualizuje se pak sama.",
  "installGuide.continue": "Pokračovat v prohlížeči",
  "installGuide.copyLink": "Zkopírovat odkaz",
  "installGuide.dock.account.title": "Účet si založte až v aplikaci z Docku",
  "installGuide.dock.description":
    "V horní liště otevřete Soubor a vyberte Přidat do Docku. {appName} pak běží ve vlastním okně.",
  "installGuide.dock.title": "Přidejte si {appName} do Docku",
  "installGuide.inApp.description":
    "Odkaz se otevřel uvnitř jiné aplikace a odtud ho na plochu přidat nejde. V Safari vás průvodce povede dál.",
  "installGuide.inApp.help":
    "Nic se neotevřelo? Zkopírujte odkaz a vložte ho do Safari.",
  "installGuide.inApp.open": "Otevřít v Safari",
  "installGuide.inApp.title": "Otevřete {appName} v Safari",
  "installGuide.installed.description":
    "Odteď ho otevírejte ikonou mezi aplikacemi.",
  "installGuide.installed.title": "{appName} je nainstalované",
  "installGuide.intro":
    "{appName} není v App Storu, na iPhone se instaluje rovnou z prohlížeče. Chová se pak jako každá jiná aplikace.",
  "installGuide.pointer": "Začněte tady",
  "installGuide.prompt.action": "Nainstalovat",
  "installGuide.prompt.description":
    "Prohlížeč se jednou zeptá a {appName} se otevře ve vlastním okně.",
  "installGuide.prompt.manual":
    "Klikněte na ikonu instalace v adresním řádku, nebo v nabídce prohlížeče zvolte Nainstalovat.",
  "installGuide.prompt.title": "Nainstalujte si {appName}",
  "installGuide.step.add.description": "Nevidíte ji? Posuňte seznam dolů.",
  "installGuide.step.add.title": "Vyberte Přidat na plochu",
  "installGuide.step.confirm.description":
    "{appName} pak otevírejte ikonou na ploše.",
  "installGuide.step.confirm.title": "Potvrďte Přidat",
  "installGuide.step.menu.description": "a v nabídce na Sdílet.",
  "installGuide.step.menu.title": "Klepněte na tři tečky vpravo dole",
  "installGuide.step.share.description": "Čtvereček se šipkou nahoru.",
  "installGuide.step.shareBottom.title": "Klepněte na Sdílet dole uprostřed",
  "installGuide.step.shareMenu.title":
    "V nabídce prohlížeče klepněte na Sdílet",
  "installGuide.step.shareTop.title": "Klepněte na Sdílet vpravo nahoře",
  "installGuide.title": "Přidejte si {appName} na plochu",
  "installGuide.unsupported.description":
    "Tento prohlížeč aplikace instalovat neumí. Otevřete odkaz v Chrome nebo Edge, na Macu v Safari.",
  "onboarding.accountChoice.description":
    "Založte nový účet nebo otevřete ten, který už používáte.",
  "accountChoice.new.description":
    "Vygenerujte novou obnovovací frázi a začněte s prázdným účtem.",
  "accountChoice.new.title": "Založit nový účet",
  "onboarding.back": "Zpět",
  "onboarding.alreadyOnboarded": "Tento účet už je nastavený.",
  "onboarding.cancelSetup": "Zrušit vytváření účtu",
  "onboarding.cancelSetup.confirm.cancel": "Pokračovat v nastavení",
  "onboarding.cancelSetup.confirm.confirm": "Zrušit vytváření účtu",
  "onboarding.cancelSetup.confirm.description":
    "Tento nový účet bude zahozen a přepnete se zpět na {name}.",
  "onboarding.cancelSetup.confirm.title": "Zrušit vytváření účtu?",
  "onboarding.businessName.placeholder": "Kavárna U Lípy",
  "onboarding.businessName.label": "Název podniku (volitelné)",
  "onboarding.businessName.description":
    "Veřejný název vašeho profilu, který se bude zobrazovat jako příjemce bankovních plateb.",
  "onboarding.businessName.publishFailed.title":
    "Název se nepodařilo zveřejnit",
  "onboarding.businessName.publishFailed.description":
    "Formulář zůstal vyplněný. Zkuste to znovu, nebo pokračujte a název zveřejněte později v nastavení profilu.",
  "onboarding.businessName.retry": "Zkusit znovu",
  "onboarding.businessName.continueWithoutPublishing":
    "Pokračovat bez zveřejnění názvu",
  "onboarding.finish": "Začít používat {appName}",
  "onboarding.language.title": "Výběr jazyka",
  "onboarding.payments.description": "Vše můžete kdykoliv změnit v nastavení.",
  "onboarding.payments.iban.description":
    "Zadejte číslo účtu nebo IBAN pro příjem plateb pomocí QR kódu.",
  "onboarding.payments.iban.title": "Bankovní účet (volitelné)",
  "onboarding.payments.title": "Nastavení podniku",
  "onboarding.restore.action": "Obnovit účet",
  "onboarding.restore.counter": "{count}/{total} slov",
  "onboarding.restore.description": "Zadejte 20 slov z {appNameGen}",
  "onboarding.restore.fill": "Vyplnit ze správce hesel",
  "onboarding.restore.fillFailed":
    "Ve správci hesel jsme slova nenašli. Pokud v něm jsou, zkopírujte je a vložte ze schránky.",
  "onboarding.restore.paste": "Vložit ze schránky",
  "onboarding.restore.pasteFailed":
    "Schránku se nepodařilo přečíst. Vložte frázi přímo do prvního políčka.",
  "onboarding.restore.showWords": "Zobrazit slova",
  "onboarding.restore.subtitle":
    "Fráze z Nastavení → Záloha. Seed z jiné peněženky (Spark, Trezor, 12 nebo 24 slov) tady nefunguje.",
  "onboarding.restore.suggestions": "Návrhy slov",
  "onboarding.restore.unknownWords": "Neznámé slovo: {words}",
  "onboarding.restore.wordLabel": "Slovo {index}",
  "onboarding.setup.account.label": "Číslo účtu",
  "onboarding.setup.account.placeholder": "2000145399/0800",
  "onboarding.setup.name.hint": "Zákazník ho uvidí jako jméno příjemce platby.",
  "onboarding.setup.name.label": "Název podniku",
  "onboarding.setup.title": "Založit podnik",
  "onboarding.continue": "Pokračovat",
  "onboarding.selling.description": "Později to změníte v Nastavení.",
  "onboarding.selling.numpad.description": "Zadáte, kolik zákazník platí.",
  "onboarding.selling.numpad.title": "Částka",
  "onboarding.selling.pos.description": "Přidáváte položky na účet.",
  "onboarding.selling.pos.title": "Účty",
  "onboarding.selling.tips.description": "Zákazník ho může přidat při placení.",
  "onboarding.selling.tips.label": "Spropitné",
  "onboarding.selling.title": "Jak prodáváte?",
  "onboarding.starterPack.addCount": "Položky k přidání: {count}",
  "onboarding.starterPack.description":
    "Zadejte ceny produktů, které prodáváte. Produkty bez ceny přeskočíme. Později vše můžete upravit.",
  "onboarding.starterPack.empty": "Začít bez položek",
  "onboarding.starterPack.title": "Začněte s nabídkou",
  "onboarding.starterPack.unavailable":
    "Vybraná nabídka už není k dispozici. Vyberte jinou, nebo začněte bez položek.",
  "onboarding.title": "{appName} vás vítá",
  "onboarding.welcome.new": "Nový podnik",
  "onboarding.welcome.restore": "Už mám účet",
  "onboarding.welcome.tagline": "Platby QR kódem, kartou i bitcoinem.",
  "accountFromPayky.title": "Přenést z {sourceApp}",
  "accountFromPayky.description":
    "Převezměte účet z aplikace {sourceApp} na tomto telefonu.",
  "accountFromPayky.intro":
    "Otevře se aplikace {sourceApp} a ukáže, která aplikace o účet žádá. Zkontrolujte kód, schvalte žádost a vrátíte se sem i s účtem.",
  "accountFromPayky.open": "Otevřít {sourceApp}",
  "accountFromPayky.waiting":
    "Zkontrolujte, že {sourceApp} ukazuje stejný kód:",
  "accountFromPayky.waiting.hint":
    "Žádost v aplikaci {sourceApp} schvalte, jen když se kódy shodují.",
  "accountFromPayky.waitingForAnswer":
    "Čekám na odpověď z aplikace {sourceApp}…",
  "accountFromPayky.adding": "Přidávám účet…",
  "accountFromPayky.retry": "Zkusit znovu",
  "accountFromPayky.failed.title": "Účet nepřišel",
  "accountFromPayky.failed.rejected":
    "Žádost byla v aplikaci {sourceApp} odmítnuta.",
  "accountFromPayky.failed.busy":
    "Aplikace {sourceApp} dostala ve stejnou chvíli jinou žádost, a proto byly zastaveny obě. Zkuste to znovu.",
  "accountFromPayky.failed.expired":
    "Žádosti v aplikaci {sourceApp} vypršela platnost. Zkuste to znovu.",
  "accountFromPayky.failed.noAccount":
    "Aplikace {sourceApp} nemá nastavený účet, který by mohla předat.",
  "accountFromPayky.failed.demo":
    "Aplikace {sourceApp} má otevřený ukázkový účet, který přenést nejde.",
  "accountFromPayky.failed.notInstalled":
    "Aplikace {sourceApp} už na tomto telefonu není.",
  "accountFromPayky.failed.cancelled": "Přenos byl zrušen.",
  "accountFromPayky.failed.invalid":
    "Aplikace {sourceApp} poslala odpověď, kterou tu nelze použít. Nic nebylo přidáno.",
  "accountFromPayky.failed.unsupportedVersion":
    "Tato verze aplikace {sourceApp} žádosti nerozumí. Aktualizujte obě aplikace.",
  "openAccount.title": "Otevřít existující účet",
  "openAccount.description": "Vyberte, kde účet teď máte.",
  "openAccount.fromPayky.title": "Z aplikace {sourceApp} v tomto telefonu",
  "openAccount.fromPayky.description": "Bez opisování, stačí schválit.",
  "openAccount.transfer.title": "Z jiného zařízení",
  "openAccount.transfer.description": "Naskenujete QR kód a opíšete kód.",
  "openAccount.phrase.title": "Obnovovací fráze",
  "openAccount.phrase.description": "Když nemáte po ruce jiné zařízení.",
  "accountChoice.existing.title": "Už mám účet",
  "accountChoice.existing.description":
    "Otevřete ho z jiného zařízení nebo pomocí 20 slov.",
  "accountChoice.existing.descriptionWithPayky":
    "Otevřete ho z aplikace {sourceApp}, z jiného zařízení nebo pomocí 20 slov.",
  "accountTransfer.source.permissions.title": "Co smí nové zařízení bez PINu",
  "accountTransfer.source.permissions.description":
    "Na všechno ostatní se zeptá na PIN. Změnit to můžete později v Nastavení → Zařízení.",
  "accountTransfer.source.permissions.saved":
    "Bez PINu smí to, co jste vybrali.",
} satisfies Record<keyof typeof enOnboarding, string>
