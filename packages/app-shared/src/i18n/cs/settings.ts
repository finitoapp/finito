import type { enSettings } from "../en/settings.ts"

export const csSettings = {
  "settings.about.app.title": "{appName}",
  "settings.about.description": "Verze, podmínky a kontakt",
  "settings.about.github.description": "Zapojte se do vývoje aplikace",
  "settings.about.github.title": "Zdrojový kód na GitHubu",
  "settings.about.privacy.body":
    "{appName} - ZÁSADY OCHRANY SOUKROMÍ\n\n1. SBĚR DAT\n{appName} neprodává osobní údaje a je navrženo tak, aby aplikační data zůstávala lokálně ve vašem zařízení. Aplikace ukládá nastavení terminálu, katalogová data, záznamy plateb a související provozní data lokálně a synchronizuje aplikační data přes Evolu.\n\n2. PLATEBNÍ DATA\nPlatební a terminálová data mohou obsahovat částky, časové údaje, názvy položek, stav platby, informace o Spark peněžence, identifikátory zařízení a další záznamy potřebné pro provoz bitcoinového platebního terminálu. Chraňte své zařízení, přihlašovací údaje, zálohy a přístupová data k peněžence, zejména obnovovací frázi.\n\n3. SÍŤOVÁ KOMUNIKACE\nAplikace může komunikovat s:\n- infrastrukturou Evolu pro synchronizaci lokálních-first aplikačních dat\n- Spark operátory a poskytovateli služeb Spark pro provoz Spark peněženky a odesílání či přijímání bitcoinových plateb\n- Lightning nebo peněženkovými službami používanými k vytvoření nebo vypořádání plateb\n- cenovými nebo kurzovými API, pokud je zapnutý fiat přepočet\n- Open Food Facts a Open Beauty Facts pro dohledání naskenovaných čárových kódů, pokud je zapnuté dohledání produktů\n- Server {appNameGen} a jeho poskytovatele AI pro odpovědi AI asistenta, pokud je zapnutý: vaše dotazy, odpovědi asistenta a, pokud to povolíte, účty a platby, které asistent čte\n- vaší bankou (Fio banka nebo MONETA Money Bank) pro kontrolu příchozích plateb, pokud je nastavené párování plateb: přístupový token k bance a dotazy na pohyby na účtu\n- serverem {appNameGen} v EU (Frankfurt) jako proxy pro připojené služby, pokud ji na zařízení povolíte: webová verze přes něj posílá požadavky na Fio banku a MONETA Money Bank, takže vidí přístupový token k bance a odpovědi banky (IBAN a pohyby na účtu včetně částek, protiúčtů, jmen plátců, symbolů a zpráv pro příjemce). Nic z toho neukládá, jen to přepošle. Mobilní aplikace volá banky napřímo\n\nTyto služby mohou mít vlastní zásady ochrany soukromí, logy a pravidla uchovávání dat.\n\n4. ANALYTIKA A HLÁŠENÍ CHYB\n{appName} nepoužívá analytické ani sledovací služby. K dispozici je volitelné hlášení chyb přes Sentry, které pomáhá diagnostikovat pády a chyby aplikace. Je ve výchozím stavu vypnuté a aktivuje se jen tehdy, když ho zapnete v Nastavení > O aplikaci > Data a soukromí. Po zapnutí mohou hlášení chyb obsahovat informace o zařízení a aplikaci a chybové zprávy a stack trace; obnovovací fráze a čísla bankovních účtů jsou před odesláním automaticky redigovány.\n\n5. SÍŤ SPARK\nPlatby přes Spark peněženku zpracovávají Spark operátoři a poskytovatelé služeb Spark, kteří mohou vidět částky transakcí, časování, identifikátory peněženky a související metadata.\n\n6. ZÁLOHY A SYNCHRONIZACE\nPokud jsou zapnuté synchronizační nebo zálohovací funkce, mohou být aplikační data přenášena do synchronizační infrastruktury. Se synchronizovanými daty zacházejte jako s provozními obchodními daty a chraňte každé zařízení, které k nim má přístup.\n\n7. SMAZÁNÍ DAT\n{appName} nemá serverový uživatelský účet, ve kterém by provozovatel mohl vaše data vidět nebo je za vás smazat. Data patří účtu, který žije ve vašich zařízeních a je svázaný s jeho obnovovací frází.\n- Data v zařízení smažete odebráním účtu v Nastavení > Účet aplikace, nebo smazáním dat aplikace a jejím odinstalováním (v prohlížeči smazáním dat webu). Udělejte to na každém zařízení, které účet má.\n- Synchronizovaná data jsou uložena zašifrovaně na synchronizačních relayích Evolu, které je nemohou přečíst. Mohou tam zůstat i po smazání účtu, ale bez obnovovací fráze je nikdo nerozšifruje: jakmile účet smažete ze všech zařízení a frázi zničíte, nepřečte je už nikdo.\n- Hlášení chyb, která jste se rozhodli odeslat, uchovává Sentry po dobu svého uchovávání a poté je smaže.\n- Platby už provedené v sítích Bitcoin, Lightning nebo Spark a data už odeslaná dalším službám třetích stran uvedeným výše nemůže {appName} ani jeho provozovatel smazat.\nSmazaný účet nejde bez jeho obnovovací fráze obnovit.\n\n8. KONTAKT\nS dotazy k soukromí nebo k vašim datům nám napište přes kontaktní formulář na {websiteUrl}#contact.\n\nPoslední aktualizace: listopad 2026",
  "settings.about.privacy.description":
    "Data aplikace se ukládají lokálně a synchronizují přes Evolu.",
  "settings.about.privacy.heading": "Zásady ochrany soukromí {appNameGen}",
  "settings.about.privacy.summary":
    "Přizpůsobeno pro lokální-first bitcoinový platební terminál.",
  "settings.about.privacy.title": "Data a soukromí",
  "settings.about.terms.body":
    '{appName} - PODMÍNKY POUŽÍVÁNÍ\n\n1. PŘIJETÍ\nPoužíváním této aplikace platebního terminálu souhlasíte s těmito podmínkami.\n\n2. POVAHA SLUŽBY\n{appName} je lokální-first bitcoinový platební terminál využívající protokol Spark pro bitcoinové a Lightning platby a související platební infrastrukturu. Odpovídáte za konfiguraci aplikace, výběr služeb i za nakládání s přijatými prostředky.\n\n3. PŘÍSTUP A OBNOVA\nChraňte své zařízení, přihlašovací údaje, zálohy a veškerá přístupová data k peněžence, zejména obnovovací frázi. {appName} nemůže obnovit ztracené přihlašovací údaje, ztracenou obnovovací frázi ani prostředky odeslané na nesprávné cíle.\n\n4. BEZ ZÁRUKY\nSoftware je poskytován "tak, jak je", bez jakékoli záruky. Používáte jej na vlastní riziko.\n\n5. OMEZENÍ ODPOVĚDNOSTI\nNeodpovídáme za ztrátu prostředků, přerušení podnikání, selhání platby, chyby v softwaru, chybu uživatele ani selhání sítě nebo služby třetí strany.\n\n6. SPARK PENĚŽENKA\nSpark peněženka je nekustodiální: její klíče se odvozují ve vašem zařízení z vaší obnovovací fráze. Převody závisí na Spark operátorech a poskytovatelích služeb Spark, kteří mohou selhat, být nedostupní nebo změnit své podmínky. Držte jen zůstatky, o které jste připraveni přijít.\n\n7. SOUKROMÍ\n{appName} je navrženo tak, aby ukládalo aplikační data lokálně a synchronizovalo je přes Evolu. Platby však mohou být zpracovávány přes síť Spark, Lightning služby nebo jinou infrastrukturu třetích stran, které mohou mít vlastní zásady ochrany soukromí a logy.\n\n8. AKTUALIZACE\nTyto podmínky mohou být aktualizovány. Další používání {appNameGen} znamená přijetí aktualizovaných podmínek.\n\nPoslední aktualizace: říjen 2026',
  "settings.about.terms.description":
    "Přečtěte si podmínky platné pro používání {appNameGen}.",
  "settings.about.terms.heading": "Podmínky používání {appNameGen}",
  "settings.about.terms.summary":
    "Přizpůsobeno pro lokální-first bitcoinový platební terminál.",
  "settings.about.terms.title": "Podmínky používání",
  "settings.about.title": "O aplikaci",
  "settings.accountAndSync": "Účet a synchronizace",
  "settings.accounts.add.title": "Přidat účet",
  "settings.accounts.list.active": "Aktivní",
  "settings.accounts.list.remove": "Odebrat",
  "settings.accounts.list.switch": "Přepnout",
  "settings.accounts.nav.description": "Účty na tomto zařízení",
  "settings.accounts.nav.title": "Účty",
  "settings.accounts.remove.confirm.cancel": "Ponechat účet",
  "settings.accounts.remove.confirm.confirm": "Odebrat účet",
  "settings.accounts.remove.confirm.description":
    "Zařízení tento účet zapomene a smaže jeho data. Změny, které z něj ještě neodešly, se už neodešlou. Vrátit ho zpět jde jen pomocí jeho obnovovací fráze — bez ní je vše v účtu nadobro ztracené.",
  "settings.accounts.remove.confirm.title": "Odebrat účet {name}?",
  "settings.accounts.restore.failed":
    "Účet se nepodařilo obnovit. Zkuste to prosím znovu.",
  "settings.accounts.restore.mnemonic.checksum":
    "Slova jsou platná, ale fráze nesedí. Zkontrolujte pořadí a překlepy.",
  "settings.accounts.restore.mnemonic.foreign":
    "Tohle vypadá jako seed z jiné peněženky. {appName} obnovuje jen své 20slovné fráze.",
  "settings.accounts.restore.mnemonic.invalid":
    "Zadejte 20 slov obnovovací fráze {appNameGen}.",
  "settings.accounts.restore.mnemonic.label": "Obnovovací fráze",
  "settings.accounts.restore.mnemonic.required": "Obnovovací fráze je povinná.",
  "settings.accounts.restore.mnemonic.wordCount":
    "Obnovovací fráze má 20 slov.",
  "settings.accounts.title": "Účty",
  "settings.appVersion": "Verze aplikace:",
  "settings.appVersionCode": "Kód verze:",
  "settings.appearance": "Vzhled a jazyk",
  "settings.cashRegisterAccount.enabled.label": "Povolit pokladnu",
  "settings.cardSwitchioAccount.enabled.label": "Zapnout platby kartou",
  "settings.qerkoTerminal.advanced": "Další možnosti",
  "settings.qerkoTerminal.code.back": "Zpět",
  "settings.qerkoTerminal.code.confirm": "Potvrdit",
  "settings.qerkoTerminal.code.expired": "Kód vypršel. Vyžádejte si nový.",
  "settings.qerkoTerminal.code.instructions":
    "Zadejte čtyřmístný kód, který Qerko poslalo e-mailem vlastníkovi zadané firmy. Pokud e-mail nedorazil, kontaktujte technickou podporu Qerko.",
  "settings.qerkoTerminal.code.invalid":
    "Kód není správný. Zbývající pokusy: {count}.",
  "settings.qerkoTerminal.code.label": "Potvrzovací kód",
  "settings.qerkoTerminal.code.maxAttempts":
    "Příliš mnoho chybných kódů. Vyžádejte si nový.",
  "settings.qerkoTerminal.code.resend": "Poslat kód znovu",
  "settings.qerkoTerminal.code.resendIn": "Kód můžete poslat znovu za {time}.",
  "settings.qerkoTerminal.code.title": "Zadejte kód",
  "settings.qerkoTerminal.company.country.label": "Země",
  "settings.qerkoTerminal.company.identificationNumber.invalid":
    "Zadejte IČO firmy.",
  "settings.qerkoTerminal.company.identificationNumber.label": "IČO",
  "settings.qerkoPayment.title": "Platby přes Qerko",
  "settings.qerkoPayment.unpaired.description":
    "Propojte účet firmy v Qerku a zákazníci budou platit naskenováním QR kódu platby v aplikaci Qerko. Qerko pošle potvrzovací kód na e-mail firmy.",
  "settings.qerkoPayment.confirm.description":
    "Platby přes Qerko přijímá vždy jedno zařízení účtu, za všechna zařízení. Nechte ho zapnuté s otevřenou aplikací, dokud zákazníci platí.",
  "settings.qerkoPayment.confirm.thisDevice":
    "Toto zařízení přijímá platby přes Qerko",
  "settings.qerkoPayment.confirm.finish": "Dokončit",
  "settings.qerkoPayment.paired.title": "Propojeno s Qerkem",
  "settings.qerkoPayment.paired.description":
    "Zákazníci platí naskenováním QR kódu platby v aplikaci Qerko.",
  "settings.qerkoPayment.paired.device": "Přijímá platby",
  "settings.qerkoPayment.paired.connection": "Spojení",
  "settings.qerkoPayment.device.none": "Žádné zařízení",
  "settings.qerkoPayment.device.this": "{name} (toto zařízení)",
  "settings.qerkoPayment.device.other": "Jiné zařízení",
  "settings.qerkoPayment.acceptHere": "Přijímat na tomto zařízení",
  "settings.qerkoPayment.stopHere": "Přestat přijímat zde",
  "settings.qerkoPayment.sandbox": "Sandbox",
  "settings.qerkoPayment.connection.idle": "Nepřipojeno",
  "settings.qerkoPayment.connection.connecting": "Připojuji…",
  "settings.qerkoPayment.connection.connected": "Připojeno",
  "settings.qerkoPayment.connection.reconnecting":
    "Spojení se přerušilo, připojuji znovu…",
  "settings.qerkoPayment.connection.stolen":
    "Platby přes Qerko převzalo jiné spojení. Zvolte toto zařízení znovu, abyste je vrátili sem.",
  "settings.qerkoPayment.connection.unauthorized":
    "Qerko už toto spojení nepřijímá. Zrušte spárování a spárujte znovu.",
  "settings.qerkoPayment.status.noDevice":
    "Žádné zařízení nepřijímá platby přes Qerko",
  "settings.qerkoPayment.unpair.confirm.description":
    "Platby přes Qerko skončí na všech zařízeních. Už přijaté platby zůstanou, jak jsou.",
  "settings.qerkoPayment.location.title": "Vyberte provozovnu",
  "settings.qerkoPayment.location.description":
    "Platby přes Qerko půjdou na provozovnu, kterou tu zvolíte. Změnit ji půjde jen zrušením spárování a novým spárováním.",
  "settings.qerkoPayment.location.label": "Provozovna",
  "settings.qerkoPayment.location.empty":
    "Qerko u této firmy neeviduje žádnou aktivní provozovnu.",
  "settings.qerkoPayment.location.failed":
    "Provozovny se nepodařilo načíst. Zkontrolujte připojení a zkuste to znovu.",
  "settings.qerkoPayment.location.keyRejected":
    "Qerko už toto spojení nepřijímá. Zrušte spárování a spárujte znovu.",
  "settings.qerkoPayment.location.notFound":
    "Qerko tuto provozovnu už nezná. Vyberte jinou.",
  "settings.qerkoPayment.location.retry": "Zkusit znovu",
  "settings.qerkoPayment.location.use": "Použít tuto provozovnu",
  "settings.qerkoPayment.location.none": "Provozovna nevybraná",
  "settings.qerkoPayment.paired.company": "Firma",
  "settings.qerkoPayment.readiness.active": "Aktivní",
  "settings.qerkoPayment.readiness.connecting": "Připojuji…",
  "settings.qerkoPayment.readiness.notAccepting": "Nepřijímá platby",
  "settings.qerkoPayment.paired.enabled": "Metoda zapnutá",
  "settings.qerkoPayment.paired.success.title":
    "Platby přes Qerko jsou zapnuté",
  "settings.qerkoPayment.paired.success.description":
    "Zákazníci zaplatí naskenováním QR kódu na obrazovce platby, v záložce Qerko.",
  "settings.qerkoPayment.paired.success.noDevice":
    "Zatím je ale nepřijímá žádné zařízení. Zvolte ho níže.",
  "settings.qerkoPayment.enabled.label": "Zapnout platby přes Qerko",
  "settings.qerkoPayment.status.notPaired": "Nespárováno s Qerkem",
  "settings.qerkoTerminal.enabled.label": "Zapnout terminál Qerko",
  "settings.qerkoTerminal.environment.description":
    "Sandbox pracuje s testovacími daty a nestrhává peníze z žádné skutečné karty. Vyberte ho jen pro vyzkoušení propojení.",
  "settings.qerkoTerminal.environment.label": "Prostředí Qerko",
  "settings.qerkoTerminal.environment.production": "Produkce",
  "settings.qerkoTerminal.environment.sandbox": "Sandbox (testování)",
  "settings.qerkoTerminal.error.unreachable":
    "Qerko se nepodařilo zastihnout. Zkontrolujte připojení a zkuste to znovu.",
  "settings.qerkoTerminal.paired.company": "Firma",
  "settings.qerkoTerminal.paired.description":
    "Platby kartou na tomto zařízení půjdou na terminál vybraný níže.",
  "settings.qerkoTerminal.paired.environmentReadOnly":
    "Chcete-li prostředí změnit, zrušte párování a spárujte znovu.",
  "settings.qerkoTerminal.paired.keyName": "Název propojení",
  "settings.qerkoTerminal.paired.title": "Propojeno s Qerkem",
  "settings.qerkoTerminal.requestCode": "Poslat kód",
  "settings.qerkoTerminal.status.noTerminal":
    "Na tomto zařízení není vybraný terminál",
  "settings.qerkoTerminal.status.notPaired": "Nespárováno s Qerkem",
  "settings.cardSwitchioAccount.info.contract":
    "smlouvu s poskytovatelem platebních služeb, například Comgate.",
  "settings.cardSwitchioAccount.info.description":
    "K přijímání plateb kartou potřebujete:",
  "settings.cardSwitchioAccount.info.switchioPay":
    "aplikaci SwitchioPay na tomto zařízení,",
  "settings.cardSwitchioAccount.info.switchioPayLink": "O aplikaci SwitchioPay",
  "settings.cardSwitchioAccount.info.title": "Platby kartou",
  "settings.cardSwitchioAccount.autoLaunch.title": "Spuštění terminálu",
  "settings.cardSwitchioAccount.autoLaunch.description":
    "Kdy platební obrazovka spustí SwitchioPay bez tlačítka.",
  "settings.cardSwitchioAccount.autoLaunch.open.title":
    "Hned po otevření platby",
  "settings.cardSwitchioAccount.autoLaunch.open.description":
    "I když se platba otevře na záložce karty. Když zákazník zaplatí jinak, po zavření SwitchioPay zůstane pokus ke kontrole.",
  "settings.cardSwitchioAccount.autoLaunch.select.title":
    "Po přepnutí na kartu",
  "settings.cardSwitchioAccount.autoLaunch.select.description":
    "Když klepnete na záložku karty. Platba otevřená rovnou na ní čeká na tlačítko.",
  "settings.cardSwitchioAccount.autoLaunch.button.title": "Jen tlačítkem",
  "settings.cardSwitchioAccount.autoLaunch.button.description":
    "SwitchioPay se spustí jen po klepnutí na Zaplatit kartou.",
  "settings.cardSwitchioAccount.manualConfirm.title": "Ruční potvrzení platby",
  "settings.cardSwitchioAccount.manualConfirm.description":
    "Platbu kartou půjde označit jako zaplacenou i bez SwitchioPay, třeba když karta prošla na jiném terminálu.",
  "settings.cardSwitchioAccount.manualConfirm.label": "Povolit ruční potvrzení",
  "settings.cardSwitchioAccount.notInstalledWarning":
    "Aplikace SwitchioPay není na tomto zařízení nainstalovaná.",
  "settings.cardSwitchioAccount.nativeRuntimeWarning":
    "Platební terminál je dostupný jen v nativní aplikaci.",
  "catalog.categories.add": "Přidat kategorii",
  "catalog.categories.delete": "Smazat kategorii",
  "catalog.categories.delete.confirm.cancel": "Zrušit",
  "catalog.categories.delete.confirm.confirm": "Smazat",
  "catalog.categories.delete.confirm.description":
    "Položky přiřazené ke kategorii {name} se po smazání zobrazí jako nekategorizované.",
  "catalog.categories.delete.confirm.title": "Smazat kategorii {name}?",
  "catalog.categories.description": "Seskupte své produkty a služby",
  "catalog.categories.empty.description":
    "Přidejte kategorie pro seskupení produktů a služeb, poté je přiřaďte ve formuláři položky.",
  "catalog.categories.empty.title": "Zatím žádné kategorie",
  "catalog.categories.emptySearch": "Hledání nenašlo žádné kategorie.",
  "catalog.categories.form.card.description":
    "Název zobrazený při seskupování položek a filtrování na účtu.",
  "catalog.categories.form.card.title": "Detaily",
  "catalog.categories.form.invalidId": "Neplatné ID kategorie.",
  "catalog.categories.form.name.invalid": "Zadejte název.",
  "catalog.categories.form.name.label": "Název",
  "catalog.categories.form.name.placeholder": "např. Nápoje",
  "catalog.categories.form.notFound": "Tato kategorie už neexistuje.",
  "catalog.categories.form.save.create": "Přidat kategorii",
  "catalog.categories.form.saved.create": "Kategorie přidána.",
  "catalog.categories.form.title.create": "Přidat kategorii",
  "catalog.categories.form.title.edit": "Upravit kategorii",
  "catalog.categories.search": "Hledat kategorie...",
  "catalog.categories.search.clear.aria": "Vymazat hledání",
  "catalog.categories.title": "Kategorie",
  "settings.cashuAccount.title": "Peněženka Linky",
  "settings.cashuAccount.wallet.title": "Peněženka sdílená s Linky",
  "settings.cashuAccount.wallet.description":
    "Platby Cashu jdou do stejné ecash peněženky, kterou ukazuje vaše aplikace Linky. Její zůstatek zahrnuje i peníze přijaté v Linky.",
  "settings.cashuAccount.defaultMint": "Výchozí mint",
  "settings.cashuAccount.syncing": "Synchronizuji peněženku s Linky...",
  "settings.cashuAccount.empty": "Peněženka zatím nemá žádný ecash.",
  "settings.cashuMints.title": "Minty",
  "settings.cashuMints.known": "Vaše minty",
  "settings.cashuMints.suggested": "Doporučené minty",
  "settings.cashuMints.empty": "Peněženka zatím nezná žádný mint.",
  "settings.cashuMints.default": "Výchozí",
  "settings.cashuMints.add": "Přidat mint",
  "settings.cashuMints.url": "Adresa mintu",
  "settings.cashuMints.addDescription":
    "Mint se před přidáním ověří. Přidání nemění výchozí mint ani to, které tokeny platí vaše platby.",
  "settings.cashuMints.addError.invalid": "Tohle není adresa mintu.",
  "settings.cashuMints.addError.unreachable": "Mint neodpověděl.",
  "settings.cashuMints.addError.rejected":
    "Mint byl odmítnut: nenačetl se, nebo uvádí klíče jiného mintu.",
  "settings.cashuMints.invalid": "Tato adresa mintu není platná.",
  "settings.cashuMints.infoUnavailable": "Mint neodpověděl.",
  "settings.cashuMints.balance": "Zůstatek: {amount}",
  "settings.cashuMints.defaultWarning":
    "Nové platby Cashu použijí tento mint, i v Linky. Lightning adresa v Linky bude dál platit do starého mintu, dokud výchozí mint nezměníte v Linky.",
  "settings.cashuMints.setDefault": "Nastavit jako výchozí",
  "settings.cashuMints.remove": "Odebrat mint",
  "settings.cashuMints.removeError.inUse":
    "Mint ještě drží ecash, proto ho nelze odebrat.",
  "settings.cashuMints.move.title": "Přesunout prostředky",
  "settings.cashuMints.move.description":
    "Přesune ecash z tohoto mintu do výchozího mintu {mint} přes Lightning.",
  "settings.cashuMints.move.amount": "Částka v sat",
  "settings.cashuMints.move.amountDescription":
    "Nechte prázdné, pokud chcete přesunout vše.",
  "settings.cashuMints.move.estimate": "Odhadnout náklady",
  "settings.cashuMints.move.estimateResult":
    "Dorazí {amount}; z tohoto mintu odejde nejvýš {total}.",
  "settings.cashuMints.move.confirm": "Přesunout",
  "settings.cashuMints.movePinDetail": "{amount} do {mint}",
  "settings.cashuMints.moveError.unreachable":
    "Některý mint neodpověděl. Zkuste to později.",
  "settings.cashuMints.moveError.rejected": "Mint přesun odmítl.",
  "settings.cashuMints.moveError.nothing": "Není co přesunout.",
  "settings.cashuMints.moveError.insufficient":
    "Zůstatek nepokryje tuto částku a poplatky.",
  "settings.cashuMints.moveError.pending":
    "Přesun je na cestě a dokončí se sám.",
  "settings.cashuAccount.mints": "Minty",
  "settings.cashuAccount.mintsDescription":
    "Výchozí mint, zůstatky, přesun prostředků",
  "settings.cashuAccount.withdraw": "Vybrat prostředky",
  "settings.cashuAccount.withdrawDescription": "Odeslat ecash přes Lightning",
  "settings.cashuAccount.enabled.label": "Přijímat Cashu",
  "settings.dayEnd.calendarDays":
    "Doklady, účetnictví a exporty zůstávají po kalendářních dnech.",
  "settings.dayEnd.description":
    "Prodeje před touto hodinou se počítají do předchozího dne, v Aktivitě i ve Statistikách, a to i zpětně. Nastavte hodinu nebo dvě po zavíračce.",
  "settings.dayEnd.midnight": "Půlnoc",
  "settings.dayEnd.title": "Konec dne",
  "settings.debugConsole.cashu.title": "Cashu peněženka Linky (vývoj)",
  "settings.debugConsole.cashu.activeShard": "Aktivní shard: {index}",
  "settings.debugConsole.cashu.hydrated": "Synchronizováno: {hydrated}",
  "settings.debugConsole.cashu.noBalance": "Žádné dostupné proofy.",
  "settings.debugConsole.cashu.writeTestSetting":
    "Zapsat testovací nastavení pro Linky",
  "settings.debugConsole.clear": "Vymazat",
  "settings.debugConsole.description":
    "Zobrazit zachycený konzolový výstup aplikace",
  "settings.debugConsole.empty":
    "Zatím nejsou zachycené žádné záznamy konzole.",
  "settings.debugConsole.history.title": "Historie výstupu konzole",
  "settings.debugConsole.pause": "Pauza",
  "settings.debugConsole.resume": "Pokračovat",
  "settings.debugConsole.title": "Debug Console",
  "settings.debugConsole.copy": "Kopírovat",
  "settings.debugConsole.copied": "Zkopírováno do schránky",
  "settings.debugConsole.copyFailed": "Kopírování do schránky se nezdařilo",
  "settings.debugConsole.showPayload": "Zobrazit payload",
  "settings.debugConsole.copyEntry": "Kopírovat záznam",
  "settings.debugConsole.export": "Exportovat",
  "settings.debugConsole.exported": "Výpis exportován",
  "settings.debugConsole.exportFailed": "Výpis se nepodařilo exportovat",
  "settings.debugConsole.filter.level": "Úroveň",
  "settings.debugConsole.filter.level.all": "Vše",
  "settings.debugConsole.filter.level.info": "Info+",
  "settings.debugConsole.filter.level.warn": "Varování+",
  "settings.debugConsole.filter.level.error": "Chyby",
  "settings.debugConsole.filter.levelWithCount": "{level} ({count})",
  "settings.debugConsole.filter.sources": "Zdroje",
  "settings.debugConsole.filter.source.other": "Ostatní",
  "settings.debugConsole.filter.search": "Hledat ve výpisu",
  "settings.debugConsole.filter.noMatches": "Filtrům neodpovídá žádný záznam.",
  "settings.debugConsole.filter.clear": "Zrušit filtry",
  "settings.debugConsole.filter.counter": "{shown} / {total}",
  "settings.debugConsole.sendToSupport": "Poslat podpoře",
  "settings.debugConsole.sendToSupport.confirm.title": "Poslat výpis podpoře?",
  "settings.debugConsole.sendToSupport.confirm.description":
    "Zobrazený výpis se skrytými citlivými údaji se odešle týmu podpory jako zpráva v chatu. Dlouhý výpis se zkrátí na nejnovější záznamy.",
  "settings.debugConsole.sendToSupport.confirm.action": "Odeslat",
  "settings.debugConsole.sendToSupport.confirm.cancel": "Zrušit",
  "settings.debugConsole.sendToSupport.message.intro":
    "Výpis Debug Console (počet záznamů: {count}):",
  "settings.debugConsole.sendToSupport.message.truncated":
    "(zkráceno na nejnovější: {count} z {total})",
  "settings.debugConsole.sent": "Výpis odeslán podpoře",
  "settings.debugConsole.sendFailed": "Výpis se nepodařilo odeslat",
  "settings.demoData.accountName": "Demo kavárna",
  "settings.demoData.action": "Vytvořit demo účet",
  "settings.demoData.action.pending": "Vytváří se…",
  "settings.demoData.confirm.cancel": "Zrušit",
  "settings.demoData.confirm.confirm": "Vytvořit a vygenerovat",
  "settings.demoData.confirm.description":
    "Aplikace se přepne na nový demo účet a naplní ho fiktivními daty. Vrátit to jde jen odebráním demo účtu.",
  "settings.demoData.confirm.title": "Vytvořit demo účet?",
  "settings.demoData.current.description":
    "Všechno v něm je fiktivní a nikdy se nesynchronizuje. Na skutečný účet se přepnete v sekci Účty.",
  "settings.demoData.current.title": "Jste v demo účtu",
  "settings.demoData.description":
    "Naplnit samostatný demo účet fiktivními prodeji",
  "settings.demoData.title": "Demo data",
  "settings.demoData.warning.duration":
    "Generování začne dneškem a postupuje den po dni do minulosti. Tři měsíce trvají asi půl hodiny, na telefonu déle, ale můžete ho kdykoli zastavit: rozpracovaný den se dokončí a dosavadní historie zůstane.",
  "settings.demoData.warning.irreversible":
    "Demo účet se nenávratně naplní až třemi měsíci fiktivního katalogu, stolů, plateb a refundací. Nejde je mazat po jednom, jen spolu s celým demo účtem.",
  "settings.demoData.warning.newAccount":
    "Na zařízení vznikne nový účet „{name}“ a stane se aktivním. Váš současný účet a jeho data zůstanou nedotčené; přepnete se na něj zpět v sekci Účty.",
  "settings.demoData.warning.relays":
    "Synchronizační relaye jsou pro demo účet vypnuté a nejde je zapnout, takže se fiktivní data nikdy nedostanou na relay ani do jiného zařízení.",
  "settings.demoData.warning.services":
    "Nic se neodesílá do banky, platebního terminálu ani do sítě Lightning: všechny vnější služby jsou simulované. EET zůstává vypnuté.",
  "settings.demoData.warning.title": "Přečtěte si před generováním",
  "settings.developers": "Pro vývojáře",
  "settings.otaUpdates.title": "Aktualizace OTA",
  "settings.otaUpdates.unknown": "Neznámý kanál",
  "settings.otaUpdates.edgeConfirm.title": "Přepnout na Edge?",
  "settings.otaUpdates.edgeConfirm.description":
    "Edge obsahuje experimentální aktualizace. Mohou narušit provoz pokladny. Používejte ho jen na testovacím zařízení.",
  "settings.otaUpdates.edgeConfirm.confirm": "Přepnout na Edge",
  "settings.otaUpdates.edgeConfirm.cancel": "Zrušit",
  "settings.otaUpdates.channel.production.title": "Produkce",
  "settings.otaUpdates.channel.edge.title": "Edge",
  "settings.otaUpdates.checkNow": "Zkontrolovat aktualizaci",
  "settings.otaUpdates.channel.edge.description":
    "Nejnovější verze, k vyzkoušení dřív než ostatní",
  "settings.otaUpdates.description": "Kanál, stav a instalace aktualizací",
  "settings.otaUpdates.descriptionPending":
    "Nová verze je připravená k instalaci",
  "settings.otaUpdates.off.title":
    "Aktualizace OTA jsou v tomto sestavení vypnuté",
  "settings.otaUpdates.off.native":
    "Vývojová a testovací sestavení spouští kód, se kterým byla sestavena.",
  "settings.otaUpdates.emergency.title": "Poslední aktualizace se nespustila",
  "settings.otaUpdates.emergency.description":
    "{appName} běží z verze vestavěné v aplikaci.",
  "settings.otaUpdates.state.checking": "Hledám aktualizaci…",
  "settings.otaUpdates.state.downloading": "Stahuji aktualizaci…",
  "settings.otaUpdates.state.failed": "Kontrola se nezdařila",
  "settings.otaUpdates.state.pending": "Nová verze je připravená",
  "settings.otaUpdates.state.upToDate": "Máte nejnovější verzi",
  "settings.otaUpdates.state.unchecked": "Od spuštění nezkontrolováno",
  "settings.otaUpdates.state.lastCheck": "Zkontrolováno {time}",
  "settings.otaUpdates.state.pendingUpdate": "Aktualizace {id}",
  "settings.otaUpdates.install": "Nainstalovat a restartovat",
  "settings.otaUpdates.installHint":
    "Restart trvá pár sekund. Otevřené účty zůstanou.",
  "settings.otaUpdates.channel.title": "Kanál aktualizací",
  "settings.otaUpdates.channel.hint":
    "Po změně kanálu {appName} hned hledá aktualizaci. Stažená verze se spustí po restartu.",
  "settings.otaUpdates.channel.production.description":
    "Stabilní verze pro každodenní provoz",
  "settings.otaUpdates.running.title": "Spuštěná verze",
  "settings.otaUpdates.running.versionCode": "Kód verze {code}",
  "settings.otaUpdates.running.update": "Aktualizace",
  "settings.otaUpdates.running.embedded": "Vestavěná v aplikaci",
  "settings.otaUpdates.running.createdAt": "Vydána",
  "settings.otaUpdates.running.commit": "Commit",
  "settings.otaUpdates.running.runtime": "Runtime",
  "settings.otaUpdates.running.server": "Server",
  "settings.otaUpdates.report.title": "Sdílet přehled aktualizací",
  "settings.otaUpdates.report.description":
    "Stav a záznamy za posledních 24 hodin jako soubor JSON",
  "settings.otaUpdates.report.failed": "Přehled se nepodařilo sdílet.",
  "settings.donations.amount.invalid": "Zadejte kladný celý počet sats.",
  "settings.donations.amount.range": "Částka je mimo povolený rozsah daru.",
  "settings.donations.amount.required": "Zadejte částku daru.",
  "settings.donations.create": "Vytvořit fakturu",
  "settings.donations.create.pending": "Vytvářím fakturu...",
  "settings.donations.description": "Podpořte vývoj {appNameGen}",
  "settings.donations.fiat.description": "Používá aktuálně vybranou fiat měnu.",
  "settings.donations.fiat.label": "Částka",
  "settings.donations.form.description":
    "Zadejte jednu částku. Druhé pole se dopočítá podle aktuálního BTC kurzu.",
  "settings.donations.form.title": "Částka daru",
  "settings.donations.history.amount": "{amount} sats",
  "settings.donations.history.empty.description":
    "Dary se zde zobrazí, jakmile nějaký přijde.",
  "settings.donations.history.empty.title": "Zatím žádné dary",
  "settings.donations.history.error": "Historii darů se nepodařilo načíst.",
  "settings.donations.history.more": "Zobrazit další",
  "settings.donations.history.retry": "Zkusit znovu",
  "settings.donations.history.title": "Poslední dary",
  "settings.donations.invoice.backToSettings": "Zpět do nastavení",
  "settings.donations.invoice.copied": "Faktura zkopírována.",
  "settings.donations.invoice.copy": "Zkopírovat fakturu",
  "settings.donations.invoice.copyFailed": "Fakturu se nepodařilo zkopírovat.",
  "settings.donations.invoice.description":
    "Naskenujte tuto Lightning fakturu pro zaplacení.",
  "settings.donations.invoice.error": "Fakturu pro dar se nepodařilo vytvořit.",
  "settings.donations.invoice.missing": "Faktura pro dar chybí.",
  "settings.donations.invoice.openWallet": "Otevřít v peněžence",
  "settings.donations.invoice.title": "Lightning faktura",
  "settings.donations.invoice.verify.error": "Platbu se nepodařilo ověřit.",
  "settings.donations.invoice.verify.paid": "Platba přijata",
  "settings.donations.invoice.verify.paid.description":
    "Děkujeme za podporu vývoje této aplikace.",
  "settings.donations.invoice.verify.waiting": "Čekám na platbu...",
  "settings.donations.metadata.error":
    "Darovací Lightning adresu se nepodařilo načíst.",
  "settings.donations.rate.error": "BTC kurz se nepodařilo načíst.",
  "settings.donations.sats.description": "Jen celé sats.",
  "settings.donations.sats.label": "Sats",
  "settings.donations.sats.range": "Povolený rozsah: {min}-{max} sats.",
  "settings.donations.title": "Dary",
  "settings.eet.attempt.answeredIn": "Odpověď za",
  "settings.eet.attempt.device": "Odeslalo zařízení",
  "settings.eet.attempt.error": "Chyba",
  "settings.eet.attempt.errorCode": "Kód chyby",
  "settings.eet.attempt.errorType": "Typ chyby",
  "settings.eet.attempt.messageUuid": "UUID zprávy",
  "settings.eet.attempt.milliseconds": "{ms} ms",
  "settings.eet.attempt.next": "Navazující pokus",
  "settings.eet.attempt.noRequest": "Požadavek se neodeslal",
  "settings.eet.attempt.noResponse": "Žádná odpověď nedorazila",
  "settings.eet.attempt.notFound": "Tento požadavek na zařízení není.",
  "settings.eet.attempt.note.unanswered":
    "Požadavek odešel, ale platná odpověď nepřišla. EET ho mohlo zaevidovat, proto se další pokusy posílají jako opakované zaslání.",
  "settings.eet.attempt.note.unfinished":
    "Požadavek odešel a jeho výsledek se nezapsal: buď se na odpověď ještě čeká, nebo aplikace skončila dřív, než přišla. EET ho mohlo zaevidovat, proto se další pokusy posílají jako opakované zaslání.",
  "settings.eet.attempt.previous": "Předchozí pokus",
  "settings.eet.attempt.progress": "Průběh",
  "settings.eet.attempt.refund": "Vrácení {amount}",
  "settings.eet.attempt.request": "Požadavek",
  "settings.eet.attempt.response": "Odpověď",
  "settings.eet.attempt.sale": "Odeslaná tržba",
  "settings.eet.attempt.sentAt": "Odesláno",
  "settings.eet.attempt.share": "Sdílet {label}",
  "settings.eet.attempt.shareFailed": "Soubor se nepodařilo sdílet.",
  "settings.eet.attempt.submission": "Zaslání",
  "settings.eet.attempt.submission.first": "Prvotní",
  "settings.eet.attempt.submission.repeat": "Opakované",
  "settings.eet.attempt.subtitle.first": "{title} · prvotní zaslání",
  "settings.eet.attempt.subtitle.repeat": "{title} · opakované zaslání",
  "settings.eet.attempt.title": "Požadavek do EET",
  "settings.eet.attempt.totalAmount": "Celková tržba",
  "settings.eet.attempt.waited": "Čekáno",
  "settings.eet.attempt.xmlSize": "XML · {size}",
  "settings.eet.certificate.description":
    "Certifikát, který vydala CA EET pro podepisování tržeb. Určuje evidující EIČ a {appName} si jeho heslo neukládá.",
  "settings.eet.certificate.eic": "Evidující EIČ",
  "settings.eet.certificate.error.expired": "Platnost certifikátu skončila.",
  "settings.eet.certificate.error.fileRequired":
    "Vyberte soubor s certifikátem.",
  "settings.eet.certificate.error.notYetValid": "Certifikát ještě není platný.",
  "settings.eet.certificate.error.unreadable":
    "Soubor není čitelný certifikát pokladny.",
  "settings.eet.certificate.error.withoutEic": "Certifikát neuvádí EIČ.",
  "settings.eet.certificate.error.withoutKey":
    "Soubor neobsahuje soukromý klíč k certifikátu.",
  "settings.eet.certificate.error.wrongPassword": "Heslo není správné.",
  "settings.eet.certificate.expired.description":
    "Tržby nelze evidovat, dokud neimportujete nový certifikát.",
  "settings.eet.certificate.expired.title": "Platnost certifikátu skončila",
  "settings.eet.certificate.expiresSoon.description":
    "Obnovte ho v portálu EET a importujte nový certifikát.",
  "settings.eet.certificate.expiresSoon.title":
    "Platnost certifikátu brzy skončí",
  "settings.eet.certificate.file.description":
    "Soubor .p12 stažený z portálu EET.",
  "settings.eet.certificate.file.label": "Soubor s certifikátem",
  "settings.eet.certificate.import": "Importovat certifikát",
  "settings.eet.certificate.imported": "Certifikát je importován",
  "settings.eet.certificate.none": "Zatím není importován žádný certifikát.",
  "settings.eet.certificate.password.label": "Heslo k certifikátu",
  "settings.eet.certificate.testBadge": "Testovací certifikát",
  "settings.eet.certificate.title": "Certifikát pokladny",
  "settings.eet.certificate.validTo": "Platný do {date}",
  "settings.eet.enabled.description":
    "Evidují se jen platby přijaté po zapnutí.",
  "settings.eet.enabled.incomplete":
    "EET nejde zapnout, dokud není nastaven certifikát a číslo evidenční jednotky.",
  "settings.eet.enabled.label": "Evidovat tržby v EET",
  "settings.eet.enabled.missing": "Pro zapnutí EET doplňte {missing}.",
  "settings.eet.certificateScreen.another": "Vybrat jiný soubor",
  "settings.eet.certificateScreen.current": "Současný certifikát",
  "settings.eet.certificateScreen.eicCheck": "Je to vaše DIČ?",
  "settings.eet.certificateScreen.lead":
    "Pokladní certifikát z MOJE daně (soubor .p12) a jeho heslo.",
  "settings.eet.certificateScreen.load": "Načíst",
  "settings.eet.certificateScreen.new": "Nový certifikát",
  "settings.eet.certificateScreen.noCertificate": "Nejprve vytvořit certifikát",
  "settings.eet.certificateScreen.otherDevice": "Z jiného zařízení",
  "settings.eet.certificateScreen.save": "Uložit",
  "settings.eet.certificateScreen.thisDevice": "Z tohoto zařízení",
  "settings.eet.certificateScreen.title": "Certifikát",
  "settings.eet.certificateScreen.trial": "Jen vyzkoušet nanečisto",
  "settings.eet.certificateScreen.validUntil": "do {date}",
  "settings.eet.help.certificate.missingTab":
    "Záložku nevidíte? Na úvodní stránce klikněte na {button}.",
  "settings.eet.help.certificate.title": "Pokladní certifikát",
  "settings.eet.help.certificate.continue": "Certifikát mám, pokračovat",
  "settings.eet.help.login.title": "Přihlášení do MOJE daně",
  "settings.eet.help.more": "Další",
  "settings.eet.help.otherDevice.title": "Certifikát z jiného zařízení",
  "settings.eet.help.start": "Jak začít",
  "settings.eet.help.title": "Nápověda",
  "settings.eet.help.trial.description":
    "{appName} použije jeden z oficiálních testovacích certifikátů finanční správy a tržby posílá do jejího testovacího prostředí, kde se nic neeviduje. Na ostrý provoz přejdete později s vlastním certifikátem.",
  "settings.eet.help.trial.title": "Nanečisto",
  "settings.eet.help.unit.title": "Evidenční jednotka",
  "settings.eet.transfer.code": "Opište kód na druhém zařízení",
  "settings.eet.transfer.connecting": "Spojujeme se s druhým zařízením…",
  "settings.eet.transfer.description":
    "Na počítači nebo jiném telefonu otevřete {address} a vložte tam certifikát s heslem. Stránka ukáže QR kód: naskenujte ho tímto telefonem.",
  "settings.eet.transfer.restart": "Začít znovu",
  "settings.eet.transfer.scan": "Naskenovat QR kód",
  "settings.eet.transfer.waiting": "Čekáme na certifikát",
  "settings.eet.environment.description": "Kam {appName} tržby odesílá.",
  "settings.eet.environment.playground.description":
    "Jen na zkoušku. Nic se neeviduje u finanční správy.",
  "settings.eet.environment.playground.title": "Zkušební provoz",
  "settings.eet.environment.production.description":
    "Tržby se evidují u finanční správy.",
  "settings.eet.environment.production.title": "Ostrý provoz",
  "settings.eet.environment.productionUnavailable":
    "Ostrý provoz v této verzi {appNameGen} zatím není dostupný.",
  "settings.eet.environment.sandboxConfirm.cancel": "Zrušit",
  "settings.eet.environment.sandboxConfirm.confirm": "Přepnout na zkušební",
  "settings.eet.environment.sandboxConfirm.description":
    "Tržby se budou odesílat jen do testovacího prostředí EET. U finanční správy se evidovat nebudou.",
  "settings.eet.environment.sandboxConfirm.title":
    "Přepnout EET na zkušební provoz?",
  "settings.eet.environment.saved": "Prostředí je uloženo",
  "settings.eet.environment.testCertificateBlocksProduction":
    "Před přepnutím na ostrý provoz nahrajte vlastní certifikát.",
  "settings.eet.environment.title": "Prostředí",
  "settings.eet.environment.heading": "Kam se tržby posílají",
  "settings.eet.establishment.description":
    "Číslo evidenční jednotky přidělené v MOJE daně.",
  "settings.eet.establishment.invalid": "Zadejte celé číslo bez úvodních nul.",
  "settings.eet.establishment.label": "Číslo evidenční jednotky",
  "settings.eet.gap.certificate": "certifikát pokladny",
  "settings.eet.gap.certificateExpired": "platný certifikát",
  "settings.eet.gap.establishment": "číslo evidenční jednotky",
  "settings.eet.gap.pair": "{first} a {second}",
  "settings.eet.log.code": "kód {code}",
  "settings.eet.log.empty.description":
    "V tomto období se do EET nic neodeslalo.",
  "settings.eet.log.empty.payment": "K této platbě se do EET nic neodeslalo.",
  "settings.eet.log.empty.title": "Žádné požadavky",
  "settings.eet.log.export": "Export do CSV",
  "settings.eet.log.exportDialog.cancel": "Zrušit",
  "settings.eet.log.exportDialog.count": "Požadavky",
  "settings.eet.log.exportDialog.failed": "Export se nezdařil.",
  "settings.eet.log.exportDialog.file": "Soubor",
  "settings.eet.log.exportDialog.period": "Období",
  "settings.eet.log.exportDialog.saved": "Exportováno.",
  "settings.eet.log.exportDialog.submit": "Exportovat",
  "settings.eet.log.exportDialog.withXml": "Přiložit XML požadavku a odpovědi",
  "settings.eet.log.exportDialog.withXml.off":
    "Jen přehled bez XML. Soubor bude mít asi {size}.",
  "settings.eet.log.exportDialog.withXml.on":
    "K doložení v případném sporu. Soubor bude mít asi {size}.",
  "settings.eet.log.exportDialog.withXml.tooMany":
    "XML lze přiložit nejvýš k {max} požadavkům. Zvolte kratší období.",
  "settings.eet.log.filter.remove": "Zrušit filtr {name}",
  "settings.eet.log.kind.extra": "Doplatek · {title}",
  "settings.eet.log.kind.reversal": "Storno · vratka k {title}",
  "settings.eet.log.kind.sale": "Tržba · {title}",
  "settings.eet.log.kind.testSale": "Testovací tržba",
  "settings.eet.log.kind.verification": "Ověřovací zpráva",
  "settings.eet.log.state.accepted": "Přijato",
  "settings.eet.log.state.rejected": "Odmítnuto",
  "settings.eet.log.state.retry": "Zkusit znovu",
  "settings.eet.log.state.unanswered": "Bez platné odpovědi",
  "settings.eet.log.state.unfinished": "Bez výsledku",
  "settings.eet.log.state.unsent": "Neodesláno",
  "settings.eet.log.state.verified": "Ověřeno",
  "settings.eet.log.submission.first": "prvotní",
  "settings.eet.log.submission.repeat": "opakované",
  "settings.eet.log.summary":
    "Požadavky: {total} · přijato: {confirmed} · bez potvrzení: {unconfirmed}",
  "settings.eet.log.sync.label": "Synchronizovat log mezi zařízeními",
  "settings.eet.log.sync.off":
    "Jde jen o technický záznam toho, co odešlo do EET a co se vrátilo. Tržby, jejich FIK a stav evidence se synchronizují vždy. Většinou to není potřeba: každé zařízení si drží svůj log. Zapněte, jen když chcete řešit potíže s EET z jiného zařízení.",
  "settings.eet.log.sync.on":
    "Každé zařízení vidí požadavky do EET ze všech zařízení. Log se odesílá na backendy účtu, asi 9 kB na požadavek, u vytíženého provozu stovky MB ročně. Většinou to není potřeba: tržby a jejich FIK se synchronizují i bez toho.",
  "settings.eet.log.title": "Log komunikace s EET",
  "settings.eet.log.section": "Technické záznamy",
  "settings.eet.log.description": "Co odešlo a co EET odpovědělo",
  "settings.eet.nav.off": "Vypnuto",
  "settings.eet.nav.production": "Zapnuto",
  "settings.eet.nav.sandbox": "Zkušební provoz",
  "settings.eet.officialTest.description":
    "Ve zkušebním provozu můžete místo souboru použít některý z oficiálních testovacích certifikátů finanční správy.",
  "settings.eet.officialTest.loading":
    "Stahuji oficiální testovací certifikáty…",
  "settings.eet.officialTest.show": "Použít oficiální testovací certifikát",
  "settings.eet.officialTest.single": "Oficiální testovací certifikát",
  "settings.eet.officialTest.title": "Oficiální testovací certifikáty",
  "settings.eet.officialTest.unavailable.description":
    "Teď je nejde stáhnout. Importujte místo nich soubor s certifikátem.",
  "settings.eet.officialTest.unavailable.title":
    "Oficiální testovací certifikáty nejsou dostupné",
  "settings.eet.officialTest.use": "Použít testovací certifikát {name}",
  "settings.eet.officialTest.useShort": "Použít",
  "settings.eet.reporting.description":
    "Eviduje každou platbu přijatou na tomto účtu v systému EET 2.0. Platba zůstane zaplacená, i když EET není dostupná.",
  "settings.eet.reporting.title": "Evidence tržeb",
  "settings.eet.test.connection": "Otestovat spojení",
  "settings.eet.test.description":
    "Ověří nastavení bez přijetí platby. Nic odeslaného odsud se neeviduje jako tržba.",
  "settings.eet.test.errorCode": "Chyba {code}: {message}",
  "settings.eet.test.outcome.accepted": "EET testovací tržbu potvrdila.",
  "settings.eet.test.outcome.failed": "EET zprávu nepřijala.",
  "settings.eet.test.outcome.verified": "EET testovací zprávu přijala.",
  "settings.eet.test.pok": "POK: {pok}",
  "settings.eet.test.rawRequest": "Požadavek",
  "settings.eet.test.rawResponse": "Odpověď",
  "settings.eet.test.sale": "Odeslat testovací tržbu",
  "settings.eet.test.sale.title": "Testovací tržba",
  "settings.eet.test.sale.description":
    "Ověří celou cestu až po potvrzení z EET",
  "settings.eet.test.sale.send": "Odeslat",
  "settings.eet.test.title": "Test",
  "settings.eet.productionFrom.description":
    "Ostrý provoz EET 2.0 začíná {date}. Prodeje před zvoleným dnem se neevidují. Pokud EET začne dřív, zvolte dřívější den a spojení hned ověřte.",
  "settings.eet.productionFrom.label": "Den začátku",
  "settings.eet.productionFrom.reset": "Použít výchozí den",
  "settings.eet.productionFrom.title": "Evidovat naostro od",
  "settings.eet.productionStart.pending":
    "Ostrý provoz EET začíná {date}. Spojení ověříme, až poběží.",
  "settings.eet.test.unavailable":
    "Nejdřív nastavte certifikát a číslo evidenční jednotky.",
  "settings.eet.overview.advanced.title": "Pokročilé",
  "settings.eet.overview.advanced.description":
    "Které platby se evidují, zkušební provoz, log",
  "settings.eet.overview.replaceCertificate": "Nahradit certifikát",
  "settings.eet.overview.sandbox.description":
    "Tržby jdou jen do zkušebního prostředí. U finanční správy se nic neeviduje.",
  "settings.eet.overview.sandbox.goLive": "Přejít na ostrý provoz",
  "settings.eet.overview.sandbox.title": "Zkoušíte EET nanečisto",
  "settings.eet.reports.allDescription":
    "Všechny tržby a storna pro EET a jejich stav, od nejnovějších.",
  "settings.eet.reports.attempt.confirmed": "{time} · potvrzeno",
  "settings.eet.reports.attempt.none": "Zatím neodesláno",
  "settings.eet.reports.attempt.rejected": "{time} · odmítnuto",
  "settings.eet.reports.attempt.retry": "{time} · bez platné odpovědi",
  "settings.eet.reports.attempt.unanswered": "{time} · zatím bez odpovědi",
  "settings.eet.reports.columns.document": "Doklad",
  "settings.eet.reports.columns.lastAttempt": "Poslední pokus",
  "settings.eet.reports.columns.status": "Stav",
  "settings.eet.reports.day.all": "Tržby a storna: {count}",
  "settings.eet.reports.day.count": "čeká {count}",
  "settings.eet.reports.description":
    "Tržby a storna, které EET zatím nepotvrdila. Platby jsou zaplacené a odešlou se znovu samy.",
  "settings.eet.reports.empty": "Zatím tu nejsou žádné tržby pro EET.",
  "settings.eet.reports.filter.all": "Vše",
  "settings.eet.reports.filter.empty": "Žádná taková tržba nečeká.",
  "settings.eet.reports.filter.overdue": "Po lhůtě",
  "settings.eet.reports.filter.rejected": "Odmítnuté",
  "settings.eet.reports.filter.waiting": "Čekající",
  "settings.eet.reports.reversal": "Storno · {title}",
  "settings.eet.reports.show": "Zobrazit tržby",
  "settings.eet.reports.title": "Přehled tržeb pro EET",
  "settings.eet.saleDetail.data": "Data tržby",
  "settings.eet.saleDetail.notFound": "Tato tržba na zařízení není.",
  "settings.eet.saleDetail.notInLog":
    "Poslední požadavek a odpověď nejsou v logu tohoto zařízení.",
  "settings.eet.saleDetail.title": "Hlášení do EET",
  "settings.eet.portal.activate": "AKTIVOVAT",
  "settings.eet.portal.activateEet": "AKTIVOVAT EET",
  "settings.eet.portal.answerYes": "Ano",
  "settings.eet.portal.certificateLabel": "Označení certifikátu",
  "settings.eet.portal.certificates": "POKLADNÍ CERTIFIKÁTY",
  "settings.eet.portal.createCertificate": "VYTVOŘIT CERTIFIKÁT",
  "settings.eet.portal.download": "ZOBRAZIT HESLO A STÁHNOUT CERTIFIKÁT",
  "settings.eet.portal.email": "E-mail pro zasílání upozornění",
  "settings.eet.portal.finish": "DOKONČIT",
  "settings.eet.portal.finishUnit": "DOKONČIT A PŘIDAT",
  "settings.eet.portal.fixedUnit": "Pevná provozovna",
  "settings.eet.portal.later": "VYŘÍDÍM POZDĚJI",
  "settings.eet.portal.mobileUnit": "Mobilní provozovna",
  "settings.eet.portal.newCertificate": "VYTVOŘIT NOVÝ POKLADNÍ CERTIFIKÁT",
  "settings.eet.portal.newUnit": "NOVÁ EVIDENČNÍ JEDNOTKA",
  "settings.eet.portal.salesQuestion":
    "Jsou v evidenční jednotce uskutečňovány evidované tržby?",
  "settings.eet.portal.salesTab": "EVIDENCE TRŽEB",
  "settings.eet.portal.searchRegister": "VYHLEDAT V REGISTRU",
  "settings.eet.portal.select": "VYBRAT",
  "settings.eet.portal.understand": "ROZUMÍM",
  "settings.eet.setup.activate.description":
    "Na portálu jednou potvrdíte, že začínáte evidovat. Stačí tři kliknutí.",
  "settings.eet.setup.activate.missing.description":
    "Aktivaci jste možná odložili. Najdete ji na záložce {tab} vedle lupy.",
  "settings.eet.setup.activate.missing.title": "Tlačítko nevidíte?",
  "settings.eet.setup.activate.step1":
    "Na úvodní stránce klikněte na {button}.",
  "settings.eet.setup.activate.step2":
    "V okně to potvrďte znovu tlačítkem {button}.",
  "settings.eet.setup.activate.step3": "Poučení zavřete tlačítkem {button}.",
  "settings.eet.setup.activate.title": "Zapněte evidenci tržeb",
  "settings.eet.setup.certificate.description":
    "Certifikátem {appName} podepisuje každou tržbu. Je zdarma a platí jeden rok.",
  "settings.eet.setup.certificate.emailWarning":
    "Později ho už doplnit nejde. Přijde na něj upozornění, než certifikát vyprší.",
  "settings.eet.setup.certificate.later":
    "Portál máte otevřený na jiném zařízení a certifikát chcete mít rovnou tady? Klikněte na {button} a stáhněte ho pak na tomto zařízení. Na portálu počká 30 dní.",
  "settings.eet.setup.certificate.step1":
    "Na záložce {tab} otevřete {tile} a klikněte na {button}.",
  "settings.eet.setup.certificate.step2": "Vyplňte {field}.",
  "settings.eet.setup.certificate.step3": "Do pole {field} vložte:",
  "settings.eet.setup.certificate.step4":
    "Klikněte na {create}, počkejte asi 30 sekund a pak na {download}.",
  "settings.eet.setup.certificate.step5":
    "Soubor se stáhne sám. Heslo zkopírujte ikonou vedle něj, zaškrtněte potvrzení a klikněte na {finish}.",
  "settings.eet.setup.certificate.where.otherDevice.title": "Na jiném zařízení",
  "settings.eet.setup.certificate.where.thisDevice.title": "Na tomto zařízení",
  "settings.eet.setup.computer.code.description":
    "Tím potvrdíte, že certifikát posíláte z vlastního počítače.",
  "settings.eet.setup.computer.code.title": "Opište kód na počítači",
  "settings.eet.setup.computer.code.waiting": "Čekáme na certifikát z počítače",
  "settings.eet.setup.computer.connecting": "Spojujeme se s počítačem…",
  "settings.eet.setup.computer.description":
    "Na počítači otevřete tuto adresu:",
  "settings.eet.setup.computer.failed.cancelled":
    "Odeslání bylo na počítači zrušeno.",
  "settings.eet.setup.computer.failed.codeMismatch":
    "Kód byl na počítači třikrát opsán špatně.",
  "settings.eet.setup.computer.failed.conflict":
    "Na kód odpovědělo víc zařízení, a proto bylo odeslání z bezpečnostních důvodů zastaveno.",
  "settings.eet.setup.computer.failed.invalid":
    "Počítač poslal něco, co není certifikát. Nic nebylo uloženo.",
  "settings.eet.setup.computer.failed.network":
    "Nepodařilo se spojit s přenosovým serverem. Zkontrolujte připojení k internetu.",
  "settings.eet.setup.computer.failed.timeout":
    "Počítač nestihl odeslání dokončit.",
  "settings.eet.setup.computer.failed.title": "Odeslání zastaveno",
  "settings.eet.setup.computer.scan": "Naskenovat QR z počítače",
  "settings.eet.setup.computer.scanInstructions":
    "Namiřte fotoaparát na QR kód na obrazovce počítače.",
  "settings.eet.setup.computer.secure":
    "Certifikát putuje šifrovaně rovnou do telefonu. Počítač se k vašemu účtu nepřipojí.",
  "settings.eet.setup.computer.step1":
    "Na stránku přetáhněte stažený soubor a vložte heslo.",
  "settings.eet.setup.computer.step2":
    "Stránka ukáže QR kód. Naskenujte ho tlačítkem dole.",
  "settings.eet.setup.computer.step3":
    "Telefon ukáže šestimístný kód. Opište ho na počítači.",
  "settings.eet.setup.computer.title": "Pošlete certifikát z počítače",
  "settings.eet.setup.copied": "Zkopírováno",
  "settings.eet.setup.copy": "Kopírovat",
  "settings.eet.setup.copyFailed": "Kopírování se nepovedlo.",
  "settings.eet.setup.done": "Mám hotovo, pokračovat",
  "settings.eet.setup.enable.action": "Zapnout evidenci tržeb",
  "settings.eet.setup.enable.verify.failed":
    "Zkušební zpráva neprošla: {message}",
  "settings.eet.setup.enable.verify.fixUnit": "Opravit číslo",
  "settings.eet.setup.enable.verify.ok":
    "Zkušební zpráva prošla. Certifikát i číslo jednotky jsou v pořádku.",
  "settings.eet.setup.enable.verify.warning.clock":
    "Hodiny v telefonu jdou špatně. V nastavení telefonu zapněte automatické datum a čas.",
  "settings.eet.setup.enable.verify.warning.eic":
    "DIČ v certifikátu nesedí. Nahrajte certifikát tohoto podniku.",
  "settings.eet.setup.enable.verify.warning.other":
    "Finanční správa varuje: {message} ({code})",
  "settings.eet.setup.enable.verify.warning.unit":
    "Finanční správa zprávu přijala, ale číslo jednotky nevypadá jako z MOJE daně.",
  "settings.eet.setup.intro.details": "Podrobnosti na eet.gov.cz",
  "settings.eet.setup.intro.device.description":
    "Na portál můžete z čehokoli. Certifikát je zdarma.",
  "settings.eet.setup.intro.device.title": "Telefon, nebo počítač",
  "settings.eet.setup.intro.eetOff":
    "Paušalisté v 1. pásmu se mohou do 11. 1. 2027 přihlásit k EET OFF a evidovat nemusí.",
  "settings.eet.setup.intro.login.description":
    "Bankovní identita, eObčanka, Mobilní klíč nebo datová schránka",
  "settings.eet.setup.intro.login.title": "Přihlášení do MOJE daně",
  "settings.eet.setup.intro.needs": "Co budete potřebovat",
  "settings.eet.setup.intro.scope":
    "Od 1. 1. 2027 se evidují platby přijaté osobně nebo v provozovně: hotovost, karta i QR platba. Platby přijaté jen na dálku (e-shop) se neevidují.",
  "settings.eet.setup.intro.start": "Začít",
  "settings.eet.setup.intro.time.description":
    "Kdo se na portál přihlašuje poprvé, čeká na aktivaci až 48 hodin",
  "settings.eet.setup.intro.time.title": "Asi 10 minut",
  "settings.eet.setup.intro.title": "Musím evidovat?",
  "settings.eet.setup.intro.trial": "Nejdřív vyzkoušet nanečisto",
  "settings.eet.setup.intro.trialFailed":
    "Testovací certifikáty se nepodařilo načíst. Zkuste to později.",
  "settings.eet.setup.intro.trialNote":
    "Nanečisto jdou tržby jen do testovacího prostředí finanční správy.",
  "settings.eet.setup.login.description":
    "Číslo provozovny i certifikát vydává finanční správa na svém portálu. Návod vás provede krok za krokem.",
  "settings.eet.setup.login.step1":
    "Na portálu vyberte, jak se přihlásíte: bankovní identita, eObčanka, Mobilní klíč nebo datová schránka.",
  "settings.eet.setup.login.step2":
    "Vidíte tlačítko {button}? Vaše daňová schránka ještě není aktivní. Klikněte na něj.",
  "settings.eet.setup.login.wait":
    "Aktivace trvá až 48 hodin. Až bude hotová, vraťte se sem. {appName} si pamatuje, kde jste skončili.",
  "settings.eet.setup.phone.change": "Změnit",
  "settings.eet.setup.phone.description":
    "Vyberte stažený soubor a vložte heslo, které jste zkopírovali na portálu.",
  "settings.eet.setup.phone.passwordHint":
    "Po uložení certifikátu heslo ze schránky smažeme.",
  "settings.eet.setup.phone.paste": "Vložit",
  "settings.eet.setup.phone.pick": "Vybrat soubor",
  "settings.eet.setup.phone.title": "Nahrajte certifikát",
  "settings.eet.setup.phone.upload": "Nahrát certifikát",
  "settings.eet.setup.phone.wrongPassword":
    "Heslo k tomuto souboru nesedí. Na portálu ho zkopírujte znovu ikonou vedle hesla.",
  "settings.eet.setup.portal.host": "mojedane.gov.cz",
  "settings.eet.setup.portal.name": "MOJE daně",
  "settings.eet.setup.portal.open": "Otevřít",
  "settings.eet.setup.result.check":
    "Je to vaše DIČ? Pokud ne, stáhli jste certifikát jiného podnikatele.",
  "settings.eet.setup.result.continue": "Pokračovat",
  "settings.eet.setup.result.eic": "DIČ",
  "settings.eet.setup.result.label": "Označení",
  "settings.eet.setup.result.title": "Certifikát je v pořádku",
  "settings.eet.setup.result.validTo": "Platí do",
  "settings.eet.setup.unit.description":
    "Evidenční jednotka je vaše provozovna. Portál jí přidělí číslo a to pak opíšete sem.",
  "settings.eet.setup.unit.fixed": "pro kavárnu, bistro nebo obchod",
  "settings.eet.setup.unit.hint":
    "Najdete ho v seznamu jednotek na záložce {tab}.",
  "settings.eet.setup.unit.mobile": "pro stánek nebo food truck",
  "settings.eet.setup.unit.save": "Uložit a pokračovat",
  "settings.eet.setup.unit.step1": "Na záložce {tab} klikněte na {button}.",
  "settings.eet.setup.unit.step2": "Druh evidenční jednotky:",
  "settings.eet.setup.unit.step3":
    "Převažující druh činnosti: začněte psát a vyberte z nabídky.",
  "settings.eet.setup.unit.step4": "Název je nepovinný. Můžete vložit tento:",
  "settings.eet.setup.unit.step5": "U otázky „{question}“ zvolte {answer}.",
  "settings.eet.setup.unit.step6":
    "Adresu najdete přes {search} a {select}. Nakonec klikněte na {finish}.",
  "settings.eet.setup.unit.warning":
    "Číslo z MOJE daně má aspoň dvě číslice a končí 1 až 4. Zkontrolujte ho. Uložit ho ale můžete.",
  "settings.eet.tip.business.description":
    "Eviduje se celá platba včetně spropitného.",
  "settings.eet.tip.business.title": "Spropitné patří podniku",
  "settings.eet.tip.description":
    "Jestli je spropitné součástí evidované tržby, záleží na tom, komu patří. Spropitné, které je příjmem podniku, se ze zákona eviduje. Spropitné, které patří zaměstnancům, se evidovat nemusí. Změna platí pro platby přijaté od té chvíle.",
  "settings.eet.tip.employees.description":
    "Eviduje se platba bez spropitného.",
  "settings.eet.tip.employees.title": "Spropitné patří zaměstnancům",
  "settings.eet.tip.label": "Spropitné patří",
  "settings.eet.tip.note":
    "Povinný kuvert ani servisní poplatek nejsou spropitné. Účtujte je jako běžnou položku na účtu, do tržby se započítají vždy.",
  "settings.eet.tip.title": "Spropitné",
  "settings.eet.certificate.expiredOn": "vypršel {date}",
  "settings.eet.certificate.upload": "Nahrát",
  "settings.eet.certificate.validUntil": "platí do {date}",
  "settings.eet.certificate.test": "testovací",
  "settings.eet.portal.title": "Údaje z portálu MOJE daně",
  "settings.eet.portal.where": "Kde je najdu?",
  "settings.eet.connection.title": "Spojení s EET",
  "settings.eet.connection.test": "Otestovat",
  "settings.eet.connection.testing": "Ověřuji",
  "settings.eet.connection.never": "Ještě neověřeno",
  "settings.eet.connection.lastVerified": "Naposledy ověřeno {when}",
  "settings.eet.connection.lastTried": "Naposledy zkoušeno {when}",
  "settings.eet.connection.result.verified": "Ověřeno",
  "settings.eet.connection.result.warning": "S varováním",
  "settings.eet.connection.result.unanswered": "Bez odpovědi",
  "settings.eet.connection.result.rejected": "Odmítnuto",
  "settings.eet.connection.details": "Podrobnosti",
  "settings.eet.partial.change": "Změnit",
  "settings.eet.partial.noDocument": "bez dokladu",
  "settings.eet.partial.none": "Neeviduje se žádná platba",
  "settings.eet.partial.title": "Neevidují se všechny platby",
  "settings.eet.enabled.startsOn": "Tržby se začnou odesílat {date}.",
  "settings.eet.establishment.empty": "Zadat",
  "settings.eet.status.checkUnit":
    "Zkontrolujte číslo evidenční jednotky z MOJE daně.",
  "settings.eet.status.verifyAgain": "Zkontrolovat znovu",
  "settings.eet.status.expired.description":
    "Platnost certifikátu skončila {date}.",
  "settings.eet.status.expired.title": "Tržby se neevidují",
  "settings.eet.status.reporting.title": "EET funguje",
  "settings.eet.status.reporting.description":
    "Tržby se posílají finanční správě.",
  "settings.eet.status.reporting.startsOn":
    "Tržby se začnou evidovat v EET {date}.",
  "settings.eet.status.scheduled.title": "Vše připraveno",
  "settings.eet.status.none.title": "EET zatím není nastavené",
  "settings.eet.status.none.description":
    "Doplňte {missing}. Pak evidenci zapnete.",
  "settings.eet.status.unanswered.off":
    "Zkuste spojení za chvíli otestovat znovu.",
  "settings.eet.status.unanswered.title": "EET teď neodpovídá",
  "settings.eet.status.unanswered.description":
    "Platby přijímejte dál. Tržby se odešlou samy, až EET odpoví.",
  "settings.eet.status.ready.title": "Připraveno k zapnutí",
  "settings.eet.status.ready.description":
    "Certifikát i číslo jednotky jsou vyplněné. Stačí zapnout evidenci.",
  "settings.eet.status.newCertificate": "Nahrát nový certifikát",
  "settings.eet.status.otherCertificate": "Nahrát jiný certifikát",
  "settings.eet.status.unconfirmed.description":
    "Platby jsou zaplacené. Tržby se odešlou znovu samy.",
  "settings.eet.status.unconfirmed.title": "Tržby čekající na EET: {count}",
  "settings.eet.status.verification.title": "Zkušební zpráva neprošla",
  "settings.eet.status.verification.unit.title": "Zkontrolujte číslo jednotky",
  "settings.eet.status.verification.certificate.title":
    "Zkontrolujte certifikát",
  "settings.eet.status.verification.clock.title": "Zkontrolujte čas v telefonu",
  "settings.eet.tip.business.short": "Podniku",
  "settings.eet.tip.employees.short": "Zaměstnancům",
  "settings.eet.tip.explain": "Co to znamená",
  "settings.eet.title": "EET",
  "settings.eet.unconfirmed.description": "Tržby, které EET zatím nepotvrdila.",
  "settings.eet.unconfirmed.empty": "EET potvrdila všechny tržby.",
  "settings.eet.unconfirmed.reversal": "Storno {amount}",
  "settings.eet.unconfirmed.title": "Nepotvrzené tržby",
  "settings.evoluExport.action": "Exportovat",
  "settings.evoluExport.action.pending": "Exportuji...",
  "settings.evoluExport.confirm.description":
    "Export bude uložený bez anonymizace.",
  "settings.evoluExport.confirm.label":
    "Rozumím, že export může obsahovat citlivá data.",
  "settings.evoluExport.database.app": "Aplikační databáze",
  "settings.evoluExport.description":
    "Export lokálních Evolu databází pro zálohu a podporu",
  "settings.evoluExport.destination.capacitor":
    "Soubor předáte přes nabídku sdílení, kde zvolíte, kam ho poslat.",
  "settings.evoluExport.destination.web": "Soubory stáhne tento prohlížeč.",
  "settings.evoluExport.format.description":
    "Každá vybraná databáze se exportuje jako surový SQLite soubor.",
  "settings.evoluExport.format.sqlite": "SQLite",
  "settings.evoluExport.options.description":
    "Vyberte, které lokální databáze se mají zahrnout.",
  "settings.evoluExport.options.format": "Formát",
  "settings.evoluExport.options.title": "Nastavení exportu",
  "settings.evoluExport.status.createdAt": "Vytvořeno {createdAt}",
  "settings.evoluExport.status.error": "Export selhal.",
  "settings.evoluExport.status.handedOff":
    "Sdílecí nabídka byla zavřena. Ověřte, že soubor dorazil, než se na tuto zálohu spolehnete.",
  "settings.evoluExport.status.success": "Export dokončen.",
  "settings.evoluExport.status.title": "Stav exportu",
  "settings.evoluExport.title": "Evolu Export",
  "settings.evoluExport.warning.businessData": "obchodní data",
  "settings.evoluExport.warning.description":
    "Úplný export databází může obsahovat data, která umožňují přístup k prostředkům, integracím nebo soukromé obchodní historii. Exportované soubory ukládejte bezpečně a sdílejte je jen s důvěryhodnými příjemci.",
  "settings.evoluExport.warning.localConfiguration":
    "lokální konfigurace aplikace a nastavení synchronizace",
  "settings.evoluExport.warning.payments": "účty, platby a transakce",
  "settings.evoluExport.warning.secrets":
    "mnemoniky peněženek, obnovovací fráze a API tokeny",
  "settings.evoluExport.warning.title": "Citlivý export",
  "settings.evoluExport.warning.walletMetadata":
    "metadata související s peněženkou",
  "settings.fiat.czk.title": "Česká koruna",
  "settings.fiat.eur.title": "Euro",
  "settings.fiat.usd.title": "Americký dolar",
  "settings.fiatBankAccount.advanced": "Pokročilé volby",
  "settings.fiatBankAccount.currency.description":
    "Platby v této měně mohou použít tento bankovní účet.",
  "settings.fiatBankAccount.currency.label": "Měna bankovního účtu",
  "settings.fiatBankAccount.enabled.label": "Povolit fiat bankovní účet",
  "settings.fiatBankAccount.form.description":
    "Aplikace teď používá jeden deterministický fiat bankovní účet.",
  "settings.fiatBankAccount.form.title": "Údaje bankovního účtu",
  "settings.fiatBankAccount.iban.description":
    "Zadejte české číslo účtu, například 123456789/0100, nebo IBAN. Uložená hodnota se normalizuje na IBAN.",
  "settings.fiatBankAccount.iban.format.bban": "Číslo účtu",
  "settings.fiatBankAccount.iban.format.iban": "IBAN",
  "settings.fiatBankAccount.iban.invalid":
    "Zadejte platný IBAN nebo české číslo účtu.",
  "settings.fiatBankAccount.iban.label": "Číslo účtu nebo IBAN",
  "settings.fiatBankAccount.iban.required":
    "Zadejte IBAN nebo číslo účtu, nebo bankovní převod vypněte.",
  "settings.fiatBankAccount.iban.unknownBank":
    "Neznámá banka — nepodařilo se rozpoznat, ke které bance účet patří",
  "settings.fiatBankAccount.qrFormat.description":
    "Tento formát se u bankovních QR plateb zobrazí jako první.",
  "settings.fiatBankAccount.qrFormat.label": "Výchozí formát QR",
  "settings.fiatBankAccount.qrFormat.payBySquare1_0_0":
    "Pay by square 1.0 (Slovensko)",
  "settings.fiatBankAccount.qrFormat.payBySquare1_2_0":
    "Pay by square 1.2 (Slovensko)",
  "settings.fiatBankAccount.qrFormat.spayd": "SPAYD (Česko)",
  "settings.fioPlugin.active.description":
    "Když je plugin zapnutý, kontroluje transakce Fio banky pro fiat bankovní účet.",
  "settings.fioPlugin.active.label": "Povolit Fio plugin",
  "settings.fioPlugin.description":
    "Nastavení tokenů pro synchronizaci transakcí z Fio banky",
  "settings.fioPlugin.form.description":
    "Plugin teď používá deterministický fiat bankovní účet.",
  "settings.fioPlugin.form.title": "Základní nastavení",
  "settings.fioPlugin.interval.description":
    "Jak často má plugin kontrolovat nové transakce.",
  "settings.fioPlugin.interval.invalid": "Zadejte celé číslo větší než nula.",
  "settings.fioPlugin.interval.label": "Sekund mezi kontrolami",
  "settings.fioPlugin.lastSyncedDate.description":
    "Lokální zarážka synchronizace. Pokud ještě neexistuje, použije se včerejší datum.",
  "settings.fioPlugin.lastSyncedDate.invalid": "Zadejte platné datum.",
  "settings.fioPlugin.lastSyncedDate.label": "Poslední synchronizované datum",
  "settings.fioPlugin.nativeRuntimeWarning.description":
    "Fio banka nedovolí prohlížeči volat své API, takže se tady automatické kontroly plateb Fio nespustí. Povolte proxy pro připojené služby v nastavení soukromí, nebo použijte mobilní aplikaci {appName}.",
  "settings.fioPlugin.nativeRuntimeWarning.title": "Fio tu potřebuje proxy",
  "settings.fioPlugin.syncLookbackDays.description":
    "Kolik dní před poslední lokální zarážkou se má znovu kontrolovat.",
  "settings.fioPlugin.syncLookbackDays.invalid":
    "Zadejte celé číslo větší než nula.",
  "settings.fioPlugin.syncLookbackDays.label": "Dny zpětné kontroly",
  "settings.fioPlugin.notFioIbanShort": "Účet není u Fio banky.",
  "settings.fioPlugin.notFioIbanWarning":
    "Tento IBAN nepatří k účtu u Fio banky, plugin proto jeho platby nenajde.",
  "settings.fioPlugin.title": "Fio plugin",
  "settings.fioPlugin.token.description":
    "Nechte prázdné, pokud chcete uložit jen základní nastavení.",
  "settings.fioPlugin.token.invalid":
    "Zadejte token dlouhý maximálně 255 znaků.",
  "settings.fioPlugin.token.label": "Fio API token",
  "settings.fioPlugin.token.required":
    "Při vytváření pluginu je první token povinný.",
  "settings.fioPlugin.tokens.active": "Aktivní",
  "settings.fioPlugin.tokens.add.description":
    "Ukládá se samostatně, takže nastavení výše se dá měnit bez přepsání tokenu. Sync job prochází všechny uložené tokeny.",
  "settings.fioPlugin.tokens.add.saved": "Fio API token přidán.",
  "settings.fioPlugin.tokens.add.submit": "Přidat token",
  "settings.fioPlugin.tokens.add.title": "Přidat token",
  "settings.fioPlugin.tokens.description":
    "Uložené tokeny se používají při kontrole transakcí účtu.",
  "settings.fioPlugin.tokens.empty": "Nejsou uložené žádné tokeny.",
  "settings.fioPlugin.tokens.item": "Fio API token",
  "settings.fioPlugin.tokens.remove": "Odebrat",
  "settings.fioPlugin.tokens.remove.confirm.title": "Odebrat token?",
  "settings.fioPlugin.tokens.remove.confirm.description":
    "Synchronizace přestane token {token} používat. Chcete-li ho znovu použít, přidejte ho znovu.",
  "settings.fioPlugin.tokens.remove.confirm.confirm": "Odebrat",
  "settings.fioPlugin.tokens.remove.confirm.cancel": "Zrušit",
  "settings.fioPlugin.tokens.title": "Tokeny",
  "settings.monetaPlugin.title": "MONETA Plugin",
  "settings.monetaPlugin.description":
    "Automaticky potvrzovat převody na účet u MONETA Money Bank",
  "settings.monetaPlugin.status.on": "Zapnuto",
  "settings.monetaPlugin.status.off": "Vypnuto",
  "settings.monetaPlugin.nativeRuntimeWarning.title":
    "MONETA tu potřebuje proxy",
  "settings.monetaPlugin.nativeRuntimeWarning.description":
    "MONETA nepustí prohlížeč ke svému API. Povolte proxy pro připojené služby v nastavení soukromí, nebo připojte token v mobilní aplikaci {appName}, potvrzené platby pak uvidí i tento terminál.",
  "settings.monetaPlugin.notMonetaIbanWarning":
    "Bankovní účet není u MONETA Money Bank (kód banky 0600), takže není co připojit.",
  "settings.monetaPlugin.connect.title": "Připojit token",
  "settings.monetaPlugin.connect.replaceTitle": "Připojit jiný token",
  "settings.monetaPlugin.connect.description":
    "Token vytvoříte v Internet Bance MONETA v Nastavení › Správa API tokenů s právy „Pasivní – pouze náhled“. {appName} si u banky ověří, že token vidí tento účet.",
  "settings.monetaPlugin.connect.submit": "Připojit",
  "settings.monetaPlugin.connect.saved": "Token MONETA připojen.",
  "settings.monetaPlugin.connect.error.unauthorized":
    "Banka token odmítla. Zkontrolujte, že je zkopírovaný celý a nebyl zrušen.",
  "settings.monetaPlugin.connect.error.accountNotVisible":
    "Token funguje, ale nevidí účet {iban}. Vytvořte ho pro tento účet.",
  "settings.monetaPlugin.connect.error.rateLimited":
    "Token dnes vyčerpal dotazy do banky. Zkuste to zítra.",
  "settings.monetaPlugin.connect.error.unreachable":
    "Banka neodpovídá. Zkontrolujte připojení a zkuste to znovu.",
  "settings.monetaPlugin.connect.error.unexpected":
    "Banka odpověděla neočekávaně. Zkuste to později.",
  "settings.monetaPlugin.token.label": "API token MONETA",
  "settings.monetaPlugin.token.required": "Vložte token z Internet Banky.",
  "settings.monetaPlugin.connected.title": "Připojený účet",
  "settings.monetaPlugin.connected.iban": "Účet",
  "settings.monetaPlugin.connected.token": "Token",
  "settings.monetaPlugin.connected.ibanMismatch":
    "Token byl připojen pro účet {iban}, ne pro současný bankovní účet. Připojte token pro současný účet.",
  "settings.monetaPlugin.settings.title": "Nastavení synchronizace",
  "settings.monetaPlugin.active.label": "Automaticky potvrzovat platby",
  "settings.monetaPlugin.active.description":
    "Kontroluje příchozí převody na pozadí a během čekání na platbu.",
  "settings.monetaPlugin.interval.label": "Sekundy mezi kontrolami na pozadí",
  "settings.monetaPlugin.interval.description":
    "Čekající platba se kontroluje po několika sekundách bez ohledu na toto nastavení.",
  "settings.monetaPlugin.interval.invalid": "Zadejte celé číslo, alespoň 60.",
  "settings.monetaPlugin.interval.estimate":
    "Zhruba {calls} dotazů denně na zařízení z {limit}, které banka povolí všem zařízením dohromady.",
  "settings.monetaPlugin.lastSyncedDate.label": "Datum poslední synchronizace",
  "settings.monetaPlugin.lastSyncedDate.description":
    "Odkud synchronizace na pozadí pokračuje. Bez něj se načtou poslední dva měsíce.",
  "settings.monetaPlugin.lastSyncedDate.invalid": "Zadejte platné datum.",
  "settings.monetaPlugin.disconnect.action": "Odpojit",
  "settings.monetaPlugin.disconnect.confirm.title": "Odpojit MONETU?",
  "settings.monetaPlugin.disconnect.confirm.description":
    "{appName} přestane token používat na všech zařízeních a přestane potvrzovat převody. Už potvrzené platby zůstanou, jak jsou. Token zůstane v šifrované historii synchronizace, proto ho zrušte i v MONETA Internet Bance.",
  "settings.monetaPlugin.disconnect.confirm.confirm": "Odpojit",
  "settings.monetaPlugin.disconnect.confirm.cancel": "Zrušit",
  "settings.keypadTiles.title": "Dlaždice numpadu",
  "settings.keypadTiles.description":
    "Dlaždice pod numpadem prodají zadanou částku jako svou položku: na doklad jde její název, sazba DPH a činnost.",
  "settings.keypadTiles.value.builtIn": "Výchozí",
  "settings.keypadTiles.add": "Přidat dlaždici",
  "settings.keypadTiles.reorder.aria": "Přetažením přesunete {name}",
  "settings.keypadTiles.moveUp.aria": "Posunout {name} nahoru",
  "settings.keypadTiles.moveDown.aria": "Posunout {name} dolů",
  "settings.keypadTiles.reset": "Obnovit výchozí dlaždice",
  "settings.keypadTiles.reset.confirm.title": "Obnovit výchozí dlaždice?",
  "settings.keypadTiles.reset.confirm.description":
    "Položky zmizí z numpadu a zůstanou v katalogu.",
  "settings.keypadTiles.reset.confirm.confirm": "Obnovit",
  "settings.keypadTiles.reset.confirm.cancel": "Zrušit",
  "settings.keypadTiles.more": "Další možnosti",
  "settings.keypadTiles.new.title": "Nová dlaždice",
  "settings.keypadTiles.edit.title": "Upravit dlaždici",
  "settings.keypadTiles.name.label": "Název",
  "settings.keypadTiles.name.invalid": "Zadejte název.",
  "settings.keypadTiles.rate.label": "Sazba DPH",
  "settings.keypadTiles.rate.required": "Zvolte sazbu DPH.",
  "settings.keypadTiles.save": "Uložit",
  "settings.keypadTiles.delete": "Smazat dlaždici",
  "settings.keypadTiles.delete.confirm.title": "Smazat dlaždici {name}?",
  "settings.keypadTiles.delete.confirm.description":
    "Dlaždice zmizí z numpadu a její položka z katalogu.",
  "settings.keypadTiles.delete.confirm.lastDescription":
    "Dlaždice zmizí z numpadu a její položka z katalogu. Bez vlastních dlaždic nabídne numpad zase výchozí dlaždice.",
  "settings.keypadTiles.delete.confirm.confirm": "Smazat",
  "settings.keypadTiles.delete.confirm.cancel": "Zrušit",
  "settings.generalItems.title": "Druhy zboží",
  "settings.homeScreen.atLeastOneMode":
    "Nechte zapnutý aspoň jeden mód — hlavní obrazovka musí mít co zobrazit.",
  "settings.homeScreen.keypadTiles.numpadOff":
    "Dlaždice jsou jen v módu {mode}. Zapněte ho výše.",
  "settings.homeScreen.modes.description":
    "Vyberte, mezi kterými zobrazeními lze na hlavní obrazovce přepínat. Když necháte zapnuté jen jedno, přepínač zmizí.",
  "settings.homeScreen.modes.title": "Módy",
  "settings.homeScreen.numpad.description":
    "Zadejte částku a rovnou ji naúčtujte.",
  "settings.homeScreen.pos.description":
    "Stoly a otevřené účty, účtované z katalogu.",
  "settings.homeScreen.title": "Hlavní obrazovka",
  "catalog.items.add": "Přidat položku",
  "catalog.items.category.all": "Vše",
  "catalog.items.category.uncategorized": "Bez kategorie",
  "catalog.items.delete": "Smazat položku",
  "catalog.items.delete.confirm.cancel": "Zrušit",
  "catalog.items.delete.confirm.confirm": "Smazat",
  "catalog.items.delete.confirm.description":
    "Účty a platby, ve kterých byla položka {name} už použita, si ponechají vlastní kopii, ale nebude ji možné přidat do nových.",
  "catalog.items.delete.confirm.title": "Smazat položku {name}?",
  "catalog.items.description": "Správa prodávaných produktů a služeb",
  "catalog.items.empty.description":
    "Přidejte produkty nebo služby, které prodáváte, abyste je mohli rychle přidávat do účtu.",
  "catalog.items.empty.title": "Zatím žádné položky",
  "catalog.items.emptySearch": "Hledání nenašlo žádné položky.",
  "catalog.items.form.card.description":
    "Název, cena a nepovinný popis zobrazený při přidávání položky do účtu.",
  "catalog.items.form.card.title": "Detaily",
  "catalog.items.form.cancel": "Zrušit",
  "catalog.items.form.category.label": "Kategorie",
  "catalog.items.form.category.none": "Bez kategorie",
  "catalog.items.form.currency.label": "Měna",
  "catalog.items.form.done": "Hotovo",
  "catalog.items.form.customName.description":
    "Pokladna při každém prodeji nabídne název k úpravě.",
  "catalog.items.form.customName.label": "Vlastní název",
  "catalog.items.form.customPrice.description":
    "Pokladna se při každém prodeji zeptá na cenu za jednotku.",
  "catalog.items.form.customPrice.label": "Vlastní cena",
  "catalog.items.form.customUnitQuantity.description":
    "Pokladna se při každém prodeji zeptá na množství.",
  "catalog.items.form.customUnitQuantity.label": "Vlastní množství",
  "catalog.items.form.favorite.label": "Oblíbená",
  "catalog.items.form.favorite.description":
    "Při prodeji se nabídne mezi oblíbenými.",
  "catalog.items.form.keypadTile.note": "Položka je dlaždicí numpadu.",
  "catalog.items.form.keypadTile.leaves": "Položka zmizí z numpadu.",
  "catalog.items.form.description.invalid":
    "Popis je příliš dlouhý (max. 255 znaků).",
  "catalog.items.form.description.label": "Popis",
  "catalog.items.form.description.placeholder": "Nepovinné",
  "catalog.items.form.discount.description":
    "Odečte se od účtu. Nemá sazbu DPH: rozpočítá se na zboží účtu poměrně k jeho cenám.",
  "catalog.items.form.discount.existing":
    "Tato položka je sleva: částka se odečte od účtu. Jestli je položka sleva, jde nastavit jen při jejím přidání.",
  "catalog.items.form.discount.label": "Sleva",
  "catalog.items.form.internalDescription.invalid":
    "Interní popis je příliš dlouhý (max. 255 znaků).",
  "catalog.items.form.internalDescription.label": "Interní popis",
  "catalog.items.form.internalDescription.placeholder":
    "Nepovinné – viditelné pouze pro personál",
  "catalog.items.form.internalName.hint":
    "Zobrazí se personálu místo veřejného názvu. Zákazníci na účtu stále vidí veřejný název a popis.",
  "catalog.items.form.internalName.invalid":
    "Interní název je příliš dlouhý (max. 255 znaků).",
  "catalog.items.form.internalName.label": "Interní název",
  "catalog.items.form.internalName.placeholder":
    "Nepovinné – zobrazí se personálu místo veřejného názvu",
  "catalog.items.form.invalidId": "Neplatné ID položky.",
  "catalog.items.form.name.invalid": "Zadejte název.",
  "catalog.items.form.name.label": "Název",
  "catalog.items.form.name.placeholder": "např. Káva",
  "catalog.items.form.notFound": "Tato položka už neexistuje.",
  "catalog.items.form.price.discountWithTaxRate": "Sleva nemá sazbu DPH.",
  "catalog.items.form.price.discountInvalid":
    "Zadejte částku, kterou sleva odečte.",
  "catalog.items.form.price.invalid": "Zadejte platnou cenu.",
  "catalog.items.form.price.label": "Cena",
  "catalog.items.form.price.missing":
    "Zadejte cenu, nebo zapněte Vlastní cenu.",
  "catalog.items.form.price.signChange":
    "Ze slevy nejde udělat položku ani z položky slevu. Přidejte novou položku.",
  "catalog.items.form.price.withoutTaxRate":
    "Vyberte sazbu DPH. Se zapnutými daňovými doklady ji potřebuje každá položka.",
  "catalog.items.form.price.zeroWithoutTaxRate":
    "Položka zdarma potřebuje sazbu DPH. Vyberte ji, nebo zadejte cenu.",
  "catalog.items.form.section.records": "Evidence",
  "catalog.items.form.section.staff": "Pro personál",
  "catalog.items.form.save.create": "Přidat položku",
  "catalog.items.form.saved.create": "Položka byla přidána.",
  "catalog.items.form.scanCode.duplicate": "Už je přiřazen položce {name}.",
  "catalog.items.form.scanCode.invalid": "Zadejte platný kód.",
  "catalog.items.form.scanCode.label": "Kód pro skenování",
  "catalog.items.form.scanCode.placeholder": "např. 8594001234567",
  "catalog.items.form.scanCode.scan.aria": "Naskenovat kód",
  "catalog.items.form.sku.invalid": "SKU je příliš dlouhé (max. 255 znaků).",
  "catalog.items.form.sku.label": "SKU",
  "catalog.items.form.sku.placeholder": "Nepovinné",
  "catalog.items.form.taxRate.description":
    "Uplatní se na účtech a platbách po použití této položky. Sazby spravujte v Nastavení › Daňové sazby.",
  "catalog.items.form.taxRate.label": "Daňová sazba",
  "catalog.items.form.taxRate.none": "Bez daňové sazby",
  "catalog.items.form.title.create": "Přidat položku",
  "catalog.items.form.title.edit": "Upravit položku",
  "catalog.items.form.unit.description": "Cena platí za jednu jednotku.",
  "catalog.items.form.unit.label": "Jednotka",
  "catalog.items.form.unitQuantity.description":
    "Kolik přidá jedno klepnutí. Prázdné pole přidá 1.",
  "catalog.items.form.unitQuantity.label": "Množství",
  "catalog.items.form.unitQuantity.invalid":
    "Zadejte celé kusy, u jiné jednotky nejvýš tři desetinná místa.",
  "catalog.items.priceAtSale": "Cena při prodeji",
  "catalog.items.onKeypad": "Na numpadu",
  "catalog.items.search": "Hledat položky...",
  "catalog.items.search.clear.aria": "Vymazat hledání",
  "catalog.items.title": "Položky",
  "catalog.items.withoutTaxRate": "Bez sazby DPH",
  "settings.language.locale.czech.title": "Česko",
  "settings.language.locale.description":
    "Vyberte regionální formát pro data, čísla a měny.",
  "settings.language.locale.english.title": "Spojené státy",
  "settings.language.locale.slovak.title": "Slovensko",
  "settings.language.locale.vietnamese.title": "Vietnam",
  "settings.language.locale.title": "Regionální formát",
  "settings.language.mode.description":
    "Vyberte jazyk, který má aplikace používat.",
  "settings.language.mode.title": "Jazyk aplikace",
  "settings.language.title": "Jazyk a region",
  "settings.legalEntity.country.label": "Země",
  "settings.legalEntity.country.placeholder": "Vyberte zemi",
  "settings.legalEntity.currency.description":
    "Fiat měna, ve které se ve výchozím stavu vytvářejí platby.",
  "settings.legalEntity.currency.label": "Měna",
  "settings.legalEntity.description":
    "Země, měna a plátcovství DPH vašeho podniku.",
  "settings.legalEntity.title": "Podnik",
  "settings.legalEntity.vatPayer.description":
    "Přidá daňové sazby k položkám katalogu.",
  "settings.legalEntity.vatPayer.label": "Jsem plátce DPH",
  "settings.documents.title": "Daňové doklady",
  "settings.documents.description":
    "Údaje prodávajícího, které uvádí každý doklad. Zadávají se jednou pro všechna zařízení účtu.",
  "settings.documents.legalName": "Obchodní firma nebo jméno",
  "settings.documents.legalNameAddition": "Dodatek ke jménu (nepovinné)",
  "settings.documents.addressLine": "Ulice a číslo",
  "settings.documents.city": "Obec",
  "settings.documents.postalCode": "PSČ",
  "settings.documents.registrationNumber": "IČO",
  "settings.documents.vatNumber": "DIČ",
  "settings.documents.registerEntry": "Zápis v rejstříku",
  "settings.documents.registerEntryDescription":
    "Tiskne se na každý doklad. Společnost uvede soud, oddíl a vložku, například „C 123456 vedená u Městského soudu v Praze“. Živnostník uvede rejstřík, ve kterém je zapsaný.",
  "settings.documents.soleTrader": "Jste živnostník? Vyplňte:",
  "settings.documents.textInvalid": "Zadejte nejvýše 255 znaků.",
  "settings.documents.registrationNumberInvalid":
    "Toto IČO není platné. IČO má 8 číslic a poslední z nich je kontrolní.",
  "settings.documents.vatNumberInvalid":
    "DIČ začíná písmeny CZ, po kterých následuje 8 až 10 číslic.",
  "settings.documents.missing": "Ještě chybí: {values}",
  "settings.documents.switch": "Vystavovat daňové doklady",
  "settings.documents.issuedFrom": "Doklady se vystavují od {moment}.",
  "settings.documents.notIssued": "Doklady se nevystavují.",
  "settings.documents.stillWaiting":
    "Plateb, které ještě čekají na doklad: {count}. Když doklady vypnete, už se nevystaví.",
  "settings.documents.waitsForIdentity":
    "Doklady se nevystavují, dokud nedoplníte, co chybí.",
  "settings.documents.fillInFirst": "Nejdřív doplňte, co chybí.",
  "settings.documents.switchOffFirst":
    "Nejdřív vypněte doklady. Dokud jsou zapnuté, musí zůstat vyplněný každý údaj, který se na ně tiskne.",
  "settings.documents.vatNumberMissing":
    "Chybí DIČ. Vyplňte ho, než podnik označíte jako plátce DPH.",
  "settings.documents.switchOffToChange":
    "Nejdřív vypněte doklady. Vystavuje je jen český podnik, který účtuje v korunách.",
  "settings.documents.switchOffToChangeRegistrationNumber":
    "Nejdřív vypněte doklady. Dokud jsou zapnuté, IČO zůstává, jak je.",
  "settings.documents.registrationNumberKept": "IČO zůstává, jak bylo.",
  "settings.documents.replaceRegistrationNumber.title": "Změnit IČO?",
  "settings.documents.replaceRegistrationNumber.description":
    "Obchodní firma, sídlo, DIČ a zápis v rejstříku patří podniku s IČO {registrationNumber}. Smažou se.",
  "settings.documents.replaceRegistrationNumber.confirm": "Změnit a smazat",
  "settings.documents.replaceRegistrationNumber.cancel": "Ponechat",
  "settings.documents.registrationNumberFromEetCertificate":
    "IČO je z vašeho certifikátu EET.",
  "settings.documents.aresReading": "Načítám podnik z ARES…",
  "settings.documents.aresFilled":
    "Doplněno z ARES: {values}. Zkontrolujte to.",
  "settings.documents.aresMatches": "ARES uvádí stejné údaje.",
  "settings.documents.aresUnknown":
    "ARES nezná žádný podnik s tímto IČO. Údaje vyplňte sami.",
  "settings.documents.aresUnreachable":
    "ARES se nepodařilo načíst. Údaje vyplňte sami, nebo to zkuste znovu.",
  "settings.documents.aresOffer": "V ARES: {value}",
  "settings.documents.aresTake": "Použít",
  "settings.documents.aresTakeAll": "Použít vše z ARES",
  "settings.documents.aresReadAgain": "Načíst z ARES znovu",
  "settings.business.aresVatPayer": "plátce DPH",
  "settings.business.aresNotVatPayer": "neplátce DPH",
  "settings.business.aresSearchNameTooShort": "Napište aspoň 3 znaky názvu.",
  "settings.business.aresSearchTooBroad":
    "ARES našel příliš mnoho podniků. Napište víc z názvu.",
  "settings.business.aresSearchNone": "ARES nezná žádný podnik tohoto názvu.",
  "settings.business.title": "Podnik",
  "settings.business.company": "Firma",
  "settings.business.countryAndCurrency": "Země a měna",
  "settings.business.countryAndCurrencyDescription":
    "Kde podnik je a v jaké měně prodává. Nezveřejňují se.",
  "settings.business.lookupLabel": "IČO nebo název firmy",
  "settings.business.lookupDescription":
    "Název, sídlo, DIČ, plátcovství DPH a zápis v rejstříku doplníme z registru ARES.",
  "settings.business.search": "Hledat v ARES",
  "settings.business.searching": "Hledám v ARES…",
  "settings.business.fillByHand": "Vyplnit ručně",
  "settings.business.lookupPrivacy":
    "Do ARES odchází jen to, co napíšete, přímo z tohoto zařízení. Údaje pak můžete upravit.",
  "settings.business.registrationNumberShort": "IČO {registrationNumber}",
  "settings.business.registeredOffice": "Sídlo",
  "settings.business.valueMissing": "Chybí",
  "settings.business.yes": "Ano",
  "settings.business.no": "Ne",
  "settings.business.edit": "Upravit",
  "settings.business.loaded":
    "Načteno z ARES. Zkontrolujte, že je to vaše firma.",
  "settings.business.loadedConfirm": "V pořádku",
  "settings.business.notMine": "Není to moje firma",
  "settings.business.aresDiffers": "ARES má jiné údaje: {values}.",
  "settings.business.editTitle": "Údaje firmy",
  "settings.business.identification": "Identifikace",
  "settings.business.name": "Jméno",
  "settings.business.changeRegistrationNumber": "Změnit IČO",
  "settings.business.changeRegistrationNumberDescription":
    "Jiné IČO smaže údaje této firmy a načte nové z ARES. Když se vystavují doklady, nejdřív je vypněte.",
  "settings.business.soleTrader": "Jsem živnostník – vložit větu",
  "settings.business.save": "Uložit",
  "settings.documents.image": "Obrázek na dokladech",
  "settings.documents.imageDescription":
    "PNG nebo JPEG, třeba vaše logo. Tiskne se černobíle na začátku každého dokladu, nejvýš 48 × 30 mm.",
  "settings.documents.imagePreview": "Obrázek, jak se vytiskne",
  "settings.documents.imageNotPngOrJpeg": "Vyberte obrázek PNG nebo JPEG.",
  "settings.documents.imageChoose": "Vybrat obrázek",
  "settings.documents.imageReplace": "Vyměnit obrázek",
  "settings.documents.imageRemove": "Odebrat obrázek",
  "settings.establishment.title": "Provozovna",
  "settings.establishment.description":
    "Místo, kde zákazníci nakupují. Doklady uvádějí její adresu, když se liší od sídla.",
  "settings.establishment.addressLine": "Ulice a číslo",
  "settings.establishment.city": "Obec",
  "settings.establishment.postalCode": "PSČ",
  "settings.receipts.status.onSimplified":
    "Vystavujeme zjednodušené daňové doklady",
  "settings.receipts.status.onReceipts": "Vystavujeme účtenky",
  "settings.receipts.status.onSince":
    "Doklady se vystavují od {moment}. Kterým platbám, nastavíte níže.",
  "settings.receipts.status.business":
    "IČO {registrationNumber} · upravit v Podniku",
  "settings.receipts.off.title": "Daňové doklady jsou vypnuté",
  "settings.receipts.off.description":
    "Zapnuté doklady se vystavují od té chvíle, a to platbám nastaveným níže. Stačí IČO, zbytek načteme z ARES.",
  "settings.receipts.off.switchOn": "Zapnout doklady",
  "settings.receipts.off.wizardHint":
    "Chybí údaje o firmě – otevře se krátký průvodce.",
  "settings.receipts.preview.expand": "Zobrazit celou účtenku",
  "settings.receipts.preview.collapse": "Sbalit náhled",
  "settings.receipts.eetCode.label": "Kód POK na účtence",
  "settings.receipts.eetCode.description":
    "Na účtence není povinný, zákon to nevyžaduje.",
  "settings.receipts.onReceipt": "Na účtence",
  "settings.receipts.onReceiptAhead": "Připravte si účtenku předem",
  "settings.receipts.onReceiptFootnote":
    "Změna platí pro doklady vystavené potom. Vystavené doklady zůstanou, jak byly.",
  "settings.receipts.logo.title": "Logo",
  "settings.receipts.logo.none": "Žádné",
  "settings.receipts.premises.none": "Netiskne se",
  "settings.receipts.premises.description":
    "Sídlo je na účtence vždy, provozovna pod ním jen když ji vyberete.",
  "settings.receipts.premises.dontPrint": "Netisknout",
  "settings.receipts.premises.dontPrintDescription":
    "Na účtence bude jen sídlo",
  "settings.receipts.premises.saveOther": "Uložit a tisknout",
  "settings.receipts.premises.choiceFootnote":
    "Volba se uloží hned. Uložená adresa zůstane, i když vyberete „Netisknout“.",
  "settings.receipts.footer.none": "Žádný",
  "settings.receipts.footer.lines": "Řádky: {count} / {max}",
  "settings.receipts.footer.characters": "Znaky: {count} / 255",
  "settings.receipts.footer.insertThanks": "+ Poděkování",
  "settings.receipts.footer.insertWifi": "+ Wi-Fi",
  "settings.receipts.footer.insertWeb": "+ Web",
  "settings.receipts.footer.wifiText": "Wi-Fi: ",
  "settings.receipts.footer.webText": "www.",
  "settings.receipts.footer.previewTitle": "Takhle se vytiskne",
  "settings.receipts.footer.previewFootnote":
    "Mění se, jak píšete: 32 znaků na řádek, zalomí se u mezery. Vystavené doklady si nechají původní text.",
  "settings.receipts.footer.cancel": "Zrušit",
  "settings.receipts.number.title": "Číslo dokladu",
  "settings.receipts.printing": "Tisk na tomto zařízení",
  "settings.receipts.switchOff.label": "Vypnout daňové doklady…",
  "settings.receipts.switchOff.confirm.title": "Vypnout daňové doklady?",
  "settings.receipts.switchOff.confirm.description":
    "Platby zaplacené od teď doklad nedostanou. Vystavené doklady zůstanou.",
  "settings.receipts.switchOff.confirm.confirm": "Vypnout",
  "settings.receipts.switchOff.confirm.cancel": "Nechat zapnuté",
  "settings.methodPolicy.always": "Vždy",
  "settings.methodPolicy.ask": "Zeptat se",
  "settings.methodPolicy.never": "Nikdy",
  "settings.methodPolicy.perMethod": "Podle způsobu platby",
  "settings.methodPolicy.perMethodDescription":
    "Každý způsob platby nastavíte zvlášť.",
  "settings.documentPolicy.title": "Vystavit doklad",
  "settings.documentPolicy.alwaysDescription":
    "Doklad se vystaví sám hned po zaplacení.",
  "settings.documentPolicy.askDescription":
    "Po zaplacení se obsluha zeptá, jestli platba doklad dostane.",
  "settings.documentPolicy.neverDescription":
    "Sám se nevystaví. Ručně ho vystavíte v detailu platby.",
  "settings.documentPolicy.footnote":
    "Změna platí pro platby zaplacené od jejího uložení. Starší se řídí pravidlem, které platilo při jejich zaplacení.",
  "settings.eetPolicy.title": "Evidovat v EET",
  "settings.eetPolicy.alwaysDescription":
    "Platba s dokladem se sama zaeviduje.",
  "settings.eetPolicy.askDescription":
    "Po zaplacení se obsluha zeptá spolu s dokladem.",
  "settings.eetPolicy.neverDescription": "Platba se v EET nezaeviduje.",
  "settings.eetPolicy.footnote":
    "EET eviduje jen platby, které dostanou daňový doklad.",
  "settings.eetPolicy.documentNever":
    "Tyto platby nedostávají doklad samy, EET eviduje jen ručně vystavené.",
  "settings.eetPolicy.changeInReceipts": "Změnit v Účtenkách",
  "settings.eetPolicy.documentsOff.title":
    "EET je zapnuté, ale doklady jsou vypnuté – nic se neeviduje",
  "settings.eetPolicy.documentsOff.description":
    "EET eviduje jen platby, které dostanou daňový doklad. Dokud jsou doklady vypnuté, žádná tržba se neodešle.",
  "settings.documentNumbering.next.unsaved": "Neuloženo",
  "settings.documentNumbering.save": "Uložit formát",
  "settings.documentNumbering.discard": "Zrušit",
  "settings.documentNumbering.next.label": "Další doklad z tohoto zařízení",
  "settings.documentNumbering.part.period": "Období",
  "settings.documentNumbering.part.code": "Kód zařízení",
  "settings.documentNumbering.part.serial": "Pořadí",
  "settings.documentNumbering.part.codeOwn": "{code} · toto zařízení",
  "settings.documentNumbering.part.codePending": "Přidělí se při první platbě",
  "settings.documentNumbering.part.serialValue": "{serial}. v období",
  "settings.documentNumbering.digits.capacityYearly":
    "Až {count} dokladů za rok",
  "settings.documentNumbering.digits.capacityMonthly":
    "Až {count} dokladů za měsíc",
  "settings.documentNumbering.digits.capacityDaily":
    "Až {count} dokladů za den",
  "settings.documentNumbering.digits.less": "Méně číslic",
  "settings.documentNumbering.digits.more": "Více číslic",
  "settings.documentNumbering.change.title": "Začít novou řadu?",
  "settings.documentNumbering.change.description":
    "V tomto období už doklady vyšly. Další doklad začne novou řadu a účetní ji uvidí jako samostatnou.",
  "settings.documentNumbering.change.last": "Poslední",
  "settings.documentNumbering.change.next": "Další",
  "settings.documentNumbering.change.confirm": "Změnit od dalšího dokladu",
  "settings.documentNumbering.change.cancel": "Ponechat",
  "settings.documentNumbering.codes.last": "poslední {number}",
  "settings.documentNumbering.codes.noneYet":
    "V tomto období zatím žádný doklad",
  "settings.documentNumbering.codes.footnote":
    "Každé zařízení čísluje svou řadou, i bez internetu. Kód dostane při první platbě a nikdy ho nepředá – obnovené zařízení začne s novým.",
  "settings.receipts.title": "Účtenky",
  "settings.receipts.nav.on": "Zapnuto",
  "settings.receipts.nav.off": "Vypnuto",
  "settings.receipts.notOffered":
    "Daňové doklady vystavuje jen český podnik, který prodává v korunách. Zemi a měnu nastavíte v Podniku.",
  "settings.receipts.identityMissing":
    "Doklad musí uvést, kdo prodává. Stačí IČO, zbytek načteme z ARES.",
  "settings.receipts.fillIn": "Doplnit podle IČO",
  "settings.receipts.openBusiness": "Údaje firmy v Podniku",
  "settings.receipts.preview.title": "Takhle vypadá účtenka",
  "settings.receipts.preview.description":
    "Náhled je z vašich údajů a vzorové platby.",
  "settings.receipts.preview.label": "Náhled účtenky",
  "settings.receipts.preview.unavailable":
    "Náhled účtenky se ukáže, až budou údaje o firmě úplné.",
  "settings.receipts.footer.label": "Text v patičce",
  "settings.receipts.footer.placeholder": "Děkujeme za návštěvu!",
  "settings.receipts.footer.invalid": "Zadejte nejvýš {max} řádky a 255 znaků.",
  "settings.receipts.footer.save": "Uložit patičku",
  "settings.receipts.premises.aresReading": "Načítám provozovny z ARES…",
  "settings.receipts.premises.aresNone":
    "ARES u této firmy neuvádí žádnou provozovnu.",
  "settings.receipts.premises.aresHint": "Provozovna podle ARES",
  "settings.receipts.setup.title": "Zapnout doklady",
  "settings.receipts.setup.progress": "Krok {step} z {count}",
  "settings.receipts.setup.icoTitle": "Jaké je IČO vaší firmy?",
  "settings.receipts.setup.icoDescription":
    "Název, sídlo, DIČ, plátcovství DPH a zápis v rejstříku pak načteme z ARES. Nic z toho nemusíte opisovat.",
  "settings.receipts.setup.checkTitle": "Je to vaše firma?",
  "settings.receipts.setup.checkDescription": "Takhle ji uvede každý doklad.",
  "settings.receipts.setup.notMine": "Není to moje firma – zadat jiné IČO",
  "settings.receipts.setup.premisesTitle": "Kde zákazníci nakupují?",
  "settings.receipts.setup.premisesSeat": "Stejná jako sídlo – netisknout",
  "settings.receipts.setup.premisesOther": "Zadat jinou",
  "settings.receipts.setup.premisesFootnote":
    "Vybraná provozovna se bude tisknout na účtence. Tisk jde vypnout v Účtenkách.",
  "settings.receipts.setup.premisesIncomplete":
    "Vyplňte ulici a číslo, obec a PSČ.",
  "settings.receipts.setup.switchOn": "Zapnout doklady od teď",
  "settings.receipts.setup.switchOnDescription":
    "Doklad dostane každá platba zaplacená od této chvíle, pokud v Účtenkách nezvolíte jinak. Starší platby ne.",
  "access.action.switchDocuments": "Zapnout nebo vypnout daňové doklady",
  "settings.paymentAccounts.default": "Výchozí",
  "settings.paymentAccounts.experimental": "Experimentální",
  "settings.paymentAccounts.method.cashRegister": "Hotovost",
  "settings.paymentAccounts.method.iban": "Bankovní převod",
  "settings.paymentAccounts.method.cashu": "Cashu",
  "settings.paymentAccounts.method.cardSwitchio": "Platební karta",
  "settings.paymentAccounts.method.qerkoPayment": "Platba přes Qerko (QR)",
  "settings.paymentAccounts.method.qerkoTerminal": "Platební terminál (Qerko)",
  "settings.paymentAccounts.method.spark": "Bitcoin",
  "settings.paymentAccounts.moveDown.aria": "Posunout {name} dolů",
  "settings.paymentAccounts.moveUp.aria": "Posunout {name} nahoru",
  "settings.paymentAccounts.reorder.aria": "Změnit pořadí: {name}",
  "settings.paymentAccounts.order.description":
    "Zákazník uvidí platební metody v tomto pořadí. První dostupná se otevře automaticky.",
  "settings.paymentAccounts.status.currencyMismatch":
    "Nastaveno v {currency}, aplikace ale používá {appCurrency}",
  "settings.paymentAccounts.status.unavailableHere":
    "V této verzi aplikace zatím není dostupné",
  "settings.paymentAccounts.status.missingIban":
    "Pro zapnutí doplňte bankovní účet",
  "settings.paymentAccounts.title": "Platební metody",
  "settings.documentNumbering.codes.thisDevice": "{device} (toto zařízení)",
  "settings.documentNumbering.codes.title": "Zařízení a jejich řady",
  "settings.documentNumbering.codes.unnamed": "Zařízení bez názvu",
  "settings.documentNumbering.collision.description":
    "{devices} číslují pod jedním kódem, takže můžou dát jedno číslo dvakrát. Dejte tomuto zařízení nový kód.",
  "settings.documentNumbering.collision.takeNew": "Vzít nový kód",
  "settings.documentNumbering.collision.title":
    "Kód {code} používá více zařízení",
  "settings.documentNumbering.description":
    "Kód tohoto zařízení a formát čísel dokladů",
  "settings.documentNumbering.digits.label": "Počet číslic pořadí",
  "settings.documentNumbering.format.footnote":
    "Platí od dalšího dokladu. Účetní čte každý formát jako novou řadu, proto ho nejlépe měňte k 1. lednu.",
  "settings.documentNumbering.format.title": "Formát pro všechna zařízení",
  "settings.documentNumbering.reset.label": "Nová řada začíná",
  "settings.documentNumbering.reset.yearly": "Každý rok",
  "settings.documentNumbering.reset.monthly": "Každý měsíc",
  "settings.documentNumbering.reset.daily": "Každý den",
  "settings.documentNumbering.reset.yearlyDescription": "Číslo obsahuje rok",
  "settings.documentNumbering.reset.monthlyDescription":
    "Číslo obsahuje rok a měsíc",
  "settings.documentNumbering.reset.dailyDescription":
    "Číslo obsahuje rok, měsíc a den",
  "settings.documentNumbering.title": "Číslování dokladů",
  "settings.documentNumbering.year.default.description":
    "Přidat do čísel dokladů celý čtyřciferný rok",
  "settings.documentNumbering.year.default.title": "Celý rok",
  "settings.documentNumbering.year.label": "Rok v čísle",
  "settings.documentNumbering.year.short.description":
    "Přidat do čísel dokladů krátký dvouciferný rok",
  "settings.documentNumbering.year.short.title": "Krátký rok",
  "settings.payments": "Platby",
  "settings.privacy.errorReporting.description":
    "Odesílat hlášení pádů a chyb, aby se daly snadněji opravit. Ve výchozím stavu vypnuto — nic se neodesílá, dokud to nezapnete.",
  "settings.privacy.errorReporting.disable": "Vypnout",
  "settings.privacy.errorReporting.disabled": "Vypnuto",
  "settings.privacy.errorReporting.enable": "Zapnout",
  "settings.privacy.errorReporting.enabled": "Zapnuto",
  "settings.privacy.errorReporting.title": "Hlášení chyb",
  "settings.privacy.productLookup.description":
    "Když naskenujete čárový kód, který v katalogu není, dohledat produkt v Open Food Facts a Open Beauty Facts a předvyplnit jeho název. Naskenovaný kód se těmto službám odešle. Ve výchozím stavu vypnuto.",
  "settings.privacy.productLookup.disable": "Vypnout",
  "settings.privacy.productLookup.disabled": "Vypnuto",
  "settings.privacy.productLookup.enable": "Zapnout",
  "settings.privacy.productLookup.enabled": "Zapnuto",
  "settings.privacy.productLookup.title": "Dohledání produktů",
  "settings.privacy.serviceProxy.title": "Proxy pro připojené služby",
  "settings.privacy.serviceProxy.description":
    "Některé služby (zatím Fio banka a MONETA Money Bank) nedovolí prohlížeči volat své API přímo. Po povolení posílá webová verze tyto požadavky přes server {appNameGen} v EU (Frankfurt). Proxy vidí přístupový token k bance a odpovědi banky: IBAN a pohyby na účtu včetně částek, protiúčtů, jmen plátců, symbolů a zpráv pro příjemce. Nic z toho neukládá, jen to přepošle. Platí jen pro toto zařízení. Ve výchozím stavu vypnuto.",
  "settings.privacy.serviceProxy.nativeNote":
    "Mobilní aplikace volá banky napřímo a proxy nepoužívá, takže tady toto nastavení nic nemění.",
  "settings.privacy.serviceProxy.disable": "Vypnout",
  "settings.privacy.serviceProxy.disabled": "Vypnuto",
  "settings.privacy.serviceProxy.enable": "Zapnout",
  "settings.privacy.serviceProxy.enabled": "Zapnuto",
  "settings.privacy.serviceProxy.openPrivacySettings":
    "Otevřít nastavení soukromí",
  "settings.privacy.aiAssistant.title": "AI asistent",
  "settings.privacy.aiAssistant.description":
    "Asistent odpovídá přes server {appNameGen} a poskytovatele AI, takže vaše dotazy a to, co asistent čte, opouští toto zařízení. Ve výchozím stavu vypnuto.",
  "settings.privacy.aiAssistant.off.title": "Vypnuto",
  "settings.privacy.aiAssistant.off.description":
    "Asistent je skrytý a nic se neodesílá.",
  "settings.privacy.aiAssistant.public.title": "Jen dokumentace a kód",
  "settings.privacy.aiAssistant.public.description":
    "Čte veřejnou dokumentaci a zdrojový kód {appNameGen}. Vaše účty a platby zůstávají v tomto zařízení.",
  "settings.privacy.aiAssistant.all.title": "Včetně mých dat",
  "settings.privacy.aiAssistant.all.description":
    "Čte i vaše účty a platby v tomto zařízení a to, co přečte, odesílá poskytovateli AI.",
  "settings.profile.public.title": "Veřejný profil",
  "settings.profile.public.description":
    "Jméno a obrázek vašeho podniku. Jsou zveřejněné, takže je může vidět kdokoli.",
  "settings.profile.business.description":
    "Země, měna a plátcovství DPH vašeho podniku. Nezveřejňují se.",
  "settings.profile.description":
    "Váš Nostr profil, stejný, jaký pro tuto obnovovací frázi zobrazuje Linky.",
  "settings.profile.loadFailed":
    "Nepodařilo se spojit s žádným Nostr relayem a načíst profil. Zkontrolujte připojení a zkuste to znovu.",
  "settings.profile.name.differs": "Ve zveřejněném profilu je jméno „{name}“.",
  "settings.profile.name.invalid": "Jméno je příliš dlouhé.",
  "settings.profile.name.label": "Jméno",
  "settings.profile.name.placeholder": "Název vašeho obchodu",
  "settings.profile.name.publish": "Zveřejnit",
  "settings.profile.name.unpublished":
    "Jméno je uložené, ale ve veřejném profilu zatím není.",
  "settings.profile.name.usePublished": "Použít „{name}“",
  "settings.profile.npub.copied": "Veřejný klíč zkopírován",
  "settings.profile.npub.copy": "Kopírovat veřejný klíč",
  "settings.profile.npub.copyFailed": "Veřejný klíč se nepodařilo zkopírovat",
  "settings.profile.npub.label": "Veřejný klíč",
  "settings.profile.picture.choose": "Vybrat obrázek",
  "settings.profile.picture.invalid":
    "Tento soubor není obrázek, který prohlížeč umí načíst.",
  "settings.profile.picture.label": "Obrázek",
  "settings.profile.picture.remove": "Odebrat obrázek",
  "settings.profile.retry": "Zkusit znovu",
  "settings.profile.saveFailed":
    "Žádný Nostr relay profil nepřijal. Zkuste to později.",
  "settings.profile.setName": "Nastavte své jméno",
  "settings.profile.title": "Profil",
  "settings.qerkoTerminal.terminal.change": "Změnit terminál",
  "settings.qerkoTerminal.terminal.choose": "Vybrat terminál",
  "settings.qerkoTerminal.terminal.label": "Terminál na tomto zařízení",
  "settings.qerkoTerminal.terminal.none":
    "Na tomto zařízení není vybraný terminál",
  "settings.qerkoTerminal.terminals.choose": "Použít tento terminál",
  "settings.qerkoTerminal.terminals.description":
    "Každé zařízení platí na vlastním terminálu. Tato volba platí jen pro toto zařízení.",
  "settings.qerkoTerminal.terminals.empty":
    "Qerko pro tuto firmu zatím nemá žádný aktivovaný terminál.",
  "settings.qerkoTerminal.terminals.empty.help":
    "Dostupné terminály pro vaši firmu může nastavit jen podpora Qerko. Kontaktujte ji, požádejte o aktivaci terminálu a pak se vraťte a zkuste to znovu.",
  "settings.qerkoTerminal.terminals.failed": "Terminály se nepodařilo načíst.",
  "settings.qerkoTerminal.terminals.keyRejected":
    "Qerko už toto spárování nepřijímá. Možná bylo v Qerku zrušeno. Pro pokračování spárujte znovu.",
  "settings.qerkoTerminal.terminals.keyRejected.action": "Spárovat znovu",
  "settings.qerkoTerminal.terminals.later": "Vybrat později",
  "settings.qerkoTerminal.terminals.platform.physical": "Terminál",
  "settings.qerkoTerminal.terminals.platform.softPos": "SoftPOS",
  "settings.qerkoTerminal.terminals.retry": "Zkusit znovu",
  "settings.qerkoTerminal.terminals.title": "Vyberte terminál",
  "settings.qerkoTerminal.test.action": "Otestovat spojení",
  "settings.qerkoTerminal.test.bankUnreachable":
    "Terminál je připojený, ale nedovolá se zpracovateli plateb.",
  "settings.qerkoTerminal.test.busy":
    "Terminál právě zpracovává jinou operaci.",
  "settings.qerkoTerminal.test.connected": "Terminál je připojený.",
  "settings.qerkoTerminal.test.notActivated":
    "Terminál není v Qerku aktivovaný.",
  "settings.qerkoTerminal.test.notConnected": "Terminál není připojený.",
  "settings.qerkoTerminal.test.running": "Testuji…",
  "settings.qerkoTerminal.test.unknownTerminal":
    "Qerko tento terminál nezná. Vyberte ho znovu.",
  "settings.qerkoTerminal.test.upstreamError":
    "Qerko se k terminálu nepodařilo dovolat.",
  "settings.qerkoTerminal.test.upstreamTimeout": "Terminál neodpověděl včas.",
  "settings.qerkoTerminal.title": "Terminál Qerko",
  "settings.qerkoTerminal.unpair.action": "Zrušit párování",
  "settings.qerkoTerminal.unpair.confirm.cancel": "Zpět",
  "settings.qerkoTerminal.unpair.confirm.confirm": "Zrušit párování",
  "settings.qerkoTerminal.unpair.confirm.description":
    "Platby kartou na terminálu Qerko se vypnou na všech zařízeních. Už přijaté platby zůstanou, jak jsou.",
  "settings.qerkoTerminal.unpair.confirm.title": "Zrušit párování s Qerkem?",
  "settings.qerkoTerminal.unpaired.description":
    "Propojte účet své firmy v Qerku a přijímejte platby kartou na jeho platebních terminálech. Qerko pošle potvrzovací kód na e-mail firmy.",
  "settings.qerkoTerminal.unpaired.title": "Spárovat s Qerkem",
  "settings.security.mnemonic.copied": "Obnovovací fráze zkopírována.",
  "settings.security.mnemonic.copy": "Kopírovat",
  "settings.security.mnemonic.copyError":
    "Obnovovací frázi se nepodařilo zkopírovat.",
  "settings.security.mnemonic.description":
    "Zobrazení obnovovací fráze pro aktivní lokální účet.",
  "settings.security.mnemonic.help":
    "Udržujte tuto frázi v soukromí. Kdo ji zná, může účet obnovit.",
  "settings.security.mnemonic.label": "Obnovovací fráze",
  "settings.security.mnemonic.title": "Obnova účtu",
  "settings.security.mnemonic.warning":
    "Pokud tuto frázi ztratíte, tento účet a jeho data už nikdy nepůjde obnovit – ani nám se to nepodaří.",
  "settings.security.mnemonic.intro":
    "Těchto 20 slov je jediná cesta, jak tento účet dostat na jiné zařízení nebo po ztrátě telefonu. Uložte je do správce hesel nebo na papír — ne do screenshotu ani do chatu. Nikdo, ani {appName}, vám je neobnoví.",
  "settings.security.mnemonic.savePasswords": "Uložit do hesel",
  "settings.security.mnemonic.savePasswords.saved":
    "Obnovovací fráze uložena do správce hesel.",
  "settings.security.mnemonic.savePasswords.unsupported":
    "Tento prohlížeč neumí ukládat do správce hesel. Zkopírujte frázi nebo ji opište.",
  "settings.security.mnemonic.savePasswords.failed":
    "Do správce hesel se uložit nepodařilo.",
  "settings.security.verify.action": "Ověřit zálohu",
  "settings.security.verify.title": "Ověření zálohy",
  "settings.security.verify.description":
    "Zadejte slova {slots} ze své zálohy. Je to volitelné a nic neblokuje.",
  "settings.security.verify.wordLabel": "Slovo {index}",
  "settings.security.verify.submit": "Zkontrolovat",
  "settings.security.verify.cancel": "Zrušit",
  "settings.security.verify.wrong":
    "Slova nesedí s vaší obnovovací frází. Zkontrolujte svůj zápis a zkuste to znovu.",
  "settings.security.verify.success": "Záloha ověřena.",
  "settings.security.verify.status.verified": "Ověřeno {date}",
  "settings.security.verify.status.unverified": "Neověřeno",
  "settings.security.backup.description":
    "Zda je obnovovací fráze zazálohovaná a ověřená.",
  "settings.security.backup.open": "Zálohovat",
  "settings.security.backup.view": "Zobrazit zálohu",
  "settings.security.backup.start": "Zobrazit obnovovací frázi",
  "settings.security.backup.continue": "Mám zapsáno — ověřit",
  "settings.security.verify.skip": "Přeskočit ověření",
  "settings.security.transports.add": "Přidat transport",
  "settings.security.transports.demo":
    "Toto je demo účet: nikdy se nesynchronizuje, takže jeho relaye zůstávají vypnuté.",
  "settings.security.transports.description":
    "Nastavení Evolu WebSocket endpointů pro tento device účet.",
  "settings.security.transports.empty": "Nejsou uložené žádné transporty.",
  "settings.security.transports.footer":
    "Neaktivní transporty zůstanou uložené, ale při otevírání aplikačních dat se ignorují.",
  "settings.security.transports.inactive": "Neaktivní",
  "settings.security.transports.saved": "Transport přidán.",
  "settings.security.transports.status.synced": "Synchronizováno",
  "settings.security.transports.status.syncing": "Synchronizuji…",
  "settings.security.transports.status.connecting": "Připojuji…",
  "settings.security.transports.status.offline": "Offline",
  "settings.security.transports.status.error": "Chyba synchronizace",
  "settings.security.transports.status.errors.version":
    "Aplikace a relay používají nekompatibilní verze. Aktualizujte aplikaci.",
  "settings.security.transports.status.errors.writeKey":
    "Relay odmítl zapisovací klíč tohoto účtu.",
  "settings.security.transports.status.errors.quota":
    "Úložiště tohoto účtu na relayi je plné.",
  "settings.security.transports.status.errors.decrypt":
    "Data z relaye se nepodařilo dešifrovat.",
  "settings.security.transports.status.errors.generic":
    "Synchronizace s tímto relayem selhala.",
  "settings.security.transports.status.lastSynced": "Naposledy {time}",
  "settings.security.transports.status.firstSync": "První synchronizace",
  "settings.security.transports.status.unreachable": "Relay není dostupný",
  "settings.security.transports.status.offlineSince": "Od {time}",
  "settings.security.transports.accountId": "ID účtu",
  "settings.security.transports.toggle": "Synchronizovat přes {url}",
  "settings.security.transports.title": "Evolu transporty",
  "settings.security.transports.url.description":
    "Povolené jsou jen zabezpečené WebSocket URL začínající na wss:.",
  "settings.security.transports.url.invalid": "Zadejte platnou wss URL.",
  "settings.security.transports.url.label": "WebSocket URL",
  "settings.sparkAccount.enabled.label": "Povolit Spark účet",
  "settings.sparkAccount.advanced": "Pokročilé volby",
  "settings.sparkAccount.form.customDescription":
    "{appName} přijímá Spark platby do vaší vlastní peněženky.",
  "settings.sparkAccount.form.description":
    "{appName} tuto Spark peněženku odvodí z klíče pro obnovu účtu.",
  "settings.sparkAccount.form.title": "Spark účet",
  "settings.sparkAccount.mnemonic.description":
    "Mnemonic uchovejte v tajnosti. Kdokoli s ním má přístup ke Spark peněžence.",
  "settings.sparkAccount.mnemonic.label": "Mnemonic peněženky",
  "settings.sparkAccount.privacyMode.description":
    "Zapne režim soukromí Spark peněženky pro Lightning platby.",
  "settings.sparkAccount.privacyMode.label": "Zapnout privacy mode",
  "settings.sparkAccount.privacyMode.loadError":
    "Nastavení privacy mode ve Sparku se nepodařilo načíst.",
  "settings.sparkAccount.privacyMode.loading": "Načítám privacy mode...",
  "settings.sparkAccount.syncPointer.description":
    "Lokální ukazatel synchronizace pro periodické přeskenování historie. Pokud ukazatel ještě neexistuje, použije se dnešní datum; přeskenování se z něj dívá jen 72 hodin zpět.",
  "settings.sparkAccount.syncPointer.invalid": "Zadejte platné datum.",
  "settings.sparkAccount.syncPointer.label": "Poslední synchronizované datum",
  "settings.sparkAccount.wallet.cancel": "Zrušit",
  "settings.sparkAccount.wallet.change": "Změnit peněženku…",
  "settings.sparkAccount.wallet.changeDialog.current":
    "Tuto peněženku už používáte.",
  "settings.sparkAccount.wallet.changeDialog.description":
    "Vyberte peněženku, do které mají chodit nové Spark platby.",
  "settings.sparkAccount.wallet.changeDialog.inUse": "Právě se používá.",
  "settings.sparkAccount.wallet.changeDialog.invalid":
    "Toto není platný mnemonic o 12 slovech.",
  "settings.sparkAccount.wallet.changeDialog.title": "Změnit peněženku",
  "settings.sparkAccount.wallet.changeDialog.wordCount": "{value}/12 slov",
  "settings.sparkAccount.wallet.custom.description":
    "Spark peněženka, kterou přidáte jejím 12slovným mnemonicem.",
  "settings.sparkAccount.wallet.custom.title": "Vlastní peněženka",
  "settings.sparkAccount.wallet.label": "Peněženka",
  "settings.sparkAccount.wallet.payky.description":
    "Odvozená z klíče pro obnovu účtu.",
  "settings.sparkAccount.wallet.payky.title": "Peněženka {appNameGen}",
  "settings.sparkAccount.wallet.switch": "Přepnout",
  "settings.sparkAccount.wallet.warning.funds":
    "Peníze zůstanou v současné peněžence a tady už nebudou vidět. Nejdřív je vyberte, nebo si uschovejte její mnemonic.",
  "settings.sparkAccount.wallet.warning.invoices":
    "Nezaplacené faktury současné peněženky se už nezaznamenají.",
  "settings.supportChat.teamUnavailable":
    "Podpora je teď nedostupná. Zkontrolujte připojení a zkuste to znovu.",
  "settings.supportChat.inbox.unverified":
    "Nepodařilo se ověřit, kam vám může podpora odpovědět, takže zatím nemusí mít jak odpovědět.",
  "settings.supportChat.inbox.publishFailed":
    "Podpora vám zatím nemůže odpovědět: seznam relayí pro odpovědi se nepodařilo zveřejnit.",
  "settings.supportChat.inbox.publishAnyway": "Přesto zveřejnit",
  "settings.supportChat.inbox.confirm.title":
    "Přesto zveřejnit relaye pro odpovědi?",
  "settings.supportChat.inbox.confirm.description":
    "Pokud už váš účet má seznam relayí pro soukromé zprávy, například z Linky, bude nahrazen a zprávy posílané na jeho relaye vám tam nemusí docházet.",
  "settings.supportChat.inbox.confirm.confirm": "Zveřejnit",
  "settings.supportChat.inbox.confirm.cancel": "Zrušit",
  "settings.supportChat.title": "Kontaktovat podporu",
  "settings.supportChat.description": "Napište týmu {appNameGen}",
  "settings.supportChat.empty":
    "Zatím tu nejsou žádné zprávy. Popište, s čím potřebujete pomoct, a tým {appNameGen} vám odpoví tady.",
  "settings.supportChat.loadFailed":
    "Konverzaci se nepodařilo načíst. Zkontrolujte připojení a zkuste to znovu.",
  "settings.supportChat.retry": "Zkusit znovu",
  "settings.supportChat.message.label": "Zpráva",
  "settings.supportChat.message.placeholder": "Napište zprávu…",
  "settings.supportChat.send": "Odeslat",
  "settings.supportChat.sent": "Odesláno",
  "settings.supportChat.sending": "Odesílám…",
  "settings.supportChat.notDelivered": "Nedoručeno. Zkusit znovu",
  "settings.assistant.title": "AI asistent",
  "settings.assistant.description":
    "Zeptejte se na účty, platby a jak {appName} funguje",
  "settings.assistant.empty":
    "Zeptejte se na své účty a platby nebo na to, jak {appName} funguje. Asistent čte vaše data v tomto zařízení a dokumentaci {appNameGen} a odpovídá pomocí poskytovatele AI.",
  "settings.assistant.emptyPublic":
    "Zeptejte se, jak {appName} funguje. Asistent čte dokumentaci a kód {appNameGen}, ne vaše data, a odpovídá pomocí poskytovatele AI.",
  "settings.assistant.suggestion.openBills": "Které účty jsou ještě otevřené?",
  "settings.assistant.suggestion.latestPayments":
    "Jaké byly moje poslední platby?",
  "settings.assistant.suggestion.today": "Kolik dnes přišlo na tržbách?",
  "settings.assistant.suggestion.howSplit": "Jak funguje rozdělení účtu?",
  "settings.assistant.suggestion.howRefund": "Jak vrátím platbu?",
  "settings.assistant.message.label": "Dotaz",
  "settings.assistant.message.placeholder": "Zeptejte se…",
  "settings.assistant.send": "Odeslat",
  "settings.assistant.stop": "Zastavit",
  "settings.assistant.thinking": "Přemýšlím…",
  "settings.assistant.lookingUp.data": "Procházím vaše data…",
  "settings.assistant.lookingUp.docs": "Čtu dokumentaci…",
  "settings.assistant.newConversation": "Nová konverzace",
  "settings.chat.scrollToLatest": "Přejít na nejnovější zprávu",
  "settings.assistant.stopped": "Zastaveno",
  "settings.assistant.failed": "Nepodařilo se odpovědět. Zkusit znovu",
  "settings.support": "Podpora a informace",
  "catalog.tables.add": "Přidat stůl",
  "catalog.tables.delete": "Smazat stůl",
  "catalog.tables.delete.confirm.cancel": "Zrušit",
  "catalog.tables.delete.confirm.confirm": "Smazat",
  "catalog.tables.delete.confirm.description":
    "Uzavřené účty si stůl {name} ponechají, ale nepůjde ho přiřadit k novým.",
  "catalog.tables.delete.confirm.title": "Smazat stůl {name}?",
  "catalog.tables.delete.hasOpenBills":
    "Stůl {name} má otevřený účet. Nejdřív ho zaplaťte nebo přesuňte na jiný stůl.",
  "catalog.tables.description": "Správa stolů a míst k sezení",
  "catalog.tables.empty.description":
    "Přidejte stoly ve svém podniku, abyste k nim mohli přiřazovat účty.",
  "catalog.tables.empty.title": "Zatím žádné stoly",
  "catalog.tables.emptySearch": "Hledání nenašlo žádné stoly.",
  "catalog.tables.form.card.description":
    "Název a nepovinný počet míst zobrazené při přiřazování stolu k účtu.",
  "catalog.tables.form.card.title": "Detaily",
  "catalog.tables.form.code.description":
    "Zatím se nepoužívá - rezervováno pro budoucí QR kód, který bude tento stůl identifikovat.",
  "catalog.tables.form.code.label": "Kód",
  "catalog.tables.form.invalidId": "Neplatné ID stolu.",
  "catalog.tables.form.name.invalid": "Zadejte název.",
  "catalog.tables.form.name.label": "Název",
  "catalog.tables.form.name.placeholder": "např. Stůl 5",
  "catalog.tables.form.notFound": "Tento stůl už neexistuje.",
  "catalog.tables.form.save.create": "Přidat stůl",
  "catalog.tables.form.saved.create": "Stůl přidán.",
  "catalog.tables.form.seatCount.invalid": "Zadejte platný počet míst.",
  "catalog.tables.form.seatCount.label": "Počet míst",
  "catalog.tables.form.seatCount.placeholder": "Nepovinné – např. 4",
  "catalog.tables.form.title.create": "Přidat stůl",
  "catalog.tables.form.title.edit": "Upravit stůl",
  "catalog.tables.search": "Hledat stoly...",
  "catalog.tables.search.clear.aria": "Vymazat hledání",
  "catalog.tables.seatCount": "{value} míst",
  "catalog.tables.title": "Stoly",
  "catalog.tables.areasTitle": "Stoly a oblasti",
  "catalog.tables.areasHint":
    "Stoly můžete rozdělit do oblastí, třeba na sál, terasu a bar, každou s vlastním plánkem.",
  "catalog.tables.noArea": "Bez oblasti",
  "catalog.tables.addToArea": "Přidat stůl do oblasti {area}",
  "catalog.tables.more": "Možnosti pro {name}",
  "catalog.tables.moveUp": "Posunout výš",
  "catalog.tables.moveDown": "Posunout níž",
  "catalog.tables.form.area.label": "Oblast",
  "catalog.tables.form.area.none": "Bez oblasti",
  "catalog.tables.form.shape.label": "Tvar",
  "catalog.tables.form.shape.square": "Čtvercový",
  "catalog.tables.form.shape.round": "Kulatý",
  "catalog.tables.form.shape.rect": "Obdélníkový",
  "catalog.tables.form.place": "Umístit v plánku",
  "catalog.tables.form.place.placed": "V plánku oblasti {area}.",
  "catalog.tables.form.place.unplaced":
    "V plánku zatím není, prodávat u něj ale můžete i tak.",
  "catalog.areas.add": "Přidat oblast",
  "catalog.areas.plan": "Plánek",
  "catalog.areas.summary.tables": "Stolů: {count}",
  "catalog.areas.summary.seats": "Míst: {count}",
  "catalog.areas.summary.noPlan": "Plánek zatím chybí",
  "catalog.areas.form.title.create": "Přidat oblast",
  "catalog.areas.form.title.edit": "Upravit oblast",
  "catalog.areas.form.invalidId": "Neplatné ID oblasti.",
  "catalog.areas.form.notFound": "Tato oblast už neexistuje.",
  "catalog.areas.form.card.title": "Detaily",
  "catalog.areas.form.name.label": "Název",
  "catalog.areas.form.name.placeholder": "např. Terasa",
  "catalog.areas.form.name.invalid": "Zadejte název.",
  "catalog.areas.form.room.title": "Místnost",
  "catalog.areas.form.room.description":
    "Místnost, kterou plánek kreslí, po půl metru.",
  "catalog.areas.form.width.label": "Šířka",
  "catalog.areas.form.width.decrease": "Užší",
  "catalog.areas.form.width.increase": "Širší",
  "catalog.areas.form.depth.label": "Hloubka",
  "catalog.areas.form.depth.decrease": "Mělčí",
  "catalog.areas.form.depth.increase": "Hlubší",
  "catalog.areas.form.save.create": "Přidat oblast",
  "catalog.areas.plan.title": "Plánek",
  "catalog.areas.plan.edit": "Upravit plánek",
  "catalog.areas.stats.tables": "Stoly",
  "catalog.areas.stats.seats": "Místa",
  "catalog.areas.stats.room": "Místnost",
  "catalog.areas.delete": "Smazat oblast",
  "catalog.areas.delete.description":
    "Stoly zůstanou, jen bez oblasti, a ztratí své místo v plánku.",
  "catalog.areas.delete.confirm.title": "Smazat oblast {name}?",
  "catalog.areas.delete.confirm.description":
    "Oblast se smaže i s plánkem. Její stoly zůstanou, přesunou se mezi stoly bez oblasti a ztratí své místo v plánku.",
  "catalog.areas.delete.confirm.confirm": "Smazat",
  "catalog.areas.delete.confirm.cancel": "Zrušit",
  "settings.taxRates.activate": "Znovu aktivovat {name}",
  "settings.taxRates.activate.confirm.cancel": "Zrušit",
  "settings.taxRates.activate.confirm.confirm": "Aktivovat",
  "settings.taxRates.activate.confirm.description":
    "{name} bude znovu dostupná při přiřazování daňových sazeb katalogovým položkám.",
  "settings.taxRates.activate.confirm.title": "Znovu aktivovat {name}?",
  "settings.taxRates.active.title": "Aktivní",
  "settings.taxRates.add": "Přidat sazbu",
  "settings.taxRates.add.title": "Přidat daňovou sazbu",
  "settings.taxRates.archive": "Archivovat {name}",
  "settings.taxRates.archive.confirm.cancel": "Zrušit",
  "settings.taxRates.archive.confirm.confirm": "Archivovat",
  "settings.taxRates.archive.confirm.description":
    "{name} se skryje z nabídky u nových katalogových položek. Stávající položky ji mají dál, dokud je nezměníte. Později ji lze znovu aktivovat.",
  "settings.taxRates.archive.confirm.title": "Archivovat {name}?",
  "settings.taxRates.archived.title": "Archivované",
  "settings.taxRates.default.set": "Nastavit {name} jako výchozí",
  "settings.taxRates.default.unset": "Zrušit {name} jako výchozí",
  "settings.taxRates.description":
    "Sazbu po vytvoření nelze upravit ani smazat — místo změny procenta ji archivujte a založte novou, pokud se sazba reálně změní.",
  "settings.taxRates.empty": "Zatím žádné daňové sazby.",
  "settings.taxRates.generalItems.description":
    "Co se v každé sazbě prodává z klávesnice. Názvy oddělte čárkou, obsluha z nich vybírá při placení.",
  "settings.taxRates.generalItems.title": "Prodej z klávesnice",
  "settings.taxRates.keypad.description":
    "Sazba DPH částky zadané na klávesnici, kterou uvádí účtenka z Qerka. Bez ní účtenka DPH neuvádí.",
  "settings.taxRates.keypad.label": "Sazba DPH částky z klávesnice",
  "settings.taxRates.keypad.none": "Nenastaveno",
  "settings.taxRates.name.invalid": "Zadejte název.",
  "settings.taxRates.name.label": "Název",
  "settings.taxRates.name.placeholder": "např. Základní sazba",
  "settings.taxRates.rate.description":
    "Procento, např. 21 nebo 12,5. Po uložení již nelze změnit.",
  "settings.taxRates.rate.invalid": "Zadejte procento mezi 0 a 100.",
  "settings.taxRates.rate.label": "Sazba (%)",
  "settings.taxRates.rename": "Přejmenovat {name}",
  "settings.taxRates.rename.input": "Nový název pro {name}",
  "settings.taxRates.title": "Daňové sazby",
  "settings.theme.animations.description":
    "Bez animací aplikace reaguje rychleji na pomalejších zařízeních, jako jsou platební terminály.",
  "settings.theme.animations.off.description":
    "Nikdy neanimovat, pro nejrychlejší odezvu",
  "settings.theme.animations.off.title": "Vypnuto",
  "settings.theme.animations.on.description": "Vždy animovat",
  "settings.theme.animations.on.title": "Zapnuto",
  "settings.theme.animations.system.description":
    "Řídit se nastavením operačního systému",
  "settings.theme.animations.system.title": "Auto",
  "settings.theme.animations.title": "Animace",
  "settings.theme.dark.description": "Vždy použít tmavé rozhraní",
  "settings.theme.dark.title": "Tmavý",
  "settings.theme.light.description": "Vždy použít světlé rozhraní",
  "settings.theme.light.title": "Světlý",
  "settings.theme.mode.description":
    "Vyberte pevný motiv nebo nastavení podle zařízení.",
  "settings.theme.mode.title": "Režim vzhledu",
  "settings.theme.system.description": "Řídit se nastavením operačního systému",
  "settings.theme.system.title": "Auto",
  "settings.theme.title": "Motiv",
  "settings.tips.enabled.description":
    "Zákazníci mohou při placení přidat spropitné.",
  "settings.tips.enabled.label": "Povolit spropitné",
  "settings.tips.fixedAmounts.add": "Přidat pevnou částku",
  "settings.tips.fixedAmounts.description":
    "Zákazníci mohou při placení vybrat tyto částky v {currency}.",
  "settings.tips.fixedAmounts.duplicate": "Tato pevná částka už je v seznamu.",
  "settings.tips.fixedAmounts.invalid":
    "Zadejte kladnou částku nejvýše se dvěma desetinnými místy.",
  "settings.tips.fixedAmounts.label": "Předvolené pevné částky",
  "settings.tips.fixedAmounts.maximum":
    "Můžete přidat nejvýše čtyři předvolené pevné částky.",
  "settings.tips.fixedAmounts.placeholder": "např. 20,00",
  "settings.tips.form.description":
    "Nastavte rychlé volby spropitného zobrazované při placení.",
  "settings.tips.form.title": "Možnosti spropitného",
  "settings.tips.percentages.add": "Přidat procento",
  "settings.tips.percentages.description":
    "Zákazníci mohou při placení vybrat tato procenta.",
  "settings.tips.percentages.duplicate": "Toto procento už je v seznamu.",
  "settings.tips.percentages.invalid": "Zadejte celé procento od 1 do 100.",
  "settings.tips.percentages.label": "Předvolené procentní hodnoty",
  "settings.tips.percentages.maximum":
    "Můžete přidat nejvýše čtyři předvolené procentní hodnoty.",
  "settings.tips.percentages.placeholder": "např. 15",
  "settings.tips.percentages.value": "{value} %",
  "settings.tips.preset.remove": "Odebrat {value}",
  "settings.tips.preset.removeLabel": "Odebrat",
  "settings.tips.removeConfirm.title": "Odebrat {value}?",
  "settings.tips.removeConfirm.description":
    "Zákazníkům se už při placení nenabídne.",
  "settings.tips.removeConfirm.confirm": "Odebrat",
  "settings.tips.removeConfirm.cancel": "Zrušit",
  "settings.tips.resetConfirm.title": "Obnovit výchozí spropitné?",
  "settings.tips.resetConfirm.description":
    "Vaše vlastní procenta a pevné částky se nahradí výchozími.",
  "settings.tips.resetConfirm.confirm": "Obnovit",
  "settings.tips.resetConfirm.cancel": "Zrušit",
  "settings.tips.reset": "Obnovit výchozí hodnoty",
  "settings.tips.save": "Uložit spropitné",
  "settings.tips.saved": "Nastavení spropitného uloženo.",
  "settings.tips.title": "Spropitné",
  "settings.tips.entry.customer.description":
    "Vybere si ho sám na displeji, který mu otočíte.",
  "settings.tips.entry.staff.description":
    "Zadáte, kolik zákazník zaplatí celkem.",
  "settings.tips.staff.roundUp.description":
    "Nad klávesnicí nabídne {totals}, stačí klepnout.",
  "settings.tips.staff.howItWorks": "Jak to funguje",
  "settings.tips.staff.example.order": "Účet",
  "settings.tips.staff.example.said": "„Tak za {amount}“",
  "settings.tips.staff.example.tip": "Spropitné",
  "settings.tips.staff.explanation":
    "Po účtu se otevře klávesnice s částkou účtu. Zadáte, co zákazník řekl, a rozdíl je spropitné.",
  "settings.tips.staff.section": "Při zadávání",
  "settings.tips.preview.title": "Takhle to uvidí zákazník",
  "settings.tips.preset.add": "Přidat",
  "settings.tips.entry.label": "Kdo zadává spropitné",
  "settings.tips.entry.customer.label": "Zákazník",
  "settings.tips.entry.staff.label": "Obsluha",
  "settings.tips.staff.roundUp.label": "Nabízet zaokrouhlení",
  "settings.tips.staff.confirm.label": "Ověřit vysoké spropitné",
  "settings.tips.staff.confirm.description":
    "Zeptá se, když spropitné přesáhne tuto část účtu. Chytí překlep jako 2 000 místo 200.",
  "settings.tips.staff.confirm.never": "Nikdy",
  "settings.title": "Nastavení",
  "settings.withdrawals.description":
    "Odeslat bitcoin ze Spark účtu on-chain nebo přes Lightning",
  "settings.withdrawals.title": "Výběry",
  "settings.taxesGroup": "Daně a doklady",
  "settings.tips.nav.on": "Zapnuto",
  "settings.tips.nav.off": "Vypnuto",
  "settings.paymentAccounts.nav.none": "Žádné",
  "settings.taxRates.nav.description": "Sazby DPH pro vaše položky",
  "access.action.acknowledgeExcess": "Potvrdit přeplatek",
  "access.action.addDiscount": "Přidat slevu na účet",
  "access.action.moveDiscount": "Přesunout slevu na jiný účet",
  "access.action.aiAccess": "Změnit přístup AI k datům",
  "access.action.serviceProxy": "Změnit proxy pro připojené služby",
  "access.action.cashuMints": "Změnit minty Cashu",
  "access.action.moveCashuFunds": "Přesunout prostředky mezi minty",
  "access.action.cancelPayment": "Zrušit platbu",
  "access.action.changePin": "Změnit PIN",
  "access.action.confirmClosedDespiteCancellation":
    "Označit zahozený účet jako uzavřený",
  "access.action.confirmPaidDespiteCancellation":
    "Označit zrušenou platbu jako zaplacenou",
  "access.action.createItem": "Vytvořit položku katalogu",
  "access.action.deletePayment": "Smazat platbu",
  "access.action.disable": "Vypnout řízení přístupu",
  "access.action.exportDatabase": "Exportovat databázi aplikace",
  "access.action.revealRecoveryPhrase": "Zobrazit obnovovací frázi",
  "access.action.sendLogToSupport": "Poslat výpis podpoře",
  "access.action.takeNumberingCode": "Dát zařízení nový kód číslování",
  "access.action.editFavorites": "Upravit oblíbené položky",
  "access.action.editKeypadTile": "Upravit dlaždici numpadu",
  "access.action.discardBill": "Zahodit účet",
  "access.action.enable": "Zapnout řízení přístupu se současným PINem",
  "access.action.finishBill": "Dokončit účet bez platby",
  "access.action.markCashPaid": "Potvrdit přijetí hotovosti",
  "access.action.markIbanPaid": "Potvrdit příchod převodu",
  "access.action.markCardPaid": "Potvrdit platbu kartou",
  "access.action.correctToCash": "Opravit platbu na hotově",
  "access.action.cancelSurplusDocument": "Zrušit nadbytečný doklad",
  "access.action.issueCorrectiveDocument": "Vystavit opravný doklad k vrácení",
  "access.action.issueDocumentHere": "Vystavit doklad na tomto zařízení",
  "access.action.giveDocumentRates": "Vybrat sazbu DPH dokladu",
  "access.action.giveDocumentBuyer": "Zadat odběratele dokladu",
  "access.action.nameDocumentItems": "Určit položky, které platba zaplatila",
  "access.action.issueWithoutBuyer": "Vystavit doklad bez odběratele",
  "access.action.removeAccount": "Odebrat účet z tohoto zařízení",
  "access.action.removeLines": "Odebrat položky z účtu",
  "access.action.switchAccount": "Přepnout účet",
  "access.action.unblock": "Odblokovat zařízení",
  "access.action.withdraw": "Vybrat prostředky",
  "access.attempts.continue": "Pokračovat",
  "access.attempts.title":
    "Špatné PINy zadané na tomto zařízení od posledního správného: {count}",
  "access.cancel": "Zrušit",
  "access.changePin": "Změnit PIN",
  "access.description":
    "Jeden PIN majitele zamyká nastavení a riskantní akce. Každé zařízení si drží oprávnění, která mu dáte; PIN odemkne vše ostatní. Chrání před personálem a zákazníky u pokladny — ne před útočníkem.",
  "access.device.adminWarning":
    "S oprávněními Majitel toto zařízení nepotřebuje PIN na nic kromě změny PINu, vypnutí řízení přístupu a odblokování zařízení.",
  "access.device.blocked": "PIN zablokován",
  "access.device.name": "Název zařízení",
  "access.device.permissions": "Oprávnění",
  "access.device.permissions.description":
    "Co toto zařízení smí bez PINu. Vyberte předvolbu a pak ji upravte.",
  "access.device.preset": "Oprávnění zařízení {name}",
  "access.device.remove": "Odebrat",
  "access.device.remove.confirm": "Odebrat zařízení",
  "access.device.remove.description":
    "Jakmile se zařízení příště připojí, odhlásí se z účtu a smaže si jeho data. Změny, které z něj ještě neodešly, se do účtu nedostanou. Jeho oprávnění se smažou.",
  "access.device.remove.title": "Odebrat {name}?",
  "access.device.rename": "Přejmenovat",
  "access.device.this": "Toto zařízení",
  "access.device.unblock": "Odblokovat",
  "access.devices.add": "Přidat zařízení",
  "access.devices.description":
    "Zařízení tohoto účtu a co každé smí bez PINu. Zařízení se objeví, jakmile se synchronizuje.",
  "access.devices.title": "Zařízení",
  "access.list.blocked.title": "{name} má zablokovaný PIN",
  "access.list.blocked.description":
    "Někdo na něm {count}× zadal špatný PIN. Zařízení si drží svá oprávnění, jen na něm nejde zadat PIN.",
  "access.list.others": "Ostatní zařízení",
  "access.list.lock.title": "Zámek PINem",
  "access.list.lock.switch": "Zamykat PINem",
  "access.list.lock.on":
    "Zařízení smí jen to, co mu dáte. Ostatní odemkne PIN majitele.",
  "access.list.lock.off":
    "Vypnuto – každé zařízení teď smí vše, i vratky a nastavení.",
  "access.list.lock.changePin": "Změnit PIN majitele",
  "access.list.lock.footer.on":
    "Zámek chrání před personálem a zákazníky u pokladny, ne před útočníkem.",
  "access.list.lock.footer.off":
    "Role platí i bez zámku: určuje, k čemu zařízení slouží. Oprávnění začnou platit až se zámkem.",
  "access.detail.role.title": "K čemu zařízení slouží",
  "access.detail.permissions.title": "Bez PINu smí",
  "access.detail.permissions.description":
    "Ostatní odemkne PIN majitele. Změny se uloží hned.",
  "access.detail.permissions.off":
    "Oprávnění začnou platit až se zámkem PINem. Do té doby smí každé zařízení vše.",
  "access.detail.group.sales": "Prodej",
  "access.detail.group.money": "Peníze",
  "access.detail.group.management": "Vedení",
  "access.detail.loseAdmin.confirm": "Odebrat",
  "access.detail.loseAdmin.description":
    "Toto zařízení bude hned chtít PIN pro Nastavení → Zařízení. Správu mu vrátí jen PIN.",
  "access.detail.loseAdmin.title": "Odebrat tomuto zařízení Správu?",
  "access.detail.notFound": "Toto zařízení už v účtu není.",
  "access.detail.remove": "Odebrat z účtu",
  "access.newPin.description":
    "4–8 číslic. Nepoužívejte PIN z platební karty ani telefonu: jeho hash je uložen na každém zařízení účtu a v každém exportu databáze.",
  "access.newPin.label": "Nový PIN",
  "access.newPin.mismatch": "PINy se neshodují.",
  "access.newPin.repeat": "Zopakujte PIN",
  "access.permission.activity": "Historie",
  "access.permission.activity.description":
    "Historie plateb a účtů, detail platby, opakování EET, AI asistent",
  "access.permission.admin": "Správa",
  "access.permission.admin.description":
    "Platební účty, účty, profil, zabezpečení, EET, export dat, ladicí konzole, přístup AI k datům, řízení přístupu",
  "access.permission.catalog": "Katalog",
  "access.permission.catalog.description":
    "Položky, kategorie a stoly, i založení položky z účtu",
  "access.permission.confirm": "Potvrzování plateb",
  "access.permission.confirm.description":
    "Ručně potvrdit, že dorazila hotovost nebo převod",
  "access.permission.discard": "Rušení",
  "access.permission.discard.description":
    "Zahodit účet, odebrat z něj položky, zrušit platbu",
  "access.permission.refund": "Vratky",
  "access.permission.refund.description": "Vratky a potvrzení přeplatku",
  "access.permission.sell": "Prodej",
  "access.permission.sell.description":
    "Domovská obrazovka, účty, rozdělení účtu, platby a spropitné",
  "access.permission.settings": "Nastavení",
  "access.permission.settings.description":
    "Údaje o firmě, daně, číselné řady, spropitné, domovská obrazovka, podpora",
  "access.permission.stats": "Statistiky",
  "access.permission.stats.description":
    "Statistiky prodeje: tržby, způsoby platby, nejprodávanější položky, očekávaná hotovost",
  "access.phrase.back": "Zpět na PIN",
  "access.phrase.description":
    "Obnovovací fráze účtu odemkne na tomto zařízení vše a zruší blokaci PINu.",
  "access.phrase.label": "Obnovovací fráze",
  "access.phrase.setNewPin": "Nastavit nový PIN",
  "access.phrase.submit": "Odemknout",
  "access.phrase.warning":
    "Psaní obnovovací fráze u pokladny ji může prozradit kamerám a lidem okolo. Otevírá celý účet. Lepší je odblokovat zařízení z jiného zařízení v Nastavení → Zařízení.",
  "access.phrase.wrong": "Tohle není obnovovací fráze tohoto účtu.",
  "access.pin.blocked.description":
    "Příliš mnoho špatných PINů. Majitel může toto zařízení odblokovat z jiného zařízení v Nastavení → Zařízení, nebo tady obnovovací frází. Zařízení si mezitím drží svá oprávnění.",
  "access.pin.blocked.title": "Zadávání PINu je na tomto zařízení zablokované",
  "access.pin.cancel": "Zrušit",
  "access.pin.entered": "Zadaných číslic: {count}",
  "access.pin.erase": "Smazat",
  "access.pin.forgot": "Zapomenutý PIN",
  "access.pin.help":
    "Neznáte PIN? Požádejte majitele, aby ho zadal, nebo aby na tomto zařízení povolil {permission}.",
  "access.pin.submit": "OK",
  "access.pin.title": "Zadejte PIN",
  "access.pin.why.action": "{action} vyžaduje PIN",
  "access.pin.why.route": "Tato obrazovka vyžaduje {permission}",
  "access.pin.wrong":
    "Špatný PIN. Zbývající pokusy do zablokování zařízení: {count}",
  "access.preset.basic": "Základ",
  "access.preset.custom": "Vlastní",
  "access.preset.manager": "Manažer",
  "access.preset.none": "Nic",
  "access.preset.owner": "Majitel",
  "access.preset.shiftLead": "Vedoucí směny",
  "access.preset.staff": "Obsluha",
  "access.role.counter": "Hlavní pokladna",
  "access.role.counter.description": "Počítač nebo tablet u pultu",
  "access.role.waiter": "Mobil obsluhy",
  "access.role.waiter.description": "Telefon číšníka u stolů",
  "access.role.customerDisplay": "Zákaznický displej",
  "access.role.customerDisplay.description": "Tablet otočený k hostovi",
  "access.role.owner": "Majitel",
  "access.role.owner.description": "Váš telefon, vše bez PINu",
  "access.save": "Uložit",
  "access.status.off": "Řízení přístupu je vypnuté",
  "access.status.on": "Řízení přístupu je zapnuté",
  "access.turnOff": "Vypnout",
  "access.turnOn": "Zapnout",
  "access.webWarning":
    "V prohlížeči na počítači je tento zámek jen kosmetický: kdo otevře vývojářské nástroje, obejde ho. Smysl má jen v aplikaci pro Android, ideálně v kiosk režimu.",
  "access.wizard.back": "Zpět",
  "access.wizard.devices.description":
    "Co smí každé zařízení bez PINu. Zařízení, které se ještě nesynchronizovalo, tu není a začne bez oprávnění.",
  "access.wizard.devices.title": "Výchozí oprávnění zařízení",
  "access.wizard.keepPin": "Použít současný PIN",
  "access.wizard.next": "Dál",
  "access.wizard.noPin": "Nastavte nový PIN; žádný současný není.",
  "access.wizard.pin.description":
    "PIN majitele odemkne vše. Měl by ho znát jen majitel.",
  "access.wizard.pin.title": "PIN majitele",
  "access.wizard.title": "Zapnout zámek PINem",
  "access.wizard.step.devices": "Zařízení",
  "access.wizard.pin.heading": "Zvolte PIN majitele",
  "access.wizard.pin.hint":
    "4–8 číslic, které zná jen majitel. Ne PIN od karty ani telefonu – jeho otisk je na každém zařízení účtu.",
  "access.wizard.roles.title": "Co smí každé zařízení?",
  "access.wizard.roles.description":
    "Podle role. Bez PINu smí jen to, co role dovolí; zbytek odemknete PINem.",
  "access.wizard.roles.missing":
    "Zařízení, které tu chybí, se ještě nesynchronizovalo. Začne bez oprávnění, dokud mu roli nedáte.",
  "access.wizard.role.label": "Role zařízení {name}",
  "access.wizard.turnOn": "Zapnout zámek",
  "access.wizard.allowsAll": "vše",
  "access.wizard.allowsNothing": "nic",
  "access.changePin.description":
    "Nový PIN nahradí současný na všech zařízeních účtu. Před uložením zadáte ten současný.",
  "access.addDevice.role.title": "Jak se bude nové zařízení používat?",
  "access.addDevice.role.allows": "Bez PINu bude smět: {permissions}.",
  "settings.paymentAccounts.method.lightningAddress": "Lightning adresa",
  "settings.paymentAccounts.status.missingLightningAddress":
    "Lightning adresa není nastavená",
  "settings.lightningAddress.enabled.label":
    "Přijímat platby na Lightning adresu",
  "settings.lightningAddress.form.title": "Vlastní peněženka",
  "settings.lightningAddress.form.description":
    "Platby jdou rovnou do peněženky za adresou. {appName} si od ní jen vyžádá invoice a sleduje, jestli je zaplacený; nedrží žádné klíče ani peníze.",
  "settings.lightningAddress.address.label": "Lightning adresa",
  "settings.lightningAddress.address.placeholder": "jmeno@penezenka.cz",
  "settings.lightningAddress.address.description":
    "Peněženka musí podporovat LUD-21 verify a prozradit důkaz platby (preimage). Jinak {appName} nepozná, že je platba zaplacená.",
  "settings.lightningAddress.address.required": "Zadejte Lightning adresu.",
  "settings.lightningAddress.address.invalid":
    "Tohle není Lightning adresa. Vypadá jako jmeno@penezenka.cz.",
  "settings.lightningAddress.submit": "Ověřit a uložit",
  "settings.lightningAddress.saved": "Uloženo.",
  "settings.lightningAddress.error.verifyUnsupported":
    "Tato peněženka neumožní {appNameDat} ověřit, jestli je invoice zaplacený (LUD-21 verify). Použijte jinou peněženku.",
  "settings.lightningAddress.error.rejected":
    "Peněženka požadavek odmítla. Zkontrolujte adresu.",
  "settings.lightningAddress.error.unreachable":
    "Peněženka není dostupná. Zkontrolujte adresu a připojení.",
  "settings.lightningAddress.error.invalid":
    "Peněženka odpověděla něčím, s čím {appName} neumí pracovat.",
  "settings.paymentAccounts.method.bitcoin": "Bitcoin",
  "settings.bitcoin.enabled.label": "Přijímat Bitcoin",
  "settings.bitcoin.wallet.spark": "Spark",
  "settings.bitcoin.wallet.linky": "Peněženka Linky",
  "settings.salesGroup": "Prodej",
  "catalog.items.form.category.search": "Hledat nebo přidat kategorii",
  "catalog.items.form.category.add": "Přidat „{name}“",
  "catalog.items.form.category.edit.aria": "Upravit kategorii {name}",
  "catalog.items.form.category.edit.name": "Název kategorie",
  "catalog.items.form.businessActivity.label": "Činnost",
  "catalog.items.form.businessActivity.help":
    "Podle činnosti se rozdělí export dokladů pro účetní. Změna platí pro další prodeje.",
  "catalog.items.form.businessActivity.default": "výchozí",
  "catalog.items.form.businessActivity.defaultName": "Hlavní činnost",
  "catalog.items.form.businessActivity.search": "Hledat nebo přidat činnost",
  "catalog.items.form.businessActivity.add": "Přidat „{name}“",
  "catalog.items.form.businessActivity.edit.aria": "Upravit činnost {name}",
  "catalog.businessActivity.form.title.edit": "Upravit činnost",
  "catalog.businessActivity.form.title.editDefault": "Upravit výchozí činnost",
  "catalog.businessActivity.form.name.label": "Název činnosti",
  "catalog.businessActivity.form.name.placeholder": "např. Obchod",
  "catalog.businessActivity.form.name.invalid": "Zadejte název.",
  "catalog.businessActivity.form.name.taken":
    "Činnost s tímto názvem už existuje.",
  "catalog.businessActivity.form.notFound":
    "Tato činnost byla mezitím smazána.",
  "catalog.businessActivity.form.defaultNotDeletable":
    "Výchozí činnost nejde smazat. Patří pod ni položky bez jiné činnosti, volné částky z klávesnice a spropitné.",
  "catalog.businessActivity.form.save": "Uložit",
  "catalog.businessActivity.form.cancel": "Zrušit",
  "catalog.businessActivity.delete": "Smazat činnost",
  "catalog.businessActivity.delete.confirm.title": "Smazat činnost {name}?",
  "catalog.businessActivity.delete.confirm.description":
    "Položky s činností {name} budou po smazání patřit pod výchozí činnost {defaultName}. Dřívější prodeje si v exportu ponechají svou činnost.",
  "catalog.businessActivity.delete.confirm.confirm": "Smazat",
  "catalog.businessActivity.delete.confirm.cancel": "Zrušit",
  "catalog.categories.form.name.taken": "Kategorie s tímto názvem už existuje.",
  "catalog.categories.form.save.edit": "Uložit",
  "catalog.categories.form.cancel": "Zrušit",
  "catalog.library.suggestionsLabel": "Návrhy z knihovny produktů",
  "catalog.library.linked": "Z knihovny produktů: {name}",
  "catalog.library.unlink": "Odpojit od knihovny",
  "catalog.library.inCatalog": "V katalogu",
  "catalog.editor.more": "Další možnosti",
  "catalog.editor.addDiscount": "Přidat slevu",
  "catalog.editor.addDiscount.description": "Položka se zápornou cenou",
  "catalog.editor.addFull": "Položka se všemi poli",
  "catalog.editor.addFull.description": "EAN, SKU, popisy, interní název",
  "catalog.editor.column.name": "Název",
  "catalog.editor.column.price": "Cena",
  "catalog.editor.column.vat": "DPH",
  "catalog.editor.row.vat": "DPH {rate} %",
  "catalog.editor.row.noVat": "—",
  "catalog.editor.row.open": "Otevřít položku {name}",
  "catalog.editor.row.name": "Název položky {name}",
  "catalog.editor.row.price": "Cena položky {name}",
  "catalog.editor.row.vatLabel": "DPH položky {name}",
  "catalog.editor.vat.none": "Bez DPH",
  "catalog.editor.vat.rate": "{rate} %",
  "catalog.editor.added": "Přidáno",
  "catalog.editor.section.count": "Položek: {count}",
  "catalog.editor.section.name": "Název kategorie {name}",
  "catalog.editor.section.rename": "Přejmenovat",
  "catalog.editor.section.rename.aria": "Přejmenovat kategorii {name}",
  "catalog.editor.section.more": "Možnosti kategorie {name}",
  "catalog.editor.section.moveUp": "Posunout výš",
  "catalog.editor.section.moveDown": "Posunout níž",
  "catalog.editor.newItem.name": "Nová položka v kategorii {category}",
  "catalog.editor.newItem.name.placeholder": "Nová položka",
  "catalog.editor.newItem.price": "Cena nové položky v kategorii {category}",
  "catalog.editor.newItem.vat": "DPH nové položky v kategorii {category}",
  "catalog.editor.newItem.hint":
    "Návrh doplní název, obrázek a DPH. Bez výběru vás Enter posune na cenu.",
  "catalog.editor.newItem.duplicate":
    "Položka {name} už v této kategorii je. Přidá se ještě jednou.",
  "catalog.editor.newItem.discount": "Slevu přidáte přes ⋯ › Přidat slevu.",
  "catalog.editor.newCategory": "Nová kategorie",
  "catalog.editor.newCategory.placeholder": "Nová kategorie, třeba Káva",
  "catalog.editor.empty.title": "Vlastní kategorie",
  "catalog.editor.empty.description":
    "Napište název a potvrďte Enterem. Pod kategorii pak rovnou píšete položky: název, cena, DPH.",
  "catalog.editor.empty.hint":
    "Slevu nebo položku s EAN přidáte přes ⋯ nahoře.",
  "catalog.editor.empty.heading": "Zatím žádné položky",
  "catalog.editor.empty.intro":
    "Začněte hotovým menu, nebo si napište vlastní kategorie a položky.",
  "catalog.editor.empty.or": "nebo",
  "catalog.starterPack.priceLabel": "Cena: {name}",
  "catalog.starterPack.pricePlaceholder": "Cena",
  "catalog.starterPack.unreadablePrice":
    "Označenou cenu nelze přečíst. Opravte ji, nebo ji smažte a produkt přeskočíme.",
  "catalog.starterPack.pricingFailed":
    "Položka za 0 potřebuje sazbu DPH a jedna z vašich žádnou nemá. Zadejte jí jinou cenu, nebo cenu smažte a položku přeskočíme.",
  "catalog.starterPack.withoutTaxRate":
    "Se zapnutými daňovými doklady potřebuje každá položka sazbu DPH a jedna z těchto ji nemá. Přidejte její sazbu v Nastavení, nebo jí cenu smažte a položku přeskočíme.",
  "catalog.starterPack.title": "Startovní balíček",
  "catalog.starterPack.description":
    "Zadejte ceny produktů, které prodáváte. Přidáme jen ty s cenou, i s názvem, obrázkem a DPH z knihovny.",
  "catalog.starterPack.hint":
    "Bez ceny přeskočíme. Enter skočí na další prázdnou cenu.",
  "catalog.starterPack.add": "Přidat položky ({count})",
  "catalog.starterPack.cancel": "Zrušit",
  "catalog.editor.empty.packs.title": "Začít hotovým menu",
  "catalog.editor.empty.packs.description":
    "Produkty z knihovny přijdou s názvem, obrázkem a DPH. Ceny zadáte vy.",
  "catalog.library.title": "Knihovna produktů",
  "catalog.library.hint":
    "Vybraný produkt přidáme do jeho kategorie, nebo do sekce, kde máte rozepsanou položku. Cenu doplníte v editoru.",
  "catalog.library.hint.typing":
    "Vybraný produkt teď přidáme do sekce {section}, kde máte rozepsanou položku. Cenu doplníte v editoru.",
  "catalog.library.packs": "Startovní balíčky",
  "catalog.library.search": "Hledat v knihovně",
  "catalog.library.search.clear": "Vymazat hledání v knihovně",
  "catalog.library.empty": "Žádný produkt neodpovídá.",
  "catalog.library.addCategory": "Přidat celou kategorii",
  "catalog.library.addCategory.label": "Přidat celou kategorii {name}",
  "catalog.library.add": "Přidat {name} do sekce {section}",
  "catalog.library.addTo": "do sekce {section}",
  "catalog.library.pending": "Čeká na cenu",
  "catalog.library.pendingCount": "Čeká na cenu: {count}",
  "catalog.library.discard": "Zahodit",
  "catalog.editor.related.title": "Přidat také:",
  "catalog.editor.related.dismiss": "Skrýt návrhy",
  "catalog.editor.pending.drop": "Zahodit {name}",
  "catalog.editor.pending.hint":
    "Enter uloží a přeskočí na další chybějící cenu · Tab: cena → DPH · Esc zahodí",
  "catalog.editor.section.new": "Nová",
  "catalog.editor.leave.title": "Zahodit rozpracované položky?",
  "catalog.editor.leave.description":
    "Tyto položky ještě nemají platnou cenu, takže se neuložily: {names}. Když odejdete, nebudou v katalogu.",
  "catalog.editor.leave.stay": "Zůstat",
  "catalog.editor.leave.discard": "Zahodit a odejít",
  "settings.paymentAccounts.status.nativeOnly": "Pouze v nativní aplikaci",
  "settings.cashuAccount.balance.switchUnit": "Přepnout jednotku",
  "settings.fiat.czk.symbol": "Kč",
  "settings.fiat.eur.symbol": "€",
  "settings.fiat.usd.symbol": "$",
  "settings.profile.vatPayer": "Plátce DPH",
  "settings.bitcoin.mainMethod": "Hlavní metoda",
  "settings.cashuAccount.qr.title": "Platební QR",
  "settings.cashuAccount.qr.both": "Obojí",
  "settings.cashuAccount.qr.cashu": "Cashu",
  "settings.cashuAccount.qr.lightning": "Lightning",
  "accountShare.title": "Žádost o účet",
  "accountShare.caller": "{caller} žádá o tento účet",
  "accountShare.claimed": "Aplikace o sobě tvrdí, že je „{claimed}“.",
  "accountShare.mismatch.title": "Jména nesouhlasí",
  "accountShare.mismatch.description":
    "Android hlásí aplikaci {caller}, ale žádost tvrdí, že je od „{claimed}“. Schvalte jen žádost, kterou jste sami spustili v aplikaci, které věříte.",
  "accountShare.code.instructions":
    "Zkontrolujte, že {caller} ukazuje stejný kód:",
  "accountShare.account": "Účet, který se předá: {name}",
  "accountShare.warning.title": "Plný přístup k účtu",
  "accountShare.warning.description":
    "Schválením dáte této aplikaci plný přístup k účtu a jeho penězům. Podpora {appNameGen} vás o to nikdy nežádá.",
  "accountShare.validFor": "Platí ještě {time}",
  "accountShare.approve": "Schválit",
  "accountShare.reject": "Odmítnout",
  "accountShare.expired":
    "Platnost žádosti vypršela, nebo ji nahradila jiná. Spusťte ji znovu v aplikaci, která o účet žádala.",
  "accountShare.none": "Není tu žádná žádost o účet.",
  "settings.cardClosure.title": "Uzávěrky terminálů",
  "settings.cardClosure.action": "Provést uzávěrku",
  "access.action.closeCardBatch": "Provést uzávěrku terminálu",
  "access.action.exportForAccountant": "Exportovat pro účetní",
  "access.action.exportSales": "Exportovat prodeje",
  "settings.cardClosure.confirm.title": "Provést uzávěrku terminálu?",
  "settings.cardClosure.confirm.description":
    "Platby kartou od poslední uzávěrky se odešlou k vypořádání.",
  "settings.cardClosure.confirm.cancel": "Zrušit",
  "settings.cardClosure.thisTerminal.title": "Tento terminál",
  "settings.cardClosure.thisTerminal.description":
    "Uzávěrka odešle platby kartou z tohoto terminálu k vypořádání. Provádějte ji každý den po skončení směny.",
  "settings.cardClosure.thisTerminal.last": "Poslední uzávěrka",
  "settings.cardClosure.thisTerminal.never": "Zatím neproběhla",
  "settings.cardClosure.result.title": "Souhrn",
  "settings.cardClosure.result.payments": "Platby (včetně spropitného)",
  "settings.cardClosure.result.refunds": "Vrácené platby",
  "settings.cardClosure.result.adjustments": "Úpravy plateb",
  "settings.cardClosure.result.countAndAmount": "{count}× · {amount}",
  "settings.cardClosure.result.batch": "Číslo dávky",
  "settings.cardClosure.result.shift": "Číslo směny",
  "settings.cardClosure.result.terminalTime": "Čas na terminálu",
  "settings.cardClosure.result.batchAndShift": "Dávka {batch}, směna {shift}",
  "settings.cardClosure.terminals.title": "Všechny terminály",
  "settings.cardClosure.terminals.description":
    "Uzávěrku lze provést jen přímo na daném terminálu.",
  "settings.cardClosure.terminals.notClosedToday": "Dnes bez uzávěrky",
  "settings.cardClosure.terminals.closedToday": "Uzávěrka dnes",
  "settings.cardClosure.terminals.thisDevice": "Toto zařízení",
  "settings.cardClosure.terminals.unknownDevice": "Neznámé zařízení",
  "settings.cardClosure.terminals.empty": "Zatím neproběhla žádná uzávěrka.",
  "settings.cardClosure.detail.title": "Detail uzávěrky",
  "settings.cardClosure.detail.notFound": "Uzávěrku se nepodařilo najít.",
  "settings.cardClosure.result.device": "Terminál",
  "settings.cardClosure.history.title": "Historie uzávěrek",
  "settings.cardClosure.history.empty": "Zatím žádné uzávěrky",
  "settings.cardClosure.error.failed":
    "Uzávěrka se nezdařila. Zkuste to znovu, případně ji zkontrolujte v aplikaci SwitchioPay.",
  "settings.cardClosure.error.busy":
    "Terminál právě zpracovává jinou operaci. Dokončete ji a zkuste to znovu.",
  "settings.cardClosure.error.demo":
    "V demo účtu nelze provést skutečnou uzávěrku terminálu.",
  "settings.cardClosure.error.unavailable":
    "Aplikace SwitchioPay není na tomto zařízení dostupná.",
  "settings.cardClosure.error.accountMissing": "Platby kartou nejsou zapnuté.",
  "settings.cardClosure.error.unknown":
    "Nevíme, jestli uzávěrka proběhla. Zkontrolujte ji v aplikaci SwitchioPay.",
  "settings.cardClosure.restored.closed": "Uzávěrka terminálu byla dokončena.",
  "settings.cardClosure.restored.unanswered":
    "Na uzávěrku nepřišla ze SwitchioPay odpověď. Zkontrolujte v aplikaci SwitchioPay, zda byla dávka uzavřena.",
  "settings.cardClosure.restored.unresolved":
    "Výsledek uzávěrky se nepodařilo přečíst. Zkontrolujte ji v aplikaci SwitchioPay.",
  "settings.cardSwitchioAccount.closureLink": "Uzávěrky terminálů",
  "devices.title": "Zařízení",
  "devices.nav.description": "Zařízení tohoto účtu a co každé smí bez PINu",
  "devices.removedHere":
    "Toto zařízení bylo odebráno z účtu {name}. Data účtu se z něj mažou.",
  "access.action.removeDevice": "Odebrat zařízení",
  "settings.backup.title": "Záloha",
  "settings.backup.description": "Obnovovací fráze tohoto účtu",
  "settings.backup.lead":
    "Těchto 20 slov vrátí účet na nový telefon. Kdo je má, dostane se k němu taky. Ztracená slova neobnovíme ani my.",
  "settings.backup.show": "Zobrazit slova",
  "settings.backup.hide": "Skrýt slova",
  "settings.backup.save": "Uložit do správce hesel",
  "settings.backup.save.hint": "Slova se přitom neukážou.",
  "settings.backup.save.again": "Uložit znovu do správce hesel",
  "settings.backup.copy": "Zkopírovat pro správce hesel",
  "settings.backup.copy.hint":
    "Prohlížeč neumí slova uložit sám. Vložte je do správce hesel jako heslo.",
  "settings.backup.written": "Mám opsáno",
  "settings.backup.done": "Zálohováno {date}",
  "settings.backup.missing": "Chybí",
  "settings.backup.noManager.title": "Do správce hesel tu uložit nejde",
  "settings.backup.noManager.description":
    "Slova opište na papír, nebo účet zálohujte z jiného zařízení, kde ho máte otevřený.",
  "settings.backup.confirmSaved.title": "Uložila se slova do hesel?",
  "settings.backup.confirmSaved.description":
    "Prohlížeč to aplikaci neřekne, potvrďte to prosím vy.",
  "settings.backup.confirmSaved.yes": "Ano, uložila",
  "settings.backup.confirmSaved.no": "Ne",
  "settings.backup.check.title": "Které slovo má číslo {number}?",
  "settings.backup.check.step": "{step} ze {total}",
  "settings.backup.check.description": "Podívejte se do svého opisu.",
  "settings.backup.check.wrong": "Tohle slovo nesedí. Zkontrolujte opis.",
  "settings.backup.check.back": "Vrátit se ke slovům",
  "settings.backends.title": "Backendy",
  "settings.backends.description": "Servery, přes které se účet synchronizuje",
  "settings.accounts.add.description":
    "Založte nový podnik nebo otevřete účet, který už máte",
  "settings.accounts.remove.confirm.otherDevices":
    "Toto zařízení účet zapomene a smaže jeho data. Změny, které z něj ještě neodešly, se už neodešlou. Na ostatních zařízeních účtu zůstane.",
  "settings.accounts.remove.backupFirst.title":
    "Nejdřív zálohujte obnovovací frázi",
  "settings.accounts.remove.backupFirst.description":
    "Účet {name} není na žádném jiném zařízení a jeho obnovovací fráze není zálohovaná. Kdybyste ho teď odebrali, byl by nadobro ztracený.",
  "settings.accounts.remove.backupFirst.confirm": "Zálohovat",
  "settings.features.title": "Experimentální funkce",
  "settings.features.description":
    "Vyzkoušejte funkce, které ještě nejsou hotové.",
  "settings.features.website": "Webová stránka",
  "settings.features.websiteDescription":
    "Veřejná stránka vašeho podniku. Přidá do menu záložku Web a udržuje stránku aktuální.",
  "settings.features.openingHours": "Otevírací doba",
  "settings.features.openingHoursDescription":
    "Nastavte otevírací dobu vašeho podniku včetně sezón, výjimek a státních svátků.",
  "settings.openingHours.title": "Otevírací doba",
  "settings.openingHours.save": "Uložit",
  "settings.openingHours.delete": "Smazat",
  "settings.openingHours.cancel": "Zrušit",
  "settings.openingHours.closed": "Zavřeno",
  "settings.openingHours.opens": "Otevírá",
  "settings.openingHours.closes": "Zavírá",
  "settings.openingHours.addInterval": "Přidat čas",
  "settings.openingHours.removeInterval": "Odebrat tento čas",
  "settings.openingHours.midnight":
    "Zavírací čas 00:00 znamená otevřeno do půlnoci.",
  "settings.openingHours.interval.missingTime": "Vyberte oba časy.",
  "settings.openingHours.interval.closesBeforeOpens":
    "Zavírací čas musí být po otevíracím.",
  "settings.openingHours.interval.overlap": "Časy se překrývají.",
  "settings.openingHours.from": "Od",
  "settings.openingHours.to": "Do",
  "settings.openingHours.rangeBackwards": "Konec nesmí být před začátkem.",
  "settings.openingHours.tooLong": "Nejvýše 255 znaků.",
  "settings.openingHours.week.title": "Týden",
  "settings.openingHours.week.description":
    "Vaše běžná otevírací doba, den po dni.",
  "settings.openingHours.holidays.title": "Státní svátky",
  "settings.openingHours.holidays.description":
    "O státních svátcích zvolené země máte zavřeno, pokud výjimka neříká jinak.",
  "settings.openingHours.holidays.none": "Nezavírat",
  "settings.openingHours.seasons.title": "Sezóny",
  "settings.openingHours.seasons.description":
    "Jiný týden mezi dvěma daty, třeba letní otevírací doba.",
  "settings.openingHours.seasons.add": "Přidat sezónu",
  "settings.openingHours.season.new": "Nová sezóna",
  "settings.openingHours.season.edit": "Sezóna",
  "settings.openingHours.season.unnamed": "Sezóna",
  "settings.openingHours.season.notFound": "Tato sezóna už neexistuje.",
  "settings.openingHours.season.name": "Název",
  "settings.openingHours.season.namePlaceholder": "Léto",
  "settings.openingHours.season.nameDescription":
    "Nepovinné. Veřejné: může se zobrazit na veřejné stránce vašeho podniku.",
  "settings.openingHours.season.delete": "Smazat sezónu",
  "settings.openingHours.season.delete.title": "Smazat tuto sezónu?",
  "settings.openingHours.season.delete.description":
    "Její dny se vrátí k běžnému týdnu.",
  "settings.openingHours.exceptions.title": "Výjimky",
  "settings.openingHours.exceptions.description":
    "Zavřeno nebo jiná otevírací doba v konkrétní dny, třeba o dovolené nebo kvůli inventuře.",
  "settings.openingHours.exceptions.add": "Přidat výjimku",
  "settings.openingHours.exception.new": "Nová výjimka",
  "settings.openingHours.exception.edit": "Výjimka",
  "settings.openingHours.exception.notFound": "Tato výjimka už neexistuje.",
  "settings.openingHours.exception.mode": "Otevírací doba v těchto dnech",
  "settings.openingHours.exception.otherHours": "Jiná otevírací doba",
  "settings.openingHours.exception.note": "Poznámka",
  "settings.openingHours.exception.notePlaceholder": "Inventura",
  "settings.openingHours.exception.noteDescription":
    "Nepovinné. Veřejné: může se zobrazit na veřejné stránce vašeho podniku.",
  "settings.openingHours.exception.delete": "Smazat výjimku",
  "settings.openingHours.exception.delete.title": "Smazat tuto výjimku?",
  "settings.openingHours.exception.delete.description":
    "Tyto dny se znovu budou řídit zbytkem otevírací doby.",
  "settings.openingHours.nextDays.title": "Příštích 14 dní",
  "settings.openingHours.nextDays.description":
    "Jak vám otevírací doba vychází, den po dni.",
  "settings.openingHours.source.exception": "Výjimka",
  "settings.openingHours.source.exceptionNote": "Výjimka: {note}",
  "settings.openingHours.source.holiday": "Státní svátek",
  "settings.features.offers": "Nabídka",
  "settings.features.offersDescription":
    "Sestavte, co podáváte, a ukažte to na svém webu. Přidá do menu záložku Nabídka.",
  "settings.features.reservations": "Rezervace",
  "settings.features.reservationsDescription":
    "Evidujte rezervace stolů, které obsluha přijme po telefonu nebo osobně, na všech zařízeních účtu. Přidá do menu záložku Rezervace.",
  "settings.features.businessActivities": "Činnosti",
  "settings.features.businessActivitiesDescription":
    "Položkám jde přiřadit činnost a export dokladů pro účetní je rozdělí podle ní.",
  "settings.website.title": "Webová stránka",
  "settings.website.empty.title": "Žádný web není připojený",
  "settings.website.empty.description":
    "Požádejte o párovací odkaz na svůj web a pak ho tady připojte.",
  "settings.website.connect": "Připojit web",
  "settings.website.connect.description":
    "Vložte párovací odkaz, který jste ke svému webu dostali. Funguje jen jednou.",
  "settings.website.connect.link": "Párovací odkaz",
  "settings.website.connect.submit": "Připojit",
  "settings.website.connect.error.invalid":
    "Tohle není párovací odkaz. Zkopírujte celý odkaz a zkuste to znovu.",
  "settings.website.connect.error.foreignSite":
    "Odkaz vede na cizí web: {appName} se k němu nemůže připojit.",
  "settings.website.connect.error.missingCode":
    "Odkazu chybí párovací kód. Zkopírujte celý odkaz včetně části za #.",
  "settings.website.connect.error.refused":
    "Tento párovací odkaz vypršel nebo už byl použit. Požádejte o nový.",
  "settings.website.connect.error.unreachable":
    "Web se nepodařilo zastihnout. Zkontrolujte připojení a zkuste to znovu.",
  "settings.website.cancel": "Zrušit",
  "settings.website.notFound": "Tento web už není připojený.",
  "settings.website.status.live": "Aktuální",
  "settings.website.status.live.description":
    "Návštěvníci vidí vaše poslední změny.",
  "settings.website.status.hidden": "Nezveřejněno",
  "settings.website.status.hidden.description":
    "Nezveřejněno: návštěvníci na této adrese nic nenajdou.",
  "settings.website.status.waiting": "Čeká na zveřejnění",
  "settings.website.status.waiting.description":
    "Poslední změny ještě na web nedorazily. Odešlou se, jakmile bude zařízení online.",
  "settings.website.status.disconnected": "Odpojeno",
  "settings.website.status.disconnected.description":
    "Web už toto připojení nepřijímá. Požádejte o nový párovací odkaz a připojte ho znovu.",
  "settings.website.status.blocked": "Staženo",
  "settings.website.status.blocked.description":
    "Web byl stažen. Pokud ho chcete obnovit, kontaktujte podporu.",
  "settings.website.status.unreachable": "Nedostupný",
  "settings.website.status.unreachable.description":
    "Web se nepodařilo zastihnout. Změny zůstávají uložené a odešlou se, jakmile odpoví.",
  "settings.website.open": "Otevřít web",
  "settings.website.skipped":
    "Některá pole tohoto webu potřebují novější verzi {appNameGen}. Aktualizujte ji, ať je můžete vyplnit.",
  "settings.website.unreadable":
    "Tento web potřebuje novější verzi {appNameGen}. Aktualizujte ji, ať ho můžete upravit.",
  "settings.website.required": "Vyplňte toto pole.",
  "settings.website.invalid": "Zkontrolujte tuto hodnotu.",
  "settings.website.offer.none": "Žádná",
  "settings.website.offer.off":
    "Nabídky jsou vypnuté: zapněte je v experimentálních funkcích, ať je můžete upravovat.",
  "settings.website.openingHours.edit": "Upravit otevírací dobu",
  "settings.website.openingHours.off":
    "Otevírací doba je vypnutá: zapněte ji v experimentálních funkcích, ať se tu zobrazí.",
  "settings.website.published.label": "Zveřejněno",
  "settings.website.published.description":
    "Když je vypnuto, web návštěvníkům nic neukáže.",
  "settings.website.save": "Uložit",
  "settings.website.disconnect": "Odpojit",
  "settings.website.disconnect.title": "Odpojit {name}?",
  "settings.website.disconnect.description":
    "Web dál ukazuje to, co dostal naposledy. Chcete-li ho stáhnout, vypněte před odpojením Zveřejněno a uložte.",
  "offers.title": "Nabídka",
  "offers.new": "Nová nabídka",
  "offers.name.label": "Název",
  "offers.name.placeholder": "Polední menu",
  "offers.name.invalid": "Zadejte název, nejvýš 255 znaků.",
  "offers.cancel": "Zrušit",
  "offers.empty.title": "Zatím žádná nabídka",
  "offers.empty.description":
    "Sestavte z položek, co podáváte, a zveřejněte to na svém webu.",
  "offers.status.draft": "Koncept",
  "offers.status.published": "Zveřejněno",
  "offers.status.live": "Na webu",
  "offers.status.scheduled": "Naplánováno od {date}",
  "offers.status.ended": "Ukončeno",
  "offers.notFound": "Tahle nabídka už neexistuje.",
  "offers.link.copy": "Zkopírovat odkaz",
  "offers.link.copied": "Odkaz zkopírován.",
  "offers.link.copyFailed": "Odkaz se nepodařilo zkopírovat.",
  "offers.link.open": "Otevřít na webu",
  "offers.link.copySite": "Zkopírovat odkaz na {site}",
  "offers.link.openSite": "Otevřít {site}",
  "offers.moveUp": "Posunout nahoru",
  "offers.moveDown": "Posunout dolů",
  "offers.section.add": "Přidat sekci",
  "offers.section.name.label": "Název sekce",
  "offers.section.delete": "Smazat sekci",
  "offers.section.delete.confirm.title": "Smazat {name}?",
  "offers.section.delete.confirm.description":
    "Sekce zmizí i se všemi položkami.",
  "offers.section.empty": "Zatím žádná jídla. První napište níže.",
  "offers.sections.empty":
    "Přidejte sekci, třeba Polévky nebo Hlavní jídla, a napište do ní jídla.",
  "offers.items.add": "Přidat z katalogu",
  "offers.picker.search": "Hledat položky",
  "offers.picker.search.clear": "Vymazat hledání",
  "offers.picker.add": "Přidat {name}",
  "offers.picker.added": "{name} přidáno",
  "offers.picker.empty": "Žádná položka neodpovídá.",
  "offers.picker.noItems": "V katalogu zatím nejsou žádné položky.",
  "offers.done": "Hotovo",
  "offers.line.title": "Položka",
  "offers.line.description.label": "Popis",
  "offers.line.description.placeholder": "Podáváme s chlebem",
  "offers.line.description.invalid": "Nejvýš 255 znaků.",
  "offers.line.price.label": "Cena",
  "offers.line.availability.label": "Dostupnost",
  "offers.line.availability.description":
    "Vyprodané je na webu přeškrtnuté, skryté se nezobrazí.",
  "offers.line.available": "Dostupné",
  "offers.line.soldOut": "Vyprodáno",
  "offers.line.hidden": "Skryto",
  "offers.line.delete": "Odebrat z nabídky",
  "offers.line.delete.confirm.title": "Odebrat {name}?",
  "offers.line.delete.confirm.description": "V katalogu položka zůstane.",
  "offers.line.delete.confirm.confirm": "Odebrat",
  "offers.duplicate": "Duplikovat",
  "offers.copyName": "{name} (kopie)",
  "offers.delete": "Smazat nabídku",
  "offers.delete.confirm.title": "Smazat {name}?",
  "offers.delete.confirm.description": "Zmizí i z vašeho webu.",
  "offers.delete.confirm.confirm": "Smazat",
  "offers.publish": "Zveřejnit",
  "offers.unpublish": "Stáhnout z webu",
  "offers.repeatOn": "Zopakovat na {date}",
  "offers.more": "Další akce",
  "offers.validity.current": "Platnost: {validity}",
  "offers.validity.none": "Bez omezení",
  "offers.validity.today": "Dnes",
  "offers.validity.tomorrow": "Zítra",
  "offers.validity.thisWeek": "Tento týden",
  "offers.validity.custom": "Vlastní",
  "offers.newLine.name.label": "Nové jídlo",
  "offers.newLine.name.placeholder": "Název jídla…",
  "offers.newLine.price.label": "Cena nového jídla",
  "offers.newLine.suggestions": "Odpovídající položky katalogu",
  "offers.newLine.suggestion": "Přidat {name} z katalogu",
  "offers.newLine.suggestion.added":
    "Přidat {name} z katalogu znovu, v menu už je",
  "offers.section.new.placeholder": "Název nové sekce…",
  "offers.section.target": "Přidávat sem",
  "offers.sections.emptyWithCatalog":
    "Níže pojmenujte sekci a napište do ní jídla, nebo vyberte kategorii či položku v katalogu.",
  "offers.catalog.title": "Katalog",
  "offers.catalog.other": "Ostatní",
  "offers.catalog.addCategory": "Přidat celou kategorii",
  "offers.catalog.addCategory.label": "Přidat celou kategorii {name}",
  "offers.catalog.byCategory":
    "Položka se přidá do sekce pojmenované podle své kategorie. Volbou Přidávat sem u sekce budete přidávat do ní.",
  "offers.catalog.target": "Přidává se do sekce {name}.",
  "offers.catalog.byCategory.action": "Přidávat podle kategorií",
  "offers.line.open": "Otevřít {name}",
  "offers.validity.title": "Platnost",
  "offers.validity.description":
    "Nabídka je na vašem webu vidět jen mezi těmito časy. Bez nich je vidět po celou dobu, kdy je zveřejněná.",
  "offers.validity.from": "Platí od",
  "offers.validity.from.date": "Datum od",
  "offers.validity.from.time": "Čas od",
  "offers.validity.from.clear": "Vymazat začátek",
  "offers.validity.to": "Platí do",
  "offers.validity.to.date": "Datum do",
  "offers.validity.to.time": "Čas do",
  "offers.validity.to.clear": "Vymazat konec",
  "offers.validity.dateMissing": "Vyberte i datum.",
  "offers.validity.backwards": "Konec nesmí být před začátkem.",
  "offers.validity.since": "Od {date}",
  "offers.validity.until": "Do {date}",
  "offers.defaultName": "Nabídka {date}",
  "offers.dailyName": "Denní menu {date}",
  "offers.group.live": "Teď na webu",
  "offers.group.scheduled": "Naplánované",
  "offers.group.draft": "Koncepty",
  "offers.group.past": "Proběhlé ({count})",
  "offers.newMenu.empty.title": "Prázdná",
  "offers.newMenu.empty.description": "Sekce a položky přidáte sami.",
  "offers.newMenu.today.title": "Dnešní denní menu",
  "offers.newMenu.today.description": "Platí jen dnes.",
  "offers.newMenu.catalog.title": "Z katalogu",
  "offers.newMenu.catalog.description":
    "Sekce pro každou kategorii se všemi jejími položkami.",
  "offers.newMenu.catalog.noItems": "V katalogu zatím nejsou žádné položky.",
  "settings.receiptPrinter.title": "Tiskárna",
  "settings.receiptPrinter.nav.none": "Žádná",
  "settings.receiptPrinter.printer.title": "Tiskárna účtenek",
  "settings.receiptPrinter.printer.description":
    "Bluetooth tiskárna spárovaná s tímto telefonem. Volba platí jen pro toto zařízení.",
  "settings.receiptPrinter.printer.descriptionBuiltIn":
    "Terminál tiskne na své vlastní tiskárně, nebo na Bluetooth tiskárně s ním spárované. Volba platí jen pro toto zařízení.",
  "settings.receiptPrinter.empty":
    "S tímto telefonem není spárovaná žádná tiskárna. Spárujte ji v nastavení Bluetooth v Androidu s PINem z jejího návodu, často 0000.",
  "settings.receiptPrinter.openBluetoothSettings":
    "Otevřít nastavení Bluetooth",
  "settings.receiptPrinter.showAll": "Zobrazit všechna spárovaná zařízení",
  "settings.receiptPrinter.notPrinter": "Není tiskárna",
  "settings.receiptPrinter.builtIn": "Tiskárna terminálu",
  "settings.receiptPrinter.builtIn.description": "Vestavěná v tomto terminálu",
  "settings.receiptPrinter.otherPrinter": "Jiná tiskárna",
  "settings.receiptPrinter.remove": "Odebrat tiskárnu",
  "settings.receiptPrinter.choosePrinter": "Vybrat tiskárnu",
  "settings.receiptPrinter.browserPrinter": "Tiskárna vybraná v prohlížeči",
  "settings.receiptPrinter.connectAnotherWay": "Připojit jinak",
  "settings.receiptPrinter.way.serialPort": "Přes sériový port Bluetooth",
  "settings.receiptPrinter.way.bluetoothLe": "Přes Bluetooth LE",
  "settings.receiptPrinter.bluetoothFlag.title":
    "Ať si Chrome tiskárnu pamatuje",
  "settings.receiptPrinter.bluetoothFlag.description":
    "Chrome po obnovení stránky tiskárnu zapomene, takže se na ni první tisk po obnovení zeptá znovu. Aby si ji pamatoval, otevřete tuto adresu, zapněte „Use the new permissions backend for Web Bluetooth“ a restartujte Chrome.",
  "settings.receiptPrinter.bluetoothFlag.copy": "Kopírovat adresu",
  "settings.receiptPrinter.bluetoothFlag.copied": "Adresa zkopírována",
  "settings.receiptPrinter.bluetoothFlag.copyFailed":
    "Adresu se nepodařilo zkopírovat",
  "settings.receiptPrinter.chosenGone":
    "Tiskárna {name} už není s tímto telefonem spárovaná.",
  "settings.receiptPrinter.charset.title": "Znaky",
  "settings.receiptPrinter.charset.description":
    "Jak tiskárna dostává písmena. Vytiskněte zkušební stránku a zvolte možnost, jejíž řádek se čte správně.",
  "settings.receiptPrinter.charset.windows1250.title": "Windows-1250",
  "settings.receiptPrinter.charset.windows1250.description":
    "Většina tiskáren prodávaných v Česku, třeba DIR-E58V.",
  "settings.receiptPrinter.charset.cp852.title": "Latin 2",
  "settings.receiptPrinter.charset.cp852.description":
    "Tiskárna nastavená na kódovou stránku 852, třeba Goojprt na ni přepnutý.",
  "settings.receiptPrinter.charset.plain.title": "Bez diakritiky",
  "settings.receiptPrinter.charset.plain.description":
    "Jakákoli tiskárna. Písmena se tisknou bez háčků a čárek.",
  "settings.receiptPrinter.testPage": "Vytisknout zkušební stránku",
  "settings.receiptPrinter.testPage.sent":
    "Zkušební stránka odeslána na {name}",
  "settings.receiptPrinter.goojprt.title": "Tiskárna Goojprt",
  "settings.receiptPrinter.goojprt.description":
    "Experimentální. Tiskárna Goojprt tiskne česká a slovenská písmena až po přepnutí na Latin 2.",
  "settings.receiptPrinter.goojprt.action": "Přepnout na Latin 2",
  "settings.receiptPrinter.goojprt.confirm.title":
    "Přepnout tiskárnu na Latin 2?",
  "settings.receiptPrinter.goojprt.confirm.description":
    "Změní nastavení uložené přímo v tiskárně a je určené pro tiskárny Goojprt. Jiná tiskárna může tisknout nesmysly nebo se změnit tak, že to {appName} nevrátí.",
  "settings.receiptPrinter.goojprt.confirm.cancel": "Zrušit",
  "settings.receiptPrinter.goojprt.switched.title": "Tiskárna přepnuta",
  "settings.receiptPrinter.goojprt.switched.description":
    "Vytisknout zkušební stránku a zkontrolovat řádek Latin 2?",
  "settings.receiptPrinter.goojprt.switched.later": "Teď ne",
  "settings.receiptPrinter.failure.unsupported":
    "Toto zařízení neumí tisknout přes Bluetooth.",
  "settings.receiptPrinter.failure.bluetoothOff":
    "Bluetooth je vypnutý. Zapněte ho a zkuste to znovu.",
  "settings.receiptPrinter.failure.permissionDenied":
    "Tisk potřebuje oprávnění Zařízení v okolí. Povolte ho v nastavení aplikace.",
  "settings.receiptPrinter.failure.notPaired":
    "Tiskárna už není s tímto telefonem spárovaná. Spárujte ji znovu, nebo zvolte jinou.",
  "settings.receiptPrinter.failure.noAnswer":
    "Tiskárna neodpověděla. Zkontrolujte, že je zapnutá a nablízku.",
  "settings.receiptPrinter.failure.writeFailed":
    "Tiskárna přestala přijímat tisk. Zkuste to znovu.",
  "settings.receiptPrinter.failure.noAnswerOrBluetoothOff":
    "Tiskárna neodpověděla. Zkontrolujte, že je zapnutý Bluetooth a tiskárna je zapnutá a nablízku.",
  "settings.receiptPrinter.failure.accessWithdrawn":
    "Prohlížeč už k tiskárně nemá přístup. Vyberte ji znovu.",
  "settings.receiptPrinter.failure.outOfPaper":
    "V tiskárně došel papír. Vložte novou roli a zkuste to znovu.",
  "settings.receiptPrinter.failure.overheated":
    "Tiskárna je přehřátá. Nechte ji vychladnout a zkuste to znovu.",
  "settings.receiptPrinter.failure.busy":
    "Tiskárna je zaneprázdněná. Chvíli počkejte a zkuste to znovu.",
  "settings.receiptPrinter.tryAgain": "Zkusit znovu",
  "settings.receiptPrinter.openAppSettings": "Otevřít nastavení aplikace",
  "settings.accountTransactions.title": "Pohyby na účtu",
  "settings.accountTransactions.empty.title": "Zatím žádné pohyby",
  "settings.accountTransactions.empty.description":
    "Peníze, které na účet přijdou nebo z něj odejdou, se zobrazí tady.",
  "settings.accountTransactions.accountNotFound":
    "Tento účet se nepodařilo najít.",
  "settings.accountTransactions.incoming": "Příchozí",
  "settings.accountTransactions.outgoing": "Odchozí",
  "settings.accountTransactions.linked.payment": "Platba",
  "settings.accountTransactions.linked.withdrawal": "Výběr",
  "settings.accountTransactions.detail.title": "Pohyb na účtu",
  "settings.accountTransactions.detail.notFound":
    "Tento pohyb se nepodařilo najít.",
  "settings.accountTransactions.detail.direction": "Směr",
  "settings.accountTransactions.detail.kind": "Typ",
  "settings.accountTransactions.detail.linked": "Patří k",
  "settings.accountTransactions.detail.constantSymbol": "Konstantní symbol",
  "settings.accountTransactions.detail.specificSymbol": "Specifický symbol",
  "settings.accountTransactions.detail.exitSpeed": "Rychlost",
  "settings.accountTransactions.detail.cashuQuoteId": "ID nabídky",
  "settings.accountTransactions.detail.cashuOperationId": "Operace Cashu",
  "settings.accountTransactions.detail.coopExitRequestId": "Žádost o výstup",
  "settings.accountTransactions.detail.sparkInvoice": "Faktura Spark",
  "settings.accountTransactions.detail.internalTransfer": "Interní převod",
  "settings.accountTransactions.detail.sentToRecipient": "Odesláno příjemci",
  "settings.accountTransactions.detail.paidByPayer": "Zaplatil plátce",
  "catalog.tablePlan.title": "Plánek",
  "catalog.tablePlan.namePrefix": "Stůl",
  "catalog.tablePlan.undo": "Zpět o krok",
  "catalog.tablePlan.redo": "Znovu",
  "catalog.tablePlan.more": "Další akce",
  "catalog.tablePlan.arrange": "Rozmístit automaticky",
  "catalog.tablePlan.arrange.description":
    "Neumístěné stoly dostanou volná místa",
  "catalog.tablePlan.numbering": "Očíslovat stoly",
  "catalog.tablePlan.numbering.description":
    "Přejmenuje stoly v pořadí, v jakém na ně ťuknete",
  "catalog.tablePlan.roomSize": "Velikost místnosti",
  "catalog.tablePlan.clear": "Vymazat plánek",
  "catalog.tablePlan.clear.confirm.title": "Vymazat plánek?",
  "catalog.tablePlan.clear.confirm.description":
    "Všechny stoly zmizí z plánku a zůstanou v oblasti jako neumístěné. Plochy zůstanou.",
  "catalog.tablePlan.zoom.in": "Přiblížit",
  "catalog.tablePlan.zoom.out": "Oddálit",
  "catalog.tablePlan.zoom.fit": "Přizpůsobit oknu",
  "catalog.tablePlan.zoom.value": "{value} %",
  "catalog.tablePlan.metres": "{value} m",
  "catalog.tablePlan.size": "{w} × {h} m",
  "catalog.tablePlan.position": "X {x} m · Y {y} m",
  "catalog.tablePlan.unplaced": "Mimo plánek",
  "catalog.tablePlan.summary": "V plánku: {placed} z {total} · míst: {seats}",
  "catalog.tablePlan.dropToRemove": "Pusťte sem pro odebrání z plánku",
  "catalog.tablePlan.inspector.empty":
    "Ťuknutím vyberete stůl nebo plochu. Podržením stolu začnete vybírat víc stolů.",
  "catalog.tablePlan.seats": "Místa",
  "catalog.tablePlan.seats.decrease": "Ubrat místo",
  "catalog.tablePlan.seats.increase": "Přidat místo",
  "catalog.tablePlan.width": "Šířka",
  "catalog.tablePlan.width.decrease": "Užší",
  "catalog.tablePlan.width.increase": "Širší",
  "catalog.tablePlan.depth": "Hloubka",
  "catalog.tablePlan.depth.decrease": "Mělčí",
  "catalog.tablePlan.depth.increase": "Hlubší",
  "catalog.tablePlan.turn": "Otočit o 90°",
  "catalog.tablePlan.duplicate": "Duplikovat",
  "catalog.tablePlan.place": "Umístit do plánku",
  "catalog.tablePlan.unplace": "Odebrat z plánku",
  "catalog.tablePlan.openForm": "Vše",
  "catalog.tablePlan.zone.untitled": "Plocha",
  "catalog.tablePlan.zone.label": "Popisek",
  "catalog.tablePlan.zone.label.invalid": "Zadejte kratší popisek.",
  "catalog.tablePlan.zone.add": "Plocha s popiskem",
  "catalog.tablePlan.zone.delete": "Smazat plochu",
  "catalog.tablePlan.zone.delete.confirm.title": "Smazat plochu?",
  "catalog.tablePlan.zone.delete.confirm.description":
    "Plocha zmizí z plánku. Stoly zůstanou, kde jsou.",
  "catalog.tablePlan.selection.title": "Vybrané stoly: {count}",
  "catalog.tablePlan.selection.summary": "Míst: {seats}",
  "catalog.tablePlan.selection.clear": "Zrušit výběr",
  "catalog.tablePlan.align": "Zarovnat",
  "catalog.tablePlan.align.left": "Zarovnat vlevo",
  "catalog.tablePlan.align.centre": "Na střed svisle",
  "catalog.tablePlan.align.right": "Zarovnat vpravo",
  "catalog.tablePlan.align.top": "Zarovnat nahoru",
  "catalog.tablePlan.align.middle": "Na střed vodorovně",
  "catalog.tablePlan.align.bottom": "Zarovnat dolů",
  "catalog.tablePlan.distribute": "Rozložit rovnoměrně",
  "catalog.tablePlan.distribute.horizontal": "Vodorovně",
  "catalog.tablePlan.distribute.vertical": "Svisle",
  "catalog.tablePlan.add": "Přidat do plánku",
  "catalog.tablePlan.add.tables": "Nový stůl",
  "catalog.tablePlan.add.elements": "Prvky",
  "catalog.tablePlan.add.hint":
    "Ťuknutím ho vložíte na první volné místo. Nový stůl se objeví i v seznamu stolů.",
  "catalog.tablePlan.preset": "{shape} · {seats}",
  "catalog.tablePlan.preset.square": "Čtverec",
  "catalog.tablePlan.preset.round": "Kruh",
  "catalog.tablePlan.preset.rect": "Obdélník",
  "catalog.tablePlan.unplacedTables": "Neumístěné: {count}",
  "catalog.tablePlan.unplacedTables.none":
    "Všechny stoly oblasti jsou v plánku.",
  "catalog.tablePlan.noRoom":
    "V místnosti už není volné místo, stůl zůstal mimo plánek.",
  "catalog.tablePlan.empty.title": "Plánek je zatím prázdný",
  "catalog.tablePlan.empty.description":
    "Rozmístěte stoly oblasti automaticky, nebo je přidávejte po jednom přes Přidat do plánku.",
  "catalog.tablePlan.empty.description.wide":
    "Rozmístěte stoly oblasti automaticky, nebo ťukejte na neumístěné stoly vlevo.",
  "catalog.tablePlan.empty.noTables":
    "Oblast zatím nemá žádné stoly. Přidejte do plánku nový stůl.",
  "catalog.tablePlan.checks.ok": "Bez kolizí",
  "catalog.tablePlan.checks.errors": "Chyby: {count}",
  "catalog.tablePlan.checks.warnings": "Upozornění: {count}",
  "catalog.tablePlan.checks.title": "Kontrola plánku",
  "catalog.tablePlan.checks.summary":
    "Chyby: {errors} · upozornění: {warnings}",
  "catalog.tablePlan.checks.show": "Ukázat",
  "catalog.tablePlan.checks.footnote":
    "Plánek se uloží i s chybami. Obsluha uvidí stoly přesně tak, jak tu stojí.",
  "catalog.tablePlan.issue.tablesOverlap": "{a} a {b} se překrývají",
  "catalog.tablePlan.issue.tablesOverlap.hint": "Hosté by se u nich nevešli.",
  "catalog.tablePlan.issue.tableOverlapsElement":
    "{table} zasahuje do plochy {element}",
  "catalog.tablePlan.issue.tableOverlapsElement.hint":
    "Část stolu stojí na ploše.",
  "catalog.tablePlan.issue.tableOutsideRoom":
    "{table} přesahuje místnost o {cm} cm",
  "catalog.tablePlan.issue.tableOutsideRoom.hint": "Část stolu leží za stěnou.",
  "catalog.tablePlan.issue.duplicateTableName":
    "Název {name} má víc stolů ({count})",
  "catalog.tablePlan.issue.duplicateTableName.hint":
    "Obsluha by stoly nerozlišila.",
  "catalog.tablePlan.issue.narrowPassage": "{a} a {b}: průchod jen {cm} cm",
  "catalog.tablePlan.issue.narrowPassage.hint":
    "Pro průchod obsluhy doporučujeme aspoň 60 cm.",
  "catalog.tablePlan.numbering.hint":
    "Ťukejte na stoly v pořadí, v jakém je chcete číslovat. Druhé ťuknutí číslo vrátí.",
  "catalog.tablePlan.numbering.prefix": "Předpona",
  "catalog.tablePlan.numbering.start": "Začít od",
  "catalog.tablePlan.numbering.start.decrease": "Méně",
  "catalog.tablePlan.numbering.start.increase": "Více",
  "catalog.tablePlan.numbering.progress": "Očíslováno: {count} z {total}",
  "catalog.tablePlan.numbering.leftToRight": "Zleva doprava",
  "catalog.tablePlan.numbering.cancel": "Zrušit",
  "catalog.tablePlan.numbering.apply": "Použít",
} satisfies Record<keyof typeof enSettings, string>
