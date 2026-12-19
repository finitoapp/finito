import type { enPayment } from "../en/payment.ts"

export const viPayment = {
  "payment.create.billTotalNotPositive":
    "Tổng đơn này bằng 0 hoặc thấp hơn nên không có gì để thu.",
  "payment.create.keypadTileStale":
    "Một mục trên bàn phím số đã thay đổi. Hãy kiểm tra bàn phím số rồi thử lại.",
  "payment.create.error": "Không tạo được khoản thanh toán.",
  "payment.status.canceled": "Đã hủy",
  "payment.status.expired": "Đã hết hạn",
  "payment.status.paid": "Đã thanh toán",
  "payment.status.pending": "Đang chờ",
  "documentQuestion.issue.title": "Phát hành chứng từ thuế?",
  "documentQuestion.eet.title": "Báo cáo lên EET?",
  "documentQuestion.closeNote":
    "Bạn có thể đóng câu hỏi này, thanh toán đã được nhận. Có thể quyết định về chứng từ sau trong chi tiết thanh toán.",
  "documentQuestion.answer.withoutDocument": "Không chứng từ",
  "documentQuestion.answer.document": "Chứng từ",
  "documentQuestion.answer.documentPlusEet": "Chứng từ + EET",
  "documentQuestion.answer.documentAndEet": "Chứng từ và EET",
  "documentQuestion.answer.withoutEet": "Không EET",
  "documentQuestion.answer.reportEet": "Báo cáo lên EET",
  "documentQuestion.answer.issue": "Phát hành chứng từ",
  "documentQuestion.answer.issueAndReport":
    "Phát hành chứng từ và báo cáo lên EET",
  "documentQuestion.later.notice":
    "Thanh toán này đang chờ quyết định về chứng từ.",
  "documentQuestion.later.open": "Quyết định về chứng từ",
  "documentQuestion.detail.document":
    "Thanh toán này đang chờ quyết định có nhận chứng từ thuế hay không. Kết sổ sẽ tính nó khi đã quyết định.",
  "documentQuestion.detail.eet":
    "Thanh toán này đang chờ quyết định có báo cáo lên EET hay không.",
  "documentQuestion.detail.declined":
    "Thanh toán này không nhận chứng từ thuế. Bạn vẫn có thể phát hành.",
  "documentQuestion.nextTime.title.cash": "Lần sau với thanh toán tiền mặt:",
  "documentQuestion.nextTime.title.card": "Lần sau với thanh toán thẻ:",
  "documentQuestion.nextTime.title.transfer": "Lần sau với chuyển khoản:",
  "documentQuestion.nextTime.title.bitcoin": "Lần sau với thanh toán bitcoin:",
  "documentQuestion.nextTime.title.qerkoPayment":
    "Lần sau với thanh toán Qerko:",
  "documentQuestion.nextTime.description":
    "Được lưu vào Cài đặt → Hóa đơn. Nếu đóng, lần thanh toán sau sẽ hỏi lại.",
  "documentQuestion.nextTime.ask": "Hỏi lại",
  "documentQuestion.nextTime.always": "Luôn luôn",
  "documentQuestion.nextTime.never": "Không bao giờ",
  "documentQuestion.hint.withoutDocument": "Khoản thanh toán chỉ được ghi lại.",
  "documentQuestion.hint.document": "Xuất chứng từ thuế.",
  "documentQuestion.hint.withoutEet": "Xuất chứng từ, không gửi đến EET.",
  "documentQuestion.hint.withEet": "Xuất chứng từ và gửi đến EET.",
  "documentQuestion.nextTime.hint.ask": "Lần thanh toán sau sẽ hỏi lại.",
  "documentQuestion.nextTime.hint.always":
    "Mọi khoản thanh toán như vậy nhận câu trả lời này.",
  "documentQuestion.nextTime.hint.never":
    "Các khoản thanh toán như vậy không có chứng từ.",
  "documentQuestion.accessAction": "Quyết định về chứng từ của thanh toán",
  "paymentDetail.card.title": "Thanh toán thẻ",
  "paymentDetail.card.brand": "Thẻ",
  "paymentDetail.card.maskedPan": "Số thẻ",
  "paymentDetail.card.authCode": "Mã chuẩn chi",
  "paymentDetail.card.transactionId": "Mã giao dịch trên máy POS",
  "paymentDetail.card.terminalId": "Máy POS (TID)",
  "paymentDetail.cashReceived": "Đã nhận tiền mặt {amount}",
  "paymentDetail.taxDocument.afterReceipt.correctOutsideApp":
    "Một khoản hoàn tiền đã điều chỉnh biên nhận mà chứng từ thuế đã thay thế. Hãy điều chỉnh chứng từ thuế bên ngoài ứng dụng.",
  "paymentDetail.taxDocument.afterReceipt.issue": "Phát hành chứng từ thuế",
  "paymentDetail.taxDocument.afterReceipt.notReplaceable":
    "Không thể thay thế biên nhận này bằng chứng từ thuế nữa.",
  "paymentDetail.taxDocument.afterReceipt.offer":
    "Người mua yêu cầu chứng từ thuế vẫn có thể nhận được chứng từ cho khoản thanh toán này.",
  "paymentDetail.taxDocument.afterReceipt.issueOutsideApp":
    "Ứng dụng không thể phát hành chứng từ thuế cho khoản thanh toán này. Nếu người mua yêu cầu, hãy phát hành bên ngoài ứng dụng.",
  "paymentDetail.taxDocument.broughtLess":
    "Khoản thanh toán nhận được ít hơn số tiền yêu cầu nên không có chứng từ.",
  "paymentDetail.taxDocument.buyer.aresFilled":
    "Đã điền từ ARES. Hãy kiểm tra người mua.",
  "paymentDetail.taxDocument.buyer.aresReading": "Đang đọc người mua từ ARES…",
  "paymentDetail.taxDocument.buyer.aresUnknown":
    "ARES không có doanh nghiệp nào với IČO này. Hãy tự nhập người mua.",
  "paymentDetail.taxDocument.buyer.aresUnreachable":
    "Không đọc được ARES. Hãy tự nhập người mua.",
  "paymentDetail.taxDocument.buyer.vatNumber":
    "Mã số VAT (DIČ, không bắt buộc)",
  "paymentDetail.taxDocument.buyer.registrationNumber":
    "Mã số doanh nghiệp (IČO, không bắt buộc)",
  "paymentDetail.taxDocument.buyer.registrationNumberDescription":
    "Người mua được điền từ ARES và IČO được in trên chứng từ.",
  "paymentDetail.taxDocument.buyer.registrationNumberInvalid":
    "Đây không phải là IČO hợp lệ. Hãy sửa hoặc xóa nó.",
  "paymentDetail.taxDocument.buyer.name": "Tên doanh nghiệp hoặc họ tên",
  "paymentDetail.taxDocument.buyer.save": "Lưu người mua",
  "paymentDetail.taxDocument.buyer.address": "Trụ sở",
  "paymentDetail.taxDocument.buyer.title": "Người mua",
  "paymentDetail.taxDocument.cancel": "Hủy chứng từ này",
  "paymentDetail.taxDocument.twoNotCancellable":
    "Khoản thanh toán này có hai chứng từ. Cả hai đều có hiệu lực như đã phát hành và không thể hủy chứng từ nào tại đây. Hãy sửa chứng từ thừa bên ngoài ứng dụng.",
  "paymentDetail.taxDocument.surplusCorrection":
    "Chứng từ điều chỉnh {number} là thừa: nó điều chỉnh một khoản hoàn tiền hoặc một lần hủy lần thứ hai, hoặc nhiều hơn chứng từ gốc đã ghi. Hãy điều chỉnh nó bên ngoài ứng dụng.",
  "paymentDetail.taxDocument.cancelConfirm.title": "Hủy chứng từ này?",
  "paymentDetail.taxDocument.cancelConfirm.description":
    "Chứng từ {number} sẽ nhận một chứng từ điều chỉnh cho toàn bộ số tiền, phát hành trên thiết bị này. Bản thân chứng từ vẫn giữ nguyên như đã phát hành.",
  "paymentDetail.taxDocument.cancelConfirm.confirm": "Hủy chứng từ",
  "paymentDetail.taxDocument.cancelConfirm.cancel": "Giữ lại",
  "paymentDetail.taxDocument.chooseRates": "Chọn mức VAT",
  "paymentDetail.taxDocument.digitalReceipt": "Biên lai điện tử",
  "paymentDetail.taxDocument.digitalReceipt.toPhone": "Biên lai qua điện thoại",
  "paymentDetail.taxDocument.digitalReceipt.sending": "Đang gửi…",
  "paymentDetail.taxDocument.digitalReceipt.scan":
    "Quét bằng camera điện thoại",
  "paymentDetail.taxDocument.digitalReceipt.notPublished":
    "Không gửi được biên lai. Hãy thử lại hoặc in biên lai.",
  "paymentDetail.taxDocument.digitalReceipt.retry": "Thử lại",
  "paymentDetail.taxDocument.digitalReceipt.copyLink": "Sao chép liên kết",
  "paymentDetail.taxDocument.digitalReceipt.linkCopied":
    "Đã sao chép liên kết.",
  "paymentDetail.taxDocument.digitalReceipt.linkCopyFailed":
    "Không thể sao chép liên kết.",
  "paymentDetail.taxDocument.dueWithin15Days":
    "Chứng từ thuế phải được phát hành trong vòng 15 ngày kể từ khi thanh toán.",
  "paymentDetail.taxDocument.inputFromNewerApp":
    "Chứng từ này đã được bắt đầu trong phiên bản {appName} mới hơn. Hãy cập nhật ứng dụng để thay đổi.",
  "paymentDetail.taxDocument.issueHere": "Phát hành tại đây",
  "paymentDetail.taxDocument.issuedBy.device":
    "Thiết bị {device} sẽ phát hành chứng từ cho khoản thanh toán này.",
  "paymentDetail.taxDocument.issuedBy.noDevice":
    "Không thiết bị nào tự phát hành chứng từ cho khoản thanh toán này. Hãy phát hành tại đây khi ứng dụng đề xuất.",
  "paymentDetail.taxDocument.issuedBy.otherDevice":
    "Một thiết bị khác sẽ phát hành chứng từ cho khoản thanh toán này.",
  "paymentDetail.taxDocument.issuedBy.thisDevice":
    "Thiết bị này sẽ phát hành chứng từ.",
  "paymentDetail.taxDocument.items.amount": "Số tiền của {name}",
  "paymentDetail.taxDocument.items.confirm.cancel": "Quay lại",
  "paymentDetail.taxDocument.items.confirm.confirm": "Lưu chúng",
  "paymentDetail.taxDocument.items.confirm.description":
    "Chứng từ sẽ ghi các mặt hàng này với tổng {amount}. Sau khi chứng từ được phát hành, chúng không thể thay đổi.",
  "paymentDetail.taxDocument.items.confirm.title": "Lưu các mặt hàng này?",
  "paymentDetail.taxDocument.items.doNotAddUp":
    "Các mặt hàng không còn khớp với số tiền khoản thanh toán đã trả. Hãy chọn lại.",
  "paymentDetail.taxDocument.items.leftAmount":
    "{name}: còn {amount} trên {whole}",
  "paymentDetail.taxDocument.items.leftPieces":
    "{name}: còn {quantity}, {amount}",
  "paymentDetail.taxDocument.items.moreThanLeft":
    "{name}: nhiều hơn phần còn lại",
  "paymentDetail.taxDocument.items.namedTooMuch":
    "Đã chọn dư {amount} so với số tiền khoản thanh toán đã trả",
  "paymentDetail.taxDocument.items.noneToName":
    "Chứng từ của khoản thanh toán này không còn chờ các mặt hàng.",
  "paymentDetail.taxDocument.items.paidByAnotherPayment":
    "Trong lúc đó, một khoản thanh toán khác của hóa đơn đã trả một phần các mặt hàng này. Hãy chọn lại.",
  "paymentDetail.taxDocument.items.notAChoice":
    "{name}: nhập số lượng hoặc số tiền",
  "paymentDetail.taxDocument.items.pieces": "Số lượng {name}",
  "paymentDetail.taxDocument.items.save": "Lưu các mặt hàng",
  "paymentDetail.taxDocument.items.stillToName": "Còn cần chọn: {amount}",
  "paymentDetail.taxDocument.items.title":
    "Chọn các mặt hàng mà {amount} đã trả",
  "paymentDetail.taxDocument.moneyAfter":
    "{amount} đã đến sau khi phát hành chứng từ và không có chứng từ.",
  "paymentDetail.taxDocument.notCancellable":
    "Không thể hủy chứng từ này nữa: khoản thanh toán không có hai chứng từ, hoặc một khoản hoàn tiền đã điều chỉnh nó.",
  "paymentDetail.taxDocument.notIssuedBy.device":
    "Thiết bị {device} chưa phát hành chứng từ cho khoản thanh toán này.",
  "paymentDetail.taxDocument.notIssuedBy.noDevice":
    "Chưa có thiết bị nào phát hành chứng từ cho khoản thanh toán này.",
  "paymentDetail.taxDocument.notIssuedBy.otherDevice":
    "Một thiết bị khác chưa phát hành chứng từ cho khoản thanh toán này.",
  "paymentDetail.taxDocument.notIssuedBy.thisDevice":
    "Thiết bị này chưa phát hành chứng từ.",
  "paymentDetail.taxDocument.outsideApp":
    "Ứng dụng không thể phát hành chứng từ này. Hãy phát hành bên ngoài ứng dụng.",
  "paymentDetail.taxDocument.outsideAppUnder":
    "Ứng dụng không thể phát hành chứng từ này. Hãy phát hành bên ngoài ứng dụng với số {number}, số mà EET báo cáo.",
  "paymentDetail.taxDocument.eetNumberMismatch":
    "EET đã ghi nhận doanh thu của khoản thanh toán này với số {saleNumber}, nhưng chứng từ của nó có số {number}, nên chứng từ không hiển thị mã POK của doanh thu đó. Hãy xử lý bên ngoài ứng dụng.",
  "paymentDetail.taxDocument.print": "In",
  "paymentDetail.taxDocument.printReceipt": "In hóa đơn",
  "paymentDetail.taxDocument.printFailed":
    "Chứng từ chưa được in. Hãy kiểm tra máy in trong Cài đặt.",
  "paymentDetail.taxDocument.printInBrowser": "In hoặc lưu PDF",
  "paymentDetail.taxDocument.printSent": "Đã gửi đến máy in.",
  "paymentDetail.taxDocument.rateOfLine":
    "{name} đã được bán mà không có mức VAT. Hãy chọn mức thuế để ghi trên chứng từ.",
  "paymentDetail.taxDocument.replacedBy":
    "Đã được thay thế bằng chứng từ thuế {number}.",
  "paymentDetail.taxDocument.shareFailed": "Không thể chia sẻ chứng từ.",
  "paymentDetail.taxDocument.sharePdf": "Chia sẻ dạng PDF",
  "paymentDetail.taxDocument.sendingToEet": "Đang gửi tới EET…",
  "paymentDetail.taxDocument.title": "Chứng từ",
  "paymentDetail.taxDocument.two":
    "Khoản thanh toán này có hai chứng từ. Cả hai đều có hiệu lực như đã phát hành. Hãy hủy chứng từ thừa.",
  "paymentDetail.taxDocument.unreadable":
    "Phiên bản ứng dụng này không đọc được một chứng từ của khoản thanh toán. Hãy cập nhật ứng dụng.",
  "paymentDetail.taxDocument.wait.buyer":
    "Chứng từ đang chờ: trên 10 000 Kč cần thông tin người mua.",
  "paymentDetail.taxDocument.wait.identity":
    "Chứng từ đang chờ thông tin doanh nghiệp: {values}.",
  "paymentDetail.taxDocument.wait.items":
    "Chứng từ đang chờ: cần xác định các mặt hàng mà khoản thanh toán này đã trả.",
  "paymentDetail.taxDocument.wait.lineWithoutRate":
    "Chứng từ đang chờ: thiếu thuế suất VAT cho {lines}.",
  "paymentDetail.taxDocument.withoutBuyer.issue":
    "Phát hành không có người mua",
  "paymentDetail.taxDocument.withoutBuyer.warning":
    "Không có người mua, khách nhận biên nhận thanh toán, không phải chứng từ thuế. Sau này vẫn có thể phát hành chứng từ thuế cho người mua.",
  "paymentDetail.eet.amount": "Số tiền đã gửi",
  "paymentDetail.eet.cashRegister": "Mã máy tính tiền",
  "paymentDetail.eet.eic": "EIČ",
  "paymentDetail.eet.errorCode": "Lỗi EET {code}: {message}",
  "paymentDetail.eet.establishment": "Cơ sở kinh doanh",
  "paymentDetail.eet.extra.description":
    "Tiền đến sau lần thanh toán đầu tiên, hoặc vượt số tiền phải trả, được báo như một lượt bán riêng; hoàn lại tiền đó chỉ đảo lượt bán đó.",
  "paymentDetail.eet.extra.title": "Tiền thừa trong EET {amount}",
  "paymentDetail.eet.lastError": "Lỗi gần nhất",
  "paymentDetail.eet.overdue":
    "Chưa được xác nhận trong vòng 48 giờ kể từ khi bán.",
  "paymentDetail.eet.pok": "POK",
  "paymentDetail.eet.receivedAt": "EET nhận lúc",
  "paymentDetail.eet.retry": "Gửi lại đến EET",
  "paymentDetail.eet.retry.alreadyConfirmed": "EET đã xác nhận lượt bán này.",
  "paymentDetail.eet.retry.busy": "Lượt bán này đang được gửi.",
  "paymentDetail.eet.waitingForDevice":
    "Đến {time}, chỉ thiết bị đã nhận thanh toán mới gửi.",
  "paymentDetail.eet.retry.confirmed": "EET đã xác nhận lượt bán.",
  "paymentDetail.eet.retry.failed": "Không gửi được lượt bán.",
  "paymentDetail.eet.retry.noCertificate":
    "Trước tiên hãy nhập chứng thư máy tính tiền trong cài đặt EET.",
  "paymentDetail.eet.retry.pending":
    "EET không phản hồi. Lượt bán sẽ tự động được gửi lại.",
  "paymentDetail.eet.retry.rejected": "EET lại từ chối lượt bán.",
  "paymentDetail.eet.retry.unsupported": "Không thể báo lượt bán này cho EET.",
  "paymentDetail.eet.reversal.retry.confirmed":
    "EET đã xác nhận giao dịch đảo.",
  "paymentDetail.eet.reversal.retry.rejected": "EET lại từ chối giao dịch đảo.",
  "paymentDetail.eet.reversal.title": "Giao dịch đảo EET {amount}",
  "paymentDetail.eet.reversal.unsupported.disabled":
    "EET đã tắt khi hoàn tiền nên giao dịch đảo không được gửi.",
  "paymentDetail.eet.reversal.unsupported.environment":
    "EET hiện chạy ở môi trường khác với lúc bán nên giao dịch đảo không được gửi.",
  "paymentDetail.eet.reversal.unsupported.taxpayer":
    "EET hiện báo cáo cho người nộp thuế khác với lúc bán nên giao dịch đảo không được gửi.",
  "paymentDetail.eet.reversal.waiting": "Đang chờ EET xác nhận lượt bán gốc.",
  "paymentDetail.eet.reversal.waitingForDevice":
    "Đến {time}, chỉ thiết bị đã ghi hoàn tiền mới gửi.",
  "paymentDetail.eet.saleAt": "Thời điểm bán",
  "paymentDetail.eet.sequenceNumber": "Số lượt bán",
  "paymentDetail.eet.test":
    "Chỉ gửi đến môi trường thử nghiệm EET. Không báo cho cơ quan thuế.",
  "paymentDetail.eet.title": "EET",
  "paymentDetail.eet.transactionId": "Mã giao dịch EET",
  "paymentDetail.eet.unsupported":
    "EET chỉ nhận doanh thu bằng koruna Séc nên lượt bán này không được gửi.",
  "paymentDetail.eet.unsupported.beforeProductionStart":
    "Giao dịch diễn ra trước khi bắt đầu ghi nhận vào môi trường chính thức của EET nên không được gửi.",
  "paymentDetail.eet.warning": "Cảnh báo EET {code}",
  "paymentDetail.eetLog.extra": "Khoản trả thêm {amount}",
  "paymentDetail.eetLog.reversal": "Giao dịch đảo {amount}",
  "paymentDetail.eetLog.sale": "Doanh thu {amount}",
  "paymentDetail.eetLog.showAll": "Xem tất cả ({count})",
  "paymentDetail.eetLog.title": "Giao tiếp với EET",
  "paymentDetail.number": "Thanh toán #{number}",
  "paymentDetail.refunds.action": "Hoàn tiền",
  "paymentDetail.refunds.method.cashRegister": "Từ két tiền",
  "paymentDetail.refunds.method.outside": "Ngoài {appName}",
  "paymentDetail.refunds.method.qerkoPayment": "Trong Qerko",
  "refund.qerkoPayment.done": "Qerko đã hoàn khoản thanh toán.",
  "refund.qerkoPayment.error.notAvailable":
    "Không thể hoàn khoản này trong Qerko: nó không được trả ở đó hoặc đã được hoàn một phần.",
  "refund.qerkoPayment.error.notCancelled":
    "Qerko chưa hoàn khoản thanh toán. Hãy thử lại sau.",
  "refund.qerkoPayment.error.unreachable":
    "Không kết nối được Qerko. Hãy kiểm tra kết nối rồi thử lại.",
  "paymentDetail.refunds.method.qerkoTerminal": "Về thẻ",
  "paymentDetail.refunds.method.cardSwitchio": "Về thẻ",
  "paymentDetail.refunds.title": "Hoàn tiền",
  "paymentDetail.refunds.tip": "Tiền tip",
  "paymentDetail.tipIncluded": "Gồm {amount} tiền tip",
  "paymentDetail.canceledAtValue": "Hủy {date}",
  "paymentDetail.expiresAt": "Hết hạn lúc {time}",
  "paymentDetail.technical": "Chi tiết kỹ thuật",
  "paymentDetail.id": "Mã thanh toán",
  "paymentDetail.reconciliation.id": "Mã đối soát",
  "paymentDetail.copy": "Sao chép {label}",
  "paymentDetail.copied": "Đã sao chép.",
  "paymentDetail.copyError": "Không sao chép được.",
  "paymentDetail.bill.noTable": "Không có bàn",
  "paymentDetail.bill.open": "Mở đơn",
  "paymentDetail.backToPayment": "Quay lại thanh toán",
  "paymentDetail.bill.coverage.changesTitle":
    "Thay đổi kể từ khoản thanh toán này",
  "paymentDetail.bill.coverage.delta.overpaid":
    "Đã trả nhiều hơn giá trị đơn {amount}",
  "paymentDetail.bill.coverage.delta.underpaid": "Còn thiếu {amount}",
  "paymentDetail.bill.coverage.expectedAmount": "Dự kiến",
  "paymentDetail.bill.coverage.overpaid.fact":
    "Đơn này đã được trả nhiều hơn giá trị hiện tại.",
  "paymentDetail.bill.coverage.overpaid.factWithReason":
    "Đơn này đã được trả nhiều hơn giá trị hiện tại. {reason}",
  "paymentDetail.bill.coverage.overpaid.title": "Trả thừa",
  "paymentDetail.bill.coverage.paidAmount": "Đã trả",
  "paymentDetail.bill.coverage.reason.billLinesChanged":
    "Có thể thiết bị khác đã thay đổi các mặt hàng của đơn trong lúc khoản thanh toán này đang diễn ra.",
  "paymentDetail.bill.coverage.reason.multiplePayments":
    "Đơn này có nhiều khoản thanh toán — xem các khoản khác bên dưới.",
  "paymentDetail.bill.coverage.underpaid.fact":
    "Các khoản thanh toán đã xác nhận chưa đủ cho đơn này.",
  "paymentDetail.bill.coverage.underpaid.factWithReason":
    "Các khoản thanh toán đã xác nhận chưa đủ cho đơn này. {reason}",
  "paymentDetail.bill.coverage.underpaid.title": "Chưa trả đủ",
  "paymentDetail.bill.empty": "Đơn này không có mặt hàng nào.",
  "paymentDetail.bill.table": "Bàn",
  "paymentDetail.bill.title": "Đơn",
  "paymentDetail.bill.total": "Tổng cộng",
  "paymentDetail.collision.description":
    "Khoản thanh toán này đã bị hủy nhưng có ghi nhận tiền về — số tiền vẫn được tính vào đơn. Hãy xử lý xung đột bên dưới.",
  "paymentDetail.collision.markPaid": "Đánh dấu là đã trả",
  "paymentDetail.collision.markPaid.error":
    "Không đánh dấu được là đã trả. Hãy thử lại.",
  "paymentDetail.collision.refund": "Hoàn tiền",
  "paymentDetail.collision.title": "Đã hủy nhưng tiền đã về",
  "paymentDetail.delete": "Xóa khoản thanh toán",
  "paymentDetail.delete.confirm.title": "Xóa khoản thanh toán?",
  "paymentDetail.delete.confirm.description":
    "Khoản thanh toán sẽ biến mất khỏi mục Hoạt động. Nếu khách vẫn trả, tiền sẽ không được đối chiếu với khoản này.",
  "paymentDetail.delete.confirm.confirm": "Xóa",
  "paymentDetail.delete.confirm.cancel": "Giữ lại",
  "paymentDetail.delete.error.generic": "Không xóa được khoản thanh toán.",
  "paymentDetail.delete.error.notDeletable":
    "Đã có tiền về cho khoản thanh toán này nên không thể xóa.",
  "paymentDetail.delete.error.attemptOpen":
    "Một lần thanh toán có thể vẫn đang diễn ra hoặc chưa rõ kết quả nên không thể xóa.",
  "paymentDetail.deviceId": "Thiết bị",
  "paymentDetail.emptyValue": "—",
  "paymentDetail.excessCollision.acknowledge": "Đánh dấu là đã xử lý",
  "paymentDetail.excessCollision.acknowledge.error":
    "Không đánh dấu được xung đột là đã xử lý. Hãy thử lại.",
  "paymentDetail.excessCollision.description":
    "Khoản thanh toán này được trả nhiều lần — có thể hai thiết bị ngoại tuyến đã xác nhận hai phương thức khác nhau. Hãy xử lý xung đột bên dưới.",
  "paymentDetail.excessCollision.title": "Trả nhiều lần",
  "paymentDetail.invalidId": "Mã thanh toán không hợp lệ.",
  "paymentDetail.notFound": "Không tìm thấy khoản thanh toán.",
  "paymentDetail.paymentMethod.card": "Thẻ thanh toán",
  "paymentDetail.qerkoAttempts.title": "Trong Qerko",
  "paymentDetail.qerkoAttempts.state.started": "Đã bắt đầu",
  "paymentDetail.qerkoAttempts.state.processing": "Đang được xác nhận",
  "paymentDetail.qerkoAttempts.state.paid": "Đã trả",
  "paymentDetail.qerkoAttempts.state.failed": "Không thành công",
  "paymentDetail.qerkoProvider.card": "thẻ",
  "paymentDetail.qerkoProvider.mealTicket": "phiếu ăn",
  "paymentDetail.qerkoProvider.voucher": "phiếu quà tặng",
  "paymentDetail.qerkoProvider.bankTransfer": "chuyển khoản ngân hàng",
  "paymentDetail.qerkoProvider.invoice": "hóa đơn",
  "paymentDetail.paymentMethod.qerkoPayment": "Qerko",
  "paymentDetail.paymentMethod.qerkoTerminal": "Thẻ thanh toán (máy POS)",
  "paymentDetail.paymentMethod.qerkoTerminalTid":
    "Thẻ thanh toán (máy POS {tid})",
  "paymentDetail.paymentMethod.cashu": "Cashu",
  "paymentDetail.paymentMethod.cash": "Tiền mặt",
  "paymentDetail.paymentMethod.iban": "IBAN",
  "paymentDetail.paymentMethod.onchain": "On-chain",
  "paymentDetail.paymentMethod.spark": "Lightning",
  "paymentDetail.reconciliation.source.auto": "Tự động",
  "paymentDetail.reconciliation.source.manual": "Thủ công",
  "paymentDetail.reconciliations": "Đối soát",
  "paymentDetail.reconciliations.empty":
    "Chưa có giao dịch nào được đối soát với khoản thanh toán này.",
  "paymentDetail.tipAmount": "Tiền tip",
  "paymentDetail.title": "Chi tiết thanh toán",
  "paymentDetail.transaction.account": "Tài khoản",
  "paymentDetail.transaction.amount": "Số tiền giao dịch",
  "paymentDetail.transaction.bankReference": "Mã tham chiếu ngân hàng",
  "paymentDetail.transaction.id": "Giao dịch",
  "paymentDetail.transaction.note": "Ghi chú",
  "paymentDetail.transaction.occurredAt": "Diễn ra lúc",
  "paymentDetail.transaction.paymentHash": "Hash thanh toán",
  "paymentDetail.transaction.recordedAt": "Ghi nhận lúc",
  "paymentDetail.transaction.source": "Nguồn giao dịch",
  "paymentDetail.transaction.sparkTransferId": "Chuyển Spark",
  "paymentDetail.transaction.variableSymbol": "Mã VS (variabilní symbol)",
  "paymentDetail.updatedAt": "Cập nhật lúc",
  "paymentHistory.billOverpaid": "Đơn trả thừa",
  "paymentHistory.billUnderpaid": "Đơn trả thiếu",
  "paymentHistory.documentNotIssued": "Chưa phát hành chứng từ",
  "paymentHistory.documentWaits": "Chứng từ đang chờ",
  "paymentHistory.documentUndecided": "Chờ quyết định về chứng từ",
  "paymentHistory.filter.all": "Tất cả",
  "paymentHistory.filter.undecided": "Chờ chứng từ · {count}",
  "paymentHistory.surplusCorrection": "Điều chỉnh thừa",
  "paymentHistory.twoDocuments": "Hai chứng từ",
  "paymentHistory.empty.description":
    "Các yêu cầu thanh toán đã tạo sẽ hiện ở đây.",
  "paymentHistory.empty.title": "Chưa có khoản thanh toán nào",
  "paymentHistory.payment": "Thanh toán",
  "paymentHistory.paymentNumber": "Thanh toán #{number}",
  "paymentHistory.tip": "gồm {amount} tiền tip",
  "paymentHistory.title": "Lịch sử thanh toán",
  "paymentTip.continue": "Tiếp tục thanh toán",
  "paymentTip.creating": "Đang tạo thanh toán...",
  "paymentTip.custom.actionDescription": "Nhập số tiền",
  "paymentTip.custom.label": "Tiền tip tùy chọn",
  "paymentTip.custom.orderTotal": "Tổng đơn {amount}",
  "paymentTip.fixedAmounts": "Tiền tip theo số tiền cố định",
  "paymentTip.invalidLink": "Liên kết tiền tip không hợp lệ.",
  "paymentTip.none": "Không tip",
  "paymentTip.orderTotal": "Tổng đơn",
  "paymentTip.percentages": "Tiền tip theo phần trăm",
  "paymentTip.title": "Bạn có muốn thêm tiền tip không?",
  "paymentTip.staff.title": "Khách trả tổng cộng",
  "paymentTip.staff.tip": "Tiền tip +{amount} · {share}",
  "paymentTip.staff.belowOrder": "Ít hơn hóa đơn",
  "paymentTip.staff.roundedTotals": "Số tiền làm tròn",
  "paymentTip.staff.charge": "Thu {amount}",
  "paymentTip.staff.chargeNoTip": "Không tip · {amount}",
  "paymentTip.staff.atLeast": "Nhập ít nhất {amount}",
  "paymentTip.staff.confirm.title": "Thu {amount}?",
  "paymentTip.staff.confirm.description":
    "Tiền tip {tip} bằng {share} hóa đơn.",
  "paymentTip.staff.confirm.confirm": "Thu {amount}",
  "paymentTip.staff.confirm.cancel": "Sửa số tiền",
  "paymentWait.back": "Quay lại máy thu tiền",
  "paymentWait.boltCard.awaitingSettlement":
    "Thẻ đã được chấp nhận, đang chờ thanh toán...",
  "paymentWait.boltCard.disabled": "NFC đang tắt. Hãy bật để nhận Bolt Card.",
  "paymentWait.boltCard.enable": "Bật NFC",
  "paymentWait.boltCard.error.amountOutOfRange":
    "Số tiền nằm ngoài hạn mức của thẻ này.",
  "paymentWait.boltCard.error.generic":
    "Không trả được bằng thẻ. Hãy chạm lại.",
  "paymentWait.boltCard.error.network":
    "Không kết nối được dịch vụ của thẻ. Hãy kiểm tra kết nối rồi chạm lại.",
  "paymentWait.boltCard.error.notPayable":
    "Khoản này không còn thanh toán được nữa.",
  "paymentWait.boltCard.error.rejected": "Thẻ bị từ chối: {reason}",
  "paymentWait.boltCard.error.timeout":
    "Thẻ không trả kịp thời. Hãy chạm lại hoặc dùng phương thức khác.",
  "paymentWait.boltCard.error.unsupportedCard": "Thẻ này không phải Bolt Card.",
  "paymentWait.boltCard.processing": "Đang đọc thẻ...",
  "paymentWait.boltCard.ready": "Hoặc chạm Bolt Card",
  "paymentWait.cancel": "Hủy thanh toán",
  "paymentWait.cancelError": "Không hủy được thanh toán.",
  "paymentWait.cancelUnresolved.cancel": "Quay lại",
  "paymentWait.cancelUnresolved.confirm": "Hủy thanh toán",
  "paymentWait.cancelUnresolved.description":
    "Kết quả lần quẹt thẻ gần nhất ({transactionId}) chưa rõ và thẻ có thể đã bị trừ tiền. Chỉ hủy sau khi đã kiểm tra trên máy POS rằng giao dịch không thành công.",
  "paymentWait.cancelUnresolved.title": "Hủy thanh toán?",
  "paymentWait.canceled": "Khoản thanh toán này đã bị hủy.",
  "paymentWait.cardPaid.action": "Trả bằng thẻ",
  "paymentWait.cardPaid.check": "Hỏi SwitchioPay",
  "paymentWait.cardPaid.check.paid":
    "SwitchioPay đã xác nhận một khoản thanh toán thẻ chưa rõ kết quả.",
  "paymentWait.cardPaid.check.unresolved":
    "SwitchioPay chưa xác nhận khoản thanh toán. Hãy kiểm tra giao dịch trong SwitchioPay trước khi thử lại.",
  "paymentWait.cardPaid.check.otherDevice":
    "Chỉ thiết bị đã bắt đầu khoản thanh toán này mới hỏi được SwitchioPay của nó.",
  "paymentWait.cardPaid.error.busy":
    "SwitchioPay đang bận. Chưa trừ tiền; hãy thử lại sau giây lát.",
  "paymentWait.cardPaid.error.declined":
    "Thanh toán bằng thẻ không thành công.",
  "paymentWait.cardPaid.error.generic": "Không nhận được thanh toán bằng thẻ.",
  "paymentWait.cardPaid.error.demo":
    "Không thể nhận thanh toán thẻ thật trong tài khoản demo.",
  "paymentWait.cardPaid.error.unavailable":
    "Ứng dụng SwitchioPay không có trên thiết bị này.",
  "paymentWait.cardPaid.error.unreadable":
    "Máy POS không báo kết quả đọc được. Hãy kiểm tra giao dịch trong SwitchioPay trước khi thử lại.",
  "paymentWait.cardPaid.error.notPayable":
    "Khoản này không còn trả bằng thẻ được nữa.",
  "paymentWait.cardPaid.pending": "Đang chờ máy POS...",
  "paymentWait.cardPaid.prompt": "Nhận thanh toán bằng thẻ",
  "paymentWait.cardPaid.unavailable":
    "Máy POS chưa được gắn với khoản thanh toán này.",
  "paymentWait.cardPaid.restored.paid":
    "Thanh toán thẻ đã hoàn tất sau khi ứng dụng khởi động lại.",
  "paymentWait.cardPaid.restored.unresolved":
    "Không xử lý được kết quả thanh toán thẻ từ trước khi ứng dụng khởi động lại. Hãy kiểm tra giao dịch trong SwitchioPay.",
  "paymentWait.cardPaid.retryUnresolved.cancel": "Quay lại",
  "paymentWait.cardPaid.retryUnresolved.confirm": "Thu lại",
  "paymentWait.cardPaid.retryUnresolved.description":
    "Kết quả lần gần nhất ({transactionId}) chưa rõ và thẻ có thể đã bị trừ tiền. Chỉ thu lại sau khi đã kiểm tra trong SwitchioPay rằng giao dịch không thành công.",
  "paymentWait.cardPaid.retryUnresolved.title": "Thu tiền từ thẻ lần nữa?",
  "paymentWait.cardPaid.unresolved":
    "Kết quả lần gần nhất ({transactionId}) chưa rõ. Hãy kiểm tra giao dịch trong SwitchioPay trước khi thử lại.",
  "paymentWait.cardManual.action": "Thanh toán thẻ đã thành công",
  "paymentWait.cardManual.pending": "Đang lưu...",
  "paymentWait.cardManual.confirm.title": "Thanh toán thẻ đã thành công?",
  "paymentWait.cardManual.confirm.description":
    "Chỉ xác nhận khi máy POS đã chấp nhận thanh toán. Thanh toán sẽ được lưu là đã trả bằng thẻ.",
  "paymentWait.cardManual.confirm.confirm": "Có, đã thành công",
  "paymentWait.cardManual.confirm.cancel": "Quay lại",
  "paymentWait.cardManual.error.generic":
    "Không đánh dấu được thanh toán là đã trả.",
  "paymentWait.cardManual.error.disabled":
    "Xác nhận thủ công thanh toán thẻ đang tắt.",
  "paymentWait.cardManual.error.canceled": "Thanh toán đã bị hủy.",
  "paymentWait.cashPaid.action": "Đánh dấu là đã trả",
  "paymentWait.cashPaid.difference": "Chênh lệch so với số phải thu: {amount}",
  "paymentWait.cashPaid.error": "Không đánh dấu được là đã trả.",
  "paymentWait.cashPaid.notPayable":
    "Không thể trả khoản này bằng tiền mặt: làm tròn tiền mặt thành 0.",
  "paymentWait.cashPaid.pending": "Đang đánh dấu đã trả...",
  "paymentWait.cashPaid.prompt": "Nhận thanh toán tiền mặt",
  "paymentWait.cashPaid.received": "Tiền mặt đã nhận",
  "paymentWait.cashPaid.receivedTooLow": "Nhập ít nhất {amount}.",
  "paymentWait.cashPaid.unavailable":
    "Két tiền chưa được gắn với khoản thanh toán này.",
  "paymentWait.copyQr": "Sao chép nội dung mã QR",
  "paymentWait.detail": "Chi tiết thanh toán",
  "paymentWait.eetSandbox": "Chỉ gửi đến môi trường thử nghiệm EET.",
  "paymentWait.change.title": "Tiền thối lại cho khách",
  "paymentWait.change.received": "Đã nhận {amount}",
  "paymentWait.spend": "Tiền hàng",
  "paymentWait.eetConfirmed": "EET",
  "paymentWait.eetWaiting": "EET đang chờ",
  "paymentWait.eetWaitingNote":
    "EET chưa xác nhận. Bạn có thể đưa biên lai, trạng thái xem trong chi tiết thanh toán.",
  "paymentWait.ibanDetails.more": "Thông tin thêm",
  "paymentWait.ibanDetails.title": "Thông tin thanh toán",
  "paymentWait.bankWatch.waiting": "Đang chờ thanh toán…",
  "paymentWait.ibanDetails.account.label": "Tài khoản",
  "paymentWait.ibanDetails.recipient.label": "Người nhận",
  "paymentWait.ibanDetails.hide": "Ẩn thông tin ngân hàng",
  "paymentWait.ibanDetails.iban.copied": "Đã sao chép IBAN.",
  "paymentWait.ibanDetails.iban.copy": "Sao chép IBAN",
  "paymentWait.ibanDetails.iban.copyError": "Không sao chép được IBAN.",
  "paymentWait.ibanDetails.iban.label": "IBAN",
  "paymentWait.ibanDetails.show": "Hiện thông tin ngân hàng",
  "paymentWait.ibanDetails.variableSymbol.copied": "Đã sao chép mã VS.",
  "paymentWait.ibanDetails.variableSymbol.copy": "Sao chép mã VS",
  "paymentWait.ibanDetails.variableSymbol.copyError":
    "Không sao chép được mã VS.",
  "paymentWait.ibanDetails.variableSymbol.label": "Mã VS (variabilní symbol)",
  "paymentWait.ibanPaid.action": "Tôi đã nhận chuyển khoản",
  "paymentWait.ibanPaid.error": "Không xác nhận được chuyển khoản.",
  "paymentWait.ibanPaid.pending": "Đang xác nhận...",
  "paymentWait.invalidId": "Mã thanh toán không hợp lệ.",
  "paymentWait.method.cashu": "Cashu",
  "paymentWait.method.qerkoPayment": "Qerko",
  "paymentWait.preparing.qerkoPayment": "Đang chuẩn bị thanh toán Qerko…",
  "paymentWait.qerkoPayment.scan": "Khách quét mã trong ứng dụng Qerko.",
  "paymentWait.qerkoPayment.tipChosenInQerko":
    "Khách chọn tiền tip trong Qerko, thay cho tiền tip nhập ở đây.",
  "paymentWait.qerkoPayment.started": "Khách đang thanh toán trong Qerko…",
  "paymentWait.qerkoPayment.processing": "Qerko đang xác nhận thanh toán…",
  "paymentWait.qerkoPayment.failed":
    "Thanh toán trong Qerko không thành công. Khách có thể thử lại.",
  "paymentWait.qerkoPayment.noDevice":
    "Không có thiết bị nào nhận thanh toán Qerko. Hãy chọn một thiết bị trong cài đặt.",
  "paymentWait.qerkoPayment.disconnected":
    "Thiết bị này chưa kết nối Qerko nên khách chưa thể thanh toán.",
  "paymentWait.method.qerko": "Máy POS",
  "paymentWait.preparing.cashu": "Đang chuẩn bị yêu cầu Cashu...",
  "paymentWait.cashu.quoteExpired":
    "Hóa đơn của mint đã hết hạn trước khi được trả.",
  "paymentWait.cashu.arrival.receiving":
    "Đã nhận token {amount} sat từ {mint}. Đang nhận về ví...",
  "paymentWait.cashu.arrival.withFee":
    "Đã nhận token {amount} sat từ {mint}. Mint giữ {fee} sat làm phí.",
  "paymentWait.cashu.arrival.waitingForMint":
    "Đã nhận token {amount} sat. Đang chờ mint {mint} phản hồi...",
  "paymentWait.cashu.arrival.untrustedMint":
    "Token {amount} sat đến từ {mint}, không phải mint mặc định. Token không được nhận và không trả cho khoản này.",
  "paymentWait.cashu.failure.mintUnreachable":
    "Mint không phản hồi. Token sẽ được thử lại.",
  "paymentWait.cashu.failure.mintRejected":
    "Mint từ chối token. Khoản này vẫn chưa được trả.",
  "paymentWait.cashu.failure.locked":
    "Token bị khóa cho người khác. Khoản này vẫn chưa được trả.",
  "paymentWait.cashu.failure.undecodable":
    "Không đọc được token. Khoản này vẫn chưa được trả.",
  "paymentWait.cashu.failure.alreadyKnown":
    "Ví đã có token này. Khoản này vẫn chưa được trả.",
  "paymentWait.cashu.failure.fee":
    "Phí của mint sẽ lấy hết token. Khoản này vẫn chưa được trả.",
  "paymentWait.cashu.failure.spent":
    "Token đã được tiêu. Khoản này vẫn chưa được trả.",
  "paymentWait.cashu.newQuote": "Hóa đơn mới",
  "paymentWait.method.card": "Thẻ thanh toán",
  "paymentWait.method.cash": "Tiền mặt",
  "paymentWait.method.iban": "Chuyển khoản",
  "paymentWait.method.lightning": "Bitcoin",
  "paymentWait.missingRequest": "Khoản thanh toán này không có mã để quét.",
  "paymentWait.notFound": "Không tìm thấy khoản thanh toán.",
  "paymentWait.paid": "Đã nhận thanh toán",
  "paymentWait.pay": "Trả",
  "paymentWait.prepareError": "Không chuẩn bị được phương thức thanh toán này.",
  "paymentWait.prepareRetry": "Thử lại phương thức này",
  "paymentWait.preparing.card": "Đang chuẩn bị thanh toán bằng thẻ...",
  "paymentWait.preparing.cash": "Đang chuẩn bị thanh toán tiền mặt...",
  "paymentWait.preparing.iban": "Đang chuẩn bị mã QR ngân hàng...",
  "paymentWait.preparing.qerko": "Đang chuẩn bị máy POS…",
  "paymentWait.preparing.spark": "Đang chuẩn bị yêu cầu Lightning...",
  "paymentWait.qerko.action": "Trả trên máy POS",
  "paymentWait.qerko.cancel": "Hủy trên máy POS",
  "paymentWait.qerko.cancel.notCancellable": "Không thể hủy thanh toán nữa.",
  "paymentWait.qerko.error.attemptRunning":
    "Một thanh toán đang chạy trên máy POS.",
  "paymentWait.qerko.error.generic": "Không nhận được thanh toán. Hãy thử lại.",
  "paymentWait.qerko.error.keyRejected":
    "Qerko không còn chấp nhận ghép nối. Hãy ghép nối lại máy POS trong cài đặt.",
  "paymentWait.qerko.error.keyRejected.link": "Mở cài đặt Qerko",
  "paymentWait.qerko.error.notPaired": "Máy POS Qerko chưa được ghép nối.",
  "paymentWait.qerko.error.notPayable":
    "Khoản này không còn thanh toán được nữa.",
  "paymentWait.qerko.error.unreachable":
    "Không kết nối được Qerko. Hãy kiểm tra kết nối.",
  "paymentWait.qerko.failed.cancelled": "Thanh toán đã bị hủy trên máy POS.",
  "paymentWait.qerko.failed.declined": "Thẻ bị từ chối.",
  "paymentWait.qerko.failed.reversed": "Thanh toán đã bị đảo.",
  "paymentWait.qerko.noTerminal": "Thiết bị này chưa chọn máy POS.",
  "paymentWait.qerko.noTerminal.link": "Chọn máy POS",
  "paymentWait.qerko.notStarted.busy":
    "Máy POS đang bận. Hãy thử lại sau giây lát.",
  "paymentWait.qerko.notStarted.notActivated":
    "Máy POS chưa được kích hoạt trong Qerko.",
  "paymentWait.qerko.notStarted.notConnected": "Máy POS chưa kết nối.",
  "paymentWait.qerko.notStarted.timeout":
    "Máy POS không phản hồi kịp thời. Hãy kiểm tra trước khi thử lại.",
  "paymentWait.qerko.notStarted.unknownTerminal":
    "Qerko không biết máy POS này. Hãy chọn lại trong cài đặt.",
  "paymentWait.qerko.retry": "Trả lại trên máy POS",
  "paymentWait.qerko.retryUnresolved.cancel": "Hủy",
  "paymentWait.qerko.retryUnresolved.confirm": "Tôi đã kiểm tra, trả lại",
  "paymentWait.qerko.retryUnresolved.description":
    "Lần gần nhất kết thúc với kết quả chưa rõ và thẻ có thể đã bị trừ tiền. Bạn đã kiểm tra máy POS và Qerko chưa?",
  "paymentWait.qerko.retryUnresolved.title": "Trả lại lần nữa?",
  "paymentWait.qerko.step.authorizing": "Đang chuẩn chi thanh toán…",
  "paymentWait.qerko.step.connecting": "Đang kết nối máy POS…",
  "paymentWait.qerko.step.finishing": "Đang hoàn tất thanh toán…",
  "paymentWait.qerko.step.waitingForCard": "Đang chờ thẻ…",
  "paymentWait.qerko.step.waitingForCustomer": "Đang chờ khách…",
  "paymentWait.qerko.step.waitingForPin": "Khách đang nhập mã PIN…",
  "paymentWait.qerko.unresolved":
    "Kết quả lần gần nhất chưa rõ nên thẻ có thể đã bị trừ tiền. Hãy kiểm tra máy POS và lịch sử thanh toán trong Qerko trước khi thử lại.",
  "paymentWait.qrCopied": "Đã sao chép nội dung mã QR.",
  "paymentWait.qrCopyFailed": "Không sao chép được nội dung mã QR.",
  "paymentWait.qrFormat.payBySquare1_0_0": "Pay by square 1.0 (Slovakia)",
  "paymentWait.qrFormat.payBySquare1_2_0": "Pay by square 1.2 (Slovakia)",
  "paymentWait.qrFormat.spayd": "SPAYD (Séc)",
  "paymentWait.qrFormatShort.payBySquare1_0_0": "SK 1.0",
  "paymentWait.qrFormatShort.payBySquare1_2_0": "SK 1.2",
  "paymentWait.qrFormatShort.spayd": "CZ",
  "paymentWait.scanOrTap": "Quét và thanh toán",
  "paymentWait.wakeLockUnsupported":
    "Trình duyệt này không thể tự giữ màn hình sáng.",
  "refund.created": "Đã ghi nhận hoàn tiền.",
  "refund.dialog.method.qerkoTerminal": "Về thẻ trên máy POS",
  "refund.dialog.method.qerkoTerminalTid": "Về thẻ trên máy POS {tid}",
  "refund.dialog.method.cardSwitchio": "Về thẻ trong SwitchioPay",
  "refund.outcome.reversal":
    "Máy POS thu hồi toàn bộ thanh toán; không cần thẻ.",
  "refund.outcome.card": "Tiền trở về thẻ khách đã trả.",
  "refund.outcome.qerkoPayment": "Qerko trả lại toàn bộ thanh toán cho khách.",
  "refund.outcome.cashRegister": "Đưa khách {amount} từ két tiền.",
  "refund.outcome.cashRegisterRounded":
    "Đưa khách {amount} từ két tiền, làm tròn đến koruna.",
  "refund.outcome.outside":
    "Chúng tôi chỉ ghi nhận hoàn tiền; bạn trả tiền lại bằng cách khác.",
  "refund.page.title": "Hoàn tiền",
  "refund.page.empty": "Khoản thanh toán này không còn gì để hoàn.",
  "refund.page.choice.whole": "Toàn bộ thanh toán",
  "refund.page.choice.whole.tipIncluded": "gồm {amount} tiền tip",
  "refund.page.choice.part": "Một phần",
  "refund.page.choice.part.left": "còn {amount}",
  "refund.page.choice.tip": "Chỉ tiền tip",
  "refund.page.amount.label": "Bao nhiêu",
  "refund.page.method.qerkoPayment": "Trả lại qua Qerko",
  "refund.page.qerko.done": "Tiền đã trở về thẻ.",
  "refund.page.switchio.waiting": "Hãy hoàn tất hoàn tiền trong SwitchioPay.",
  "refund.switchio.done": "Tiền đã trở về thẻ.",
  "refund.switchio.pending": "Đang hoàn tiền về thẻ trong SwitchioPay",
  "refund.switchio.pendingElsewhere":
    "Đang chờ SwitchioPay trên thiết bị khác. Nếu không còn thiết bị đó, hãy kiểm tra SwitchioPay rồi bỏ qua lần hoàn tiền này.",
  "refund.switchio.unresolved":
    "Chưa rõ kết quả hoàn tiền nên thẻ có thể đã được hoàn. Hãy kiểm tra SwitchioPay trước khi hoàn lại.",
  "refund.switchio.failed": "Máy POS từ chối hoàn tiền về thẻ.",
  "refund.switchio.check": "Hỏi SwitchioPay",
  "refund.switchio.dismissPending.title": "Bỏ qua lần hoàn tiền?",
  "refund.switchio.dismissPending.description":
    "Thiết bị kia vẫn có thể báo kết quả. Nếu tiền đã được hoàn thì lần hoàn tiền vẫn được ghi nhận.",
  "refund.switchio.dismissPending.confirm": "Bỏ qua",
  "refund.switchio.dismissPending.cancel": "Quay lại",
  "refund.switchio.error.notAvailable":
    "Không thể hoàn khoản này về thẻ: máy POS không cung cấp mã cần cho việc hoàn tiền.",
  "refund.switchio.error.running":
    "Một lần hoàn tiền khác về thẻ của khoản này chưa xong.",
  "refund.switchio.error.notStarted":
    "SwitchioPay đang bận hoặc chưa sẵn sàng. Chưa hoàn gì; hãy thử lại.",
  "refund.switchio.error.otherDevice":
    "Chỉ thiết bị đã bắt đầu lần hoàn tiền này mới hỏi được SwitchioPay của nó.",
  "refund.switchio.restored.unusable":
    "Không xử lý được kết quả hoàn tiền từ trước khi ứng dụng khởi động lại. Hãy kiểm tra trong SwitchioPay.",
  "refund.switchio.reversalDeclined.title":
    "Máy POS không còn thu hồi được thanh toán",
  "refund.switchio.reversalDeclined.description":
    "Rất có thể lô giao dịch đã được chốt. Vẫn có thể hoàn tiền về thẻ đã trả. Hoàn tiền?",
  "refund.switchio.reversalDeclined.confirm": "Hoàn về thẻ",
  "refund.switchio.reversalDeclined.cancel": "Quay lại",
  "refund.qerko.dismiss": "Bỏ qua",
  "refund.qerko.dismissUnresolved": "Tôi đã kiểm tra, bỏ qua",
  "refund.qerko.error.notAvailable":
    "Khoản này không được nhận trên máy POS Qerko nên không thể hoàn về thẻ.",
  "refund.qerko.error.running":
    "Một lần hoàn tiền khác về thẻ của khoản này vẫn đang chờ máy POS.",
  "refund.qerko.error.terminalNotActivated":
    "Máy POS đã nhận khoản này chưa được kích hoạt trong Qerko. Chỉ có thể hoàn về thẻ qua máy POS đó, nên hãy nhờ hỗ trợ Qerko kích hoạt lại.",
  "refund.qerko.error.terminalNotConnected":
    "Máy POS đã nhận khoản này chưa kết nối. Chỉ có thể hoàn về thẻ qua máy POS đó, nên hãy kết nối rồi thử lại.",
  "refund.qerko.error.unknownTerminal":
    "Qerko không biết máy POS đã nhận khoản này. Chỉ có thể hoàn về thẻ qua máy POS đó, nên hãy liên hệ hỗ trợ Qerko.",
  "refund.qerko.failed.cancelled": "Hoàn tiền về thẻ đã bị hủy trên máy POS.",
  "refund.qerko.failed.declined": "Máy POS từ chối hoàn tiền về thẻ.",
  "refund.qerko.pending": "Đang hoàn tiền về thẻ",
  "refund.qerko.unresolved":
    "Chưa rõ kết quả hoàn tiền về thẻ nên thẻ có thể đã được hoàn. Hãy kiểm tra máy POS và Qerko trước khi hoàn lại.",
  "refund.tipCreated": "Đã hoàn tiền tip.",
  "refund.error.tip": "Tiền tip của khoản này đã được hoàn.",
  "refund.dialog.tipHint": "Không gồm {amount} tiền tip, được hoàn riêng.",
  "refund.dialog.amount.invalid": "Nhập số tiền tối đa {amount}.",
  "refund.dialog.amount.label": "Số tiền hoàn",
  "refund.dialog.confirm": "Hoàn {amount}",
  "refund.dialog.confirmEmpty": "Hoàn tiền",
  "refund.dialog.items.available": "Tối đa {quantity}",
  "refund.dialog.items.decrease": "Bớt {name}",
  "refund.dialog.items.increase": "Thêm {name}",
  "refund.dialog.method.cashRegister": "Tiền mặt từ két",
  "refund.dialog.method.label": "Cách trả lại tiền",
  "refund.dialog.method.outside": "Ngoài {appName}, ví dụ trên máy POS",
  "refund.dialog.mode.amount": "Số tiền",
  "refund.dialog.mode.items": "Mặt hàng",
  "refund.dialog.mode.label": "Hoàn những gì",
  "refund.error.amount": "Số tiền lớn hơn phần còn lại có thể hoàn.",
  "refund.error.cashRegister": "Không có két tiền cho loại tiền này.",
  "refund.error.items": "Các mặt hàng này không còn hoàn được nữa.",
  "refund.error.notPaid": "Chỉ hoàn được khoản đã thanh toán.",
  "refund.state.full": "Đã hoàn {amount}",
  "refund.state.partial": "Đã hoàn một phần {amount}",
  "paymentDetail.paymentMethod.lightningAddress": "Địa chỉ Lightning",
  "paymentWait.method.lightningAddress": "Lightning",
  "paymentWait.preparing.lightningAddress": "Đang xin hóa đơn từ ví của bạn...",
  "paymentWait.lightningAddress.unverified":
    "Ví của bạn báo hóa đơn đã được trả nhưng không gửi bằng chứng thanh toán. Hãy kiểm tra ví trước khi giao hàng.",
  "paymentWait.monetaWatch.watching":
    "Đang kiểm tra chuyển khoản tại ngân hàng…",
  "paymentWait.monetaWatch.unreachable":
    "Ngân hàng không phản hồi. {appName} vẫn tiếp tục kiểm tra.",
  "paymentWait.monetaWatch.unauthorized":
    "Ngân hàng từ chối token MONETA nên chuyển khoản không được kiểm tra tự động.",
  "paymentWait.monetaWatch.openSettings": "Cài đặt MONETA",
  "paymentWait.monetaWatch.rateLimited":
    "Đã hết lượt yêu cầu ngân hàng hôm nay. Hãy xác nhận chuyển khoản thủ công.",
  "paymentDetail.transaction.preimage": "Bằng chứng thanh toán (preimage)",
  "paymentDetail.facts.cashReceived": "đã nhận {amount}",
  "paymentDetail.facts.cashChange": "tiền thối {amount}",
  "paymentDetail.facts.variableSymbol": "VS {symbol}",
  "paymentDetail.paidLines.billTitle": "Hóa đơn tại thời điểm thanh toán",
  "paymentDetail.paidLines.soldTitle": "Đã bán",
  "paymentDetail.paidLines.thisPayment": "Đã trả bằng khoản thanh toán này",
  "paymentDetail.paidLines.title": "Khoản thanh toán này đã trả cho",
  "paymentDetail.paidLines.liveNote":
    "Các món hiện tại của đơn: khoản thanh toán này cũ hơn bản ghi những gì nó đã trả.",
  "paymentDetail.billProgress.summary":
    "Đã trả {paid} / {total} · còn {remaining}",
  "paymentDetail.hero.today": "hôm nay {time}",
  "paymentDetail.hero.tipIncluded": "gồm {amount} tiền tip",
  "paymentDetail.hero.expires": "hết hạn lúc {time}",
  "paymentDetail.hero.expiresIn": "còn {minutes} phút",
  "paymentDetail.hero.canceled": "đã hủy {time}",
  "paymentDetail.menu.more": "Thao tác khác",
  "paymentDetail.menu.copyId": "Sao chép ID",
  "paymentDetail.history.title": "Diễn biến",
  "paymentDetail.history.created": "Đã tạo thanh toán",
  "paymentDetail.history.canceled": "Đã hủy",
  "paymentDetail.history.eetConfirmed": "EET đã xác nhận",
  "paymentDetail.history.technical.payment": "Thanh toán",
  "paymentWait.method.bitcoin": "Bitcoin",
  "refundDetail.title": "Hoàn tiền",
  "refundDetail.notFound": "Không tìm thấy lần hoàn tiền.",
  "refundDetail.payment": "Thanh toán",
  "refundDetail.what": "Nội dung",
  "refundDetail.what.goods": "Hàng hóa",
  "refundDetail.device": "Thiết bị",
  "refundDetail.id": "Mã hoàn tiền",
  "refundDetail.cash.title": "Tiền mặt",
  "refundDetail.cash.handed": "Đã đưa từ két",
  "refundDetail.cash.rounding": "Làm tròn",
  "refundDetail.card.title": "Về thẻ",
  "refundDetail.card.kind": "Cách hoàn",
  "refundDetail.card.kind.reversal": "Đảo thanh toán trên máy POS",
  "refundDetail.card.kind.referralRefund": "Hoàn về thẻ",
  "refundDetail.card.transactionId": "Mã giao dịch trên máy POS",
  "refundDetail.card.authCode": "Mã chuẩn chi",
  "refundDetail.card.sequenceNumber": "Số thứ tự",
  "refundDetail.card.terminalId": "Máy POS (TID)",
  "refundDetail.qerko.title": "Qua Qerko",
  "refundDetail.qerko.description":
    "Qerko đã hủy thanh toán và trả tiền lại cho khách.",
  "refundDetail.correction.title": "Chứng từ điều chỉnh",
  "refundDetail.correction.offered":
    "Khoản hoàn tiền này được ghi trước khi ứng dụng phát hành chứng từ điều chỉnh. Hãy phát hành tại đây, trừ khi chứng từ đã được điều chỉnh bên ngoài ứng dụng.",
  "refundDetail.correction.issue": "Phát hành chứng từ điều chỉnh",
  "refundDetail.correction.issuedBy.device":
    "Thiết bị {device} sẽ phát hành chứng từ điều chỉnh cho khoản hoàn tiền này.",
  "refundDetail.correction.issuedBy.noDevice":
    "Không thiết bị nào tự phát hành chứng từ điều chỉnh cho khoản hoàn tiền này. Hãy phát hành tại đây khi ứng dụng đề xuất.",
  "refundDetail.correction.issuedBy.otherDevice":
    "Một thiết bị khác sẽ phát hành chứng từ điều chỉnh cho khoản hoàn tiền này.",
  "refundDetail.correction.issuedBy.thisDevice":
    "Thiết bị này sẽ phát hành chứng từ điều chỉnh.",
  "refundDetail.correction.notIssuedBy.device":
    "Thiết bị {device} chưa phát hành chứng từ điều chỉnh cho khoản hoàn tiền này.",
  "refundDetail.correction.notIssuedBy.noDevice":
    "Chưa có thiết bị nào phát hành chứng từ điều chỉnh cho khoản hoàn tiền này.",
  "refundDetail.correction.notIssuedBy.otherDevice":
    "Một thiết bị khác chưa phát hành chứng từ điều chỉnh cho khoản hoàn tiền này.",
  "refundDetail.correction.notIssuedBy.thisDevice":
    "Thiết bị này chưa phát hành chứng từ điều chỉnh.",
  "refundDetail.correction.unreadable":
    "Phiên bản ứng dụng này không đọc được chứng từ điều chỉnh của khoản hoàn tiền này. Hãy cập nhật ứng dụng.",
  "refundDetail.lines.title": "Mặt hàng",
  "closing.close": "Chốt ca",
  "closing.countAndAmount": "{count}× · {amount}",
  "closing.number": "Lần chốt {number}",
  "closing.syncing": "Đang đồng bộ",
  "closing.takenTwice": "Bị chốt hai lần",
  "closing.late": "Đến muộn",
  "closing.unclosed.title": "Chưa chốt",
  "closing.unclosed.empty": "Mọi giao dịch đã được chốt.",
  "closing.unclosed.more": "Và {count} mục khác",
  "closing.reason.nextPress": "Sau lần chốt gần nhất",
  "closing.reason.documentWaits": "Đang chờ chứng từ",
  "closing.reason.documentUndecided": "Đang chờ quyết định về chứng từ",
  "closing.reason.twoDocuments": "Có hai chứng từ",
  "closing.reason.correctionWaits": "Đang chờ chứng từ điều chỉnh",
  "closing.reason.underpaid": "Thanh toán thiếu",
  "closing.reason.canceledWithMoney": "Đã hủy nhưng tiền đã đến",
  "closing.kind.sale": "Bán hàng",
  "closing.kind.refund": "Hoàn tiền",
  "closing.kind.extraMoney": "Thanh toán thêm",
  "closing.kind.correction": "Điều chỉnh",
  "closing.doubleTakes.title": "Giao dịch nằm trong hai lần chốt",
  "closing.doubleTakes.description":
    "{count}× một giao dịch đã vào hai lần chốt do hai thiết bị thực hiện khi mất kết nối với nhau. Lần chốt tiếp theo sẽ điều chỉnh.",
  "closing.list.title": "Các lần chốt",
  "closing.list.empty":
    "Chưa có lần chốt nào. Lần đầu tiên sẽ hỏi việc chốt bắt đầu từ ngày nào.",
  "closing.opening.title": "Trước khi bắt đầu chốt",
  "closing.opening.upTo": "Mọi thứ trước {day}",
  "closing.opening.description":
    "Việc chốt bắt đầu từ ngày {day}. Mọi giao dịch trước ngày đó thuộc về đây theo quy tắc và không bao giờ vào lần chốt nào.",
  "closing.press.title": "Lần chốt mới",
  "closing.press.action": "Chốt",
  "closing.press.startDay": "Bắt đầu chốt từ ngày",
  "closing.press.startDay.description":
    "Đây là lần chốt đầu tiên. Mọi thứ trước ngày này nằm ngoài các lần chốt.",
  "closing.press.takeover.title": "Việc chốt được thực hiện trên thiết bị khác",
  "closing.press.takeover.description":
    "{device} đã thực hiện lần chốt gần nhất {number} lúc {time}. Chốt tại đây sẽ chuyển việc chốt sang thiết bị này.",
  "closing.press.takeover.action": "Nhận việc chốt và chốt tại đây",
  "closing.press.syncing.title": "Lần chốt gần nhất chưa đồng bộ về đây",
  "closing.press.syncing.description":
    "Có thể chưa có đủ các giao dịch của lần chốt đó ở đây, nên lần chốt này có thể lấy lại một số giao dịch. Hãy chờ đồng bộ xong rồi chốt. Nếu nó không bao giờ đồng bộ, vì thiết bị đã chốt không còn hoặc thiết bị này đã mất dữ liệu, chủ vẫn có thể chốt; lần chốt sau sẽ điều chỉnh giao dịch bị lấy hai lần.",
  "closing.press.closeAnyway": "Vẫn chốt",
  "closing.press.confirm.title": "Chốt ngay?",
  "closing.press.confirm.description":
    "Lần chốt {number} sẽ gồm mọi thứ hiển thị ở đây. Không thể hoàn tác lần chốt.",
  "closing.press.confirm.cancel": "Hủy",
  "closing.press.error.invalidStartDay":
    "Hãy chọn ngày bắt đầu không sau hôm nay.",
  "closing.press.error.lastClosingNotSynced":
    "Lần chốt gần nhất chưa đồng bộ đầy đủ về thiết bị này. Hãy chờ rồi chốt.",
  "closing.press.error.closingDeviceIsAnother":
    "Trong lúc đó một thiết bị khác đã chốt. Hãy xem lại rồi chốt.",
  "closing.press.error.closingIdTaken":
    "Một lần chốt có số này vẫn đang đồng bộ về thiết bị này. Hãy chờ rồi chốt.",
  "closing.totals.title": "Doanh thu",
  "closing.totals.empty": "Không có gì để chốt.",
  "closing.totals.total": "Tổng cộng",
  "closing.totals.goods": "Hàng hóa",
  "closing.totals.tips": "Tiền boa",
  "closing.totals.rounding": "Làm tròn",
  "closing.totals.overpayment": "Trả vượt giá hàng",
  "closing.totals.late": "Đồng bộ muộn",
  "closing.vat.title": "VAT theo thuế suất và ngày cung ứng",
  "closing.vat.rate": "{rate}%",
  "closing.vat.noRate": "Không VAT",
  "closing.vat.value": "{total} (VAT {tax})",
  "closing.devices.title": "Theo thiết bị",
  "closing.devices.app": "Ứng dụng tự đối chiếu",
  "closing.devices.unknown": "Thiết bị không xác định",
  "closing.cash.title": "Tiền mặt",
  "closing.cash.movement": "Biến động tiền mặt",
  "closing.cash.none": "Không có",
  "closing.ownerDeposit.title": "Chủ nộp tiền thay bitcoin",
  "closing.ownerDeposit.confirmed": "Đã nộp vào két",
  "closing.ownerDeposit.owed": "Chủ còn nợ",
  "closing.ownerDeposit.carried": "Trong đó {amount} từ các lần chốt trước",
  "closing.ownerDeposit.confirm": "Chủ đã nộp {amount} vào két",
  "closing.ownerDeposit.description":
    "Bitcoin nhận được thuộc về chủ, người nộp giá trị tương đương bằng tiền mặt vào két. Nếu chưa xác nhận, khoản này vẫn là nợ và chuyển sang lần chốt tiếp theo.",
  "closing.documents": "Chứng từ",
  "closing.heldBack.title": "Tạm giữ lại",
  "closing.corrections.title": "Điều chỉnh",
  "closing.entries.title": "Giao dịch",
  "closing.entries.empty":
    "Chưa có giao dịch nào của lần chốt này trên thiết bị này.",
  "closing.detail.title": "Lần chốt",
  "closing.detail.notFound": "Lần chốt này không có trên thiết bị này.",
  "closing.detail.unreadable":
    "Phiên bản ứng dụng này không đọc được lần chốt này. Hãy cập nhật ứng dụng.",
  "closing.detail.syncing":
    "Hiện có {synced} trên {count} giao dịch của lần chốt này trên thiết bị; phần còn lại đang đồng bộ.",
  "closing.detail.device": "Thiết bị",
  "closing.detail.takenOverFrom": "Nhận lại từ",
  "closing.detail.previous": "Lần chốt trước",
  "closing.payment.title": "Lần chốt",
  "closing.payment.in": "Trong lần chốt {number}",
  "closing.payment.inReturned": "Tiền đã hoàn lại, trong lần chốt {number}",
  "closing.payment.inCorrected":
    "Lần thứ hai trong lần chốt {number}, đã điều chỉnh",
  "closing.payment.inUncorrected":
    "Lần thứ hai trong lần chốt {number}, lần chốt tiếp theo sẽ điều chỉnh",
  "closing.payment.unclosed": "Chưa chốt · {reason}",
  "closing.payment.noClosings": "Chưa chốt: chưa có lần chốt nào",
  "closing.export.title": "Xuất cho kế toán",
  "closing.export.period": "Khoảng thời gian",
  "closing.export.detail": "Mức chi tiết",
  "closing.export.detail.summary": "Tổng hợp theo ngày",
  "closing.export.detail.records": "Từng bản ghi",
  "closing.export.detail.help": "Mức chi tiết nghĩa là gì",
  "closing.export.detail.help.summary":
    "Tổng hợp theo ngày – doanh thu mỗi ngày được cộng theo loại chứng từ, phương thức thanh toán và thuế suất VAT, để hạch toán doanh thu hằng ngày. Hóa đơn cho doanh nghiệp và chứng từ điều chỉnh của chúng nằm trên các dòng riêng, kèm người mua, để không bị hạch toán hai lần. Tệp luôn có cột cho mọi thuế suất VAT trong phần cài đặt. Biên lai sau đó được thay bằng hóa đơn sẽ được hoàn lại bằng một dòng âm trong tệp xuất chứa hóa đơn, ghi theo ngày cung cấp của biên lai, nên tệp xuất có thể chứa các dòng của tháng trước.",
  "closing.export.detail.help.records":
    "Từng bản ghi – mỗi chứng từ riêng, kèm người mua, mã số thuế của họ và chứng từ được điều chỉnh. Hãy dùng bản này cho tờ khai kiểm soát VAT.",
  "closing.export.period.lastMonth": "Tháng trước",
  "closing.export.period.thisMonth": "Tháng này",
  "closing.export.period.day": "Ngày",
  "closing.export.period.custom": "Tùy chọn",
  "closing.export.from": "Từ",
  "closing.export.to": "Đến",
  "closing.export.documents": "Chứng từ",
  "closing.export.file": "Tệp",
  "closing.export.error.notCzechBusiness":
    "Bản xuất cho kế toán chỉ dành cho cửa hàng tại Cộng hòa Séc.",
  "closing.export.failed": "Xuất không thành công.",
  "closing.export.saved": "Đã xuất.",
  "closing.export.cancel": "Hủy",
  "closing.export.submit": "Xuất",
} satisfies Record<keyof typeof enPayment, string>
