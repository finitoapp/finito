import type { enSettings } from "../en/settings.ts"

export const skSettings = {
  "settings.about.app.title": "{appName}",
  "settings.about.description": "Verzia, podmienky a kontakt",
  "settings.about.github.description": "Zapojte sa do vývoja aplikácie",
  "settings.about.github.title": "Zdrojový kód na GitHube",
  "settings.about.privacy.body":
    "{appName} - ZÁSADY OCHRANY SÚKROMIA\n\n1. ZBER DÁT\n{appName} nepredáva osobné údaje a je navrhnuté tak, aby aplikačné dáta zostávali lokálne vo vašom zariadení. Aplikácia ukladá nastavenia terminálu, katalógové dáta, záznamy platieb a súvisiace prevádzkové dáta lokálne a synchronizuje aplikačné dáta cez Evolu.\n\n2. PLATOBNÉ DÁTA\nPlatobné a terminálové dáta môžu obsahovať sumy, časové údaje, názvy položiek, stav platby, informácie o Spark peňaženke, identifikátory zariadení a ďalšie záznamy potrebné na prevádzku bitcoinového platobného terminálu. Chráňte svoje zariadenie, prihlasovacie údaje, zálohy a prístupové dáta k peňaženke, najmä obnovovaciu frázu.\n\n3. SIEŤOVÁ KOMUNIKÁCIA\nAplikácia môže komunikovať s:\n- infraštruktúrou Evolu na synchronizáciu lokálnych aplikačných dát\n- Spark operátormi a poskytovateľmi služieb Spark na prevádzku Spark peňaženky a odosielanie či prijímanie bitcoinových platieb\n- Lightning alebo peňaženkovými službami používanými na vytvorenie alebo vyrovnanie platieb\n- cenovými alebo kurzovými API, ak je zapnutý fiat prepočet\n- Open Food Facts a Open Beauty Facts na dohľadanie naskenovaných čiarových kódov, ak je zapnuté dohľadanie produktov\n- Server {appNameGen} a jeho poskytovateľa AI na odpovede AI asistenta, ak je zapnutý: vaše otázky, odpovede asistenta a, ak to povolíte, účty a platby, ktoré asistent číta\n- vašou bankou (Fio banka alebo MONETA Money Bank) na kontrolu prichádzajúcich platieb, ak je nastavené párovanie platieb: prístupový token k banke a dopyty na pohyby na účte\n- serverom {appNameGen} v EÚ (Frankfurt) ako proxy pre pripojené služby, ak ju na zariadení povolíte: webová verzia cez neho posiela požiadavky na Fio banku a MONETA Money Bank, takže vidí prístupový token k banke a odpovede banky (IBAN a pohyby na účte vrátane súm, protiúčtov, mien platiteľov, symbolov a správ pre príjemcu). Nič z toho neukladá, len to prepošle. Mobilná aplikácia volá banky priamo\n\nTieto služby môžu mať vlastné zásady ochrany súkromia, logy a pravidlá uchovávania dát.\n\n4. ANALYTIKA A HLÁSENIE CHÝB\n{appName} nepoužíva analytické ani sledovacie služby. K dispozícii je voliteľné hlásenie chýb cez Sentry, ktoré pomáha diagnostikovať pády a chyby aplikácie. Je vo východiskovom stave vypnuté a aktivuje sa len vtedy, keď ho zapnete v Nastaveniach > O aplikácii > Dáta a súkromie. Po zapnutí môžu hlásenia chýb obsahovať informácie o zariadení a aplikácii a chybové správy a stack trace; obnovovacie frázy a čísla bankových účtov sú pred odoslaním automaticky redigované.\n\n5. SIEŤ SPARK\nPlatby cez Spark peňaženku spracúvajú Spark operátori a poskytovatelia služieb Spark, ktorí môžu vidieť sumy transakcií, časovanie, identifikátory peňaženky a súvisiace metadáta.\n\n6. ZÁLOHY A SYNCHRONIZÁCIA\nAk sú zapnuté synchronizačné alebo zálohovacie funkcie, aplikačné dáta môžu byť prenášané do synchronizačnej infraštruktúry. So synchronizovanými dátami zaobchádzajte ako s prevádzkovými obchodnými dátami a chráňte každé zariadenie, ktoré k nim má prístup.\n\n7. VYMAZANIE DÁT\n{appName} nemá serverový používateľský účet, v ktorom by prevádzkovateľ mohol vaše dáta vidieť alebo ich za vás vymazať. Dáta patria účtu, ktorý žije vo vašich zariadeniach a je zviazaný s jeho obnovovacou frázou.\n- Dáta v zariadení vymažete odobratím účtu v Nastaveniach > Účet aplikácie, alebo vymazaním dát aplikácie a jej odinštalovaním (v prehliadači vymazaním dát webu). Urobte to na každom zariadení, ktoré účet má.\n- Synchronizované dáta sú uložené zašifrovane na synchronizačných relayoch Evolu, ktoré ich nemôžu prečítať. Môžu tam zostať aj po vymazaní účtu, ale bez obnovovacej frázy ich nikto nerozšifruje: keď účet vymažete zo všetkých zariadení a frázu zničíte, neprečíta ich už nikto.\n- Hlásenia chýb, ktoré ste sa rozhodli odoslať, uchováva Sentry počas svojej doby uchovávania a potom ich vymaže.\n- Platby už vykonané v sieťach Bitcoin, Lightning alebo Spark a dáta už odoslané ďalším službám tretích strán uvedeným vyššie nemôže {appName} ani jeho prevádzkovateľ vymazať.\nVymazaný účet sa bez jeho obnovovacej frázy nedá obnoviť.\n\n8. KONTAKT\nS otázkami k súkromiu alebo k vašim dátam nám napíšte cez kontaktný formulár na {websiteUrl}/sk#contact.\n\nPosledná aktualizácia: november 2026",
  "settings.about.privacy.description":
    "Dáta aplikácie sa ukladajú lokálne a synchronizujú cez Evolu.",
  "settings.about.privacy.heading": "Zásady ochrany súkromia {appNameGen}",
  "settings.about.privacy.summary":
    "Prispôsobené pre lokálny bitcoinový platobný terminál.",
  "settings.about.privacy.title": "Dáta a súkromie",
  "settings.about.terms.body":
    '{appName} - PODMIENKY POUŽÍVANIA\n\n1. PRIJATIE\nPoužívaním tejto aplikácie platobného terminálu súhlasíte s týmito podmienkami.\n\n2. POVAHA SLUŽBY\n{appName} je lokálny bitcoinový platobný terminál využívajúci protokol Spark pre bitcoinové a Lightning platby a súvisiacu platobnú infraštruktúru. Zodpovedáte za konfiguráciu aplikácie, výber služieb aj za nakladanie s prijatými prostriedkami.\n\n3. PRÍSTUP A OBNOVA\nChráňte svoje zariadenie, prihlasovacie údaje, zálohy a všetky prístupové dáta k peňaženke, najmä obnovovaciu frázu. {appName} nemôže obnoviť stratené prihlasovacie údaje, stratenú obnovovaciu frázu ani prostriedky odoslané na nesprávne ciele.\n\n4. BEZ ZÁRUKY\nSoftvér sa poskytuje "tak, ako je", bez akejkoľvek záruky. Používate ho na vlastné riziko.\n\n5. OBMEDZENIE ZODPOVEDNOSTI\nNezodpovedáme za stratu prostriedkov, prerušenie podnikania, zlyhanie platby, chyby v softvéri, chybu používateľa ani zlyhanie siete alebo služby tretej strany.\n\n6. SPARK PEŇAŽENKA\nSpark peňaženka je nekustodiálna: jej kľúče sa odvodzujú vo vašom zariadení z vašej obnovovacej frázy. Prevody závisia od Spark operátorov a poskytovateľov služieb Spark, ktorí môžu zlyhať, byť nedostupní alebo zmeniť svoje podmienky. Držte len zostatky, o ktoré ste pripravení prísť.\n\n7. SÚKROMIE\n{appName} je navrhnuté tak, aby ukladalo aplikačné dáta lokálne a synchronizovalo ich cez Evolu. Platby však môžu byť spracovávané cez sieť Spark, Lightning služby alebo inú infraštruktúru tretích strán, ktoré môžu mať vlastné zásady ochrany súkromia a logy.\n\n8. AKTUALIZÁCIE\nTieto podmienky môžu byť aktualizované. Ďalšie používanie {appNameGen} znamená prijatie aktualizovaných podmienok.\n\nPosledná aktualizácia: október 2026',
  "settings.about.terms.description":
    "Prečítajte si podmienky platné pri používaní {appNameGen}.",
  "settings.about.terms.heading": "Podmienky používania {appNameGen}",
  "settings.about.terms.summary":
    "Prispôsobené pre lokálny bitcoinový platobný terminál.",
  "settings.about.terms.title": "Podmienky používania",
  "settings.about.title": "O aplikácii",
  "settings.accountAndSync": "Účet a synchronizácia",
  "settings.accounts.add.title": "Pridať účet",
  "settings.accounts.list.active": "Aktívny",
  "settings.accounts.list.remove": "Odobrať",
  "settings.accounts.list.switch": "Prepnúť",
  "settings.accounts.nav.description": "Účty na tomto zariadení",
  "settings.accounts.nav.title": "Účty",
  "settings.accounts.remove.confirm.cancel": "Ponechať účet",
  "settings.accounts.remove.confirm.confirm": "Odobrať účet",
  "settings.accounts.remove.confirm.description":
    "Zariadenie tento účet zabudne a zmaže jeho údaje. Zmeny, ktoré z neho ešte neodišli, sa už neodošlú. Vrátiť ho späť ide len pomocou jeho obnovovacej frázy — bez nej je všetko v účte nadobro stratené.",
  "settings.accounts.remove.confirm.title": "Odobrať účet {name}?",
  "settings.accounts.restore.failed":
    "Účet sa nepodarilo obnoviť. Skúste to prosím znova.",
  "settings.accounts.restore.mnemonic.checksum":
    "Slová sú platné, ale fráza nesedí. Skontrolujte poradie a preklepy.",
  "settings.accounts.restore.mnemonic.foreign":
    "Toto vyzerá ako seed z inej peňaženky. {appName} obnovuje len svoje 20-slovné frázy.",
  "settings.accounts.restore.mnemonic.invalid":
    "Zadajte 20 slov obnovovacej frázy {appNameGen}.",
  "settings.accounts.restore.mnemonic.label": "Obnovovacia fráza",
  "settings.accounts.restore.mnemonic.required":
    "Obnovovacia fráza je povinná.",
  "settings.accounts.restore.mnemonic.wordCount":
    "Obnovovacia fráza má 20 slov.",
  "settings.accounts.title": "Účty",
  "settings.appVersion": "Verzia aplikácie:",
  "settings.appVersionCode": "Kód verzie:",
  "settings.appearance": "Vzhľad a jazyk",
  "settings.cashRegisterAccount.enabled.label": "Povoliť pokladnicu",
  "settings.cardSwitchioAccount.enabled.label": "Zapnúť platobný terminál",
  "settings.qerkoTerminal.advanced": "Ďalšie možnosti",
  "settings.qerkoTerminal.code.back": "Späť",
  "settings.qerkoTerminal.code.confirm": "Potvrdiť",
  "settings.qerkoTerminal.code.expired": "Kód vypršal. Vyžiadajte si nový.",
  "settings.qerkoTerminal.code.instructions":
    "Zadajte štvormiestny kód, ktorý Qerko poslalo e-mailom vlastníkovi zadanej firmy. Ak e-mail nedorazil, kontaktujte technickú podporu Qerko.",
  "settings.qerkoTerminal.code.invalid":
    "Kód nie je správny. Zostávajúce pokusy: {count}.",
  "settings.qerkoTerminal.code.label": "Potvrdzovací kód",
  "settings.qerkoTerminal.code.maxAttempts":
    "Príliš veľa chybných kódov. Vyžiadajte si nový.",
  "settings.qerkoTerminal.code.resend": "Poslať kód znova",
  "settings.qerkoTerminal.code.resendIn": "Kód môžete poslať znova o {time}.",
  "settings.qerkoTerminal.code.title": "Zadajte kód",
  "settings.qerkoTerminal.company.country.label": "Krajina",
  "settings.qerkoTerminal.company.identificationNumber.invalid":
    "Zadajte IČO firmy.",
  "settings.qerkoTerminal.company.identificationNumber.label": "IČO",
  "settings.qerkoPayment.title": "Platby cez Qerko",
  "settings.qerkoPayment.unpaired.description":
    "Prepojte účet firmy v Qerku a zákazníci budú platiť naskenovaním QR kódu platby v aplikácii Qerko. Qerko pošle potvrdzovací kód na e-mail firmy.",
  "settings.qerkoPayment.confirm.description":
    "Platby cez Qerko prijíma vždy jedno zariadenie účtu, za všetky zariadenia. Nechajte ho zapnuté s otvorenou aplikáciou, kým zákazníci platia.",
  "settings.qerkoPayment.confirm.thisDevice":
    "Toto zariadenie prijíma platby cez Qerko",
  "settings.qerkoPayment.confirm.finish": "Dokončiť",
  "settings.qerkoPayment.paired.title": "Prepojené s Qerkom",
  "settings.qerkoPayment.paired.description":
    "Zákazníci platia naskenovaním QR kódu platby v aplikácii Qerko.",
  "settings.qerkoPayment.paired.device": "Prijíma platby",
  "settings.qerkoPayment.paired.connection": "Spojenie",
  "settings.qerkoPayment.device.none": "Žiadne zariadenie",
  "settings.qerkoPayment.device.this": "{name} (toto zariadenie)",
  "settings.qerkoPayment.device.other": "Iné zariadenie",
  "settings.qerkoPayment.acceptHere": "Prijímať na tomto zariadení",
  "settings.qerkoPayment.stopHere": "Prestať prijímať tu",
  "settings.qerkoPayment.sandbox": "Sandbox",
  "settings.qerkoPayment.connection.idle": "Nepripojené",
  "settings.qerkoPayment.connection.connecting": "Pripájam…",
  "settings.qerkoPayment.connection.connected": "Pripojené",
  "settings.qerkoPayment.connection.reconnecting":
    "Spojenie sa prerušilo, pripájam znova…",
  "settings.qerkoPayment.connection.stolen":
    "Platby cez Qerko prevzalo iné spojenie. Zvoľte toto zariadenie znova, aby ste ich vrátili sem.",
  "settings.qerkoPayment.connection.unauthorized":
    "Qerko už toto spojenie neprijíma. Zrušte spárovanie a spárujte znova.",
  "settings.qerkoPayment.status.noDevice":
    "Žiadne zariadenie neprijíma platby cez Qerko",
  "settings.qerkoPayment.unpair.confirm.description":
    "Platby cez Qerko skončia na všetkých zariadeniach. Už prijaté platby zostanú, ako sú.",
  "settings.qerkoPayment.location.title": "Vyberte prevádzku",
  "settings.qerkoPayment.location.description":
    "Platby cez Qerko pôjdu na prevádzku, ktorú tu zvolíte. Zmeniť ju pôjde len zrušením spárovania a novým spárovaním.",
  "settings.qerkoPayment.location.label": "Prevádzka",
  "settings.qerkoPayment.location.empty":
    "Qerko pri tejto firme neeviduje žiadnu aktívnu prevádzku.",
  "settings.qerkoPayment.location.failed":
    "Prevádzky sa nepodarilo načítať. Skontrolujte pripojenie a skúste to znova.",
  "settings.qerkoPayment.location.keyRejected":
    "Qerko už toto spojenie neprijíma. Zrušte spárovanie a spárujte znova.",
  "settings.qerkoPayment.location.notFound":
    "Qerko túto prevádzku už nepozná. Vyberte inú.",
  "settings.qerkoPayment.location.retry": "Skúsiť znova",
  "settings.qerkoPayment.location.use": "Použiť túto prevádzku",
  "settings.qerkoPayment.location.none": "Prevádzka nevybraná",
  "settings.qerkoPayment.paired.company": "Firma",
  "settings.qerkoPayment.readiness.active": "Aktívne",
  "settings.qerkoPayment.readiness.connecting": "Pripájam…",
  "settings.qerkoPayment.readiness.notAccepting": "Neprijíma platby",
  "settings.qerkoPayment.paired.enabled": "Metóda zapnutá",
  "settings.qerkoPayment.paired.success.title": "Platby cez Qerko sú zapnuté",
  "settings.qerkoPayment.paired.success.description":
    "Zákazníci zaplatia naskenovaním QR kódu na obrazovke platby, v záložke Qerko.",
  "settings.qerkoPayment.paired.success.noDevice":
    "Zatiaľ ich však neprijíma žiadne zariadenie. Zvoľte ho nižšie.",
  "settings.qerkoPayment.enabled.label": "Zapnúť platby cez Qerko",
  "settings.qerkoPayment.status.notPaired": "Nespárované s Qerkom",
  "settings.qerkoTerminal.enabled.label": "Zapnúť terminál Qerko",
  "settings.qerkoTerminal.environment.description":
    "Sandbox pracuje s testovacími údajmi a nestrháva peniaze zo žiadnej skutočnej karty. Vyberte ho len na vyskúšanie prepojenia.",
  "settings.qerkoTerminal.environment.label": "Prostredie Qerko",
  "settings.qerkoTerminal.environment.production": "Produkcia",
  "settings.qerkoTerminal.environment.sandbox": "Sandbox (testovanie)",
  "settings.qerkoTerminal.error.unreachable":
    "Qerko sa nepodarilo zastihnúť. Skontrolujte pripojenie a skúste to znova.",
  "settings.qerkoTerminal.paired.company": "Firma",
  "settings.qerkoTerminal.paired.description":
    "Platby kartou na tomto zariadení pôjdu na terminál vybraný nižšie.",
  "settings.qerkoTerminal.paired.environmentReadOnly":
    "Ak chcete prostredie zmeniť, zrušte párovanie a spárujte znova.",
  "settings.qerkoTerminal.paired.keyName": "Názov prepojenia",
  "settings.qerkoTerminal.paired.title": "Prepojené s Qerkom",
  "settings.qerkoTerminal.requestCode": "Poslať kód",
  "settings.qerkoTerminal.status.noTerminal":
    "Na tomto zariadení nie je vybraný terminál",
  "settings.qerkoTerminal.status.notPaired": "Nespárované s Qerkom",
  "settings.cardSwitchioAccount.info.contract":
    "uzavretú zmluvu s poskytovateľom platobného riešenia, napríklad Comgate.",
  "settings.cardSwitchioAccount.info.description":
    "Na prijímanie platieb platobnou kartou potrebujete:",
  "settings.cardSwitchioAccount.info.switchioPay":
    "aplikáciu SwitchioPay na tomto zariadení,",
  "settings.cardSwitchioAccount.info.switchioPayLink":
    "O aplikácii SwitchioPay",
  "settings.cardSwitchioAccount.info.title": "Platby platobnou kartou",
  "settings.cardSwitchioAccount.autoLaunch.title": "Spustenie terminálu",
  "settings.cardSwitchioAccount.autoLaunch.description":
    "Kedy platobná obrazovka spustí SwitchioPay bez tlačidla.",
  "settings.cardSwitchioAccount.autoLaunch.open.title":
    "Hneď po otvorení platby",
  "settings.cardSwitchioAccount.autoLaunch.open.description":
    "Aj keď sa platba otvorí na záložke karty. Keď zákazník zaplatí inak, po zatvorení SwitchioPay zostane pokus na kontrolu.",
  "settings.cardSwitchioAccount.autoLaunch.select.title":
    "Po prepnutí na kartu",
  "settings.cardSwitchioAccount.autoLaunch.select.description":
    "Keď ťuknete na záložku karty. Platba otvorená rovno na nej čaká na tlačidlo.",
  "settings.cardSwitchioAccount.autoLaunch.button.title": "Len tlačidlom",
  "settings.cardSwitchioAccount.autoLaunch.button.description":
    "SwitchioPay sa spustí len po ťuknutí na Zaplatiť platobnou kartou.",
  "settings.cardSwitchioAccount.manualConfirm.title": "Ručné potvrdenie platby",
  "settings.cardSwitchioAccount.manualConfirm.description":
    "Platbu platobnou kartou bude možné označiť ako zaplatenú aj bez SwitchioPay, napríklad keď karta prešla na inom termináli.",
  "settings.cardSwitchioAccount.manualConfirm.label":
    "Povoliť ručné potvrdenie",
  "settings.cardSwitchioAccount.notInstalledWarning":
    "Aplikácia SwitchioPay nie je na tomto zariadení nainštalovaná.",
  "settings.cardSwitchioAccount.nativeRuntimeWarning":
    "Platobný terminál je dostupný len v natívnej aplikácii.",
  "catalog.categories.add": "Pridať kategóriu",
  "catalog.categories.delete": "Vymazať kategóriu",
  "catalog.categories.delete.confirm.cancel": "Zrušiť",
  "catalog.categories.delete.confirm.confirm": "Vymazať",
  "catalog.categories.delete.confirm.description":
    "Položky priradené ku kategórii {name} sa po vymazaní zobrazia ako nekategorizované.",
  "catalog.categories.delete.confirm.title": "Vymazať kategóriu {name}?",
  "catalog.categories.description": "Zoskupte svoje produkty a služby",
  "catalog.categories.empty.description":
    "Pridajte kategórie na zoskupenie produktov a služieb, potom ich priraďte vo formulári položky.",
  "catalog.categories.empty.title": "Zatiaľ žiadne kategórie",
  "catalog.categories.emptySearch": "Vyhľadávanie nenašlo žiadne kategórie.",
  "catalog.categories.form.card.description":
    "Názov zobrazený pri zoskupovaní položiek a filtrovaní na účte.",
  "catalog.categories.form.card.title": "Detaily",
  "catalog.categories.form.invalidId": "Neplatné ID kategórie.",
  "catalog.categories.form.name.invalid": "Zadajte názov.",
  "catalog.categories.form.name.label": "Názov",
  "catalog.categories.form.name.placeholder": "napr. Nápoje",
  "catalog.categories.form.notFound": "Táto kategória už neexistuje.",
  "catalog.categories.form.save.create": "Pridať kategóriu",
  "catalog.categories.form.saved.create": "Kategória pridaná.",
  "catalog.categories.form.title.create": "Pridať kategóriu",
  "catalog.categories.form.title.edit": "Upraviť kategóriu",
  "catalog.categories.search": "Hľadať kategórie...",
  "catalog.categories.search.clear.aria": "Vymazať hľadanie",
  "catalog.categories.title": "Kategórie",
  "settings.cashuAccount.title": "Peňaženka Linky",
  "settings.cashuAccount.wallet.title": "Peňaženka zdieľaná s Linky",
  "settings.cashuAccount.wallet.description":
    "Platby Cashu idú do tej istej ecash peňaženky, ktorú ukazuje vaša aplikácia Linky. Jej zostatok zahŕňa aj peniaze prijaté v Linky.",
  "settings.cashuAccount.defaultMint": "Predvolený mint",
  "settings.cashuAccount.syncing": "Synchronizujem peňaženku s Linky...",
  "settings.cashuAccount.empty": "Peňaženka zatiaľ nemá žiadny ecash.",
  "settings.cashuMints.title": "Minty",
  "settings.cashuMints.known": "Vaše minty",
  "settings.cashuMints.suggested": "Odporúčané minty",
  "settings.cashuMints.empty": "Peňaženka zatiaľ nepozná žiadny mint.",
  "settings.cashuMints.default": "Predvolený",
  "settings.cashuMints.add": "Pridať mint",
  "settings.cashuMints.url": "Adresa mintu",
  "settings.cashuMints.addDescription":
    "Mint sa pred pridaním overí. Pridanie nemení predvolený mint ani to, ktoré tokeny platia vaše platby.",
  "settings.cashuMints.addError.invalid": "Toto nie je adresa mintu.",
  "settings.cashuMints.addError.unreachable": "Mint neodpovedal.",
  "settings.cashuMints.addError.rejected":
    "Mint bol odmietnutý: nenačítal sa, alebo uvádza kľúče iného mintu.",
  "settings.cashuMints.invalid": "Táto adresa mintu nie je platná.",
  "settings.cashuMints.infoUnavailable": "Mint neodpovedal.",
  "settings.cashuMints.balance": "Zostatok: {amount}",
  "settings.cashuMints.defaultWarning":
    "Nové platby Cashu použijú tento mint, aj v Linky. Lightning adresa v Linky bude ďalej platiť do starého mintu, kým predvolený mint nezmeníte v Linky.",
  "settings.cashuMints.setDefault": "Nastaviť ako predvolený",
  "settings.cashuMints.remove": "Odobrať mint",
  "settings.cashuMints.removeError.inUse":
    "Mint ešte drží ecash, preto ho nemožno odobrať.",
  "settings.cashuMints.move.title": "Presunúť prostriedky",
  "settings.cashuMints.move.description":
    "Presunie ecash z tohto mintu do predvoleného mintu {mint} cez Lightning.",
  "settings.cashuMints.move.amount": "Suma v sat",
  "settings.cashuMints.move.amountDescription":
    "Nechajte prázdne, ak chcete presunúť všetko.",
  "settings.cashuMints.move.estimate": "Odhadnúť náklady",
  "settings.cashuMints.move.estimateResult":
    "Dorazí {amount}; z tohto mintu odíde najviac {total}.",
  "settings.cashuMints.move.confirm": "Presunúť",
  "settings.cashuMints.movePinDetail": "{amount} do {mint}",
  "settings.cashuMints.moveError.unreachable":
    "Niektorý mint neodpovedal. Skúste to neskôr.",
  "settings.cashuMints.moveError.rejected": "Mint presun odmietol.",
  "settings.cashuMints.moveError.nothing": "Nie je čo presunúť.",
  "settings.cashuMints.moveError.insufficient":
    "Zostatok nepokryje túto sumu a poplatky.",
  "settings.cashuMints.moveError.pending":
    "Presun je na ceste a dokončí sa sám.",
  "settings.cashuAccount.mints": "Minty",
  "settings.cashuAccount.mintsDescription":
    "Predvolený mint, zostatky, presun prostriedkov",
  "settings.cashuAccount.withdraw": "Vybrať prostriedky",
  "settings.cashuAccount.withdrawDescription": "Odoslať ecash cez Lightning",
  "settings.cashuAccount.enabled.label": "Prijímať Cashu",
  "settings.dayEnd.calendarDays":
    "Doklady, účtovníctvo a exporty zostávajú po kalendárnych dňoch.",
  "settings.dayEnd.description":
    "Predaje pred touto hodinou sa počítajú do predchádzajúceho dňa, v Aktivite aj v Štatistikách, a to aj spätne. Nastavte hodinu alebo dve po záverečnej.",
  "settings.dayEnd.midnight": "Polnoc",
  "settings.dayEnd.title": "Koniec dňa",
  "settings.debugConsole.cashu.title": "Cashu peňaženka Linky (vývoj)",
  "settings.debugConsole.cashu.activeShard": "Aktívny shard: {index}",
  "settings.debugConsole.cashu.hydrated": "Synchronizované: {hydrated}",
  "settings.debugConsole.cashu.noBalance": "Žiadne dostupné proofy.",
  "settings.debugConsole.cashu.writeTestSetting":
    "Zapísať testovacie nastavenie pre Linky",
  "settings.debugConsole.clear": "Vymazať",
  "settings.debugConsole.description":
    "Zobraziť zachytený konzolový výstup aplikácie",
  "settings.debugConsole.empty":
    "Zatiaľ nie sú zachytené žiadne záznamy konzoly.",
  "settings.debugConsole.history.title": "História výstupu konzoly",
  "settings.debugConsole.pause": "Pozastaviť",
  "settings.debugConsole.resume": "Pokračovať",
  "settings.debugConsole.title": "Debug Console",
  "settings.debugConsole.copy": "Kopírovať",
  "settings.debugConsole.copied": "Skopírované do schránky",
  "settings.debugConsole.copyFailed": "Kopírovanie do schránky zlyhalo",
  "settings.debugConsole.showPayload": "Zobraziť payload",
  "settings.debugConsole.copyEntry": "Kopírovať záznam",
  "settings.debugConsole.export": "Exportovať",
  "settings.debugConsole.exported": "Výpis exportovaný",
  "settings.debugConsole.exportFailed": "Výpis sa nepodarilo exportovať",
  "settings.debugConsole.filter.level": "Úroveň",
  "settings.debugConsole.filter.level.all": "Všetko",
  "settings.debugConsole.filter.level.info": "Info+",
  "settings.debugConsole.filter.level.warn": "Varovania+",
  "settings.debugConsole.filter.level.error": "Chyby",
  "settings.debugConsole.filter.levelWithCount": "{level} ({count})",
  "settings.debugConsole.filter.sources": "Zdroje",
  "settings.debugConsole.filter.source.other": "Ostatné",
  "settings.debugConsole.filter.search": "Hľadať vo výpise",
  "settings.debugConsole.filter.noMatches":
    "Filtrom nezodpovedá žiadny záznam.",
  "settings.debugConsole.filter.clear": "Zrušiť filtre",
  "settings.debugConsole.filter.counter": "{shown} / {total}",
  "settings.debugConsole.sendToSupport": "Poslať podpore",
  "settings.debugConsole.sendToSupport.confirm.title": "Poslať výpis podpore?",
  "settings.debugConsole.sendToSupport.confirm.description":
    "Zobrazený výpis so skrytými citlivými údajmi sa odošle tímu podpory ako správa v chate. Dlhý výpis sa skráti na najnovšie záznamy.",
  "settings.debugConsole.sendToSupport.confirm.action": "Odoslať",
  "settings.debugConsole.sendToSupport.confirm.cancel": "Zrušiť",
  "settings.debugConsole.sendToSupport.message.intro":
    "Výpis Debug Console (počet záznamov: {count}):",
  "settings.debugConsole.sendToSupport.message.truncated":
    "(skrátené na najnovšie: {count} z {total})",
  "settings.debugConsole.sent": "Výpis odoslaný podpore",
  "settings.debugConsole.sendFailed": "Výpis sa nepodarilo odoslať",
  "settings.demoData.accountName": "Demo kaviareň",
  "settings.demoData.action": "Vytvoriť demo účet",
  "settings.demoData.action.pending": "Vytvára sa…",
  "settings.demoData.confirm.cancel": "Zrušiť",
  "settings.demoData.confirm.confirm": "Vytvoriť a vygenerovať",
  "settings.demoData.confirm.description":
    "Aplikácia sa prepne na nový demo účet a naplní ho fiktívnymi dátami. Vrátiť to ide len odobratím demo účtu.",
  "settings.demoData.confirm.title": "Vytvoriť demo účet?",
  "settings.demoData.current.description":
    "Všetko v ňom je fiktívne a nikdy sa nesynchronizuje. Na skutočný účet sa prepnete v sekcii Účty.",
  "settings.demoData.current.title": "Ste v demo účte",
  "settings.demoData.description":
    "Naplniť samostatný demo účet fiktívnymi predajmi",
  "settings.demoData.title": "Demo dáta",
  "settings.demoData.warning.duration":
    "Generovanie začne dneškom a postupuje deň po dni do minulosti. Tri mesiace trvajú asi pol hodiny, na telefóne dlhšie, ale môžete ho kedykoľvek zastaviť: rozpracovaný deň sa dokončí a doterajšia história zostane.",
  "settings.demoData.warning.irreversible":
    "Demo účet sa nenávratne naplní až tromi mesiacmi fiktívneho katalógu, stolov, platieb a refundácií. Nedajú sa mazať po jednom, len spolu s celým demo účtom.",
  "settings.demoData.warning.newAccount":
    "Na zariadení vznikne nový účet „{name}“ a stane sa aktívnym. Váš súčasný účet a jeho dáta zostanú nedotknuté; prepnete sa naň späť v sekcii Účty.",
  "settings.demoData.warning.relays":
    "Synchronizačné relaye sú pre demo účet vypnuté a nedajú sa zapnúť, takže sa fiktívne dáta nikdy nedostanú na relay ani do iného zariadenia.",
  "settings.demoData.warning.services":
    "Nič sa neodosiela do banky, platobného terminálu ani do siete Lightning: všetky vonkajšie služby sú simulované. EET zostáva vypnuté.",
  "settings.demoData.warning.title": "Prečítajte si pred generovaním",
  "settings.developers": "Pre vývojárov",
  "settings.otaUpdates.title": "Aktualizácie OTA",
  "settings.otaUpdates.unknown": "Neznámy kanál",
  "settings.otaUpdates.edgeConfirm.title": "Prepnúť na Edge?",
  "settings.otaUpdates.edgeConfirm.description":
    "Edge obsahuje experimentálne aktualizácie. Môžu narušiť prevádzku pokladnice. Používajte ho iba na testovacom zariadení.",
  "settings.otaUpdates.edgeConfirm.confirm": "Prepnúť na Edge",
  "settings.otaUpdates.edgeConfirm.cancel": "Zrušiť",
  "settings.otaUpdates.channel.production.title": "Produkcia",
  "settings.otaUpdates.channel.edge.title": "Edge",
  "settings.otaUpdates.checkNow": "Skontrolovať aktualizáciu",
  "settings.otaUpdates.channel.edge.description":
    "Najnovšia verzia, na vyskúšanie skôr než ostatní",
  "settings.otaUpdates.description": "Kanál, stav a inštalácia aktualizácií",
  "settings.otaUpdates.descriptionPending":
    "Nová verzia je pripravená na inštaláciu",
  "settings.otaUpdates.off.title":
    "Aktualizácie OTA sú v tejto zostave vypnuté",
  "settings.otaUpdates.off.native":
    "Vývojové a testovacie zostavy spúšťajú kód, s ktorým boli zostavené.",
  "settings.otaUpdates.emergency.title": "Posledná aktualizácia sa nespustila",
  "settings.otaUpdates.emergency.description":
    "{appName} beží z verzie vstavanej v aplikácii.",
  "settings.otaUpdates.state.checking": "Hľadám aktualizáciu…",
  "settings.otaUpdates.state.downloading": "Sťahujem aktualizáciu…",
  "settings.otaUpdates.state.failed": "Kontrola zlyhala",
  "settings.otaUpdates.state.pending": "Nová verzia je pripravená",
  "settings.otaUpdates.state.upToDate": "Máte najnovšiu verziu",
  "settings.otaUpdates.state.unchecked": "Od spustenia neskontrolované",
  "settings.otaUpdates.state.lastCheck": "Skontrolované {time}",
  "settings.otaUpdates.state.pendingUpdate": "Aktualizácia {id}",
  "settings.otaUpdates.install": "Nainštalovať a reštartovať",
  "settings.otaUpdates.installHint":
    "Reštart trvá pár sekúnd. Otvorené účty zostanú.",
  "settings.otaUpdates.channel.title": "Kanál aktualizácií",
  "settings.otaUpdates.channel.hint":
    "Po zmene kanála {appName} hneď hľadá aktualizáciu. Stiahnutá verzia sa spustí po reštarte.",
  "settings.otaUpdates.channel.production.description":
    "Stabilná verzia na každodennú prevádzku",
  "settings.otaUpdates.running.title": "Spustená verzia",
  "settings.otaUpdates.running.versionCode": "Kód verzie {code}",
  "settings.otaUpdates.running.update": "Aktualizácia",
  "settings.otaUpdates.running.embedded": "Vstavaná v aplikácii",
  "settings.otaUpdates.running.createdAt": "Vydaná",
  "settings.otaUpdates.running.commit": "Commit",
  "settings.otaUpdates.running.runtime": "Runtime",
  "settings.otaUpdates.running.server": "Server",
  "settings.otaUpdates.report.title": "Zdieľať prehľad aktualizácií",
  "settings.otaUpdates.report.description":
    "Stav a záznamy za posledných 24 hodín ako súbor JSON",
  "settings.otaUpdates.report.failed": "Prehľad sa nepodarilo zdieľať.",
  "settings.donations.amount.invalid": "Zadajte kladný celý počet sats.",
  "settings.donations.amount.range": "Suma je mimo povolený rozsah daru.",
  "settings.donations.amount.required": "Zadajte sumu daru.",
  "settings.donations.create": "Vytvoriť faktúru",
  "settings.donations.create.pending": "Vytváram faktúru...",
  "settings.donations.description": "Podporte vývoj {appNameGen}",
  "settings.donations.fiat.description": "Používa aktuálne vybranú fiat menu.",
  "settings.donations.fiat.label": "Suma",
  "settings.donations.form.description":
    "Zadajte jednu sumu. Druhé pole sa dopočíta podľa aktuálneho BTC kurzu.",
  "settings.donations.form.title": "Suma daru",
  "settings.donations.history.amount": "{amount} sats",
  "settings.donations.history.empty.description":
    "Dary sa tu zobrazia, akonáhle nejaký príde.",
  "settings.donations.history.empty.title": "Zatiaľ žiadne dary",
  "settings.donations.history.error": "Históriu darov sa nepodarilo načítať.",
  "settings.donations.history.more": "Zobraziť ďalšie",
  "settings.donations.history.retry": "Skúsiť znova",
  "settings.donations.history.title": "Posledné dary",
  "settings.donations.invoice.backToSettings": "Späť do nastavení",
  "settings.donations.invoice.copied": "Faktúra skopírovaná.",
  "settings.donations.invoice.copy": "Skopírovať faktúru",
  "settings.donations.invoice.copyFailed": "Faktúru sa nepodarilo skopírovať.",
  "settings.donations.invoice.description":
    "Naskenujte túto Lightning faktúru pre zaplatenie.",
  "settings.donations.invoice.error": "Faktúru pre dar sa nepodarilo vytvoriť.",
  "settings.donations.invoice.missing": "Faktúra pre dar chýba.",
  "settings.donations.invoice.openWallet": "Otvoriť v peňaženke",
  "settings.donations.invoice.title": "Lightning faktúra",
  "settings.donations.invoice.verify.error": "Platbu sa nepodarilo overiť.",
  "settings.donations.invoice.verify.paid": "Platba prijatá",
  "settings.donations.invoice.verify.paid.description":
    "Ďakujeme za podporu vývoja tejto aplikácie.",
  "settings.donations.invoice.verify.waiting": "Čakám na platbu...",
  "settings.donations.metadata.error":
    "Darovaciu Lightning adresu sa nepodarilo načítať.",
  "settings.donations.rate.error": "BTC kurz sa nepodarilo načítať.",
  "settings.donations.sats.description": "Iba celé sats.",
  "settings.donations.sats.label": "Sats",
  "settings.donations.sats.range": "Povolený rozsah: {min}-{max} sats.",
  "settings.donations.title": "Dary",
  "settings.eet.attempt.answeredIn": "Odpoveď za",
  "settings.eet.attempt.device": "Odoslalo zariadenie",
  "settings.eet.attempt.error": "Chyba",
  "settings.eet.attempt.errorCode": "Kód chyby",
  "settings.eet.attempt.errorType": "Typ chyby",
  "settings.eet.attempt.messageUuid": "UUID správy",
  "settings.eet.attempt.milliseconds": "{ms} ms",
  "settings.eet.attempt.next": "Nadväzujúci pokus",
  "settings.eet.attempt.noRequest": "Požiadavka sa neodoslala",
  "settings.eet.attempt.noResponse": "Žiadna odpoveď neprišla",
  "settings.eet.attempt.notFound": "Táto požiadavka na zariadení nie je.",
  "settings.eet.attempt.note.unanswered":
    "Požiadavka odišla, ale platná odpoveď neprišla. EET ju mohlo zaevidovať, preto sa ďalšie pokusy posielajú ako opakované zaslanie.",
  "settings.eet.attempt.note.unfinished":
    "Požiadavka odišla a jej výsledok sa nezapísal: buď sa na odpoveď ešte čaká, alebo aplikácia skončila skôr, než prišla. EET ju mohlo zaevidovať, preto sa ďalšie pokusy posielajú ako opakované zaslanie.",
  "settings.eet.attempt.previous": "Predchádzajúci pokus",
  "settings.eet.attempt.progress": "Priebeh",
  "settings.eet.attempt.refund": "Vrátenie {amount}",
  "settings.eet.attempt.request": "Požiadavka",
  "settings.eet.attempt.response": "Odpoveď",
  "settings.eet.attempt.sale": "Odoslaná tržba",
  "settings.eet.attempt.sentAt": "Odoslané",
  "settings.eet.attempt.share": "Zdieľať {label}",
  "settings.eet.attempt.shareFailed": "Súbor sa nepodarilo zdieľať.",
  "settings.eet.attempt.submission": "Zaslanie",
  "settings.eet.attempt.submission.first": "Prvotné",
  "settings.eet.attempt.submission.repeat": "Opakované",
  "settings.eet.attempt.subtitle.first": "{title} · prvotné zaslanie",
  "settings.eet.attempt.subtitle.repeat": "{title} · opakované zaslanie",
  "settings.eet.attempt.title": "Požiadavka do EET",
  "settings.eet.attempt.totalAmount": "Celková tržba",
  "settings.eet.attempt.waited": "Čakané",
  "settings.eet.attempt.xmlSize": "XML · {size}",
  "settings.eet.certificate.description":
    "Certifikát, ktorý vydala CA EET na podpisovanie tržieb. Určuje evidujúce EIČ a {appName} si jeho heslo neukladá.",
  "settings.eet.certificate.eic": "Evidujúce EIČ",
  "settings.eet.certificate.error.expired": "Platnosť certifikátu skončila.",
  "settings.eet.certificate.error.fileRequired":
    "Vyberte súbor s certifikátom.",
  "settings.eet.certificate.error.notYetValid":
    "Certifikát ešte nie je platný.",
  "settings.eet.certificate.error.unreadable":
    "Súbor nie je čitateľný certifikát pokladnice.",
  "settings.eet.certificate.error.withoutEic": "Certifikát neuvádza EIČ.",
  "settings.eet.certificate.error.withoutKey":
    "Súbor neobsahuje súkromný kľúč k certifikátu.",
  "settings.eet.certificate.error.wrongPassword": "Heslo nie je správne.",
  "settings.eet.certificate.expired.description":
    "Tržby nie je možné evidovať, kým neimportujete nový certifikát.",
  "settings.eet.certificate.expired.title": "Platnosť certifikátu skončila",
  "settings.eet.certificate.expiresSoon.description":
    "Obnovte ho v portáli EET a importujte nový certifikát.",
  "settings.eet.certificate.expiresSoon.title":
    "Platnosť certifikátu čoskoro skončí",
  "settings.eet.certificate.file.description":
    "Súbor .p12 stiahnutý z portálu EET.",
  "settings.eet.certificate.file.label": "Súbor s certifikátom",
  "settings.eet.certificate.import": "Importovať certifikát",
  "settings.eet.certificate.imported": "Certifikát je importovaný",
  "settings.eet.certificate.none":
    "Zatiaľ nie je importovaný žiadny certifikát.",
  "settings.eet.certificate.password.label": "Heslo k certifikátu",
  "settings.eet.certificate.testBadge": "Testovací certifikát",
  "settings.eet.certificate.title": "Certifikát pokladnice",
  "settings.eet.certificate.validTo": "Platný do {date}",
  "settings.eet.enabled.description":
    "Evidujú sa len platby prijaté po zapnutí.",
  "settings.eet.enabled.incomplete":
    "EET nie je možné zapnúť, kým nie je nastavený certifikát a číslo evidenčnej jednotky.",
  "settings.eet.enabled.label": "Evidovať tržby v EET",
  "settings.eet.enabled.missing": "Na zapnutie EET doplňte {missing}.",
  "settings.eet.certificateScreen.another": "Vybrať iný súbor",
  "settings.eet.certificateScreen.current": "Súčasný certifikát",
  "settings.eet.certificateScreen.eicCheck": "Je to vaše DIČ?",
  "settings.eet.certificateScreen.lead":
    "Pokladničný certifikát z MOJE daně (súbor .p12) a jeho heslo.",
  "settings.eet.certificateScreen.load": "Načítať",
  "settings.eet.certificateScreen.new": "Nový certifikát",
  "settings.eet.certificateScreen.noCertificate": "Najprv vytvoriť certifikát",
  "settings.eet.certificateScreen.otherDevice": "Z iného zariadenia",
  "settings.eet.certificateScreen.save": "Uložiť",
  "settings.eet.certificateScreen.thisDevice": "Z tohto zariadenia",
  "settings.eet.certificateScreen.title": "Certifikát",
  "settings.eet.certificateScreen.trial": "Len vyskúšať nanečisto",
  "settings.eet.certificateScreen.validUntil": "do {date}",
  "settings.eet.help.certificate.missingTab":
    "Záložku nevidíte? Na úvodnej stránke kliknite na {button}.",
  "settings.eet.help.certificate.title": "Pokladničný certifikát",
  "settings.eet.help.certificate.continue": "Certifikát mám, pokračovať",
  "settings.eet.help.login.title": "Prihlásenie do MOJE daně",
  "settings.eet.help.more": "Ďalšie",
  "settings.eet.help.otherDevice.title": "Certifikát z iného zariadenia",
  "settings.eet.help.start": "Ako začať",
  "settings.eet.help.title": "Pomocník",
  "settings.eet.help.trial.description":
    "{appName} použije jeden z oficiálnych testovacích certifikátov finančnej správy a tržby posiela do jej testovacieho prostredia, kde sa nič neeviduje. Na ostrú prevádzku prejdete neskôr s vlastným certifikátom.",
  "settings.eet.help.trial.title": "Nanečisto",
  "settings.eet.help.unit.title": "Evidenčná jednotka",
  "settings.eet.transfer.code": "Opíšte kód na druhom zariadení",
  "settings.eet.transfer.connecting": "Spájame sa s druhým zariadením…",
  "settings.eet.transfer.description":
    "Na počítači alebo inom telefóne otvorte {address} a vložte tam certifikát s heslom. Stránka ukáže QR kód: naskenujte ho týmto telefónom.",
  "settings.eet.transfer.restart": "Začať znova",
  "settings.eet.transfer.scan": "Naskenovať QR kód",
  "settings.eet.transfer.waiting": "Čakáme na certifikát",
  "settings.eet.environment.description": "Kam {appName} tržby odosiela.",
  "settings.eet.environment.playground.description":
    "Len na skúšku. Nič sa neeviduje u finančnej správy.",
  "settings.eet.environment.playground.title": "Skúšobná prevádzka",
  "settings.eet.environment.production.description":
    "Tržby sa evidujú u finančnej správy.",
  "settings.eet.environment.production.title": "Ostrá prevádzka",
  "settings.eet.environment.productionUnavailable":
    "Ostrá prevádzka v tejto verzii {appNameGen} zatiaľ nie je dostupná.",
  "settings.eet.environment.sandboxConfirm.cancel": "Zrušiť",
  "settings.eet.environment.sandboxConfirm.confirm": "Prepnúť na skúšobnú",
  "settings.eet.environment.sandboxConfirm.description":
    "Tržby sa budú odosielať len do testovacieho prostredia EET. U finančnej správy sa evidovať nebudú.",
  "settings.eet.environment.sandboxConfirm.title":
    "Prepnúť EET na skúšobnú prevádzku?",
  "settings.eet.environment.saved": "Prostredie je uložené",
  "settings.eet.environment.testCertificateBlocksProduction":
    "Pred prepnutím na ostrú prevádzku nahrajte vlastný certifikát.",
  "settings.eet.environment.title": "Prostredie",
  "settings.eet.environment.heading": "Kam sa tržby posielajú",
  "settings.eet.establishment.description":
    "Číslo evidenčnej jednotky pridelené v MOJE daně.",
  "settings.eet.establishment.invalid": "Zadajte celé číslo bez úvodných núl.",
  "settings.eet.establishment.label": "Číslo evidenčnej jednotky",
  "settings.eet.gap.certificate": "certifikát pokladnice",
  "settings.eet.gap.certificateExpired": "platný certifikát",
  "settings.eet.gap.establishment": "číslo evidenčnej jednotky",
  "settings.eet.gap.pair": "{first} a {second}",
  "settings.eet.log.code": "kód {code}",
  "settings.eet.log.empty.description":
    "V tomto období sa do EET nič neodoslalo.",
  "settings.eet.log.empty.payment": "K tejto platbe sa do EET nič neodoslalo.",
  "settings.eet.log.empty.title": "Žiadne požiadavky",
  "settings.eet.log.export": "Export do CSV",
  "settings.eet.log.exportDialog.cancel": "Zrušiť",
  "settings.eet.log.exportDialog.count": "Požiadavky",
  "settings.eet.log.exportDialog.failed": "Export sa nepodaril.",
  "settings.eet.log.exportDialog.file": "Súbor",
  "settings.eet.log.exportDialog.period": "Obdobie",
  "settings.eet.log.exportDialog.saved": "Exportované.",
  "settings.eet.log.exportDialog.submit": "Exportovať",
  "settings.eet.log.exportDialog.withXml": "Priložiť XML požiadavky a odpovede",
  "settings.eet.log.exportDialog.withXml.off":
    "Len prehľad bez XML. Súbor bude mať asi {size}.",
  "settings.eet.log.exportDialog.withXml.on":
    "Na preukázanie v prípadnom spore. Súbor bude mať asi {size}.",
  "settings.eet.log.exportDialog.withXml.tooMany":
    "XML sa dá priložiť najviac k {max} požiadavkám. Zvoľte kratšie obdobie.",
  "settings.eet.log.filter.remove": "Zrušiť filter {name}",
  "settings.eet.log.kind.extra": "Doplatok · {title}",
  "settings.eet.log.kind.reversal": "Storno · vrátenie k {title}",
  "settings.eet.log.kind.sale": "Tržba · {title}",
  "settings.eet.log.kind.testSale": "Testovacia tržba",
  "settings.eet.log.kind.verification": "Overovacia správa",
  "settings.eet.log.state.accepted": "Prijaté",
  "settings.eet.log.state.rejected": "Odmietnuté",
  "settings.eet.log.state.retry": "Skúsiť znova",
  "settings.eet.log.state.unanswered": "Bez platnej odpovede",
  "settings.eet.log.state.unfinished": "Bez výsledku",
  "settings.eet.log.state.unsent": "Neodoslané",
  "settings.eet.log.state.verified": "Overené",
  "settings.eet.log.submission.first": "prvotné",
  "settings.eet.log.submission.repeat": "opakované",
  "settings.eet.log.summary":
    "Požiadavky: {total} · prijaté: {confirmed} · bez potvrdenia: {unconfirmed}",
  "settings.eet.log.sync.label": "Synchronizovať log medzi zariadeniami",
  "settings.eet.log.sync.off":
    "Ide len o technický záznam toho, čo odišlo do EET a čo sa vrátilo. Tržby, ich FIK a stav evidencie sa synchronizujú vždy. Väčšinou to nie je potrebné: každé zariadenie si drží svoj log. Zapnite, len keď chcete riešiť problémy s EET z iného zariadenia.",
  "settings.eet.log.sync.on":
    "Každé zariadenie vidí požiadavky do EET zo všetkých zariadení. Log sa odosiela na backendy účtu, asi 9 kB na požiadavku, pri vyťaženej prevádzke stovky MB ročne. Väčšinou to nie je potrebné: tržby a ich FIK sa synchronizujú aj bez toho.",
  "settings.eet.log.title": "Log komunikácie s EET",
  "settings.eet.log.section": "Technické záznamy",
  "settings.eet.log.description": "Čo odišlo a čo EET odpovedalo",
  "settings.eet.nav.off": "Vypnuté",
  "settings.eet.nav.production": "Zapnuté",
  "settings.eet.nav.sandbox": "Skúšobná prevádzka",
  "settings.eet.officialTest.description":
    "V skúšobnej prevádzke môžete namiesto súboru použiť niektorý z oficiálnych testovacích certifikátov finančnej správy.",
  "settings.eet.officialTest.loading":
    "Sťahujem oficiálne testovacie certifikáty…",
  "settings.eet.officialTest.show": "Použiť oficiálny testovací certifikát",
  "settings.eet.officialTest.single": "Oficiálny testovací certifikát",
  "settings.eet.officialTest.title": "Oficiálne testovacie certifikáty",
  "settings.eet.officialTest.unavailable.description":
    "Teraz ich nie je možné stiahnuť. Importujte namiesto nich súbor s certifikátom.",
  "settings.eet.officialTest.unavailable.title":
    "Oficiálne testovacie certifikáty nie sú dostupné",
  "settings.eet.officialTest.use": "Použiť testovací certifikát {name}",
  "settings.eet.officialTest.useShort": "Použiť",
  "settings.eet.reporting.description":
    "Eviduje každú platbu prijatú na tomto účte v českom systéme EET 2.0. Platba zostane zaplatená, aj keď EET nie je dostupná.",
  "settings.eet.reporting.title": "Evidencia tržieb",
  "settings.eet.test.connection": "Otestovať spojenie",
  "settings.eet.test.description":
    "Overí nastavenia bez prijatia platby. Nič odoslané odtiaľto sa neeviduje ako tržba.",
  "settings.eet.test.errorCode": "Chyba {code}: {message}",
  "settings.eet.test.outcome.accepted": "EET testovaciu tržbu potvrdila.",
  "settings.eet.test.outcome.failed": "EET správu neprijala.",
  "settings.eet.test.outcome.verified": "EET testovaciu správu prijala.",
  "settings.eet.test.pok": "POK: {pok}",
  "settings.eet.test.rawRequest": "Požiadavka",
  "settings.eet.test.rawResponse": "Odpoveď",
  "settings.eet.test.sale": "Odoslať testovaciu tržbu",
  "settings.eet.test.sale.title": "Testovacia tržba",
  "settings.eet.test.sale.description":
    "Overí celú cestu až po potvrdenie z EET",
  "settings.eet.test.sale.send": "Odoslať",
  "settings.eet.test.title": "Test",
  "settings.eet.productionFrom.description":
    "Ostrá prevádzka EET 2.0 sa začína {date}. Predaje pred zvoleným dňom sa neevidujú. Ak EET začne skôr, zvoľte skorší deň a spojenie hneď overte.",
  "settings.eet.productionFrom.label": "Deň začiatku",
  "settings.eet.productionFrom.reset": "Použiť predvolený deň",
  "settings.eet.productionFrom.title": "Evidovať naostro od",
  "settings.eet.productionStart.pending":
    "Ostrá prevádzka EET sa začína {date}. Spojenie overíme, keď bude bežať.",
  "settings.eet.test.unavailable":
    "Najprv nastavte certifikát a číslo evidenčnej jednotky.",
  "settings.eet.overview.advanced.title": "Pokročilé",
  "settings.eet.overview.advanced.description":
    "Ktoré platby sa evidujú, skúšobná prevádzka, log",
  "settings.eet.overview.replaceCertificate": "Nahradiť certifikát",
  "settings.eet.overview.sandbox.description":
    "Tržby idú len do skúšobného prostredia. U finančnej správy sa nič neeviduje.",
  "settings.eet.overview.sandbox.goLive": "Prejsť na ostrú prevádzku",
  "settings.eet.overview.sandbox.title": "Skúšate EET nanečisto",
  "settings.eet.reports.allDescription":
    "Všetky tržby a storná pre EET a ich stav, od najnovších.",
  "settings.eet.reports.attempt.confirmed": "{time} · potvrdené",
  "settings.eet.reports.attempt.none": "Zatiaľ neodoslané",
  "settings.eet.reports.attempt.rejected": "{time} · odmietnuté",
  "settings.eet.reports.attempt.retry": "{time} · bez platnej odpovede",
  "settings.eet.reports.attempt.unanswered": "{time} · zatiaľ bez odpovede",
  "settings.eet.reports.columns.document": "Doklad",
  "settings.eet.reports.columns.lastAttempt": "Posledný pokus",
  "settings.eet.reports.columns.status": "Stav",
  "settings.eet.reports.day.all": "Tržby a storná: {count}",
  "settings.eet.reports.day.count": "čaká {count}",
  "settings.eet.reports.description":
    "Tržby a storná, ktoré EET zatiaľ nepotvrdila. Platby sú zaplatené a odošlú sa znova samy.",
  "settings.eet.reports.empty": "Zatiaľ tu nie sú žiadne tržby pre EET.",
  "settings.eet.reports.filter.all": "Všetko",
  "settings.eet.reports.filter.empty": "Žiadna taká tržba nečaká.",
  "settings.eet.reports.filter.overdue": "Po lehote",
  "settings.eet.reports.filter.rejected": "Odmietnuté",
  "settings.eet.reports.filter.waiting": "Čakajúce",
  "settings.eet.reports.reversal": "Storno · {title}",
  "settings.eet.reports.show": "Zobraziť tržby",
  "settings.eet.reports.title": "Prehľad tržieb pre EET",
  "settings.eet.saleDetail.data": "Údaje tržby",
  "settings.eet.saleDetail.notFound": "Táto tržba na zariadení nie je.",
  "settings.eet.saleDetail.notInLog":
    "Posledná požiadavka a odpoveď nie sú v logu tohto zariadenia.",
  "settings.eet.saleDetail.title": "Hlásenie do EET",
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
    "Na portáli raz potvrdíte, že začínate evidovať. Stačia tri kliknutia.",
  "settings.eet.setup.activate.missing.description":
    "Aktiváciu ste možno odložili. Nájdete ju na záložke {tab} vedľa lupy.",
  "settings.eet.setup.activate.missing.title": "Tlačidlo nevidíte?",
  "settings.eet.setup.activate.step1":
    "Na úvodnej stránke kliknite na {button}.",
  "settings.eet.setup.activate.step2":
    "V okne to znova potvrďte tlačidlom {button}.",
  "settings.eet.setup.activate.step3": "Poučenie zatvorte tlačidlom {button}.",
  "settings.eet.setup.activate.title": "Zapnite evidenciu tržieb",
  "settings.eet.setup.certificate.description":
    "Certifikátom {appName} podpisuje každú tržbu. Je zadarmo a platí jeden rok.",
  "settings.eet.setup.certificate.emailWarning":
    "Neskôr ho už doplniť nejde. Príde naň upozornenie, než certifikát vyprší.",
  "settings.eet.setup.certificate.later":
    "Portál máte otvorený na inom zariadení a certifikát chcete mať rovno tu? Kliknite na {button} a stiahnite ho potom na tomto zariadení. Na portáli počká 30 dní.",
  "settings.eet.setup.certificate.step1":
    "Na záložke {tab} otvorte {tile} a kliknite na {button}.",
  "settings.eet.setup.certificate.step2": "Vyplňte {field}.",
  "settings.eet.setup.certificate.step3": "Do poľa {field} vložte:",
  "settings.eet.setup.certificate.step4":
    "Kliknite na {create}, počkajte asi 30 sekúnd a potom na {download}.",
  "settings.eet.setup.certificate.step5":
    "Súbor sa stiahne sám. Heslo skopírujte ikonou vedľa neho, zaškrtnite potvrdenie a kliknite na {finish}.",
  "settings.eet.setup.certificate.where.otherDevice.title": "Na inom zariadení",
  "settings.eet.setup.certificate.where.thisDevice.title": "Na tomto zariadení",
  "settings.eet.setup.computer.code.description":
    "Tým potvrdíte, že certifikát posielate z vlastného počítača.",
  "settings.eet.setup.computer.code.title": "Opíšte kód na počítači",
  "settings.eet.setup.computer.code.waiting": "Čakáme na certifikát z počítača",
  "settings.eet.setup.computer.connecting": "Spájame sa s počítačom…",
  "settings.eet.setup.computer.description": "Na počítači otvorte túto adresu:",
  "settings.eet.setup.computer.failed.cancelled":
    "Odoslanie bolo na počítači zrušené.",
  "settings.eet.setup.computer.failed.codeMismatch":
    "Kód bol na počítači trikrát opísaný zle.",
  "settings.eet.setup.computer.failed.conflict":
    "Na kód odpovedalo viac zariadení, a preto bolo odoslanie z bezpečnostných dôvodov zastavené.",
  "settings.eet.setup.computer.failed.invalid":
    "Počítač poslal niečo, čo nie je certifikát. Nič nebolo uložené.",
  "settings.eet.setup.computer.failed.network":
    "Nepodarilo sa spojiť s prenosovým serverom. Skontrolujte pripojenie na internet.",
  "settings.eet.setup.computer.failed.timeout":
    "Počítač nestihol odoslanie dokončiť.",
  "settings.eet.setup.computer.failed.title": "Odoslanie zastavené",
  "settings.eet.setup.computer.scan": "Naskenovať QR z počítača",
  "settings.eet.setup.computer.scanInstructions":
    "Namierte fotoaparát na QR kód na obrazovke počítača.",
  "settings.eet.setup.computer.secure":
    "Certifikát putuje šifrovane rovno do telefónu. Počítač sa k vášmu účtu nepripojí.",
  "settings.eet.setup.computer.step1":
    "Na stránku pretiahnite stiahnutý súbor a vložte heslo.",
  "settings.eet.setup.computer.step2":
    "Stránka ukáže QR kód. Naskenujte ho tlačidlom dole.",
  "settings.eet.setup.computer.step3":
    "Telefón ukáže šesťmiestny kód. Opíšte ho na počítači.",
  "settings.eet.setup.computer.title": "Pošlite certifikát z počítača",
  "settings.eet.setup.copied": "Skopírované",
  "settings.eet.setup.copy": "Kopírovať",
  "settings.eet.setup.copyFailed": "Kopírovanie sa nepodarilo.",
  "settings.eet.setup.done": "Mám hotovo, pokračovať",
  "settings.eet.setup.enable.action": "Zapnúť evidenciu tržieb",
  "settings.eet.setup.enable.verify.failed":
    "Skúšobná správa neprešla: {message}",
  "settings.eet.setup.enable.verify.fixUnit": "Opraviť číslo",
  "settings.eet.setup.enable.verify.ok":
    "Skúšobná správa prešla. Certifikát aj číslo jednotky sú v poriadku.",
  "settings.eet.setup.enable.verify.warning.clock":
    "Hodiny v telefóne idú zle. V nastaveniach telefónu zapnite automatický dátum a čas.",
  "settings.eet.setup.enable.verify.warning.eic":
    "DIČ v certifikáte nesedí. Nahrajte certifikát tohto podniku.",
  "settings.eet.setup.enable.verify.warning.other":
    "Finančná správa varuje: {message} ({code})",
  "settings.eet.setup.enable.verify.warning.unit":
    "Finančná správa správu prijala, ale číslo jednotky nevyzerá ako z MOJE daně.",
  "settings.eet.setup.intro.details": "Podrobnosti na eet.gov.cz",
  "settings.eet.setup.intro.device.description":
    "Na portál môžete z čohokoľvek. Certifikát je zadarmo.",
  "settings.eet.setup.intro.device.title": "Telefón alebo počítač",
  "settings.eet.setup.intro.eetOff":
    "Paušalisti v 1. pásme sa môžu do 11. 1. 2027 prihlásiť k EET OFF a evidovať nemusia.",
  "settings.eet.setup.intro.login.description":
    "Bankovú identitu, eObčanku, Mobilní klíč alebo dátovú schránku",
  "settings.eet.setup.intro.login.title": "Prihlásenie do MOJE daně",
  "settings.eet.setup.intro.needs": "Čo budete potrebovať",
  "settings.eet.setup.intro.scope":
    "Od 1. 1. 2027 sa v Česku evidujú platby prijaté osobne alebo v prevádzke: hotovosť, karta aj QR platba. Platby prijaté len na diaľku (e-shop) sa neevidujú.",
  "settings.eet.setup.intro.start": "Začať",
  "settings.eet.setup.intro.time.description":
    "Kto sa na portál prihlasuje prvýkrát, čaká na aktiváciu až 48 hodín",
  "settings.eet.setup.intro.time.title": "Asi 10 minút",
  "settings.eet.setup.intro.title": "Musím evidovať?",
  "settings.eet.setup.intro.trial": "Najprv vyskúšať nanečisto",
  "settings.eet.setup.intro.trialFailed":
    "Testovacie certifikáty sa nepodarilo načítať. Skúste to neskôr.",
  "settings.eet.setup.intro.trialNote":
    "Nanečisto idú tržby len do testovacieho prostredia finančnej správy.",
  "settings.eet.setup.login.description":
    "Číslo prevádzky aj certifikát vydáva česká finančná správa na svojom portáli. Návod vás prevedie krok za krokom.",
  "settings.eet.setup.login.step1":
    "Na portáli vyberte, ako sa prihlásite: banková identita, eObčanka, Mobilní klíč alebo dátová schránka.",
  "settings.eet.setup.login.step2":
    "Vidíte tlačidlo {button}? Vaša daňová schránka ešte nie je aktívna. Kliknite naň.",
  "settings.eet.setup.login.wait":
    "Aktivácia trvá až 48 hodín. Keď bude hotová, vráťte sa sem. {appName} si pamätá, kde ste skončili.",
  "settings.eet.setup.phone.change": "Zmeniť",
  "settings.eet.setup.phone.description":
    "Vyberte stiahnutý súbor a vložte heslo, ktoré ste skopírovali na portáli.",
  "settings.eet.setup.phone.passwordHint":
    "Po uložení certifikátu heslo zo schránky vymažeme.",
  "settings.eet.setup.phone.paste": "Vložiť",
  "settings.eet.setup.phone.pick": "Vybrať súbor",
  "settings.eet.setup.phone.title": "Nahrajte certifikát",
  "settings.eet.setup.phone.upload": "Nahrať certifikát",
  "settings.eet.setup.phone.wrongPassword":
    "Heslo k tomuto súboru nesedí. Na portáli ho skopírujte znova ikonou vedľa hesla.",
  "settings.eet.setup.portal.host": "mojedane.gov.cz",
  "settings.eet.setup.portal.name": "MOJE daně",
  "settings.eet.setup.portal.open": "Otvoriť",
  "settings.eet.setup.result.check":
    "Je to vaše DIČ? Ak nie, stiahli ste certifikát iného podnikateľa.",
  "settings.eet.setup.result.continue": "Pokračovať",
  "settings.eet.setup.result.eic": "DIČ",
  "settings.eet.setup.result.label": "Označenie",
  "settings.eet.setup.result.title": "Certifikát je v poriadku",
  "settings.eet.setup.result.validTo": "Platí do",
  "settings.eet.setup.unit.description":
    "Evidenčná jednotka je vaša prevádzka. Portál jej pridelí číslo a to potom opíšete sem.",
  "settings.eet.setup.unit.fixed": "pre kaviareň, bistro alebo obchod",
  "settings.eet.setup.unit.hint":
    "Nájdete ho v zozname jednotiek na záložke {tab}.",
  "settings.eet.setup.unit.mobile": "pre stánok alebo food truck",
  "settings.eet.setup.unit.save": "Uložiť a pokračovať",
  "settings.eet.setup.unit.step1": "Na záložke {tab} kliknite na {button}.",
  "settings.eet.setup.unit.step2": "Druh evidenčnej jednotky:",
  "settings.eet.setup.unit.step3":
    "Prevažujúci druh činnosti: začnite písať a vyberte z ponuky.",
  "settings.eet.setup.unit.step4": "Názov je nepovinný. Môžete vložiť tento:",
  "settings.eet.setup.unit.step5": "Pri otázke „{question}“ zvoľte {answer}.",
  "settings.eet.setup.unit.step6":
    "Adresu nájdete cez {search} a {select}. Nakoniec kliknite na {finish}.",
  "settings.eet.setup.unit.warning":
    "Číslo z MOJE daně má aspoň dve číslice a končí 1 až 4. Skontrolujte ho. Uložiť ho ale môžete.",
  "settings.eet.tip.business.description":
    "Eviduje sa celá platba vrátane prepitného.",
  "settings.eet.tip.business.title": "Prepitné patrí podniku",
  "settings.eet.tip.description":
    "Či je prepitné súčasťou evidovanej tržby, závisí od toho, komu patrí. Prepitné, ktoré je príjmom podniku, sa zo zákona eviduje. Prepitné, ktoré patrí zamestnancom, sa evidovať nemusí. Zmena platí pre platby prijaté od tej chvíle.",
  "settings.eet.tip.employees.description": "Eviduje sa platba bez prepitného.",
  "settings.eet.tip.employees.title": "Prepitné patrí zamestnancom",
  "settings.eet.tip.label": "Prepitné patrí",
  "settings.eet.tip.note":
    "Povinný kuvert ani servisný poplatok nie sú prepitné. Účtujte ich ako bežnú položku na účte, do tržby sa započítajú vždy.",
  "settings.eet.tip.title": "Prepitné",
  "settings.eet.certificate.expiredOn": "vypršal {date}",
  "settings.eet.certificate.upload": "Nahrať",
  "settings.eet.certificate.validUntil": "platí do {date}",
  "settings.eet.certificate.test": "testovací",
  "settings.eet.portal.title": "Údaje z portálu MOJE daně",
  "settings.eet.portal.where": "Kde ich nájdem?",
  "settings.eet.connection.title": "Spojenie s EET",
  "settings.eet.connection.test": "Otestovať",
  "settings.eet.connection.testing": "Overujem",
  "settings.eet.connection.never": "Zatiaľ neoverené",
  "settings.eet.connection.lastVerified": "Naposledy overené {when}",
  "settings.eet.connection.lastTried": "Naposledy skúšané {when}",
  "settings.eet.connection.result.verified": "Overené",
  "settings.eet.connection.result.warning": "S varovaním",
  "settings.eet.connection.result.unanswered": "Bez odpovede",
  "settings.eet.connection.result.rejected": "Odmietnuté",
  "settings.eet.connection.details": "Podrobnosti",
  "settings.eet.partial.change": "Zmeniť",
  "settings.eet.partial.noDocument": "bez dokladu",
  "settings.eet.partial.none": "Neeviduje sa žiadna platba",
  "settings.eet.partial.title": "Neevidujú sa všetky platby",
  "settings.eet.enabled.startsOn": "Tržby sa začnú odosielať {date}.",
  "settings.eet.establishment.empty": "Zadať",
  "settings.eet.status.checkUnit":
    "Skontrolujte číslo evidenčnej jednotky z MOJE daně.",
  "settings.eet.status.verifyAgain": "Skontrolovať znova",
  "settings.eet.status.expired.description":
    "Platnosť certifikátu skončila {date}.",
  "settings.eet.status.expired.title": "Tržby sa neevidujú",
  "settings.eet.status.reporting.title": "EET funguje",
  "settings.eet.status.reporting.description":
    "Tržby sa posielajú finančnej správe.",
  "settings.eet.status.reporting.startsOn":
    "Tržby sa začnú evidovať v EET {date}.",
  "settings.eet.status.scheduled.title": "Všetko pripravené",
  "settings.eet.status.none.title": "EET zatiaľ nie je nastavené",
  "settings.eet.status.none.description":
    "Doplňte {missing}. Potom evidenciu zapnete.",
  "settings.eet.status.unanswered.off":
    "Skúste spojenie o chvíľu otestovať znova.",
  "settings.eet.status.unanswered.title": "EET teraz neodpovedá",
  "settings.eet.status.unanswered.description":
    "Platby prijímajte ďalej. Tržby sa odošlú samy, keď EET odpovie.",
  "settings.eet.status.ready.title": "Pripravené na zapnutie",
  "settings.eet.status.ready.description":
    "Certifikát aj číslo jednotky sú vyplnené. Stačí zapnúť evidenciu.",
  "settings.eet.status.newCertificate": "Nahrať nový certifikát",
  "settings.eet.status.otherCertificate": "Nahrať iný certifikát",
  "settings.eet.status.unconfirmed.description":
    "Platby sú zaplatené. Tržby sa odošlú znova samy.",
  "settings.eet.status.unconfirmed.title": "Tržby čakajúce na EET: {count}",
  "settings.eet.status.verification.title": "Skúšobná správa neprešla",
  "settings.eet.status.verification.unit.title": "Skontrolujte číslo jednotky",
  "settings.eet.status.verification.certificate.title":
    "Skontrolujte certifikát",
  "settings.eet.status.verification.clock.title": "Skontrolujte čas v telefóne",
  "settings.eet.tip.business.short": "Podniku",
  "settings.eet.tip.employees.short": "Zamestnancom",
  "settings.eet.tip.explain": "Čo to znamená",
  "settings.eet.title": "EET",
  "settings.eet.unconfirmed.description":
    "Tržby, ktoré EET zatiaľ nepotvrdila.",
  "settings.eet.unconfirmed.empty": "EET potvrdila všetky tržby.",
  "settings.eet.unconfirmed.reversal": "Storno {amount}",
  "settings.eet.unconfirmed.title": "Nepotvrdené tržby",
  "settings.evoluExport.action": "Exportovať",
  "settings.evoluExport.action.pending": "Exportujem...",
  "settings.evoluExport.confirm.description":
    "Export bude uložený bez anonymizácie.",
  "settings.evoluExport.confirm.label":
    "Rozumiem, že export môže obsahovať citlivé dáta.",
  "settings.evoluExport.database.app": "Aplikačná databáza",
  "settings.evoluExport.description":
    "Export lokálnych Evolu databáz pre zálohu a podporu",
  "settings.evoluExport.destination.capacitor":
    "Súbor odovzdáte cez ponuku zdieľania, kde zvolíte, kam ho poslať.",
  "settings.evoluExport.destination.web": "Súbory stiahne tento prehliadač.",
  "settings.evoluExport.format.description":
    "Každá vybraná databáza sa exportuje ako surový SQLite súbor.",
  "settings.evoluExport.format.sqlite": "SQLite",
  "settings.evoluExport.options.description":
    "Vyberte, ktoré lokálne databázy sa majú zahrnúť.",
  "settings.evoluExport.options.format": "Formát",
  "settings.evoluExport.options.title": "Nastavenia exportu",
  "settings.evoluExport.status.createdAt": "Vytvorené {createdAt}",
  "settings.evoluExport.status.error": "Export zlyhal.",
  "settings.evoluExport.status.handedOff":
    "Zdieľacia ponuka bola zatvorená. Overte, že súbor dorazil, skôr ako sa na túto zálohu spoľahnete.",
  "settings.evoluExport.status.success": "Export dokončený.",
  "settings.evoluExport.status.title": "Stav exportu",
  "settings.evoluExport.title": "Evolu Export",
  "settings.evoluExport.warning.businessData": "business dáta",
  "settings.evoluExport.warning.description":
    "Úplný export databáz môže obsahovať dáta, ktoré umožňujú prístup k prostriedkom, integráciám alebo súkromnej obchodnej histórii. Exportované súbory ukladajte bezpečne a zdieľajte ich len s dôveryhodnými príjemcami.",
  "settings.evoluExport.warning.localConfiguration":
    "lokálna konfigurácia aplikácie a nastavenia synchronizácie",
  "settings.evoluExport.warning.payments": "účtenky, platby a transakcie",
  "settings.evoluExport.warning.secrets":
    "mnemoniky peňaženiek, obnovovacie frázy a API tokeny",
  "settings.evoluExport.warning.title": "Citlivý export",
  "settings.evoluExport.warning.walletMetadata":
    "metadata súvisiace s peňaženkou",
  "settings.fiat.czk.title": "Česká koruna",
  "settings.fiat.eur.title": "Euro",
  "settings.fiat.usd.title": "Americký dolár",
  "settings.fiatBankAccount.advanced": "Pokročilé možnosti",
  "settings.fiatBankAccount.currency.description":
    "Platby v tejto mene môžu použiť tento bankový účet.",
  "settings.fiatBankAccount.currency.label": "Mena bankového účtu",
  "settings.fiatBankAccount.enabled.label": "Povoliť fiat bankový účet",
  "settings.fiatBankAccount.form.description":
    "Aplikácia teraz používa jeden deterministický fiat bankový účet.",
  "settings.fiatBankAccount.form.title": "Údaje bankového účtu",
  "settings.fiatBankAccount.iban.description":
    "Zadajte české číslo účtu, napríklad 123456789/0100, alebo IBAN. Uložená hodnota sa normalizuje na IBAN.",
  "settings.fiatBankAccount.iban.format.bban": "Číslo účtu",
  "settings.fiatBankAccount.iban.format.iban": "IBAN",
  "settings.fiatBankAccount.iban.invalid":
    "Zadajte platný IBAN alebo české číslo účtu.",
  "settings.fiatBankAccount.iban.label": "Číslo účtu alebo IBAN",
  "settings.fiatBankAccount.iban.required":
    "Zadajte IBAN alebo číslo účtu, alebo bankový prevod vypnite.",
  "settings.fiatBankAccount.iban.unknownBank":
    "Neznáma banka — nepodarilo sa rozpoznať, ku ktorej banke účet patrí",
  "settings.fiatBankAccount.qrFormat.description":
    "Tento formát sa pri bankových QR platbách zobrazí ako prvý.",
  "settings.fiatBankAccount.qrFormat.label": "Predvolený formát QR",
  "settings.fiatBankAccount.qrFormat.payBySquare1_0_0":
    "Pay by square 1.0 (Slovensko)",
  "settings.fiatBankAccount.qrFormat.payBySquare1_2_0":
    "Pay by square 1.2 (Slovensko)",
  "settings.fiatBankAccount.qrFormat.spayd": "SPAYD (Česko)",
  "settings.fioPlugin.active.description":
    "Keď je plugin zapnutý, kontroluje transakcie Fio banky pre fiat bankový účet.",
  "settings.fioPlugin.active.label": "Povoliť Fio plugin",
  "settings.fioPlugin.description":
    "Nastavenie tokenov na synchronizáciu transakcií z Fio banky",
  "settings.fioPlugin.form.description":
    "Plugin teraz používa deterministický fiat bankový účet.",
  "settings.fioPlugin.form.title": "Základné nastavenia",
  "settings.fioPlugin.interval.description":
    "Ako často má plugin kontrolovať nové transakcie.",
  "settings.fioPlugin.interval.invalid": "Zadajte celé číslo väčšie ako nula.",
  "settings.fioPlugin.interval.label": "Sekúnd medzi kontrolami",
  "settings.fioPlugin.lastSyncedDate.description":
    "Lokálna zarážka synchronizácie. Ak ešte neexistuje, použije sa včerajší dátum.",
  "settings.fioPlugin.lastSyncedDate.invalid": "Zadajte platný dátum.",
  "settings.fioPlugin.lastSyncedDate.label": "Posledný synchronizovaný dátum",
  "settings.fioPlugin.nativeRuntimeWarning.description":
    "Fio banka nedovolí prehliadaču volať svoje API, takže sa tu automatické kontroly platieb Fio nespustia. Povoľte proxy pre pripojené služby v nastaveniach súkromia, alebo použite mobilnú aplikáciu {appName}.",
  "settings.fioPlugin.nativeRuntimeWarning.title": "Fio tu potrebuje proxy",
  "settings.fioPlugin.syncLookbackDays.description":
    "Koľko dní pred poslednou lokálnou zarážkou sa má znovu kontrolovať.",
  "settings.fioPlugin.syncLookbackDays.invalid":
    "Zadajte celé číslo väčšie ako nula.",
  "settings.fioPlugin.syncLookbackDays.label": "Dni spätnej kontroly",
  "settings.fioPlugin.notFioIbanShort": "Účet nie je vo Fio banke.",
  "settings.fioPlugin.notFioIbanWarning":
    "Tento IBAN nepatrí k účtu vo Fio banke, plugin preto jeho platby nenájde.",
  "settings.fioPlugin.title": "Fio plugin",
  "settings.fioPlugin.token.description":
    "Nechajte prázdne, ak chcete uložiť len základné nastavenia.",
  "settings.fioPlugin.token.invalid":
    "Zadajte token dlhý maximálne 255 znakov.",
  "settings.fioPlugin.token.label": "Fio API token",
  "settings.fioPlugin.token.required":
    "Pri vytváraní pluginu je prvý token povinný.",
  "settings.fioPlugin.tokens.active": "Aktívny",
  "settings.fioPlugin.tokens.add.description":
    "Ukladá sa samostatne, takže nastavenia vyššie sa dajú meniť bez prepísania tokenu. Sync job prechádza všetky uložené tokeny.",
  "settings.fioPlugin.tokens.add.saved": "Fio API token pridaný.",
  "settings.fioPlugin.tokens.add.submit": "Pridať token",
  "settings.fioPlugin.tokens.add.title": "Pridať token",
  "settings.fioPlugin.tokens.description":
    "Uložené tokeny sa používajú pri kontrole transakcií účtu.",
  "settings.fioPlugin.tokens.empty": "Nie sú uložené žiadne tokeny.",
  "settings.fioPlugin.tokens.item": "Fio API token",
  "settings.fioPlugin.tokens.remove": "Odobrať",
  "settings.fioPlugin.tokens.remove.confirm.title": "Odobrať token?",
  "settings.fioPlugin.tokens.remove.confirm.description":
    "Synchronizácia prestane token {token} používať. Ak ho chcete znova použiť, pridajte ho znova.",
  "settings.fioPlugin.tokens.remove.confirm.confirm": "Odobrať",
  "settings.fioPlugin.tokens.remove.confirm.cancel": "Zrušiť",
  "settings.fioPlugin.tokens.title": "Tokeny",
  "settings.monetaPlugin.title": "MONETA Plugin",
  "settings.monetaPlugin.description":
    "Automaticky potvrdzovať prevody na účet v MONETA Money Bank",
  "settings.monetaPlugin.status.on": "Zapnuté",
  "settings.monetaPlugin.status.off": "Vypnuté",
  "settings.monetaPlugin.nativeRuntimeWarning.title":
    "MONETA tu potrebuje proxy",
  "settings.monetaPlugin.nativeRuntimeWarning.description":
    "MONETA nepustí prehliadač k svojmu API. Povoľte proxy pre pripojené služby v nastaveniach súkromia, alebo pripojte token v mobilnej aplikácii {appName}, potvrdené platby potom uvidí aj tento terminál.",
  "settings.monetaPlugin.notMonetaIbanWarning":
    "Bankový účet nie je v MONETA Money Bank (kód banky 0600), takže nie je čo pripojiť.",
  "settings.monetaPlugin.connect.title": "Pripojiť token",
  "settings.monetaPlugin.connect.replaceTitle": "Pripojiť iný token",
  "settings.monetaPlugin.connect.description":
    "Token vytvoríte v Internet Banke MONETA v Nastavení › Správa API tokenů s právami „Pasivní – pouze náhled“. {appName} si v banke overí, že token vidí tento účet.",
  "settings.monetaPlugin.connect.submit": "Pripojiť",
  "settings.monetaPlugin.connect.saved": "Token MONETA pripojený.",
  "settings.monetaPlugin.connect.error.unauthorized":
    "Banka token odmietla. Skontrolujte, že je skopírovaný celý a nebol zrušený.",
  "settings.monetaPlugin.connect.error.accountNotVisible":
    "Token funguje, ale nevidí účet {iban}. Vytvorte ho pre tento účet.",
  "settings.monetaPlugin.connect.error.rateLimited":
    "Token dnes vyčerpal dopyty do banky. Skúste to zajtra.",
  "settings.monetaPlugin.connect.error.unreachable":
    "Banka neodpovedá. Skontrolujte pripojenie a skúste to znova.",
  "settings.monetaPlugin.connect.error.unexpected":
    "Banka odpovedala neočakávane. Skúste to neskôr.",
  "settings.monetaPlugin.token.label": "API token MONETA",
  "settings.monetaPlugin.token.required": "Vložte token z Internet Banky.",
  "settings.monetaPlugin.connected.title": "Pripojený účet",
  "settings.monetaPlugin.connected.iban": "Účet",
  "settings.monetaPlugin.connected.token": "Token",
  "settings.monetaPlugin.connected.ibanMismatch":
    "Token bol pripojený pre účet {iban}, nie pre súčasný bankový účet. Pripojte token pre súčasný účet.",
  "settings.monetaPlugin.settings.title": "Nastavenia synchronizácie",
  "settings.monetaPlugin.active.label": "Automaticky potvrdzovať platby",
  "settings.monetaPlugin.active.description":
    "Kontroluje prichádzajúce prevody na pozadí a počas čakania na platbu.",
  "settings.monetaPlugin.interval.label": "Sekundy medzi kontrolami na pozadí",
  "settings.monetaPlugin.interval.description":
    "Čakajúca platba sa kontroluje po niekoľkých sekundách bez ohľadu na toto nastavenie.",
  "settings.monetaPlugin.interval.invalid": "Zadajte celé číslo, aspoň 60.",
  "settings.monetaPlugin.interval.estimate":
    "Zhruba {calls} dopytov denne na zariadenie z {limit}, ktoré banka povolí všetkým zariadeniam dokopy.",
  "settings.monetaPlugin.lastSyncedDate.label":
    "Dátum poslednej synchronizácie",
  "settings.monetaPlugin.lastSyncedDate.description":
    "Odkiaľ synchronizácia na pozadí pokračuje. Bez neho sa načítajú posledné dva mesiace.",
  "settings.monetaPlugin.lastSyncedDate.invalid": "Zadajte platný dátum.",
  "settings.monetaPlugin.disconnect.action": "Odpojiť",
  "settings.monetaPlugin.disconnect.confirm.title": "Odpojiť MONETU?",
  "settings.monetaPlugin.disconnect.confirm.description":
    "{appName} prestane token používať na všetkých zariadeniach a prestane potvrdzovať prevody. Už potvrdené platby zostanú, ako sú. Token zostane v šifrovanej histórii synchronizácie, preto ho zrušte aj v MONETA Internet Banke.",
  "settings.monetaPlugin.disconnect.confirm.confirm": "Odpojiť",
  "settings.monetaPlugin.disconnect.confirm.cancel": "Zrušiť",
  "settings.keypadTiles.title": "Dlaždice numpadu",
  "settings.keypadTiles.description":
    "Dlaždice pod numpadom predajú zadanú sumu ako svoju položku: na doklad ide jej názov, sadzba DPH a činnosť.",
  "settings.keypadTiles.value.builtIn": "Predvolené",
  "settings.keypadTiles.add": "Pridať dlaždicu",
  "settings.keypadTiles.reorder.aria": "Presunúť {name} potiahnutím",
  "settings.keypadTiles.moveUp.aria": "Posunúť {name} nahor",
  "settings.keypadTiles.moveDown.aria": "Posunúť {name} nadol",
  "settings.keypadTiles.reset": "Obnoviť predvolené dlaždice",
  "settings.keypadTiles.reset.confirm.title": "Obnoviť predvolené dlaždice?",
  "settings.keypadTiles.reset.confirm.description":
    "Položky zmiznú z numpadu a zostanú v katalógu.",
  "settings.keypadTiles.reset.confirm.confirm": "Obnoviť",
  "settings.keypadTiles.reset.confirm.cancel": "Zrušiť",
  "settings.keypadTiles.more": "Ďalšie možnosti",
  "settings.keypadTiles.new.title": "Nová dlaždica",
  "settings.keypadTiles.edit.title": "Upraviť dlaždicu",
  "settings.keypadTiles.name.label": "Názov",
  "settings.keypadTiles.name.invalid": "Zadajte názov.",
  "settings.keypadTiles.rate.label": "Sadzba DPH",
  "settings.keypadTiles.rate.required": "Zvoľte sadzbu DPH.",
  "settings.keypadTiles.save": "Uložiť",
  "settings.keypadTiles.delete": "Zmazať dlaždicu",
  "settings.keypadTiles.delete.confirm.title": "Zmazať dlaždicu {name}?",
  "settings.keypadTiles.delete.confirm.description":
    "Dlaždica zmizne z numpadu a jej položka z katalógu.",
  "settings.keypadTiles.delete.confirm.lastDescription":
    "Dlaždica zmizne z numpadu a jej položka z katalógu. Bez vlastných dlaždíc ponúkne numpad opäť predvolené dlaždice.",
  "settings.keypadTiles.delete.confirm.confirm": "Zmazať",
  "settings.keypadTiles.delete.confirm.cancel": "Zrušiť",
  "settings.generalItems.title": "Druhy tovaru",
  "settings.homeScreen.atLeastOneMode":
    "Nechajte zapnutý aspoň jeden režim — hlavná obrazovka musí mať čo zobraziť.",
  "settings.homeScreen.keypadTiles.numpadOff":
    "Dlaždice sú len v režime {mode}. Zapnite ho vyššie.",
  "settings.homeScreen.modes.description":
    "Vyberte, medzi ktorými zobrazeniami sa dá na hlavnej obrazovke prepínať. Keď necháte zapnuté len jedno, prepínač zmizne.",
  "settings.homeScreen.modes.title": "Režimy",
  "settings.homeScreen.numpad.description":
    "Zadajte sumu a rovno ju naúčtujte.",
  "settings.homeScreen.pos.description":
    "Stoly a otvorené účty, účtované z katalógu.",
  "settings.homeScreen.title": "Hlavná obrazovka",
  "catalog.items.add": "Pridať položku",
  "catalog.items.category.all": "Všetko",
  "catalog.items.category.uncategorized": "Bez kategórie",
  "catalog.items.delete": "Vymazať položku",
  "catalog.items.delete.confirm.cancel": "Zrušiť",
  "catalog.items.delete.confirm.confirm": "Vymazať",
  "catalog.items.delete.confirm.description":
    "Účty a platby, v ktorých bola položka {name} už použitá, si zachovajú vlastnú kópiu, ale nebude ju možné pridať do nových.",
  "catalog.items.delete.confirm.title": "Vymazať položku {name}?",
  "catalog.items.description": "Správa predávaných produktov a služieb",
  "catalog.items.empty.description":
    "Pridajte produkty alebo služby, ktoré predávate, aby ste ich mohli rýchlo pridávať do účtu.",
  "catalog.items.empty.title": "Zatiaľ žiadne položky",
  "catalog.items.emptySearch": "Vyhľadávanie nenašlo žiadne položky.",
  "catalog.items.form.card.description":
    "Názov, cena a nepovinný popis zobrazený pri pridávaní položky do účtu.",
  "catalog.items.form.card.title": "Detaily",
  "catalog.items.form.cancel": "Zrušiť",
  "catalog.items.form.category.label": "Kategória",
  "catalog.items.form.category.none": "Bez kategórie",
  "catalog.items.form.currency.label": "Mena",
  "catalog.items.form.done": "Hotovo",
  "catalog.items.form.customName.description":
    "Pokladňa pri každom predaji ponúkne názov na úpravu.",
  "catalog.items.form.customName.label": "Vlastný názov",
  "catalog.items.form.customPrice.description":
    "Pokladňa sa pri každom predaji opýta na cenu za jednotku.",
  "catalog.items.form.customPrice.label": "Vlastná cena",
  "catalog.items.form.customUnitQuantity.description":
    "Pokladňa sa pri každom predaji opýta na množstvo.",
  "catalog.items.form.customUnitQuantity.label": "Vlastné množstvo",
  "catalog.items.form.favorite.label": "Obľúbená",
  "catalog.items.form.favorite.description":
    "Pri predaji sa ponúkne medzi obľúbenými.",
  "catalog.items.form.keypadTile.note": "Položka je dlaždicou numpadu.",
  "catalog.items.form.keypadTile.leaves": "Položka zmizne z numpadu.",
  "catalog.items.form.description.invalid":
    "Popis je príliš dlhý (max. 255 znakov).",
  "catalog.items.form.description.label": "Popis",
  "catalog.items.form.description.placeholder": "Nepovinné",
  "catalog.items.form.discount.description":
    "Odpočíta sa od účtu. Nemá sadzbu DPH: rozpočíta sa na tovar účtu pomerne k jeho cenám.",
  "catalog.items.form.discount.existing":
    "Táto položka je zľava: suma sa odpočíta od účtu. To, či je položka zľavou, sa dá nastaviť len pri jej pridaní.",
  "catalog.items.form.discount.label": "Zľava",
  "catalog.items.form.internalDescription.invalid":
    "Interný popis je príliš dlhý (max. 255 znakov).",
  "catalog.items.form.internalDescription.label": "Interný popis",
  "catalog.items.form.internalDescription.placeholder":
    "Nepovinné – viditeľné iba pre personál",
  "catalog.items.form.internalName.hint":
    "Zobrazí sa personálu namiesto verejného názvu. Zákazníci na účte stále vidia verejný názov a popis.",
  "catalog.items.form.internalName.invalid":
    "Interný názov je príliš dlhý (max. 255 znakov).",
  "catalog.items.form.internalName.label": "Interný názov",
  "catalog.items.form.internalName.placeholder":
    "Nepovinné – zobrazí sa personálu namiesto verejného názvu",
  "catalog.items.form.invalidId": "Neplatné ID položky.",
  "catalog.items.form.name.invalid": "Zadajte názov.",
  "catalog.items.form.name.label": "Názov",
  "catalog.items.form.name.placeholder": "napr. Káva",
  "catalog.items.form.notFound": "Táto položka už neexistuje.",
  "catalog.items.form.price.discountWithTaxRate": "Zľava nemá sadzbu DPH.",
  "catalog.items.form.price.discountInvalid":
    "Zadajte sumu, ktorú zľava odpočíta.",
  "catalog.items.form.price.invalid": "Zadajte platnú cenu.",
  "catalog.items.form.price.label": "Cena",
  "catalog.items.form.price.missing":
    "Zadajte cenu, alebo zapnite Vlastnú cenu.",
  "catalog.items.form.price.signChange":
    "Zo zľavy sa nedá urobiť položka ani z položky zľava. Pridajte novú položku.",
  "catalog.items.form.price.withoutTaxRate":
    "Vyberte sadzbu DPH. So zapnutými daňovými dokladmi ju potrebuje každá položka.",
  "catalog.items.form.price.zeroWithoutTaxRate":
    "Položka zadarmo potrebuje sadzbu DPH. Vyberte ju alebo zadajte cenu.",
  "catalog.items.form.section.records": "Evidencia",
  "catalog.items.form.section.staff": "Pre personál",
  "catalog.items.form.save.create": "Pridať položku",
  "catalog.items.form.saved.create": "Položka bola pridaná.",
  "catalog.items.form.scanCode.duplicate": "Už je priradený položke {name}.",
  "catalog.items.form.scanCode.invalid": "Zadajte platný kód.",
  "catalog.items.form.scanCode.label": "Kód na skenovanie",
  "catalog.items.form.scanCode.placeholder": "napr. 8594001234567",
  "catalog.items.form.scanCode.scan.aria": "Naskenovať kód",
  "catalog.items.form.sku.invalid": "SKU je príliš dlhé (max. 255 znakov).",
  "catalog.items.form.sku.label": "SKU",
  "catalog.items.form.sku.placeholder": "Nepovinné",
  "catalog.items.form.taxRate.description":
    "Uplatní sa na účtoch a platbách po použití tejto položky. Sadzby spravujte v Nastaveniach › Daňové sadzby.",
  "catalog.items.form.taxRate.label": "Daňová sadzba",
  "catalog.items.form.taxRate.none": "Bez daňovej sadzby",
  "catalog.items.form.title.create": "Pridať položku",
  "catalog.items.form.title.edit": "Upraviť položku",
  "catalog.items.form.unit.description": "Cena platí za jednu jednotku.",
  "catalog.items.form.unit.label": "Jednotka",
  "catalog.items.form.unitQuantity.description":
    "Koľko pridá jedno ťuknutie. Prázdne pole pridá 1.",
  "catalog.items.form.unitQuantity.label": "Množstvo",
  "catalog.items.form.unitQuantity.invalid":
    "Zadajte celé kusy, pri inej jednotke najviac tri desatinné miesta.",
  "catalog.items.priceAtSale": "Cena pri predaji",
  "catalog.items.onKeypad": "Na numpade",
  "catalog.items.search": "Hľadať položky...",
  "catalog.items.search.clear.aria": "Vymazať hľadanie",
  "catalog.items.title": "Položky",
  "catalog.items.withoutTaxRate": "Bez sadzby DPH",
  "settings.language.locale.czech.title": "Česko",
  "settings.language.locale.description":
    "Vyberte regionálny formát pre dátumy, čísla a meny.",
  "settings.language.locale.english.title": "Spojené štáty",
  "settings.language.locale.slovak.title": "Slovensko",
  "settings.language.locale.vietnamese.title": "Vietnam",
  "settings.language.locale.title": "Regionálny formát",
  "settings.language.mode.description":
    "Vyberte jazyk, ktorý má aplikácia používať.",
  "settings.language.mode.title": "Jazyk aplikácie",
  "settings.language.title": "Jazyk a región",
  "settings.legalEntity.country.label": "Krajina",
  "settings.legalEntity.country.placeholder": "Vyberte krajinu",
  "settings.legalEntity.currency.description":
    "Fiat mena, v ktorej sa predvolene vytvárajú platby.",
  "settings.legalEntity.currency.label": "Mena",
  "settings.legalEntity.description":
    "Krajina, mena a platiteľstvo DPH vášho podniku.",
  "settings.legalEntity.title": "Podnik",
  "settings.legalEntity.vatPayer.description":
    "Pridá daňové sadzby k položkám katalógu.",
  "settings.legalEntity.vatPayer.label": "Som platiteľ DPH",
  "settings.documents.title": "Daňové doklady",
  "settings.documents.description":
    "Údaje predávajúceho, ktoré uvádza každý doklad. Zadávajú sa raz pre všetky zariadenia účtu.",
  "settings.documents.legalName": "Obchodné meno alebo meno",
  "settings.documents.legalNameAddition": "Dodatok k menu (nepovinné)",
  "settings.documents.addressLine": "Ulica a číslo",
  "settings.documents.city": "Obec",
  "settings.documents.postalCode": "PSČ",
  "settings.documents.registrationNumber": "IČO",
  "settings.documents.vatNumber": "DIČ",
  "settings.documents.registerEntry": "Zápis v registri",
  "settings.documents.registerEntryDescription":
    "Tlačí sa na každý doklad. Spoločnosť uvedie súd, oddiel a vložku, napríklad „C 123456 vedená u Městského soudu v Praze“. Živnostník uvedie register, v ktorom je zapísaný.",
  "settings.documents.soleTrader": "Ste živnostník? Vyplňte:",
  "settings.documents.textInvalid": "Zadajte najviac 255 znakov.",
  "settings.documents.registrationNumberInvalid":
    "Toto IČO nie je platné. IČO má 8 číslic a posledná z nich je kontrolná.",
  "settings.documents.vatNumberInvalid":
    "DIČ sa začína písmenami CZ, po ktorých nasleduje 8 až 10 číslic.",
  "settings.documents.missing": "Ešte chýba: {values}",
  "settings.documents.switch": "Vystavovať daňové doklady",
  "settings.documents.issuedFrom": "Doklady sa vystavujú od {moment}.",
  "settings.documents.notIssued": "Doklady sa nevystavujú.",
  "settings.documents.stillWaiting":
    "Platieb, ktoré ešte čakajú na doklad: {count}. Keď doklady vypnete, už sa nevystavia.",
  "settings.documents.waitsForIdentity":
    "Doklady sa nevystavujú, kým nedoplníte, čo chýba.",
  "settings.documents.fillInFirst": "Najprv doplňte, čo chýba.",
  "settings.documents.switchOffFirst":
    "Najprv vypnite doklady. Kým sú zapnuté, musí zostať vyplnený každý údaj, ktorý sa na ne tlačí.",
  "settings.documents.vatNumberMissing":
    "Chýba DIČ. Vyplňte ho skôr, než podnik označíte ako platiteľa DPH.",
  "settings.documents.switchOffToChange":
    "Najprv vypnite doklady. Vystavuje ich len český podnik, ktorý účtuje v korunách.",
  "settings.documents.switchOffToChangeRegistrationNumber":
    "Najprv vypnite doklady. Kým sú zapnuté, IČO zostáva, ako je.",
  "settings.documents.registrationNumberKept": "IČO zostáva, ako bolo.",
  "settings.documents.replaceRegistrationNumber.title": "Zmeniť IČO?",
  "settings.documents.replaceRegistrationNumber.description":
    "Obchodné meno, sídlo, DIČ a zápis v registri patria podniku s IČO {registrationNumber}. Vymažú sa.",
  "settings.documents.replaceRegistrationNumber.confirm": "Zmeniť a vymazať",
  "settings.documents.replaceRegistrationNumber.cancel": "Ponechať",
  "settings.documents.registrationNumberFromEetCertificate":
    "IČO je z vášho certifikátu EET.",
  "settings.documents.aresReading": "Načítavam podnik z ARES…",
  "settings.documents.aresFilled":
    "Doplnené z ARES: {values}. Skontrolujte to.",
  "settings.documents.aresMatches": "ARES uvádza rovnaké údaje.",
  "settings.documents.aresUnknown":
    "ARES nepozná žiadny podnik s týmto IČO. Údaje vyplňte sami.",
  "settings.documents.aresUnreachable":
    "ARES sa nepodarilo načítať. Údaje vyplňte sami alebo to skúste znova.",
  "settings.documents.aresOffer": "V ARES: {value}",
  "settings.documents.aresTake": "Použiť",
  "settings.documents.aresTakeAll": "Použiť všetko z ARES",
  "settings.documents.aresReadAgain": "Načítať z ARES znova",
  "settings.business.aresVatPayer": "platiteľ DPH",
  "settings.business.aresNotVatPayer": "neplatiteľ DPH",
  "settings.business.aresSearchNameTooShort": "Napíšte aspoň 3 znaky názvu.",
  "settings.business.aresSearchTooBroad":
    "ARES našiel príliš veľa podnikov. Napíšte viac z názvu.",
  "settings.business.aresSearchNone":
    "ARES nepozná žiadny podnik s týmto názvom.",
  "settings.business.title": "Podnik",
  "settings.business.company": "Firma",
  "settings.business.countryAndCurrency": "Krajina a mena",
  "settings.business.countryAndCurrencyDescription":
    "Kde podnik je a v akej mene predáva. Nezverejňujú sa.",
  "settings.business.lookupLabel": "IČO alebo názov firmy",
  "settings.business.lookupDescription":
    "Názov, sídlo, DIČ, platiteľstvo DPH a zápis v registri doplníme z registra ARES.",
  "settings.business.search": "Hľadať v ARES",
  "settings.business.searching": "Hľadám v ARES…",
  "settings.business.fillByHand": "Vyplniť ručne",
  "settings.business.lookupPrivacy":
    "Do ARES odchádza len to, čo napíšete, priamo z tohto zariadenia. Údaje potom môžete upraviť.",
  "settings.business.registrationNumberShort": "IČO {registrationNumber}",
  "settings.business.registeredOffice": "Sídlo",
  "settings.business.valueMissing": "Chýba",
  "settings.business.yes": "Áno",
  "settings.business.no": "Nie",
  "settings.business.edit": "Upraviť",
  "settings.business.loaded":
    "Načítané z ARES. Skontrolujte, že je to vaša firma.",
  "settings.business.loadedConfirm": "V poriadku",
  "settings.business.notMine": "Nie je to moja firma",
  "settings.business.aresDiffers": "ARES má iné údaje: {values}.",
  "settings.business.editTitle": "Údaje firmy",
  "settings.business.identification": "Identifikácia",
  "settings.business.name": "Meno",
  "settings.business.changeRegistrationNumber": "Zmeniť IČO",
  "settings.business.changeRegistrationNumberDescription":
    "Iné IČO vymaže údaje tejto firmy a načíta nové z ARES. Keď sa vystavujú doklady, najprv ich vypnite.",
  "settings.business.soleTrader": "Som živnostník – vložiť vetu",
  "settings.business.save": "Uložiť",
  "settings.documents.image": "Obrázok na dokladoch",
  "settings.documents.imageDescription":
    "PNG alebo JPEG, napríklad vaše logo. Tlačí sa čiernobielo na začiatku každého dokladu, najviac 48 × 30 mm.",
  "settings.documents.imagePreview": "Obrázok, ako sa vytlačí",
  "settings.documents.imageNotPngOrJpeg": "Vyberte obrázok PNG alebo JPEG.",
  "settings.documents.imageChoose": "Vybrať obrázok",
  "settings.documents.imageReplace": "Vymeniť obrázok",
  "settings.documents.imageRemove": "Odobrať obrázok",
  "settings.establishment.title": "Prevádzka",
  "settings.establishment.description":
    "Miesto, kde zákazníci nakupujú. Doklady uvádzajú jej adresu, keď sa líši od sídla.",
  "settings.establishment.addressLine": "Ulica a číslo",
  "settings.establishment.city": "Obec",
  "settings.establishment.postalCode": "PSČ",
  "settings.receipts.status.onSimplified":
    "Vystavujeme zjednodušené daňové doklady",
  "settings.receipts.status.onReceipts": "Vystavujeme účtenky",
  "settings.receipts.status.onSince":
    "Doklady sa vystavujú od {moment}. Ktorým platbám, nastavíte nižšie.",
  "settings.receipts.status.business":
    "IČO {registrationNumber} · upraviť v Podniku",
  "settings.receipts.off.title": "Daňové doklady sú vypnuté",
  "settings.receipts.off.description":
    "Zapnuté doklady sa vystavujú od tej chvíle, a to platbám nastaveným nižšie. Stačí IČO, zvyšok načítame z ARES.",
  "settings.receipts.off.switchOn": "Zapnúť doklady",
  "settings.receipts.off.wizardHint":
    "Chýbajú údaje o firme – otvorí sa krátky sprievodca.",
  "settings.receipts.preview.expand": "Zobraziť celú účtenku",
  "settings.receipts.preview.collapse": "Zbaliť náhľad",
  "settings.receipts.eetCode.label": "Kód POK na účtenke",
  "settings.receipts.eetCode.description":
    "Na účtenke nie je povinný, zákon to nevyžaduje.",
  "settings.receipts.onReceipt": "Na účtenke",
  "settings.receipts.onReceiptAhead": "Pripravte si účtenku vopred",
  "settings.receipts.onReceiptFootnote":
    "Zmena platí pre doklady vystavené potom. Vystavené doklady zostanú, ako boli.",
  "settings.receipts.logo.title": "Logo",
  "settings.receipts.logo.none": "Žiadne",
  "settings.receipts.premises.none": "Netlačí sa",
  "settings.receipts.premises.description":
    "Sídlo je na účtenke vždy, prevádzka pod ním len keď ju vyberiete.",
  "settings.receipts.premises.dontPrint": "Netlačiť",
  "settings.receipts.premises.dontPrintDescription":
    "Na účtenke bude len sídlo",
  "settings.receipts.premises.saveOther": "Uložiť a tlačiť",
  "settings.receipts.premises.choiceFootnote":
    "Voľba sa uloží hneď. Uložená adresa zostane, aj keď vyberiete „Netlačiť“.",
  "settings.receipts.footer.none": "Žiadny",
  "settings.receipts.footer.lines": "Riadky: {count} / {max}",
  "settings.receipts.footer.characters": "Znaky: {count} / 255",
  "settings.receipts.footer.insertThanks": "+ Poďakovanie",
  "settings.receipts.footer.insertWifi": "+ Wi-Fi",
  "settings.receipts.footer.insertWeb": "+ Web",
  "settings.receipts.footer.wifiText": "Wi-Fi: ",
  "settings.receipts.footer.webText": "www.",
  "settings.receipts.footer.previewTitle": "Takto sa vytlačí",
  "settings.receipts.footer.previewFootnote":
    "Mení sa, ako píšete: 32 znakov na riadok, zalomí sa pri medzere. Vystavené doklady si nechajú pôvodný text.",
  "settings.receipts.footer.cancel": "Zrušiť",
  "settings.receipts.number.title": "Číslo dokladu",
  "settings.receipts.printing": "Tlač na tomto zariadení",
  "settings.receipts.switchOff.label": "Vypnúť daňové doklady…",
  "settings.receipts.switchOff.confirm.title": "Vypnúť daňové doklady?",
  "settings.receipts.switchOff.confirm.description":
    "Platby zaplatené odteraz doklad nedostanú. Vystavené doklady zostanú.",
  "settings.receipts.switchOff.confirm.confirm": "Vypnúť",
  "settings.receipts.switchOff.confirm.cancel": "Nechať zapnuté",
  "settings.methodPolicy.always": "Vždy",
  "settings.methodPolicy.ask": "Opýtať sa",
  "settings.methodPolicy.never": "Nikdy",
  "settings.methodPolicy.perMethod": "Podľa spôsobu platby",
  "settings.methodPolicy.perMethodDescription":
    "Každý spôsob platby nastavíte zvlášť.",
  "settings.documentPolicy.title": "Vystaviť doklad",
  "settings.documentPolicy.alwaysDescription":
    "Doklad sa vystaví sám hneď po zaplatení.",
  "settings.documentPolicy.askDescription":
    "Po zaplatení sa obsluha opýta, či platba dostane doklad.",
  "settings.documentPolicy.neverDescription":
    "Sám sa nevystaví. Ručne ho vystavíte v detaile platby.",
  "settings.documentPolicy.footnote":
    "Zmena platí pre platby zaplatené od jej uloženia. Staršie sa riadia pravidlom, ktoré platilo pri ich zaplatení.",
  "settings.eetPolicy.title": "Evidovať v EET",
  "settings.eetPolicy.alwaysDescription":
    "Platba s dokladom sa sama zaeviduje.",
  "settings.eetPolicy.askDescription":
    "Po zaplatení sa obsluha opýta spolu s dokladom.",
  "settings.eetPolicy.neverDescription": "Platba sa v EET nezaeviduje.",
  "settings.eetPolicy.footnote":
    "EET eviduje len platby, ktoré dostanú daňový doklad.",
  "settings.eetPolicy.documentNever":
    "Tieto platby nedostávajú doklad samy, EET eviduje len ručne vystavené.",
  "settings.eetPolicy.changeInReceipts": "Zmeniť v Účtenkách",
  "settings.eetPolicy.documentsOff.title":
    "EET je zapnuté, ale doklady sú vypnuté – nič sa neeviduje",
  "settings.eetPolicy.documentsOff.description":
    "EET eviduje len platby, ktoré dostanú daňový doklad. Kým sú doklady vypnuté, žiadna tržba sa neodošle.",
  "settings.documentNumbering.next.unsaved": "Neuložené",
  "settings.documentNumbering.save": "Uložiť formát",
  "settings.documentNumbering.discard": "Zrušiť",
  "settings.documentNumbering.next.label": "Ďalší doklad z tohto zariadenia",
  "settings.documentNumbering.part.period": "Obdobie",
  "settings.documentNumbering.part.code": "Kód zariadenia",
  "settings.documentNumbering.part.serial": "Poradie",
  "settings.documentNumbering.part.codeOwn": "{code} · toto zariadenie",
  "settings.documentNumbering.part.codePending": "Pridelí sa pri prvej platbe",
  "settings.documentNumbering.part.serialValue": "{serial}. v období",
  "settings.documentNumbering.digits.capacityYearly":
    "Až {count} dokladov za rok",
  "settings.documentNumbering.digits.capacityMonthly":
    "Až {count} dokladov za mesiac",
  "settings.documentNumbering.digits.capacityDaily":
    "Až {count} dokladov za deň",
  "settings.documentNumbering.digits.less": "Menej číslic",
  "settings.documentNumbering.digits.more": "Viac číslic",
  "settings.documentNumbering.change.title": "Začať nový rad?",
  "settings.documentNumbering.change.description":
    "V tomto období už doklady vyšli. Ďalší doklad začne nový rad a účtovník ho uvidí ako samostatný.",
  "settings.documentNumbering.change.last": "Posledný",
  "settings.documentNumbering.change.next": "Ďalší",
  "settings.documentNumbering.change.confirm": "Zmeniť od ďalšieho dokladu",
  "settings.documentNumbering.change.cancel": "Ponechať",
  "settings.documentNumbering.codes.last": "posledný {number}",
  "settings.documentNumbering.codes.noneYet":
    "V tomto období zatiaľ žiadny doklad",
  "settings.documentNumbering.codes.footnote":
    "Každé zariadenie čísluje svojím radom, aj bez internetu. Kód dostane pri prvej platbe a nikdy ho neodovzdá – obnovené zariadenie začne s novým.",
  "settings.receipts.title": "Účtenky",
  "settings.receipts.nav.on": "Zapnuté",
  "settings.receipts.nav.off": "Vypnuté",
  "settings.receipts.notOffered":
    "Daňové doklady vystavuje len český podnik, ktorý predáva v korunách. Krajinu a menu nastavíte v Podniku.",
  "settings.receipts.identityMissing":
    "Doklad musí uviesť, kto predáva. Stačí IČO, zvyšok načítame z ARES.",
  "settings.receipts.fillIn": "Doplniť podľa IČO",
  "settings.receipts.openBusiness": "Údaje firmy v Podniku",
  "settings.receipts.preview.title": "Takto vyzerá účtenka",
  "settings.receipts.preview.description":
    "Náhľad je z vašich údajov a vzorovej platby.",
  "settings.receipts.preview.label": "Náhľad účtenky",
  "settings.receipts.preview.unavailable":
    "Náhľad účtenky sa ukáže, keď budú údaje o firme úplné.",
  "settings.receipts.footer.label": "Text v päte",
  "settings.receipts.footer.placeholder": "Ďakujeme za návštevu!",
  "settings.receipts.footer.invalid":
    "Zadajte najviac {max} riadky a 255 znakov.",
  "settings.receipts.footer.save": "Uložiť pätu",
  "settings.receipts.premises.aresReading": "Načítavam prevádzky z ARES…",
  "settings.receipts.premises.aresNone":
    "ARES pri tejto firme neuvádza žiadnu prevádzku.",
  "settings.receipts.premises.aresHint": "Prevádzka podľa ARES",
  "settings.receipts.setup.title": "Zapnúť doklady",
  "settings.receipts.setup.progress": "Krok {step} z {count}",
  "settings.receipts.setup.icoTitle": "Aké je IČO vašej firmy?",
  "settings.receipts.setup.icoDescription":
    "Názov, sídlo, DIČ, platiteľstvo DPH a zápis v registri potom načítame z ARES. Nič z toho nemusíte odpisovať.",
  "settings.receipts.setup.checkTitle": "Je to vaša firma?",
  "settings.receipts.setup.checkDescription": "Takto ju uvedie každý doklad.",
  "settings.receipts.setup.notMine": "Nie je to moja firma – zadať iné IČO",
  "settings.receipts.setup.premisesTitle": "Kde zákazníci nakupujú?",
  "settings.receipts.setup.premisesSeat": "Rovnaká ako sídlo – netlačiť",
  "settings.receipts.setup.premisesOther": "Zadať inú",
  "settings.receipts.setup.premisesFootnote":
    "Vybraná prevádzka sa bude tlačiť na účtenke. Tlač sa dá vypnúť v Účtenkách.",
  "settings.receipts.setup.premisesIncomplete":
    "Vyplňte ulicu a číslo, obec a PSČ.",
  "settings.receipts.setup.switchOn": "Zapnúť doklady odteraz",
  "settings.receipts.setup.switchOnDescription":
    "Doklad dostane každá platba zaplatená od tejto chvíle, ak v Účtenkách nezvolíte inak. Staršie platby nie.",
  "access.action.switchDocuments": "Zapnúť alebo vypnúť daňové doklady",
  "settings.paymentAccounts.default": "Predvolená",
  "settings.paymentAccounts.experimental": "Experimentálne",
  "settings.paymentAccounts.method.cashRegister": "Hotovosť",
  "settings.paymentAccounts.method.iban": "Bankový prevod",
  "settings.paymentAccounts.method.cashu": "Cashu",
  "settings.paymentAccounts.method.cardSwitchio": "Platobná karta",
  "settings.paymentAccounts.method.qerkoPayment": "Platba cez Qerko (QR)",
  "settings.paymentAccounts.method.qerkoTerminal": "Platobný terminál (Qerko)",
  "settings.paymentAccounts.method.spark": "Bitcoin",
  "settings.paymentAccounts.moveDown.aria": "Posunúť {name} nadol",
  "settings.paymentAccounts.moveUp.aria": "Posunúť {name} nahor",
  "settings.paymentAccounts.reorder.aria": "Zmeniť poradie: {name}",
  "settings.paymentAccounts.order.description":
    "Zákazník uvidí platobné metódy v tomto poradí. Prvá dostupná sa otvorí automaticky.",
  "settings.paymentAccounts.status.currencyMismatch":
    "Nastavené v {currency}, aplikácia však používa {appCurrency}",
  "settings.paymentAccounts.status.unavailableHere":
    "V tejto verzii aplikácie zatiaľ nie je dostupné",
  "settings.paymentAccounts.status.missingIban":
    "Na zapnutie doplňte bankový účet",
  "settings.paymentAccounts.title": "Platobné metódy",
  "settings.documentNumbering.codes.thisDevice": "{device} (toto zariadenie)",
  "settings.documentNumbering.codes.title": "Zariadenia a ich rady",
  "settings.documentNumbering.codes.unnamed": "Zariadenie bez názvu",
  "settings.documentNumbering.collision.description":
    "{devices} číslujú pod jedným kódom, takže môžu dať jedno číslo dvakrát. Dajte tomuto zariadeniu nový kód.",
  "settings.documentNumbering.collision.takeNew": "Vziať nový kód",
  "settings.documentNumbering.collision.title":
    "Kód {code} používa viac zariadení",
  "settings.documentNumbering.description":
    "Kód tohto zariadenia a formát čísel dokladov",
  "settings.documentNumbering.digits.label": "Počet číslic poradia",
  "settings.documentNumbering.format.footnote":
    "Platí od ďalšieho dokladu. Účtovník číta každý formát ako nový rad, preto ho najlepšie meňte k 1. januáru.",
  "settings.documentNumbering.format.title": "Formát pre všetky zariadenia",
  "settings.documentNumbering.reset.label": "Nový rad začína",
  "settings.documentNumbering.reset.yearly": "Každý rok",
  "settings.documentNumbering.reset.monthly": "Každý mesiac",
  "settings.documentNumbering.reset.daily": "Každý deň",
  "settings.documentNumbering.reset.yearlyDescription": "Číslo obsahuje rok",
  "settings.documentNumbering.reset.monthlyDescription":
    "Číslo obsahuje rok a mesiac",
  "settings.documentNumbering.reset.dailyDescription":
    "Číslo obsahuje rok, mesiac a deň",
  "settings.documentNumbering.title": "Číslovanie dokladov",
  "settings.documentNumbering.year.default.description":
    "Pridať do čísel dokladov celý štvorciferný rok",
  "settings.documentNumbering.year.default.title": "Celý rok",
  "settings.documentNumbering.year.label": "Rok v čísle",
  "settings.documentNumbering.year.short.description":
    "Pridať do čísel dokladov krátky dvojciferný rok",
  "settings.documentNumbering.year.short.title": "Krátky rok",
  "settings.payments": "Platby",
  "settings.privacy.errorReporting.description":
    "Odosielať hlásenia pádov a chýb, aby sa dali ľahšie opraviť. Vo východiskovom stave vypnuté — nič sa neodosiela, kým to nezapnete.",
  "settings.privacy.errorReporting.disable": "Vypnúť",
  "settings.privacy.errorReporting.disabled": "Vypnuté",
  "settings.privacy.errorReporting.enable": "Zapnúť",
  "settings.privacy.errorReporting.enabled": "Zapnuté",
  "settings.privacy.errorReporting.title": "Hlásenie chýb",
  "settings.privacy.productLookup.description":
    "Keď naskenujete čiarový kód, ktorý v katalógu nie je, dohľadať produkt v Open Food Facts a Open Beauty Facts a predvyplniť jeho názov. Naskenovaný kód sa týmto službám odošle. Vo východiskovom stave vypnuté.",
  "settings.privacy.productLookup.disable": "Vypnúť",
  "settings.privacy.productLookup.disabled": "Vypnuté",
  "settings.privacy.productLookup.enable": "Zapnúť",
  "settings.privacy.productLookup.enabled": "Zapnuté",
  "settings.privacy.productLookup.title": "Dohľadanie produktov",
  "settings.privacy.serviceProxy.title": "Proxy pre pripojené služby",
  "settings.privacy.serviceProxy.description":
    "Niektoré služby (zatiaľ Fio banka a MONETA Money Bank) nedovolia prehliadaču volať svoje API priamo. Po povolení posiela webová verzia tieto požiadavky cez server {appNameGen} v EÚ (Frankfurt). Proxy vidí prístupový token k banke a odpovede banky: IBAN a pohyby na účte vrátane súm, protiúčtov, mien platiteľov, symbolov a správ pre príjemcu. Nič z toho neukladá, len to prepošle. Platí len pre toto zariadenie. Vo východiskovom stave vypnuté.",
  "settings.privacy.serviceProxy.nativeNote":
    "Mobilná aplikácia volá banky priamo a proxy nepoužíva, takže tu toto nastavenie nič nemení.",
  "settings.privacy.serviceProxy.disable": "Vypnúť",
  "settings.privacy.serviceProxy.disabled": "Vypnuté",
  "settings.privacy.serviceProxy.enable": "Zapnúť",
  "settings.privacy.serviceProxy.enabled": "Zapnuté",
  "settings.privacy.serviceProxy.openPrivacySettings":
    "Otvoriť nastavenia súkromia",
  "settings.privacy.aiAssistant.title": "AI asistent",
  "settings.privacy.aiAssistant.description":
    "Asistent odpovedá cez server {appNameGen} a poskytovateľa AI, takže vaše otázky a to, čo asistent číta, opúšťa toto zariadenie. Vo východiskovom stave vypnuté.",
  "settings.privacy.aiAssistant.off.title": "Vypnuté",
  "settings.privacy.aiAssistant.off.description":
    "Asistent je skrytý a nič sa neodosiela.",
  "settings.privacy.aiAssistant.public.title": "Len dokumentácia a kód",
  "settings.privacy.aiAssistant.public.description":
    "Číta verejnú dokumentáciu a zdrojový kód {appNameGen}. Vaše účty a platby zostávajú v tomto zariadení.",
  "settings.privacy.aiAssistant.all.title": "Vrátane mojich dát",
  "settings.privacy.aiAssistant.all.description":
    "Číta aj vaše účty a platby v tomto zariadení a to, čo prečíta, odosiela poskytovateľovi AI.",
  "settings.profile.public.title": "Verejný profil",
  "settings.profile.public.description":
    "Meno a obrázok vášho podniku. Sú zverejnené, takže ich môže vidieť ktokoľvek.",
  "settings.profile.business.description":
    "Krajina, mena a platiteľstvo DPH vášho podniku. Nezverejňujú sa.",
  "settings.profile.description":
    "Váš Nostr profil, rovnaký, aký pre túto obnovovaciu frázu zobrazuje Linky.",
  "settings.profile.loadFailed":
    "Nepodarilo sa spojiť so žiadnym Nostr relayom a načítať profil. Skontrolujte pripojenie a skúste to znova.",
  "settings.profile.name.differs": "Vo zverejnenom profile je meno „{name}“.",
  "settings.profile.name.invalid": "Meno je príliš dlhé.",
  "settings.profile.name.label": "Meno",
  "settings.profile.name.placeholder": "Názov vášho obchodu",
  "settings.profile.name.publish": "Zverejniť",
  "settings.profile.name.unpublished":
    "Meno je uložené, ale vo verejnom profile zatiaľ nie je.",
  "settings.profile.name.usePublished": "Použiť „{name}“",
  "settings.profile.npub.copied": "Verejný kľúč skopírovaný",
  "settings.profile.npub.copy": "Kopírovať verejný kľúč",
  "settings.profile.npub.copyFailed": "Verejný kľúč sa nepodarilo skopírovať",
  "settings.profile.npub.label": "Verejný kľúč",
  "settings.profile.picture.choose": "Vybrať obrázok",
  "settings.profile.picture.invalid":
    "Tento súbor nie je obrázok, ktorý prehliadač vie načítať.",
  "settings.profile.picture.label": "Obrázok",
  "settings.profile.picture.remove": "Odstrániť obrázok",
  "settings.profile.retry": "Skúsiť znova",
  "settings.profile.saveFailed":
    "Žiadny Nostr relay profil neprijal. Skúste to neskôr.",
  "settings.profile.setName": "Nastavte svoje meno",
  "settings.profile.title": "Profil",
  "settings.qerkoTerminal.terminal.change": "Zmeniť terminál",
  "settings.qerkoTerminal.terminal.choose": "Vybrať terminál",
  "settings.qerkoTerminal.terminal.label": "Terminál na tomto zariadení",
  "settings.qerkoTerminal.terminal.none":
    "Na tomto zariadení nie je vybraný terminál",
  "settings.qerkoTerminal.terminals.choose": "Použiť tento terminál",
  "settings.qerkoTerminal.terminals.description":
    "Každé zariadenie platí na vlastnom termináli. Táto voľba platí len pre toto zariadenie.",
  "settings.qerkoTerminal.terminals.empty":
    "Qerko pre túto firmu zatiaľ nemá žiadny aktivovaný terminál.",
  "settings.qerkoTerminal.terminals.empty.help":
    "Dostupné terminály pre vašu firmu môže nastaviť len podpora Qerko. Kontaktujte ju, požiadajte o aktiváciu terminálu a potom sa vráťte a skúste to znova.",
  "settings.qerkoTerminal.terminals.failed": "Terminály sa nepodarilo načítať.",
  "settings.qerkoTerminal.terminals.keyRejected":
    "Qerko už toto spárovanie neprijíma. Možno bolo v Qerku zrušené. Na pokračovanie spárujte znova.",
  "settings.qerkoTerminal.terminals.keyRejected.action": "Spárovať znova",
  "settings.qerkoTerminal.terminals.later": "Vybrať neskôr",
  "settings.qerkoTerminal.terminals.platform.physical": "Terminál",
  "settings.qerkoTerminal.terminals.platform.softPos": "SoftPOS",
  "settings.qerkoTerminal.terminals.retry": "Skúsiť znova",
  "settings.qerkoTerminal.terminals.title": "Vyberte terminál",
  "settings.qerkoTerminal.test.action": "Otestovať spojenie",
  "settings.qerkoTerminal.test.bankUnreachable":
    "Terminál je pripojený, ale nedovolá sa spracovateľovi platieb.",
  "settings.qerkoTerminal.test.busy": "Terminál práve spracúva inú operáciu.",
  "settings.qerkoTerminal.test.connected": "Terminál je pripojený.",
  "settings.qerkoTerminal.test.notActivated":
    "Terminál nie je v Qerku aktivovaný.",
  "settings.qerkoTerminal.test.notConnected": "Terminál nie je pripojený.",
  "settings.qerkoTerminal.test.running": "Testujem…",
  "settings.qerkoTerminal.test.unknownTerminal":
    "Qerko tento terminál nepozná. Vyberte ho znova.",
  "settings.qerkoTerminal.test.upstreamError":
    "Qerko sa k terminálu nepodarilo dovolať.",
  "settings.qerkoTerminal.test.upstreamTimeout": "Terminál neodpovedal včas.",
  "settings.qerkoTerminal.title": "Terminál Qerko",
  "settings.qerkoTerminal.unpair.action": "Zrušiť párovanie",
  "settings.qerkoTerminal.unpair.confirm.cancel": "Späť",
  "settings.qerkoTerminal.unpair.confirm.confirm": "Zrušiť párovanie",
  "settings.qerkoTerminal.unpair.confirm.description":
    "Platby kartou na termináli Qerko sa vypnú na všetkých zariadeniach. Už prijaté platby zostanú, ako sú.",
  "settings.qerkoTerminal.unpair.confirm.title": "Zrušiť párovanie s Qerkom?",
  "settings.qerkoTerminal.unpaired.description":
    "Prepojte účet svojej firmy v Qerku a prijímajte platby kartou na jeho platobných termináloch. Qerko pošle potvrdzovací kód na e-mail firmy.",
  "settings.qerkoTerminal.unpaired.title": "Spárovať s Qerkom",
  "settings.security.mnemonic.copied": "Obnovovacia fráza skopírovaná.",
  "settings.security.mnemonic.copy": "Kopírovať",
  "settings.security.mnemonic.copyError":
    "Obnovovaciu frázu sa nepodarilo skopírovať.",
  "settings.security.mnemonic.description":
    "Zobrazenie obnovovacej frázy pre aktívny lokálny účet.",
  "settings.security.mnemonic.help":
    "Udržiavajte túto frázu v súkromí. Kto ju pozná, môže účet obnoviť.",
  "settings.security.mnemonic.label": "Obnovovacia fráza",
  "settings.security.mnemonic.title": "Obnova účtu",
  "settings.security.mnemonic.warning":
    "Ak túto frázu stratíte, tento účet a jeho dáta už nikdy nepôjde obnoviť – nepodarí sa to ani nám.",
  "settings.security.mnemonic.intro":
    "Týchto 20 slov je jediná cesta, ako tento účet dostať na iné zariadenie alebo po strate telefónu. Uložte ich do správcu hesiel alebo na papier — nie do screenshotu ani do chatu. Nikto, ani {appName}, vám ich neobnoví.",
  "settings.security.mnemonic.savePasswords": "Uložiť do hesiel",
  "settings.security.mnemonic.savePasswords.saved":
    "Obnovovacia fráza uložená do správcu hesiel.",
  "settings.security.mnemonic.savePasswords.unsupported":
    "Tento prehliadač nevie ukladať do správcu hesiel. Skopírujte frázu alebo ju opíšte.",
  "settings.security.mnemonic.savePasswords.failed":
    "Do správcu hesiel sa uložiť nepodarilo.",
  "settings.security.verify.action": "Overiť zálohu",
  "settings.security.verify.title": "Overenie zálohy",
  "settings.security.verify.description":
    "Zadajte slová {slots} zo svojej zálohy. Je to voliteľné a nič neblokuje.",
  "settings.security.verify.wordLabel": "Slovo {index}",
  "settings.security.verify.submit": "Skontrolovať",
  "settings.security.verify.cancel": "Zrušiť",
  "settings.security.verify.wrong":
    "Slová nesedia s vašou obnovovacou frázou. Skontrolujte svoj zápis a skúste to znova.",
  "settings.security.verify.success": "Záloha overená.",
  "settings.security.verify.status.verified": "Overené {date}",
  "settings.security.verify.status.unverified": "Neoverené",
  "settings.security.backup.description":
    "Či je obnovovacia fráza zálohovaná a overená.",
  "settings.security.backup.open": "Zálohovať",
  "settings.security.backup.view": "Zobraziť zálohu",
  "settings.security.backup.start": "Zobraziť obnovovaciu frázu",
  "settings.security.backup.continue": "Mám zapísané — overiť",
  "settings.security.verify.skip": "Preskočiť overenie",
  "settings.security.transports.add": "Pridať transport",
  "settings.security.transports.demo":
    "Toto je demo účet: nikdy sa nesynchronizuje, takže jeho relaye zostávajú vypnuté.",
  "settings.security.transports.description":
    "Nastavenie Evolu WebSocket endpointov pre tento device účet.",
  "settings.security.transports.empty": "Nie sú uložené žiadne transporty.",
  "settings.security.transports.footer":
    "Neaktívne transporty zostanú uložené, ale pri otváraní aplikačných dát sa ignorujú.",
  "settings.security.transports.inactive": "Neaktívny",
  "settings.security.transports.saved": "Transport pridaný.",
  "settings.security.transports.status.synced": "Synchronizované",
  "settings.security.transports.status.syncing": "Synchronizujem…",
  "settings.security.transports.status.connecting": "Pripájam…",
  "settings.security.transports.status.offline": "Offline",
  "settings.security.transports.status.error": "Chyba synchronizácie",
  "settings.security.transports.status.errors.version":
    "Aplikácia a relay používajú nekompatibilné verzie. Aktualizujte aplikáciu.",
  "settings.security.transports.status.errors.writeKey":
    "Relay odmietol zapisovací kľúč tohto účtu.",
  "settings.security.transports.status.errors.quota":
    "Úložisko tohto účtu na relayi je plné.",
  "settings.security.transports.status.errors.decrypt":
    "Dáta z relaya sa nepodarilo dešifrovať.",
  "settings.security.transports.status.errors.generic":
    "Synchronizácia s týmto relayom zlyhala.",
  "settings.security.transports.status.lastSynced": "Naposledy {time}",
  "settings.security.transports.status.firstSync": "Prvá synchronizácia",
  "settings.security.transports.status.unreachable": "Relay nie je dostupný",
  "settings.security.transports.status.offlineSince": "Od {time}",
  "settings.security.transports.accountId": "ID účtu",
  "settings.security.transports.toggle": "Synchronizovať cez {url}",
  "settings.security.transports.title": "Evolu transporty",
  "settings.security.transports.url.description":
    "Povolené sú len zabezpečené WebSocket URL začínajúce na wss:.",
  "settings.security.transports.url.invalid": "Zadajte platnú wss URL.",
  "settings.security.transports.url.label": "WebSocket URL",
  "settings.sparkAccount.enabled.label": "Povoliť Spark účet",
  "settings.sparkAccount.advanced": "Pokročilé možnosti",
  "settings.sparkAccount.form.customDescription":
    "{appName} prijíma Spark platby do vašej vlastnej peňaženky.",
  "settings.sparkAccount.form.description":
    "{appName} túto Spark peňaženku odvodí z kľúča na obnovu účtu.",
  "settings.sparkAccount.form.title": "Spark účet",
  "settings.sparkAccount.mnemonic.description":
    "Mnemonic uchovávajte v tajnosti. Ktokoľvek s ním má prístup k Spark peňaženke.",
  "settings.sparkAccount.mnemonic.label": "Mnemonic peňaženky",
  "settings.sparkAccount.privacyMode.description":
    "Zapne režim súkromia Spark peňaženky pre Lightning platby.",
  "settings.sparkAccount.privacyMode.label": "Zapnúť privacy mode",
  "settings.sparkAccount.privacyMode.loadError":
    "Nastavenie privacy mode v Sparku sa nepodarilo načítať.",
  "settings.sparkAccount.privacyMode.loading": "Načítavam privacy mode...",
  "settings.sparkAccount.syncPointer.description":
    "Lokálny ukazovateľ synchronizácie pre periodické preskenovanie histórie. Ak ukazovateľ ešte neexistuje, použije sa dnešný dátum; preskenovanie sa z neho pozerá len 72 hodín dozadu.",
  "settings.sparkAccount.syncPointer.invalid": "Zadajte platný dátum.",
  "settings.sparkAccount.syncPointer.label": "Posledný synchronizovaný dátum",
  "settings.sparkAccount.wallet.cancel": "Zrušiť",
  "settings.sparkAccount.wallet.change": "Zmeniť peňaženku…",
  "settings.sparkAccount.wallet.changeDialog.current":
    "Túto peňaženku už používate.",
  "settings.sparkAccount.wallet.changeDialog.description":
    "Vyberte peňaženku, do ktorej majú chodiť nové Spark platby.",
  "settings.sparkAccount.wallet.changeDialog.inUse": "Práve sa používa.",
  "settings.sparkAccount.wallet.changeDialog.invalid":
    "Toto nie je platný mnemonic s 12 slovami.",
  "settings.sparkAccount.wallet.changeDialog.title": "Zmeniť peňaženku",
  "settings.sparkAccount.wallet.changeDialog.wordCount": "{value}/12 slov",
  "settings.sparkAccount.wallet.custom.description":
    "Spark peňaženka, ktorú pridáte jej 12-slovným mnemonicom.",
  "settings.sparkAccount.wallet.custom.title": "Vlastná peňaženka",
  "settings.sparkAccount.wallet.label": "Peňaženka",
  "settings.sparkAccount.wallet.payky.description":
    "Odvodená z kľúča na obnovu účtu.",
  "settings.sparkAccount.wallet.payky.title": "Peňaženka {appNameGen}",
  "settings.sparkAccount.wallet.switch": "Prepnúť",
  "settings.sparkAccount.wallet.warning.funds":
    "Peniaze zostanú v súčasnej peňaženke a tu už nebudú vidieť. Najprv ich vyberte, alebo si uschovajte jej mnemonic.",
  "settings.sparkAccount.wallet.warning.invoices":
    "Nezaplatené faktúry súčasnej peňaženky sa už nezaznamenajú.",
  "settings.supportChat.teamUnavailable":
    "Podpora je teraz nedostupná. Skontrolujte pripojenie a skúste to znova.",
  "settings.supportChat.inbox.unverified":
    "Nepodarilo sa overiť, kam vám môže podpora odpovedať, takže zatiaľ nemusí mať ako odpovedať.",
  "settings.supportChat.inbox.publishFailed":
    "Podpora vám zatiaľ nemôže odpovedať: zoznam relayí pre odpovede sa nepodarilo zverejniť.",
  "settings.supportChat.inbox.publishAnyway": "Napriek tomu zverejniť",
  "settings.supportChat.inbox.confirm.title":
    "Napriek tomu zverejniť relaye pre odpovede?",
  "settings.supportChat.inbox.confirm.description":
    "Ak už váš účet má zoznam relayí pre súkromné správy, napríklad z Linky, bude nahradený a správy posielané na jeho relaye vám tam nemusia chodiť.",
  "settings.supportChat.inbox.confirm.confirm": "Zverejniť",
  "settings.supportChat.inbox.confirm.cancel": "Zrušiť",
  "settings.supportChat.title": "Kontaktovať podporu",
  "settings.supportChat.description": "Napíšte tímu {appNameGen}",
  "settings.supportChat.empty":
    "Zatiaľ tu nie sú žiadne správy. Popíšte, s čím potrebujete pomôcť, a tím {appNameGen} vám odpovie tu.",
  "settings.supportChat.loadFailed":
    "Konverzáciu sa nepodarilo načítať. Skontrolujte pripojenie a skúste to znova.",
  "settings.supportChat.retry": "Skúsiť znova",
  "settings.supportChat.message.label": "Správa",
  "settings.supportChat.message.placeholder": "Napíšte správu…",
  "settings.supportChat.send": "Odoslať",
  "settings.supportChat.sent": "Odoslané",
  "settings.supportChat.sending": "Odosielam…",
  "settings.supportChat.notDelivered": "Nedoručené. Skúsiť znova",
  "settings.assistant.title": "AI asistent",
  "settings.assistant.description":
    "Opýtajte sa na účty, platby a ako {appName} funguje",
  "settings.assistant.empty":
    "Opýtajte sa na svoje účty a platby alebo na to, ako {appName} funguje. Asistent číta vaše dáta v tomto zariadení a dokumentáciu {appNameGen} a odpovedá pomocou poskytovateľa AI.",
  "settings.assistant.emptyPublic":
    "Opýtajte sa, ako {appName} funguje. Asistent číta dokumentáciu a kód {appNameGen}, nie vaše dáta, a odpovedá pomocou poskytovateľa AI.",
  "settings.assistant.suggestion.openBills": "Ktoré účty sú ešte otvorené?",
  "settings.assistant.suggestion.latestPayments":
    "Aké boli moje posledné platby?",
  "settings.assistant.suggestion.today": "Koľko dnes prišlo na tržbách?",
  "settings.assistant.suggestion.howSplit": "Ako funguje rozdelenie účtu?",
  "settings.assistant.suggestion.howRefund": "Ako vrátim platbu?",
  "settings.assistant.message.label": "Otázka",
  "settings.assistant.message.placeholder": "Opýtajte sa…",
  "settings.assistant.send": "Odoslať",
  "settings.assistant.stop": "Zastaviť",
  "settings.assistant.thinking": "Premýšľam…",
  "settings.assistant.lookingUp.data": "Prechádzam vaše dáta…",
  "settings.assistant.lookingUp.docs": "Čítam dokumentáciu…",
  "settings.assistant.newConversation": "Nová konverzácia",
  "settings.chat.scrollToLatest": "Prejsť na najnovšiu správu",
  "settings.assistant.stopped": "Zastavené",
  "settings.assistant.failed": "Nepodarilo sa odpovedať. Skúsiť znova",
  "settings.support": "Podpora a informácie",
  "catalog.tables.add": "Pridať stôl",
  "catalog.tables.delete": "Vymazať stôl",
  "catalog.tables.delete.confirm.cancel": "Zrušiť",
  "catalog.tables.delete.confirm.confirm": "Vymazať",
  "catalog.tables.delete.confirm.description":
    "Uzavreté účty si stôl {name} ponechajú, ale nebude ho možné priradiť k novým.",
  "catalog.tables.delete.confirm.title": "Vymazať stôl {name}?",
  "catalog.tables.delete.hasOpenBills":
    "Stôl {name} má otvorený účet. Najprv ho zaplaťte alebo presuňte na iný stôl.",
  "catalog.tables.description": "Správa stolov a miest na sedenie",
  "catalog.tables.empty.description":
    "Pridajte stoly vo svojej prevádzke, aby ste k nim mohli priraďovať účty.",
  "catalog.tables.empty.title": "Zatiaľ žiadne stoly",
  "catalog.tables.emptySearch": "Vyhľadávanie nenašlo žiadne stoly.",
  "catalog.tables.form.card.description":
    "Názov a nepovinný počet miest zobrazené pri priraďovaní stola k účtu.",
  "catalog.tables.form.card.title": "Detaily",
  "catalog.tables.form.code.description":
    "Zatiaľ sa nepoužíva - rezervované pre budúci QR kód, ktorý bude tento stôl identifikovať.",
  "catalog.tables.form.code.label": "Kód",
  "catalog.tables.form.invalidId": "Neplatné ID stola.",
  "catalog.tables.form.name.invalid": "Zadajte názov.",
  "catalog.tables.form.name.label": "Názov",
  "catalog.tables.form.name.placeholder": "napr. Stôl 5",
  "catalog.tables.form.notFound": "Tento stôl už neexistuje.",
  "catalog.tables.form.save.create": "Pridať stôl",
  "catalog.tables.form.saved.create": "Stôl pridaný.",
  "catalog.tables.form.seatCount.invalid": "Zadajte platný počet miest.",
  "catalog.tables.form.seatCount.label": "Počet miest",
  "catalog.tables.form.seatCount.placeholder": "Nepovinné – napr. 4",
  "catalog.tables.form.title.create": "Pridať stôl",
  "catalog.tables.form.title.edit": "Upraviť stôl",
  "catalog.tables.search": "Hľadať stoly...",
  "catalog.tables.search.clear.aria": "Vymazať hľadanie",
  "catalog.tables.seatCount": "{value} miest",
  "catalog.tables.title": "Stoly",
  "catalog.tables.areasTitle": "Stoly a oblasti",
  "catalog.tables.areasHint":
    "Stoly môžete rozdeliť do oblastí, napríklad na sálu, terasu a bar, každú s vlastným plánom.",
  "catalog.tables.noArea": "Bez oblasti",
  "catalog.tables.addToArea": "Pridať stôl do oblasti {area}",
  "catalog.tables.more": "Možnosti pre {name}",
  "catalog.tables.moveUp": "Posunúť vyššie",
  "catalog.tables.moveDown": "Posunúť nižšie",
  "catalog.tables.form.area.label": "Oblasť",
  "catalog.tables.form.area.none": "Bez oblasti",
  "catalog.tables.form.shape.label": "Tvar",
  "catalog.tables.form.shape.square": "Štvorcový",
  "catalog.tables.form.shape.round": "Okrúhly",
  "catalog.tables.form.shape.rect": "Obdĺžnikový",
  "catalog.tables.form.place": "Umiestniť na pláne",
  "catalog.tables.form.place.placed": "Na pláne oblasti {area}.",
  "catalog.tables.form.place.unplaced":
    "Na pláne zatiaľ nie je, predávať pri ňom však môžete aj tak.",
  "catalog.areas.add": "Pridať oblasť",
  "catalog.areas.plan": "Plán",
  "catalog.areas.summary.tables": "Stolov: {count}",
  "catalog.areas.summary.seats": "Miest: {count}",
  "catalog.areas.summary.noPlan": "Plán zatiaľ chýba",
  "catalog.areas.form.title.create": "Pridať oblasť",
  "catalog.areas.form.title.edit": "Upraviť oblasť",
  "catalog.areas.form.invalidId": "Neplatné ID oblasti.",
  "catalog.areas.form.notFound": "Táto oblasť už neexistuje.",
  "catalog.areas.form.card.title": "Detaily",
  "catalog.areas.form.name.label": "Názov",
  "catalog.areas.form.name.placeholder": "napr. Terasa",
  "catalog.areas.form.name.invalid": "Zadajte názov.",
  "catalog.areas.form.room.title": "Miestnosť",
  "catalog.areas.form.room.description":
    "Miestnosť, ktorú plán kreslí, po pol metri.",
  "catalog.areas.form.width.label": "Šírka",
  "catalog.areas.form.width.decrease": "Užšia",
  "catalog.areas.form.width.increase": "Širšia",
  "catalog.areas.form.depth.label": "Hĺbka",
  "catalog.areas.form.depth.decrease": "Plytšia",
  "catalog.areas.form.depth.increase": "Hlbšia",
  "catalog.areas.form.save.create": "Pridať oblasť",
  "catalog.areas.plan.title": "Plán",
  "catalog.areas.plan.edit": "Upraviť plán",
  "catalog.areas.stats.tables": "Stoly",
  "catalog.areas.stats.seats": "Miesta",
  "catalog.areas.stats.room": "Miestnosť",
  "catalog.areas.delete": "Vymazať oblasť",
  "catalog.areas.delete.description":
    "Stoly zostanú, len bez oblasti, a stratia svoje miesto na pláne.",
  "catalog.areas.delete.confirm.title": "Vymazať oblasť {name}?",
  "catalog.areas.delete.confirm.description":
    "Oblasť sa vymaže aj s plánom. Jej stoly zostanú, presunú sa medzi stoly bez oblasti a stratia svoje miesto na pláne.",
  "catalog.areas.delete.confirm.confirm": "Vymazať",
  "catalog.areas.delete.confirm.cancel": "Zrušiť",
  "settings.taxRates.activate": "Znovu aktivovať {name}",
  "settings.taxRates.activate.confirm.cancel": "Zrušiť",
  "settings.taxRates.activate.confirm.confirm": "Aktivovať",
  "settings.taxRates.activate.confirm.description":
    "{name} bude znovu dostupná pri priraďovaní daňových sadzieb katalógovým položkám.",
  "settings.taxRates.activate.confirm.title": "Znovu aktivovať {name}?",
  "settings.taxRates.active.title": "Aktívne",
  "settings.taxRates.add": "Pridať sadzbu",
  "settings.taxRates.add.title": "Pridať daňovú sadzbu",
  "settings.taxRates.archive": "Archivovať {name}",
  "settings.taxRates.archive.confirm.cancel": "Zrušiť",
  "settings.taxRates.archive.confirm.confirm": "Archivovať",
  "settings.taxRates.archive.confirm.description":
    "{name} sa skryje z ponuky pre nové katalógové položky. Existujúce položky ju majú ďalej, kým ju nezmeníte. Neskôr ju možno znovu aktivovať.",
  "settings.taxRates.archive.confirm.title": "Archivovať {name}?",
  "settings.taxRates.archived.title": "Archivované",
  "settings.taxRates.default.set": "Nastaviť {name} ako predvolenú",
  "settings.taxRates.default.unset": "Zrušiť {name} ako predvolenú",
  "settings.taxRates.description":
    "Sadzbu po vytvorení nemožno upraviť ani vymazať — namiesto zmeny percenta ju archivujte a založte novú, ak sa sadzba reálne zmení.",
  "settings.taxRates.empty": "Zatiaľ žiadne daňové sadzby.",
  "settings.taxRates.generalItems.description":
    "Čo sa v každej sadzbe predáva z klávesnice. Názvy oddeľte čiarkou, obsluha z nich vyberá pri platení.",
  "settings.taxRates.generalItems.title": "Predaj z klávesnice",
  "settings.taxRates.keypad.description":
    "Sadzba DPH sumy zadanej na klávesnici, ktorú uvádza účtenka z Qerka. Bez nej účtenka DPH neuvádza.",
  "settings.taxRates.keypad.label": "Sadzba DPH sumy z klávesnice",
  "settings.taxRates.keypad.none": "Nenastavené",
  "settings.taxRates.name.invalid": "Zadajte názov.",
  "settings.taxRates.name.label": "Názov",
  "settings.taxRates.name.placeholder": "napr. Základná sadzba",
  "settings.taxRates.rate.description":
    "Percento, napr. 21 alebo 12,5. Po uložení už nemožno zmeniť.",
  "settings.taxRates.rate.invalid": "Zadajte percento medzi 0 a 100.",
  "settings.taxRates.rate.label": "Sadzba (%)",
  "settings.taxRates.rename": "Premenovať {name}",
  "settings.taxRates.rename.input": "Nový názov pre {name}",
  "settings.taxRates.title": "Daňové sadzby",
  "settings.theme.animations.description":
    "Bez animácií aplikácia reaguje rýchlejšie na pomalších zariadeniach, ako sú platobné terminály.",
  "settings.theme.animations.off.description":
    "Nikdy neanimovať, pre najrýchlejšiu odozvu",
  "settings.theme.animations.off.title": "Vypnuté",
  "settings.theme.animations.on.description": "Vždy animovať",
  "settings.theme.animations.on.title": "Zapnuté",
  "settings.theme.animations.system.description":
    "Riadiť sa nastavením operačného systému",
  "settings.theme.animations.system.title": "Auto",
  "settings.theme.animations.title": "Animácie",
  "settings.theme.dark.description": "Vždy použiť tmavé rozhranie",
  "settings.theme.dark.title": "Tmavý",
  "settings.theme.light.description": "Vždy použiť svetlé rozhranie",
  "settings.theme.light.title": "Svetlý",
  "settings.theme.mode.description":
    "Vyberte pevný motív alebo nastavenie podľa zariadenia.",
  "settings.theme.mode.title": "Režim vzhľadu",
  "settings.theme.system.description":
    "Riadiť sa nastavením operačného systému",
  "settings.theme.system.title": "Auto",
  "settings.theme.title": "Motív",
  "settings.tips.enabled.description":
    "Zákazníci môžu pri platení pridať prepitné.",
  "settings.tips.enabled.label": "Povoliť prepitné",
  "settings.tips.fixedAmounts.add": "Pridať pevnú sumu",
  "settings.tips.fixedAmounts.description":
    "Zákazníci môžu pri platení vybrať tieto sumy v {currency}.",
  "settings.tips.fixedAmounts.duplicate": "Táto pevná suma už je v zozname.",
  "settings.tips.fixedAmounts.invalid":
    "Zadajte kladnú sumu najviac s dvoma desatinnými miestami.",
  "settings.tips.fixedAmounts.label": "Predvolené pevné sumy",
  "settings.tips.fixedAmounts.maximum":
    "Môžete pridať najviac štyri predvolené pevné sumy.",
  "settings.tips.fixedAmounts.placeholder": "napr. 20,00",
  "settings.tips.form.description":
    "Nastavte rýchle voľby prepitného zobrazované pri platení.",
  "settings.tips.form.title": "Možnosti prepitného",
  "settings.tips.percentages.add": "Pridať percento",
  "settings.tips.percentages.description":
    "Zákazníci môžu pri platení vybrať tieto percentá.",
  "settings.tips.percentages.duplicate": "Toto percento už je v zozname.",
  "settings.tips.percentages.invalid": "Zadajte celé percento od 1 do 100.",
  "settings.tips.percentages.label": "Predvolené percentuálne hodnoty",
  "settings.tips.percentages.maximum":
    "Môžete pridať najviac štyri predvolené percentuálne hodnoty.",
  "settings.tips.percentages.placeholder": "napr. 15",
  "settings.tips.percentages.value": "{value} %",
  "settings.tips.preset.remove": "Odstrániť {value}",
  "settings.tips.preset.removeLabel": "Odstrániť",
  "settings.tips.removeConfirm.title": "Odstrániť {value}?",
  "settings.tips.removeConfirm.description":
    "Zákazníkom sa už pri platení neponúkne.",
  "settings.tips.removeConfirm.confirm": "Odstrániť",
  "settings.tips.removeConfirm.cancel": "Zrušiť",
  "settings.tips.resetConfirm.title": "Obnoviť predvolené prepitné?",
  "settings.tips.resetConfirm.description":
    "Vaše vlastné percentá a pevné sumy sa nahradia predvolenými.",
  "settings.tips.resetConfirm.confirm": "Obnoviť",
  "settings.tips.resetConfirm.cancel": "Zrušiť",
  "settings.tips.reset": "Obnoviť predvolené hodnoty",
  "settings.tips.save": "Uložiť prepitné",
  "settings.tips.saved": "Nastavenie prepitného uložené.",
  "settings.tips.title": "Prepitné",
  "settings.tips.entry.customer.description":
    "Vyberie si ho sám na displeji, ktorý mu otočíte.",
  "settings.tips.entry.staff.description":
    "Zadáte, koľko zákazník zaplatí celkom.",
  "settings.tips.staff.roundUp.description":
    "Nad klávesnicou ponúkne {totals}, stačí ťuknúť.",
  "settings.tips.staff.howItWorks": "Ako to funguje",
  "settings.tips.staff.example.order": "Účet",
  "settings.tips.staff.example.said": "„Tak za {amount}“",
  "settings.tips.staff.example.tip": "Prepitné",
  "settings.tips.staff.explanation":
    "Po účte sa otvorí klávesnica so sumou účtu. Zadáte, čo zákazník povedal, a rozdiel je prepitné.",
  "settings.tips.staff.section": "Pri zadávaní",
  "settings.tips.preview.title": "Takto to uvidí zákazník",
  "settings.tips.preset.add": "Pridať",
  "settings.tips.entry.label": "Kto zadáva prepitné",
  "settings.tips.entry.customer.label": "Zákazník",
  "settings.tips.entry.staff.label": "Obsluha",
  "settings.tips.staff.roundUp.label": "Ponúkať zaokrúhlenie",
  "settings.tips.staff.confirm.label": "Overiť vysoké prepitné",
  "settings.tips.staff.confirm.description":
    "Opýta sa, keď prepitné prekročí túto časť účtu. Zachytí preklep ako 2 000 namiesto 200.",
  "settings.tips.staff.confirm.never": "Nikdy",
  "settings.title": "Nastavenia",
  "settings.withdrawals.description":
    "Odoslať bitcoin zo Spark účtu on-chain alebo cez Lightning",
  "settings.withdrawals.title": "Výbery",
  "settings.taxesGroup": "Dane a doklady",
  "settings.tips.nav.on": "Zapnuté",
  "settings.tips.nav.off": "Vypnuté",
  "settings.paymentAccounts.nav.none": "Žiadne",
  "settings.taxRates.nav.description": "Sadzby DPH pre vaše položky",
  "access.action.acknowledgeExcess": "Potvrdiť preplatok",
  "access.action.addDiscount": "Pridať zľavu na účet",
  "access.action.moveDiscount": "Presunúť zľavu na iný účet",
  "access.action.aiAccess": "Zmeniť prístup AI k dátam",
  "access.action.serviceProxy": "Zmeniť proxy pre pripojené služby",
  "access.action.cashuMints": "Zmeniť minty Cashu",
  "access.action.moveCashuFunds": "Presunúť prostriedky medzi mintami",
  "access.action.cancelPayment": "Zrušiť platbu",
  "access.action.changePin": "Zmeniť PIN",
  "access.action.confirmClosedDespiteCancellation":
    "Označiť zahodený účet ako uzavretý",
  "access.action.confirmPaidDespiteCancellation":
    "Označiť zrušenú platbu ako zaplatenú",
  "access.action.createItem": "Vytvoriť položku katalógu",
  "access.action.deletePayment": "Zmazať platbu",
  "access.action.disable": "Vypnúť riadenie prístupu",
  "access.action.exportDatabase": "Exportovať databázu aplikácie",
  "access.action.revealRecoveryPhrase": "Zobraziť obnovovaciu frázu",
  "access.action.sendLogToSupport": "Poslať výpis podpore",
  "access.action.takeNumberingCode": "Dať zariadeniu nový kód číslovania",
  "access.action.editFavorites": "Upraviť obľúbené položky",
  "access.action.editKeypadTile": "Upraviť dlaždicu numpadu",
  "access.action.discardBill": "Zahodiť účet",
  "access.action.enable": "Zapnúť riadenie prístupu so súčasným PINom",
  "access.action.finishBill": "Dokončiť účet bez platby",
  "access.action.markCashPaid": "Potvrdiť prijatie hotovosti",
  "access.action.markIbanPaid": "Potvrdiť príchod prevodu",
  "access.action.markCardPaid": "Potvrdiť platbu platobnou kartou",
  "access.action.correctToCash": "Opraviť platbu na hotovosť",
  "access.action.cancelSurplusDocument": "Zrušiť nadbytočný doklad",
  "access.action.issueCorrectiveDocument": "Vystaviť opravný doklad k vráteniu",
  "access.action.issueDocumentHere": "Vystaviť doklad na tomto zariadení",
  "access.action.giveDocumentRates": "Vybrať sadzbu DPH dokladu",
  "access.action.giveDocumentBuyer": "Zadať odberateľa dokladu",
  "access.action.nameDocumentItems": "Určiť položky, ktoré platba zaplatila",
  "access.action.issueWithoutBuyer": "Vystaviť doklad bez odberateľa",
  "access.action.removeAccount": "Odobrať účet z tohto zariadenia",
  "access.action.removeLines": "Odobrať položky z účtu",
  "access.action.switchAccount": "Prepnúť účet",
  "access.action.unblock": "Odblokovať zariadenie",
  "access.action.withdraw": "Vybrať prostriedky",
  "access.attempts.continue": "Pokračovať",
  "access.attempts.title":
    "Nesprávne PINy zadané na tomto zariadení od posledného správneho: {count}",
  "access.cancel": "Zrušiť",
  "access.changePin": "Zmeniť PIN",
  "access.description":
    "Jeden PIN majiteľa zamyká nastavenia a riskantné akcie. Každé zariadenie si drží oprávnenia, ktoré mu dáte; PIN odomkne všetko ostatné. Chráni pred personálom a zákazníkmi pri pokladni — nie pred útočníkom.",
  "access.device.adminWarning":
    "S oprávneniami Majiteľ toto zariadenie nepotrebuje PIN na nič okrem zmeny PINu, vypnutia riadenia prístupu a odblokovania zariadenia.",
  "access.device.blocked": "PIN zablokovaný",
  "access.device.name": "Názov zariadenia",
  "access.device.permissions": "Oprávnenia",
  "access.device.permissions.description":
    "Čo toto zariadenie smie bez PINu. Vyberte predvoľbu a potom ju upravte.",
  "access.device.preset": "Oprávnenia zariadenia {name}",
  "access.device.remove": "Odobrať",
  "access.device.remove.confirm": "Odobrať zariadenie",
  "access.device.remove.description":
    "Hneď ako sa zariadenie nabudúce pripojí, odhlási sa z účtu a zmaže si jeho údaje. Zmeny, ktoré z neho ešte neodišli, sa do účtu nedostanú. Jeho oprávnenia sa zmažú.",
  "access.device.remove.title": "Odobrať {name}?",
  "access.device.rename": "Premenovať",
  "access.device.this": "Toto zariadenie",
  "access.device.unblock": "Odblokovať",
  "access.devices.add": "Pridať zariadenie",
  "access.devices.description":
    "Zariadenia tohto účtu a čo každé smie bez PINu. Zariadenie sa objaví, keď sa zosynchronizuje.",
  "access.devices.title": "Zariadenia",
  "access.list.blocked.title": "{name} má zablokovaný PIN",
  "access.list.blocked.description":
    "Niekto na ňom {count}× zadal nesprávny PIN. Zariadenie si drží svoje oprávnenia, len sa na ňom nedá zadať PIN.",
  "access.list.others": "Ostatné zariadenia",
  "access.list.lock.title": "Zámok PINom",
  "access.list.lock.switch": "Zamykať PINom",
  "access.list.lock.on":
    "Zariadenie smie len to, čo mu dáte. Ostatné odomkne PIN majiteľa.",
  "access.list.lock.off":
    "Vypnuté – každé zariadenie teraz smie všetko, aj vratky a nastavenia.",
  "access.list.lock.changePin": "Zmeniť PIN majiteľa",
  "access.list.lock.footer.on":
    "Zámok chráni pred personálom a zákazníkmi pri pokladni, nie pred útočníkom.",
  "access.list.lock.footer.off":
    "Rola platí aj bez zámku: určuje, na čo zariadenie slúži. Oprávnenia začnú platiť až so zámkom.",
  "access.detail.role.title": "Na čo zariadenie slúži",
  "access.detail.permissions.title": "Bez PINu smie",
  "access.detail.permissions.description":
    "Ostatné odomkne PIN majiteľa. Zmeny sa uložia hneď.",
  "access.detail.permissions.off":
    "Oprávnenia začnú platiť až so zámkom PINom. Dovtedy smie každé zariadenie všetko.",
  "access.detail.group.sales": "Predaj",
  "access.detail.group.money": "Peniaze",
  "access.detail.group.management": "Vedenie",
  "access.detail.loseAdmin.confirm": "Odobrať",
  "access.detail.loseAdmin.description":
    "Toto zariadenie bude hneď chcieť PIN pre Nastavenia → Zariadenia. Správu mu vráti iba PIN.",
  "access.detail.loseAdmin.title": "Odobrať tomuto zariadeniu Správu?",
  "access.detail.notFound": "Toto zariadenie už v účte nie je.",
  "access.detail.remove": "Odobrať z účtu",
  "access.newPin.description":
    "4–8 číslic. Nepoužívajte PIN z platobnej karty ani telefónu: jeho hash je uložený na každom zariadení účtu a v každom exporte databázy.",
  "access.newPin.label": "Nový PIN",
  "access.newPin.mismatch": "PINy sa nezhodujú.",
  "access.newPin.repeat": "Zopakujte PIN",
  "access.permission.activity": "História",
  "access.permission.activity.description":
    "História platieb a účtov, detail platby, opakovanie EET, AI asistent",
  "access.permission.admin": "Správa",
  "access.permission.admin.description":
    "Platobné účty, účty, profil, zabezpečenie, EET, export dát, ladiaca konzola, prístup AI k dátam, riadenie prístupu",
  "access.permission.catalog": "Katalóg",
  "access.permission.catalog.description":
    "Položky, kategórie a stoly, aj založenie položky z účtu",
  "access.permission.confirm": "Potvrdzovanie platieb",
  "access.permission.confirm.description":
    "Ručne potvrdiť, že dorazila hotovosť alebo prevod",
  "access.permission.discard": "Rušenie",
  "access.permission.discard.description":
    "Zahodiť účet, odobrať z neho položky, zrušiť platbu",
  "access.permission.refund": "Vratky",
  "access.permission.refund.description": "Vratky a potvrdenie preplatku",
  "access.permission.sell": "Predaj",
  "access.permission.sell.description":
    "Domovská obrazovka, účty, rozdelenie účtu, platby a prepitné",
  "access.permission.settings": "Nastavenia",
  "access.permission.settings.description":
    "Údaje o firme, dane, číselné rady, prepitné, domovská obrazovka, podpora",
  "access.permission.stats": "Štatistiky",
  "access.permission.stats.description":
    "Štatistiky predaja: tržby, spôsoby platby, najpredávanejšie položky, očakávaná hotovosť",
  "access.phrase.back": "Späť na PIN",
  "access.phrase.description":
    "Obnovovacia fráza účtu odomkne na tomto zariadení všetko a zruší blokáciu PINu.",
  "access.phrase.label": "Obnovovacia fráza",
  "access.phrase.setNewPin": "Nastaviť nový PIN",
  "access.phrase.submit": "Odomknúť",
  "access.phrase.warning":
    "Písanie obnovovacej frázy pri pokladni ju môže prezradiť kamerám a ľuďom okolo. Otvára celý účet. Lepšie je odblokovať zariadenie z iného zariadenia v Nastaveniach → Zariadenia.",
  "access.phrase.wrong": "Toto nie je obnovovacia fráza tohto účtu.",
  "access.pin.blocked.description":
    "Príliš veľa nesprávnych PINov. Majiteľ môže toto zariadenie odblokovať z iného zariadenia v Nastaveniach → Zariadenia, alebo tu obnovovacou frázou. Zariadenie si medzitým drží svoje oprávnenia.",
  "access.pin.blocked.title":
    "Zadávanie PINu je na tomto zariadení zablokované",
  "access.pin.cancel": "Zrušiť",
  "access.pin.entered": "Zadaných číslic: {count}",
  "access.pin.erase": "Zmazať",
  "access.pin.forgot": "Zabudnutý PIN",
  "access.pin.help":
    "Nepoznáte PIN? Požiadajte majiteľa, aby ho zadal, alebo aby na tomto zariadení povolil {permission}.",
  "access.pin.submit": "OK",
  "access.pin.title": "Zadajte PIN",
  "access.pin.why.action": "{action} vyžaduje PIN",
  "access.pin.why.route": "Táto obrazovka vyžaduje {permission}",
  "access.pin.wrong":
    "Nesprávny PIN. Zostávajúce pokusy do zablokovania zariadenia: {count}",
  "access.preset.basic": "Základ",
  "access.preset.custom": "Vlastné",
  "access.preset.manager": "Manažér",
  "access.preset.none": "Nič",
  "access.preset.owner": "Majiteľ",
  "access.preset.shiftLead": "Vedúci zmeny",
  "access.preset.staff": "Obsluha",
  "access.role.counter": "Hlavná pokladňa",
  "access.role.counter.description": "Počítač alebo tablet pri pulte",
  "access.role.waiter": "Mobil obsluhy",
  "access.role.waiter.description": "Telefón čašníka pri stoloch",
  "access.role.customerDisplay": "Zákaznícky displej",
  "access.role.customerDisplay.description": "Tablet otočený k hosťovi",
  "access.role.owner": "Majiteľ",
  "access.role.owner.description": "Váš telefón, všetko bez PINu",
  "access.save": "Uložiť",
  "access.status.off": "Riadenie prístupu je vypnuté",
  "access.status.on": "Riadenie prístupu je zapnuté",
  "access.turnOff": "Vypnúť",
  "access.turnOn": "Zapnúť",
  "access.webWarning":
    "V prehliadači na počítači je tento zámok len kozmetický: kto otvorí vývojárske nástroje, obíde ho. Zmysel má len v aplikácii pre Android, ideálne v kiosk režime.",
  "access.wizard.back": "Späť",
  "access.wizard.devices.description":
    "Čo smie každé zariadenie bez PINu. Zariadenie, ktoré sa ešte nezosynchronizovalo, tu nie je a začne bez oprávnení.",
  "access.wizard.devices.title": "Predvolené oprávnenia zariadení",
  "access.wizard.keepPin": "Použiť súčasný PIN",
  "access.wizard.next": "Ďalej",
  "access.wizard.noPin": "Nastavte nový PIN; žiadny súčasný nie je.",
  "access.wizard.pin.description":
    "PIN majiteľa odomkne všetko. Mal by ho poznať len majiteľ.",
  "access.wizard.pin.title": "PIN majiteľa",
  "access.wizard.title": "Zapnúť zámok PINom",
  "access.wizard.step.devices": "Zariadenia",
  "access.wizard.pin.heading": "Zvoľte PIN majiteľa",
  "access.wizard.pin.hint":
    "4–8 číslic, ktoré pozná len majiteľ. Nie PIN od karty ani telefónu – jeho odtlačok je na každom zariadení účtu.",
  "access.wizard.roles.title": "Čo smie každé zariadenie?",
  "access.wizard.roles.description":
    "Podľa roly. Bez PINu smie len to, čo rola dovolí; zvyšok odomknete PINom.",
  "access.wizard.roles.missing":
    "Zariadenie, ktoré tu chýba, sa ešte nezosynchronizovalo. Začne bez oprávnení, kým mu rolu nedáte.",
  "access.wizard.role.label": "Rola zariadenia {name}",
  "access.wizard.turnOn": "Zapnúť zámok",
  "access.wizard.allowsAll": "všetko",
  "access.wizard.allowsNothing": "nič",
  "access.changePin.description":
    "Nový PIN nahradí súčasný na všetkých zariadeniach účtu. Pred uložením zadáte ten súčasný.",
  "access.addDevice.role.title": "Ako sa bude nové zariadenie používať?",
  "access.addDevice.role.allows": "Bez PINu bude smieť: {permissions}.",
  "settings.paymentAccounts.method.lightningAddress": "Lightning adresa",
  "settings.paymentAccounts.status.missingLightningAddress":
    "Lightning adresa nie je nastavená",
  "settings.lightningAddress.enabled.label":
    "Prijímať platby na Lightning adresu",
  "settings.lightningAddress.form.title": "Vlastná peňaženka",
  "settings.lightningAddress.form.description":
    "Platby idú rovno do peňaženky za adresou. {appName} si od nej len vyžiada invoice a sleduje, či je zaplatený; nedrží žiadne kľúče ani peniaze.",
  "settings.lightningAddress.address.label": "Lightning adresa",
  "settings.lightningAddress.address.placeholder": "meno@penazenka.sk",
  "settings.lightningAddress.address.description":
    "Peňaženka musí podporovať LUD-21 verify a prezradiť dôkaz platby (preimage). Inak {appName} nespozná, že je platba zaplatená.",
  "settings.lightningAddress.address.required": "Zadajte Lightning adresu.",
  "settings.lightningAddress.address.invalid":
    "Toto nie je Lightning adresa. Vyzerá ako meno@penazenka.sk.",
  "settings.lightningAddress.submit": "Overiť a uložiť",
  "settings.lightningAddress.saved": "Uložené.",
  "settings.lightningAddress.error.verifyUnsupported":
    "Táto peňaženka neumožní {appNameDat} overiť, či je invoice zaplatený (LUD-21 verify). Použite inú peňaženku.",
  "settings.lightningAddress.error.rejected":
    "Peňaženka požiadavku odmietla. Skontrolujte adresu.",
  "settings.lightningAddress.error.unreachable":
    "Peňaženka nie je dostupná. Skontrolujte adresu a pripojenie.",
  "settings.lightningAddress.error.invalid":
    "Peňaženka odpovedala niečím, s čím {appName} nevie pracovať.",
  "settings.paymentAccounts.method.bitcoin": "Bitcoin",
  "settings.bitcoin.enabled.label": "Prijímať Bitcoin",
  "settings.bitcoin.wallet.spark": "Spark",
  "settings.bitcoin.wallet.linky": "Peňaženka Linky",
  "settings.salesGroup": "Predaj",
  "catalog.items.form.category.search": "Hľadať alebo pridať kategóriu",
  "catalog.items.form.category.add": "Pridať „{name}“",
  "catalog.items.form.category.edit.aria": "Upraviť kategóriu {name}",
  "catalog.items.form.category.edit.name": "Názov kategórie",
  "catalog.items.form.businessActivity.label": "Činnosť",
  "catalog.items.form.businessActivity.help":
    "Podľa činnosti sa rozdelí export dokladov pre účtovníka. Zmena platí pre ďalšie predaje.",
  "catalog.items.form.businessActivity.default": "predvolená",
  "catalog.items.form.businessActivity.defaultName": "Hlavná činnosť",
  "catalog.items.form.businessActivity.search": "Hľadať alebo pridať činnosť",
  "catalog.items.form.businessActivity.add": "Pridať „{name}“",
  "catalog.items.form.businessActivity.edit.aria": "Upraviť činnosť {name}",
  "catalog.businessActivity.form.title.edit": "Upraviť činnosť",
  "catalog.businessActivity.form.title.editDefault":
    "Upraviť predvolenú činnosť",
  "catalog.businessActivity.form.name.label": "Názov činnosti",
  "catalog.businessActivity.form.name.placeholder": "napr. Obchod",
  "catalog.businessActivity.form.name.invalid": "Zadajte názov.",
  "catalog.businessActivity.form.name.taken":
    "Činnosť s týmto názvom už existuje.",
  "catalog.businessActivity.form.notFound":
    "Táto činnosť bola medzitým zmazaná.",
  "catalog.businessActivity.form.defaultNotDeletable":
    "Predvolenú činnosť nejde vymazať. Patria pod ňu položky bez inej činnosti, voľné sumy z klávesnice a prepitné.",
  "catalog.businessActivity.form.save": "Uložiť",
  "catalog.businessActivity.form.cancel": "Zrušiť",
  "catalog.businessActivity.delete": "Vymazať činnosť",
  "catalog.businessActivity.delete.confirm.title": "Vymazať činnosť {name}?",
  "catalog.businessActivity.delete.confirm.description":
    "Položky s činnosťou {name} budú po vymazaní patriť pod predvolenú činnosť {defaultName}. Skoršie predaje si v exporte ponechajú svoju činnosť.",
  "catalog.businessActivity.delete.confirm.confirm": "Vymazať",
  "catalog.businessActivity.delete.confirm.cancel": "Zrušiť",
  "catalog.categories.form.name.taken": "Kategória s týmto názvom už existuje.",
  "catalog.categories.form.save.edit": "Uložiť",
  "catalog.categories.form.cancel": "Zrušiť",
  "catalog.library.suggestionsLabel": "Návrhy z knižnice produktov",
  "catalog.library.linked": "Z knižnice produktov: {name}",
  "catalog.library.unlink": "Odpojiť od knižnice",
  "catalog.library.inCatalog": "V katalógu",
  "catalog.editor.more": "Ďalšie možnosti",
  "catalog.editor.addDiscount": "Pridať zľavu",
  "catalog.editor.addDiscount.description": "Položka so zápornou cenou",
  "catalog.editor.addFull": "Položka so všetkými poľami",
  "catalog.editor.addFull.description": "EAN, SKU, popisy, interný názov",
  "catalog.editor.column.name": "Názov",
  "catalog.editor.column.price": "Cena",
  "catalog.editor.column.vat": "DPH",
  "catalog.editor.row.vat": "DPH {rate} %",
  "catalog.editor.row.noVat": "—",
  "catalog.editor.row.open": "Otvoriť položku {name}",
  "catalog.editor.row.name": "Názov položky {name}",
  "catalog.editor.row.price": "Cena položky {name}",
  "catalog.editor.row.vatLabel": "DPH položky {name}",
  "catalog.editor.vat.none": "Bez DPH",
  "catalog.editor.vat.rate": "{rate} %",
  "catalog.editor.added": "Pridané",
  "catalog.editor.section.count": "Položiek: {count}",
  "catalog.editor.section.name": "Názov kategórie {name}",
  "catalog.editor.section.rename": "Premenovať",
  "catalog.editor.section.rename.aria": "Premenovať kategóriu {name}",
  "catalog.editor.section.more": "Možnosti kategórie {name}",
  "catalog.editor.section.moveUp": "Posunúť vyššie",
  "catalog.editor.section.moveDown": "Posunúť nižšie",
  "catalog.editor.newItem.name": "Nová položka v kategórii {category}",
  "catalog.editor.newItem.name.placeholder": "Nová položka",
  "catalog.editor.newItem.price": "Cena novej položky v kategórii {category}",
  "catalog.editor.newItem.vat": "DPH novej položky v kategórii {category}",
  "catalog.editor.newItem.hint":
    "Návrh doplní názov, obrázok a DPH. Bez výberu vás Enter posunie na cenu.",
  "catalog.editor.newItem.duplicate":
    "Položka {name} už v tejto kategórii je. Pridá sa ešte raz.",
  "catalog.editor.newItem.discount": "Zľavu pridáte cez ⋯ › Pridať zľavu.",
  "catalog.editor.newCategory": "Nová kategória",
  "catalog.editor.newCategory.placeholder": "Nová kategória, napríklad Káva",
  "catalog.editor.empty.title": "Vlastné kategórie",
  "catalog.editor.empty.description":
    "Napíšte názov a potvrďte Enterom. Pod kategóriu potom rovno píšete položky: názov, cena, DPH.",
  "catalog.editor.empty.hint": "Zľavu alebo položku s EAN pridáte cez ⋯ hore.",
  "catalog.editor.empty.heading": "Zatiaľ žiadne položky",
  "catalog.editor.empty.intro":
    "Začnite hotovým menu, alebo si napíšte vlastné kategórie a položky.",
  "catalog.editor.empty.or": "alebo",
  "catalog.starterPack.priceLabel": "Cena: {name}",
  "catalog.starterPack.pricePlaceholder": "Cena",
  "catalog.starterPack.unreadablePrice":
    "Označenú cenu nemožno prečítať. Opravte ju alebo ju vymažte a produkt preskočíme.",
  "catalog.starterPack.pricingFailed":
    "Položka za 0 potrebuje sadzbu DPH a jedna z vašich žiadnu nemá. Zadajte jej inú cenu alebo cenu vymažte a položku preskočíme.",
  "catalog.starterPack.withoutTaxRate":
    "So zapnutými daňovými dokladmi potrebuje každá položka sadzbu DPH a jedna z týchto ju nemá. Pridajte jej sadzbu v Nastaveniach alebo jej cenu vymažte a položku preskočíme.",
  "catalog.starterPack.title": "Štartovací balíček",
  "catalog.starterPack.description":
    "Zadajte ceny produktov, ktoré predávate. Pridáme len tie s cenou, aj s názvom, obrázkom a DPH z knižnice.",
  "catalog.starterPack.hint":
    "Bez ceny preskočíme. Enter skočí na ďalšiu prázdnu cenu.",
  "catalog.starterPack.add": "Pridať položky ({count})",
  "catalog.starterPack.cancel": "Zrušiť",
  "catalog.editor.empty.packs.title": "Začať hotovým menu",
  "catalog.editor.empty.packs.description":
    "Produkty z knižnice prídu s názvom, obrázkom a DPH. Ceny zadáte vy.",
  "catalog.library.title": "Knižnica produktov",
  "catalog.library.hint":
    "Vybraný produkt pridáme do jeho kategórie alebo do sekcie, kde máte rozpísanú položku. Cenu doplníte v editore.",
  "catalog.library.hint.typing":
    "Vybraný produkt teraz pridáme do sekcie {section}, kde máte rozpísanú položku. Cenu doplníte v editore.",
  "catalog.library.packs": "Štartovacie balíčky",
  "catalog.library.search": "Hľadať v knižnici",
  "catalog.library.search.clear": "Vymazať hľadanie v knižnici",
  "catalog.library.empty": "Žiadny produkt nezodpovedá.",
  "catalog.library.addCategory": "Pridať celú kategóriu",
  "catalog.library.addCategory.label": "Pridať celú kategóriu {name}",
  "catalog.library.add": "Pridať {name} do sekcie {section}",
  "catalog.library.addTo": "do sekcie {section}",
  "catalog.library.pending": "Čaká na cenu",
  "catalog.library.pendingCount": "Čaká na cenu: {count}",
  "catalog.library.discard": "Zahodiť",
  "catalog.editor.related.title": "Pridať aj:",
  "catalog.editor.related.dismiss": "Skryť návrhy",
  "catalog.editor.pending.drop": "Zahodiť {name}",
  "catalog.editor.pending.hint":
    "Enter uloží a preskočí na ďalšiu chýbajúcu cenu · Tab: cena → DPH · Esc zahodí",
  "catalog.editor.section.new": "Nová",
  "catalog.editor.leave.title": "Zahodiť rozpracované položky?",
  "catalog.editor.leave.description":
    "Tieto položky ešte nemajú platnú cenu, preto sa neuložili: {names}. Keď odídete, nebudú v katalógu.",
  "catalog.editor.leave.stay": "Zostať",
  "catalog.editor.leave.discard": "Zahodiť a odísť",
  "settings.paymentAccounts.status.nativeOnly": "Len v natívnej aplikácii",
  "settings.cashuAccount.balance.switchUnit": "Prepnúť jednotku",
  "settings.fiat.czk.symbol": "Kč",
  "settings.fiat.eur.symbol": "€",
  "settings.fiat.usd.symbol": "$",
  "settings.profile.vatPayer": "Platiteľ DPH",
  "settings.bitcoin.mainMethod": "Hlavná metóda",
  "settings.cashuAccount.qr.title": "Platobný QR",
  "settings.cashuAccount.qr.both": "Oboje",
  "settings.cashuAccount.qr.cashu": "Cashu",
  "settings.cashuAccount.qr.lightning": "Lightning",
  "accountShare.title": "Žiadosť o účet",
  "accountShare.caller": "{caller} žiada o tento účet",
  "accountShare.claimed": "Aplikácia o sebe tvrdí, že je „{claimed}“.",
  "accountShare.mismatch.title": "Mená nesúhlasia",
  "accountShare.mismatch.description":
    "Android hlási aplikáciu {caller}, ale žiadosť tvrdí, že je od „{claimed}“. Schváľte len žiadosť, ktorú ste sami spustili v aplikácii, ktorej dôverujete.",
  "accountShare.code.instructions":
    "Skontrolujte, že {caller} ukazuje rovnaký kód:",
  "accountShare.account": "Účet, ktorý sa odovzdá: {name}",
  "accountShare.warning.title": "Plný prístup k účtu",
  "accountShare.warning.description":
    "Schválením dáte tejto aplikácii plný prístup k účtu a jeho peniazom. Podpora {appNameGen} vás o to nikdy nežiada.",
  "accountShare.validFor": "Platí ešte {time}",
  "accountShare.approve": "Schváliť",
  "accountShare.reject": "Odmietnuť",
  "accountShare.expired":
    "Platnosť žiadosti vypršala alebo ju nahradila iná. Spustite ju znova v aplikácii, ktorá o účet žiadala.",
  "accountShare.none": "Nie je tu žiadna žiadosť o účet.",
  "settings.cardClosure.title": "Uzávierky terminálov",
  "settings.cardClosure.action": "Vykonať uzávierku",
  "access.action.closeCardBatch": "Vykonať uzávierku terminálu",
  "access.action.exportForAccountant": "Exportovať pre účtovníka",
  "access.action.exportSales": "Exportovať predaje",
  "settings.cardClosure.confirm.title": "Vykonať uzávierku terminálu?",
  "settings.cardClosure.confirm.description":
    "Platby kartou od poslednej uzávierky sa odošlú na vyrovnanie.",
  "settings.cardClosure.confirm.cancel": "Zrušiť",
  "settings.cardClosure.thisTerminal.title": "Tento terminál",
  "settings.cardClosure.thisTerminal.description":
    "Uzávierka odošle platby kartou z tohto terminálu na vyrovnanie. Vykonávajte ju každý deň po skončení zmeny.",
  "settings.cardClosure.thisTerminal.last": "Posledná uzávierka",
  "settings.cardClosure.thisTerminal.never": "Zatiaľ neprebehla",
  "settings.cardClosure.result.title": "Súhrn",
  "settings.cardClosure.result.payments": "Platby (vrátane prepitného)",
  "settings.cardClosure.result.refunds": "Vrátené platby",
  "settings.cardClosure.result.adjustments": "Úpravy platieb",
  "settings.cardClosure.result.countAndAmount": "{count}× · {amount}",
  "settings.cardClosure.result.batch": "Číslo dávky",
  "settings.cardClosure.result.shift": "Číslo zmeny",
  "settings.cardClosure.result.terminalTime": "Čas na termináli",
  "settings.cardClosure.result.batchAndShift": "Dávka {batch}, zmena {shift}",
  "settings.cardClosure.terminals.title": "Všetky terminály",
  "settings.cardClosure.terminals.description":
    "Uzávierku terminálu možno vykonať len priamo na ňom.",
  "settings.cardClosure.terminals.notClosedToday": "Dnes bez uzávierky",
  "settings.cardClosure.terminals.closedToday": "Uzávierka dnes",
  "settings.cardClosure.terminals.thisDevice": "Toto zariadenie",
  "settings.cardClosure.terminals.unknownDevice": "Neznáme zariadenie",
  "settings.cardClosure.terminals.empty": "Zatiaľ neprebehla žiadna uzávierka.",
  "settings.cardClosure.detail.title": "Detail uzávierky",
  "settings.cardClosure.detail.notFound": "Uzávierku sa nepodarilo nájsť.",
  "settings.cardClosure.result.device": "Terminál",
  "settings.cardClosure.history.title": "História uzávierok",
  "settings.cardClosure.history.empty": "Zatiaľ žiadne uzávierky",
  "settings.cardClosure.error.failed":
    "Uzávierka sa nepodarila. Skúste to znova, prípadne ju skontrolujte v aplikácii SwitchioPay.",
  "settings.cardClosure.error.busy":
    "Terminál práve spracúva inú operáciu. Dokončite ju a skúste to znova.",
  "settings.cardClosure.error.demo":
    "V demo účte nemožno vykonať skutočnú uzávierku terminálu.",
  "settings.cardClosure.error.unavailable":
    "Aplikácia SwitchioPay nie je na tomto zariadení dostupná.",
  "settings.cardClosure.error.accountMissing": "Platby kartou nie sú zapnuté.",
  "settings.cardClosure.error.unknown":
    "Nevieme, či uzávierka prebehla. Skontrolujte ju v aplikácii SwitchioPay.",
  "settings.cardClosure.restored.closed": "Uzávierka terminálu bola dokončená.",
  "settings.cardClosure.restored.unanswered":
    "Uzávierka terminálu nedostala zo SwitchioPay odpoveď. Skontrolujte v aplikácii SwitchioPay, či bola dávka uzavretá.",
  "settings.cardClosure.restored.unresolved":
    "Výsledok uzávierky sa nepodarilo prečítať. Skontrolujte ju v aplikácii SwitchioPay.",
  "settings.cardSwitchioAccount.closureLink": "Uzávierky terminálov",
  "devices.title": "Zariadenia",
  "devices.nav.description": "Zariadenia tohto účtu a čo každé smie bez PINu",
  "devices.removedHere":
    "Toto zariadenie bolo odobraté z účtu {name}. Údaje účtu sa z neho mažú.",
  "access.action.removeDevice": "Odobrať zariadenie",
  "settings.backup.title": "Záloha",
  "settings.backup.description": "Obnovovacia fráza tohto účtu",
  "settings.backup.lead":
    "Týchto 20 slov vráti účet na nový telefón. Kto ich má, dostane sa k nemu tiež. Stratené slová neobnovíme ani my.",
  "settings.backup.show": "Zobraziť slová",
  "settings.backup.hide": "Skryť slová",
  "settings.backup.save": "Uložiť do správcu hesiel",
  "settings.backup.save.hint": "Slová sa pritom neukážu.",
  "settings.backup.save.again": "Uložiť znova do správcu hesiel",
  "settings.backup.copy": "Skopírovať pre správcu hesiel",
  "settings.backup.copy.hint":
    "Prehliadač nevie slová uložiť sám. Vložte ich do správcu hesiel ako heslo.",
  "settings.backup.written": "Mám opísané",
  "settings.backup.done": "Zálohované {date}",
  "settings.backup.missing": "Chýba",
  "settings.backup.noManager.title": "Do správcu hesiel sa tu uložiť nedá",
  "settings.backup.noManager.description":
    "Slová opíšte na papier alebo účet zálohujte z iného zariadenia, kde ho máte otvorený.",
  "settings.backup.confirmSaved.title": "Uložili sa slová do hesiel?",
  "settings.backup.confirmSaved.description":
    "Prehliadač to aplikácii nepovie, potvrďte to, prosím, vy.",
  "settings.backup.confirmSaved.yes": "Áno, uložili",
  "settings.backup.confirmSaved.no": "Nie",
  "settings.backup.check.title": "Ktoré slovo má číslo {number}?",
  "settings.backup.check.step": "{step} z {total}",
  "settings.backup.check.description": "Pozrite sa do svojho opisu.",
  "settings.backup.check.wrong": "Toto slovo nesedí. Skontrolujte opis.",
  "settings.backup.check.back": "Vrátiť sa k slovám",
  "settings.backends.title": "Backendy",
  "settings.backends.description": "Servery, cez ktoré sa účet synchronizuje",
  "settings.accounts.add.description":
    "Založte nový podnik alebo otvorte účet, ktorý už máte",
  "settings.accounts.remove.confirm.otherDevices":
    "Toto zariadenie účet zabudne a zmaže jeho údaje. Zmeny, ktoré z neho ešte neodišli, sa už neodošlú. Na ostatných zariadeniach účtu zostane.",
  "settings.accounts.remove.backupFirst.title":
    "Najprv zálohujte obnovovaciu frázu",
  "settings.accounts.remove.backupFirst.description":
    "Účet {name} nie je na žiadnom inom zariadení a jeho obnovovacia fráza nie je zálohovaná. Keby ste ho teraz odobrali, bol by nadobro stratený.",
  "settings.accounts.remove.backupFirst.confirm": "Zálohovať",
  "settings.features.title": "Experimentálne funkcie",
  "settings.features.description":
    "Vyskúšajte funkcie, ktoré ešte nie sú hotové.",
  "settings.features.website": "Webová stránka",
  "settings.features.websiteDescription":
    "Verejná stránka vašej prevádzky. Pridá do menu záložku Web a udržiava stránku aktuálnu.",
  "settings.features.openingHours": "Otváracie hodiny",
  "settings.features.openingHoursDescription":
    "Nastavte otváracie hodiny vašej prevádzky vrátane sezón, výnimiek a štátnych sviatkov.",
  "settings.openingHours.title": "Otváracie hodiny",
  "settings.openingHours.save": "Uložiť",
  "settings.openingHours.delete": "Vymazať",
  "settings.openingHours.cancel": "Zrušiť",
  "settings.openingHours.closed": "Zatvorené",
  "settings.openingHours.opens": "Otvára",
  "settings.openingHours.closes": "Zatvára",
  "settings.openingHours.addInterval": "Pridať čas",
  "settings.openingHours.removeInterval": "Odobrať tento čas",
  "settings.openingHours.midnight":
    "Čas zatvorenia 00:00 znamená otvorené do polnoci.",
  "settings.openingHours.interval.missingTime": "Vyberte oba časy.",
  "settings.openingHours.interval.closesBeforeOpens":
    "Čas zatvorenia musí byť po čase otvorenia.",
  "settings.openingHours.interval.overlap": "Časy sa prekrývajú.",
  "settings.openingHours.from": "Od",
  "settings.openingHours.to": "Do",
  "settings.openingHours.rangeBackwards": "Koniec nesmie byť pred začiatkom.",
  "settings.openingHours.tooLong": "Najviac 255 znakov.",
  "settings.openingHours.week.title": "Týždeň",
  "settings.openingHours.week.description":
    "Vaše bežné otváracie hodiny, deň po dni.",
  "settings.openingHours.holidays.title": "Štátne sviatky",
  "settings.openingHours.holidays.description":
    "Počas štátnych sviatkov zvolenej krajiny máte zatvorené, ak výnimka neurčuje inak.",
  "settings.openingHours.holidays.none": "Nezatvárať",
  "settings.openingHours.seasons.title": "Sezóny",
  "settings.openingHours.seasons.description":
    "Iný týždeň medzi dvoma dátumami, napríklad letné otváracie hodiny.",
  "settings.openingHours.seasons.add": "Pridať sezónu",
  "settings.openingHours.season.new": "Nová sezóna",
  "settings.openingHours.season.edit": "Sezóna",
  "settings.openingHours.season.unnamed": "Sezóna",
  "settings.openingHours.season.notFound": "Táto sezóna už neexistuje.",
  "settings.openingHours.season.name": "Názov",
  "settings.openingHours.season.namePlaceholder": "Leto",
  "settings.openingHours.season.nameDescription":
    "Nepovinné. Verejné: môže sa zobraziť na verejnej stránke vašej prevádzky.",
  "settings.openingHours.season.delete": "Vymazať sezónu",
  "settings.openingHours.season.delete.title": "Vymazať túto sezónu?",
  "settings.openingHours.season.delete.description":
    "Jej dni sa vrátia k bežnému týždňu.",
  "settings.openingHours.exceptions.title": "Výnimky",
  "settings.openingHours.exceptions.description":
    "Zatvorené alebo iné otváracie hodiny v konkrétne dni, napríklad počas dovolenky alebo inventúry.",
  "settings.openingHours.exceptions.add": "Pridať výnimku",
  "settings.openingHours.exception.new": "Nová výnimka",
  "settings.openingHours.exception.edit": "Výnimka",
  "settings.openingHours.exception.notFound": "Táto výnimka už neexistuje.",
  "settings.openingHours.exception.mode": "Otváracie hodiny v týchto dňoch",
  "settings.openingHours.exception.otherHours": "Iné otváracie hodiny",
  "settings.openingHours.exception.note": "Poznámka",
  "settings.openingHours.exception.notePlaceholder": "Inventúra",
  "settings.openingHours.exception.noteDescription":
    "Nepovinné. Verejné: môže sa zobraziť na verejnej stránke vašej prevádzky.",
  "settings.openingHours.exception.delete": "Vymazať výnimku",
  "settings.openingHours.exception.delete.title": "Vymazať túto výnimku?",
  "settings.openingHours.exception.delete.description":
    "Tieto dni sa znova budú riadiť zvyškom otváracích hodín.",
  "settings.openingHours.nextDays.title": "Najbližších 14 dní",
  "settings.openingHours.nextDays.description":
    "Ako vám vychádzajú otváracie hodiny, deň po dni.",
  "settings.openingHours.source.exception": "Výnimka",
  "settings.openingHours.source.exceptionNote": "Výnimka: {note}",
  "settings.openingHours.source.holiday": "Štátny sviatok",
  "settings.features.offers": "Ponuka",
  "settings.features.offersDescription":
    "Zostavte, čo podávate, a ukážte to na svojom webe. Pridá do menu záložku Ponuka.",
  "settings.features.reservations": "Rezervácie",
  "settings.features.reservationsDescription":
    "Evidujte rezervácie stolov, ktoré obsluha prijme telefonicky alebo osobne, na všetkých zariadeniach účtu. Pridá do menu záložku Rezervácie.",
  "settings.features.businessActivities": "Činnosti",
  "settings.features.businessActivitiesDescription":
    "Položkám možno priradiť činnosť a export dokladov pre účtovníka ich podľa nej rozdelí.",
  "settings.website.title": "Webová stránka",
  "settings.website.empty.title": "Nie je pripojený žiadny web",
  "settings.website.empty.description":
    "Požiadajte o párovací odkaz na svoj web a potom ho tu pripojte.",
  "settings.website.connect": "Pripojiť web",
  "settings.website.connect.description":
    "Vložte párovací odkaz, ktorý ste k svojmu webu dostali. Funguje iba raz.",
  "settings.website.connect.link": "Párovací odkaz",
  "settings.website.connect.submit": "Pripojiť",
  "settings.website.connect.error.invalid":
    "Toto nie je párovací odkaz. Skopírujte celý odkaz a skúste to znova.",
  "settings.website.connect.error.foreignSite":
    "Odkaz vedie na web, ku ktorému sa {appName} nemôže pripojiť.",
  "settings.website.connect.error.missingCode":
    "Odkazu chýba párovací kód. Skopírujte celý odkaz vrátane časti za #.",
  "settings.website.connect.error.refused":
    "Tento párovací odkaz vypršal alebo už bol použitý. Požiadajte o nový.",
  "settings.website.connect.error.unreachable":
    "Web sa nepodarilo zastihnúť. Skontrolujte pripojenie a skúste to znova.",
  "settings.website.cancel": "Zrušiť",
  "settings.website.notFound": "Tento web už nie je pripojený.",
  "settings.website.status.live": "Aktuálne",
  "settings.website.status.live.description":
    "Návštevníci vidia vaše posledné zmeny.",
  "settings.website.status.hidden": "Nezverejnené",
  "settings.website.status.hidden.description":
    "Nezverejnené: návštevníci na tejto adrese nič nenájdu.",
  "settings.website.status.waiting": "Čaká na zverejnenie",
  "settings.website.status.waiting.description":
    "Posledné zmeny sa na web ešte nedostali. Odošlú sa, len čo bude zariadenie online.",
  "settings.website.status.disconnected": "Odpojené",
  "settings.website.status.disconnected.description":
    "Web už toto pripojenie neprijíma. Požiadajte o nový párovací odkaz a pripojte ho znova.",
  "settings.website.status.blocked": "Stiahnuté",
  "settings.website.status.blocked.description":
    "Web bol stiahnutý. Ak ho chcete obnoviť, kontaktujte podporu.",
  "settings.website.status.unreachable": "Nedostupný",
  "settings.website.status.unreachable.description":
    "Web sa nepodarilo zastihnúť. Zmeny zostávajú uložené a odošlú sa, len čo odpovie.",
  "settings.website.open": "Otvoriť web",
  "settings.website.skipped":
    "Niektoré polia tohto webu potrebujú novšiu verziu {appNameGen}. Aktualizujte ju, aby ste ich mohli vyplniť.",
  "settings.website.unreadable":
    "Tento web potrebuje novšiu verziu {appNameGen}. Aktualizujte ju, aby ste ho mohli upraviť.",
  "settings.website.required": "Vyplňte toto pole.",
  "settings.website.invalid": "Skontrolujte túto hodnotu.",
  "settings.website.offer.none": "Žiadna",
  "settings.website.offer.off":
    "Ponuky sú vypnuté: zapnite ich v experimentálnych funkciách, aby ste ich mohli upravovať.",
  "settings.website.openingHours.edit": "Upraviť otváracie hodiny",
  "settings.website.openingHours.off":
    "Otváracie hodiny sú vypnuté: zapnite ich v experimentálnych funkciách, aby sa tu zobrazili.",
  "settings.website.published.label": "Zverejnené",
  "settings.website.published.description":
    "Keď je vypnuté, web návštevníkom nič neukáže.",
  "settings.website.save": "Uložiť",
  "settings.website.disconnect": "Odpojiť",
  "settings.website.disconnect.title": "Odpojiť {name}?",
  "settings.website.disconnect.description":
    "Web ďalej ukazuje to, čo dostal naposledy. Ak ho chcete stiahnuť, pred odpojením vypnite Zverejnené a uložte.",
  "offers.title": "Ponuka",
  "offers.new": "Nová ponuka",
  "offers.name.label": "Názov",
  "offers.name.placeholder": "Obedové menu",
  "offers.name.invalid": "Zadajte názov, najviac 255 znakov.",
  "offers.cancel": "Zrušiť",
  "offers.empty.title": "Zatiaľ žiadna ponuka",
  "offers.empty.description":
    "Zostavte z položiek, čo podávate, a zverejnite to na svojom webe.",
  "offers.status.draft": "Koncept",
  "offers.status.published": "Zverejnené",
  "offers.status.live": "Na webe",
  "offers.status.scheduled": "Naplánované od {date}",
  "offers.status.ended": "Ukončené",
  "offers.notFound": "Táto ponuka už neexistuje.",
  "offers.link.copy": "Skopírovať odkaz",
  "offers.link.copied": "Odkaz skopírovaný.",
  "offers.link.copyFailed": "Odkaz sa nepodarilo skopírovať.",
  "offers.link.open": "Otvoriť na webe",
  "offers.link.copySite": "Skopírovať odkaz na {site}",
  "offers.link.openSite": "Otvoriť {site}",
  "offers.moveUp": "Posunúť nahor",
  "offers.moveDown": "Posunúť nadol",
  "offers.section.add": "Pridať sekciu",
  "offers.section.name.label": "Názov sekcie",
  "offers.section.delete": "Odstrániť sekciu",
  "offers.section.delete.confirm.title": "Odstrániť {name}?",
  "offers.section.delete.confirm.description":
    "Sekcia zmizne aj so všetkými položkami.",
  "offers.section.empty": "Zatiaľ žiadne jedlá. Prvé napíšte nižšie.",
  "offers.sections.empty":
    "Pridajte sekciu, napríklad Polievky alebo Hlavné jedlá, a napíšte do nej jedlá.",
  "offers.items.add": "Pridať z katalógu",
  "offers.picker.search": "Hľadať položky",
  "offers.picker.search.clear": "Vymazať hľadanie",
  "offers.picker.add": "Pridať {name}",
  "offers.picker.added": "{name} pridané",
  "offers.picker.empty": "Žiadna položka nezodpovedá.",
  "offers.picker.noItems": "V katalógu zatiaľ nie sú žiadne položky.",
  "offers.done": "Hotovo",
  "offers.line.title": "Položka",
  "offers.line.description.label": "Popis",
  "offers.line.description.placeholder": "Podávame s chlebom",
  "offers.line.description.invalid": "Najviac 255 znakov.",
  "offers.line.price.label": "Cena",
  "offers.line.availability.label": "Dostupnosť",
  "offers.line.availability.description":
    "Vypredané je na webe prečiarknuté, skryté sa nezobrazí.",
  "offers.line.available": "Dostupné",
  "offers.line.soldOut": "Vypredané",
  "offers.line.hidden": "Skryté",
  "offers.line.delete": "Odobrať z ponuky",
  "offers.line.delete.confirm.title": "Odobrať {name}?",
  "offers.line.delete.confirm.description": "V katalógu položka zostane.",
  "offers.line.delete.confirm.confirm": "Odobrať",
  "offers.duplicate": "Duplikovať",
  "offers.copyName": "{name} (kópia)",
  "offers.delete": "Odstrániť ponuku",
  "offers.delete.confirm.title": "Odstrániť {name}?",
  "offers.delete.confirm.description": "Zmizne aj z vášho webu.",
  "offers.delete.confirm.confirm": "Odstrániť",
  "offers.publish": "Zverejniť",
  "offers.unpublish": "Stiahnuť z webu",
  "offers.repeatOn": "Zopakovať na {date}",
  "offers.more": "Ďalšie akcie",
  "offers.validity.current": "Platnosť: {validity}",
  "offers.validity.none": "Bez obmedzenia",
  "offers.validity.today": "Dnes",
  "offers.validity.tomorrow": "Zajtra",
  "offers.validity.thisWeek": "Tento týždeň",
  "offers.validity.custom": "Vlastná",
  "offers.newLine.name.label": "Nové jedlo",
  "offers.newLine.name.placeholder": "Názov jedla…",
  "offers.newLine.price.label": "Cena nového jedla",
  "offers.newLine.suggestions": "Zodpovedajúce položky katalógu",
  "offers.newLine.suggestion": "Pridať {name} z katalógu",
  "offers.newLine.suggestion.added":
    "Pridať {name} z katalógu znova, v menu už je",
  "offers.section.new.placeholder": "Názov novej sekcie…",
  "offers.section.target": "Pridávať sem",
  "offers.sections.emptyWithCatalog":
    "Nižšie pomenujte sekciu a napíšte do nej jedlá, alebo vyberte kategóriu či položku v katalógu.",
  "offers.catalog.title": "Katalóg",
  "offers.catalog.other": "Ostatné",
  "offers.catalog.addCategory": "Pridať celú kategóriu",
  "offers.catalog.addCategory.label": "Pridať celú kategóriu {name}",
  "offers.catalog.byCategory":
    "Položka sa pridá do sekcie pomenovanej podľa jej kategórie. Voľbou Pridávať sem pri sekcii budete pridávať do nej.",
  "offers.catalog.target": "Pridáva sa do sekcie {name}.",
  "offers.catalog.byCategory.action": "Pridávať podľa kategórií",
  "offers.line.open": "Otvoriť {name}",
  "offers.validity.title": "Platnosť",
  "offers.validity.description":
    "Ponuka je na vašom webe viditeľná len medzi týmito časmi. Bez nich je viditeľná po celý čas, keď je zverejnená.",
  "offers.validity.from": "Platí od",
  "offers.validity.from.date": "Dátum od",
  "offers.validity.from.time": "Čas od",
  "offers.validity.from.clear": "Vymazať začiatok",
  "offers.validity.to": "Platí do",
  "offers.validity.to.date": "Dátum do",
  "offers.validity.to.time": "Čas do",
  "offers.validity.to.clear": "Vymazať koniec",
  "offers.validity.dateMissing": "Vyberte aj dátum.",
  "offers.validity.backwards": "Koniec nesmie byť pred začiatkom.",
  "offers.validity.since": "Od {date}",
  "offers.validity.until": "Do {date}",
  "offers.defaultName": "Ponuka {date}",
  "offers.dailyName": "Denné menu {date}",
  "offers.group.live": "Teraz na webe",
  "offers.group.scheduled": "Naplánované",
  "offers.group.draft": "Koncepty",
  "offers.group.past": "Minulé ({count})",
  "offers.newMenu.empty.title": "Prázdna",
  "offers.newMenu.empty.description": "Sekcie a položky pridáte sami.",
  "offers.newMenu.today.title": "Dnešné denné menu",
  "offers.newMenu.today.description": "Platí len dnes.",
  "offers.newMenu.catalog.title": "Z katalógu",
  "offers.newMenu.catalog.description":
    "Sekcia pre každú kategóriu so všetkými jej položkami.",
  "offers.newMenu.catalog.noItems": "V katalógu zatiaľ nie sú žiadne položky.",
  "settings.receiptPrinter.title": "Tlačiareň",
  "settings.receiptPrinter.nav.none": "Žiadna",
  "settings.receiptPrinter.printer.title": "Tlačiareň účteniek",
  "settings.receiptPrinter.printer.description":
    "Bluetooth tlačiareň spárovaná s týmto telefónom. Voľba platí len pre toto zariadenie.",
  "settings.receiptPrinter.printer.descriptionBuiltIn":
    "Terminál tlačí na svojej vlastnej tlačiarni alebo na Bluetooth tlačiarni s ním spárovanej. Voľba platí len pre toto zariadenie.",
  "settings.receiptPrinter.empty":
    "S týmto telefónom nie je spárovaná žiadna tlačiareň. Spárujte ju v nastaveniach Bluetooth v Androide s PINom z jej návodu, často 0000.",
  "settings.receiptPrinter.openBluetoothSettings":
    "Otvoriť nastavenia Bluetooth",
  "settings.receiptPrinter.showAll": "Zobraziť všetky spárované zariadenia",
  "settings.receiptPrinter.notPrinter": "Nie je tlačiareň",
  "settings.receiptPrinter.builtIn": "Tlačiareň terminálu",
  "settings.receiptPrinter.builtIn.description": "Vstavaná v tomto termináli",
  "settings.receiptPrinter.otherPrinter": "Iná tlačiareň",
  "settings.receiptPrinter.remove": "Odobrať tlačiareň",
  "settings.receiptPrinter.choosePrinter": "Vybrať tlačiareň",
  "settings.receiptPrinter.browserPrinter": "Tlačiareň vybraná v prehliadači",
  "settings.receiptPrinter.connectAnotherWay": "Pripojiť inak",
  "settings.receiptPrinter.way.serialPort": "Cez sériový port Bluetooth",
  "settings.receiptPrinter.way.bluetoothLe": "Cez Bluetooth LE",
  "settings.receiptPrinter.bluetoothFlag.title":
    "Nech si Chrome tlačiareň pamätá",
  "settings.receiptPrinter.bluetoothFlag.description":
    "Chrome po obnovení stránky tlačiareň zabudne, takže sa na ňu prvá tlač po obnovení opýta znova. Aby si ju pamätal, otvorte túto adresu, zapnite „Use the new permissions backend for Web Bluetooth“ a reštartujte Chrome.",
  "settings.receiptPrinter.bluetoothFlag.copy": "Kopírovať adresu",
  "settings.receiptPrinter.bluetoothFlag.copied": "Adresa skopírovaná",
  "settings.receiptPrinter.bluetoothFlag.copyFailed":
    "Adresu sa nepodarilo skopírovať",
  "settings.receiptPrinter.chosenGone":
    "Tlačiareň {name} už nie je s týmto telefónom spárovaná.",
  "settings.receiptPrinter.charset.title": "Znaky",
  "settings.receiptPrinter.charset.description":
    "Ako tlačiareň dostáva písmená. Vytlačte skúšobnú stranu a zvoľte možnosť, ktorej riadok sa číta správne.",
  "settings.receiptPrinter.charset.windows1250.title": "Windows-1250",
  "settings.receiptPrinter.charset.windows1250.description":
    "Väčšina tlačiarní predávaných v Česku, napríklad DIR-E58V.",
  "settings.receiptPrinter.charset.cp852.title": "Latin 2",
  "settings.receiptPrinter.charset.cp852.description":
    "Tlačiareň nastavená na kódovú stránku 852, napríklad Goojprt na ňu prepnutý.",
  "settings.receiptPrinter.charset.plain.title": "Bez diakritiky",
  "settings.receiptPrinter.charset.plain.description":
    "Akákoľvek tlačiareň. Písmená sa tlačia bez mäkčeňov a dĺžňov.",
  "settings.receiptPrinter.testPage": "Vytlačiť skúšobnú stranu",
  "settings.receiptPrinter.testPage.sent": "Skúšobná strana odoslaná na {name}",
  "settings.receiptPrinter.goojprt.title": "Tlačiareň Goojprt",
  "settings.receiptPrinter.goojprt.description":
    "Experimentálne. Tlačiareň Goojprt tlačí slovenské a české písmená až po prepnutí na Latin 2.",
  "settings.receiptPrinter.goojprt.action": "Prepnúť na Latin 2",
  "settings.receiptPrinter.goojprt.confirm.title":
    "Prepnúť tlačiareň na Latin 2?",
  "settings.receiptPrinter.goojprt.confirm.description":
    "Zmení nastavenie uložené priamo v tlačiarni a je určené pre tlačiarne Goojprt. Iná tlačiareň môže tlačiť nezmysly alebo sa zmeniť tak, že to {appName} nevráti.",
  "settings.receiptPrinter.goojprt.confirm.cancel": "Zrušiť",
  "settings.receiptPrinter.goojprt.switched.title": "Tlačiareň prepnutá",
  "settings.receiptPrinter.goojprt.switched.description":
    "Vytlačiť skúšobnú stranu a skontrolovať riadok Latin 2?",
  "settings.receiptPrinter.goojprt.switched.later": "Teraz nie",
  "settings.receiptPrinter.failure.unsupported":
    "Toto zariadenie nevie tlačiť cez Bluetooth.",
  "settings.receiptPrinter.failure.bluetoothOff":
    "Bluetooth je vypnutý. Zapnite ho a skúste to znova.",
  "settings.receiptPrinter.failure.permissionDenied":
    "Tlač potrebuje povolenie Zariadenia v okolí. Povoľte ho v nastaveniach aplikácie.",
  "settings.receiptPrinter.failure.notPaired":
    "Tlačiareň už nie je s týmto telefónom spárovaná. Spárujte ju znova alebo zvoľte inú.",
  "settings.receiptPrinter.failure.noAnswer":
    "Tlačiareň neodpovedala. Skontrolujte, či je zapnutá a nablízku.",
  "settings.receiptPrinter.failure.writeFailed":
    "Tlačiareň prestala prijímať tlač. Skúste to znova.",
  "settings.receiptPrinter.failure.noAnswerOrBluetoothOff":
    "Tlačiareň neodpovedala. Skontrolujte, či je zapnutý Bluetooth a tlačiareň je zapnutá a nablízku.",
  "settings.receiptPrinter.failure.accessWithdrawn":
    "Prehliadač už k tlačiarni nemá prístup. Vyberte ju znova.",
  "settings.receiptPrinter.failure.outOfPaper":
    "V tlačiarni došiel papier. Vložte novú rolku a skúste to znova.",
  "settings.receiptPrinter.failure.overheated":
    "Tlačiareň je prehriata. Nechajte ju vychladnúť a skúste to znova.",
  "settings.receiptPrinter.failure.busy":
    "Tlačiareň je zaneprázdnená. Chvíľu počkajte a skúste to znova.",
  "settings.receiptPrinter.tryAgain": "Skúsiť znova",
  "settings.receiptPrinter.openAppSettings": "Otvoriť nastavenia aplikácie",
  "settings.accountTransactions.title": "Pohyby na účte",
  "settings.accountTransactions.empty.title": "Zatiaľ žiadne pohyby",
  "settings.accountTransactions.empty.description":
    "Peniaze, ktoré na účet prídu alebo z neho odídu, sa zobrazia tu.",
  "settings.accountTransactions.accountNotFound":
    "Tento účet sa nepodarilo nájsť.",
  "settings.accountTransactions.incoming": "Prichádzajúca",
  "settings.accountTransactions.outgoing": "Odchádzajúca",
  "settings.accountTransactions.linked.payment": "Platba",
  "settings.accountTransactions.linked.withdrawal": "Výber",
  "settings.accountTransactions.detail.title": "Pohyb na účte",
  "settings.accountTransactions.detail.notFound":
    "Tento pohyb sa nepodarilo nájsť.",
  "settings.accountTransactions.detail.direction": "Smer",
  "settings.accountTransactions.detail.kind": "Typ",
  "settings.accountTransactions.detail.linked": "Patrí k",
  "settings.accountTransactions.detail.constantSymbol": "Konštantný symbol",
  "settings.accountTransactions.detail.specificSymbol": "Špecifický symbol",
  "settings.accountTransactions.detail.exitSpeed": "Rýchlosť",
  "settings.accountTransactions.detail.cashuQuoteId": "ID ponuky",
  "settings.accountTransactions.detail.cashuOperationId": "Operácia Cashu",
  "settings.accountTransactions.detail.coopExitRequestId": "Žiadosť o výstup",
  "settings.accountTransactions.detail.sparkInvoice": "Faktúra Spark",
  "settings.accountTransactions.detail.internalTransfer": "Interný prevod",
  "settings.accountTransactions.detail.sentToRecipient": "Odoslané príjemcovi",
  "settings.accountTransactions.detail.paidByPayer": "Zaplatil platiteľ",
  "catalog.tablePlan.title": "Plán",
  "catalog.tablePlan.namePrefix": "Stôl",
  "catalog.tablePlan.undo": "Späť o krok",
  "catalog.tablePlan.redo": "Znova",
  "catalog.tablePlan.more": "Ďalšie akcie",
  "catalog.tablePlan.arrange": "Rozmiestniť automaticky",
  "catalog.tablePlan.arrange.description":
    "Neumiestnené stoly dostanú voľné miesta",
  "catalog.tablePlan.numbering": "Očíslovať stoly",
  "catalog.tablePlan.numbering.description":
    "Premenuje stoly v poradí, v akom na ne ťuknete",
  "catalog.tablePlan.roomSize": "Veľkosť miestnosti",
  "catalog.tablePlan.clear": "Vymazať plán",
  "catalog.tablePlan.clear.confirm.title": "Vymazať plán?",
  "catalog.tablePlan.clear.confirm.description":
    "Všetky stoly zmiznú z plánu a zostanú v oblasti ako neumiestnené. Plochy zostanú.",
  "catalog.tablePlan.zoom.in": "Priblížiť",
  "catalog.tablePlan.zoom.out": "Oddialiť",
  "catalog.tablePlan.zoom.fit": "Prispôsobiť oknu",
  "catalog.tablePlan.zoom.value": "{value} %",
  "catalog.tablePlan.metres": "{value} m",
  "catalog.tablePlan.size": "{w} × {h} m",
  "catalog.tablePlan.position": "X {x} m · Y {y} m",
  "catalog.tablePlan.unplaced": "Mimo plánu",
  "catalog.tablePlan.summary": "Na pláne: {placed} z {total} · miest: {seats}",
  "catalog.tablePlan.dropToRemove": "Pustite sem na odobratie z plánu",
  "catalog.tablePlan.inspector.empty":
    "Ťuknutím vyberiete stôl alebo plochu. Podržaním stola začnete vyberať viac stolov.",
  "catalog.tablePlan.seats": "Miesta",
  "catalog.tablePlan.seats.decrease": "Ubrať miesto",
  "catalog.tablePlan.seats.increase": "Pridať miesto",
  "catalog.tablePlan.width": "Šírka",
  "catalog.tablePlan.width.decrease": "Užší",
  "catalog.tablePlan.width.increase": "Širší",
  "catalog.tablePlan.depth": "Hĺbka",
  "catalog.tablePlan.depth.decrease": "Plytší",
  "catalog.tablePlan.depth.increase": "Hlbší",
  "catalog.tablePlan.turn": "Otočiť o 90°",
  "catalog.tablePlan.duplicate": "Duplikovať",
  "catalog.tablePlan.place": "Umiestniť do plánu",
  "catalog.tablePlan.unplace": "Odobrať z plánu",
  "catalog.tablePlan.openForm": "Všetko",
  "catalog.tablePlan.zone.untitled": "Plocha",
  "catalog.tablePlan.zone.label": "Popis",
  "catalog.tablePlan.zone.label.invalid": "Zadajte kratší popis.",
  "catalog.tablePlan.zone.add": "Plocha s popisom",
  "catalog.tablePlan.zone.delete": "Vymazať plochu",
  "catalog.tablePlan.zone.delete.confirm.title": "Vymazať plochu?",
  "catalog.tablePlan.zone.delete.confirm.description":
    "Plocha zmizne z plánu. Stoly zostanú, kde sú.",
  "catalog.tablePlan.selection.title": "Vybrané stoly: {count}",
  "catalog.tablePlan.selection.summary": "Miest: {seats}",
  "catalog.tablePlan.selection.clear": "Zrušiť výber",
  "catalog.tablePlan.align": "Zarovnať",
  "catalog.tablePlan.align.left": "Zarovnať vľavo",
  "catalog.tablePlan.align.centre": "Na stred zvislo",
  "catalog.tablePlan.align.right": "Zarovnať vpravo",
  "catalog.tablePlan.align.top": "Zarovnať nahor",
  "catalog.tablePlan.align.middle": "Na stred vodorovne",
  "catalog.tablePlan.align.bottom": "Zarovnať nadol",
  "catalog.tablePlan.distribute": "Rozložiť rovnomerne",
  "catalog.tablePlan.distribute.horizontal": "Vodorovne",
  "catalog.tablePlan.distribute.vertical": "Zvislo",
  "catalog.tablePlan.add": "Pridať do plánu",
  "catalog.tablePlan.add.tables": "Nový stôl",
  "catalog.tablePlan.add.elements": "Prvky",
  "catalog.tablePlan.add.hint":
    "Ťuknutím ho vložíte na prvé voľné miesto. Nový stôl sa objaví aj v zozname stolov.",
  "catalog.tablePlan.preset": "{shape} · {seats}",
  "catalog.tablePlan.preset.square": "Štvorec",
  "catalog.tablePlan.preset.round": "Kruh",
  "catalog.tablePlan.preset.rect": "Obdĺžnik",
  "catalog.tablePlan.unplacedTables": "Neumiestnené: {count}",
  "catalog.tablePlan.unplacedTables.none": "Všetky stoly oblasti sú na pláne.",
  "catalog.tablePlan.noRoom":
    "V miestnosti už nie je voľné miesto, stôl zostal mimo plánu.",
  "catalog.tablePlan.empty.title": "Plán je zatiaľ prázdny",
  "catalog.tablePlan.empty.description":
    "Rozmiestnite stoly oblasti automaticky alebo ich pridávajte po jednom cez Pridať do plánu.",
  "catalog.tablePlan.empty.description.wide":
    "Rozmiestnite stoly oblasti automaticky alebo ťukajte na neumiestnené stoly vľavo.",
  "catalog.tablePlan.empty.noTables":
    "Oblasť zatiaľ nemá žiadne stoly. Pridajte do plánu nový stôl.",
  "catalog.tablePlan.checks.ok": "Bez kolízií",
  "catalog.tablePlan.checks.errors": "Chyby: {count}",
  "catalog.tablePlan.checks.warnings": "Upozornenia: {count}",
  "catalog.tablePlan.checks.title": "Kontrola plánu",
  "catalog.tablePlan.checks.summary":
    "Chyby: {errors} · upozornenia: {warnings}",
  "catalog.tablePlan.checks.show": "Ukázať",
  "catalog.tablePlan.checks.footnote":
    "Plán sa uloží aj s chybami. Obsluha uvidí stoly presne tak, ako tu stoja.",
  "catalog.tablePlan.issue.tablesOverlap": "{a} a {b} sa prekrývajú",
  "catalog.tablePlan.issue.tablesOverlap.hint":
    "Hostia by sa k nim nezmestili.",
  "catalog.tablePlan.issue.tableOverlapsElement":
    "{table} zasahuje do plochy {element}",
  "catalog.tablePlan.issue.tableOverlapsElement.hint":
    "Časť stola stojí na ploche.",
  "catalog.tablePlan.issue.tableOutsideRoom":
    "{table} presahuje miestnosť o {cm} cm",
  "catalog.tablePlan.issue.tableOutsideRoom.hint": "Časť stola leží za stenou.",
  "catalog.tablePlan.issue.duplicateTableName":
    "Názov {name} má viac stolov ({count})",
  "catalog.tablePlan.issue.duplicateTableName.hint":
    "Obsluha by stoly nerozlíšila.",
  "catalog.tablePlan.issue.narrowPassage": "{a} a {b}: priechod len {cm} cm",
  "catalog.tablePlan.issue.narrowPassage.hint":
    "Na prechod obsluhy odporúčame aspoň 60 cm.",
  "catalog.tablePlan.numbering.hint":
    "Ťukajte na stoly v poradí, v akom ich chcete číslovať. Druhé ťuknutie číslo vráti.",
  "catalog.tablePlan.numbering.prefix": "Predpona",
  "catalog.tablePlan.numbering.start": "Začať od",
  "catalog.tablePlan.numbering.start.decrease": "Menej",
  "catalog.tablePlan.numbering.start.increase": "Viac",
  "catalog.tablePlan.numbering.progress": "Očíslované: {count} z {total}",
  "catalog.tablePlan.numbering.leftToRight": "Zľava doprava",
  "catalog.tablePlan.numbering.cancel": "Zrušiť",
  "catalog.tablePlan.numbering.apply": "Použiť",
} satisfies Record<keyof typeof enSettings, string>
