export const enPayment = {
  "payment.create.billTotalNotPositive":
    "This bill comes to zero or less, so there is nothing to charge.",
  "payment.create.keypadTileStale":
    "An item on the keypad has changed. Check the keypad and try again.",
  "payment.create.error": "Could not create the payment.",
  "payment.status.canceled": "Canceled",
  "payment.status.expired": "Expired",
  "payment.status.paid": "Paid",
  "payment.status.pending": "Pending",
  "documentQuestion.issue.title": "Issue a tax document?",
  "documentQuestion.eet.title": "Report to EET?",
  "documentQuestion.closeNote":
    "You can close this question; the payment is taken. The document can also be decided later in the payment detail.",
  "documentQuestion.answer.withoutDocument": "Without document",
  "documentQuestion.answer.document": "Document",
  "documentQuestion.answer.documentPlusEet": "Document + EET",
  "documentQuestion.answer.documentAndEet": "Document and EET",
  "documentQuestion.answer.withoutEet": "Without EET",
  "documentQuestion.answer.reportEet": "Report to EET",
  "documentQuestion.answer.issue": "Issue a document",
  "documentQuestion.answer.issueAndReport":
    "Issue a document and report to EET",
  "documentQuestion.later.notice":
    "This payment waits for a decision on its tax document",
  "documentQuestion.later.open": "Decide on the document",
  "documentQuestion.detail.document":
    "This payment waits for a decision whether it gets a tax document; closings count it once that is decided.",
  "documentQuestion.detail.eet":
    "This payment waits for a decision whether it is reported to EET.",
  "documentQuestion.detail.declined":
    "This payment gets no tax document, but you can still issue one.",
  "documentQuestion.nextTime.title.cash": "Next time for cash payments:",
  "documentQuestion.nextTime.title.card": "Next time for card payments:",
  "documentQuestion.nextTime.title.transfer": "Next time for bank transfers:",
  "documentQuestion.nextTime.title.bitcoin": "Next time for bitcoin payments:",
  "documentQuestion.nextTime.title.qerkoPayment":
    "Next time for Qerko payments:",
  "documentQuestion.nextTime.description":
    "Saved to Settings → Receipts. Close this and the next payment asks again.",
  "documentQuestion.nextTime.ask": "Ask again",
  "documentQuestion.nextTime.always": "Always",
  "documentQuestion.nextTime.never": "Never",
  "documentQuestion.hint.withoutDocument": "The payment is only recorded.",
  "documentQuestion.hint.document": "A tax document is issued.",
  "documentQuestion.hint.withoutEet":
    "A document is issued, not reported to EET.",
  "documentQuestion.hint.withEet": "A document is issued and reported to EET.",
  "documentQuestion.nextTime.hint.ask": "The next payment asks again.",
  "documentQuestion.nextTime.hint.always":
    "Every such payment gets this answer.",
  "documentQuestion.nextTime.hint.never": "Such payments are only recorded.",
  "documentQuestion.accessAction": "Decide on a payment's document",
  "paymentDetail.card.title": "Card payment",
  "paymentDetail.card.brand": "Card",
  "paymentDetail.card.maskedPan": "Card number",
  "paymentDetail.card.authCode": "Authorization code",
  "paymentDetail.card.transactionId": "Terminal transaction ID",
  "paymentDetail.card.terminalId": "Terminal (TID)",
  "paymentDetail.cashReceived": "Received in cash {amount}",
  "paymentDetail.taxDocument.afterReceipt.correctOutsideApp":
    "A refund was corrected against the receipt a tax document replaced. Correct the tax document outside the app.",
  "paymentDetail.taxDocument.afterReceipt.issue": "Issue a tax document",
  "paymentDetail.taxDocument.afterReceipt.notReplaceable":
    "A tax document can no longer replace this receipt.",
  "paymentDetail.taxDocument.afterReceipt.offer":
    "A buyer who asks for a tax document can still get one for this payment.",
  "paymentDetail.taxDocument.afterReceipt.issueOutsideApp":
    "A tax document for this payment cannot be issued in the app. If a buyer asks for one, issue it outside the app.",
  "paymentDetail.taxDocument.broughtLess":
    "The payment brought less than it asked, so no document was issued.",
  "paymentDetail.taxDocument.buyer.aresFilled":
    "Filled in from ARES. Check the buyer.",
  "paymentDetail.taxDocument.buyer.aresReading": "Reading the buyer from ARES…",
  "paymentDetail.taxDocument.buyer.aresUnknown":
    "ARES knows no business with this IČO. Type the buyer yourself.",
  "paymentDetail.taxDocument.buyer.aresUnreachable":
    "ARES could not be read. Type the buyer yourself.",
  "paymentDetail.taxDocument.buyer.vatNumber": "VAT number (DIČ, optional)",
  "paymentDetail.taxDocument.buyer.registrationNumber":
    "Company ID (IČO, optional)",
  "paymentDetail.taxDocument.buyer.registrationNumberDescription":
    "The buyer fills in from ARES, and the IČO is printed.",
  "paymentDetail.taxDocument.buyer.registrationNumberInvalid":
    "This is not a valid IČO. Correct it or clear it.",
  "paymentDetail.taxDocument.buyer.name": "Registered name",
  "paymentDetail.taxDocument.buyer.save": "Save the buyer",
  "paymentDetail.taxDocument.buyer.address": "Registered office",
  "paymentDetail.taxDocument.buyer.title": "Buyer",
  "paymentDetail.taxDocument.cancel": "Cancel this document",
  "paymentDetail.taxDocument.twoNotCancellable":
    "This payment has two documents. Both stand as issued, and neither can be cancelled here. Correct the surplus one outside the app.",
  "paymentDetail.taxDocument.surplusCorrection":
    "The corrective document {number} is a surplus: it corrects a refund or a cancel a second time, or more than its document listed. Correct it outside the app.",
  "paymentDetail.taxDocument.cancelConfirm.title": "Cancel this document?",
  "paymentDetail.taxDocument.cancelConfirm.description":
    "The document {number} gets a corrective document for its whole amount, issued on this device. The document itself stays as issued.",
  "paymentDetail.taxDocument.cancelConfirm.confirm": "Cancel the document",
  "paymentDetail.taxDocument.cancelConfirm.cancel": "Keep it",
  "paymentDetail.taxDocument.chooseRates": "Choose the VAT rate",
  "paymentDetail.taxDocument.digitalReceipt": "Digital receipt",
  "paymentDetail.taxDocument.digitalReceipt.toPhone": "Receipt to phone",
  "paymentDetail.taxDocument.digitalReceipt.sending": "Sending…",
  "paymentDetail.taxDocument.digitalReceipt.scan":
    "Scan with your phone's camera",
  "paymentDetail.taxDocument.digitalReceipt.notPublished":
    "The receipt could not be sent. Try again, or print it instead.",
  "paymentDetail.taxDocument.digitalReceipt.retry": "Try again",
  "paymentDetail.taxDocument.digitalReceipt.copyLink": "Copy link",
  "paymentDetail.taxDocument.digitalReceipt.linkCopied": "Link copied.",
  "paymentDetail.taxDocument.digitalReceipt.linkCopyFailed":
    "Could not copy the link.",
  "paymentDetail.taxDocument.dueWithin15Days":
    "A tax document is due within 15 days of the payment.",
  "paymentDetail.taxDocument.inputFromNewerApp":
    "This document was started in a newer version of {appName}. Update the app to change it.",
  "paymentDetail.taxDocument.issueHere": "Issue here",
  "paymentDetail.taxDocument.issuedBy.device":
    "This payment's document is issued by the device {device}.",
  "paymentDetail.taxDocument.issuedBy.noDevice":
    "No device issues this payment's document by itself. Issue it here once the app offers it.",
  "paymentDetail.taxDocument.issuedBy.otherDevice":
    "This payment's document is issued by another device.",
  "paymentDetail.taxDocument.issuedBy.thisDevice":
    "The document is issued by this device.",
  "paymentDetail.taxDocument.items.amount": "Amount of {name}",
  "paymentDetail.taxDocument.items.confirm.cancel": "Back",
  "paymentDetail.taxDocument.items.confirm.confirm": "Save them",
  "paymentDetail.taxDocument.items.confirm.description":
    "The document lists them for {amount}. Once it is issued, they can no longer change.",
  "paymentDetail.taxDocument.items.confirm.title": "Save these items?",
  "paymentDetail.taxDocument.items.doNotAddUp":
    "The items no longer add up to what the payment paid. Choose them again.",
  "paymentDetail.taxDocument.items.leftAmount":
    "{name}: {amount} of {whole} left",
  "paymentDetail.taxDocument.items.leftPieces":
    "{name}: {quantity} left, {amount}",
  "paymentDetail.taxDocument.items.moreThanLeft": "{name}: more than is left",
  "paymentDetail.taxDocument.items.namedTooMuch":
    "Named {amount} more than the payment paid",
  "paymentDetail.taxDocument.items.noneToName":
    "This payment's document no longer waits for its items.",
  "paymentDetail.taxDocument.items.paidByAnotherPayment":
    "Another payment of the bill has paid some of these items meanwhile. Choose them again.",
  "paymentDetail.taxDocument.items.notAChoice":
    "{name}: enter a quantity or an amount",
  "paymentDetail.taxDocument.items.pieces": "Quantity of {name}",
  "paymentDetail.taxDocument.items.save": "Save the items",
  "paymentDetail.taxDocument.items.stillToName": "Still to name: {amount}",
  "paymentDetail.taxDocument.items.title": "Name what {amount} paid",
  "paymentDetail.taxDocument.moneyAfter":
    "{amount} arrived after the document and has none.",
  "paymentDetail.taxDocument.notCancellable":
    "This document can no longer be cancelled: its payment does not have two documents, or a refund corrected it.",
  "paymentDetail.taxDocument.notIssuedBy.device":
    "This payment's document was not issued by the device {device}.",
  "paymentDetail.taxDocument.notIssuedBy.noDevice":
    "This payment's document was not issued by any device.",
  "paymentDetail.taxDocument.notIssuedBy.otherDevice":
    "This payment's document was not issued by the device that should issue it.",
  "paymentDetail.taxDocument.notIssuedBy.thisDevice":
    "The document was not issued by this device.",
  "paymentDetail.taxDocument.outsideApp":
    "This document cannot be issued in the app. Issue it outside the app.",
  "paymentDetail.taxDocument.outsideAppUnder":
    "This document cannot be issued in the app. Issue it outside the app under number {number}, which EET reports.",
  "paymentDetail.taxDocument.eetNumberMismatch":
    "EET reported this payment's sale under number {saleNumber}, but its document has number {number}, so the document does not show the sale's POK. Sort it out outside the app.",
  "paymentDetail.taxDocument.print": "Print",
  "paymentDetail.taxDocument.printReceipt": "Print receipt",
  "paymentDetail.taxDocument.printFailed":
    "The document did not print. Check the printer in Settings.",
  "paymentDetail.taxDocument.printInBrowser": "Print or save as PDF",
  "paymentDetail.taxDocument.printSent": "Sent to the printer.",
  "paymentDetail.taxDocument.rateOfLine":
    "{name} was sold without a VAT rate. Choose the rate the document lists it at.",
  "paymentDetail.taxDocument.replacedBy": "Replaced by tax document {number}.",
  "paymentDetail.taxDocument.shareFailed": "The document could not be shared.",
  "paymentDetail.taxDocument.sharePdf": "Share as PDF",
  "paymentDetail.taxDocument.sendingToEet": "Sending to EET…",
  "paymentDetail.taxDocument.title": "Document",
  "paymentDetail.taxDocument.two":
    "This payment has two documents. Both stand as issued. Cancel the surplus one.",
  "paymentDetail.taxDocument.unreadable":
    "A document of this payment cannot be read by this version of the app. Update the app.",
  "paymentDetail.taxDocument.wait.buyer":
    "The document waits: above 10 000 Kč it needs its buyer.",
  "paymentDetail.taxDocument.wait.identity":
    "The document waits for the business identity: {values}.",
  "paymentDetail.taxDocument.wait.items":
    "The document waits: the items this payment paid must be named.",
  "paymentDetail.taxDocument.wait.lineWithoutRate":
    "The document waits: no VAT rate on {lines}.",
  "paymentDetail.taxDocument.withoutBuyer.issue": "Issue without a buyer",
  "paymentDetail.taxDocument.withoutBuyer.warning":
    "Without a buyer the guest gets a receipt that is not a tax document, though one can be issued for a buyer afterwards.",
  "paymentDetail.eet.amount": "Amount sent",
  "paymentDetail.eet.cashRegister": "Cash register ID",
  "paymentDetail.eet.eic": "EIČ",
  "paymentDetail.eet.errorCode": "EET error {code}: {message}",
  "paymentDetail.eet.establishment": "Establishment",
  "paymentDetail.eet.extra.description":
    "Money that arrived after the first settlement, or above the payment amount, is reported as its own sale, and refunding it reverses only that sale.",
  "paymentDetail.eet.extra.title": "Extra money in EET {amount}",
  "paymentDetail.eet.lastError": "Last error",
  "paymentDetail.eet.overdue": "Not confirmed within 48 hours of the sale.",
  "paymentDetail.eet.pok": "POK",
  "paymentDetail.eet.receivedAt": "Received by EET",
  "paymentDetail.eet.retry": "Send to EET again",
  "paymentDetail.eet.retry.alreadyConfirmed":
    "EET has already confirmed this sale.",
  "paymentDetail.eet.retry.busy": "This sale is being sent right now.",
  "paymentDetail.eet.waitingForDevice":
    "Until {time}, only the device that took the payment sends it.",
  "paymentDetail.eet.retry.confirmed": "EET confirmed the sale.",
  "paymentDetail.eet.retry.failed": "The sale could not be sent.",
  "paymentDetail.eet.retry.noCertificate":
    "Import the cash-register certificate in EET settings first.",
  "paymentDetail.eet.retry.pending":
    "EET did not answer. The sale will be sent again automatically.",
  "paymentDetail.eet.retry.rejected": "EET rejected the sale again.",
  "paymentDetail.eet.retry.unsupported": "This sale cannot be reported to EET.",
  "paymentDetail.eet.reversal.retry.confirmed": "EET confirmed the reversal.",
  "paymentDetail.eet.reversal.retry.rejected":
    "EET rejected the reversal again.",
  "paymentDetail.eet.reversal.title": "EET reversal {amount}",
  "paymentDetail.eet.reversal.unsupported.disabled":
    "EET was switched off at the refund, so the reversal is not sent.",
  "paymentDetail.eet.reversal.unsupported.environment":
    "EET now runs in another environment than the sale, so the reversal is not sent.",
  "paymentDetail.eet.reversal.unsupported.taxpayer":
    "EET now reports for another taxpayer than the sale, so the reversal is not sent.",
  "paymentDetail.eet.reversal.waiting":
    "Waits until EET confirms the original sale.",
  "paymentDetail.eet.reversal.waitingForDevice":
    "Until {time}, only the device that recorded the refund sends it.",
  "paymentDetail.eet.saleAt": "Time of sale",
  "paymentDetail.eet.sequenceNumber": "Sale number",
  "paymentDetail.eet.test":
    "Sent to the EET test environment only. Not reported to the tax administrator.",
  "paymentDetail.eet.title": "EET",
  "paymentDetail.eet.transactionId": "EET transaction ID",
  "paymentDetail.eet.unsupported":
    "EET accepts sales in Czech crowns only, so this sale was not sent.",
  "paymentDetail.eet.unsupported.beforeProductionStart":
    "The sale was made before reporting to EET production started, so it is not sent.",
  "paymentDetail.eet.warning": "EET warning {code}",
  "paymentDetail.eetLog.extra": "Extra payment {amount}",
  "paymentDetail.eetLog.reversal": "Reversal {amount}",
  "paymentDetail.eetLog.sale": "Sale {amount}",
  "paymentDetail.eetLog.showAll": "Show all ({count})",
  "paymentDetail.eetLog.title": "EET requests",
  "paymentDetail.number": "Payment #{number}",
  "paymentDetail.refunds.action": "Refund money",
  "paymentDetail.refunds.method.cashRegister": "From the cash register",
  "paymentDetail.refunds.method.outside": "Outside {appName}",
  "paymentDetail.refunds.method.qerkoPayment": "In Qerko",
  "refund.qerkoPayment.done": "Qerko refunded the payment.",
  "refund.qerkoPayment.error.notAvailable":
    "This payment cannot be refunded in Qerko: it was not paid there, or part of it is refunded already.",
  "refund.qerkoPayment.error.notCancelled":
    "Qerko did not refund the payment. Try again later.",
  "refund.qerkoPayment.error.unreachable":
    "Qerko could not be reached. Check the connection and try again.",
  "paymentDetail.refunds.method.qerkoTerminal": "To the card",
  "paymentDetail.refunds.method.cardSwitchio": "To the card",
  "paymentDetail.refunds.title": "Refunds",
  "paymentDetail.refunds.tip": "Tip",
  "paymentDetail.tipIncluded": "Includes {amount} tip",
  "paymentDetail.canceledAtValue": "Canceled {date}",
  "paymentDetail.expiresAt": "Expires at {time}",
  "paymentDetail.technical": "Technical details",
  "paymentDetail.id": "Payment ID",
  "paymentDetail.reconciliation.id": "Reconciliation ID",
  "paymentDetail.copy": "Copy {label}",
  "paymentDetail.copied": "Copied.",
  "paymentDetail.copyError": "Could not copy.",
  "paymentDetail.bill.noTable": "No table",
  "paymentDetail.bill.open": "Open bill",
  "paymentDetail.backToPayment": "Back to payment",
  "paymentDetail.bill.coverage.changesTitle": "Changes since this payment",
  "paymentDetail.bill.coverage.delta.overpaid":
    "Paid {amount} more than the bill is worth",
  "paymentDetail.bill.coverage.delta.underpaid": "Still missing {amount}",
  "paymentDetail.bill.coverage.expectedAmount": "Expected",
  "paymentDetail.bill.coverage.overpaid.fact":
    "This bill has been paid for more than it's currently worth.",
  "paymentDetail.bill.coverage.overpaid.factWithReason":
    "This bill has been paid for more than it's currently worth. {reason}",
  "paymentDetail.bill.coverage.overpaid.title": "Overpaid",
  "paymentDetail.bill.coverage.paidAmount": "Paid",
  "paymentDetail.bill.coverage.reason.billLinesChanged":
    "Another device likely changed the bill's items while this payment was already in progress.",
  "paymentDetail.bill.coverage.reason.multiplePayments":
    "This bill involves more than one payment — see the others below.",
  "paymentDetail.bill.coverage.underpaid.fact":
    "This bill isn't fully covered by confirmed payments yet.",
  "paymentDetail.bill.coverage.underpaid.factWithReason":
    "This bill isn't fully covered by confirmed payments yet. {reason}",
  "paymentDetail.bill.coverage.underpaid.title": "Not fully paid",
  "paymentDetail.bill.empty": "This bill has no items.",
  "paymentDetail.bill.table": "Table",
  "paymentDetail.bill.title": "Bill",
  "paymentDetail.bill.total": "Total",
  "paymentDetail.collision.description":
    "This payment was canceled, but a claim for it exists — the money still counts toward the bill. Resolve the collision below.",
  "paymentDetail.collision.markPaid": "Mark as paid",
  "paymentDetail.collision.markPaid.error":
    "Couldn't mark the payment as paid. Try again.",
  "paymentDetail.collision.refund": "Refund",
  "paymentDetail.collision.title": "Canceled, but money arrived",
  "paymentDetail.delete": "Delete payment",
  "paymentDetail.delete.confirm.title": "Delete the payment?",
  "paymentDetail.delete.confirm.description":
    "The payment disappears from the activity. If the customer still pays it, the money will not be matched to it.",
  "paymentDetail.delete.confirm.confirm": "Delete",
  "paymentDetail.delete.confirm.cancel": "Keep",
  "paymentDetail.delete.error.generic": "The payment could not be deleted.",
  "paymentDetail.delete.error.notDeletable":
    "Money has already arrived for the payment, so it cannot be deleted.",
  "paymentDetail.delete.error.attemptOpen":
    "A payment may still be in progress or its result is unknown, so it cannot be deleted.",
  "paymentDetail.deviceId": "Device",
  "paymentDetail.emptyValue": "—",
  "paymentDetail.excessCollision.acknowledge": "Mark as resolved",
  "paymentDetail.excessCollision.acknowledge.error":
    "Couldn't mark the collision as resolved. Try again.",
  "paymentDetail.excessCollision.description":
    "This payment was settled more than once — likely two offline devices each confirmed a different payment method for it. Resolve the collision below.",
  "paymentDetail.excessCollision.title": "Paid more than once",
  "paymentDetail.invalidId": "Invalid payment id.",
  "paymentDetail.notFound": "Payment was not found.",
  "paymentDetail.paymentMethod.card": "Payment card",
  "paymentDetail.qerkoAttempts.title": "In Qerko",
  "paymentDetail.qerkoAttempts.state.started": "Started",
  "paymentDetail.qerkoAttempts.state.processing": "Being confirmed",
  "paymentDetail.qerkoAttempts.state.paid": "Paid",
  "paymentDetail.qerkoAttempts.state.failed": "Did not go through",
  "paymentDetail.qerkoProvider.card": "card",
  "paymentDetail.qerkoProvider.mealTicket": "meal voucher",
  "paymentDetail.qerkoProvider.voucher": "voucher",
  "paymentDetail.qerkoProvider.bankTransfer": "bank transfer",
  "paymentDetail.qerkoProvider.invoice": "invoice",
  "paymentDetail.paymentMethod.qerkoPayment": "Qerko",
  "paymentDetail.paymentMethod.qerkoTerminal": "Payment card (terminal)",
  "paymentDetail.paymentMethod.qerkoTerminalTid":
    "Payment card (terminal {tid})",
  "paymentDetail.paymentMethod.cashu": "Cashu",
  "paymentDetail.paymentMethod.cash": "Cash",
  "paymentDetail.paymentMethod.iban": "IBAN",
  "paymentDetail.paymentMethod.onchain": "On-chain",
  "paymentDetail.paymentMethod.spark": "Lightning",
  "paymentDetail.reconciliation.source.auto": "Auto",
  "paymentDetail.reconciliation.source.manual": "Manual",
  "paymentDetail.reconciliations": "Reconciliations",
  "paymentDetail.reconciliations.empty":
    "No transaction has been reconciled with this payment yet.",
  "paymentDetail.tipAmount": "Tip",
  "paymentDetail.title": "Payment detail",
  "paymentDetail.transaction.account": "Account",
  "paymentDetail.transaction.amount": "Transaction amount",
  "paymentDetail.transaction.bankReference": "Bank reference",
  "paymentDetail.transaction.id": "Transaction",
  "paymentDetail.transaction.note": "Note",
  "paymentDetail.transaction.occurredAt": "Occurred at",
  "paymentDetail.transaction.paymentHash": "Payment hash",
  "paymentDetail.transaction.recordedAt": "Recorded at",
  "paymentDetail.transaction.source": "Transaction source",
  "paymentDetail.transaction.sparkTransferId": "Spark transfer",
  "paymentDetail.transaction.variableSymbol": "Variable symbol",
  "paymentDetail.updatedAt": "Updated at",
  "paymentHistory.billOverpaid": "Bill overpaid",
  "paymentHistory.billUnderpaid": "Bill underpaid",
  "paymentHistory.documentNotIssued": "Document not issued",
  "paymentHistory.documentWaits": "Document waits",
  "paymentHistory.documentUndecided": "Document awaits a decision",
  "paymentHistory.filter.all": "All",
  "paymentHistory.filter.undecided": "Awaiting a document · {count}",
  "paymentHistory.surplusCorrection": "Surplus correction",
  "paymentHistory.twoDocuments": "Two documents",
  "paymentHistory.empty.description":
    "Created payment requests will appear here.",
  "paymentHistory.empty.title": "No payments yet",
  "paymentHistory.payment": "Payment",
  "paymentHistory.paymentNumber": "Payment #{number}",
  "paymentHistory.tip": "incl. {amount} tip",
  "paymentHistory.title": "Payment history",
  "paymentTip.continue": "Continue to payment",
  "paymentTip.creating": "Creating payment...",
  "paymentTip.custom.actionDescription": "Enter amount",
  "paymentTip.custom.label": "Custom tip",
  "paymentTip.custom.orderTotal": "Order total {amount}",
  "paymentTip.fixedAmounts": "Fixed amount tips",
  "paymentTip.invalidLink": "Invalid tip link.",
  "paymentTip.none": "No tip",
  "paymentTip.orderTotal": "Order total",
  "paymentTip.percentages": "Percentage tips",
  "paymentTip.title": "Would you like to add a tip?",
  "paymentTip.staff.title": "Customer pays in total",
  "paymentTip.staff.tip": "Tip +{amount} · {share}",
  "paymentTip.staff.belowOrder": "Less than the order",
  "paymentTip.staff.roundedTotals": "Rounded totals",
  "paymentTip.staff.charge": "Charge {amount}",
  "paymentTip.staff.chargeNoTip": "No tip · {amount}",
  "paymentTip.staff.atLeast": "Enter at least {amount}",
  "paymentTip.staff.confirm.title": "Charge {amount}?",
  "paymentTip.staff.confirm.description":
    "The tip of {tip} is {share} of the order.",
  "paymentTip.staff.confirm.confirm": "Charge {amount}",
  "paymentTip.staff.confirm.cancel": "Fix the amount",
  "paymentWait.back": "Back to terminal",
  "paymentWait.boltCard.awaitingSettlement":
    "Card accepted, waiting for the payment...",
  "paymentWait.boltCard.disabled":
    "NFC is off. Turn it on to accept Bolt Cards.",
  "paymentWait.boltCard.enable": "Turn on NFC",
  "paymentWait.boltCard.error.amountOutOfRange":
    "The amount is outside this card's limit.",
  "paymentWait.boltCard.error.generic":
    "Could not pay with the card. Tap it again.",
  "paymentWait.boltCard.error.network":
    "Could not reach the card's service. Check the connection and tap again.",
  "paymentWait.boltCard.error.notPayable":
    "This payment can no longer be paid.",
  "paymentWait.boltCard.error.rejected": "The card was declined: {reason}",
  "paymentWait.boltCard.error.timeout":
    "The card did not pay in time. Tap it again or use another method.",
  "paymentWait.boltCard.error.unsupportedCard": "This card is not a Bolt Card.",
  "paymentWait.boltCard.processing": "Reading the card...",
  "paymentWait.boltCard.ready": "Or tap a Bolt Card",
  "paymentWait.cancel": "Cancel payment",
  "paymentWait.cancelError": "Could not cancel the payment.",
  "paymentWait.cancelUnresolved.cancel": "Back",
  "paymentWait.cancelUnresolved.confirm": "Cancel payment",
  "paymentWait.cancelUnresolved.description":
    "The result of the last card attempt ({transactionId}) is unknown and the card may already have been charged. Cancel the payment only after checking on the terminal that it did not go through.",
  "paymentWait.cancelUnresolved.title": "Cancel the payment?",
  "paymentWait.canceled": "This payment was canceled.",
  "paymentWait.cardPaid.action": "Pay with payment card",
  "paymentWait.cardPaid.check": "Ask SwitchioPay",
  "paymentWait.cardPaid.check.paid":
    "SwitchioPay confirmed a card payment whose result was unknown.",
  "paymentWait.cardPaid.check.unresolved":
    "SwitchioPay did not confirm the payment. Check the transaction in SwitchioPay before trying again.",
  "paymentWait.cardPaid.check.otherDevice":
    "Only the device that started this payment can ask its SwitchioPay.",
  "paymentWait.cardPaid.error.busy":
    "SwitchioPay is busy. Nothing was charged; try again in a moment.",
  "paymentWait.cardPaid.error.declined":
    "Payment by payment card did not go through.",
  "paymentWait.cardPaid.error.generic":
    "Could not take payment by payment card.",
  "paymentWait.cardPaid.error.demo":
    "A real card payment cannot be taken in a demo account.",
  "paymentWait.cardPaid.error.unavailable":
    "The SwitchioPay terminal app is not available on this device.",
  "paymentWait.cardPaid.error.unreadable":
    "The terminal did not report a readable result. Check the transaction in SwitchioPay before trying again.",
  "paymentWait.cardPaid.error.notPayable":
    "This payment can no longer be paid by card.",
  "paymentWait.cardPaid.pending": "Waiting for the terminal...",
  "paymentWait.cardPaid.prompt": "Accept payment by payment card",
  "paymentWait.cardPaid.unavailable":
    "Card terminal is not attached to this payment.",
  "paymentWait.cardPaid.restored.paid":
    "Card payment settled after the app restarted.",
  "paymentWait.cardPaid.restored.unresolved":
    "A card payment result from before the app restarted could not be processed. Check the transaction in SwitchioPay.",
  "paymentWait.cardPaid.retryUnresolved.cancel": "Back",
  "paymentWait.cardPaid.retryUnresolved.confirm": "Charge again",
  "paymentWait.cardPaid.retryUnresolved.description":
    "The result of the last attempt ({transactionId}) is unknown and the card may already have been charged. Charge again only after checking in SwitchioPay that it did not go through.",
  "paymentWait.cardPaid.retryUnresolved.title": "Charge the card again?",
  "paymentWait.cardPaid.unresolved":
    "The result of the last attempt ({transactionId}) is unknown. Check the transaction in SwitchioPay before trying again.",
  "paymentWait.cardManual.action": "Card payment went through",
  "paymentWait.cardManual.pending": "Saving...",
  "paymentWait.cardManual.confirm.title": "Did the card payment go through?",
  "paymentWait.cardManual.confirm.description":
    "Confirm only once the terminal has approved the payment. It will be saved as paid by card.",
  "paymentWait.cardManual.confirm.confirm": "Yes, it went through",
  "paymentWait.cardManual.confirm.cancel": "Back",
  "paymentWait.cardManual.error.generic": "Could not mark the payment as paid.",
  "paymentWait.cardManual.error.disabled":
    "Confirming card payments by hand is turned off.",
  "paymentWait.cardManual.error.canceled": "The payment was canceled.",
  "paymentWait.cashPaid.action": "Mark as paid",
  "paymentWait.cashPaid.difference": "Difference from the charge: {amount}",
  "paymentWait.cashPaid.error": "Could not mark the payment as paid.",
  "paymentWait.cashPaid.notPayable":
    "Cash cannot take this payment: rounded for cash, it comes to zero.",
  "paymentWait.cashPaid.pending": "Marking paid...",
  "paymentWait.cashPaid.prompt": "Accept cash payment",
  "paymentWait.cashPaid.received": "Cash received",
  "paymentWait.cashPaid.receivedTooLow": "Enter at least {amount}.",
  "paymentWait.cashPaid.unavailable":
    "Cash register is not attached to this payment.",
  "paymentWait.copyQr": "Copy QR code content",
  "paymentWait.detail": "Payment detail",
  "paymentWait.eetSandbox": "Sent to the EET test environment only.",
  "paymentWait.change.title": "Change to give",
  "paymentWait.change.received": "Received {amount}",
  "paymentWait.spend": "Purchase",
  "paymentWait.eetConfirmed": "EET",
  "paymentWait.eetWaiting": "EET pending",
  "paymentWait.eetWaitingNote":
    "EET has not confirmed yet. You can hand over the receipt; the payment detail shows its status.",
  "paymentWait.ibanDetails.more": "More information",
  "paymentWait.ibanDetails.title": "Payment details",
  "paymentWait.bankWatch.waiting": "Waiting for payment…",
  "paymentWait.ibanDetails.account.label": "Account",
  "paymentWait.ibanDetails.recipient.label": "Recipient",
  "paymentWait.ibanDetails.hide": "Hide bank details",
  "paymentWait.ibanDetails.iban.copied": "IBAN copied.",
  "paymentWait.ibanDetails.iban.copy": "Copy IBAN",
  "paymentWait.ibanDetails.iban.copyError": "Could not copy the IBAN.",
  "paymentWait.ibanDetails.iban.label": "IBAN",
  "paymentWait.ibanDetails.show": "Show bank details",
  "paymentWait.ibanDetails.variableSymbol.copied": "Variable symbol copied.",
  "paymentWait.ibanDetails.variableSymbol.copy": "Copy variable symbol",
  "paymentWait.ibanDetails.variableSymbol.copyError":
    "Could not copy the variable symbol.",
  "paymentWait.ibanDetails.variableSymbol.label": "Variable symbol",
  "paymentWait.ibanPaid.action": "I received the transfer",
  "paymentWait.ibanPaid.error": "Could not confirm the transfer.",
  "paymentWait.ibanPaid.pending": "Confirming...",
  "paymentWait.invalidId": "Invalid payment id.",
  "paymentWait.method.cashu": "Cashu",
  "paymentWait.method.qerkoPayment": "Qerko",
  "paymentWait.preparing.qerkoPayment": "Preparing the Qerko payment…",
  "paymentWait.qerkoPayment.scan":
    "The customer scans the code in the Qerko app.",
  "paymentWait.qerkoPayment.tipChosenInQerko":
    "The customer chooses the tip in Qerko, and it replaces the tip entered here.",
  "paymentWait.qerkoPayment.started": "The customer is paying in Qerko…",
  "paymentWait.qerkoPayment.processing": "Qerko is confirming the payment…",
  "paymentWait.qerkoPayment.failed":
    "The payment in Qerko did not go through. The customer can try again.",
  "paymentWait.qerkoPayment.noDevice":
    "No device accepts Qerko payments. Choose one in the settings.",
  "paymentWait.qerkoPayment.disconnected":
    "This device is not connected to Qerko, so customers cannot pay yet.",
  "paymentWait.method.qerko": "Terminal",
  "paymentWait.preparing.cashu": "Preparing Cashu request...",
  "paymentWait.cashu.quoteExpired":
    "The mint's invoice expired before it was paid.",
  "paymentWait.cashu.arrival.receiving":
    "A token for {amount} sat arrived from {mint}. Receiving it...",
  "paymentWait.cashu.arrival.withFee":
    "A token for {amount} sat arrived from {mint}. The mint keeps {fee} sat as its fee.",
  "paymentWait.cashu.arrival.waitingForMint":
    "A token for {amount} sat arrived. Waiting for the mint {mint} to answer...",
  "paymentWait.cashu.arrival.untrustedMint":
    "A token for {amount} sat came from {mint}, which is not the default mint. It was not accepted and does not pay this payment.",
  "paymentWait.cashu.failure.mintUnreachable":
    "The mint did not answer. The token will be tried again.",
  "paymentWait.cashu.failure.mintRejected":
    "The mint refused the token. The payment stays unpaid.",
  "paymentWait.cashu.failure.locked":
    "The token is locked to someone else. The payment stays unpaid.",
  "paymentWait.cashu.failure.undecodable":
    "The token could not be read. The payment stays unpaid.",
  "paymentWait.cashu.failure.alreadyKnown":
    "The wallet already holds this token. The payment stays unpaid.",
  "paymentWait.cashu.failure.fee":
    "The mint's fee would take the whole token. The payment stays unpaid.",
  "paymentWait.cashu.failure.spent":
    "The token was already spent. The payment stays unpaid.",
  "paymentWait.cashu.newQuote": "New invoice",
  "paymentWait.method.card": "Payment card",
  "paymentWait.method.cash": "Cash",
  "paymentWait.method.iban": "Transfer",
  "paymentWait.method.lightning": "Bitcoin",
  "paymentWait.missingRequest":
    "This payment does not have a scannable request.",
  "paymentWait.notFound": "Payment was not found.",
  "paymentWait.paid": "Payment received",
  "paymentWait.pay": "Pay",
  "paymentWait.prepareError": "Could not prepare this payment method.",
  "paymentWait.prepareRetry": "Retry payment method",
  "paymentWait.preparing.card": "Preparing payment by payment card...",
  "paymentWait.preparing.cash": "Preparing cash payment...",
  "paymentWait.preparing.iban": "Preparing bank QR payment...",
  "paymentWait.preparing.qerko": "Preparing the terminal…",
  "paymentWait.preparing.spark": "Preparing Lightning request...",
  "paymentWait.qerko.action": "Pay on the terminal",
  "paymentWait.qerko.cancel": "Cancel on the terminal",
  "paymentWait.qerko.cancel.notCancellable":
    "The payment can no longer be cancelled.",
  "paymentWait.qerko.error.attemptRunning":
    "A payment is already running on the terminal.",
  "paymentWait.qerko.error.generic":
    "The payment could not be taken. Try again.",
  "paymentWait.qerko.error.keyRejected":
    "Qerko no longer accepts the pairing. Pair the terminal again in settings.",
  "paymentWait.qerko.error.keyRejected.link": "Open Qerko settings",
  "paymentWait.qerko.error.notPaired": "The Qerko terminal is not paired.",
  "paymentWait.qerko.error.notPayable": "This payment can no longer be paid.",
  "paymentWait.qerko.error.unreachable":
    "Qerko could not be reached. Check the connection.",
  "paymentWait.qerko.failed.cancelled":
    "The payment was cancelled on the terminal.",
  "paymentWait.qerko.failed.declined": "The card was declined.",
  "paymentWait.qerko.failed.reversed": "The payment was reversed.",
  "paymentWait.qerko.noTerminal": "This device has no terminal chosen.",
  "paymentWait.qerko.noTerminal.link": "Choose a terminal",
  "paymentWait.qerko.notStarted.busy":
    "The terminal is busy. Try again in a moment.",
  "paymentWait.qerko.notStarted.notActivated":
    "The terminal is not activated in Qerko.",
  "paymentWait.qerko.notStarted.notConnected": "The terminal is not connected.",
  "paymentWait.qerko.notStarted.timeout":
    "The terminal did not answer in time. Check it before trying again.",
  "paymentWait.qerko.notStarted.unknownTerminal":
    "Qerko does not know this terminal. Choose it again in the settings.",
  "paymentWait.qerko.retry": "Pay on the terminal again",
  "paymentWait.qerko.retryUnresolved.cancel": "Cancel",
  "paymentWait.qerko.retryUnresolved.confirm": "I have checked, pay again",
  "paymentWait.qerko.retryUnresolved.description":
    "The last attempt ended with an unknown result and the card may have been charged. Have you checked the terminal and Qerko?",
  "paymentWait.qerko.retryUnresolved.title": "Pay again?",
  "paymentWait.qerko.step.authorizing": "Authorizing the payment…",
  "paymentWait.qerko.step.connecting": "Connecting to the terminal…",
  "paymentWait.qerko.step.finishing": "Finishing the payment…",
  "paymentWait.qerko.step.waitingForCard": "Waiting for the card…",
  "paymentWait.qerko.step.waitingForCustomer": "Waiting for the customer…",
  "paymentWait.qerko.step.waitingForPin": "The customer is entering the PIN…",
  "paymentWait.qerko.unresolved":
    "The result of the last attempt is unknown, so the card may have been charged. Check the terminal and the payment history in Qerko before trying again.",
  "paymentWait.qrCopied": "QR code content copied.",
  "paymentWait.qrCopyFailed": "Could not copy QR code content.",
  "paymentWait.qrFormat.payBySquare1_0_0": "Pay by square 1.0 (Slovakia)",
  "paymentWait.qrFormat.payBySquare1_2_0": "Pay by square 1.2 (Slovakia)",
  "paymentWait.qrFormat.spayd": "SPAYD (Czechia)",
  "paymentWait.qrFormatShort.payBySquare1_0_0": "SK 1.0",
  "paymentWait.qrFormatShort.payBySquare1_2_0": "SK 1.2",
  "paymentWait.qrFormatShort.spayd": "CZ",
  "paymentWait.scanOrTap": "Scan and pay",
  "paymentWait.wakeLockUnsupported":
    "This browser cannot keep the screen awake automatically.",
  "refund.created": "Refund recorded.",
  "refund.dialog.method.qerkoTerminal": "Back to the card on the terminal",
  "refund.dialog.method.qerkoTerminalTid": "Back to the card on terminal {tid}",
  "refund.dialog.method.cardSwitchio": "Back to the card in SwitchioPay",
  "refund.outcome.reversal":
    "The terminal takes the whole payment back; the card is not needed.",
  "refund.outcome.card":
    "The money goes back to the card the customer paid with.",
  "refund.outcome.qerkoPayment":
    "Qerko returns the whole payment to the customer.",
  "refund.outcome.cashRegister":
    "Hand the customer {amount} from the cash register.",
  "refund.outcome.cashRegisterRounded":
    "Hand the customer {amount} from the cash register, rounded to whole crowns.",
  "refund.outcome.outside":
    "We only record the refund; you give the money back elsewhere.",
  "refund.page.title": "Refund money",
  "refund.page.empty": "Nothing of this payment can be refunded.",
  "refund.page.choice.whole": "The whole payment",
  "refund.page.choice.whole.tipIncluded": "{amount} tip included",
  "refund.page.choice.part": "Part",
  "refund.page.choice.part.left": "{amount} left",
  "refund.page.choice.tip": "Only the tip",
  "refund.page.amount.label": "How much",
  "refund.page.method.qerkoPayment": "Back through Qerko",
  "refund.page.qerko.done": "The money went back to the card.",
  "refund.page.switchio.waiting": "Finish the refund in SwitchioPay.",
  "refund.switchio.done": "The money went back to the card.",
  "refund.switchio.pending": "Refunding to the card in SwitchioPay",
  "refund.switchio.pendingElsewhere":
    "Waiting for SwitchioPay on another device. If that device is gone, check SwitchioPay and dismiss the refund.",
  "refund.switchio.unresolved":
    "The refund's result is not known, so the card may have been refunded. Check SwitchioPay before refunding again.",
  "refund.switchio.failed": "The terminal declined the refund to the card.",
  "refund.switchio.check": "Ask SwitchioPay",
  "refund.switchio.dismissPending.title": "Dismiss the refund?",
  "refund.switchio.dismissPending.description":
    "The other device may still report it. If the money went back, the refund is recorded then anyway.",
  "refund.switchio.dismissPending.confirm": "Dismiss",
  "refund.switchio.dismissPending.cancel": "Back",
  "refund.switchio.error.notAvailable":
    "This payment cannot be refunded to the card: the terminal did not give it the id a refund needs.",
  "refund.switchio.error.running":
    "Another refund of this payment to the card is not settled yet.",
  "refund.switchio.error.notStarted":
    "SwitchioPay is busy or not ready. Nothing was refunded; try again.",
  "refund.switchio.error.otherDevice":
    "Only the device that started this refund can ask its SwitchioPay.",
  "refund.switchio.restored.unusable":
    "A refund result from before the app restarted could not be processed. Check the refund in SwitchioPay.",
  "refund.switchio.reversalDeclined.title":
    "The terminal can no longer take the payment back",
  "refund.switchio.reversalDeclined.description":
    "Its batch was most likely closed. The money can still be refunded to the card that paid. Refund it?",
  "refund.switchio.reversalDeclined.confirm": "Refund to the card",
  "refund.switchio.reversalDeclined.cancel": "Back",
  "refund.qerko.dismiss": "Dismiss",
  "refund.qerko.dismissUnresolved": "I have checked, dismiss",
  "refund.qerko.error.notAvailable":
    "This payment was not taken on the Qerko terminal, so it cannot be refunded to the card.",
  "refund.qerko.error.running":
    "Another refund of this payment to the card is still waiting for the terminal.",
  "refund.qerko.error.terminalNotActivated":
    "The terminal that took this payment is not activated in Qerko. A card refund can only go to that terminal, so ask Qerko support to activate it again.",
  "refund.qerko.error.terminalNotConnected":
    "The terminal that took this payment is not connected. A card refund can only go to that terminal, so connect it and try again.",
  "refund.qerko.error.unknownTerminal":
    "Qerko does not know the terminal that took this payment. A card refund can only go to that terminal, so contact Qerko support.",
  "refund.qerko.failed.cancelled":
    "The refund to the card was cancelled on the terminal.",
  "refund.qerko.failed.declined":
    "The terminal declined the refund to the card.",
  "refund.qerko.pending": "Refunding to the card",
  "refund.qerko.unresolved":
    "The result of the refund to the card is unknown, so the card may have been refunded. Check the terminal and Qerko before refunding again.",
  "refund.tipCreated": "Tip refunded.",
  "refund.error.tip": "The tip of this payment is already refunded.",
  "refund.dialog.tipHint":
    "Leaves out the {amount} tip, which has its own refund.",
  "refund.dialog.amount.invalid": "Enter an amount up to {amount}.",
  "refund.dialog.amount.label": "Amount to refund",
  "refund.dialog.confirm": "Refund {amount}",
  "refund.dialog.confirmEmpty": "Refund",
  "refund.dialog.items.available": "Up to {quantity}",
  "refund.dialog.items.decrease": "Fewer {name}",
  "refund.dialog.items.increase": "More {name}",
  "refund.dialog.method.cashRegister": "Cash from the register",
  "refund.dialog.method.label": "How the money goes back",
  "refund.dialog.method.outside":
    "Outside {appName}, for example on the card terminal",
  "refund.dialog.mode.amount": "Amount",
  "refund.dialog.mode.items": "Items",
  "refund.dialog.mode.label": "What to refund",
  "refund.error.amount": "The amount is more than what is left to refund.",
  "refund.error.cashRegister": "There is no cash register for this currency.",
  "refund.error.items": "These items can no longer be refunded.",
  "refund.error.notPaid": "Only a paid payment can be refunded.",
  "refund.state.full": "Refunded {amount}",
  "refund.state.partial": "Partly refunded {amount}",
  "paymentDetail.paymentMethod.lightningAddress": "Lightning address",
  "paymentWait.method.lightningAddress": "Lightning",
  "paymentWait.preparing.lightningAddress":
    "Asking your wallet for an invoice...",
  "paymentWait.lightningAddress.unverified":
    "Your wallet reports the invoice paid but sent no proof of payment. Check the wallet before you hand over the goods.",
  "paymentWait.monetaWatch.watching": "Checking the bank for the transfer…",
  "paymentWait.monetaWatch.unreachable":
    "The bank is not answering. {appName} keeps checking.",
  "paymentWait.monetaWatch.unauthorized":
    "The bank refused the MONETA token, so the transfer is not checked automatically.",
  "paymentWait.monetaWatch.openSettings": "MONETA settings",
  "paymentWait.monetaWatch.rateLimited":
    "Today's requests to the bank are used up. Confirm the transfer by hand.",
  "paymentDetail.transaction.preimage": "Proof of payment (preimage)",
  "paymentDetail.facts.cashReceived": "received {amount}",
  "paymentDetail.facts.cashChange": "change {amount}",
  "paymentDetail.facts.variableSymbol": "VS {symbol}",
  "paymentDetail.paidLines.billTitle": "The bill at this payment",
  "paymentDetail.paidLines.soldTitle": "Sold",
  "paymentDetail.paidLines.thisPayment": "Paid by this payment",
  "paymentDetail.paidLines.title": "What this payment paid for",
  "paymentDetail.paidLines.liveNote":
    "The bill's current items: this payment is older than the record of what it paid for.",
  "paymentDetail.billProgress.summary":
    "Paid {paid} of {total} · {remaining} left",
  "paymentDetail.hero.today": "today {time}",
  "paymentDetail.hero.tipIncluded": "including {amount} tip",
  "paymentDetail.hero.expires": "expires at {time}",
  "paymentDetail.hero.expiresIn": "in {minutes} min",
  "paymentDetail.hero.canceled": "canceled {time}",
  "paymentDetail.menu.more": "More actions",
  "paymentDetail.menu.copyId": "Copy ID",
  "paymentDetail.history.title": "History",
  "paymentDetail.history.created": "Payment created",
  "paymentDetail.history.canceled": "Canceled",
  "paymentDetail.history.eetConfirmed": "Confirmed by EET",
  "paymentDetail.history.technical.payment": "Payment",
  "paymentWait.method.bitcoin": "Bitcoin",
  "refundDetail.title": "Refund",
  "refundDetail.notFound": "Refund not found.",
  "refundDetail.payment": "Payment",
  "refundDetail.what": "What",
  "refundDetail.what.goods": "Goods",
  "refundDetail.device": "Device",
  "refundDetail.id": "Refund ID",
  "refundDetail.cash.title": "Cash",
  "refundDetail.cash.handed": "Handed out from the register",
  "refundDetail.cash.rounding": "Rounding",
  "refundDetail.card.title": "To the card",
  "refundDetail.card.kind": "How",
  "refundDetail.card.kind.reversal": "Payment reversed on the terminal",
  "refundDetail.card.kind.referralRefund": "Refunded to the card",
  "refundDetail.card.transactionId": "Terminal transaction ID",
  "refundDetail.card.authCode": "Authorization code",
  "refundDetail.card.sequenceNumber": "Sequence number",
  "refundDetail.card.terminalId": "Terminal (TID)",
  "refundDetail.qerko.title": "Through Qerko",
  "refundDetail.qerko.description":
    "Qerko canceled the payment and returned the money to the customer.",
  "refundDetail.correction.title": "Corrective document",
  "refundDetail.correction.offered":
    "This refund was recorded before the app issued corrective documents. Issue one here unless its document was already corrected outside the app.",
  "refundDetail.correction.issue": "Issue the corrective document",
  "refundDetail.correction.issuedBy.device":
    "This refund's corrective document is issued by the device {device}.",
  "refundDetail.correction.issuedBy.noDevice":
    "No device issues this refund's corrective document by itself. Issue it here once the app offers it.",
  "refundDetail.correction.issuedBy.otherDevice":
    "This refund's corrective document is issued by another device.",
  "refundDetail.correction.issuedBy.thisDevice":
    "The corrective document is issued by this device.",
  "refundDetail.correction.notIssuedBy.device":
    "This refund's corrective document was not issued by the device {device}.",
  "refundDetail.correction.notIssuedBy.noDevice":
    "This refund's corrective document was not issued by any device.",
  "refundDetail.correction.notIssuedBy.otherDevice":
    "This refund's corrective document was not issued by the device that should issue it.",
  "refundDetail.correction.notIssuedBy.thisDevice":
    "The corrective document was not issued by this device.",
  "refundDetail.correction.unreadable":
    "This refund's corrective document cannot be read by this version of the app. Update the app.",
  "refundDetail.lines.title": "Items",
  "closing.close": "Close",
  "closing.countAndAmount": "{count}× · {amount}",
  "closing.number": "Closing {number}",
  "closing.syncing": "Syncing",
  "closing.takenTwice": "Taken twice",
  "closing.late": "Late",
  "closing.unclosed.title": "Not closed yet",
  "closing.unclosed.empty": "Every movement is closed.",
  "closing.unclosed.more": "And {count} more",
  "closing.reason.nextPress": "After the last closing",
  "closing.reason.documentWaits": "Waits for its document",
  "closing.reason.documentUndecided": "Waits for a decision on its document",
  "closing.reason.twoDocuments": "Has two documents",
  "closing.reason.correctionWaits": "Waits for its corrective document",
  "closing.reason.underpaid": "Underpaid",
  "closing.reason.canceledWithMoney": "Canceled, the money came",
  "closing.kind.sale": "Sale",
  "closing.kind.refund": "Refund",
  "closing.kind.extraMoney": "Extra payment",
  "closing.kind.correction": "Correction",
  "closing.doubleTakes.title": "Movements in two closings",
  "closing.doubleTakes.description":
    "{count}× a movement went into two closings, made on two devices while they were apart. The next closing corrects it.",
  "closing.list.title": "Closings",
  "closing.list.empty":
    "No closing yet. The first one asks from which day closings start.",
  "closing.opening.title": "Before closings started",
  "closing.opening.upTo": "Everything before {day}",
  "closing.opening.description":
    "Closings start on {day}. Every movement before that day belongs here by rule and never enters a closing.",
  "closing.press.title": "New closing",
  "closing.press.action": "Close",
  "closing.press.startDay": "Closings start on",
  "closing.press.startDay.description":
    "This is the first closing. Everything before this day stays outside closings.",
  "closing.press.takeover.title": "Closings are made on another device",
  "closing.press.takeover.description":
    "{device} made the last closing, {number}, on {time}. Closing here takes closings over to this device.",
  "closing.press.takeover.action": "Take over closings and close here",
  "closing.press.syncing.title": "The last closing has not synced here yet",
  "closing.press.syncing.description":
    "Not all its movements may be here yet, so this closing could take some of them again. Wait until it syncs, then close. If it never will, because the device that made it is gone or this device lost its data, the owner can close anyway; the next closing corrects a movement taken twice.",
  "closing.press.closeAnyway": "Close anyway",
  "closing.press.confirm.title": "Close now?",
  "closing.press.confirm.description":
    "Closing {number} takes everything shown here. A closing is never undone.",
  "closing.press.confirm.cancel": "Cancel",
  "closing.press.error.invalidStartDay":
    "Choose a start day that is not after today.",
  "closing.press.error.lastClosingNotSynced":
    "The last closing has not synced to this device whole yet. Wait for it, then close.",
  "closing.press.error.closingDeviceIsAnother":
    "Another device made a closing meanwhile. Look at the closing again, then close.",
  "closing.press.error.closingIdTaken":
    "A closing with this number is still syncing to this device. Wait for it, then close.",
  "closing.totals.title": "Takings",
  "closing.totals.empty": "Nothing to close.",
  "closing.totals.total": "Total",
  "closing.totals.goods": "Goods",
  "closing.totals.tips": "Tips",
  "closing.totals.rounding": "Rounding",
  "closing.totals.overpayment": "Paid above the goods",
  "closing.totals.late": "Synced in late",
  "closing.vat.title": "VAT by rate and day of supply",
  "closing.vat.rate": "{rate} %",
  "closing.vat.noRate": "Without VAT",
  "closing.vat.value": "{total} (VAT {tax})",
  "closing.devices.title": "By device",
  "closing.devices.app": "Matched by the app",
  "closing.devices.unknown": "Unknown device",
  "closing.cash.title": "Cash",
  "closing.cash.movement": "Cash movement",
  "closing.cash.none": "None",
  "closing.ownerDeposit.title": "Owner's deposit for bitcoin",
  "closing.ownerDeposit.confirmed": "Put in the till",
  "closing.ownerDeposit.owed": "Owed by the owner",
  "closing.ownerDeposit.carried": "{amount} of it from earlier closings",
  "closing.ownerDeposit.confirm": "The owner put {amount} in the till",
  "closing.ownerDeposit.description":
    "The bitcoin received belongs to the owner, who pays its value into the till in cash. Unconfirmed, it stays owed and the next closing carries it.",
  "closing.documents": "Documents",
  "closing.heldBack.title": "Held back",
  "closing.corrections.title": "Corrections",
  "closing.entries.title": "Movements",
  "closing.entries.empty": "No movement of this closing is on this device yet.",
  "closing.detail.title": "Closing",
  "closing.detail.notFound": "This closing is not on this device.",
  "closing.detail.unreadable":
    "This version of the app cannot read this closing. Update the app.",
  "closing.detail.syncing":
    "{synced} of the {count} movements of this closing are on this device so far; the rest are still syncing.",
  "closing.detail.device": "Device",
  "closing.detail.takenOverFrom": "Taken over from",
  "closing.detail.previous": "Previous closing",
  "closing.payment.title": "Closing",
  "closing.payment.in": "In closing {number}",
  "closing.payment.inReturned": "Returned money, in closing {number}",
  "closing.payment.inCorrected": "Twice in closing {number}, corrected",
  "closing.payment.inUncorrected":
    "Twice in closing {number}, the next closing corrects it",
  "closing.payment.unclosed": "Not closed yet · {reason}",
  "closing.payment.noClosings": "Not closed: no closing was made yet",
  "closing.export.title": "Export for the accountant",
  "closing.export.period": "Period",
  "closing.export.detail": "Detail",
  "closing.export.detail.summary": "Summary by day",
  "closing.export.detail.records": "Each record",
  "closing.export.detail.help": "What the detail means",
  "closing.export.detail.help.summary":
    "Summary by day – each day's takings summed by document kind, payment method and VAT rate, for booking the daily takings. Invoices to businesses and their corrections stay on rows of their own with the buyer, so they are not booked twice. The file always has a column for every VAT rate in the settings. A receipt later replaced by an invoice is taken back by a negative row in the export holding the invoice, dated by the receipt's day of supply, so an export can hold rows of an earlier month.",
  "closing.export.detail.help.records":
    "Each record – every document on its own, with the buyer, their VAT number and the document corrected. Use these for the VAT control statement.",
  "closing.export.period.lastMonth": "Last month",
  "closing.export.period.thisMonth": "This month",
  "closing.export.period.day": "Day",
  "closing.export.period.custom": "Custom",
  "closing.export.from": "From",
  "closing.export.to": "To",
  "closing.export.documents": "Documents",
  "closing.export.file": "File",
  "closing.export.error.notCzechBusiness":
    "The export for the accountant is only for a business in the Czech Republic.",
  "closing.export.failed": "The export failed.",
  "closing.export.saved": "Exported.",
  "closing.export.cancel": "Cancel",
  "closing.export.submit": "Export",
} as const
