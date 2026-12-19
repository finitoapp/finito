import type { enPayment } from "../en/payment.ts"

export const skPayment = {
  "payment.create.billTotalNotPositive":
    "Účet vychádza na nulu alebo pod ňu, nie je čo zaplatiť.",
  "payment.create.keypadTileStale":
    "Položka na numpade sa medzitým zmenila. Skontrolujte numpad a skúste to znova.",
  "payment.create.error": "Platbu sa nepodarilo vytvoriť.",
  "payment.status.canceled": "Zrušené",
  "payment.status.expired": "Vypršalo",
  "payment.status.paid": "Zaplatené",
  "payment.status.pending": "Čaká",
  "documentQuestion.issue.title": "Vystaviť doklad?",
  "documentQuestion.eet.title": "Evidovať v EET?",
  "documentQuestion.closeNote":
    "Otázku môžete zavrieť, platba je prijatá. O doklade sa dá rozhodnúť aj neskôr v detaile platby.",
  "documentQuestion.answer.withoutDocument": "Bez dokladu",
  "documentQuestion.answer.document": "Doklad",
  "documentQuestion.answer.documentPlusEet": "Doklad + EET",
  "documentQuestion.answer.documentAndEet": "Doklad a EET",
  "documentQuestion.answer.withoutEet": "Bez EET",
  "documentQuestion.answer.reportEet": "Evidovať v EET",
  "documentQuestion.answer.issue": "Vystaviť doklad",
  "documentQuestion.answer.issueAndReport": "Vystaviť doklad a evidovať v EET",
  "documentQuestion.later.notice": "Platba čaká na rozhodnutie o doklade.",
  "documentQuestion.later.open": "Rozhodnúť o doklade",
  "documentQuestion.detail.document":
    "Platba čaká na rozhodnutie, či dostane daňový doklad. Do uzávierky sa započíta, keď o doklade rozhodnete.",
  "documentQuestion.detail.eet":
    "Platba čaká na rozhodnutie, či sa zaeviduje v EET.",
  "documentQuestion.detail.declined":
    "Platba daňový doklad nedostane. Dá sa vystaviť aj dodatočne.",
  "documentQuestion.nextTime.title.cash": "Nabudúce pri platbách v hotovosti:",
  "documentQuestion.nextTime.title.card": "Nabudúce pri platbách kartou:",
  "documentQuestion.nextTime.title.transfer": "Nabudúce pri platbách prevodom:",
  "documentQuestion.nextTime.title.bitcoin": "Nabudúce pri platbách bitcoinom:",
  "documentQuestion.nextTime.title.qerkoPayment":
    "Nabudúce pri platbách cez Qerko:",
  "documentQuestion.nextTime.description":
    "Uloží sa do Nastavení → Účtenky. Po zatvorení sa ďalšia platba opýta znova.",
  "documentQuestion.nextTime.ask": "Opýtať sa znova",
  "documentQuestion.nextTime.always": "Vždy",
  "documentQuestion.nextTime.never": "Nikdy",
  "documentQuestion.hint.withoutDocument": "Platba sa len zapíše.",
  "documentQuestion.hint.document": "Vystaví sa daňový doklad.",
  "documentQuestion.hint.withoutEet": "Doklad sa vystaví, do EET sa neposiela.",
  "documentQuestion.hint.withEet": "Doklad sa vystaví a zaeviduje v EET.",
  "documentQuestion.nextTime.hint.ask": "Ďalšia platba sa opýta znova.",
  "documentQuestion.nextTime.hint.always":
    "Každá taká platba dostane túto odpoveď.",
  "documentQuestion.nextTime.hint.never": "Také platby doklad nedostanú.",
  "documentQuestion.accessAction": "Rozhodnúť o doklade platby",
  "paymentDetail.card.title": "Platba kartou",
  "paymentDetail.card.brand": "Karta",
  "paymentDetail.card.maskedPan": "Číslo karty",
  "paymentDetail.card.authCode": "Autorizačný kód",
  "paymentDetail.card.transactionId": "ID transakcie terminálu",
  "paymentDetail.card.terminalId": "Terminál (TID)",
  "paymentDetail.cashReceived": "Prijaté v hotovosti {amount}",
  "paymentDetail.taxDocument.afterReceipt.correctOutsideApp":
    "Vrátenie opravilo doklad o zaplatení nahradený daňovým dokladom. Daňový doklad opravte mimo aplikácie.",
  "paymentDetail.taxDocument.afterReceipt.issue": "Vystaviť daňový doklad",
  "paymentDetail.taxDocument.afterReceipt.notReplaceable":
    "Tento doklad už daňovým dokladom nahradiť nemožno.",
  "paymentDetail.taxDocument.afterReceipt.offer":
    "Odberateľovi, ktorý si o daňový doklad povie, ho k tejto platbe ešte vystavíte.",
  "paymentDetail.taxDocument.afterReceipt.issueOutsideApp":
    "Daňový doklad k tejto platbe aplikácia vystaviť nevie. Keď si oň odberateľ povie, vystavte ho mimo aplikácie.",
  "paymentDetail.taxDocument.broughtLess":
    "Platba priniesla menej, než žiadala, preto nemá doklad.",
  "paymentDetail.taxDocument.buyer.aresFilled":
    "Doplnené z ARES. Odberateľa skontrolujte.",
  "paymentDetail.taxDocument.buyer.aresReading": "Načítavam odberateľa z ARES…",
  "paymentDetail.taxDocument.buyer.aresUnknown":
    "ARES nepozná firmu s týmto IČO. Odberateľa vyplňte sami.",
  "paymentDetail.taxDocument.buyer.aresUnreachable":
    "ARES sa nepodarilo načítať. Odberateľa vyplňte sami.",
  "paymentDetail.taxDocument.buyer.vatNumber": "DIČ (nepovinné)",
  "paymentDetail.taxDocument.buyer.registrationNumber": "IČO (nepovinné)",
  "paymentDetail.taxDocument.buyer.registrationNumberDescription":
    "Odberateľ sa doplní z ARES a IČO sa vytlačí na doklad.",
  "paymentDetail.taxDocument.buyer.registrationNumberInvalid":
    "Toto nie je platné IČO. Opravte ho alebo ho vymažte.",
  "paymentDetail.taxDocument.buyer.name": "Obchodné meno alebo meno",
  "paymentDetail.taxDocument.buyer.save": "Uložiť odberateľa",
  "paymentDetail.taxDocument.buyer.address": "Sídlo",
  "paymentDetail.taxDocument.buyer.title": "Odberateľ",
  "paymentDetail.taxDocument.cancel": "Zrušiť tento doklad",
  "paymentDetail.taxDocument.twoNotCancellable":
    "Táto platba má dva doklady. Oba platia tak, ako boli vystavené, a ani jeden tu nemožno zrušiť. Nadbytočný opravte mimo aplikácie.",
  "paymentDetail.taxDocument.surplusCorrection":
    "Opravný doklad {number} je nadbytočný: opravuje vrátenie alebo zrušenie druhýkrát, alebo viac, než jeho doklad uvádzal. Opravte ho mimo aplikácie.",
  "paymentDetail.taxDocument.cancelConfirm.title": "Zrušiť tento doklad?",
  "paymentDetail.taxDocument.cancelConfirm.description":
    "Doklad {number} dostane opravný doklad na celú sumu, vystavený na tomto zariadení. Doklad sám zostane, ako bol vystavený.",
  "paymentDetail.taxDocument.cancelConfirm.confirm": "Zrušiť doklad",
  "paymentDetail.taxDocument.cancelConfirm.cancel": "Ponechať",
  "paymentDetail.taxDocument.chooseRates": "Vybrať sadzbu DPH",
  "paymentDetail.taxDocument.digitalReceipt": "Digitálna účtenka",
  "paymentDetail.taxDocument.digitalReceipt.toPhone": "Účtenka do mobilu",
  "paymentDetail.taxDocument.digitalReceipt.sending": "Odosielam…",
  "paymentDetail.taxDocument.digitalReceipt.scan":
    "Naskenujte fotoaparátom telefónu",
  "paymentDetail.taxDocument.digitalReceipt.notPublished":
    "Účtenku sa nepodarilo odoslať. Skúste to znova alebo ju vytlačte.",
  "paymentDetail.taxDocument.digitalReceipt.retry": "Skúsiť znova",
  "paymentDetail.taxDocument.digitalReceipt.copyLink": "Kopírovať odkaz",
  "paymentDetail.taxDocument.digitalReceipt.linkCopied": "Odkaz skopírovaný.",
  "paymentDetail.taxDocument.digitalReceipt.linkCopyFailed":
    "Odkaz sa nepodarilo skopírovať.",
  "paymentDetail.taxDocument.dueWithin15Days":
    "Daňový doklad treba vystaviť do 15 dní od platby.",
  "paymentDetail.taxDocument.inputFromNewerApp":
    "Tento doklad bol rozpracovaný v novšej verzii {appNameGen}. Aktualizujte aplikáciu, aby ste ho mohli zmeniť.",
  "paymentDetail.taxDocument.issueHere": "Vystaviť tu",
  "paymentDetail.taxDocument.issuedBy.device":
    "Doklad k tejto platbe vystaví zariadenie {device}.",
  "paymentDetail.taxDocument.issuedBy.noDevice":
    "Doklad k tejto platbe žiadne zariadenie samo nevystaví. Vystavte ho tu, keď to aplikácia ponúkne.",
  "paymentDetail.taxDocument.issuedBy.otherDevice":
    "Doklad k tejto platbe vystaví iné zariadenie.",
  "paymentDetail.taxDocument.issuedBy.thisDevice":
    "Doklad vystaví toto zariadenie.",
  "paymentDetail.taxDocument.items.amount": "Suma z položky {name}",
  "paymentDetail.taxDocument.items.confirm.cancel": "Späť",
  "paymentDetail.taxDocument.items.confirm.confirm": "Uložiť ich",
  "paymentDetail.taxDocument.items.confirm.description":
    "Doklad ich uvedie za {amount}. Keď bude vystavený, už sa nebudú dať zmeniť.",
  "paymentDetail.taxDocument.items.confirm.title": "Uložiť tieto položky?",
  "paymentDetail.taxDocument.items.doNotAddUp":
    "Položky už nedávajú dokopy to, čo platba zaplatila. Vyberte ich znova.",
  "paymentDetail.taxDocument.items.leftAmount":
    "{name}: zostáva {amount} z {whole}",
  "paymentDetail.taxDocument.items.leftPieces":
    "{name}: zostáva {quantity}, {amount}",
  "paymentDetail.taxDocument.items.moreThanLeft": "{name}: viac, než zostáva",
  "paymentDetail.taxDocument.items.namedTooMuch":
    "Určené o {amount} viac, než platba zaplatila",
  "paymentDetail.taxDocument.items.noneToName":
    "Doklad tejto platby už na svoje položky nečaká.",
  "paymentDetail.taxDocument.items.paidByAnotherPayment":
    "Časť týchto položiek medzitým zaplatila iná platba účtu. Vyberte ich znova.",
  "paymentDetail.taxDocument.items.notAChoice":
    "{name}: zadajte množstvo alebo sumu",
  "paymentDetail.taxDocument.items.pieces": "Množstvo položky {name}",
  "paymentDetail.taxDocument.items.save": "Uložiť položky",
  "paymentDetail.taxDocument.items.stillToName": "Zostáva určiť: {amount}",
  "paymentDetail.taxDocument.items.title": "Určte, čo zaplatilo {amount}",
  "paymentDetail.taxDocument.moneyAfter":
    "Po vystavení dokladu prišlo {amount} a doklad k nim nie je.",
  "paymentDetail.taxDocument.notCancellable":
    "Tento doklad už nemožno zrušiť: platba nemá dva doklady alebo ho opravilo vrátenie.",
  "paymentDetail.taxDocument.notIssuedBy.device":
    "Zariadenie {device} doklad k tejto platbe nevystavilo.",
  "paymentDetail.taxDocument.notIssuedBy.noDevice":
    "Doklad k tejto platbe nevystavilo žiadne zariadenie.",
  "paymentDetail.taxDocument.notIssuedBy.otherDevice":
    "Iné zariadenie doklad k tejto platbe nevystavilo.",
  "paymentDetail.taxDocument.notIssuedBy.thisDevice":
    "Toto zariadenie doklad nevystavilo.",
  "paymentDetail.taxDocument.outsideApp":
    "Aplikácia tento doklad vystaviť nevie. Vystavte ho mimo aplikácie.",
  "paymentDetail.taxDocument.outsideAppUnder":
    "Aplikácia tento doklad vystaviť nevie. Vystavte ho mimo aplikácie pod číslom {number}, ktoré hlási EET.",
  "paymentDetail.taxDocument.eetNumberMismatch":
    "EET má tržbu tejto platby pod číslom {saleNumber}, ale jej doklad má číslo {number}, preto doklad neuvádza POK tejto tržby. Vyriešte to mimo aplikácie.",
  "paymentDetail.taxDocument.print": "Vytlačiť",
  "paymentDetail.taxDocument.printReceipt": "Tlač účtenky",
  "paymentDetail.taxDocument.printFailed":
    "Doklad sa nevytlačil. Skontrolujte tlačiareň v Nastaveniach.",
  "paymentDetail.taxDocument.printInBrowser": "Vytlačiť alebo uložiť PDF",
  "paymentDetail.taxDocument.printSent": "Odoslané na tlačiareň.",
  "paymentDetail.taxDocument.rateOfLine":
    "Položka {name} sa predala bez sadzby DPH. Vyberte sadzbu, s ktorou ju doklad uvedie.",
  "paymentDetail.taxDocument.replacedBy":
    "Nahradený daňovým dokladom {number}.",
  "paymentDetail.taxDocument.shareFailed": "Doklad sa nepodarilo zdieľať.",
  "paymentDetail.taxDocument.sharePdf": "Zdieľať ako PDF",
  "paymentDetail.taxDocument.sendingToEet": "Odosielam do EET…",
  "paymentDetail.taxDocument.title": "Doklad",
  "paymentDetail.taxDocument.two":
    "Táto platba má dva doklady. Oba platia tak, ako boli vystavené. Nadbytočný zrušte.",
  "paymentDetail.taxDocument.unreadable":
    "Doklad k tejto platbe táto verzia aplikácie nevie prečítať. Aktualizujte aplikáciu.",
  "paymentDetail.taxDocument.wait.buyer":
    "Doklad čaká: nad 10 000 Kč potrebuje údaje o odberateľovi.",
  "paymentDetail.taxDocument.wait.identity":
    "Doklad čaká na údaje o podnikateľovi: {values}.",
  "paymentDetail.taxDocument.wait.items":
    "Doklad čaká: treba určiť položky, ktoré táto platba zaplatila.",
  "paymentDetail.taxDocument.wait.lineWithoutRate":
    "Doklad čaká: chýba sadzba DPH pri {lines}.",
  "paymentDetail.taxDocument.withoutBuyer.issue": "Vystaviť bez odberateľa",
  "paymentDetail.taxDocument.withoutBuyer.warning":
    "Bez odberateľa dostane hosť doklad o zaplatení, ktorý nie je daňovým dokladom. Daňový doklad na odberateľa môžete vystaviť aj neskôr.",
  "paymentDetail.eet.amount": "Odoslaná suma",
  "paymentDetail.eet.cashRegister": "Označenie pokladnice",
  "paymentDetail.eet.eic": "EIČ",
  "paymentDetail.eet.errorCode": "Chyba EET {code}: {message}",
  "paymentDetail.eet.establishment": "Evidenčná jednotka",
  "paymentDetail.eet.extra.description":
    "Peniaze, ktoré prišli po prvom zaplatení alebo nad sumu platby, sú v EET ako samostatná tržba a ich vrátenie stornuje len ju.",
  "paymentDetail.eet.extra.title": "Dodatočná platba v EET {amount}",
  "paymentDetail.eet.lastError": "Posledná chyba",
  "paymentDetail.eet.overdue": "Nepotvrdené do 48 hodín od tržby.",
  "paymentDetail.eet.pok": "POK",
  "paymentDetail.eet.receivedAt": "Prijaté do EET",
  "paymentDetail.eet.retry": "Odoslať do EET znova",
  "paymentDetail.eet.retry.alreadyConfirmed": "EET už túto tržbu potvrdila.",
  "paymentDetail.eet.retry.busy": "Tržba sa práve odosiela.",
  "paymentDetail.eet.waitingForDevice":
    "Do {time} ju odošle len zariadenie, ktoré platbu prijalo.",
  "paymentDetail.eet.retry.confirmed": "EET tržbu potvrdila.",
  "paymentDetail.eet.retry.failed": "Tržbu sa nepodarilo odoslať.",
  "paymentDetail.eet.retry.noCertificate":
    "Najprv v nastaveniach EET importujte certifikát pokladnice.",
  "paymentDetail.eet.retry.pending":
    "EET neodpovedala. Tržba sa odošle znova automaticky.",
  "paymentDetail.eet.retry.rejected": "EET tržbu znova odmietla.",
  "paymentDetail.eet.retry.unsupported":
    "Túto tržbu nie je možné do EET odoslať.",
  "paymentDetail.eet.reversal.retry.confirmed": "EET storno potvrdila.",
  "paymentDetail.eet.reversal.retry.rejected": "EET storno znova odmietla.",
  "paymentDetail.eet.reversal.title": "Storno v EET {amount}",
  "paymentDetail.eet.reversal.unsupported.disabled":
    "Pri vrátení bola EET vypnutá, storno sa preto neodošle.",
  "paymentDetail.eet.reversal.unsupported.environment":
    "EET teraz beží v inom prostredí než tržba, storno sa preto neodošle.",
  "paymentDetail.eet.reversal.unsupported.taxpayer":
    "EET teraz eviduje za iného platiteľa než tržbu, storno sa preto neodošle.",
  "paymentDetail.eet.reversal.waiting": "Čaká, kým EET potvrdí pôvodnú tržbu.",
  "paymentDetail.eet.reversal.waitingForDevice":
    "Do {time} ho odošle len zariadenie, ktoré vrátenie zaznamenalo.",
  "paymentDetail.eet.saleAt": "Dátum a čas tržby",
  "paymentDetail.eet.sequenceNumber": "Poradové číslo",
  "paymentDetail.eet.test":
    "Odoslané len do testovacieho prostredia EET. U finančnej správy sa neeviduje.",
  "paymentDetail.eet.title": "EET",
  "paymentDetail.eet.transactionId": "ID transakcie EET",
  "paymentDetail.eet.unsupported":
    "EET prijíma len tržby v českých korunách, preto táto tržba nebola odoslaná.",
  "paymentDetail.eet.unsupported.beforeProductionStart":
    "Predaj prebehol pred začiatkom evidencie do produkcie EET, preto sa neodosiela.",
  "paymentDetail.eet.warning": "Varovanie EET {code}",
  "paymentDetail.eetLog.extra": "Doplatok {amount}",
  "paymentDetail.eetLog.reversal": "Storno {amount}",
  "paymentDetail.eetLog.sale": "Tržba {amount}",
  "paymentDetail.eetLog.showAll": "Zobraziť všetko ({count})",
  "paymentDetail.eetLog.title": "Komunikácia s EET",
  "paymentDetail.number": "Platba č. {number}",
  "paymentDetail.refunds.action": "Vrátiť peniaze",
  "paymentDetail.refunds.method.cashRegister": "Z pokladne",
  "paymentDetail.refunds.method.outside": "Mimo {appNameGen}",
  "paymentDetail.refunds.method.qerkoPayment": "V Qerku",
  "refund.qerkoPayment.done": "Qerko platbu vrátilo.",
  "refund.qerkoPayment.error.notAvailable":
    "Túto platbu nejde vrátiť v Qerku: nebola v ňom zaplatená, alebo je už časť vrátená.",
  "refund.qerkoPayment.error.notCancelled":
    "Qerko platbu nevrátilo. Skúste to neskôr.",
  "refund.qerkoPayment.error.unreachable":
    "Qerko nie je dostupné. Skontrolujte pripojenie a skúste to znova.",
  "paymentDetail.refunds.method.qerkoTerminal": "Na kartu",
  "paymentDetail.refunds.method.cardSwitchio": "Na kartu",
  "paymentDetail.refunds.title": "Vrátenia",
  "paymentDetail.refunds.tip": "Prepitné",
  "paymentDetail.tipIncluded": "Z toho prepitné {amount}",
  "paymentDetail.canceledAtValue": "Zrušené {date}",
  "paymentDetail.expiresAt": "Vyprší o {time}",
  "paymentDetail.technical": "Technické údaje",
  "paymentDetail.id": "ID platby",
  "paymentDetail.reconciliation.id": "ID spárovania",
  "paymentDetail.copy": "Kopírovať {label}",
  "paymentDetail.copied": "Skopírované.",
  "paymentDetail.copyError": "Nepodarilo sa skopírovať.",
  "paymentDetail.bill.noTable": "Bez stola",
  "paymentDetail.bill.open": "Otvoriť účet",
  "paymentDetail.backToPayment": "Späť na platbu",
  "paymentDetail.bill.coverage.changesTitle": "Zmeny od vzniku platby",
  "paymentDetail.bill.coverage.delta.overpaid":
    "Zaplatené o {amount} viac, než účet stojí",
  "paymentDetail.bill.coverage.delta.underpaid": "Ešte chýba {amount}",
  "paymentDetail.bill.coverage.expectedAmount": "Očakávané",
  "paymentDetail.bill.coverage.overpaid.fact":
    "Tento účet bol zaplatený za viac, než aktuálne stojí.",
  "paymentDetail.bill.coverage.overpaid.factWithReason":
    "Tento účet bol zaplatený za viac, než aktuálne stojí. {reason}",
  "paymentDetail.bill.coverage.overpaid.title": "Preplatené",
  "paymentDetail.bill.coverage.paidAmount": "Zaplatené",
  "paymentDetail.bill.coverage.reason.billLinesChanged":
    "Pravdepodobne iné zariadenie zmenilo položky účtu, zatiaľ čo táto platba už prebiehala.",
  "paymentDetail.bill.coverage.reason.multiplePayments":
    "Tento účet zahŕňa viac než jednu platbu — pozrite sa na tie ostatné nižšie.",
  "paymentDetail.bill.coverage.underpaid.fact":
    "Tento účet zatiaľ nie je plne pokrytý potvrdenými platbami.",
  "paymentDetail.bill.coverage.underpaid.factWithReason":
    "Tento účet zatiaľ nie je plne pokrytý potvrdenými platbami. {reason}",
  "paymentDetail.bill.coverage.underpaid.title": "Nie je doplatené",
  "paymentDetail.bill.empty": "Tento účet nemá žiadne položky.",
  "paymentDetail.bill.table": "Stôl",
  "paymentDetail.bill.title": "Účet",
  "paymentDetail.bill.total": "Spolu",
  "paymentDetail.collision.description":
    "Táto platba bola zrušená, ale existuje k nej nárok na úhradu — peniaze sa stále počítajú do účtu. Vyriešte kolíziu nižšie.",
  "paymentDetail.collision.markPaid": "Označiť ako zaplatené",
  "paymentDetail.collision.markPaid.error":
    "Platbu sa nepodarilo označiť ako zaplatenú. Skúste to znova.",
  "paymentDetail.collision.refund": "Vrátiť platbu",
  "paymentDetail.collision.title": "Zrušené, ale peniaze dorazili",
  "paymentDetail.delete": "Zmazať platbu",
  "paymentDetail.delete.confirm.title": "Zmazať platbu?",
  "paymentDetail.delete.confirm.description":
    "Platba zmizne z aktivity. Ak ju zákazník napriek tomu zaplatí, peniaze sa k nej nespárujú.",
  "paymentDetail.delete.confirm.confirm": "Zmazať",
  "paymentDetail.delete.confirm.cancel": "Ponechať",
  "paymentDetail.delete.error.generic": "Platbu sa nepodarilo zmazať.",
  "paymentDetail.delete.error.notDeletable":
    "Na platbu už dorazili peniaze, preto ju nie je možné zmazať.",
  "paymentDetail.delete.error.attemptOpen":
    "Platba možno ešte prebieha alebo nie je známy jej výsledok, preto ju nie je možné zmazať.",
  "paymentDetail.deviceId": "Zariadenie",
  "paymentDetail.emptyValue": "—",
  "paymentDetail.excessCollision.acknowledge": "Označiť ako vyriešené",
  "paymentDetail.excessCollision.acknowledge.error":
    "Kolíziu sa nepodarilo označiť ako vyriešenú. Skúste to znova.",
  "paymentDetail.excessCollision.description":
    "Táto platba bola vysporiadaná viackrát — pravdepodobne dve offline zariadenia nezávisle potvrdili iný spôsob úhrady. Vyriešte kolíziu nižšie.",
  "paymentDetail.excessCollision.title": "Zaplatené viackrát",
  "paymentDetail.invalidId": "Neplatné ID platby.",
  "paymentDetail.notFound": "Platba sa nenašla.",
  "paymentDetail.paymentMethod.card": "Platobnou kartou",
  "paymentDetail.qerkoAttempts.title": "V Qerku",
  "paymentDetail.qerkoAttempts.state.started": "Začatá",
  "paymentDetail.qerkoAttempts.state.processing": "Potvrdzuje sa",
  "paymentDetail.qerkoAttempts.state.paid": "Zaplatené",
  "paymentDetail.qerkoAttempts.state.failed": "Neprešla",
  "paymentDetail.qerkoProvider.card": "kartou",
  "paymentDetail.qerkoProvider.mealTicket": "stravenkou",
  "paymentDetail.qerkoProvider.voucher": "poukážkou",
  "paymentDetail.qerkoProvider.bankTransfer": "prevodom",
  "paymentDetail.qerkoProvider.invoice": "na faktúru",
  "paymentDetail.paymentMethod.qerkoPayment": "Qerko",
  "paymentDetail.paymentMethod.qerkoTerminal": "Platobnou kartou (terminál)",
  "paymentDetail.paymentMethod.qerkoTerminalTid":
    "Platobnou kartou (terminál {tid})",
  "paymentDetail.paymentMethod.cashu": "Cashu",
  "paymentDetail.paymentMethod.cash": "Hotovosť",
  "paymentDetail.paymentMethod.iban": "IBAN",
  "paymentDetail.paymentMethod.onchain": "On-chain",
  "paymentDetail.paymentMethod.spark": "Lightning",
  "paymentDetail.reconciliation.source.auto": "Automaticky",
  "paymentDetail.reconciliation.source.manual": "Ručne",
  "paymentDetail.reconciliations": "Spárovania",
  "paymentDetail.reconciliations.empty":
    "S touto platbou zatiaľ nie je spárovaná žiadna transakcia.",
  "paymentDetail.tipAmount": "Prepitné",
  "paymentDetail.title": "Detail platby",
  "paymentDetail.transaction.account": "Účet",
  "paymentDetail.transaction.amount": "Suma transakcie",
  "paymentDetail.transaction.bankReference": "Referencia banky",
  "paymentDetail.transaction.id": "Transakcia",
  "paymentDetail.transaction.note": "Poznámka",
  "paymentDetail.transaction.occurredAt": "Prebehlo",
  "paymentDetail.transaction.paymentHash": "Payment hash",
  "paymentDetail.transaction.recordedAt": "Zaznamenané",
  "paymentDetail.transaction.source": "Zdroj transakcie",
  "paymentDetail.transaction.sparkTransferId": "Spark transfer",
  "paymentDetail.transaction.variableSymbol": "Variabilný symbol",
  "paymentDetail.updatedAt": "Upravené",
  "paymentHistory.billOverpaid": "Účet preplatený",
  "paymentHistory.billUnderpaid": "Účet nedoplatený",
  "paymentHistory.documentNotIssued": "Doklad nevystavený",
  "paymentHistory.documentWaits": "Doklad čaká",
  "paymentHistory.documentUndecided": "Čaká na rozhodnutie o doklade",
  "paymentHistory.filter.all": "Všetky",
  "paymentHistory.filter.undecided": "Čaká na doklad · {count}",
  "paymentHistory.surplusCorrection": "Nadbytočná oprava",
  "paymentHistory.twoDocuments": "Dva doklady",
  "paymentHistory.empty.description":
    "Vytvorené platobné žiadosti sa zobrazia tu.",
  "paymentHistory.empty.title": "Zatiaľ žiadne platby",
  "paymentHistory.payment": "Platba",
  "paymentHistory.paymentNumber": "Platba č. {number}",
  "paymentHistory.tip": "vr. prepitného {amount}",
  "paymentHistory.title": "História platieb",
  "paymentTip.continue": "Pokračovať k platbe",
  "paymentTip.creating": "Vytváram platbu...",
  "paymentTip.custom.actionDescription": "Zadať sumu",
  "paymentTip.custom.label": "Vlastné prepitné",
  "paymentTip.custom.orderTotal": "Cena objednávky {amount}",
  "paymentTip.fixedAmounts": "Prepitné pevnou sumou",
  "paymentTip.invalidLink": "Neplatný odkaz na prepitné.",
  "paymentTip.none": "Bez prepitného",
  "paymentTip.orderTotal": "Cena objednávky",
  "paymentTip.percentages": "Prepitné v percentách",
  "paymentTip.title": "Chcete pridať prepitné?",
  "paymentTip.staff.title": "Zákazník platí celkom",
  "paymentTip.staff.tip": "Prepitné +{amount} · {share}",
  "paymentTip.staff.belowOrder": "Menej ako účet",
  "paymentTip.staff.roundedTotals": "Zaokrúhlené sumy",
  "paymentTip.staff.charge": "Účtovať {amount}",
  "paymentTip.staff.chargeNoTip": "Bez prepitného · {amount}",
  "paymentTip.staff.atLeast": "Zadajte aspoň {amount}",
  "paymentTip.staff.confirm.title": "Účtovať {amount}?",
  "paymentTip.staff.confirm.description": "Prepitné {tip} je {share} účtu.",
  "paymentTip.staff.confirm.confirm": "Účtovať {amount}",
  "paymentTip.staff.confirm.cancel": "Opraviť sumu",
  "paymentWait.back": "Späť na terminál",
  "paymentWait.boltCard.awaitingSettlement":
    "Karta prijatá, čakám na platbu...",
  "paymentWait.boltCard.disabled":
    "NFC je vypnuté. Zapnite ho, aby ste mohli prijímať Bolt Card.",
  "paymentWait.boltCard.enable": "Zapnúť NFC",
  "paymentWait.boltCard.error.amountOutOfRange":
    "Suma je mimo limitu tejto karty.",
  "paymentWait.boltCard.error.generic":
    "Platba kartou zlyhala. Priložte ju znova.",
  "paymentWait.boltCard.error.network":
    "Nepodarilo sa spojiť so službou karty. Skontrolujte pripojenie a priložte kartu znova.",
  "paymentWait.boltCard.error.notPayable":
    "Túto platbu už nie je možné zaplatiť.",
  "paymentWait.boltCard.error.rejected": "Karta bola odmietnutá: {reason}",
  "paymentWait.boltCard.error.timeout":
    "Karta platbu včas nedokončila. Priložte ju znova alebo zvoľte inú metódu.",
  "paymentWait.boltCard.error.unsupportedCard": "Táto karta nie je Bolt Card.",
  "paymentWait.boltCard.processing": "Čítam kartu...",
  "paymentWait.boltCard.ready": "Alebo priložte Bolt Card",
  "paymentWait.cancel": "Zrušiť platbu",
  "paymentWait.cancelError": "Platbu sa nepodarilo zrušiť.",
  "paymentWait.cancelUnresolved.cancel": "Späť",
  "paymentWait.cancelUnresolved.confirm": "Zrušiť platbu",
  "paymentWait.cancelUnresolved.description":
    "Výsledok posledného pokusu o platbu kartou ({transactionId}) nie je známy a karta už mohla byť stiahnutá. Platbu zrušte, až keď na termináli overíte, že platba neprebehla.",
  "paymentWait.cancelUnresolved.title": "Zrušiť platbu?",
  "paymentWait.canceled": "Táto platba bola zrušená.",
  "paymentWait.cardPaid.action": "Zaplatiť platobnou kartou",
  "paymentWait.cardPaid.check": "Opýtať sa SwitchioPay",
  "paymentWait.cardPaid.check.paid":
    "SwitchioPay potvrdil platbu kartou, ktorej výsledok nebol známy.",
  "paymentWait.cardPaid.check.unresolved":
    "SwitchioPay platbu nepotvrdil. Predtým, než to skúsite znova, skontrolujte transakciu v SwitchioPay.",
  "paymentWait.cardPaid.check.otherDevice":
    "Opýtať sa SwitchioPay môže len zariadenie, ktoré platbu spustilo.",
  "paymentWait.cardPaid.error.busy":
    "SwitchioPay je zaneprázdnený. Nič sa nestiahlo, skúste to o chvíľu znova.",
  "paymentWait.cardPaid.error.declined": "Platba platobnou kartou neprebehla.",
  "paymentWait.cardPaid.error.generic":
    "Platbu platobnou kartou nie je možné vykonať.",
  "paymentWait.cardPaid.error.demo":
    "V demo účte nemožno prijať skutočnú platbu kartou.",
  "paymentWait.cardPaid.error.unavailable":
    "Aplikácia terminálu SwitchioPay nie je na tomto zariadení dostupná.",
  "paymentWait.cardPaid.error.unreadable":
    "Terminál nevrátil čitateľný výsledok. Predtým, než to skúsite znova, skontrolujte transakciu v SwitchioPay.",
  "paymentWait.cardPaid.error.notPayable":
    "Túto platbu už nie je možné zaplatiť kartou.",
  "paymentWait.cardPaid.pending": "Čakám na terminál...",
  "paymentWait.cardPaid.prompt": "Prijmite platbu platobnou kartou",
  "paymentWait.cardPaid.unavailable":
    "K tejto platbe nie je pripojený platobný terminál.",
  "paymentWait.cardPaid.restored.paid":
    "Platba kartou bola po reštarte aplikácie zaznamenaná.",
  "paymentWait.cardPaid.restored.unresolved":
    "Výsledok platby kartou z obdobia pred reštartom aplikácie sa nepodarilo spracovať. Skontrolujte transakciu v SwitchioPay.",
  "paymentWait.cardPaid.retryUnresolved.cancel": "Späť",
  "paymentWait.cardPaid.retryUnresolved.confirm": "Strhnúť znova",
  "paymentWait.cardPaid.retryUnresolved.description":
    "Výsledok posledného pokusu ({transactionId}) nie je známy a karta už mohla byť stiahnutá. Strhnite znova, až keď v SwitchioPay overíte, že platba neprebehla.",
  "paymentWait.cardPaid.retryUnresolved.title": "Strhnúť kartu znova?",
  "paymentWait.cardPaid.unresolved":
    "Výsledok posledného pokusu ({transactionId}) nie je známy. Predtým, než to skúsite znova, skontrolujte transakciu v SwitchioPay.",
  "paymentWait.cardManual.action": "Platba kartou prebehla",
  "paymentWait.cardManual.pending": "Ukladám...",
  "paymentWait.cardManual.confirm.title": "Prebehla platba platobnou kartou?",
  "paymentWait.cardManual.confirm.description":
    "Potvrďte len vtedy, keď terminál platbu schválil. Platba sa uloží ako zaplatená platobnou kartou.",
  "paymentWait.cardManual.confirm.confirm": "Áno, prebehla",
  "paymentWait.cardManual.confirm.cancel": "Späť",
  "paymentWait.cardManual.error.generic":
    "Platbu sa nepodarilo označiť ako zaplatenú.",
  "paymentWait.cardManual.error.disabled":
    "Ručné potvrdenie platby platobnou kartou je vypnuté.",
  "paymentWait.cardManual.error.canceled": "Platba bola zrušená.",
  "paymentWait.cashPaid.action": "Označiť ako zaplatené",
  "paymentWait.cashPaid.difference": "Rozdiel oproti útrate: {amount}",
  "paymentWait.cashPaid.error": "Platbu sa nepodarilo označiť ako zaplatenú.",
  "paymentWait.cashPaid.notPayable":
    "Túto platbu nie je možné zaplatiť v hotovosti: po zaokrúhlení pre hotovosť vychádza na nulu.",
  "paymentWait.cashPaid.pending": "Označujem ako zaplatené...",
  "paymentWait.cashPaid.prompt": "Prijmite hotovostnú platbu",
  "paymentWait.cashPaid.received": "Prijatá hotovosť",
  "paymentWait.cashPaid.receivedTooLow": "Zadajte aspoň {amount}.",
  "paymentWait.cashPaid.unavailable":
    "K tejto platbe nie je pripojená pokladnica.",
  "paymentWait.copyQr": "Skopírovať obsah QR kódu",
  "paymentWait.detail": "Detail platby",
  "paymentWait.eetSandbox": "Odoslané len do testovacieho prostredia EET.",
  "paymentWait.change.title": "Vrátiť zákazníkovi",
  "paymentWait.change.received": "Prijaté {amount}",
  "paymentWait.spend": "Útrata",
  "paymentWait.eetConfirmed": "EET",
  "paymentWait.eetWaiting": "EET čaká",
  "paymentWait.eetWaitingNote":
    "EET zatiaľ nepotvrdila. Účtenku môžete odovzdať, stav nájdete v detaile platby.",
  "paymentWait.ibanDetails.more": "Viac informácií",
  "paymentWait.ibanDetails.title": "Platobné údaje",
  "paymentWait.bankWatch.waiting": "Čakám na platbu…",
  "paymentWait.ibanDetails.account.label": "Účet",
  "paymentWait.ibanDetails.recipient.label": "Príjemca",
  "paymentWait.ibanDetails.hide": "Skryť bankové údaje",
  "paymentWait.ibanDetails.iban.copied": "IBAN skopírovaný.",
  "paymentWait.ibanDetails.iban.copy": "Kopírovať IBAN",
  "paymentWait.ibanDetails.iban.copyError": "IBAN sa nepodarilo skopírovať.",
  "paymentWait.ibanDetails.iban.label": "IBAN",
  "paymentWait.ibanDetails.show": "Zobraziť bankové údaje",
  "paymentWait.ibanDetails.variableSymbol.copied":
    "Variabilný symbol skopírovaný.",
  "paymentWait.ibanDetails.variableSymbol.copy": "Kopírovať variabilný symbol",
  "paymentWait.ibanDetails.variableSymbol.copyError":
    "Variabilný symbol sa nepodarilo skopírovať.",
  "paymentWait.ibanDetails.variableSymbol.label": "Variabilný symbol",
  "paymentWait.ibanPaid.action": "Prijal som prevod",
  "paymentWait.ibanPaid.error": "Prevod sa nepodarilo potvrdiť.",
  "paymentWait.ibanPaid.pending": "Potvrdzujem...",
  "paymentWait.invalidId": "Neplatné ID platby.",
  "paymentWait.method.cashu": "Cashu",
  "paymentWait.method.qerkoPayment": "Qerko",
  "paymentWait.preparing.qerkoPayment": "Pripravujem platbu cez Qerko…",
  "paymentWait.qerkoPayment.scan": "Zákazník naskenuje kód v aplikácii Qerko.",
  "paymentWait.qerkoPayment.tipChosenInQerko":
    "Prepitné vyberá zákazník v Qerku a nahradí to zadané tu.",
  "paymentWait.qerkoPayment.started": "Zákazník platí v Qerku…",
  "paymentWait.qerkoPayment.processing": "Qerko potvrdzuje platbu…",
  "paymentWait.qerkoPayment.failed":
    "Platba v Qerku neprešla. Zákazník to môže skúsiť znova.",
  "paymentWait.qerkoPayment.noDevice":
    "Žiadne zariadenie neprijíma platby cez Qerko. Zvoľte ho v nastaveniach.",
  "paymentWait.qerkoPayment.disconnected":
    "Toto zariadenie nie je pripojené ku Qerku, zákazníci zatiaľ nemôžu platiť.",
  "paymentWait.method.qerko": "Terminál",
  "paymentWait.preparing.cashu": "Pripravujem Cashu platbu...",
  "paymentWait.cashu.quoteExpired":
    "Faktúra mintu vypršala skôr, než bola zaplatená.",
  "paymentWait.cashu.arrival.receiving":
    "Prišiel token na {amount} sat z {mint}. Prijímam ho...",
  "paymentWait.cashu.arrival.withFee":
    "Prišiel token na {amount} sat z {mint}. Mint si nechá {fee} sat ako poplatok.",
  "paymentWait.cashu.arrival.waitingForMint":
    "Prišiel token na {amount} sat. Čakám, kým odpovie mint {mint}...",
  "paymentWait.cashu.arrival.untrustedMint":
    "Token na {amount} sat prišiel z {mint}, čo nie je predvolený mint. Nebol prijatý a túto platbu nezaplatí.",
  "paymentWait.cashu.failure.mintUnreachable":
    "Mint neodpovedal. Token skúsim znova.",
  "paymentWait.cashu.failure.mintRejected":
    "Mint token odmietol. Platba zostáva nezaplatená.",
  "paymentWait.cashu.failure.locked":
    "Token je zamknutý pre niekoho iného. Platba zostáva nezaplatená.",
  "paymentWait.cashu.failure.undecodable":
    "Token sa nepodarilo prečítať. Platba zostáva nezaplatená.",
  "paymentWait.cashu.failure.alreadyKnown":
    "Peňaženka už tento token má. Platba zostáva nezaplatená.",
  "paymentWait.cashu.failure.fee":
    "Poplatok mintu by zobral celý token. Platba zostáva nezaplatená.",
  "paymentWait.cashu.failure.spent":
    "Token už bol minutý. Platba zostáva nezaplatená.",
  "paymentWait.cashu.newQuote": "Nová faktúra",
  "paymentWait.method.card": "Platobná karta",
  "paymentWait.method.cash": "Hotovosť",
  "paymentWait.method.iban": "Prevod",
  "paymentWait.method.lightning": "Bitcoin",
  "paymentWait.missingRequest": "Táto platba nemá žiadosť na skenovanie.",
  "paymentWait.notFound": "Platba sa nenašla.",
  "paymentWait.paid": "Platba prijatá",
  "paymentWait.pay": "Zaplatiť",
  "paymentWait.prepareError": "Túto platobnú metódu sa nepodarilo pripraviť.",
  "paymentWait.prepareRetry": "Skúsiť platobnú metódu znova",
  "paymentWait.preparing.card": "Pripravujem platbu platobnou kartou...",
  "paymentWait.preparing.cash": "Pripravujem hotovostnú platbu...",
  "paymentWait.preparing.iban": "Pripravujem bankovú QR platbu...",
  "paymentWait.preparing.qerko": "Pripravujem terminál…",
  "paymentWait.preparing.spark": "Pripravujem Lightning žiadosť...",
  "paymentWait.qerko.action": "Zaplatiť na termináli",
  "paymentWait.qerko.cancel": "Zrušiť na termináli",
  "paymentWait.qerko.cancel.notCancellable": "Platbu už nie je možné zrušiť.",
  "paymentWait.qerko.error.attemptRunning": "Na termináli už platba beží.",
  "paymentWait.qerko.error.generic":
    "Platbu sa nepodarilo uskutočniť. Skúste to znova.",
  "paymentWait.qerko.error.keyRejected":
    "Qerko už spárovanie neprijíma. Spárujte terminál znova v nastaveniach.",
  "paymentWait.qerko.error.keyRejected.link": "Otvoriť nastavenia Qerko",
  "paymentWait.qerko.error.notPaired": "Terminál Qerko nie je spárovaný.",
  "paymentWait.qerko.error.notPayable": "Túto platbu už nie je možné zaplatiť.",
  "paymentWait.qerko.error.unreachable":
    "Qerko sa nepodarilo zastihnúť. Skontrolujte pripojenie.",
  "paymentWait.qerko.failed.cancelled": "Platba bola zrušená na termináli.",
  "paymentWait.qerko.failed.declined": "Karta bola zamietnutá.",
  "paymentWait.qerko.failed.reversed": "Platba bola stornovaná.",
  "paymentWait.qerko.noTerminal": "Na tomto zariadení nie je vybraný terminál.",
  "paymentWait.qerko.noTerminal.link": "Vybrať terminál",
  "paymentWait.qerko.notStarted.busy":
    "Terminál je zaneprázdnený. Skúste to o chvíľu.",
  "paymentWait.qerko.notStarted.notActivated":
    "Terminál nie je v Qerku aktivovaný.",
  "paymentWait.qerko.notStarted.notConnected": "Terminál nie je pripojený.",
  "paymentWait.qerko.notStarted.timeout":
    "Terminál neodpovedal včas. Pred ďalším pokusom ho skontrolujte.",
  "paymentWait.qerko.notStarted.unknownTerminal":
    "Qerko tento terminál nepozná. Vyberte ho znova v nastaveniach.",
  "paymentWait.qerko.retry": "Zaplatiť na termináli znova",
  "paymentWait.qerko.retryUnresolved.cancel": "Zrušiť",
  "paymentWait.qerko.retryUnresolved.confirm":
    "Skontroloval(a) som, zaplatiť znova",
  "paymentWait.qerko.retryUnresolved.description":
    "Posledný pokus skončil s neznámym výsledkom a karta mohla byť stiahnutá. Skontrolovali ste terminál a Qerko?",
  "paymentWait.qerko.retryUnresolved.title": "Zaplatiť znova?",
  "paymentWait.qerko.step.authorizing": "Autorizujem platbu…",
  "paymentWait.qerko.step.connecting": "Pripájam sa k terminálu…",
  "paymentWait.qerko.step.finishing": "Dokončujem platbu…",
  "paymentWait.qerko.step.waitingForCard": "Čakám na kartu…",
  "paymentWait.qerko.step.waitingForCustomer": "Čakám na zákazníka…",
  "paymentWait.qerko.step.waitingForPin": "Zákazník zadáva PIN…",
  "paymentWait.qerko.unresolved":
    "Výsledok posledného pokusu nie je známy, karta teda mohla byť stiahnutá. Pred ďalším pokusom skontrolujte terminál a históriu platieb v Qerku.",
  "paymentWait.qrCopied": "Obsah QR kódu skopírovaný.",
  "paymentWait.qrCopyFailed": "Obsah QR kódu sa nepodarilo skopírovať.",
  "paymentWait.qrFormat.payBySquare1_0_0": "Pay by square 1.0 (Slovensko)",
  "paymentWait.qrFormat.payBySquare1_2_0": "Pay by square 1.2 (Slovensko)",
  "paymentWait.qrFormat.spayd": "SPAYD (Česko)",
  "paymentWait.qrFormatShort.payBySquare1_0_0": "SK 1.0",
  "paymentWait.qrFormatShort.payBySquare1_2_0": "SK 1.2",
  "paymentWait.qrFormatShort.spayd": "CZ",
  "paymentWait.scanOrTap": "Naskenujte a zaplaťte",
  "paymentWait.wakeLockUnsupported":
    "Tento prehliadač nevie automaticky udržať obrazovku zapnutú.",
  "refund.created": "Vrátenie je zaznamenané.",
  "refund.dialog.method.qerkoTerminal": "Späť na kartu cez terminál",
  "refund.dialog.method.qerkoTerminalTid": "Späť na kartu na terminále {tid}",
  "refund.dialog.method.cardSwitchio": "Späť na kartu cez SwitchioPay",
  "refund.outcome.reversal":
    "Terminál vezme platbu späť celú, karta nie je potrebná.",
  "refund.outcome.card": "Peniaze sa vrátia na kartu, ktorou zákazník platil.",
  "refund.outcome.qerkoPayment": "Qerko vráti zákazníkovi celú platbu.",
  "refund.outcome.cashRegister": "Vydajte zákazníkovi {amount} z pokladne.",
  "refund.outcome.cashRegisterRounded":
    "Vydajte zákazníkovi {amount} z pokladne, zaokrúhlené na celé koruny.",
  "refund.outcome.outside": "Vrátenie len zaznamenáme, peniaze vraciate inde.",
  "refund.page.title": "Vrátiť peniaze",
  "refund.page.empty": "Z tejto platby sa už nedá nič vrátiť.",
  "refund.page.choice.whole": "Celú platbu",
  "refund.page.choice.whole.tipIncluded": "vrátane prepitného {amount}",
  "refund.page.choice.part": "Časť",
  "refund.page.choice.part.left": "zostáva {amount}",
  "refund.page.choice.tip": "Len prepitné",
  "refund.page.amount.label": "Koľko",
  "refund.page.method.qerkoPayment": "Späť cez Qerko",
  "refund.page.qerko.done": "Peniaze sa vrátili na kartu.",
  "refund.page.switchio.waiting": "Dokončite vrátenie v SwitchioPay.",
  "refund.switchio.done": "Peniaze sa vrátili na kartu.",
  "refund.switchio.pending": "Vraciam na kartu cez SwitchioPay",
  "refund.switchio.pendingElsewhere":
    "Čaká sa na SwitchioPay na inom zariadení. Ak to zariadenie nie je k dispozícii, skontrolujte SwitchioPay a vrátenie zatvorte.",
  "refund.switchio.unresolved":
    "Výsledok vrátenia na kartu nie je známy, karta teda mohla byť vrátená. Pred ďalším vrátením skontrolujte SwitchioPay.",
  "refund.switchio.failed": "Terminál vrátenie na kartu zamietol.",
  "refund.switchio.check": "Zistiť stav v SwitchioPay",
  "refund.switchio.dismissPending.title": "Zatvoriť vrátenie?",
  "refund.switchio.dismissPending.description":
    "Druhé zariadenie ho môže ešte nahlásiť. Ak sa peniaze vrátili, vrátenie sa potom zapíše aj tak.",
  "refund.switchio.dismissPending.confirm": "Zatvoriť",
  "refund.switchio.dismissPending.cancel": "Späť",
  "refund.switchio.error.notAvailable":
    "Túto platbu nemožno vrátiť na kartu: terminál k nej nevydal identifikátor, ktorý vrátenie potrebuje.",
  "refund.switchio.error.running":
    "Iné vrátenie tejto platby na kartu ešte nie je vybavené.",
  "refund.switchio.error.notStarted":
    "SwitchioPay je zaneprázdnený alebo nie je pripravený. Nič sa nevrátilo, skúste to znova.",
  "refund.switchio.error.otherDevice":
    "Stav v SwitchioPay môže zistiť len zariadenie, ktoré vrátenie spustilo.",
  "refund.switchio.restored.unusable":
    "Výsledok vrátenia na kartu z doby pred reštartom aplikácie sa nepodarilo spracovať. Skontrolujte vrátenie v SwitchioPay.",
  "refund.switchio.reversalDeclined.title":
    "Terminál už platbu nemôže vziať späť",
  "refund.switchio.reversalDeclined.description":
    "Jeho dávka bola najskôr uzavretá. Peniaze sa však dajú vrátiť na kartu, ktorou zákazník platil. Vrátiť ich?",
  "refund.switchio.reversalDeclined.confirm": "Vrátiť na kartu",
  "refund.switchio.reversalDeclined.cancel": "Späť",
  "refund.qerko.dismiss": "Zavrieť",
  "refund.qerko.dismissUnresolved": "Skontroloval(a) som, zavrieť",
  "refund.qerko.error.notAvailable":
    "Táto platba nebola prijatá na termináli Qerko, takže ju nie je možné vrátiť na kartu.",
  "refund.qerko.error.running":
    "Ďalšie vrátenie tejto platby na kartu stále čaká na terminál.",
  "refund.qerko.error.terminalNotActivated":
    "Terminál, na ktorom platba prebehla, nie je v Qerku aktivovaný. Refund na kartu možno urobiť len na ňom, požiadajte preto podporu Qerko o jeho opätovnú aktiváciu.",
  "refund.qerko.error.terminalNotConnected":
    "Terminál, na ktorom platba prebehla, nie je pripojený. Refund na kartu možno urobiť len na ňom, pripojte ho a skúste to znova.",
  "refund.qerko.error.unknownTerminal":
    "Qerko terminál, na ktorom platba prebehla, nepozná. Refund na kartu možno urobiť len na ňom, kontaktujte preto podporu Qerko.",
  "refund.qerko.failed.cancelled":
    "Vrátenie na kartu bolo zrušené na termináli.",
  "refund.qerko.failed.declined": "Terminál vrátenie na kartu zamietol.",
  "refund.qerko.pending": "Vraciam na kartu",
  "refund.qerko.unresolved":
    "Výsledok vrátenia na kartu nie je známy, karta teda mohla byť vrátená. Pred ďalším vrátením skontrolujte terminál a Qerko.",
  "refund.tipCreated": "Prepitné vrátené.",
  "refund.error.tip": "Prepitné tejto platby je už vrátené.",
  "refund.dialog.tipHint": "Bez prepitného {amount}, to sa vracia zvlášť.",
  "refund.dialog.amount.invalid": "Zadajte sumu najviac {amount}.",
  "refund.dialog.amount.label": "Vrátená suma",
  "refund.dialog.confirm": "Vrátiť {amount}",
  "refund.dialog.confirmEmpty": "Vrátiť",
  "refund.dialog.items.available": "Najviac {quantity}",
  "refund.dialog.items.decrease": "Menej: {name}",
  "refund.dialog.items.increase": "Viac: {name}",
  "refund.dialog.method.cashRegister": "V hotovosti z pokladne",
  "refund.dialog.method.label": "Ako peniaze vraciate",
  "refund.dialog.method.outside":
    "Mimo {appNameGen}, napríklad na platobnom termináli",
  "refund.dialog.mode.amount": "Suma",
  "refund.dialog.mode.items": "Položky",
  "refund.dialog.mode.label": "Čo vraciate",
  "refund.error.amount": "Suma je vyššia, než koľko zostáva vrátiť.",
  "refund.error.cashRegister": "Pre túto menu tu nie je pokladňa.",
  "refund.error.items": "Tieto položky sa už nedajú vrátiť.",
  "refund.error.notPaid": "Vrátiť sa dá iba zaplatená platba.",
  "refund.state.full": "Vrátené {amount}",
  "refund.state.partial": "Čiastočne vrátené {amount}",
  "paymentDetail.paymentMethod.lightningAddress": "Lightning adresa",
  "paymentWait.method.lightningAddress": "Lightning",
  "paymentWait.preparing.lightningAddress": "Žiadam peňaženku o invoice...",
  "paymentWait.lightningAddress.unverified":
    "Peňaženka hlási invoice zaplatený, ale neposlala dôkaz platby. Než vydáte tovar, skontrolujte peňaženku.",
  "paymentWait.monetaWatch.watching": "Čakám na platbu z banky…",
  "paymentWait.monetaWatch.unreachable":
    "Banka neodpovedá. {appName} to skúša ďalej.",
  "paymentWait.monetaWatch.unauthorized":
    "Banka odmietla token MONETA, prevod sa automaticky nekontroluje.",
  "paymentWait.monetaWatch.openSettings": "Nastavenia MONETA",
  "paymentWait.monetaWatch.rateLimited":
    "Dnešné dopyty do banky sú vyčerpané. Potvrďte prevod ručne.",
  "paymentDetail.transaction.preimage": "Dôkaz platby (preimage)",
  "paymentDetail.facts.cashReceived": "prijaté {amount}",
  "paymentDetail.facts.cashChange": "vrátené {amount}",
  "paymentDetail.facts.variableSymbol": "VS {symbol}",
  "paymentDetail.paidLines.billTitle": "Účet v čase platby",
  "paymentDetail.paidLines.soldTitle": "Predané",
  "paymentDetail.paidLines.thisPayment": "Zaplatené touto platbou",
  "paymentDetail.paidLines.title": "Čo táto platba zaplatila",
  "paymentDetail.paidLines.liveNote":
    "Aktuálne položky účtu: platba je staršia než záznam toho, čo zaplatila.",
  "paymentDetail.billProgress.summary":
    "Zaplatené {paid} z {total} · zostáva {remaining}",
  "paymentDetail.hero.today": "dnes {time}",
  "paymentDetail.hero.tipIncluded": "vrátane prepitného {amount}",
  "paymentDetail.hero.expires": "vyprší o {time}",
  "paymentDetail.hero.expiresIn": "o {minutes} min",
  "paymentDetail.hero.canceled": "zrušená {time}",
  "paymentDetail.menu.more": "Ďalšie akcie",
  "paymentDetail.menu.copyId": "Kopírovať ID",
  "paymentDetail.history.title": "Priebeh",
  "paymentDetail.history.created": "Platba vytvorená",
  "paymentDetail.history.canceled": "Zrušená",
  "paymentDetail.history.eetConfirmed": "EET potvrdené",
  "paymentDetail.history.technical.payment": "Platba",
  "paymentWait.method.bitcoin": "Bitcoin",
  "refundDetail.title": "Vrátenie",
  "refundDetail.notFound": "Vrátenie sa nenašlo.",
  "refundDetail.payment": "Platba",
  "refundDetail.what": "Čo",
  "refundDetail.what.goods": "Tovar",
  "refundDetail.device": "Zariadenie",
  "refundDetail.id": "ID vrátenia",
  "refundDetail.cash.title": "Hotovosť",
  "refundDetail.cash.handed": "Vydané z pokladne",
  "refundDetail.cash.rounding": "Zaokrúhlenie",
  "refundDetail.card.title": "Na kartu",
  "refundDetail.card.kind": "Spôsob",
  "refundDetail.card.kind.reversal": "Platba stornovaná na termináli",
  "refundDetail.card.kind.referralRefund": "Vrátené na kartu",
  "refundDetail.card.transactionId": "ID transakcie terminálu",
  "refundDetail.card.authCode": "Autorizačný kód",
  "refundDetail.card.sequenceNumber": "Poradové číslo",
  "refundDetail.card.terminalId": "Terminál (TID)",
  "refundDetail.qerko.title": "Cez Qerko",
  "refundDetail.qerko.description":
    "Platbu zrušilo Qerko a peniaze vrátilo zákazníkovi.",
  "refundDetail.correction.title": "Opravný doklad",
  "refundDetail.correction.offered":
    "Toto vrátenie bolo zaznamenané skôr, než aplikácia začala vystavovať opravné doklady. Ak ste doklad už neopravili mimo aplikácie, vystavte opravný doklad tu.",
  "refundDetail.correction.issue": "Vystaviť opravný doklad",
  "refundDetail.correction.issuedBy.device":
    "Opravný doklad k tomuto vráteniu vystaví zariadenie {device}.",
  "refundDetail.correction.issuedBy.noDevice":
    "Opravný doklad k tomuto vráteniu žiadne zariadenie samo nevystaví. Vystavte ho tu, keď to aplikácia ponúkne.",
  "refundDetail.correction.issuedBy.otherDevice":
    "Opravný doklad k tomuto vráteniu vystaví iné zariadenie.",
  "refundDetail.correction.issuedBy.thisDevice":
    "Opravný doklad vystaví toto zariadenie.",
  "refundDetail.correction.notIssuedBy.device":
    "Zariadenie {device} opravný doklad k tomuto vráteniu nevystavilo.",
  "refundDetail.correction.notIssuedBy.noDevice":
    "Opravný doklad k tomuto vráteniu nevystavilo žiadne zariadenie.",
  "refundDetail.correction.notIssuedBy.otherDevice":
    "Iné zariadenie opravný doklad k tomuto vráteniu nevystavilo.",
  "refundDetail.correction.notIssuedBy.thisDevice":
    "Toto zariadenie opravný doklad nevystavilo.",
  "refundDetail.correction.unreadable":
    "Opravný doklad k tomuto vráteniu táto verzia aplikácie nevie prečítať. Aktualizujte aplikáciu.",
  "refundDetail.lines.title": "Položky",
  "closing.close": "Uzávierka",
  "closing.countAndAmount": "{count}× · {amount}",
  "closing.number": "Uzávierka {number}",
  "closing.syncing": "Synchronizuje sa",
  "closing.takenTwice": "Uzavreté dvakrát",
  "closing.late": "Oneskorený",
  "closing.unclosed.title": "Neuzavreté pohyby",
  "closing.unclosed.empty": "Všetky pohyby sú uzavreté.",
  "closing.unclosed.more": "A ďalších {count}",
  "closing.reason.nextPress": "Po poslednej uzávierke",
  "closing.reason.documentWaits": "Čaká na doklad",
  "closing.reason.documentUndecided": "Čaká na rozhodnutie o doklade",
  "closing.reason.twoDocuments": "Má dva doklady",
  "closing.reason.correctionWaits": "Čaká na opravný doklad",
  "closing.reason.underpaid": "Nedoplatené",
  "closing.reason.canceledWithMoney": "Zrušené, peniaze prišli",
  "closing.kind.sale": "Predaj",
  "closing.kind.refund": "Vrátenie",
  "closing.kind.extraMoney": "Platba navyše",
  "closing.kind.correction": "Oprava",
  "closing.doubleTakes.title": "Pohyby v dvoch uzávierkach",
  "closing.doubleTakes.description":
    "{count}× vstúpil pohyb do dvoch uzávierok, ktoré urobili dve zariadenia bez vzájomného spojenia. Ďalšia uzávierka ho opraví.",
  "closing.list.title": "Uzávierky",
  "closing.list.empty":
    "Zatiaľ žiadna uzávierka. Prvá sa opýta, od ktorého dňa uzávierky začínajú.",
  "closing.opening.title": "Pred zavedením uzávierok",
  "closing.opening.upTo": "Všetko pred {day}",
  "closing.opening.description":
    "Uzávierky začínajú dňom {day}. Každý pohyb pred týmto dňom sem patrí pravidlom a do žiadnej uzávierky nevstúpi.",
  "closing.press.title": "Nová uzávierka",
  "closing.press.action": "Uzavrieť",
  "closing.press.startDay": "Uzávierky začínajú dňom",
  "closing.press.startDay.description":
    "Toto je prvá uzávierka. Všetko pred týmto dňom zostane mimo uzávierok.",
  "closing.press.takeover.title": "Uzávierky sa robia na inom zariadení",
  "closing.press.takeover.description":
    "Poslednú uzávierku {number} urobilo zariadenie {device} ({time}). Uzávierkou tu prevezmete uzávierky na toto zariadenie.",
  "closing.press.takeover.action": "Prevziať uzávierky a uzavrieť tu",
  "closing.press.syncing.title":
    "Posledná uzávierka sa sem ešte nesynchronizovala",
  "closing.press.syncing.description":
    "Ešte tu nemusia byť všetky jej pohyby, takže táto uzávierka by mohla niektoré z nich vziať znova. Počkajte, kým sa synchronizuje, a potom uzavrite. Ak sa nesynchronizuje nikdy, pretože zariadenie, ktoré ju urobilo, už nie je, alebo toto zariadenie prišlo o dáta, môže majiteľ napriek tomu uzavrieť; pohyb vzatý dvakrát opraví ďalšia uzávierka.",
  "closing.press.closeAnyway": "Napriek tomu uzavrieť",
  "closing.press.confirm.title": "Vykonať uzávierku?",
  "closing.press.confirm.description":
    "Uzávierka {number} uzavrie všetko, čo je tu vidieť. Uzávierku nemožno vrátiť.",
  "closing.press.confirm.cancel": "Zrušiť",
  "closing.press.error.invalidStartDay":
    "Zvoľte deň začiatku, ktorý nie je po dnešku.",
  "closing.press.error.lastClosingNotSynced":
    "Posledná uzávierka sa do tohto zariadenia ešte celá nesynchronizovala. Počkajte na ňu a potom uzavrite.",
  "closing.press.error.closingDeviceIsAnother":
    "Medzitým urobilo uzávierku iné zariadenie. Pozrite si uzávierku znova a potom uzavrite.",
  "closing.press.error.closingIdTaken":
    "Uzávierka s týmto číslom sa do tohto zariadenia ešte synchronizuje. Počkajte na ňu a potom uzavrite.",
  "closing.totals.title": "Tržba",
  "closing.totals.empty": "Nie je čo uzavrieť.",
  "closing.totals.total": "Spolu",
  "closing.totals.goods": "Tovar",
  "closing.totals.tips": "Prepitné",
  "closing.totals.rounding": "Zaokrúhlenie",
  "closing.totals.overpayment": "Zaplatené nad tovar",
  "closing.totals.late": "Dosynchronizované neskôr",
  "closing.vat.title": "DPH podľa sadzby a dňa dodania",
  "closing.vat.rate": "{rate} %",
  "closing.vat.noRate": "Bez DPH",
  "closing.vat.value": "{total} (DPH {tax})",
  "closing.devices.title": "Podľa zariadenia",
  "closing.devices.app": "Spárované aplikáciou",
  "closing.devices.unknown": "Neznáme zariadenie",
  "closing.cash.title": "Hotovosť",
  "closing.cash.movement": "Pohyb hotovosti",
  "closing.cash.none": "Žiadny",
  "closing.ownerDeposit.title": "Vklad majiteľa za bitcoin",
  "closing.ownerDeposit.confirmed": "Vložené do pokladne",
  "closing.ownerDeposit.owed": "Dlží majiteľ",
  "closing.ownerDeposit.carried":
    "Z toho {amount} z predchádzajúcich uzávierok",
  "closing.ownerDeposit.confirm": "Majiteľ vložil {amount} do pokladne",
  "closing.ownerDeposit.description":
    "Prijatý bitcoin patrí majiteľovi, ktorý jeho hodnotu vloží v hotovosti do pokladne. Bez potvrdenia zostane dlžný a prevezme ho ďalšia uzávierka.",
  "closing.documents": "Doklady",
  "closing.heldBack.title": "Zadržané",
  "closing.corrections.title": "Opravy",
  "closing.entries.title": "Pohyby",
  "closing.entries.empty":
    "Žiadny pohyb tejto uzávierky zatiaľ na tomto zariadení nie je.",
  "closing.detail.title": "Uzávierka",
  "closing.detail.notFound": "Táto uzávierka na tomto zariadení nie je.",
  "closing.detail.unreadable":
    "Táto verzia aplikácie túto uzávierku nevie prečítať. Aktualizujte aplikáciu.",
  "closing.detail.syncing":
    "Na tomto zariadení je zatiaľ {synced} z {count} pohybov tejto uzávierky, zvyšok sa ešte synchronizuje.",
  "closing.detail.device": "Zariadenie",
  "closing.detail.takenOverFrom": "Prevzaté od",
  "closing.detail.previous": "Predchádzajúca uzávierka",
  "closing.payment.title": "Uzávierka",
  "closing.payment.in": "V uzávierke {number}",
  "closing.payment.inReturned": "Vrátené peniaze, v uzávierke {number}",
  "closing.payment.inCorrected": "Druhýkrát v uzávierke {number}, opravené",
  "closing.payment.inUncorrected":
    "Druhýkrát v uzávierke {number}, ďalšia uzávierka to opraví",
  "closing.payment.unclosed": "Zatiaľ neuzavreté · {reason}",
  "closing.payment.noClosings":
    "Neuzavreté, zatiaľ nebola vykonaná žiadna uzávierka",
  "closing.export.title": "Export pre účtovníka",
  "closing.export.period": "Obdobie",
  "closing.export.detail": "Podrobnosť",
  "closing.export.detail.summary": "Súhrn po dňoch",
  "closing.export.detail.records": "Jednotlivé záznamy",
  "closing.export.detail.help": "Čo znamená podrobnosť",
  "closing.export.detail.help.summary":
    "Súhrn po dňoch – tržby každého dňa sčítané podľa druhu dokladu, spôsobu platby a sadzby DPH, na zaúčtovanie denných tržieb. Faktúry firmám a ich opravy sú na samostatných riadkoch s odberateľom, aby sa nezaúčtovali dvakrát. Súbor má vždy stĺpce všetkých sadzieb DPH podľa nastavení. Účtenku, ktorú neskôr nahradila faktúra, vracia záporný riadok v exporte s faktúrou, s dňom plnenia účtenky, takže export môže obsahovať riadky z predchádzajúceho mesiaca.",
  "closing.export.detail.help.records":
    "Jednotlivé záznamy – každý doklad zvlášť, s odberateľom, DIČ a opravovaným dokladom. Použite ich na kontrolný výkaz.",
  "closing.export.period.lastMonth": "Minulý mesiac",
  "closing.export.period.thisMonth": "Tento mesiac",
  "closing.export.period.day": "Deň",
  "closing.export.period.custom": "Vlastné",
  "closing.export.from": "Od",
  "closing.export.to": "Do",
  "closing.export.documents": "Doklady",
  "closing.export.file": "Súbor",
  "closing.export.error.notCzechBusiness":
    "Export pre účtovníka je len pre podnik v Česku.",
  "closing.export.failed": "Export sa nepodaril.",
  "closing.export.saved": "Exportované.",
  "closing.export.cancel": "Zrušiť",
  "closing.export.submit": "Exportovať",
} satisfies Record<keyof typeof enPayment, string>
