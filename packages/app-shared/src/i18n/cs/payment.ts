import type { enPayment } from "../en/payment.ts"

export const csPayment = {
  "payment.create.billTotalNotPositive":
    "Účet vychází na nulu nebo pod ni, není co zaplatit.",
  "payment.create.keypadTileStale":
    "Položka na numpadu se mezitím změnila. Zkontrolujte numpad a zkuste to znovu.",
  "payment.create.error": "Platbu se nepodařilo vytvořit.",
  "payment.status.canceled": "Zrušeno",
  "payment.status.expired": "Vypršelo",
  "payment.status.paid": "Zaplaceno",
  "payment.status.pending": "Čeká",
  "documentQuestion.issue.title": "Vystavit doklad?",
  "documentQuestion.eet.title": "Evidovat v EET?",
  "documentQuestion.closeNote":
    "Otázku můžete zavřít, platba je přijatá. O dokladu se dá rozhodnout i později v detailu platby.",
  "documentQuestion.answer.withoutDocument": "Bez dokladu",
  "documentQuestion.answer.document": "Doklad",
  "documentQuestion.answer.documentPlusEet": "Doklad + EET",
  "documentQuestion.answer.documentAndEet": "Doklad a EET",
  "documentQuestion.answer.withoutEet": "Bez EET",
  "documentQuestion.answer.reportEet": "Evidovat v EET",
  "documentQuestion.answer.issue": "Vystavit doklad",
  "documentQuestion.answer.issueAndReport": "Vystavit doklad a evidovat v EET",
  "documentQuestion.later.notice": "Platba čeká na rozhodnutí o dokladu.",
  "documentQuestion.later.open": "Rozhodnout o dokladu",
  "documentQuestion.detail.document":
    "Platba čeká na rozhodnutí, jestli dostane daňový doklad. Do uzávěrky se započítá, až o dokladu rozhodnete.",
  "documentQuestion.detail.eet":
    "Platba čeká na rozhodnutí, jestli se zaeviduje v EET.",
  "documentQuestion.detail.declined":
    "Platba daňový doklad nedostane. Vystavit ho jde i dodatečně.",
  "documentQuestion.nextTime.title.cash": "Příště u plateb hotově:",
  "documentQuestion.nextTime.title.card": "Příště u plateb kartou:",
  "documentQuestion.nextTime.title.transfer": "Příště u plateb převodem:",
  "documentQuestion.nextTime.title.bitcoin": "Příště u plateb bitcoinem:",
  "documentQuestion.nextTime.title.qerkoPayment": "Příště u plateb přes Qerko:",
  "documentQuestion.nextTime.description":
    "Uloží se do Nastavení → Účtenky. Po zavření se příští platba zeptá znovu.",
  "documentQuestion.nextTime.ask": "Zeptat se znovu",
  "documentQuestion.nextTime.always": "Vždy",
  "documentQuestion.nextTime.never": "Nikdy",
  "documentQuestion.hint.withoutDocument": "Platba se jen zapíše.",
  "documentQuestion.hint.document": "Vystaví se daňový doklad.",
  "documentQuestion.hint.withoutEet": "Doklad se vystaví, do EET se neposílá.",
  "documentQuestion.hint.withEet": "Doklad se vystaví a zaeviduje v EET.",
  "documentQuestion.nextTime.hint.ask": "Příští platba se zeptá znovu.",
  "documentQuestion.nextTime.hint.always":
    "Každá taková platba dostane tuto odpověď.",
  "documentQuestion.nextTime.hint.never": "Takové platby doklad nedostanou.",
  "documentQuestion.accessAction": "Rozhodnout o dokladu platby",
  "paymentDetail.card.title": "Platba kartou",
  "paymentDetail.card.brand": "Karta",
  "paymentDetail.card.maskedPan": "Číslo karty",
  "paymentDetail.card.authCode": "Autorizační kód",
  "paymentDetail.card.transactionId": "ID transakce terminálu",
  "paymentDetail.card.terminalId": "Terminál (TID)",
  "paymentDetail.cashReceived": "Přijato v hotovosti {amount}",
  "paymentDetail.taxDocument.afterReceipt.correctOutsideApp":
    "Vrácení opravilo doklad o zaplacení nahrazený daňovým dokladem. Daňový doklad opravte mimo aplikaci.",
  "paymentDetail.taxDocument.afterReceipt.issue": "Vystavit daňový doklad",
  "paymentDetail.taxDocument.afterReceipt.notReplaceable":
    "Tento doklad už daňovým dokladem nahradit nelze.",
  "paymentDetail.taxDocument.afterReceipt.offer":
    "Odběrateli, který si o daňový doklad řekne, ho k této platbě ještě vystavíte.",
  "paymentDetail.taxDocument.afterReceipt.issueOutsideApp":
    "Daňový doklad k této platbě aplikace vystavit neumí. Když si o něj odběratel řekne, vystavte ho mimo aplikaci.",
  "paymentDetail.taxDocument.broughtLess":
    "Platba přinesla méně, než žádala, proto nemá doklad.",
  "paymentDetail.taxDocument.buyer.aresFilled":
    "Doplněno z ARES. Odběratele zkontrolujte.",
  "paymentDetail.taxDocument.buyer.aresReading": "Načítám odběratele z ARES…",
  "paymentDetail.taxDocument.buyer.aresUnknown":
    "ARES nezná firmu s tímto IČO. Odběratele vyplňte sami.",
  "paymentDetail.taxDocument.buyer.aresUnreachable":
    "ARES se nepodařilo načíst. Odběratele vyplňte sami.",
  "paymentDetail.taxDocument.buyer.vatNumber": "DIČ (nepovinné)",
  "paymentDetail.taxDocument.buyer.registrationNumber": "IČO (nepovinné)",
  "paymentDetail.taxDocument.buyer.registrationNumberDescription":
    "Odběratel se doplní z ARES a IČO se vytiskne na doklad.",
  "paymentDetail.taxDocument.buyer.registrationNumberInvalid":
    "Toto není platné IČO. Opravte ho, nebo ho smažte.",
  "paymentDetail.taxDocument.buyer.name": "Obchodní firma nebo jméno",
  "paymentDetail.taxDocument.buyer.save": "Uložit odběratele",
  "paymentDetail.taxDocument.buyer.address": "Sídlo",
  "paymentDetail.taxDocument.buyer.title": "Odběratel",
  "paymentDetail.taxDocument.cancel": "Zrušit tento doklad",
  "paymentDetail.taxDocument.twoNotCancellable":
    "Tato platba má dva doklady. Oba platí tak, jak byly vystaveny, a ani jeden zde nelze zrušit. Nadbytečný opravte mimo aplikaci.",
  "paymentDetail.taxDocument.surplusCorrection":
    "Opravný doklad {number} je nadbytečný: opravuje vrácení nebo zrušení podruhé, nebo víc, než jeho doklad uváděl. Opravte ho mimo aplikaci.",
  "paymentDetail.taxDocument.cancelConfirm.title": "Zrušit tento doklad?",
  "paymentDetail.taxDocument.cancelConfirm.description":
    "Doklad {number} dostane opravný doklad na celou částku, vystavený na tomto zařízení. Doklad sám zůstane, jak byl vystaven.",
  "paymentDetail.taxDocument.cancelConfirm.confirm": "Zrušit doklad",
  "paymentDetail.taxDocument.cancelConfirm.cancel": "Ponechat",
  "paymentDetail.taxDocument.chooseRates": "Vybrat sazbu DPH",
  "paymentDetail.taxDocument.digitalReceipt": "Digitální účtenka",
  "paymentDetail.taxDocument.digitalReceipt.toPhone": "Účtenka do mobilu",
  "paymentDetail.taxDocument.digitalReceipt.sending": "Odesílám…",
  "paymentDetail.taxDocument.digitalReceipt.scan":
    "Naskenujte fotoaparátem telefonu",
  "paymentDetail.taxDocument.digitalReceipt.notPublished":
    "Účtenku se nepodařilo odeslat. Zkuste to znovu, nebo ji vytiskněte.",
  "paymentDetail.taxDocument.digitalReceipt.retry": "Zkusit znovu",
  "paymentDetail.taxDocument.digitalReceipt.copyLink": "Kopírovat odkaz",
  "paymentDetail.taxDocument.digitalReceipt.linkCopied": "Odkaz zkopírován.",
  "paymentDetail.taxDocument.digitalReceipt.linkCopyFailed":
    "Odkaz se nepodařilo zkopírovat.",
  "paymentDetail.taxDocument.dueWithin15Days":
    "Daňový doklad je třeba vystavit do 15 dnů od platby.",
  "paymentDetail.taxDocument.inputFromNewerApp":
    "Tento doklad byl rozpracován v novější verzi {appNameGen}. Aktualizujte aplikaci, abyste ho mohli změnit.",
  "paymentDetail.taxDocument.issueHere": "Vystavit zde",
  "paymentDetail.taxDocument.issuedBy.device":
    "Doklad k této platbě vystaví zařízení {device}.",
  "paymentDetail.taxDocument.issuedBy.noDevice":
    "Doklad k této platbě žádné zařízení samo nevystaví. Vystavte ho zde, až to aplikace nabídne.",
  "paymentDetail.taxDocument.issuedBy.otherDevice":
    "Doklad k této platbě vystaví jiné zařízení.",
  "paymentDetail.taxDocument.issuedBy.thisDevice":
    "Doklad vystaví toto zařízení.",
  "paymentDetail.taxDocument.items.amount": "Částka z položky {name}",
  "paymentDetail.taxDocument.items.confirm.cancel": "Zpět",
  "paymentDetail.taxDocument.items.confirm.confirm": "Uložit je",
  "paymentDetail.taxDocument.items.confirm.description":
    "Doklad je uvede za {amount}. Jakmile bude vystaven, už je nepůjde změnit.",
  "paymentDetail.taxDocument.items.confirm.title": "Uložit tyto položky?",
  "paymentDetail.taxDocument.items.doNotAddUp":
    "Položky už nedávají dohromady to, co platba zaplatila. Vyberte je znovu.",
  "paymentDetail.taxDocument.items.leftAmount":
    "{name}: zbývá {amount} z {whole}",
  "paymentDetail.taxDocument.items.leftPieces":
    "{name}: zbývá {quantity}, {amount}",
  "paymentDetail.taxDocument.items.moreThanLeft": "{name}: víc, než zbývá",
  "paymentDetail.taxDocument.items.namedTooMuch":
    "Určeno o {amount} víc, než platba zaplatila",
  "paymentDetail.taxDocument.items.noneToName":
    "Doklad této platby už na své položky nečeká.",
  "paymentDetail.taxDocument.items.paidByAnotherPayment":
    "Část těchto položek mezitím zaplatila jiná platba účtu. Vyberte je znovu.",
  "paymentDetail.taxDocument.items.notAChoice":
    "{name}: zadejte množství nebo částku",
  "paymentDetail.taxDocument.items.pieces": "Množství položky {name}",
  "paymentDetail.taxDocument.items.save": "Uložit položky",
  "paymentDetail.taxDocument.items.stillToName": "Zbývá určit: {amount}",
  "paymentDetail.taxDocument.items.title": "Určete, co zaplatilo {amount}",
  "paymentDetail.taxDocument.moneyAfter":
    "Po vystavení dokladu přišlo {amount} a doklad k nim není.",
  "paymentDetail.taxDocument.notCancellable":
    "Tento doklad už nelze zrušit: platba nemá dva doklady, nebo ho opravilo vrácení.",
  "paymentDetail.taxDocument.notIssuedBy.device":
    "Zařízení {device} doklad k této platbě nevystavilo.",
  "paymentDetail.taxDocument.notIssuedBy.noDevice":
    "Doklad k této platbě nevystavilo žádné zařízení.",
  "paymentDetail.taxDocument.notIssuedBy.otherDevice":
    "Jiné zařízení doklad k této platbě nevystavilo.",
  "paymentDetail.taxDocument.notIssuedBy.thisDevice":
    "Toto zařízení doklad nevystavilo.",
  "paymentDetail.taxDocument.outsideApp":
    "Aplikace tento doklad vystavit neumí. Vystavte ho mimo aplikaci.",
  "paymentDetail.taxDocument.outsideAppUnder":
    "Aplikace tento doklad vystavit neumí. Vystavte ho mimo aplikaci pod číslem {number}, které hlásí EET.",
  "paymentDetail.taxDocument.eetNumberMismatch":
    "EET má tržbu této platby pod číslem {saleNumber}, ale její doklad má číslo {number}, proto doklad neuvádí POK této tržby. Vyřešte to mimo aplikaci.",
  "paymentDetail.taxDocument.print": "Vytisknout",
  "paymentDetail.taxDocument.printReceipt": "Tisk účtenky",
  "paymentDetail.taxDocument.printFailed":
    "Doklad se nevytiskl. Zkontrolujte tiskárnu v Nastavení.",
  "paymentDetail.taxDocument.printInBrowser": "Vytisknout nebo uložit PDF",
  "paymentDetail.taxDocument.printSent": "Odesláno na tiskárnu.",
  "paymentDetail.taxDocument.rateOfLine":
    "Položka {name} se prodala bez sazby DPH. Vyberte sazbu, se kterou ji doklad uvede.",
  "paymentDetail.taxDocument.replacedBy": "Nahrazen daňovým dokladem {number}.",
  "paymentDetail.taxDocument.shareFailed": "Doklad se nepodařilo sdílet.",
  "paymentDetail.taxDocument.sharePdf": "Sdílet jako PDF",
  "paymentDetail.taxDocument.sendingToEet": "Odesílám do EET…",
  "paymentDetail.taxDocument.title": "Doklad",
  "paymentDetail.taxDocument.two":
    "Tato platba má dva doklady. Oba platí tak, jak byly vystaveny. Nadbytečný zrušte.",
  "paymentDetail.taxDocument.unreadable":
    "Doklad k této platbě tato verze aplikace neumí přečíst. Aktualizujte aplikaci.",
  "paymentDetail.taxDocument.wait.buyer":
    "Doklad čeká: nad 10 000 Kč potřebuje údaje o odběrateli.",
  "paymentDetail.taxDocument.wait.identity":
    "Doklad čeká na údaje o podnikateli: {values}.",
  "paymentDetail.taxDocument.wait.items":
    "Doklad čeká: je třeba určit položky, které tato platba zaplatila.",
  "paymentDetail.taxDocument.wait.lineWithoutRate":
    "Doklad čeká: chybí sazba DPH u {lines}.",
  "paymentDetail.taxDocument.withoutBuyer.issue": "Vystavit bez odběratele",
  "paymentDetail.taxDocument.withoutBuyer.warning":
    "Bez odběratele dostane host doklad o zaplacení, který není daňovým dokladem. Daňový doklad na odběratele můžete vystavit i později.",
  "paymentDetail.eet.amount": "Odeslaná částka",
  "paymentDetail.eet.cashRegister": "Označení pokladny",
  "paymentDetail.eet.eic": "EIČ",
  "paymentDetail.eet.errorCode": "Chyba EET {code}: {message}",
  "paymentDetail.eet.establishment": "Evidenční jednotka",
  "paymentDetail.eet.extra.description":
    "Peníze, které přišly po prvním zaplacení nebo nad částku platby, jsou v EET jako samostatná tržba a jejich vrácení stornuje jen ji.",
  "paymentDetail.eet.extra.title": "Dodatečná platba v EET {amount}",
  "paymentDetail.eet.lastError": "Poslední chyba",
  "paymentDetail.eet.overdue": "Nepotvrzeno do 48 hodin od tržby.",
  "paymentDetail.eet.pok": "POK",
  "paymentDetail.eet.receivedAt": "Přijato do EET",
  "paymentDetail.eet.retry": "Odeslat do EET znovu",
  "paymentDetail.eet.retry.alreadyConfirmed": "EET už tuto tržbu potvrdila.",
  "paymentDetail.eet.retry.busy": "Tržba se právě odesílá.",
  "paymentDetail.eet.waitingForDevice":
    "Do {time} ji odešle jen zařízení, které platbu přijalo.",
  "paymentDetail.eet.retry.confirmed": "EET tržbu potvrdila.",
  "paymentDetail.eet.retry.failed": "Tržbu se nepodařilo odeslat.",
  "paymentDetail.eet.retry.noCertificate":
    "Nejdřív v nastavení EET importujte certifikát pokladny.",
  "paymentDetail.eet.retry.pending":
    "EET neodpověděla. Tržba se odešle znovu automaticky.",
  "paymentDetail.eet.retry.rejected": "EET tržbu znovu odmítla.",
  "paymentDetail.eet.retry.unsupported": "Tuto tržbu nelze do EET odeslat.",
  "paymentDetail.eet.reversal.retry.confirmed": "EET storno potvrdila.",
  "paymentDetail.eet.reversal.retry.rejected": "EET storno znovu odmítla.",
  "paymentDetail.eet.reversal.title": "Storno v EET {amount}",
  "paymentDetail.eet.reversal.unsupported.disabled":
    "Při vratce byla EET vypnutá, storno se proto neodešle.",
  "paymentDetail.eet.reversal.unsupported.environment":
    "EET teď běží v jiném prostředí než tržba, storno se proto neodešle.",
  "paymentDetail.eet.reversal.unsupported.taxpayer":
    "EET teď eviduje za jiného poplatníka než tržbu, storno se proto neodešle.",
  "paymentDetail.eet.reversal.waiting": "Čeká, až EET potvrdí původní tržbu.",
  "paymentDetail.eet.reversal.waitingForDevice":
    "Do {time} ho odešle jen zařízení, které vrácení zaznamenalo.",
  "paymentDetail.eet.saleAt": "Datum a čas tržby",
  "paymentDetail.eet.sequenceNumber": "Pořadové číslo",
  "paymentDetail.eet.test":
    "Odesláno jen do testovacího prostředí EET. U finanční správy se neeviduje.",
  "paymentDetail.eet.title": "EET",
  "paymentDetail.eet.transactionId": "ID transakce EET",
  "paymentDetail.eet.unsupported":
    "EET přijímá jen tržby v korunách, proto tato tržba nebyla odeslána.",
  "paymentDetail.eet.unsupported.beforeProductionStart":
    "Prodej proběhl před začátkem evidence do produkce EET, proto se neodesílá.",
  "paymentDetail.eet.warning": "Varování EET {code}",
  "paymentDetail.eetLog.extra": "Doplatek {amount}",
  "paymentDetail.eetLog.reversal": "Storno {amount}",
  "paymentDetail.eetLog.sale": "Tržba {amount}",
  "paymentDetail.eetLog.showAll": "Zobrazit vše ({count})",
  "paymentDetail.eetLog.title": "Komunikace s EET",
  "paymentDetail.number": "Platba č. {number}",
  "paymentDetail.refunds.action": "Vrátit peníze",
  "paymentDetail.refunds.method.cashRegister": "Z pokladny",
  "paymentDetail.refunds.method.outside": "Mimo {appName}",
  "paymentDetail.refunds.method.qerkoPayment": "V Qerku",
  "refund.qerkoPayment.done": "Qerko platbu vrátilo.",
  "refund.qerkoPayment.error.notAvailable":
    "Tuto platbu nejde vrátit v Qerku: nebyla v něm zaplacena, nebo už je část vrácená.",
  "refund.qerkoPayment.error.notCancelled":
    "Qerko platbu nevrátilo. Zkuste to později.",
  "refund.qerkoPayment.error.unreachable":
    "Qerko není dostupné. Zkontrolujte připojení a zkuste to znovu.",
  "paymentDetail.refunds.method.qerkoTerminal": "Na kartu",
  "paymentDetail.refunds.method.cardSwitchio": "Na kartu",
  "paymentDetail.refunds.title": "Vratky",
  "paymentDetail.refunds.tip": "Spropitné",
  "paymentDetail.tipIncluded": "Z toho spropitné {amount}",
  "paymentDetail.canceledAtValue": "Zrušeno {date}",
  "paymentDetail.expiresAt": "Vyprší v {time}",
  "paymentDetail.technical": "Technické údaje",
  "paymentDetail.id": "ID platby",
  "paymentDetail.reconciliation.id": "ID spárování",
  "paymentDetail.copy": "Kopírovat {label}",
  "paymentDetail.copied": "Zkopírováno.",
  "paymentDetail.copyError": "Nepodařilo se zkopírovat.",
  "paymentDetail.bill.noTable": "Bez stolu",
  "paymentDetail.bill.open": "Otevřít účet",
  "paymentDetail.backToPayment": "Zpět na platbu",
  "paymentDetail.bill.coverage.changesTitle": "Změny od vzniku platby",
  "paymentDetail.bill.coverage.delta.overpaid":
    "Zaplaceno o {amount} víc, než účet stojí",
  "paymentDetail.bill.coverage.delta.underpaid": "Ještě chybí {amount}",
  "paymentDetail.bill.coverage.expectedAmount": "Očekáváno",
  "paymentDetail.bill.coverage.overpaid.fact":
    "Tento účet byl zaplacen za víc, než aktuálně stojí.",
  "paymentDetail.bill.coverage.overpaid.factWithReason":
    "Tento účet byl zaplacen za víc, než aktuálně stojí. {reason}",
  "paymentDetail.bill.coverage.overpaid.title": "Přeplaceno",
  "paymentDetail.bill.coverage.paidAmount": "Zaplaceno",
  "paymentDetail.bill.coverage.reason.billLinesChanged":
    "Pravděpodobně jiné zařízení změnilo položky účtu, zatímco tato platba už probíhala.",
  "paymentDetail.bill.coverage.reason.multiplePayments":
    "Tento účet zahrnuje víc než jednu platbu — podívejte se na ty ostatní níže.",
  "paymentDetail.bill.coverage.underpaid.fact":
    "Tento účet zatím není plně pokrytý potvrzenými platbami.",
  "paymentDetail.bill.coverage.underpaid.factWithReason":
    "Tento účet zatím není plně pokrytý potvrzenými platbami. {reason}",
  "paymentDetail.bill.coverage.underpaid.title": "Není doplaceno",
  "paymentDetail.bill.empty": "Tento účet nemá žádné položky.",
  "paymentDetail.bill.table": "Stůl",
  "paymentDetail.bill.title": "Účet",
  "paymentDetail.bill.total": "Celkem",
  "paymentDetail.collision.description":
    "Tato platba byla zrušena, ale existuje k ní nárok na úhradu — peníze se stále počítají do účtu. Vyřešte kolizi níže.",
  "paymentDetail.collision.markPaid": "Označit jako zaplaceno",
  "paymentDetail.collision.markPaid.error":
    "Platbu se nepodařilo označit jako zaplacenou. Zkuste to znovu.",
  "paymentDetail.collision.refund": "Vrátit platbu",
  "paymentDetail.collision.title": "Zrušeno, ale peníze dorazily",
  "paymentDetail.delete": "Smazat platbu",
  "paymentDetail.delete.confirm.title": "Smazat platbu?",
  "paymentDetail.delete.confirm.description":
    "Platba zmizí z aktivity. Pokud ji zákazník přesto zaplatí, peníze se k ní nespárují.",
  "paymentDetail.delete.confirm.confirm": "Smazat",
  "paymentDetail.delete.confirm.cancel": "Ponechat",
  "paymentDetail.delete.error.generic": "Platbu se nepodařilo smazat.",
  "paymentDetail.delete.error.notDeletable":
    "Na platbu už dorazily peníze, proto ji nelze smazat.",
  "paymentDetail.delete.error.attemptOpen":
    "Platba možná ještě probíhá nebo není znám její výsledek, proto ji nelze smazat.",
  "paymentDetail.deviceId": "Zařízení",
  "paymentDetail.emptyValue": "—",
  "paymentDetail.excessCollision.acknowledge": "Označit jako vyřešeno",
  "paymentDetail.excessCollision.acknowledge.error":
    "Kolizi se nepodařilo označit jako vyřešenou. Zkuste to znovu.",
  "paymentDetail.excessCollision.description":
    "Tato platba byla vypořádána vícekrát — pravděpodobně dvě offline zařízení nezávisle potvrdila jiný způsob úhrady. Vyřešte kolizi níže.",
  "paymentDetail.excessCollision.title": "Zaplaceno vícekrát",
  "paymentDetail.invalidId": "Neplatné id platby.",
  "paymentDetail.notFound": "Platba nebyla nalezena.",
  "paymentDetail.paymentMethod.card": "Platební kartou",
  "paymentDetail.qerkoAttempts.title": "V Qerku",
  "paymentDetail.qerkoAttempts.state.started": "Zahájena",
  "paymentDetail.qerkoAttempts.state.processing": "Potvrzuje se",
  "paymentDetail.qerkoAttempts.state.paid": "Zaplaceno",
  "paymentDetail.qerkoAttempts.state.failed": "Neprošla",
  "paymentDetail.qerkoProvider.card": "kartou",
  "paymentDetail.qerkoProvider.mealTicket": "stravenkou",
  "paymentDetail.qerkoProvider.voucher": "poukázkou",
  "paymentDetail.qerkoProvider.bankTransfer": "převodem",
  "paymentDetail.qerkoProvider.invoice": "na fakturu",
  "paymentDetail.paymentMethod.qerkoPayment": "Qerko",
  "paymentDetail.paymentMethod.qerkoTerminal": "Platební kartou (terminál)",
  "paymentDetail.paymentMethod.qerkoTerminalTid":
    "Platební kartou (terminál {tid})",
  "paymentDetail.paymentMethod.cashu": "Cashu",
  "paymentDetail.paymentMethod.cash": "Hotově",
  "paymentDetail.paymentMethod.iban": "IBAN",
  "paymentDetail.paymentMethod.onchain": "On-chain",
  "paymentDetail.paymentMethod.spark": "Lightning",
  "paymentDetail.reconciliation.source.auto": "Automaticky",
  "paymentDetail.reconciliation.source.manual": "Ručně",
  "paymentDetail.reconciliations": "Spárování",
  "paymentDetail.reconciliations.empty":
    "S touto platbou zatím není spárovaná žádná transakce.",
  "paymentDetail.tipAmount": "Spropitné",
  "paymentDetail.title": "Detail platby",
  "paymentDetail.transaction.account": "Účet",
  "paymentDetail.transaction.amount": "Částka transakce",
  "paymentDetail.transaction.bankReference": "Reference banky",
  "paymentDetail.transaction.id": "Transakce",
  "paymentDetail.transaction.note": "Poznámka",
  "paymentDetail.transaction.occurredAt": "Proběhlo",
  "paymentDetail.transaction.paymentHash": "Payment hash",
  "paymentDetail.transaction.recordedAt": "Zaznamenáno",
  "paymentDetail.transaction.source": "Zdroj transakce",
  "paymentDetail.transaction.sparkTransferId": "Spark transfer",
  "paymentDetail.transaction.variableSymbol": "Variabilní symbol",
  "paymentDetail.updatedAt": "Upraveno",
  "paymentHistory.billOverpaid": "Účet přeplacen",
  "paymentHistory.billUnderpaid": "Účet nedoplacen",
  "paymentHistory.documentNotIssued": "Doklad nevystaven",
  "paymentHistory.documentWaits": "Doklad čeká",
  "paymentHistory.documentUndecided": "Čeká na rozhodnutí o dokladu",
  "paymentHistory.filter.all": "Všechny",
  "paymentHistory.filter.undecided": "Čeká na doklad · {count}",
  "paymentHistory.surplusCorrection": "Nadbytečná oprava",
  "paymentHistory.twoDocuments": "Dva doklady",
  "paymentHistory.empty.description":
    "Vytvořené platební žádosti se zobrazí tady.",
  "paymentHistory.empty.title": "Zatím žádné platby",
  "paymentHistory.payment": "Platba",
  "paymentHistory.paymentNumber": "Platba č. {number}",
  "paymentHistory.tip": "vč. spropitného {amount}",
  "paymentHistory.title": "Historie plateb",
  "paymentTip.continue": "Pokračovat k platbě",
  "paymentTip.creating": "Vytvářím platbu...",
  "paymentTip.custom.actionDescription": "Zadat částku",
  "paymentTip.custom.label": "Vlastní spropitné",
  "paymentTip.custom.orderTotal": "Cena objednávky {amount}",
  "paymentTip.fixedAmounts": "Spropitné pevnou částkou",
  "paymentTip.invalidLink": "Neplatný odkaz na spropitné.",
  "paymentTip.none": "Bez spropitného",
  "paymentTip.orderTotal": "Cena objednávky",
  "paymentTip.percentages": "Spropitné v procentech",
  "paymentTip.title": "Chcete přidat spropitné?",
  "paymentTip.staff.title": "Zákazník platí celkem",
  "paymentTip.staff.tip": "Spropitné +{amount} · {share}",
  "paymentTip.staff.belowOrder": "Méně než účet",
  "paymentTip.staff.roundedTotals": "Zaokrouhlené částky",
  "paymentTip.staff.charge": "Účtovat {amount}",
  "paymentTip.staff.chargeNoTip": "Bez spropitného · {amount}",
  "paymentTip.staff.atLeast": "Zadejte aspoň {amount}",
  "paymentTip.staff.confirm.title": "Účtovat {amount}?",
  "paymentTip.staff.confirm.description": "Spropitné {tip} je {share} účtu.",
  "paymentTip.staff.confirm.confirm": "Účtovat {amount}",
  "paymentTip.staff.confirm.cancel": "Opravit částku",
  "paymentWait.back": "Zpět na terminál",
  "paymentWait.boltCard.awaitingSettlement":
    "Karta přijata, čekám na platbu...",
  "paymentWait.boltCard.disabled":
    "NFC je vypnuté. Zapněte ho, abyste mohli přijímat Bolt Card.",
  "paymentWait.boltCard.enable": "Zapnout NFC",
  "paymentWait.boltCard.error.amountOutOfRange":
    "Částka je mimo limit této karty.",
  "paymentWait.boltCard.error.generic":
    "Platba kartou se nezdařila. Přiložte ji znovu.",
  "paymentWait.boltCard.error.network":
    "Nepodařilo se spojit se službou karty. Zkontrolujte připojení a přiložte kartu znovu.",
  "paymentWait.boltCard.error.notPayable": "Tuto platbu už nelze zaplatit.",
  "paymentWait.boltCard.error.rejected": "Karta byla odmítnuta: {reason}",
  "paymentWait.boltCard.error.timeout":
    "Karta platbu včas nedokončila. Přiložte ji znovu nebo zvolte jinou metodu.",
  "paymentWait.boltCard.error.unsupportedCard": "Tato karta není Bolt Card.",
  "paymentWait.boltCard.processing": "Čtu kartu...",
  "paymentWait.boltCard.ready": "Nebo přiložte Bolt Card",
  "paymentWait.cancel": "Zrušit platbu",
  "paymentWait.cancelError": "Platbu se nepodařilo zrušit.",
  "paymentWait.cancelUnresolved.cancel": "Zpět",
  "paymentWait.cancelUnresolved.confirm": "Zrušit platbu",
  "paymentWait.cancelUnresolved.description":
    "Výsledek posledního pokusu o platbu kartou ({transactionId}) není známý a peníze z karty už mohly odejít. Platbu zrušte, až když na terminálu ověříte, že neproběhla.",
  "paymentWait.cancelUnresolved.title": "Zrušit platbu?",
  "paymentWait.canceled": "Tato platba byla zrušena.",
  "paymentWait.cardPaid.action": "Zaplatit kartou",
  "paymentWait.cardPaid.check": "Zeptat se SwitchioPay",
  "paymentWait.cardPaid.check.paid":
    "SwitchioPay dodatečně potvrdil platbu kartou.",
  "paymentWait.cardPaid.check.unresolved":
    "SwitchioPay platbu nepotvrdil. Než to zkusíte znovu, zkontrolujte transakci ve SwitchioPay.",
  "paymentWait.cardPaid.check.otherDevice":
    "Na SwitchioPay se může zeptat jen zařízení, na kterém platba proběhla.",
  "paymentWait.cardPaid.error.busy":
    "SwitchioPay je zaneprázdněný. Z karty se nic nestrhlo, zkuste to za chvíli znovu.",
  "paymentWait.cardPaid.error.declined": "Platba kartou neproběhla.",
  "paymentWait.cardPaid.error.generic": "Platbu kartou nelze provést.",
  "paymentWait.cardPaid.error.demo":
    "V demo účtu nelze přijmout skutečnou platbu kartou.",
  "paymentWait.cardPaid.error.unavailable":
    "Aplikace SwitchioPay není na tomto zařízení dostupná.",
  "paymentWait.cardPaid.error.unreadable":
    "Terminál nevrátil srozumitelný výsledek. Než to zkusíte znovu, zkontrolujte transakci ve SwitchioPay.",
  "paymentWait.cardPaid.error.notPayable":
    "Tuto platbu už nelze zaplatit kartou.",
  "paymentWait.cardPaid.pending": "Čekám na terminál...",
  "paymentWait.cardPaid.prompt": "Přijměte platbu kartou",
  "paymentWait.cardPaid.unavailable":
    "K této platbě není připojen platební terminál.",
  "paymentWait.cardPaid.restored.paid":
    "Platba kartou byla po restartu aplikace zpracována.",
  "paymentWait.cardPaid.restored.unresolved":
    "Výsledek platby kartou z doby před restartem aplikace se nepodařilo zpracovat. Zkontrolujte transakci ve SwitchioPay.",
  "paymentWait.cardPaid.retryUnresolved.cancel": "Zpět",
  "paymentWait.cardPaid.retryUnresolved.confirm": "Zaplatit znovu",
  "paymentWait.cardPaid.retryUnresolved.description":
    "Výsledek posledního pokusu ({transactionId}) není známý a peníze z karty už mohly odejít. Zaplaťte znovu, až když ve SwitchioPay ověříte, že platba neproběhla.",
  "paymentWait.cardPaid.retryUnresolved.title": "Zkusit platbu kartou znovu?",
  "paymentWait.cardPaid.unresolved":
    "Výsledek posledního pokusu ({transactionId}) není známý. Než to zkusíte znovu, zkontrolujte transakci ve SwitchioPay.",
  "paymentWait.cardManual.action": "Platba kartou proběhla",
  "paymentWait.cardManual.pending": "Ukládám...",
  "paymentWait.cardManual.confirm.title": "Proběhla platba kartou?",
  "paymentWait.cardManual.confirm.description":
    "Potvrďte jen tehdy, když terminál platbu schválil. Platba se uloží jako zaplacená kartou.",
  "paymentWait.cardManual.confirm.confirm": "Ano, proběhla",
  "paymentWait.cardManual.confirm.cancel": "Zpět",
  "paymentWait.cardManual.error.generic":
    "Platbu se nepodařilo označit jako zaplacenou.",
  "paymentWait.cardManual.error.disabled":
    "Ruční potvrzení platby kartou je vypnuté.",
  "paymentWait.cardManual.error.canceled": "Platba byla zrušena.",
  "paymentWait.cashPaid.action": "Označit jako zaplaceno",
  "paymentWait.cashPaid.difference": "Rozdíl proti útratě: {amount}",
  "paymentWait.cashPaid.error": "Platbu se nepodařilo označit jako zaplacenou.",
  "paymentWait.cashPaid.notPayable":
    "Tuto platbu nejde zaplatit hotově: po zaokrouhlení pro hotovost vychází na nulu.",
  "paymentWait.cashPaid.pending": "Označuji jako zaplaceno...",
  "paymentWait.cashPaid.prompt": "Přijměte hotovostní platbu",
  "paymentWait.cashPaid.received": "Přijatá hotovost",
  "paymentWait.cashPaid.receivedTooLow": "Zadejte alespoň {amount}.",
  "paymentWait.cashPaid.unavailable": "K této platbě není připojená pokladna.",
  "paymentWait.copyQr": "Zkopírovat obsah QR kódu",
  "paymentWait.detail": "Detail platby",
  "paymentWait.eetSandbox": "Odesláno jen do testovacího prostředí EET.",
  "paymentWait.change.title": "Vrátit zákazníkovi",
  "paymentWait.change.received": "Přijato {amount}",
  "paymentWait.spend": "Útrata",
  "paymentWait.eetConfirmed": "EET",
  "paymentWait.eetWaiting": "EET čeká",
  "paymentWait.eetWaitingNote":
    "EET zatím nepotvrdila. Účtenku můžete předat, stav najdete v detailu platby.",
  "paymentWait.ibanDetails.more": "Více informací",
  "paymentWait.ibanDetails.title": "Platební údaje",
  "paymentWait.bankWatch.waiting": "Čekám na platbu…",
  "paymentWait.ibanDetails.account.label": "Účet",
  "paymentWait.ibanDetails.recipient.label": "Příjemce",
  "paymentWait.ibanDetails.hide": "Skrýt bankovní údaje",
  "paymentWait.ibanDetails.iban.copied": "IBAN zkopírován.",
  "paymentWait.ibanDetails.iban.copy": "Kopírovat IBAN",
  "paymentWait.ibanDetails.iban.copyError": "IBAN se nepodařilo zkopírovat.",
  "paymentWait.ibanDetails.iban.label": "IBAN",
  "paymentWait.ibanDetails.show": "Zobrazit bankovní údaje",
  "paymentWait.ibanDetails.variableSymbol.copied":
    "Variabilní symbol zkopírován.",
  "paymentWait.ibanDetails.variableSymbol.copy": "Kopírovat variabilní symbol",
  "paymentWait.ibanDetails.variableSymbol.copyError":
    "Variabilní symbol se nepodařilo zkopírovat.",
  "paymentWait.ibanDetails.variableSymbol.label": "Variabilní symbol",
  "paymentWait.ibanPaid.action": "Přijal jsem převod",
  "paymentWait.ibanPaid.error": "Převod se nepodařilo potvrdit.",
  "paymentWait.ibanPaid.pending": "Potvrzuji...",
  "paymentWait.invalidId": "Neplatné id platby.",
  "paymentWait.method.cashu": "Cashu",
  "paymentWait.method.qerkoPayment": "Qerko",
  "paymentWait.preparing.qerkoPayment": "Připravuji platbu přes Qerko…",
  "paymentWait.qerkoPayment.scan": "Zákazník naskenuje kód v aplikaci Qerko.",
  "paymentWait.qerkoPayment.tipChosenInQerko":
    "Spropitné vybírá zákazník v Qerku a nahradí to zadané zde.",
  "paymentWait.qerkoPayment.started": "Zákazník platí v Qerku…",
  "paymentWait.qerkoPayment.processing": "Qerko potvrzuje platbu…",
  "paymentWait.qerkoPayment.failed":
    "Platba v Qerku neprošla. Zákazník to může zkusit znovu.",
  "paymentWait.qerkoPayment.noDevice":
    "Žádné zařízení nepřijímá platby přes Qerko. Zvolte ho v nastavení.",
  "paymentWait.qerkoPayment.disconnected":
    "Toto zařízení není připojené ke Qerku, zákazníci zatím nemohou platit.",
  "paymentWait.method.qerko": "Terminál",
  "paymentWait.preparing.cashu": "Připravuji Cashu platbu...",
  "paymentWait.cashu.quoteExpired":
    "Faktura mintu vypršela dřív, než byla zaplacena.",
  "paymentWait.cashu.arrival.receiving":
    "Přišel token na {amount} sat z {mint}. Přijímám ho...",
  "paymentWait.cashu.arrival.withFee":
    "Přišel token na {amount} sat z {mint}. Mint si nechá {fee} sat jako poplatek.",
  "paymentWait.cashu.arrival.waitingForMint":
    "Přišel token na {amount} sat. Čekám, až odpoví mint {mint}...",
  "paymentWait.cashu.arrival.untrustedMint":
    "Token na {amount} sat přišel z {mint}, což není výchozí mint. Nebyl přijat a tuto platbu nezaplatí.",
  "paymentWait.cashu.failure.mintUnreachable":
    "Mint neodpověděl. Token zkusím znovu.",
  "paymentWait.cashu.failure.mintRejected":
    "Mint token odmítl. Platba zůstává nezaplacená.",
  "paymentWait.cashu.failure.locked":
    "Token je zamčený pro někoho jiného. Platba zůstává nezaplacená.",
  "paymentWait.cashu.failure.undecodable":
    "Token se nepodařilo přečíst. Platba zůstává nezaplacená.",
  "paymentWait.cashu.failure.alreadyKnown":
    "Peněženka už tento token má. Platba zůstává nezaplacená.",
  "paymentWait.cashu.failure.fee":
    "Poplatek mintu by vzal celý token. Platba zůstává nezaplacená.",
  "paymentWait.cashu.failure.spent":
    "Token už byl utracen. Platba zůstává nezaplacená.",
  "paymentWait.cashu.newQuote": "Nová faktura",
  "paymentWait.method.card": "Platební karta",
  "paymentWait.method.cash": "Hotovost",
  "paymentWait.method.iban": "Převod",
  "paymentWait.method.lightning": "Bitcoin",
  "paymentWait.missingRequest": "Tato platba nemá žádost ke skenování.",
  "paymentWait.notFound": "Platba nebyla nalezena.",
  "paymentWait.paid": "Platba přijata",
  "paymentWait.pay": "Zaplatit",
  "paymentWait.prepareError": "Tuto platební metodu se nepodařilo připravit.",
  "paymentWait.prepareRetry": "Zkusit platební metodu znovu",
  "paymentWait.preparing.card": "Připravuji platbu platební kartou...",
  "paymentWait.preparing.cash": "Připravuji hotovostní platbu...",
  "paymentWait.preparing.iban": "Připravuji bankovní QR platbu...",
  "paymentWait.preparing.qerko": "Připravuji terminál…",
  "paymentWait.preparing.spark": "Připravuji Lightning žádost...",
  "paymentWait.qerko.action": "Zaplatit na terminálu",
  "paymentWait.qerko.cancel": "Zrušit na terminálu",
  "paymentWait.qerko.cancel.notCancellable": "Platbu už nelze zrušit.",
  "paymentWait.qerko.error.attemptRunning": "Na terminálu už platba běží.",
  "paymentWait.qerko.error.generic":
    "Platbu se nepodařilo provést. Zkuste to znovu.",
  "paymentWait.qerko.error.keyRejected":
    "Qerko už spárování nepřijímá. Spárujte terminál znovu v nastavení.",
  "paymentWait.qerko.error.keyRejected.link": "Otevřít nastavení Qerko",
  "paymentWait.qerko.error.notPaired": "Terminál Qerko není spárovaný.",
  "paymentWait.qerko.error.notPayable": "Tuto platbu už nelze zaplatit.",
  "paymentWait.qerko.error.unreachable":
    "Qerko se nepodařilo zastihnout. Zkontrolujte připojení.",
  "paymentWait.qerko.failed.cancelled": "Platba byla zrušena na terminálu.",
  "paymentWait.qerko.failed.declined": "Karta byla zamítnuta.",
  "paymentWait.qerko.failed.reversed": "Platba byla stornována.",
  "paymentWait.qerko.noTerminal": "Na tomto zařízení není vybraný terminál.",
  "paymentWait.qerko.noTerminal.link": "Vybrat terminál",
  "paymentWait.qerko.notStarted.busy":
    "Terminál je zaneprázdněný. Zkuste to za chvíli.",
  "paymentWait.qerko.notStarted.notActivated":
    "Terminál není v Qerku aktivovaný.",
  "paymentWait.qerko.notStarted.notConnected": "Terminál není připojený.",
  "paymentWait.qerko.notStarted.timeout":
    "Terminál neodpověděl včas. Před dalším pokusem ho zkontrolujte.",
  "paymentWait.qerko.notStarted.unknownTerminal":
    "Qerko tento terminál nezná. Vyberte ho znovu v nastavení.",
  "paymentWait.qerko.retry": "Zaplatit na terminálu znovu",
  "paymentWait.qerko.retryUnresolved.cancel": "Zrušit",
  "paymentWait.qerko.retryUnresolved.confirm":
    "Zkontroloval(a) jsem, zaplatit znovu",
  "paymentWait.qerko.retryUnresolved.description":
    "Poslední pokus skončil s neznámým výsledkem a karta mohla být strhnutá. Zkontrolovali jste terminál a Qerko?",
  "paymentWait.qerko.retryUnresolved.title": "Zaplatit znovu?",
  "paymentWait.qerko.step.authorizing": "Autorizuji platbu…",
  "paymentWait.qerko.step.connecting": "Připojuji se k terminálu…",
  "paymentWait.qerko.step.finishing": "Dokončuji platbu…",
  "paymentWait.qerko.step.waitingForCard": "Čekám na kartu…",
  "paymentWait.qerko.step.waitingForCustomer": "Čekám na zákazníka…",
  "paymentWait.qerko.step.waitingForPin": "Zákazník zadává PIN…",
  "paymentWait.qerko.unresolved":
    "Výsledek posledního pokusu není znám, karta tedy mohla být strhnutá. Před dalším pokusem zkontrolujte terminál a historii plateb v Qerku.",
  "paymentWait.qrCopied": "Obsah QR kódu zkopírován.",
  "paymentWait.qrCopyFailed": "Obsah QR kódu se nepodařilo zkopírovat.",
  "paymentWait.qrFormat.payBySquare1_0_0": "Pay by square 1.0 (Slovensko)",
  "paymentWait.qrFormat.payBySquare1_2_0": "Pay by square 1.2 (Slovensko)",
  "paymentWait.qrFormat.spayd": "SPAYD (Česko)",
  "paymentWait.qrFormatShort.payBySquare1_0_0": "SK 1.0",
  "paymentWait.qrFormatShort.payBySquare1_2_0": "SK 1.2",
  "paymentWait.qrFormatShort.spayd": "CZ",
  "paymentWait.scanOrTap": "Naskenujte a zaplaťte",
  "paymentWait.wakeLockUnsupported":
    "Tento prohlížeč neumí automaticky udržet obrazovku zapnutou.",
  "refund.created": "Vratka je zaznamenaná.",
  "refund.dialog.method.qerkoTerminal": "Zpět na kartu přes terminál",
  "refund.dialog.method.qerkoTerminalTid": "Zpět na kartu na terminálu {tid}",
  "refund.dialog.method.cardSwitchio": "Zpět na kartu přes SwitchioPay",
  "refund.outcome.reversal":
    "Terminál platbu vezme zpět celou, karta není potřeba.",
  "refund.outcome.card": "Peníze se vrátí na kartu, kterou zákazník platil.",
  "refund.outcome.qerkoPayment": "Qerko vrátí zákazníkovi celou platbu.",
  "refund.outcome.cashRegister": "Vydejte zákazníkovi {amount} z pokladny.",
  "refund.outcome.cashRegisterRounded":
    "Vydejte zákazníkovi {amount} z pokladny, zaokrouhleno na celé koruny.",
  "refund.outcome.outside": "Vrácení jen zaznamenáme, peníze vracíte jinde.",
  "refund.page.title": "Vrátit peníze",
  "refund.page.empty": "Z této platby už nejde nic vrátit.",
  "refund.page.choice.whole": "Celou platbu",
  "refund.page.choice.whole.tipIncluded": "vč. spropitného {amount}",
  "refund.page.choice.part": "Část",
  "refund.page.choice.part.left": "zbývá {amount}",
  "refund.page.choice.tip": "Jen spropitné",
  "refund.page.amount.label": "Kolik",
  "refund.page.method.qerkoPayment": "Zpět přes Qerko",
  "refund.page.qerko.done": "Peníze se vrátily na kartu.",
  "refund.page.switchio.waiting": "Dokončete vrácení ve SwitchioPay.",
  "refund.switchio.done": "Peníze se vrátily na kartu.",
  "refund.switchio.pending": "Vracím na kartu přes SwitchioPay",
  "refund.switchio.pendingElsewhere":
    "Čeká se na SwitchioPay na jiném zařízení. Pokud už to zařízení není k dispozici, zkontrolujte vrácení ve SwitchioPay a upozornění zavřete.",
  "refund.switchio.unresolved":
    "Výsledek vrácení na kartu není známý, peníze se tedy možná už vrátily. Před dalším vrácením to zkontrolujte ve SwitchioPay.",
  "refund.switchio.failed": "Terminál vrácení na kartu zamítl.",
  "refund.switchio.check": "Zjistit stav ve SwitchioPay",
  "refund.switchio.dismissPending.title": "Zavřít vrácení?",
  "refund.switchio.dismissPending.description":
    "Druhé zařízení ho ještě může ohlásit. Pokud se peníze vrátily, vrácení se pak zapíše i tak.",
  "refund.switchio.dismissPending.confirm": "Zavřít",
  "refund.switchio.dismissPending.cancel": "Zpět",
  "refund.switchio.error.notAvailable":
    "Tuto platbu nelze vrátit na kartu: terminál k ní nevrátil identifikátor potřebný pro vrácení.",
  "refund.switchio.error.running":
    "Jiné vrácení této platby na kartu ještě není vyřízené.",
  "refund.switchio.error.notStarted":
    "SwitchioPay je zaneprázdněný nebo není připravený. Nic se nevrátilo, zkuste to znovu.",
  "refund.switchio.error.otherDevice":
    "Stav ve SwitchioPay může zjistit jen zařízení, které vrácení spustilo.",
  "refund.switchio.restored.unusable":
    "Výsledek vrácení na kartu z doby před restartem aplikace se nepodařilo zpracovat. Zkontrolujte vrácení ve SwitchioPay.",
  "refund.switchio.reversalDeclined.title":
    "Terminál už platbu nemůže stornovat",
  "refund.switchio.reversalDeclined.description":
    "Dávka byla nejspíš už uzavřena. Peníze ale můžete vrátit na kartu, kterou zákazník platil. Vrátit je?",
  "refund.switchio.reversalDeclined.confirm": "Vrátit na kartu",
  "refund.switchio.reversalDeclined.cancel": "Zpět",
  "refund.qerko.dismiss": "Zavřít",
  "refund.qerko.dismissUnresolved": "Zkontroloval(a) jsem, zavřít",
  "refund.qerko.error.notAvailable":
    "Tato platba nebyla přijata na terminálu Qerko, takže ji nelze vrátit na kartu.",
  "refund.qerko.error.running":
    "Další vrácení této platby na kartu stále čeká na terminál.",
  "refund.qerko.error.terminalNotActivated":
    "Terminál, na kterém platba proběhla, není v Qerku aktivovaný. Refund na kartu lze provést jen na něm, požádejte proto podporu Qerko o jeho opětovnou aktivaci.",
  "refund.qerko.error.terminalNotConnected":
    "Terminál, na kterém platba proběhla, není připojený. Refund na kartu lze provést jen na něm, připojte ho a zkuste to znovu.",
  "refund.qerko.error.unknownTerminal":
    "Qerko terminál, na kterém platba proběhla, nezná. Refund na kartu lze provést jen na něm, kontaktujte proto podporu Qerko.",
  "refund.qerko.failed.cancelled":
    "Vrácení na kartu bylo zrušeno na terminálu.",
  "refund.qerko.failed.declined": "Terminál vrácení na kartu zamítl.",
  "refund.qerko.pending": "Vracím na kartu",
  "refund.qerko.unresolved":
    "Výsledek vrácení na kartu není znám, karta tedy mohla být vrácená. Před dalším vrácením zkontrolujte terminál a Qerko.",
  "refund.tipCreated": "Spropitné vráceno.",
  "refund.error.tip": "Spropitné této platby už je vrácené.",
  "refund.dialog.tipHint": "Bez spropitného {amount}, to se vrací zvlášť.",
  "refund.dialog.amount.invalid": "Zadejte částku nejvýš {amount}.",
  "refund.dialog.amount.label": "Vracená částka",
  "refund.dialog.confirm": "Vrátit {amount}",
  "refund.dialog.confirmEmpty": "Vrátit",
  "refund.dialog.items.available": "Nejvýš {quantity}",
  "refund.dialog.items.decrease": "Méně: {name}",
  "refund.dialog.items.increase": "Více: {name}",
  "refund.dialog.method.cashRegister": "Hotově z pokladny",
  "refund.dialog.method.label": "Jak peníze vracíte",
  "refund.dialog.method.outside":
    "Mimo {appName}, třeba na platebním terminálu",
  "refund.dialog.mode.amount": "Částka",
  "refund.dialog.mode.items": "Položky",
  "refund.dialog.mode.label": "Co vracíte",
  "refund.error.amount": "Částka je vyšší, než kolik zbývá vrátit.",
  "refund.error.cashRegister": "Pro tuto měnu tu není pokladna.",
  "refund.error.items": "Tyto položky už vrátit nejde.",
  "refund.error.notPaid": "Vrátit jde jen zaplacenou platbu.",
  "refund.state.full": "Vráceno {amount}",
  "refund.state.partial": "Částečně vráceno {amount}",
  "paymentDetail.paymentMethod.lightningAddress": "Lightning adresa",
  "paymentWait.method.lightningAddress": "Lightning",
  "paymentWait.preparing.lightningAddress": "Žádám peněženku o invoice...",
  "paymentWait.lightningAddress.unverified":
    "Peněženka hlásí invoice zaplacený, ale neposlala důkaz platby. Než vydáte zboží, zkontrolujte peněženku.",
  "paymentWait.monetaWatch.watching": "Čekám na platbu z banky…",
  "paymentWait.monetaWatch.unreachable":
    "Banka neodpovídá. {appName} to zkouší dál.",
  "paymentWait.monetaWatch.unauthorized":
    "Banka odmítla token MONETA, převod se automaticky nekontroluje.",
  "paymentWait.monetaWatch.openSettings": "Nastavení MONETA",
  "paymentWait.monetaWatch.rateLimited":
    "Dnešní dotazy do banky jsou vyčerpané. Potvrďte převod ručně.",
  "paymentDetail.transaction.preimage": "Důkaz platby (preimage)",
  "paymentDetail.facts.cashReceived": "přijato {amount}",
  "paymentDetail.facts.cashChange": "vráceno {amount}",
  "paymentDetail.facts.variableSymbol": "VS {symbol}",
  "paymentDetail.paidLines.billTitle": "Účet v době platby",
  "paymentDetail.paidLines.soldTitle": "Prodáno",
  "paymentDetail.paidLines.thisPayment": "Zaplaceno touto platbou",
  "paymentDetail.paidLines.title": "Co tato platba zaplatila",
  "paymentDetail.paidLines.liveNote":
    "Aktuální položky účtu: platba je starší než záznam toho, co zaplatila.",
  "paymentDetail.billProgress.summary":
    "Zaplaceno {paid} z {total} · zbývá {remaining}",
  "paymentDetail.hero.today": "dnes {time}",
  "paymentDetail.hero.tipIncluded": "včetně spropitného {amount}",
  "paymentDetail.hero.expires": "vyprší v {time}",
  "paymentDetail.hero.expiresIn": "za {minutes} min",
  "paymentDetail.hero.canceled": "zrušena {time}",
  "paymentDetail.menu.more": "Další akce",
  "paymentDetail.menu.copyId": "Kopírovat ID",
  "paymentDetail.history.title": "Průběh",
  "paymentDetail.history.created": "Platba vytvořena",
  "paymentDetail.history.canceled": "Zrušena",
  "paymentDetail.history.eetConfirmed": "EET potvrzeno",
  "paymentDetail.history.technical.payment": "Platba",
  "paymentWait.method.bitcoin": "Bitcoin",
  "refundDetail.title": "Vrácení",
  "refundDetail.notFound": "Vrácení nenalezeno.",
  "refundDetail.payment": "Platba",
  "refundDetail.what": "Co",
  "refundDetail.what.goods": "Zboží",
  "refundDetail.device": "Zařízení",
  "refundDetail.id": "ID vrácení",
  "refundDetail.cash.title": "Hotovost",
  "refundDetail.cash.handed": "Vydáno z pokladny",
  "refundDetail.cash.rounding": "Zaokrouhlení",
  "refundDetail.card.title": "Na kartu",
  "refundDetail.card.kind": "Způsob",
  "refundDetail.card.kind.reversal": "Platba stornována na terminálu",
  "refundDetail.card.kind.referralRefund": "Vráceno na kartu",
  "refundDetail.card.transactionId": "ID transakce terminálu",
  "refundDetail.card.authCode": "Autorizační kód",
  "refundDetail.card.sequenceNumber": "Pořadové číslo",
  "refundDetail.card.terminalId": "Terminál (TID)",
  "refundDetail.qerko.title": "Přes Qerko",
  "refundDetail.qerko.description":
    "Platbu zrušilo Qerko a peníze vrátilo zákazníkovi.",
  "refundDetail.correction.title": "Opravný doklad",
  "refundDetail.correction.offered":
    "Toto vrácení bylo zaznamenáno dřív, než aplikace začala vystavovat opravné doklady. Pokud jste doklad už neopravili mimo aplikaci, vystavte opravný doklad zde.",
  "refundDetail.correction.issue": "Vystavit opravný doklad",
  "refundDetail.correction.issuedBy.device":
    "Opravný doklad k tomuto vrácení vystaví zařízení {device}.",
  "refundDetail.correction.issuedBy.noDevice":
    "Opravný doklad k tomuto vrácení žádné zařízení samo nevystaví. Vystavte ho zde, až to aplikace nabídne.",
  "refundDetail.correction.issuedBy.otherDevice":
    "Opravný doklad k tomuto vrácení vystaví jiné zařízení.",
  "refundDetail.correction.issuedBy.thisDevice":
    "Opravný doklad vystaví toto zařízení.",
  "refundDetail.correction.notIssuedBy.device":
    "Zařízení {device} opravný doklad k tomuto vrácení nevystavilo.",
  "refundDetail.correction.notIssuedBy.noDevice":
    "Opravný doklad k tomuto vrácení nevystavilo žádné zařízení.",
  "refundDetail.correction.notIssuedBy.otherDevice":
    "Jiné zařízení opravný doklad k tomuto vrácení nevystavilo.",
  "refundDetail.correction.notIssuedBy.thisDevice":
    "Toto zařízení opravný doklad nevystavilo.",
  "refundDetail.correction.unreadable":
    "Opravný doklad k tomuto vrácení tato verze aplikace neumí přečíst. Aktualizujte aplikaci.",
  "refundDetail.lines.title": "Položky",
  "closing.close": "Uzávěrka",
  "closing.countAndAmount": "{count}× · {amount}",
  "closing.number": "Uzávěrka {number}",
  "closing.syncing": "Synchronizuje se",
  "closing.takenTwice": "Uzavřeno dvakrát",
  "closing.late": "Opožděný",
  "closing.unclosed.title": "Neuzavřené pohyby",
  "closing.unclosed.empty": "Všechny pohyby jsou uzavřené.",
  "closing.unclosed.more": "A dalších {count}",
  "closing.reason.nextPress": "Po poslední uzávěrce",
  "closing.reason.documentWaits": "Čeká na doklad",
  "closing.reason.documentUndecided": "Čeká na rozhodnutí o dokladu",
  "closing.reason.twoDocuments": "Má dva doklady",
  "closing.reason.correctionWaits": "Čeká na opravný doklad",
  "closing.reason.underpaid": "Nedoplaceno",
  "closing.reason.canceledWithMoney": "Zrušeno, peníze přišly",
  "closing.kind.sale": "Prodej",
  "closing.kind.refund": "Vrácení",
  "closing.kind.extraMoney": "Platba navíc",
  "closing.kind.correction": "Oprava",
  "closing.doubleTakes.title": "Pohyby ve dvou uzávěrkách",
  "closing.doubleTakes.description":
    "{count}× vstoupil pohyb do dvou uzávěrek, které udělala dvě zařízení bez vzájemného spojení. Další uzávěrka ho opraví.",
  "closing.list.title": "Uzávěrky",
  "closing.list.empty":
    "Zatím žádná uzávěrka. První se zeptá, od kterého dne uzávěrky začínají.",
  "closing.opening.title": "Před zavedením uzávěrek",
  "closing.opening.upTo": "Vše před {day}",
  "closing.opening.description":
    "Uzávěrky začínají dnem {day}. Každý pohyb před tímto dnem sem patří pravidlem a do žádné uzávěrky nevstoupí.",
  "closing.press.title": "Nová uzávěrka",
  "closing.press.action": "Uzavřít",
  "closing.press.startDay": "Uzávěrky začínají dnem",
  "closing.press.startDay.description":
    "Toto je první uzávěrka. Vše před tímto dnem zůstane mimo uzávěrky.",
  "closing.press.takeover.title": "Uzávěrky se dělají na jiném zařízení",
  "closing.press.takeover.description":
    "Poslední uzávěrku {number} udělalo zařízení {device} ({time}). Uzávěrkou zde převezmete uzávěrky na toto zařízení.",
  "closing.press.takeover.action": "Převzít uzávěrky a uzavřít zde",
  "closing.press.syncing.title":
    "Poslední uzávěrka se sem ještě nesynchronizovala",
  "closing.press.syncing.description":
    "Ještě tu nemusí být všechny její pohyby, takže tato uzávěrka by mohla některé z nich vzít znovu. Počkejte, až se synchronizuje, a pak uzavřete. Pokud se nesynchronizuje nikdy, protože zařízení, které ji udělalo, už není, nebo toto zařízení přišlo o data, může majitel přesto uzavřít; pohyb vzatý dvakrát opraví další uzávěrka.",
  "closing.press.closeAnyway": "Přesto uzavřít",
  "closing.press.confirm.title": "Provést uzávěrku?",
  "closing.press.confirm.description":
    "Uzávěrka {number} uzavře vše, co je zde vidět. Uzávěrku nelze vrátit.",
  "closing.press.confirm.cancel": "Zrušit",
  "closing.press.error.invalidStartDay":
    "Zvolte den začátku, který není po dnešku.",
  "closing.press.error.lastClosingNotSynced":
    "Poslední uzávěrka se do tohoto zařízení ještě celá nesynchronizovala. Počkejte na ni a pak uzavřete.",
  "closing.press.error.closingDeviceIsAnother":
    "Mezitím udělalo uzávěrku jiné zařízení. Prohlédněte si uzávěrku znovu a pak uzavřete.",
  "closing.press.error.closingIdTaken":
    "Uzávěrka s tímto číslem se do tohoto zařízení ještě synchronizuje. Počkejte na ni a pak uzavřete.",
  "closing.totals.title": "Tržba",
  "closing.totals.empty": "Není co uzavřít.",
  "closing.totals.total": "Celkem",
  "closing.totals.goods": "Zboží",
  "closing.totals.tips": "Spropitné",
  "closing.totals.rounding": "Zaokrouhlení",
  "closing.totals.overpayment": "Zaplaceno nad zboží",
  "closing.totals.late": "Dosynchronizováno později",
  "closing.vat.title": "DPH podle sazby a dne plnění",
  "closing.vat.rate": "{rate} %",
  "closing.vat.noRate": "Bez DPH",
  "closing.vat.value": "{total} (DPH {tax})",
  "closing.devices.title": "Podle zařízení",
  "closing.devices.app": "Spárováno aplikací",
  "closing.devices.unknown": "Neznámé zařízení",
  "closing.cash.title": "Hotovost",
  "closing.cash.movement": "Pohyb hotovosti",
  "closing.cash.none": "Žádný",
  "closing.ownerDeposit.title": "Vklad majitele za bitcoin",
  "closing.ownerDeposit.confirmed": "Vloženo do pokladny",
  "closing.ownerDeposit.owed": "Dluží majitel",
  "closing.ownerDeposit.carried": "Z toho {amount} z dřívějších uzávěrek",
  "closing.ownerDeposit.confirm": "Majitel vložil {amount} do pokladny",
  "closing.ownerDeposit.description":
    "Přijatý bitcoin patří majiteli, který jeho hodnotu vloží v hotovosti do pokladny. Bez potvrzení zůstane dlužný a převezme ho další uzávěrka.",
  "closing.documents": "Doklady",
  "closing.heldBack.title": "Zadržené",
  "closing.corrections.title": "Opravy",
  "closing.entries.title": "Pohyby",
  "closing.entries.empty":
    "Žádný pohyb této uzávěrky zatím na tomto zařízení není.",
  "closing.detail.title": "Uzávěrka",
  "closing.detail.notFound": "Tato uzávěrka na tomto zařízení není.",
  "closing.detail.unreadable":
    "Tato verze aplikace tuto uzávěrku neumí přečíst. Aktualizujte aplikaci.",
  "closing.detail.syncing":
    "Na tomto zařízení je zatím {synced} z {count} pohybů této uzávěrky, zbytek se ještě synchronizuje.",
  "closing.detail.device": "Zařízení",
  "closing.detail.takenOverFrom": "Převzato od",
  "closing.detail.previous": "Předchozí uzávěrka",
  "closing.payment.title": "Uzávěrka",
  "closing.payment.in": "V uzávěrce {number}",
  "closing.payment.inReturned": "Vrácené peníze, v uzávěrce {number}",
  "closing.payment.inCorrected": "Podruhé v uzávěrce {number}, opraveno",
  "closing.payment.inUncorrected":
    "Podruhé v uzávěrce {number}, další uzávěrka to opraví",
  "closing.payment.unclosed": "Zatím neuzavřeno · {reason}",
  "closing.payment.noClosings":
    "Neuzavřeno, zatím nebyla provedena žádná uzávěrka",
  "closing.export.title": "Export pro účetní",
  "closing.export.period": "Období",
  "closing.export.detail": "Podrobnost",
  "closing.export.detail.summary": "Souhrn po dnech",
  "closing.export.detail.records": "Jednotlivé záznamy",
  "closing.export.detail.help": "Co znamená podrobnost",
  "closing.export.detail.help.summary":
    "Souhrn po dnech – tržby každého dne sečtené podle druhu dokladu, způsobu platby a sazby DPH, k zaúčtování denních tržeb. Faktury na firmy a jejich opravy jsou na samostatných řádcích s odběratelem, aby se nezaúčtovaly dvakrát. Soubor má vždy sloupce všech sazeb DPH podle nastavení. Účtenku, kterou později nahradila faktura, vrací záporný řádek v exportu s fakturou, s dnem plnění účtenky, takže export může obsahovat řádky z dřívějšího měsíce.",
  "closing.export.detail.help.records":
    "Jednotlivé záznamy – každý doklad zvlášť, s odběratelem, DIČ a opravovaným dokladem. Použijte je pro kontrolní hlášení.",
  "closing.export.period.lastMonth": "Minulý měsíc",
  "closing.export.period.thisMonth": "Tento měsíc",
  "closing.export.period.day": "Den",
  "closing.export.period.custom": "Vlastní",
  "closing.export.from": "Od",
  "closing.export.to": "Do",
  "closing.export.documents": "Doklady",
  "closing.export.file": "Soubor",
  "closing.export.error.notCzechBusiness":
    "Export pro účetní je jen pro podnik v Česku.",
  "closing.export.failed": "Export se nezdařil.",
  "closing.export.saved": "Exportováno.",
  "closing.export.cancel": "Zrušit",
  "closing.export.submit": "Exportovat",
} satisfies Record<keyof typeof enPayment, string>
