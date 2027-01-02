import type { enSettings } from "../en/settings.ts"

export const viSettings = {
  "settings.about.app.title": "{appName}",
  "settings.about.description": "Phiên bản, điều khoản và liên hệ",
  "settings.about.github.description": "Tham gia phát triển và theo dõi dự án",
  "settings.about.github.title": "Mã nguồn trên GitHub",
  "settings.about.privacy.body": `{appName} - CHÍNH SÁCH QUYỀN RIÊNG TƯ

1. THU THẬP DỮ LIỆU
{appName} không bán dữ liệu cá nhân và được thiết kế để giữ dữ liệu ứng dụng trên thiết bị của bạn. Ứng dụng lưu cài đặt máy thu tiền, danh mục mặt hàng, hồ sơ thanh toán và các hồ sơ vận hành liên quan trên thiết bị và đồng bộ dữ liệu ứng dụng qua Evolu.

2. DỮ LIỆU THANH TOÁN
Dữ liệu thanh toán và máy thu tiền có thể gồm số tiền, thời gian, tên mặt hàng, trạng thái thanh toán, thông tin ví Spark, mã thiết bị và các hồ sơ khác cần để vận hành máy thu tiền Bitcoin. Hãy giữ an toàn thiết bị, thông tin đăng nhập, bản sao lưu và dữ liệu truy cập ví, đặc biệt là cụm từ khôi phục.

3. KẾT NỐI MẠNG
Ứng dụng có thể kết nối với:
- Hạ tầng đồng bộ Evolu để đồng bộ dữ liệu ứng dụng local-first
- Các nhà vận hành và nhà cung cấp dịch vụ Spark để chạy ví Spark và gửi hoặc nhận thanh toán Bitcoin
- Các dịch vụ Lightning hoặc ví dùng để tạo hoặc hoàn tất thanh toán
- API giá hoặc tỷ giá khi bật quy đổi tiền pháp định
- Open Food Facts và Open Beauty Facts để tra mã vạch đã quét, nếu bật tra cứu sản phẩm
- Máy chủ của {appName} và nhà cung cấp AI của nó để trả lời trong trợ lý AI, nếu bật: câu hỏi của bạn, câu trả lời của trợ lý và, nếu bạn cho phép, các đơn và khoản thanh toán mà trợ lý đọc
- Ngân hàng của bạn (Fio banka hoặc MONETA Money Bank) để kiểm tra tiền đến, nếu đã thiết lập đối chiếu thanh toán: token truy cập ngân hàng của bạn và các yêu cầu lấy giao dịch của tài khoản
- Máy chủ của {appName} tại EU (Frankfurt) làm proxy cho các dịch vụ đã kết nối, nếu bạn cho phép trên thiết bị: phiên bản web gửi yêu cầu đến Fio banka và MONETA Money Bank qua máy chủ này, nên nó thấy token truy cập ngân hàng của bạn và phản hồi của ngân hàng (IBAN và các giao dịch của tài khoản, gồm số tiền, tài khoản đối ứng, tên người trả, các mã và lời nhắn cho người nhận). Máy chủ không lưu gì cả, chỉ chuyển tiếp. Ứng dụng di động gọi trực tiếp đến ngân hàng

Các dịch vụ này có thể có chính sách quyền riêng tư, nhật ký và quy định lưu giữ riêng.

4. PHÂN TÍCH VÀ BÁO LỖI
{appName} không dùng dịch vụ phân tích hay theo dõi. Có thể bật báo lỗi qua Sentry để giúp tìm nguyên nhân sự cố và lỗi. Tính năng này mặc định tắt và chỉ hoạt động khi bạn bật trong Cài đặt > Giới thiệu > Dữ liệu và quyền riêng tư. Khi bật, báo cáo lỗi có thể gồm thông tin thiết bị và ứng dụng, thông báo lỗi và stack trace; cụm từ khôi phục và số tài khoản ngân hàng được tự động che trước khi gửi.

5. MẠNG SPARK
Các khoản thanh toán qua ví Spark do các nhà vận hành và nhà cung cấp dịch vụ Spark xử lý; họ có thể thấy số tiền, thời gian giao dịch, mã ví và siêu dữ liệu liên quan.

6. SAO LƯU VÀ ĐỒNG BỘ
Nếu bật đồng bộ hoặc sao lưu, dữ liệu ứng dụng có thể được truyền đến hạ tầng đồng bộ. Hãy coi dữ liệu đã đồng bộ là dữ liệu kinh doanh và bảo vệ mọi thiết bị có thể truy cập.

7. XÓA DỮ LIỆU CỦA BẠN
{appName} không có tài khoản người dùng trên máy chủ để nhà vận hành có thể xem hoặc xóa dữ liệu thay bạn. Dữ liệu thuộc về một tài khoản nằm trên các thiết bị của bạn và gắn với cụm từ khôi phục.
- Để xóa dữ liệu trên thiết bị, hãy xóa tài khoản trong Cài đặt > Tài khoản ứng dụng, hoặc xóa dữ liệu ứng dụng và gỡ cài đặt (trong trình duyệt, xóa dữ liệu của trang). Hãy làm vậy trên mọi thiết bị có tài khoản.
- Dữ liệu đã đồng bộ được lưu ở dạng mã hóa trên các relay Evolu, vốn không đọc được dữ liệu. Dữ liệu có thể còn ở đó sau khi xóa tài khoản, nhưng không ai giải mã được nếu không có cụm từ khôi phục: khi bạn đã xóa tài khoản khỏi mọi thiết bị và hủy cụm từ, không ai còn đọc được nữa.
- Các báo cáo lỗi bạn đã chọn gửi được Sentry giữ trong thời hạn lưu giữ rồi xóa.
- Các khoản thanh toán đã thực hiện trên mạng Bitcoin, Lightning hoặc Spark, và dữ liệu đã gửi đến các dịch vụ bên thứ ba nêu trên, thì {appName} hoặc nhà vận hành không thể xóa.
Tài khoản đã xóa không thể khôi phục nếu không có cụm từ khôi phục.

8. LIÊN HỆ
Nếu có câu hỏi về quyền riêng tư hoặc dữ liệu của bạn, hãy viết cho chúng tôi qua biểu mẫu liên hệ tại {websiteUrl}/en#contact.

Cập nhật lần cuối: tháng 11 năm 2026`,
  "settings.about.privacy.description":
    "Dữ liệu ứng dụng được lưu trên thiết bị và đồng bộ qua Evolu.",
  "settings.about.privacy.heading": "Chính sách quyền riêng tư của {appName}",
  "settings.about.privacy.summary":
    "Soạn riêng cho máy thu tiền Bitcoin local-first.",
  "settings.about.privacy.title": "Dữ liệu và quyền riêng tư",
  "settings.about.terms.body": `{appName} - ĐIỀU KHOẢN DỊCH VỤ

1. CHẤP NHẬN
Khi dùng ứng dụng máy thu tiền này, bạn đồng ý với các điều khoản này.

2. BẢN CHẤT DỊCH VỤ
{appName} là máy thu tiền Bitcoin local-first dùng giao thức Spark cho thanh toán Bitcoin và Lightning cùng hạ tầng thanh toán liên quan. Bạn chịu trách nhiệm về cách cấu hình ứng dụng, các dịch vụ bạn dùng và cách xử lý số tiền đã nhận.

3. TRUY CẬP VÀ KHÔI PHỤC
Hãy giữ an toàn thiết bị, thông tin đăng nhập, bản sao lưu và mọi dữ liệu truy cập ví, đặc biệt là cụm từ khôi phục. {appName} không thể khôi phục thông tin đăng nhập đã mất, cụm từ khôi phục đã mất hoặc tiền gửi nhầm nơi nhận.

4. KHÔNG BẢO ĐẢM
Phần mềm này được cung cấp "nguyên trạng", không có bất kỳ bảo đảm nào. Bạn tự chịu rủi ro khi sử dụng.

5. GIỚI HẠN TRÁCH NHIỆM
Chúng tôi không chịu trách nhiệm về mất tiền, gián đoạn kinh doanh, thanh toán không thành công, lỗi phần mềm, lỗi người dùng hoặc sự cố của mạng hay dịch vụ bên thứ ba.

6. VÍ SPARK
Ví Spark do bạn tự quản: khóa được tạo trên thiết bị từ cụm từ khôi phục của bạn. Việc chuyển tiền dựa vào các nhà vận hành và nhà cung cấp dịch vụ Spark; họ có thể gặp sự cố, ngừng hoạt động hoặc thay đổi điều khoản. Chỉ giữ số dư mà bạn chấp nhận có thể mất.

7. QUYỀN RIÊNG TƯ
{appName} được thiết kế để lưu dữ liệu ứng dụng trên thiết bị và đồng bộ qua Evolu. Các khoản thanh toán vẫn có thể được xử lý qua mạng Spark, dịch vụ Lightning hoặc hạ tầng bên thứ ba khác, vốn có thể có chính sách quyền riêng tư và nhật ký riêng.

8. CẬP NHẬT
Các điều khoản này có thể được cập nhật. Tiếp tục dùng {appName} nghĩa là bạn chấp nhận điều khoản đã cập nhật.

Cập nhật lần cuối: tháng 10 năm 2026`,
  "settings.about.terms.description":
    "Đọc các điều khoản áp dụng khi dùng {appName}.",
  "settings.about.terms.heading": "Điều khoản dịch vụ của {appName}",
  "settings.about.terms.summary":
    "Soạn riêng cho máy thu tiền Bitcoin local-first.",
  "settings.about.terms.title": "Điều khoản dịch vụ",
  "settings.about.title": "Giới thiệu",
  "settings.accountAndSync": "Tài khoản và đồng bộ",
  "settings.accounts.add.title": "Thêm tài khoản",
  "settings.accounts.list.active": "Đang dùng",
  "settings.accounts.list.remove": "Xóa",
  "settings.accounts.list.switch": "Chuyển sang",
  "settings.accounts.nav.description": "Các tài khoản trên thiết bị này",
  "settings.accounts.nav.title": "Tài khoản",
  "settings.accounts.remove.confirm.cancel": "Giữ tài khoản",
  "settings.accounts.remove.confirm.confirm": "Xóa tài khoản",
  "settings.accounts.remove.confirm.description":
    "Thiết bị này sẽ quên tài khoản và xóa dữ liệu của nó. Những thay đổi chưa được gửi đi sẽ không bao giờ được gửi. Chỉ cụm từ khôi phục mới lấy lại được — nếu không có, mọi thứ trong tài khoản sẽ mất vĩnh viễn.",
  "settings.accounts.remove.confirm.title": "Xóa {name}?",
  "settings.accounts.restore.failed":
    "Không khôi phục được tài khoản. Vui lòng thử lại.",
  "settings.accounts.restore.mnemonic.checksum":
    "Các từ hợp lệ nhưng cụm từ thì không. Hãy kiểm tra thứ tự và lỗi gõ.",
  "settings.accounts.restore.mnemonic.foreign":
    "Đây có vẻ là seed của ví khác. {appName} chỉ khôi phục cụm từ 20 từ của chính nó.",
  "settings.accounts.restore.mnemonic.invalid":
    "Nhập 20 từ của cụm từ khôi phục {appName}.",
  "settings.accounts.restore.mnemonic.label": "Cụm từ khôi phục",
  "settings.accounts.restore.mnemonic.required": "Cần nhập cụm từ khôi phục.",
  "settings.accounts.restore.mnemonic.wordCount": "Cụm từ khôi phục có 20 từ.",
  "settings.accounts.title": "Tài khoản",
  "settings.appVersion": "Phiên bản ứng dụng:",
  "settings.appVersionCode": "Mã phiên bản:",
  "settings.appearance": "Giao diện và ngôn ngữ",
  "settings.cashRegisterAccount.enabled.label": "Bật két tiền",
  "settings.cardSwitchioAccount.enabled.label": "Bật máy POS thẻ",
  "settings.qerkoTerminal.advanced": "Tùy chọn khác",
  "settings.qerkoTerminal.code.back": "Quay lại",
  "settings.qerkoTerminal.code.confirm": "Xác nhận",
  "settings.qerkoTerminal.code.expired": "Mã đã hết hạn. Hãy yêu cầu mã mới.",
  "settings.qerkoTerminal.code.instructions":
    "Nhập mã 4 chữ số mà Qerko đã gửi qua e-mail cho chủ công ty bạn đã nhập. Nếu không nhận được e-mail, hãy liên hệ hỗ trợ kỹ thuật Qerko.",
  "settings.qerkoTerminal.code.invalid": "Mã sai. Số lần còn lại: {count}.",
  "settings.qerkoTerminal.code.label": "Mã xác nhận",
  "settings.qerkoTerminal.code.maxAttempts":
    "Nhập sai mã quá nhiều lần. Hãy yêu cầu mã mới.",
  "settings.qerkoTerminal.code.resend": "Gửi lại mã",
  "settings.qerkoTerminal.code.resendIn": "Bạn có thể gửi lại mã sau {time}.",
  "settings.qerkoTerminal.code.title": "Nhập mã",
  "settings.qerkoTerminal.company.country.label": "Quốc gia",
  "settings.qerkoTerminal.company.identificationNumber.invalid":
    "Nhập mã số công ty (IČO).",
  "settings.qerkoTerminal.company.identificationNumber.label":
    "Mã số công ty (IČO)",
  "settings.qerkoPayment.title": "Thanh toán Qerko",
  "settings.qerkoPayment.unpaired.description":
    "Kết nối tài khoản Qerko của công ty để khách thanh toán bằng cách quét mã QR trong ứng dụng Qerko. Qerko gửi mã xác nhận đến e-mail của công ty.",
  "settings.qerkoPayment.confirm.description":
    "Thanh toán Qerko của mọi thiết bị chỉ đi qua một thiết bị của tài khoản tại một thời điểm. Hãy giữ thiết bị đó bật và mở ứng dụng khi khách thanh toán.",
  "settings.qerkoPayment.confirm.thisDevice":
    "Thiết bị này nhận thanh toán Qerko",
  "settings.qerkoPayment.confirm.finish": "Hoàn tất",
  "settings.qerkoPayment.paired.title": "Đã kết nối Qerko",
  "settings.qerkoPayment.paired.description":
    "Khách thanh toán bằng cách quét mã QR trong ứng dụng Qerko.",
  "settings.qerkoPayment.paired.device": "Nhận thanh toán",
  "settings.qerkoPayment.paired.connection": "Kết nối",
  "settings.qerkoPayment.device.none": "Không có thiết bị",
  "settings.qerkoPayment.device.this": "{name} (thiết bị này)",
  "settings.qerkoPayment.device.other": "Thiết bị khác",
  "settings.qerkoPayment.acceptHere": "Nhận trên thiết bị này",
  "settings.qerkoPayment.stopHere": "Ngừng nhận ở đây",
  "settings.qerkoPayment.sandbox": "Môi trường thử",
  "settings.qerkoPayment.connection.idle": "Chưa kết nối",
  "settings.qerkoPayment.connection.connecting": "Đang kết nối…",
  "settings.qerkoPayment.connection.connected": "Đã kết nối",
  "settings.qerkoPayment.connection.reconnecting":
    "Mất kết nối, đang kết nối lại…",
  "settings.qerkoPayment.connection.stolen":
    "Một kết nối khác đã tiếp quản thanh toán Qerko. Hãy chọn lại thiết bị này để lấy lại.",
  "settings.qerkoPayment.connection.unauthorized":
    "Qerko không còn chấp nhận kết nối này. Hãy hủy ghép nối rồi ghép nối lại.",
  "settings.qerkoPayment.status.noDevice":
    "Không có thiết bị nào nhận thanh toán Qerko",
  "settings.qerkoPayment.unpair.confirm.description":
    "Thanh toán Qerko sẽ dừng trên mọi thiết bị. Các khoản đã nhận giữ nguyên.",
  "settings.qerkoPayment.location.title": "Chọn địa điểm",
  "settings.qerkoPayment.location.description":
    "Thanh toán Qerko sẽ về địa điểm bạn chọn ở đây. Để đổi sau này, hãy hủy ghép nối rồi ghép nối lại.",
  "settings.qerkoPayment.location.label": "Địa điểm",
  "settings.qerkoPayment.location.empty":
    "Qerko không có địa điểm đang hoạt động nào của công ty này.",
  "settings.qerkoPayment.location.failed":
    "Không tải được các địa điểm. Hãy kiểm tra kết nối rồi thử lại.",
  "settings.qerkoPayment.location.keyRejected":
    "Qerko không còn chấp nhận kết nối này. Hãy hủy ghép nối rồi ghép nối lại.",
  "settings.qerkoPayment.location.notFound":
    "Qerko không còn biết địa điểm này. Hãy chọn địa điểm khác.",
  "settings.qerkoPayment.location.retry": "Thử lại",
  "settings.qerkoPayment.location.use": "Dùng địa điểm này",
  "settings.qerkoPayment.location.none": "Chưa chọn địa điểm",
  "settings.qerkoPayment.paired.company": "Công ty",
  "settings.qerkoPayment.readiness.active": "Đang hoạt động",
  "settings.qerkoPayment.readiness.connecting": "Đang kết nối…",
  "settings.qerkoPayment.readiness.notAccepting": "Không nhận thanh toán",
  "settings.qerkoPayment.paired.enabled": "Phương thức đang bật",
  "settings.qerkoPayment.paired.success.title": "Thanh toán Qerko đã bật",
  "settings.qerkoPayment.paired.success.description":
    "Khách thanh toán bằng cách quét mã QR trên màn hình thanh toán, trong thẻ Qerko.",
  "settings.qerkoPayment.paired.success.noDevice":
    "Chưa có thiết bị nào nhận. Hãy chọn một thiết bị bên dưới.",
  "settings.qerkoPayment.enabled.label": "Bật thanh toán Qerko",
  "settings.qerkoPayment.status.notPaired": "Chưa ghép nối với Qerko",
  "settings.qerkoTerminal.enabled.label": "Bật máy POS Qerko",
  "settings.qerkoTerminal.environment.description":
    "Môi trường thử dùng dữ liệu thử và không trừ tiền thẻ thật. Chỉ chọn để thử kết nối.",
  "settings.qerkoTerminal.environment.label": "Môi trường Qerko",
  "settings.qerkoTerminal.environment.production": "Chính thức",
  "settings.qerkoTerminal.environment.sandbox": "Môi trường thử",
  "settings.qerkoTerminal.error.unreachable":
    "Không kết nối được Qerko. Hãy kiểm tra kết nối rồi thử lại.",
  "settings.qerkoTerminal.paired.company": "Công ty",
  "settings.qerkoTerminal.paired.description":
    "Thanh toán thẻ trên thiết bị này đi đến máy POS chọn bên dưới.",
  "settings.qerkoTerminal.paired.environmentReadOnly":
    "Để đổi môi trường, hãy hủy ghép nối rồi ghép nối lại.",
  "settings.qerkoTerminal.paired.keyName": "Tên kết nối",
  "settings.qerkoTerminal.paired.title": "Đã kết nối Qerko",
  "settings.qerkoTerminal.requestCode": "Gửi mã",
  "settings.qerkoTerminal.status.noTerminal":
    "Chưa chọn máy POS trên thiết bị này",
  "settings.qerkoTerminal.status.notPaired": "Chưa ghép nối với Qerko",
  "settings.cardSwitchioAccount.info.contract":
    "hợp đồng đã ký với nhà cung cấp giải pháp thanh toán, ví dụ Comgate.",
  "settings.cardSwitchioAccount.info.description":
    "Để nhận thanh toán thẻ, bạn cần:",
  "settings.cardSwitchioAccount.info.switchioPay":
    "ứng dụng SwitchioPay trên thiết bị này,",
  "settings.cardSwitchioAccount.info.switchioPayLink": "Về SwitchioPay",
  "settings.cardSwitchioAccount.info.title": "Thanh toán thẻ",
  "settings.cardSwitchioAccount.autoLaunch.title": "Mở máy POS",
  "settings.cardSwitchioAccount.autoLaunch.description":
    "Khi nào màn hình thanh toán tự mở SwitchioPay mà không cần nút.",
  "settings.cardSwitchioAccount.autoLaunch.open.title":
    "Ngay khi mở thanh toán",
  "settings.cardSwitchioAccount.autoLaunch.open.description":
    "Cả khi thanh toán mở ở tab thẻ. Nếu khách trả bằng cách khác, đóng SwitchioPay sẽ để lại một giao dịch cần kiểm tra.",
  "settings.cardSwitchioAccount.autoLaunch.select.title": "Khi chuyển sang thẻ",
  "settings.cardSwitchioAccount.autoLaunch.select.description":
    "Khi bạn chạm vào tab thẻ. Thanh toán mở sẵn ở tab này sẽ chờ nút.",
  "settings.cardSwitchioAccount.autoLaunch.button.title": "Chỉ bằng nút",
  "settings.cardSwitchioAccount.autoLaunch.button.description":
    "SwitchioPay chỉ mở khi bạn chạm vào Trả bằng thẻ.",
  "settings.cardSwitchioAccount.manualConfirm.title": "Xác nhận thủ công",
  "settings.cardSwitchioAccount.manualConfirm.description":
    "Cho phép đánh dấu thanh toán thẻ là đã trả mà không cần SwitchioPay, ví dụ khi thẻ đã được thanh toán trên máy POS khác.",
  "settings.cardSwitchioAccount.manualConfirm.label":
    "Cho phép xác nhận thủ công",
  "settings.cardSwitchioAccount.notInstalledWarning":
    "Ứng dụng SwitchioPay chưa được cài trên thiết bị này.",
  "settings.cardSwitchioAccount.nativeRuntimeWarning":
    "Máy POS thẻ chỉ có trong ứng dụng gốc.",
  "catalog.categories.add": "Thêm danh mục",
  "catalog.categories.delete": "Xóa danh mục",
  "catalog.categories.delete.confirm.cancel": "Hủy",
  "catalog.categories.delete.confirm.confirm": "Xóa",
  "catalog.categories.delete.confirm.description":
    "Các mặt hàng thuộc {name} sẽ hiện là chưa phân loại sau khi xóa.",
  "catalog.categories.delete.confirm.title": "Xóa {name}?",
  "catalog.categories.description": "Nhóm sản phẩm và dịch vụ của bạn",
  "catalog.categories.empty.description":
    "Thêm danh mục để nhóm sản phẩm và dịch vụ, rồi gán trong biểu mẫu mặt hàng.",
  "catalog.categories.empty.title": "Chưa có danh mục nào",
  "catalog.categories.emptySearch": "Không có danh mục nào khớp.",
  "catalog.categories.form.card.description":
    "Tên hiện khi nhóm mặt hàng và lọc trên màn hình đơn.",
  "catalog.categories.form.card.title": "Chi tiết",
  "catalog.categories.form.invalidId": "Mã danh mục không hợp lệ.",
  "catalog.categories.form.name.invalid": "Nhập tên.",
  "catalog.categories.form.name.label": "Tên",
  "catalog.categories.form.name.placeholder": "vd. Đồ uống",
  "catalog.categories.form.notFound": "Danh mục này không còn tồn tại.",
  "catalog.categories.form.save.create": "Thêm danh mục",
  "catalog.categories.form.saved.create": "Đã thêm danh mục.",
  "catalog.categories.form.title.create": "Thêm danh mục",
  "catalog.categories.form.title.edit": "Sửa danh mục",
  "catalog.categories.search": "Tìm danh mục...",
  "catalog.categories.search.clear.aria": "Xóa tìm kiếm",
  "catalog.categories.title": "Danh mục",
  "settings.cashuAccount.title": "Ví Linky",
  "settings.cashuAccount.wallet.title": "Ví dùng chung với Linky",
  "settings.cashuAccount.wallet.description":
    "Thanh toán Cashu vào cùng ví ecash mà ứng dụng Linky của bạn hiển thị. Số dư gồm cả tiền nhận trong Linky.",
  "settings.cashuAccount.defaultMint": "Mint mặc định",
  "settings.cashuAccount.syncing": "Đang đồng bộ ví với Linky...",
  "settings.cashuAccount.empty": "Ví chưa có ecash.",
  "settings.cashuMints.title": "Mint",
  "settings.cashuMints.known": "Mint của bạn",
  "settings.cashuMints.suggested": "Mint gợi ý",
  "settings.cashuMints.empty": "Ví chưa biết mint nào.",
  "settings.cashuMints.default": "Mặc định",
  "settings.cashuMints.add": "Thêm mint",
  "settings.cashuMints.url": "URL của mint",
  "settings.cashuMints.addDescription":
    "Mint được kiểm tra trước khi thêm. Việc thêm không đổi mint mặc định cũng như loại token dùng để trả các khoản thanh toán của bạn.",
  "settings.cashuMints.addError.invalid": "Đây không phải URL của mint.",
  "settings.cashuMints.addError.unreachable": "Mint không phản hồi.",
  "settings.cashuMints.addError.rejected":
    "Mint bị từ chối: không tải được hoặc liệt kê khóa của mint khác.",
  "settings.cashuMints.invalid": "URL của mint này không hợp lệ.",
  "settings.cashuMints.infoUnavailable": "Mint không phản hồi.",
  "settings.cashuMints.balance": "Số dư: {amount}",
  "settings.cashuMints.defaultWarning":
    "Các khoản Cashu mới sẽ dùng mint này, cả trong Linky. Địa chỉ Lightning của Linky vẫn nhận tiền vào mint cũ cho đến khi bạn đổi mặc định trong Linky.",
  "settings.cashuMints.setDefault": "Đặt làm mặc định",
  "settings.cashuMints.remove": "Xóa mint",
  "settings.cashuMints.removeError.inUse":
    "Mint vẫn còn ecash nên không thể xóa.",
  "settings.cashuMints.move.title": "Chuyển tiền",
  "settings.cashuMints.move.description":
    "Chuyển ecash từ mint này sang mint mặc định {mint} qua Lightning.",
  "settings.cashuMints.move.amount": "Số tiền theo sat",
  "settings.cashuMints.move.amountDescription": "Để trống để chuyển tất cả.",
  "settings.cashuMints.move.estimate": "Ước tính chi phí",
  "settings.cashuMints.move.estimateResult":
    "{amount} sẽ đến; tối đa {total} rời mint này.",
  "settings.cashuMints.move.confirm": "Chuyển",
  "settings.cashuMints.movePinDetail": "{amount} đến {mint}",
  "settings.cashuMints.moveError.unreachable":
    "Một mint không phản hồi. Hãy thử lại sau.",
  "settings.cashuMints.moveError.rejected": "Một mint từ chối việc chuyển.",
  "settings.cashuMints.moveError.nothing": "Không có gì để chuyển.",
  "settings.cashuMints.moveError.insufficient":
    "Số dư không đủ cho số tiền này và phí.",
  "settings.cashuMints.moveError.pending":
    "Đang chuyển; việc chuyển sẽ tự hoàn tất.",
  "settings.cashuAccount.mints": "Mint",
  "settings.cashuAccount.mintsDescription": "Mint mặc định, số dư, chuyển tiền",
  "settings.cashuAccount.withdraw": "Rút tiền",
  "settings.cashuAccount.withdrawDescription":
    "Gửi ecash ra ngoài qua Lightning",
  "settings.cashuAccount.enabled.label": "Nhận Cashu",
  "settings.dayEnd.calendarDays":
    "Chứng từ, kế toán và tệp xuất vẫn tính ngày từ nửa đêm.",
  "settings.dayEnd.description":
    "Các giao dịch bán hàng trước giờ này được tính vào ngày hôm trước, trong Hoạt động và Thống kê, kể cả các giao dịch đã qua. Hãy đặt muộn hơn giờ đóng cửa một hoặc hai tiếng.",
  "settings.dayEnd.midnight": "Nửa đêm",
  "settings.dayEnd.title": "Kết thúc ngày",
  "settings.debugConsole.cashu.title": "Ví Cashu Linky (phát triển)",
  "settings.debugConsole.cashu.activeShard": "Shard đang dùng: {index}",
  "settings.debugConsole.cashu.hydrated": "Đã nạp: {hydrated}",
  "settings.debugConsole.cashu.noBalance": "Không có proof khả dụng.",
  "settings.debugConsole.cashu.writeTestSetting": "Ghi cài đặt thử cho Linky",
  "settings.debugConsole.clear": "Xóa",
  "settings.debugConsole.description": "Xem đầu ra console của ứng dụng",
  "settings.debugConsole.empty": "Chưa ghi được mục console nào.",
  "settings.debugConsole.history.title": "Lịch sử đầu ra console",
  "settings.debugConsole.pause": "Tạm dừng",
  "settings.debugConsole.resume": "Tiếp tục",
  "settings.debugConsole.title": "Console gỡ lỗi",
  "settings.debugConsole.copy": "Sao chép",
  "settings.debugConsole.copied": "Đã sao chép vào bộ nhớ tạm",
  "settings.debugConsole.copyFailed": "Không thể sao chép vào bộ nhớ tạm",
  "settings.debugConsole.showPayload": "Hiện payload",
  "settings.debugConsole.copyEntry": "Sao chép mục",
  "settings.debugConsole.export": "Xuất",
  "settings.debugConsole.exported": "Đã xuất nhật ký",
  "settings.debugConsole.exportFailed": "Không thể xuất nhật ký",
  "settings.debugConsole.filter.level": "Mức độ",
  "settings.debugConsole.filter.level.all": "Tất cả",
  "settings.debugConsole.filter.level.info": "Info+",
  "settings.debugConsole.filter.level.warn": "Cảnh báo+",
  "settings.debugConsole.filter.level.error": "Lỗi",
  "settings.debugConsole.filter.levelWithCount": "{level} ({count})",
  "settings.debugConsole.filter.sources": "Nguồn",
  "settings.debugConsole.filter.source.other": "Khác",
  "settings.debugConsole.filter.search": "Tìm trong nhật ký",
  "settings.debugConsole.filter.noMatches": "Không có mục nào khớp với bộ lọc.",
  "settings.debugConsole.filter.clear": "Xóa bộ lọc",
  "settings.debugConsole.filter.counter": "{shown} / {total}",
  "settings.debugConsole.sendToSupport": "Gửi cho bộ phận hỗ trợ",
  "settings.debugConsole.sendToSupport.confirm.title":
    "Gửi nhật ký cho bộ phận hỗ trợ?",
  "settings.debugConsole.sendToSupport.confirm.description":
    "Nhật ký đang hiển thị, đã ẩn các thông tin bí mật, sẽ được gửi cho đội hỗ trợ dưới dạng tin nhắn trò chuyện. Nhật ký dài sẽ được rút gọn còn các mục mới nhất.",
  "settings.debugConsole.sendToSupport.confirm.action": "Gửi",
  "settings.debugConsole.sendToSupport.confirm.cancel": "Hủy",
  "settings.debugConsole.sendToSupport.message.intro":
    "Nhật ký console gỡ lỗi ({count} mục):",
  "settings.debugConsole.sendToSupport.message.truncated":
    "(rút gọn còn {count} mục mới nhất trên tổng số {total})",
  "settings.debugConsole.sent": "Đã gửi nhật ký cho bộ phận hỗ trợ",
  "settings.debugConsole.sendFailed": "Không thể gửi nhật ký",
  "settings.demoData.accountName": "Quán cà phê demo",
  "settings.demoData.action": "Tạo tài khoản demo",
  "settings.demoData.action.pending": "Đang tạo…",
  "settings.demoData.confirm.cancel": "Hủy",
  "settings.demoData.confirm.confirm": "Tạo và sinh dữ liệu",
  "settings.demoData.confirm.description":
    "Ứng dụng chuyển sang tài khoản demo mới và điền dữ liệu giả lập. Cách duy nhất để quay lại là xóa tài khoản demo.",
  "settings.demoData.confirm.title": "Tạo tài khoản demo?",
  "settings.demoData.current.description":
    "Mọi thứ trong đó là giả lập và không bao giờ đồng bộ. Hãy chuyển về tài khoản thật trong mục Tài khoản.",
  "settings.demoData.current.title": "Bạn đang ở tài khoản demo",
  "settings.demoData.description":
    "Điền doanh số giả lập vào một tài khoản demo riêng",
  "settings.demoData.title": "Dữ liệu demo",
  "settings.demoData.warning.duration":
    "Việc tạo bắt đầu từ hôm nay và lùi từng ngày. Ba tháng mất khoảng nửa giờ, lâu hơn trên điện thoại, nhưng bạn có thể dừng bất cứ lúc nào: ngày đang tạo sẽ được hoàn tất và lịch sử đến lúc đó được giữ lại.",
  "settings.demoData.warning.irreversible":
    "Tài khoản demo được điền tối đa ba tháng mặt hàng, bàn, thanh toán và hoàn tiền giả lập, không thể hoàn tác. Không thể xóa từng mục, chỉ xóa được cùng toàn bộ tài khoản demo.",
  "settings.demoData.warning.newAccount":
    "Một tài khoản mới “{name}” được tạo trên thiết bị này và trở thành tài khoản đang dùng. Tài khoản hiện tại và dữ liệu của nó không bị ảnh hưởng; hãy chuyển lại trong mục Tài khoản.",
  "settings.demoData.warning.relays":
    "Các relay đồng bộ bị tắt cho tài khoản demo và không thể bật, nên dữ liệu giả lập không bao giờ đến relay hay thiết bị khác.",
  "settings.demoData.warning.services":
    "Không có gì được gửi đến ngân hàng, máy POS thẻ hay mạng Lightning: mọi dịch vụ bên ngoài đều được mô phỏng. EET luôn tắt.",
  "settings.demoData.warning.title": "Đọc trước khi tạo",
  "settings.developers": "Nhà phát triển",
  "settings.otaUpdates.title": "Cập nhật OTA",
  "settings.otaUpdates.unknown": "Không rõ kênh",
  "settings.otaUpdates.edgeConfirm.title": "Chuyển sang Edge?",
  "settings.otaUpdates.edgeConfirm.description":
    "Edge có các bản cập nhật thử nghiệm có thể làm gián đoạn việc bán hàng. Chỉ sử dụng trên thiết bị thử nghiệm.",
  "settings.otaUpdates.edgeConfirm.confirm": "Chuyển sang Edge",
  "settings.otaUpdates.edgeConfirm.cancel": "Hủy",
  "settings.otaUpdates.channel.production.title": "Chính thức",
  "settings.otaUpdates.channel.edge.title": "Edge",
  "settings.otaUpdates.checkNow": "Kiểm tra cập nhật",
  "settings.otaUpdates.channel.edge.description":
    "Phiên bản mới nhất, để dùng thử trước mọi người",
  "settings.otaUpdates.description": "Kênh, trạng thái và cài đặt bản cập nhật",
  "settings.otaUpdates.descriptionPending":
    "Phiên bản mới đã sẵn sàng để cài đặt",
  "settings.otaUpdates.off.title": "Cập nhật OTA bị tắt trong bản dựng này",
  "settings.otaUpdates.off.native":
    "Bản dựng phát triển và thử nghiệm chạy mã được dựng cùng chúng.",
  "settings.otaUpdates.emergency.title":
    "Bản cập nhật mới nhất không khởi động được",
  "settings.otaUpdates.emergency.description":
    "{appName} đang chạy phiên bản tích hợp sẵn trong ứng dụng.",
  "settings.otaUpdates.state.checking": "Đang kiểm tra bản cập nhật…",
  "settings.otaUpdates.state.downloading": "Đang tải bản cập nhật…",
  "settings.otaUpdates.state.failed": "Kiểm tra thất bại",
  "settings.otaUpdates.state.pending": "Phiên bản mới đã sẵn sàng",
  "settings.otaUpdates.state.upToDate": "Bạn đang dùng phiên bản mới nhất",
  "settings.otaUpdates.state.unchecked": "Chưa kiểm tra kể từ khi khởi động",
  "settings.otaUpdates.state.lastCheck": "Đã kiểm tra {time}",
  "settings.otaUpdates.state.pendingUpdate": "Bản cập nhật {id}",
  "settings.otaUpdates.install": "Cài đặt và khởi động lại",
  "settings.otaUpdates.installHint":
    "Khởi động lại mất vài giây. Các hóa đơn đang mở vẫn được giữ nguyên.",
  "settings.otaUpdates.channel.title": "Kênh cập nhật",
  "settings.otaUpdates.channel.hint":
    "Sau khi đổi kênh, {appName} tìm bản cập nhật ngay. Phiên bản đã tải sẽ chạy sau khi khởi động lại.",
  "settings.otaUpdates.channel.production.description":
    "Phiên bản ổn định cho bán hàng hằng ngày",
  "settings.otaUpdates.running.title": "Phiên bản đang chạy",
  "settings.otaUpdates.running.versionCode": "Mã phiên bản {code}",
  "settings.otaUpdates.running.update": "Bản cập nhật",
  "settings.otaUpdates.running.embedded": "Tích hợp trong ứng dụng",
  "settings.otaUpdates.running.createdAt": "Phát hành",
  "settings.otaUpdates.running.commit": "Commit",
  "settings.otaUpdates.running.runtime": "Runtime",
  "settings.otaUpdates.running.server": "Máy chủ",
  "settings.otaUpdates.report.title": "Chia sẻ báo cáo cập nhật",
  "settings.otaUpdates.report.description":
    "Trạng thái và nhật ký 24 giờ qua dưới dạng tệp JSON",
  "settings.otaUpdates.report.failed": "Không thể chia sẻ báo cáo.",
  "settings.donations.amount.invalid": "Nhập số sat nguyên dương.",
  "settings.donations.amount.range": "Số tiền nằm ngoài mức ủng hộ cho phép.",
  "settings.donations.amount.required": "Nhập số tiền ủng hộ.",
  "settings.donations.create": "Tạo hóa đơn",
  "settings.donations.create.pending": "Đang tạo hóa đơn...",
  "settings.donations.description": "Ủng hộ phát triển {appName}",
  "settings.donations.fiat.description": "Dùng loại tiền pháp định đang chọn.",
  "settings.donations.fiat.label": "Số tiền",
  "settings.donations.form.description":
    "Nhập một trong hai số tiền. Ô còn lại được tính theo tỷ giá BTC hiện tại.",
  "settings.donations.form.title": "Số tiền ủng hộ",
  "settings.donations.history.amount": "{amount} sat",
  "settings.donations.history.empty.description":
    "Các khoản ủng hộ sẽ hiện ở đây khi nhận được.",
  "settings.donations.history.empty.title": "Chưa có khoản ủng hộ nào",
  "settings.donations.history.error": "Không tải được lịch sử ủng hộ.",
  "settings.donations.history.more": "Xem thêm",
  "settings.donations.history.retry": "Thử lại",
  "settings.donations.history.title": "Các khoản ủng hộ gần đây",
  "settings.donations.invoice.backToSettings": "Quay lại cài đặt",
  "settings.donations.invoice.copied": "Đã sao chép hóa đơn.",
  "settings.donations.invoice.copy": "Sao chép hóa đơn",
  "settings.donations.invoice.copyFailed": "Không sao chép được hóa đơn.",
  "settings.donations.invoice.description":
    "Quét hóa đơn Lightning này để trả.",
  "settings.donations.invoice.error": "Không tạo được hóa đơn ủng hộ.",
  "settings.donations.invoice.missing": "Thiếu hóa đơn ủng hộ.",
  "settings.donations.invoice.openWallet": "Mở trong ví",
  "settings.donations.invoice.title": "Hóa đơn Lightning",
  "settings.donations.invoice.verify.error": "Không kiểm tra được thanh toán.",
  "settings.donations.invoice.verify.paid": "Đã nhận thanh toán",
  "settings.donations.invoice.verify.paid.description":
    "Cảm ơn bạn đã ủng hộ phát triển ứng dụng này.",
  "settings.donations.invoice.verify.waiting": "Đang chờ thanh toán...",
  "settings.donations.metadata.error":
    "Không tải được địa chỉ Lightning ủng hộ.",
  "settings.donations.rate.error": "Không tải được tỷ giá BTC.",
  "settings.donations.sats.description": "Chỉ nhận số sat nguyên.",
  "settings.donations.sats.label": "Sat",
  "settings.donations.sats.range": "Mức cho phép: {min}-{max} sat.",
  "settings.donations.title": "Ủng hộ",
  "settings.eet.attempt.answeredIn": "Phản hồi sau",
  "settings.eet.attempt.device": "Thiết bị gửi",
  "settings.eet.attempt.error": "Lỗi",
  "settings.eet.attempt.errorCode": "Mã lỗi",
  "settings.eet.attempt.errorType": "Loại lỗi",
  "settings.eet.attempt.messageUuid": "UUID tin nhắn",
  "settings.eet.attempt.milliseconds": "{ms} ms",
  "settings.eet.attempt.next": "Lần thử tiếp theo",
  "settings.eet.attempt.noRequest": "Yêu cầu chưa được gửi",
  "settings.eet.attempt.noResponse": "Không nhận được phản hồi",
  "settings.eet.attempt.notFound": "Yêu cầu này không có trên thiết bị.",
  "settings.eet.attempt.note.unanswered":
    "Yêu cầu đã được gửi nhưng không nhận được phản hồi hợp lệ. EET có thể đã ghi nhận nó, vì vậy các lần thử tiếp theo được gửi dưới dạng gửi lại.",
  "settings.eet.attempt.note.unfinished":
    "Yêu cầu đã được gửi nhưng kết quả chưa được ghi lại: hoặc vẫn đang chờ phản hồi, hoặc ứng dụng đã dừng trước khi có phản hồi. EET có thể đã ghi nhận nó, vì vậy các lần thử tiếp theo được gửi dưới dạng gửi lại.",
  "settings.eet.attempt.previous": "Lần thử trước",
  "settings.eet.attempt.progress": "Diễn biến",
  "settings.eet.attempt.refund": "Hoàn tiền {amount}",
  "settings.eet.attempt.request": "Yêu cầu",
  "settings.eet.attempt.response": "Phản hồi",
  "settings.eet.attempt.sale": "Doanh thu đã gửi",
  "settings.eet.attempt.sentAt": "Đã gửi",
  "settings.eet.attempt.share": "Chia sẻ {label}",
  "settings.eet.attempt.shareFailed": "Không thể chia sẻ tệp.",
  "settings.eet.attempt.submission": "Lần gửi",
  "settings.eet.attempt.submission.first": "Lần đầu",
  "settings.eet.attempt.submission.repeat": "Gửi lại",
  "settings.eet.attempt.subtitle.first": "{title} · gửi lần đầu",
  "settings.eet.attempt.subtitle.repeat": "{title} · gửi lại",
  "settings.eet.attempt.title": "Yêu cầu gửi EET",
  "settings.eet.attempt.totalAmount": "Tổng doanh thu",
  "settings.eet.attempt.waited": "Đã chờ",
  "settings.eet.attempt.xmlSize": "XML · {size}",
  "settings.eet.certificate.description":
    "Chứng thư do CA EET cấp để ký doanh thu. EIČ báo cáo lấy từ chứng thư này, và {appName} không lưu mật khẩu của nó.",
  "settings.eet.certificate.eic": "EIČ báo cáo",
  "settings.eet.certificate.error.expired": "Chứng thư đã hết hạn.",
  "settings.eet.certificate.error.fileRequired": "Chọn tệp chứng thư.",
  "settings.eet.certificate.error.notYetValid": "Chứng thư chưa có hiệu lực.",
  "settings.eet.certificate.error.unreadable":
    "Tệp không phải chứng thư máy tính tiền đọc được.",
  "settings.eet.certificate.error.withoutEic": "Chứng thư không ghi EIČ.",
  "settings.eet.certificate.error.withoutKey":
    "Tệp không có khóa riêng cho chứng thư.",
  "settings.eet.certificate.error.wrongPassword": "Sai mật khẩu.",
  "settings.eet.certificate.expired.description":
    "Không thể báo doanh thu cho đến khi nhập chứng thư mới.",
  "settings.eet.certificate.expired.title": "Chứng thư đã hết hạn",
  "settings.eet.certificate.expiresSoon.description":
    "Hãy gia hạn trên cổng EET và nhập chứng thư mới.",
  "settings.eet.certificate.expiresSoon.title": "Chứng thư sắp hết hạn",
  "settings.eet.certificate.file.description": "Tệp .p12 tải từ cổng EET.",
  "settings.eet.certificate.file.label": "Tệp chứng thư",
  "settings.eet.certificate.import": "Nhập chứng thư",
  "settings.eet.certificate.imported": "Đã nhập chứng thư",
  "settings.eet.certificate.none": "Chưa nhập chứng thư nào.",
  "settings.eet.certificate.password.label": "Mật khẩu chứng thư",
  "settings.eet.certificate.testBadge": "Chứng thư thử",
  "settings.eet.certificate.title": "Chứng thư máy tính tiền",
  "settings.eet.certificate.validTo": "Có hiệu lực đến {date}",
  "settings.eet.enabled.description":
    "Chỉ các khoản nhận sau khi bạn bật mới được báo.",
  "settings.eet.enabled.incomplete":
    "Không thể bật EET cho đến khi có chứng thư và số cơ sở kinh doanh.",
  "settings.eet.enabled.label": "Báo doanh thu cho EET",
  "settings.eet.enabled.missing": "Để bật EET, hãy thêm {missing}.",
  "settings.eet.certificateScreen.another": "Chọn tệp khác",
  "settings.eet.certificateScreen.current": "Chứng thư hiện tại",
  "settings.eet.certificateScreen.eicCheck": "Đây có phải mã số thuế của bạn?",
  "settings.eet.certificateScreen.lead":
    "Chứng thư máy tính tiền từ MOJE daně (tệp .p12) và mật khẩu của nó.",
  "settings.eet.certificateScreen.load": "Tải",
  "settings.eet.certificateScreen.new": "Chứng thư mới",
  "settings.eet.certificateScreen.noCertificate": "Tạo chứng thư trước",
  "settings.eet.certificateScreen.otherDevice": "Từ thiết bị khác",
  "settings.eet.certificateScreen.save": "Lưu",
  "settings.eet.certificateScreen.thisDevice": "Từ thiết bị này",
  "settings.eet.certificateScreen.title": "Chứng thư",
  "settings.eet.certificateScreen.trial": "Chỉ dùng thử",
  "settings.eet.certificateScreen.validUntil": "đến {date}",
  "settings.eet.help.certificate.missingTab":
    "Không thấy thẻ? Trên trang chủ, nhấn {button}.",
  "settings.eet.help.certificate.title": "Chứng thư máy tính tiền",
  "settings.eet.help.certificate.continue": "Tôi đã có, tiếp tục",
  "settings.eet.help.login.title": "Đăng nhập MOJE daně",
  "settings.eet.help.more": "Thêm",
  "settings.eet.help.otherDevice.title": "Chứng thư từ thiết bị khác",
  "settings.eet.help.start": "Bắt đầu",
  "settings.eet.help.title": "Trợ giúp",
  "settings.eet.help.trial.description":
    "{appName} dùng một trong các chứng thư thử nghiệm chính thức của cơ quan thuế và gửi doanh thu tới môi trường thử nghiệm, nơi không có gì được ghi nhận thật. Sau này bạn chuyển sang chạy thật bằng chứng thư của mình.",
  "settings.eet.help.trial.title": "Dùng thử",
  "settings.eet.help.unit.title": "Cơ sở kinh doanh",
  "settings.eet.transfer.code": "Nhập mã trên thiết bị kia",
  "settings.eet.transfer.connecting": "Đang kết nối với thiết bị kia…",
  "settings.eet.transfer.description":
    "Trên máy tính hoặc điện thoại khác, mở {address} và đưa chứng thư cùng mật khẩu vào đó. Trang sẽ hiện mã QR: hãy quét bằng điện thoại này.",
  "settings.eet.transfer.restart": "Bắt đầu lại",
  "settings.eet.transfer.scan": "Quét mã QR",
  "settings.eet.transfer.waiting": "Đang chờ chứng thư",
  "settings.eet.environment.description": "Nơi {appName} gửi doanh thu.",
  "settings.eet.environment.playground.description":
    "Chỉ để dùng thử. Không có gì được báo cho cơ quan thuế.",
  "settings.eet.environment.playground.title": "Thử nghiệm",
  "settings.eet.environment.production.description":
    "Doanh thu được báo cho cơ quan thuế.",
  "settings.eet.environment.production.title": "Chính thức",
  "settings.eet.environment.productionUnavailable":
    "Phiên bản {appName} này chưa có môi trường chính thức.",
  "settings.eet.environment.sandboxConfirm.cancel": "Hủy",
  "settings.eet.environment.sandboxConfirm.confirm": "Chuyển sang thử nghiệm",
  "settings.eet.environment.sandboxConfirm.description":
    "Doanh thu sẽ chỉ được gửi đến môi trường thử nghiệm EET. Không báo cho cơ quan thuế.",
  "settings.eet.environment.sandboxConfirm.title":
    "Chuyển EET sang thử nghiệm?",
  "settings.eet.environment.saved": "Đã lưu môi trường",
  "settings.eet.environment.testCertificateBlocksProduction":
    "Hãy tải lên chứng thư của bạn trước khi chuyển sang chính thức.",
  "settings.eet.environment.title": "Môi trường",
  "settings.eet.environment.heading": "Doanh thu được gửi đến đâu",
  "settings.eet.establishment.description":
    "Số cơ sở kinh doanh được cấp trong MOJE daně.",
  "settings.eet.establishment.invalid": "Nhập số nguyên không có số 0 ở đầu.",
  "settings.eet.establishment.label": "Số cơ sở kinh doanh",
  "settings.eet.gap.certificate": "chứng thư máy tính tiền",
  "settings.eet.gap.certificateExpired": "chứng thư còn hiệu lực",
  "settings.eet.gap.establishment": "số cơ sở kinh doanh",
  "settings.eet.gap.pair": "{first} và {second}",
  "settings.eet.log.code": "mã {code}",
  "settings.eet.log.empty.description":
    "Không có gì được gửi tới EET trong khoảng thời gian này.",
  "settings.eet.log.empty.payment":
    "Không có gì được gửi tới EET cho khoản thanh toán này.",
  "settings.eet.log.empty.title": "Không có yêu cầu",
  "settings.eet.log.export": "Xuất ra CSV",
  "settings.eet.log.exportDialog.cancel": "Hủy",
  "settings.eet.log.exportDialog.count": "Số yêu cầu",
  "settings.eet.log.exportDialog.failed": "Xuất không thành công.",
  "settings.eet.log.exportDialog.file": "Tệp",
  "settings.eet.log.exportDialog.period": "Khoảng thời gian",
  "settings.eet.log.exportDialog.saved": "Đã xuất.",
  "settings.eet.log.exportDialog.submit": "Xuất",
  "settings.eet.log.exportDialog.withXml":
    "Đính kèm XML của yêu cầu và phản hồi",
  "settings.eet.log.exportDialog.withXml.off":
    "Chỉ tổng quan, không có XML. Tệp sẽ có dung lượng khoảng {size}.",
  "settings.eet.log.exportDialog.withXml.on":
    "Để làm bằng chứng khi có tranh chấp. Tệp sẽ có dung lượng khoảng {size}.",
  "settings.eet.log.exportDialog.withXml.tooMany":
    "Chỉ có thể đính kèm XML cho tối đa {max} yêu cầu. Hãy chọn khoảng thời gian ngắn hơn.",
  "settings.eet.log.filter.remove": "Bỏ bộ lọc {name}",
  "settings.eet.log.kind.extra": "Khoản trả thêm · {title}",
  "settings.eet.log.kind.reversal": "Giao dịch đảo · hoàn tiền cho {title}",
  "settings.eet.log.kind.sale": "Doanh thu · {title}",
  "settings.eet.log.kind.testSale": "Doanh thu thử",
  "settings.eet.log.kind.verification": "Tin nhắn kiểm tra",
  "settings.eet.log.state.accepted": "Đã chấp nhận",
  "settings.eet.log.state.rejected": "Bị từ chối",
  "settings.eet.log.state.retry": "Thử lại",
  "settings.eet.log.state.unanswered": "Không có phản hồi hợp lệ",
  "settings.eet.log.state.unfinished": "Chưa có kết quả",
  "settings.eet.log.state.unsent": "Chưa gửi",
  "settings.eet.log.state.verified": "Đã xác minh",
  "settings.eet.log.submission.first": "lần đầu",
  "settings.eet.log.submission.repeat": "gửi lại",
  "settings.eet.log.summary":
    "Yêu cầu: {total} · đã chấp nhận: {confirmed} · chưa xác nhận: {unconfirmed}",
  "settings.eet.log.sync.label": "Đồng bộ nhật ký giữa các thiết bị",
  "settings.eet.log.sync.off":
    "Chỉ là bản ghi kỹ thuật về những gì đã gửi đến EET và nhận về. Doanh thu, mã FIK và trạng thái ghi nhận luôn được đồng bộ. Thường không cần: mỗi thiết bị giữ nhật ký của riêng mình. Chỉ bật khi muốn xử lý sự cố EET từ thiết bị khác.",
  "settings.eet.log.sync.on":
    "Mọi thiết bị đều thấy các yêu cầu gửi EET của tất cả thiết bị. Nhật ký được gửi lên các máy chủ của tài khoản, khoảng 9 kB mỗi yêu cầu, với cơ sở đông khách là hàng trăm MB mỗi năm. Thường không cần: doanh thu và mã FIK vẫn được đồng bộ khi tắt.",
  "settings.eet.log.title": "Nhật ký giao tiếp với EET",
  "settings.eet.log.section": "Bản ghi kỹ thuật",
  "settings.eet.log.description": "Đã gửi gì và EET trả lời gì",
  "settings.eet.nav.off": "Tắt",
  "settings.eet.nav.production": "Bật",
  "settings.eet.nav.sandbox": "Thử nghiệm",
  "settings.eet.officialTest.description":
    "Khi thử nghiệm, bạn có thể dùng một chứng thư thử chính thức của cơ quan thuế thay cho tệp.",
  "settings.eet.officialTest.loading": "Đang tải các chứng thư thử chính thức…",
  "settings.eet.officialTest.show": "Dùng chứng thư thử chính thức",
  "settings.eet.officialTest.single": "Chứng thư thử chính thức",
  "settings.eet.officialTest.title": "Chứng thư thử chính thức",
  "settings.eet.officialTest.unavailable.description":
    "Hiện không tải được. Hãy nhập tệp chứng thư.",
  "settings.eet.officialTest.unavailable.title":
    "Không có chứng thư thử chính thức",
  "settings.eet.officialTest.use": "Dùng chứng thư thử {name}",
  "settings.eet.officialTest.useShort": "Dùng",
  "settings.eet.reporting.description":
    "Báo mọi khoản thanh toán nhận trên tài khoản này cho hệ thống EET 2.0 của Séc. Khoản thanh toán vẫn được tính là đã trả kể cả khi EET không hoạt động.",
  "settings.eet.reporting.title": "Báo doanh thu",
  "settings.eet.test.connection": "Thử kết nối",
  "settings.eet.test.description":
    "Kiểm tra cấu hình mà không nhận thanh toán. Không có gì gửi từ đây được ghi là doanh thu.",
  "settings.eet.test.errorCode": "Lỗi {code}: {message}",
  "settings.eet.test.outcome.accepted": "EET đã xác nhận lượt bán thử.",
  "settings.eet.test.outcome.failed": "EET không nhận thông điệp.",
  "settings.eet.test.outcome.verified": "EET đã nhận thông điệp thử.",
  "settings.eet.test.pok": "POK: {pok}",
  "settings.eet.test.rawRequest": "Yêu cầu",
  "settings.eet.test.rawResponse": "Phản hồi",
  "settings.eet.test.sale": "Gửi lượt bán thử",
  "settings.eet.test.sale.title": "Lượt bán thử",
  "settings.eet.test.sale.description":
    "Kiểm tra toàn bộ quá trình đến khi EET xác nhận",
  "settings.eet.test.sale.send": "Gửi",
  "settings.eet.test.title": "Thử",
  "settings.eet.productionFrom.description":
    "Môi trường chính thức của EET 2.0 mở vào {date}. Các giao dịch trước ngày đã chọn không được ghi nhận. Nếu EET mở sớm hơn, hãy chọn ngày sớm hơn và kiểm tra kết nối ngay.",
  "settings.eet.productionFrom.label": "Ngày bắt đầu",
  "settings.eet.productionFrom.reset": "Dùng ngày mặc định",
  "settings.eet.productionFrom.title": "Ghi nhận vào môi trường chính thức từ",
  "settings.eet.productionStart.pending":
    "Môi trường chính thức của EET mở vào {date}. Kết nối sẽ được kiểm tra khi nó hoạt động.",
  "settings.eet.test.unavailable":
    "Trước tiên hãy thiết lập chứng thư và số cơ sở kinh doanh.",
  "settings.eet.overview.advanced.title": "Nâng cao",
  "settings.eet.overview.advanced.description":
    "Khoản nào được báo, thử nghiệm, nhật ký",
  "settings.eet.overview.replaceCertificate": "Thay chứng chỉ",
  "settings.eet.overview.sandbox.description":
    "Doanh thu chỉ đi đến môi trường thử. Không có gì được báo cho cơ quan thuế.",
  "settings.eet.overview.sandbox.goLive": "Chuyển sang chính thức",
  "settings.eet.overview.sandbox.title": "Bạn đang dùng thử EET",
  "settings.eet.reports.allDescription":
    "Mọi doanh thu và giao dịch đảo cho EET cùng trạng thái, mới nhất trước.",
  "settings.eet.reports.attempt.confirmed": "{time} · đã xác nhận",
  "settings.eet.reports.attempt.none": "Chưa gửi",
  "settings.eet.reports.attempt.rejected": "{time} · bị từ chối",
  "settings.eet.reports.attempt.retry": "{time} · không có phản hồi hợp lệ",
  "settings.eet.reports.attempt.unanswered": "{time} · chưa có phản hồi",
  "settings.eet.reports.columns.document": "Chứng từ",
  "settings.eet.reports.columns.lastAttempt": "Lần thử cuối",
  "settings.eet.reports.columns.status": "Trạng thái",
  "settings.eet.reports.day.all": "Doanh thu và giao dịch đảo: {count}",
  "settings.eet.reports.day.count": "{count} đang chờ",
  "settings.eet.reports.description":
    "Doanh thu và giao dịch đảo mà EET chưa xác nhận. Các khoản đã được thanh toán và sẽ tự gửi lại.",
  "settings.eet.reports.empty": "Chưa có doanh thu nào cho EET.",
  "settings.eet.reports.filter.all": "Tất cả",
  "settings.eet.reports.filter.empty":
    "Không có doanh thu nào như vậy đang chờ.",
  "settings.eet.reports.filter.overdue": "Quá hạn",
  "settings.eet.reports.filter.rejected": "Bị từ chối",
  "settings.eet.reports.filter.waiting": "Đang chờ",
  "settings.eet.reports.reversal": "Giao dịch đảo · {title}",
  "settings.eet.reports.show": "Xem doanh thu",
  "settings.eet.reports.title": "Tổng quan doanh thu EET",
  "settings.eet.saleDetail.data": "Dữ liệu doanh thu",
  "settings.eet.saleDetail.notFound": "Doanh thu này không có trên thiết bị.",
  "settings.eet.saleDetail.notInLog":
    "Yêu cầu và phản hồi cuối cùng không có trong nhật ký của thiết bị này.",
  "settings.eet.saleDetail.title": "Báo cáo EET",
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
    "Trên cổng thông tin, bạn xác nhận một lần rằng bạn bắt đầu báo cáo. Chỉ cần ba lần chạm.",
  "settings.eet.setup.activate.missing.description":
    "Có thể bạn đã hoãn kích hoạt. Bạn sẽ tìm thấy nó ở thẻ {tab}, cạnh kính lúp.",
  "settings.eet.setup.activate.missing.title": "Không thấy nút?",
  "settings.eet.setup.activate.step1": "Trên trang chủ, chạm vào {button}.",
  "settings.eet.setup.activate.step2":
    "Xác nhận lại trong cửa sổ bằng {button}.",
  "settings.eet.setup.activate.step3": "Đóng thông báo bằng {button}.",
  "settings.eet.setup.activate.title": "Bật báo cáo doanh thu",
  "settings.eet.setup.certificate.description":
    "{appName} ký mọi giao dịch bằng chứng chỉ này. Chứng chỉ miễn phí và có hiệu lực một năm.",
  "settings.eet.setup.certificate.emailWarning":
    "Không thể thêm sau. Thông báo sẽ được gửi đến địa chỉ này trước khi chứng chỉ hết hạn.",
  "settings.eet.setup.certificate.later":
    "Bạn đang mở cổng thông tin trên thiết bị khác nhưng muốn có chứng chỉ ở đây? Chạm vào {button} rồi tải về trên thiết bị này. Chứng chỉ được giữ 30 ngày trên cổng thông tin.",
  "settings.eet.setup.certificate.step1":
    "Ở thẻ {tab}, mở {tile} và chạm vào {button}.",
  "settings.eet.setup.certificate.step2": "Điền {field}.",
  "settings.eet.setup.certificate.step3": "Trong {field}, dán:",
  "settings.eet.setup.certificate.step4":
    "Chạm vào {create}, đợi khoảng 30 giây, rồi chạm vào {download}.",
  "settings.eet.setup.certificate.step5":
    "Tệp tự tải xuống. Sao chép mật khẩu bằng biểu tượng bên cạnh, đánh dấu xác nhận và chạm vào {finish}.",
  "settings.eet.setup.certificate.where.otherDevice.title":
    "Trên thiết bị khác",
  "settings.eet.setup.certificate.where.thisDevice.title": "Trên thiết bị này",
  "settings.eet.setup.computer.code.description":
    "Điều đó xác nhận bạn đang gửi chứng chỉ từ máy tính của chính mình.",
  "settings.eet.setup.computer.code.title": "Nhập mã trên máy tính",
  "settings.eet.setup.computer.code.waiting": "Đang chờ chứng chỉ từ máy tính",
  "settings.eet.setup.computer.connecting": "Đang kết nối với máy tính…",
  "settings.eet.setup.computer.description": "Trên máy tính, mở địa chỉ này:",
  "settings.eet.setup.computer.failed.cancelled":
    "Việc gửi đã bị hủy trên máy tính.",
  "settings.eet.setup.computer.failed.codeMismatch":
    "Mã đã bị nhập sai ba lần trên máy tính.",
  "settings.eet.setup.computer.failed.conflict":
    "Có nhiều thiết bị trả lời mã, nên việc gửi đã bị dừng vì lý do an toàn.",
  "settings.eet.setup.computer.failed.invalid":
    "Máy tính đã gửi thứ không phải chứng chỉ. Không có gì được lưu.",
  "settings.eet.setup.computer.failed.network":
    "Không thể kết nối với máy chủ truyền. Hãy kiểm tra kết nối internet.",
  "settings.eet.setup.computer.failed.timeout":
    "Máy tính đã không gửi xong kịp thời.",
  "settings.eet.setup.computer.failed.title": "Đã dừng gửi",
  "settings.eet.setup.computer.scan": "Quét mã QR trên máy tính",
  "settings.eet.setup.computer.scanInstructions":
    "Hướng camera vào mã QR trên màn hình máy tính.",
  "settings.eet.setup.computer.secure":
    "Chứng chỉ được mã hóa và gửi thẳng đến điện thoại này. Máy tính không có quyền truy cập vào tài khoản của bạn.",
  "settings.eet.setup.computer.step1":
    "Kéo tệp đã tải về vào trang và dán mật khẩu.",
  "settings.eet.setup.computer.step2":
    "Trang hiển thị mã QR. Quét nó bằng nút bên dưới.",
  "settings.eet.setup.computer.step3":
    "Điện thoại này hiển thị mã sáu chữ số. Nhập mã đó trên máy tính.",
  "settings.eet.setup.computer.title": "Gửi chứng chỉ từ máy tính",
  "settings.eet.setup.copied": "Đã sao chép",
  "settings.eet.setup.copy": "Sao chép",
  "settings.eet.setup.copyFailed": "Không thể sao chép.",
  "settings.eet.setup.done": "Xong, tiếp tục",
  "settings.eet.setup.enable.action": "Bật báo cáo doanh thu",
  "settings.eet.setup.enable.verify.failed":
    "Tin nhắn kiểm tra không thành công: {message}",
  "settings.eet.setup.enable.verify.fixUnit": "Sửa số",
  "settings.eet.setup.enable.verify.ok":
    "Kiểm tra thành công. Chứng chỉ và số đơn vị đều hợp lệ.",
  "settings.eet.setup.enable.verify.warning.clock":
    "Đồng hồ của điện thoại bị sai. Hãy bật ngày giờ tự động trong cài đặt điện thoại.",
  "settings.eet.setup.enable.verify.warning.eic":
    "Mã số thuế trong chứng chỉ không khớp. Hãy tải lên chứng chỉ của doanh nghiệp này.",
  "settings.eet.setup.enable.verify.warning.other":
    "Cơ quan thuế cảnh báo: {message} ({code})",
  "settings.eet.setup.enable.verify.warning.unit":
    "Cơ quan thuế đã nhận tin nhắn, nhưng số đơn vị không giống số từ MOJE daně.",
  "settings.eet.setup.intro.details": "Chi tiết trên eet.gov.cz",
  "settings.eet.setup.intro.device.description":
    "Cổng thông tin hoạt động trên cả hai. Chứng chỉ miễn phí.",
  "settings.eet.setup.intro.device.title": "Điện thoại hoặc máy tính",
  "settings.eet.setup.intro.eetOff":
    "Người nộp thuế khoán ở bậc 1 có thể đăng ký EET OFF trước ngày 11/1/2027 và không phải báo cáo.",
  "settings.eet.setup.intro.login.description":
    "Danh tính ngân hàng, eObčanka, Mobilní klíč hoặc hộp dữ liệu",
  "settings.eet.setup.intro.login.title": "Đăng nhập vào MOJE daně",
  "settings.eet.setup.intro.needs": "Bạn cần gì",
  "settings.eet.setup.intro.scope":
    "Từ ngày 1/1/2027, các khoản thanh toán nhận trực tiếp hoặc tại cơ sở đều phải báo cáo: tiền mặt, thẻ và thanh toán QR. Thanh toán chỉ nhận từ xa (cửa hàng trực tuyến) thì không.",
  "settings.eet.setup.intro.start": "Bắt đầu",
  "settings.eet.setup.intro.time.description":
    "Lần đầu đăng nhập cổng thông tin có thể mất đến 48 giờ để kích hoạt",
  "settings.eet.setup.intro.time.title": "Khoảng 10 phút",
  "settings.eet.setup.intro.title": "Tôi có phải báo cáo doanh thu không?",
  "settings.eet.setup.intro.trial": "Dùng thử trước",
  "settings.eet.setup.intro.trialFailed":
    "Không thể tải chứng chỉ thử. Hãy thử lại sau.",
  "settings.eet.setup.intro.trialNote":
    "Khi dùng thử, doanh thu chỉ được gửi đến môi trường thử của cơ quan thuế.",
  "settings.eet.setup.login.description":
    "Cơ quan thuế cấp số cơ sở và chứng chỉ trên cổng thông tin của mình. Hướng dẫn này đưa bạn qua từng bước.",
  "settings.eet.setup.login.step1":
    "Trên cổng thông tin, chọn cách đăng nhập: danh tính ngân hàng, eObčanka, Mobilní klíč hoặc hộp dữ liệu.",
  "settings.eet.setup.login.step2":
    "Bạn thấy {button}? Hộp thuế của bạn chưa được kích hoạt. Hãy chạm vào nó.",
  "settings.eet.setup.login.wait":
    "Kích hoạt mất đến 48 giờ. Khi xong, hãy quay lại đây: {appName} nhớ bạn đã dừng ở đâu.",
  "settings.eet.setup.phone.change": "Thay đổi",
  "settings.eet.setup.phone.description":
    "Chọn tệp đã tải về và dán mật khẩu bạn đã sao chép trên cổng thông tin.",
  "settings.eet.setup.phone.passwordHint":
    "Khi chứng chỉ được lưu, mật khẩu sẽ bị xóa khỏi bộ nhớ tạm.",
  "settings.eet.setup.phone.paste": "Dán",
  "settings.eet.setup.phone.pick": "Chọn tệp",
  "settings.eet.setup.phone.title": "Tải lên chứng chỉ",
  "settings.eet.setup.phone.upload": "Tải lên chứng chỉ",
  "settings.eet.setup.phone.wrongPassword":
    "Mật khẩu không khớp với tệp này. Hãy sao chép lại trên cổng thông tin bằng biểu tượng bên cạnh mật khẩu.",
  "settings.eet.setup.portal.host": "mojedane.gov.cz",
  "settings.eet.setup.portal.name": "MOJE daně",
  "settings.eet.setup.portal.open": "Mở",
  "settings.eet.setup.result.check":
    "Đây có phải mã số thuế của bạn không? Nếu không, bạn đã tải chứng chỉ của người nộp thuế khác.",
  "settings.eet.setup.result.continue": "Tiếp tục",
  "settings.eet.setup.result.eic": "Mã số thuế",
  "settings.eet.setup.result.label": "Nhãn",
  "settings.eet.setup.result.title": "Chứng chỉ hợp lệ",
  "settings.eet.setup.result.validTo": "Có hiệu lực đến",
  "settings.eet.setup.unit.description":
    "Đơn vị đăng ký là cơ sở kinh doanh của bạn. Cổng thông tin cấp cho nó một số, bạn nhập số đó vào đây.",
  "settings.eet.setup.unit.fixed": "cho quán cà phê, quán ăn hoặc cửa hàng",
  "settings.eet.setup.unit.hint":
    "Số này nằm trong danh sách đơn vị ở thẻ {tab}.",
  "settings.eet.setup.unit.mobile": "cho quầy hàng hoặc xe bán đồ ăn",
  "settings.eet.setup.unit.save": "Lưu và tiếp tục",
  "settings.eet.setup.unit.step1": "Ở thẻ {tab}, chạm vào {button}.",
  "settings.eet.setup.unit.step2": "Loại đơn vị đăng ký:",
  "settings.eet.setup.unit.step3":
    "Hoạt động kinh doanh chính: bắt đầu gõ và chọn từ danh sách.",
  "settings.eet.setup.unit.step4": "Tên là tùy chọn. Bạn có thể dán tên này:",
  "settings.eet.setup.unit.step5": "Với câu hỏi “{question}”, chọn {answer}.",
  "settings.eet.setup.unit.step6":
    "Tìm địa chỉ bằng {search} và {select}. Kết thúc bằng {finish}.",
  "settings.eet.setup.unit.warning":
    "Số từ MOJE daně có ít nhất hai chữ số và kết thúc bằng 1 đến 4. Hãy kiểm tra lại; bạn vẫn có thể lưu.",
  "settings.eet.tip.business.description":
    "Báo toàn bộ khoản thanh toán, gồm cả tiền tip.",
  "settings.eet.tip.business.title": "Tiền tip thuộc về cửa hàng",
  "settings.eet.tip.description":
    "Tiền tip có nằm trong doanh thu phải báo hay không tùy vào việc nó thuộc về ai. Tiền tip là thu nhập của cửa hàng thì phải báo theo luật. Tiền tip thuộc về nhân viên thì không cần. Thay đổi áp dụng cho các khoản nhận từ lúc đó.",
  "settings.eet.tip.employees.description":
    "Báo khoản thanh toán không gồm tiền tip.",
  "settings.eet.tip.employees.title": "Tiền tip thuộc về nhân viên",
  "settings.eet.tip.label": "Tiền tip thuộc về",
  "settings.eet.tip.note":
    "Phí phục vụ hoặc phí chỗ ngồi bắt buộc không phải là tiền tip. Hãy tính như mặt hàng bình thường trong đơn, và nó luôn nằm trong doanh thu.",
  "settings.eet.tip.title": "Tiền tip",
  "settings.eet.certificate.expiredOn": "hết hạn {date}",
  "settings.eet.certificate.upload": "Tải lên",
  "settings.eet.certificate.validUntil": "có hiệu lực đến {date}",
  "settings.eet.certificate.test": "thử nghiệm",
  "settings.eet.portal.title": "Từ cổng MOJE daně",
  "settings.eet.portal.where": "Tìm ở đâu?",
  "settings.eet.connection.title": "Kết nối với EET",
  "settings.eet.connection.test": "Kiểm tra",
  "settings.eet.connection.testing": "Đang kiểm tra",
  "settings.eet.connection.never": "Chưa kiểm tra",
  "settings.eet.connection.lastVerified": "Kiểm tra lần cuối {when}",
  "settings.eet.connection.lastTried": "Thử lần cuối {when}",
  "settings.eet.connection.result.verified": "Đã kiểm tra",
  "settings.eet.connection.result.warning": "Có cảnh báo",
  "settings.eet.connection.result.unanswered": "Không phản hồi",
  "settings.eet.connection.result.rejected": "Bị từ chối",
  "settings.eet.connection.details": "Chi tiết",
  "settings.eet.partial.change": "Thay đổi",
  "settings.eet.partial.noDocument": "không có chứng từ",
  "settings.eet.partial.none": "Không có khoản nào được báo",
  "settings.eet.partial.title": "Không phải mọi khoản đều được báo",
  "settings.eet.enabled.startsOn": "Doanh thu sẽ bắt đầu được gửi từ {date}.",
  "settings.eet.establishment.empty": "Nhập",
  "settings.eet.status.checkUnit":
    "Hãy kiểm tra số cơ sở kinh doanh từ MOJE daně.",
  "settings.eet.status.verifyAgain": "Kiểm tra lại",
  "settings.eet.status.expired.description": "Chứng chỉ đã hết hạn vào {date}.",
  "settings.eet.status.expired.title": "Doanh thu không được báo cáo",
  "settings.eet.status.reporting.title": "EET đang hoạt động",
  "settings.eet.status.reporting.description":
    "Doanh thu được gửi cho cơ quan thuế.",
  "settings.eet.status.reporting.startsOn":
    "Doanh thu sẽ được ghi nhận vào EET từ {date}.",
  "settings.eet.status.scheduled.title": "Mọi thứ đã sẵn sàng",
  "settings.eet.status.none.title": "EET chưa được thiết lập",
  "settings.eet.status.none.description":
    "Hãy thêm {missing}. Sau đó bật ghi nhận.",
  "settings.eet.status.unanswered.off":
    "Hãy thử kiểm tra lại kết nối sau ít phút.",
  "settings.eet.status.unanswered.title": "EET hiện không phản hồi",
  "settings.eet.status.unanswered.description":
    "Cứ tiếp tục nhận thanh toán. Doanh thu sẽ tự được gửi khi EET phản hồi.",
  "settings.eet.status.ready.title": "Sẵn sàng để bật",
  "settings.eet.status.ready.description":
    "Chứng thư và số cơ sở đã được điền. Chỉ cần bật ghi nhận.",
  "settings.eet.status.newCertificate": "Tải lên chứng chỉ mới",
  "settings.eet.status.otherCertificate": "Tải lên chứng chỉ khác",
  "settings.eet.status.unconfirmed.description":
    "Các khoản thanh toán đã được thanh toán và sẽ tự động được gửi lại.",
  "settings.eet.status.unconfirmed.title": "Doanh thu đang chờ EET: {count}",
  "settings.eet.status.verification.title":
    "Tin nhắn kiểm tra không thành công",
  "settings.eet.status.verification.unit.title": "Hãy kiểm tra số cơ sở",
  "settings.eet.status.verification.certificate.title":
    "Hãy kiểm tra chứng thư",
  "settings.eet.status.verification.clock.title":
    "Hãy kiểm tra giờ trên điện thoại",
  "settings.eet.tip.business.short": "Doanh nghiệp",
  "settings.eet.tip.employees.short": "Nhân viên",
  "settings.eet.tip.explain": "Điều này có nghĩa là gì",
  "settings.eet.title": "EET",
  "settings.eet.unconfirmed.description": "Doanh thu EET chưa xác nhận.",
  "settings.eet.unconfirmed.empty": "EET đã xác nhận mọi lượt bán.",
  "settings.eet.unconfirmed.reversal": "Giao dịch đảo {amount}",
  "settings.eet.unconfirmed.title": "Doanh thu chưa xác nhận",
  "settings.evoluExport.action": "Xuất",
  "settings.evoluExport.action.pending": "Đang xuất...",
  "settings.evoluExport.confirm.description":
    "Bản xuất sẽ được lưu mà không che dữ liệu.",
  "settings.evoluExport.confirm.label":
    "Tôi hiểu rằng bản xuất có thể chứa dữ liệu nhạy cảm.",
  "settings.evoluExport.database.app": "Cơ sở dữ liệu ứng dụng",
  "settings.evoluExport.description":
    "Xuất cơ sở dữ liệu Evolu trên thiết bị để sao lưu và hỗ trợ",
  "settings.evoluExport.destination.capacitor":
    "Tệp đi đến bảng chia sẻ, nơi bạn chọn nơi gửi.",
  "settings.evoluExport.destination.web":
    "Các tệp sẽ được trình duyệt này tải xuống.",
  "settings.evoluExport.format.description":
    "Mỗi cơ sở dữ liệu đã chọn được xuất thành tệp SQLite thô.",
  "settings.evoluExport.format.sqlite": "SQLite",
  "settings.evoluExport.options.description":
    "Chọn các cơ sở dữ liệu trên thiết bị cần đưa vào.",
  "settings.evoluExport.options.format": "Định dạng",
  "settings.evoluExport.options.title": "Cài đặt xuất",
  "settings.evoluExport.status.createdAt": "Tạo lúc {createdAt}",
  "settings.evoluExport.status.error": "Xuất không thành công.",
  "settings.evoluExport.status.handedOff":
    "Bảng chia sẻ đã đóng. Hãy kiểm tra tệp đã đến nơi trước khi tin vào bản sao lưu này.",
  "settings.evoluExport.status.success": "Đã xuất xong.",
  "settings.evoluExport.status.title": "Trạng thái xuất",
  "settings.evoluExport.title": "Xuất Evolu",
  "settings.evoluExport.warning.businessData": "dữ liệu kinh doanh",
  "settings.evoluExport.warning.description":
    "Bản xuất đầy đủ có thể chứa dữ liệu cho phép truy cập tiền, các tích hợp hoặc lịch sử kinh doanh riêng tư. Hãy cất giữ tệp an toàn và chỉ chia sẻ với người đáng tin.",
  "settings.evoluExport.warning.localConfiguration":
    "cấu hình ứng dụng trên thiết bị và cài đặt đồng bộ",
  "settings.evoluExport.warning.payments": "đơn, thanh toán và giao dịch",
  "settings.evoluExport.warning.secrets":
    "mnemonic của ví, cụm từ khôi phục và token API",
  "settings.evoluExport.warning.title": "Bản xuất nhạy cảm",
  "settings.evoluExport.warning.walletMetadata":
    "siêu dữ liệu liên quan đến ví",
  "settings.fiat.czk.title": "Koruna Séc",
  "settings.fiat.eur.title": "Euro",
  "settings.fiat.usd.title": "Đô la Mỹ",
  "settings.fiatBankAccount.advanced": "Tùy chọn nâng cao",
  "settings.fiatBankAccount.currency.description":
    "Các khoản thanh toán bằng loại tiền này có thể dùng tài khoản ngân hàng này.",
  "settings.fiatBankAccount.currency.label": "Loại tiền của tài khoản",
  "settings.fiatBankAccount.enabled.label": "Bật tài khoản ngân hàng",
  "settings.fiatBankAccount.form.description":
    "Ứng dụng hiện dùng một tài khoản ngân hàng cố định.",
  "settings.fiatBankAccount.form.title": "Thông tin tài khoản ngân hàng",
  "settings.fiatBankAccount.iban.description":
    "Nhập số tài khoản Séc như 123456789/0100 hoặc IBAN. Giá trị được lưu dưới dạng IBAN.",
  "settings.fiatBankAccount.iban.format.bban": "Số tài khoản",
  "settings.fiatBankAccount.iban.format.iban": "IBAN",
  "settings.fiatBankAccount.iban.invalid":
    "Nhập IBAN hoặc số tài khoản Séc hợp lệ.",
  "settings.fiatBankAccount.iban.label": "Số tài khoản hoặc IBAN",
  "settings.fiatBankAccount.iban.required":
    "Nhập IBAN hoặc số tài khoản, hoặc tắt chuyển khoản.",
  "settings.fiatBankAccount.iban.unknownBank":
    "Ngân hàng không xác định — không nhận ra tài khoản này thuộc ngân hàng nào",
  "settings.fiatBankAccount.qrFormat.description":
    "Định dạng này được hiện đầu tiên cho thanh toán QR ngân hàng.",
  "settings.fiatBankAccount.qrFormat.label": "Định dạng QR mặc định",
  "settings.fiatBankAccount.qrFormat.payBySquare1_0_0":
    "Pay by square 1.0 (Slovakia)",
  "settings.fiatBankAccount.qrFormat.payBySquare1_2_0":
    "Pay by square 1.2 (Slovakia)",
  "settings.fiatBankAccount.qrFormat.spayd": "SPAYD (Séc)",
  "settings.fioPlugin.active.description":
    "Khi bật, plugin kiểm tra giao dịch Fio banka của tài khoản ngân hàng.",
  "settings.fioPlugin.active.label": "Bật plugin Fio",
  "settings.fioPlugin.description":
    "Thiết lập token đồng bộ giao dịch Fio banka",
  "settings.fioPlugin.form.description":
    "Plugin hiện dùng tài khoản ngân hàng cố định.",
  "settings.fioPlugin.form.title": "Cài đặt cơ bản",
  "settings.fioPlugin.interval.description":
    "Plugin kiểm tra giao dịch mới bao lâu một lần.",
  "settings.fioPlugin.interval.invalid": "Nhập số nguyên lớn hơn 0.",
  "settings.fioPlugin.interval.label": "Số giây giữa các lần kiểm tra",
  "settings.fioPlugin.lastSyncedDate.description":
    "Mốc đồng bộ trên thiết bị. Nếu chưa có mốc, dùng ngày hôm qua.",
  "settings.fioPlugin.lastSyncedDate.invalid": "Nhập ngày hợp lệ.",
  "settings.fioPlugin.lastSyncedDate.label": "Ngày đồng bộ gần nhất",
  "settings.fioPlugin.nativeRuntimeWarning.description":
    "Fio banka không cho trình duyệt gọi API nên việc kiểm tra thanh toán Fio tự động không chạy ở đây. Hãy cho phép proxy cho dịch vụ đã kết nối trong cài đặt quyền riêng tư, hoặc dùng ứng dụng di động {appName}.",
  "settings.fioPlugin.nativeRuntimeWarning.title": "Fio cần proxy ở đây",
  "settings.fioPlugin.syncLookbackDays.description":
    "Số ngày trước mốc đồng bộ gần nhất cần kiểm tra lại.",
  "settings.fioPlugin.syncLookbackDays.invalid": "Nhập số nguyên lớn hơn 0.",
  "settings.fioPlugin.syncLookbackDays.label": "Số ngày kiểm tra lại",
  "settings.fioPlugin.notFioIbanShort": "Không phải tài khoản Fio banka.",
  "settings.fioPlugin.notFioIbanWarning":
    "IBAN này không phải tài khoản Fio banka nên plugin sẽ không tìm thấy các khoản thanh toán.",
  "settings.fioPlugin.title": "Plugin Fio",
  "settings.fioPlugin.token.description":
    "Để trống nếu chỉ cập nhật cài đặt cơ bản.",
  "settings.fioPlugin.token.invalid": "Nhập token tối đa 255 ký tự.",
  "settings.fioPlugin.token.label": "Token API Fio",
  "settings.fioPlugin.token.required": "Cần token đầu tiên khi tạo plugin.",
  "settings.fioPlugin.tokens.active": "Đang dùng",
  "settings.fioPlugin.tokens.add.description":
    "Được lưu riêng nên có thể đổi các cài đặt trên mà không cần ghi lại token. Tác vụ đồng bộ dùng luân phiên mọi token đã lưu.",
  "settings.fioPlugin.tokens.add.saved": "Đã thêm token API Fio.",
  "settings.fioPlugin.tokens.add.submit": "Thêm token",
  "settings.fioPlugin.tokens.add.title": "Thêm token",
  "settings.fioPlugin.tokens.description":
    "Các token đã lưu được dùng khi kiểm tra giao dịch tài khoản.",
  "settings.fioPlugin.tokens.empty": "Chưa lưu token nào.",
  "settings.fioPlugin.tokens.item": "Token API Fio",
  "settings.fioPlugin.tokens.remove": "Xóa",
  "settings.fioPlugin.tokens.remove.confirm.title": "Xóa token?",
  "settings.fioPlugin.tokens.remove.confirm.description":
    "Việc đồng bộ sẽ ngừng dùng token {token}. Muốn dùng lại thì phải thêm lại.",
  "settings.fioPlugin.tokens.remove.confirm.confirm": "Xóa",
  "settings.fioPlugin.tokens.remove.confirm.cancel": "Hủy",
  "settings.fioPlugin.tokens.title": "Token",
  "settings.monetaPlugin.title": "Plugin MONETA",
  "settings.monetaPlugin.description":
    "Tự động xác nhận chuyển khoản đến tài khoản MONETA Money Bank",
  "settings.monetaPlugin.status.on": "Bật",
  "settings.monetaPlugin.status.off": "Tắt",
  "settings.monetaPlugin.nativeRuntimeWarning.title": "MONETA cần proxy ở đây",
  "settings.monetaPlugin.nativeRuntimeWarning.description":
    "MONETA không cho trình duyệt gọi API. Hãy cho phép proxy cho dịch vụ đã kết nối trong cài đặt quyền riêng tư, hoặc kết nối token trong ứng dụng di động {appName}; khi đó máy thu tiền này cũng thấy các khoản đã xác nhận.",
  "settings.monetaPlugin.notMonetaIbanWarning":
    "Tài khoản ngân hàng không thuộc MONETA Money Bank (mã ngân hàng 0600) nên không có gì để kết nối.",
  "settings.monetaPlugin.connect.title": "Kết nối token",
  "settings.monetaPlugin.connect.replaceTitle": "Kết nối token khác",
  "settings.monetaPlugin.connect.description":
    'Tạo token trong MONETA Internet Banka tại Nastavení › Správa API tokenů, với quyền "Pasivní – pouze náhled". {appName} kiểm tra với ngân hàng rằng token thấy tài khoản này.',
  "settings.monetaPlugin.connect.submit": "Kết nối",
  "settings.monetaPlugin.connect.saved": "Đã kết nối token MONETA.",
  "settings.monetaPlugin.connect.error.unauthorized":
    "Ngân hàng từ chối token. Hãy kiểm tra token được sao chép đầy đủ và chưa bị thu hồi.",
  "settings.monetaPlugin.connect.error.accountNotVisible":
    "Token hoạt động nhưng không thấy tài khoản {iban}. Hãy tạo token cho tài khoản đó.",
  "settings.monetaPlugin.connect.error.rateLimited":
    "Token đã dùng hết lượt yêu cầu ngân hàng hôm nay. Hãy thử lại vào ngày mai.",
  "settings.monetaPlugin.connect.error.unreachable":
    "Ngân hàng không phản hồi. Hãy kiểm tra kết nối rồi thử lại.",
  "settings.monetaPlugin.connect.error.unexpected":
    "Ngân hàng phản hồi không như mong đợi. Hãy thử lại sau.",
  "settings.monetaPlugin.token.label": "Token API MONETA",
  "settings.monetaPlugin.token.required": "Dán token từ Internet Banka.",
  "settings.monetaPlugin.connected.title": "Tài khoản đã kết nối",
  "settings.monetaPlugin.connected.iban": "Tài khoản",
  "settings.monetaPlugin.connected.token": "Token",
  "settings.monetaPlugin.connected.ibanMismatch":
    "Token được kết nối cho tài khoản {iban}, không phải tài khoản ngân hàng hiện tại. Hãy kết nối token cho tài khoản hiện tại.",
  "settings.monetaPlugin.settings.title": "Cài đặt đồng bộ",
  "settings.monetaPlugin.active.label": "Tự động xác nhận thanh toán",
  "settings.monetaPlugin.active.description":
    "Kiểm tra chuyển khoản đến trong nền và khi có khoản đang chờ.",
  "settings.monetaPlugin.interval.label": "Số giây giữa các lần kiểm tra nền",
  "settings.monetaPlugin.interval.description":
    "Khoản đang chờ luôn được kiểm tra vài giây một lần, không phụ thuộc vào giá trị này.",
  "settings.monetaPlugin.interval.invalid": "Nhập số nguyên ít nhất là 60.",
  "settings.monetaPlugin.interval.estimate":
    "Khoảng {calls} yêu cầu mỗi ngày trên một thiết bị, trong {limit} yêu cầu ngân hàng cho phép cho tất cả thiết bị.",
  "settings.monetaPlugin.lastSyncedDate.label": "Ngày đồng bộ gần nhất",
  "settings.monetaPlugin.lastSyncedDate.description":
    "Nơi đồng bộ nền tiếp tục. Nếu không có, hai tháng gần nhất sẽ được đọc.",
  "settings.monetaPlugin.lastSyncedDate.invalid": "Nhập ngày hợp lệ.",
  "settings.monetaPlugin.disconnect.action": "Ngắt kết nối",
  "settings.monetaPlugin.disconnect.confirm.title": "Ngắt kết nối MONETA?",
  "settings.monetaPlugin.disconnect.confirm.description":
    "{appName} ngừng dùng token trên mọi thiết bị và ngừng xác nhận chuyển khoản. Các khoản đã xác nhận giữ nguyên. Token vẫn còn trong lịch sử đồng bộ được mã hóa, nên hãy thu hồi cả trong MONETA Internet Banka.",
  "settings.monetaPlugin.disconnect.confirm.confirm": "Ngắt kết nối",
  "settings.monetaPlugin.disconnect.confirm.cancel": "Hủy",
  "settings.keypadTiles.title": "Ô trên bàn phím số",
  "settings.keypadTiles.description":
    "Các ô dưới bàn phím số bán số tiền đã nhập như mặt hàng của ô: tên, thuế suất VAT và mảng kinh doanh của mặt hàng được ghi lên chứng từ.",
  "settings.keypadTiles.value.builtIn": "Mặc định",
  "settings.keypadTiles.add": "Thêm ô",
  "settings.keypadTiles.reorder.aria": "Kéo {name} để sắp xếp lại",
  "settings.keypadTiles.moveUp.aria": "Chuyển {name} lên",
  "settings.keypadTiles.moveDown.aria": "Chuyển {name} xuống",
  "settings.keypadTiles.reset": "Khôi phục ô mặc định",
  "settings.keypadTiles.reset.confirm.title": "Khôi phục ô mặc định?",
  "settings.keypadTiles.reset.confirm.description":
    "Các mặt hàng rời khỏi bàn phím số và vẫn ở trong danh mục.",
  "settings.keypadTiles.reset.confirm.confirm": "Khôi phục",
  "settings.keypadTiles.reset.confirm.cancel": "Hủy",
  "settings.keypadTiles.more": "Thêm tùy chọn",
  "settings.keypadTiles.new.title": "Ô mới",
  "settings.keypadTiles.edit.title": "Chỉnh sửa ô",
  "settings.keypadTiles.name.label": "Tên",
  "settings.keypadTiles.name.invalid": "Nhập tên.",
  "settings.keypadTiles.rate.label": "Mức thuế VAT",
  "settings.keypadTiles.rate.required": "Chọn mức thuế VAT.",
  "settings.keypadTiles.save": "Lưu",
  "settings.keypadTiles.delete": "Xóa ô",
  "settings.keypadTiles.delete.confirm.title": "Xóa ô {name}?",
  "settings.keypadTiles.delete.confirm.description":
    "Ô biến mất khỏi bàn phím số và mặt hàng của nó khỏi danh mục.",
  "settings.keypadTiles.delete.confirm.lastDescription":
    "Ô biến mất khỏi bàn phím số và mặt hàng của nó khỏi danh mục. Khi không còn ô riêng nào, bàn phím số lại hiển thị các ô mặc định.",
  "settings.keypadTiles.delete.confirm.confirm": "Xóa",
  "settings.keypadTiles.delete.confirm.cancel": "Hủy",
  "settings.generalItems.title": "Loại hàng",
  "settings.homeScreen.atLeastOneMode":
    "Hãy giữ ít nhất một chế độ bật — trang chủ cần có gì đó để hiển thị.",
  "settings.homeScreen.keypadTiles.numpadOff":
    "Các ô chỉ có ở chế độ {mode}. Hãy bật chế độ này ở trên.",
  "settings.homeScreen.modes.description":
    "Chọn các chế độ có thể chuyển trên trang chủ. Nếu chỉ bật một, nút chuyển sẽ ẩn đi.",
  "settings.homeScreen.modes.title": "Chế độ",
  "settings.homeScreen.numpad.description": "Nhập số tiền và thu ngay.",
  "settings.homeScreen.pos.description":
    "Bàn và đơn đang mở, tính tiền từ danh sách mặt hàng.",
  "settings.homeScreen.title": "Trang chủ",
  "catalog.items.add": "Thêm mặt hàng",
  "catalog.items.category.all": "Tất cả",
  "catalog.items.category.uncategorized": "Chưa phân loại",
  "catalog.items.delete": "Xóa mặt hàng",
  "catalog.items.delete.confirm.cancel": "Hủy",
  "catalog.items.delete.confirm.confirm": "Xóa",
  "catalog.items.delete.confirm.description":
    "Các đơn và khoản thanh toán đã dùng {name} giữ bản sao riêng, nhưng sẽ không thể thêm vào đơn mới nữa.",
  "catalog.items.delete.confirm.title": "Xóa {name}?",
  "catalog.items.description": "Quản lý sản phẩm và dịch vụ bạn bán",
  "catalog.items.empty.description":
    "Thêm sản phẩm hoặc dịch vụ bạn bán để nhanh chóng đưa vào đơn.",
  "catalog.items.empty.title": "Chưa có mặt hàng nào",
  "catalog.items.emptySearch": "Không có mặt hàng nào khớp.",
  "catalog.items.form.card.description":
    "Tên, giá và mô tả tùy chọn hiện khi thêm mặt hàng này vào đơn.",
  "catalog.items.form.card.title": "Chi tiết",
  "catalog.items.form.cancel": "Hủy",
  "catalog.items.form.category.label": "Danh mục",
  "catalog.items.form.category.none": "Không có danh mục",
  "catalog.items.form.currency.label": "Loại tiền",
  "catalog.items.form.done": "Xong",
  "catalog.items.form.customName.description":
    "Máy tính tiền cho sửa tên mỗi lần bán.",
  "catalog.items.form.customName.label": "Tên tùy chỉnh",
  "catalog.items.form.customPrice.description":
    "Máy tính tiền hỏi giá của một đơn vị mỗi lần bán.",
  "catalog.items.form.customPrice.label": "Giá tùy chỉnh",
  "catalog.items.form.customUnitQuantity.description":
    "Máy tính tiền hỏi số lượng mỗi lần bán.",
  "catalog.items.form.customUnitQuantity.label": "Số lượng tùy chỉnh",
  "catalog.items.form.favorite.label": "Yêu thích",
  "catalog.items.form.favorite.description":
    "Khi bán, mặt hàng hiện trong mục yêu thích.",
  "catalog.items.form.keypadTile.note":
    "Mặt hàng này là một ô trên bàn phím số.",
  "catalog.items.form.keypadTile.leaves": "Mặt hàng biến mất khỏi bàn phím số.",
  "catalog.items.form.description.invalid": "Mô tả quá dài (tối đa 255 ký tự).",
  "catalog.items.form.description.label": "Mô tả",
  "catalog.items.form.description.placeholder": "Không bắt buộc",
  "catalog.items.form.discount.description":
    "Trừ vào đơn. Không có mức VAT: được phân bổ cho hàng hóa trong đơn theo tỷ lệ giá.",
  "catalog.items.form.discount.existing":
    "Mặt hàng này là giảm giá: số tiền được trừ vào đơn. Chỉ có thể đặt là giảm giá khi thêm mặt hàng.",
  "catalog.items.form.discount.label": "Giảm giá",
  "catalog.items.form.internalDescription.invalid":
    "Mô tả nội bộ quá dài (tối đa 255 ký tự).",
  "catalog.items.form.internalDescription.label": "Mô tả nội bộ",
  "catalog.items.form.internalDescription.placeholder":
    "Không bắt buộc — chỉ nhân viên thấy",
  "catalog.items.form.internalName.hint":
    "Nhân viên thấy tên này thay cho tên công khai. Khách vẫn thấy tên và mô tả công khai trên đơn.",
  "catalog.items.form.internalName.invalid":
    "Tên nội bộ quá dài (tối đa 255 ký tự).",
  "catalog.items.form.internalName.label": "Tên nội bộ",
  "catalog.items.form.internalName.placeholder":
    "Không bắt buộc — nhân viên thấy thay cho tên công khai",
  "catalog.items.form.invalidId": "Mã mặt hàng không hợp lệ.",
  "catalog.items.form.name.invalid": "Nhập tên.",
  "catalog.items.form.name.label": "Tên",
  "catalog.items.form.name.placeholder": "vd. Cà phê",
  "catalog.items.form.notFound": "Mặt hàng này không còn tồn tại.",
  "catalog.items.form.price.discountWithTaxRate": "Giảm giá không có mức VAT.",
  "catalog.items.form.price.discountInvalid": "Nhập số tiền giảm.",
  "catalog.items.form.price.invalid": "Nhập giá hợp lệ.",
  "catalog.items.form.price.label": "Giá",
  "catalog.items.form.price.missing": "Nhập giá hoặc bật Giá tùy chỉnh.",
  "catalog.items.form.price.signChange":
    "Giảm giá vẫn là giảm giá và mặt hàng vẫn là mặt hàng. Hãy thêm mặt hàng mới.",
  "catalog.items.form.price.withoutTaxRate":
    "Hãy chọn mức thuế VAT. Khi bật chứng từ thuế, mọi mặt hàng đều cần có.",
  "catalog.items.form.price.zeroWithoutTaxRate":
    "Mặt hàng miễn phí cần có mức VAT. Hãy chọn mức VAT hoặc đặt giá.",
  "catalog.items.form.section.records": "Mã hàng hóa",
  "catalog.items.form.section.staff": "Dành cho nhân viên",
  "catalog.items.form.save.create": "Thêm mặt hàng",
  "catalog.items.form.saved.create": "Đã thêm mặt hàng.",
  "catalog.items.form.scanCode.duplicate": "Đã gán cho {name}.",
  "catalog.items.form.scanCode.invalid": "Nhập mã hợp lệ.",
  "catalog.items.form.scanCode.label": "Mã quét",
  "catalog.items.form.scanCode.placeholder": "vd. 8594001234567",
  "catalog.items.form.scanCode.scan.aria": "Quét mã",
  "catalog.items.form.sku.invalid": "SKU quá dài (tối đa 255 ký tự).",
  "catalog.items.form.sku.label": "SKU",
  "catalog.items.form.sku.placeholder": "Không bắt buộc",
  "catalog.items.form.taxRate.description":
    "Áp dụng cho đơn và thanh toán khi dùng mặt hàng này. Quản lý trong Cài đặt › Mức thuế.",
  "catalog.items.form.taxRate.label": "Mức thuế",
  "catalog.items.form.taxRate.none": "Không có mức thuế",
  "catalog.items.form.title.create": "Thêm mặt hàng",
  "catalog.items.form.title.edit": "Sửa mặt hàng",
  "catalog.items.form.unit.description": "Giá tính cho một đơn vị.",
  "catalog.items.form.unit.label": "Đơn vị",
  "catalog.items.form.unitQuantity.description":
    "Một lần chạm thêm bao nhiêu. Để trống sẽ thêm 1.",
  "catalog.items.form.unitQuantity.label": "Số lượng",
  "catalog.items.form.unitQuantity.invalid":
    "Nhập số nguyên nếu bán theo cái, hoặc tối đa ba chữ số thập phân với đơn vị khác.",
  "catalog.items.priceAtSale": "Giá khi bán",
  "catalog.items.onKeypad": "Trên bàn phím số",
  "catalog.items.search": "Tìm mặt hàng...",
  "catalog.items.search.clear.aria": "Xóa tìm kiếm",
  "catalog.items.title": "Mặt hàng",
  "catalog.items.withoutTaxRate": "Chưa có mức VAT",
  "settings.language.locale.czech.title": "Séc",
  "settings.language.locale.description":
    "Chọn định dạng vùng cho ngày, số và tiền tệ.",
  "settings.language.locale.english.title": "Hoa Kỳ",
  "settings.language.locale.slovak.title": "Slovakia",
  "settings.language.locale.vietnamese.title": "Việt Nam",
  "settings.language.locale.title": "Định dạng vùng",
  "settings.language.mode.description": "Chọn ngôn ngữ ứng dụng sử dụng.",
  "settings.language.mode.title": "Ngôn ngữ ứng dụng",
  "settings.language.title": "Ngôn ngữ và vùng",
  "settings.legalEntity.country.label": "Quốc gia",
  "settings.legalEntity.country.placeholder": "Chọn quốc gia",
  "settings.legalEntity.currency.description":
    "Loại tiền pháp định mặc định khi tạo thanh toán.",
  "settings.legalEntity.currency.label": "Loại tiền",
  "settings.legalEntity.description":
    "Quốc gia, loại tiền và tình trạng VAT của cửa hàng.",
  "settings.legalEntity.title": "Cửa hàng",
  "settings.legalEntity.vatPayer.description":
    "Thêm mức thuế vào các mặt hàng.",
  "settings.legalEntity.vatPayer.label": "Tôi là người nộp VAT",
  "settings.documents.title": "Chứng từ thuế",
  "settings.documents.description":
    "Thông tin người bán ghi trên mọi chứng từ. Chỉ nhập một lần cho mọi thiết bị của tài khoản.",
  "settings.documents.legalName": "Tên doanh nghiệp hoặc họ tên",
  "settings.documents.legalNameAddition":
    "Phần bổ sung cho tên (không bắt buộc)",
  "settings.documents.addressLine": "Đường và số nhà",
  "settings.documents.city": "Thành phố",
  "settings.documents.postalCode": "Mã bưu chính",
  "settings.documents.registrationNumber": "Mã số doanh nghiệp (IČO)",
  "settings.documents.vatNumber": "Mã số VAT (DIČ)",
  "settings.documents.registerEntry": "Thông tin đăng ký",
  "settings.documents.registerEntryDescription":
    "Được in trên mọi chứng từ. Công ty ghi tòa án, phần và số hồ sơ, ví dụ “C 123456 vedená u Městského soudu v Praze”. Hộ kinh doanh cá thể ghi sổ đăng ký nơi mình được ghi nhận.",
  "settings.documents.soleTrader": "Bạn là hộ kinh doanh cá thể? Điền:",
  "settings.documents.textInvalid": "Nhập tối đa 255 ký tự.",
  "settings.documents.registrationNumberInvalid":
    "IČO này không hợp lệ. IČO có 8 chữ số và chữ số cuối là số kiểm tra.",
  "settings.documents.vatNumberInvalid":
    "DIČ bắt đầu bằng CZ, theo sau là 8 đến 10 chữ số.",
  "settings.documents.missing": "Còn thiếu: {values}",
  "settings.documents.switch": "Xuất chứng từ thuế",
  "settings.documents.issuedFrom": "Chứng từ được xuất từ {moment}.",
  "settings.documents.notIssued": "Chứng từ không được xuất.",
  "settings.documents.stillWaiting":
    "Số khoản thanh toán còn chờ chứng từ: {count}. Khi tắt chứng từ, chúng sẽ không bao giờ được xuất.",
  "settings.documents.waitsForIdentity":
    "Chứng từ không được xuất cho đến khi bạn điền phần còn thiếu.",
  "settings.documents.fillInFirst": "Hãy điền phần còn thiếu trước.",
  "settings.documents.switchOffFirst":
    "Hãy tắt chứng từ trước. Khi đang bật, mọi thông tin in trên chứng từ phải được điền đầy đủ.",
  "settings.documents.vatNumberMissing":
    "Thiếu DIČ. Hãy điền trước khi đánh dấu doanh nghiệp là người nộp VAT.",
  "settings.documents.switchOffToChange":
    "Hãy tắt chứng từ trước. Chỉ doanh nghiệp Séc tính bằng CZK mới xuất chứng từ.",
  "settings.documents.switchOffToChangeRegistrationNumber":
    "Hãy tắt chứng từ trước. Khi chứng từ đang bật, IČO được giữ nguyên.",
  "settings.documents.registrationNumberKept": "IČO vẫn giữ như cũ.",
  "settings.documents.replaceRegistrationNumber.title": "Đổi IČO?",
  "settings.documents.replaceRegistrationNumber.description":
    "Tên, trụ sở, DIČ và thông tin đăng ký thuộc về doanh nghiệp có IČO {registrationNumber}. Chúng sẽ bị xóa.",
  "settings.documents.replaceRegistrationNumber.confirm": "Đổi và xóa",
  "settings.documents.replaceRegistrationNumber.cancel": "Giữ nguyên",
  "settings.documents.registrationNumberFromEetCertificate":
    "IČO lấy từ chứng chỉ EET của bạn.",
  "settings.documents.aresReading": "Đang đọc doanh nghiệp từ ARES…",
  "settings.documents.aresFilled":
    "Đã điền từ ARES: {values}. Hãy kiểm tra lại.",
  "settings.documents.aresMatches": "ARES ghi các thông tin giống hệt.",
  "settings.documents.aresUnknown":
    "ARES không có doanh nghiệp nào với IČO này. Hãy tự điền thông tin.",
  "settings.documents.aresUnreachable":
    "Không đọc được ARES. Hãy tự điền thông tin hoặc thử lại.",
  "settings.documents.aresOffer": "ARES ghi: {value}",
  "settings.documents.aresTake": "Dùng",
  "settings.documents.aresTakeAll": "Dùng tất cả từ ARES",
  "settings.documents.aresReadAgain": "Đọc lại từ ARES",
  "settings.business.aresVatPayer": "người nộp VAT",
  "settings.business.aresNotVatPayer": "không phải người nộp VAT",
  "settings.business.aresSearchNameTooShort":
    "Hãy nhập ít nhất 3 ký tự của tên.",
  "settings.business.aresSearchTooBroad":
    "ARES tìm thấy quá nhiều doanh nghiệp. Hãy nhập thêm phần tên.",
  "settings.business.aresSearchNone":
    "ARES không có doanh nghiệp nào với tên này.",
  "settings.business.title": "Doanh nghiệp",
  "settings.business.company": "Công ty",
  "settings.business.countryAndCurrency": "Quốc gia và tiền tệ",
  "settings.business.countryAndCurrencyDescription":
    "Doanh nghiệp ở đâu và bán bằng loại tiền nào. Thông tin này không được công khai.",
  "settings.business.lookupLabel": "IČO hoặc tên công ty",
  "settings.business.lookupDescription":
    "Tên, trụ sở, DIČ, tình trạng nộp VAT và thông tin đăng ký được điền từ sổ đăng ký ARES.",
  "settings.business.search": "Tìm trong ARES",
  "settings.business.searching": "Đang tìm trong ARES…",
  "settings.business.fillByHand": "Tự điền",
  "settings.business.lookupPrivacy":
    "Chỉ những gì bạn nhập mới được gửi tới ARES, trực tiếp từ thiết bị này. Sau đó bạn có thể sửa thông tin.",
  "settings.business.registrationNumberShort": "IČO {registrationNumber}",
  "settings.business.registeredOffice": "Trụ sở",
  "settings.business.valueMissing": "Còn thiếu",
  "settings.business.yes": "Có",
  "settings.business.no": "Không",
  "settings.business.edit": "Chỉnh sửa",
  "settings.business.loaded":
    "Đã tải từ ARES. Hãy kiểm tra đây đúng là công ty của bạn.",
  "settings.business.loadedConfirm": "Đúng rồi",
  "settings.business.notMine": "Không phải công ty của tôi",
  "settings.business.aresDiffers": "ARES có thông tin khác: {values}.",
  "settings.business.editTitle": "Thông tin công ty",
  "settings.business.identification": "Định danh",
  "settings.business.name": "Tên",
  "settings.business.changeRegistrationNumber": "Đổi IČO",
  "settings.business.changeRegistrationNumberDescription":
    "IČO khác sẽ xóa thông tin của công ty này và tải thông tin mới từ ARES. Nếu đang xuất chứng từ, hãy tắt trước.",
  "settings.business.soleTrader": "Tôi là hộ kinh doanh cá thể – chèn câu",
  "settings.business.save": "Lưu",
  "settings.documents.image": "Hình ảnh trên chứng từ",
  "settings.documents.imageDescription":
    "Ảnh PNG hoặc JPEG, chẳng hạn logo của bạn. Ảnh được in đen trắng ở đầu mỗi chứng từ, tối đa 48 × 30 mm.",
  "settings.documents.imagePreview": "Hình ảnh khi in ra",
  "settings.documents.imageNotPngOrJpeg": "Hãy chọn ảnh PNG hoặc JPEG.",
  "settings.documents.imageChoose": "Chọn hình ảnh",
  "settings.documents.imageReplace": "Thay hình ảnh",
  "settings.documents.imageRemove": "Xóa hình ảnh",
  "settings.establishment.title": "Cơ sở kinh doanh",
  "settings.establishment.description":
    "Nơi khách hàng mua hàng. Chứng từ in địa chỉ này khi nó khác với trụ sở.",
  "settings.establishment.addressLine": "Đường và số nhà",
  "settings.establishment.city": "Thành phố",
  "settings.establishment.postalCode": "Mã bưu chính",
  "settings.receipts.status.onSimplified": "Đang xuất chứng từ thuế giản lược",
  "settings.receipts.status.onReceipts": "Đang xuất biên lai",
  "settings.receipts.status.onSince":
    "Chứng từ được xuất từ {moment}. Khoản thanh toán nào nhận chứng từ được đặt bên dưới.",
  "settings.receipts.status.business":
    "IČO {registrationNumber} · sửa trong Doanh nghiệp",
  "settings.receipts.off.title": "Chứng từ thuế đang tắt",
  "settings.receipts.off.description":
    "Khi bật, chứng từ được xuất từ lúc đó cho các khoản thanh toán được đặt bên dưới. Chỉ cần IČO, phần còn lại được đọc từ ARES.",
  "settings.receipts.off.switchOn": "Bật chứng từ",
  "settings.receipts.off.wizardHint":
    "Thiếu thông tin công ty – một hướng dẫn ngắn sẽ mở ra.",
  "settings.receipts.preview.expand": "Hiện toàn bộ biên lai",
  "settings.receipts.preview.collapse": "Thu gọn bản xem trước",
  "settings.receipts.eetCode.label": "Mã POK trên biên lai",
  "settings.receipts.eetCode.description":
    "Không bắt buộc trên biên lai, luật không yêu cầu.",
  "settings.receipts.onReceipt": "Trên biên lai",
  "settings.receipts.onReceiptAhead": "Chuẩn bị biên lai trước",
  "settings.receipts.onReceiptFootnote":
    "Thay đổi áp dụng cho chứng từ xuất sau đó. Chứng từ đã xuất giữ nguyên.",
  "settings.receipts.logo.title": "Logo",
  "settings.receipts.logo.none": "Không có",
  "settings.receipts.premises.none": "Không in",
  "settings.receipts.premises.description":
    "Trụ sở luôn có trên biên lai; cơ sở kinh doanh chỉ in bên dưới khi bạn chọn.",
  "settings.receipts.premises.dontPrint": "Không in",
  "settings.receipts.premises.dontPrintDescription": "Biên lai chỉ ghi trụ sở",
  "settings.receipts.premises.saveOther": "Lưu và in",
  "settings.receipts.premises.choiceFootnote":
    "Lựa chọn được lưu ngay. Địa chỉ đã lưu vẫn giữ khi bạn chọn “Không in”.",
  "settings.receipts.footer.none": "Không có",
  "settings.receipts.footer.lines": "Dòng: {count} / {max}",
  "settings.receipts.footer.characters": "Ký tự: {count} / 255",
  "settings.receipts.footer.insertThanks": "+ Lời cảm ơn",
  "settings.receipts.footer.insertWifi": "+ Wi-Fi",
  "settings.receipts.footer.insertWeb": "+ Web",
  "settings.receipts.footer.wifiText": "Wi-Fi: ",
  "settings.receipts.footer.webText": "www.",
  "settings.receipts.footer.previewTitle": "Khi in ra",
  "settings.receipts.footer.previewFootnote":
    "Thay đổi khi bạn gõ: 32 ký tự mỗi dòng, ngắt ở khoảng trắng. Chứng từ đã xuất giữ nguyên nội dung.",
  "settings.receipts.footer.cancel": "Hủy",
  "settings.receipts.number.title": "Số chứng từ",
  "settings.receipts.printing": "In trên thiết bị này",
  "settings.receipts.switchOff.label": "Tắt chứng từ thuế…",
  "settings.receipts.switchOff.confirm.title": "Tắt chứng từ thuế?",
  "settings.receipts.switchOff.confirm.description":
    "Các khoản thanh toán từ bây giờ sẽ không có chứng từ. Chứng từ đã xuất vẫn giữ.",
  "settings.receipts.switchOff.confirm.confirm": "Tắt",
  "settings.receipts.switchOff.confirm.cancel": "Giữ bật",
  "settings.methodPolicy.always": "Luôn luôn",
  "settings.methodPolicy.ask": "Hỏi",
  "settings.methodPolicy.never": "Không bao giờ",
  "settings.methodPolicy.perMethod": "Theo phương thức thanh toán",
  "settings.methodPolicy.perMethodDescription":
    "Đặt riêng cho từng phương thức thanh toán.",
  "settings.documentPolicy.title": "Xuất chứng từ",
  "settings.documentPolicy.alwaysDescription":
    "Chứng từ tự xuất ngay sau khi thanh toán.",
  "settings.documentPolicy.askDescription":
    "Sau khi thanh toán, nhân viên được hỏi khoản thanh toán có nhận chứng từ không.",
  "settings.documentPolicy.neverDescription":
    "Không tự xuất; có thể xuất thủ công trong chi tiết thanh toán.",
  "settings.documentPolicy.footnote":
    "Thay đổi áp dụng cho các khoản thanh toán từ lúc lưu. Các khoản trước đó theo thiết lập có hiệu lực khi được thanh toán.",
  "settings.eetPolicy.title": "Khai báo EET",
  "settings.eetPolicy.alwaysDescription":
    "Khoản thanh toán có chứng từ tự được khai báo.",
  "settings.eetPolicy.askDescription":
    "Sau khi thanh toán, nhân viên được hỏi cùng với chứng từ.",
  "settings.eetPolicy.neverDescription":
    "Khoản thanh toán không được khai báo EET.",
  "settings.eetPolicy.footnote":
    "EET chỉ khai báo các khoản thanh toán nhận chứng từ thuế.",
  "settings.eetPolicy.documentNever":
    "Các khoản thanh toán này không tự nhận chứng từ, nên EET chỉ khai báo những chứng từ được xuất thủ công.",
  "settings.eetPolicy.changeInReceipts": "Đổi trong Biên lai",
  "settings.eetPolicy.documentsOff.title":
    "EET đang bật nhưng chứng từ đang tắt – không có gì được khai báo",
  "settings.eetPolicy.documentsOff.description":
    "EET chỉ khai báo các khoản thanh toán nhận chứng từ thuế. Khi chứng từ tắt, không có doanh thu nào được gửi.",
  "settings.documentNumbering.next.unsaved": "Chưa lưu",
  "settings.documentNumbering.save": "Lưu định dạng",
  "settings.documentNumbering.discard": "Hủy",
  "settings.documentNumbering.next.label": "Chứng từ tiếp theo từ thiết bị này",
  "settings.documentNumbering.part.period": "Kỳ",
  "settings.documentNumbering.part.code": "Mã thiết bị",
  "settings.documentNumbering.part.serial": "Số thứ tự",
  "settings.documentNumbering.part.codeOwn": "{code} · thiết bị này",
  "settings.documentNumbering.part.codePending": "Cấp ở lần thanh toán đầu",
  "settings.documentNumbering.part.serialValue": "Thứ {serial} trong kỳ",
  "settings.documentNumbering.digits.capacityYearly":
    "Tối đa {count} chứng từ mỗi năm",
  "settings.documentNumbering.digits.capacityMonthly":
    "Tối đa {count} chứng từ mỗi tháng",
  "settings.documentNumbering.digits.capacityDaily":
    "Tối đa {count} chứng từ mỗi ngày",
  "settings.documentNumbering.digits.less": "Ít chữ số hơn",
  "settings.documentNumbering.digits.more": "Nhiều chữ số hơn",
  "settings.documentNumbering.change.title": "Bắt đầu dãy số mới?",
  "settings.documentNumbering.change.description":
    "Trong kỳ này đã có chứng từ. Chứng từ tiếp theo bắt đầu dãy số mới, kế toán sẽ xem đó là dãy riêng.",
  "settings.documentNumbering.change.last": "Cuối cùng",
  "settings.documentNumbering.change.next": "Tiếp theo",
  "settings.documentNumbering.change.confirm": "Đổi từ chứng từ tiếp theo",
  "settings.documentNumbering.change.cancel": "Giữ nguyên",
  "settings.documentNumbering.codes.last": "cuối cùng {number}",
  "settings.documentNumbering.codes.noneYet": "Chưa có chứng từ trong kỳ này",
  "settings.documentNumbering.codes.footnote":
    "Mỗi thiết bị đánh số theo dãy riêng, kể cả khi không có mạng. Thiết bị nhận mã ở lần thanh toán đầu và không bao giờ chuyển giao – thiết bị khôi phục bắt đầu với mã mới.",
  "settings.receipts.title": "Biên lai",
  "settings.receipts.nav.on": "Bật",
  "settings.receipts.nav.off": "Tắt",
  "settings.receipts.notOffered":
    "Chỉ doanh nghiệp Séc bán hàng bằng CZK mới xuất chứng từ thuế. Hãy đặt quốc gia và tiền tệ trong mục Doanh nghiệp.",
  "settings.receipts.identityMissing":
    "Chứng từ phải ghi rõ ai là người bán. Chỉ cần IČO, phần còn lại được đọc từ ARES.",
  "settings.receipts.fillIn": "Điền theo IČO",
  "settings.receipts.openBusiness": "Thông tin công ty trong mục Doanh nghiệp",
  "settings.receipts.preview.title": "Biên lai của bạn",
  "settings.receipts.preview.description":
    "Được tạo từ thông tin của bạn với một khoản thanh toán mẫu.",
  "settings.receipts.preview.label": "Xem trước biên lai",
  "settings.receipts.preview.unavailable":
    "Bản xem trước biên lai sẽ hiện khi thông tin công ty đã đầy đủ.",
  "settings.receipts.footer.label": "Chân trang",
  "settings.receipts.footer.placeholder": "Cảm ơn quý khách!",
  "settings.receipts.footer.invalid": "Nhập tối đa {max} dòng và 255 ký tự.",
  "settings.receipts.footer.save": "Lưu chân trang",
  "settings.receipts.premises.aresReading":
    "Đang đọc cơ sở kinh doanh từ ARES…",
  "settings.receipts.premises.aresNone":
    "ARES không ghi cơ sở kinh doanh nào của doanh nghiệp này.",
  "settings.receipts.premises.aresHint": "Cơ sở kinh doanh theo ARES",
  "settings.receipts.setup.title": "Bật chứng từ",
  "settings.receipts.setup.progress": "Bước {step}/{count}",
  "settings.receipts.setup.icoTitle": "IČO của công ty bạn là gì?",
  "settings.receipts.setup.icoDescription":
    "Tên, trụ sở, DIČ, tình trạng VAT và đăng ký kinh doanh sau đó được đọc từ ARES. Bạn không cần chép lại.",
  "settings.receipts.setup.checkTitle": "Đây có phải công ty của bạn?",
  "settings.receipts.setup.checkDescription":
    "Mọi chứng từ sẽ ghi như thế này.",
  "settings.receipts.setup.notMine":
    "Không phải công ty của tôi – nhập IČO khác",
  "settings.receipts.setup.premisesTitle": "Khách hàng mua hàng ở đâu?",
  "settings.receipts.setup.premisesSeat": "Tại trụ sở – không in",
  "settings.receipts.setup.premisesOther": "Địa chỉ khác",
  "settings.receipts.setup.premisesFootnote":
    "Cơ sở kinh doanh được chọn sẽ in trên biên lai. Có thể tắt in trong mục Biên lai.",
  "settings.receipts.setup.premisesIncomplete":
    "Điền tên đường và số nhà, thành phố và mã bưu chính.",
  "settings.receipts.setup.switchOn": "Bật chứng từ từ bây giờ",
  "settings.receipts.setup.switchOnDescription":
    "Mọi khoản thanh toán từ bây giờ đều nhận chứng từ, trừ khi bạn chọn khác trong Biên lai. Các khoản trước đó thì không.",
  "access.action.switchDocuments": "Bật hoặc tắt chứng từ thuế",
  "settings.paymentAccounts.default": "Mặc định",
  "settings.paymentAccounts.experimental": "Thử nghiệm",
  "settings.paymentAccounts.method.cashRegister": "Tiền mặt",
  "settings.paymentAccounts.method.iban": "Chuyển khoản",
  "settings.paymentAccounts.method.cashu": "Cashu",
  "settings.paymentAccounts.method.cardSwitchio": "Thẻ thanh toán",
  "settings.paymentAccounts.method.qerkoPayment": "Thanh toán Qerko (QR)",
  "settings.paymentAccounts.method.qerkoTerminal": "Máy POS thẻ (Qerko)",
  "settings.paymentAccounts.method.spark": "Bitcoin",
  "settings.paymentAccounts.moveDown.aria": "Chuyển {name} xuống",
  "settings.paymentAccounts.moveUp.aria": "Chuyển {name} lên",
  "settings.paymentAccounts.reorder.aria": "Sắp xếp lại {name}",
  "settings.paymentAccounts.order.description":
    "Khách thấy các phương thức thanh toán theo thứ tự này. Phương thức khả dụng đầu tiên tự động mở.",
  "settings.paymentAccounts.status.currencyMismatch":
    "Được thiết lập bằng {currency}, nhưng ứng dụng dùng {appCurrency}",
  "settings.paymentAccounts.status.unavailableHere":
    "Chưa có trong phiên bản này của ứng dụng",
  "settings.paymentAccounts.status.missingIban":
    "Thêm tài khoản ngân hàng để bật",
  "settings.paymentAccounts.title": "Phương thức thanh toán",
  "settings.documentNumbering.codes.thisDevice": "{device} (thiết bị này)",
  "settings.documentNumbering.codes.title": "Thiết bị và dãy số của chúng",
  "settings.documentNumbering.codes.unnamed": "Thiết bị chưa đặt tên",
  "settings.documentNumbering.collision.description":
    "{devices} đánh số dưới cùng một mã, nên có thể cấp một số hai lần. Hãy cấp mã mới cho thiết bị này.",
  "settings.documentNumbering.collision.takeNew": "Nhận mã mới",
  "settings.documentNumbering.collision.title": "Nhiều thiết bị dùng mã {code}",
  "settings.documentNumbering.description":
    "Mã của thiết bị này và định dạng số chứng từ",
  "settings.documentNumbering.digits.label": "Số chữ số thứ tự",
  "settings.documentNumbering.format.footnote":
    "Áp dụng từ chứng từ tiếp theo. Kế toán xem mỗi định dạng là một dãy mới, nên tốt nhất hãy đổi vào ngày 1 tháng 1.",
  "settings.documentNumbering.format.title": "Định dạng cho mọi thiết bị",
  "settings.documentNumbering.reset.label": "Dãy mới bắt đầu",
  "settings.documentNumbering.reset.yearly": "Hằng năm",
  "settings.documentNumbering.reset.monthly": "Hằng tháng",
  "settings.documentNumbering.reset.daily": "Hằng ngày",
  "settings.documentNumbering.reset.yearlyDescription": "Số chứng từ gồm năm",
  "settings.documentNumbering.reset.monthlyDescription":
    "Số chứng từ gồm năm và tháng",
  "settings.documentNumbering.reset.dailyDescription":
    "Số chứng từ gồm năm, tháng và ngày",
  "settings.documentNumbering.title": "Đánh số chứng từ",
  "settings.documentNumbering.year.default.description":
    "Thêm năm đủ bốn chữ số vào số chứng từ",
  "settings.documentNumbering.year.default.title": "Năm đầy đủ",
  "settings.documentNumbering.year.label": "Năm trong số",
  "settings.documentNumbering.year.short.description":
    "Thêm năm rút gọn hai chữ số vào số chứng từ",
  "settings.documentNumbering.year.short.title": "Năm rút gọn",
  "settings.payments": "Thanh toán",
  "settings.privacy.errorReporting.description":
    "Gửi báo cáo sự cố và chi tiết lỗi để giúp sửa lỗi. Mặc định tắt — không có gì được gửi trừ khi bạn bật.",
  "settings.privacy.errorReporting.disable": "Tắt",
  "settings.privacy.errorReporting.disabled": "Đã tắt",
  "settings.privacy.errorReporting.enable": "Bật",
  "settings.privacy.errorReporting.enabled": "Đã bật",
  "settings.privacy.errorReporting.title": "Báo lỗi",
  "settings.privacy.productLookup.description":
    "Khi bạn quét mã vạch chưa có trong danh sách mặt hàng, tìm sản phẩm trong Open Food Facts và Open Beauty Facts rồi điền sẵn tên. Mã đã quét được gửi đến các dịch vụ đó. Mặc định tắt.",
  "settings.privacy.productLookup.disable": "Tắt",
  "settings.privacy.productLookup.disabled": "Đã tắt",
  "settings.privacy.productLookup.enable": "Bật",
  "settings.privacy.productLookup.enabled": "Đã bật",
  "settings.privacy.productLookup.title": "Tra cứu sản phẩm",
  "settings.privacy.serviceProxy.title": "Proxy cho dịch vụ đã kết nối",
  "settings.privacy.serviceProxy.description":
    "Một số dịch vụ (hiện là Fio banka và MONETA Money Bank) không cho trình duyệt gọi trực tiếp API. Khi bạn cho phép, phiên bản web gửi các yêu cầu này qua máy chủ của {appName} tại EU (Frankfurt). Proxy thấy token truy cập ngân hàng của bạn và phản hồi của ngân hàng: IBAN và các giao dịch của tài khoản, gồm số tiền, tài khoản đối ứng, tên người trả, các mã và lời nhắn cho người nhận. Proxy không lưu gì cả, chỉ chuyển tiếp. Chỉ áp dụng cho thiết bị này. Mặc định tắt.",
  "settings.privacy.serviceProxy.nativeNote":
    "Ứng dụng di động gọi trực tiếp đến ngân hàng và không dùng proxy, nên cài đặt này không thay đổi gì ở đây.",
  "settings.privacy.serviceProxy.disable": "Tắt",
  "settings.privacy.serviceProxy.disabled": "Đã tắt",
  "settings.privacy.serviceProxy.enable": "Bật",
  "settings.privacy.serviceProxy.enabled": "Đã bật",
  "settings.privacy.serviceProxy.openPrivacySettings":
    "Mở cài đặt quyền riêng tư",
  "settings.privacy.aiAssistant.title": "Trợ lý AI",
  "settings.privacy.aiAssistant.description":
    "Trợ lý trả lời qua máy chủ của {appName} và một nhà cung cấp AI, nên những gì bạn hỏi và trợ lý đọc sẽ rời thiết bị này. Mặc định tắt.",
  "settings.privacy.aiAssistant.off.title": "Tắt",
  "settings.privacy.aiAssistant.off.description":
    "Trợ lý bị ẩn và không có gì được gửi.",
  "settings.privacy.aiAssistant.public.title": "Chỉ tài liệu và mã nguồn",
  "settings.privacy.aiAssistant.public.description":
    "Trợ lý đọc tài liệu công khai và mã nguồn của {appName}. Đơn và thanh toán của bạn ở lại thiết bị này.",
  "settings.privacy.aiAssistant.all.title": "Gồm cả dữ liệu của tôi",
  "settings.privacy.aiAssistant.all.description":
    "Trợ lý đọc thêm các đơn và khoản thanh toán trên thiết bị này và gửi những gì đọc được cho nhà cung cấp AI.",
  "settings.profile.public.title": "Hồ sơ công khai",
  "settings.profile.public.description":
    "Tên và ảnh của cửa hàng. Chúng được đăng công khai nên ai cũng xem được.",
  "settings.profile.business.description":
    "Quốc gia, loại tiền và tình trạng VAT của cửa hàng. Không đăng công khai.",
  "settings.profile.description":
    "Hồ sơ Nostr của bạn, giống hồ sơ Linky hiển thị cho cụm từ khôi phục này.",
  "settings.profile.loadFailed":
    "Không kết nối được relay Nostr nào để tải hồ sơ. Hãy kiểm tra kết nối rồi thử lại.",
  "settings.profile.name.differs":
    "Hồ sơ đã công bố của bạn hiển thị tên “{name}”.",
  "settings.profile.name.invalid": "Tên quá dài.",
  "settings.profile.name.label": "Tên",
  "settings.profile.name.placeholder": "Tên cửa hàng của bạn",
  "settings.profile.name.publish": "Công bố",
  "settings.profile.name.unpublished":
    "Tên đã được lưu nhưng chưa được công bố trên hồ sơ của bạn.",
  "settings.profile.name.usePublished": "Dùng “{name}”",
  "settings.profile.npub.copied": "Đã sao chép khóa công khai",
  "settings.profile.npub.copy": "Sao chép khóa công khai",
  "settings.profile.npub.copyFailed": "Không sao chép được khóa công khai",
  "settings.profile.npub.label": "Khóa công khai",
  "settings.profile.picture.choose": "Chọn ảnh",
  "settings.profile.picture.invalid":
    "Tệp này không phải ảnh mà trình duyệt đọc được.",
  "settings.profile.picture.label": "Ảnh",
  "settings.profile.picture.remove": "Xóa ảnh",
  "settings.profile.retry": "Thử lại",
  "settings.profile.saveFailed":
    "Không relay Nostr nào nhận hồ sơ. Hãy thử lại sau.",
  "settings.profile.setName": "Đặt tên của bạn",
  "settings.profile.title": "Hồ sơ",
  "settings.qerkoTerminal.terminal.change": "Đổi máy POS",
  "settings.qerkoTerminal.terminal.choose": "Chọn máy POS",
  "settings.qerkoTerminal.terminal.label": "Máy POS trên thiết bị này",
  "settings.qerkoTerminal.terminal.none": "Chưa chọn máy POS trên thiết bị này",
  "settings.qerkoTerminal.terminals.choose": "Dùng máy POS này",
  "settings.qerkoTerminal.terminals.description":
    "Mỗi thiết bị thanh toán trên máy POS riêng. Lựa chọn này chỉ áp dụng cho thiết bị này.",
  "settings.qerkoTerminal.terminals.empty":
    "Qerko chưa có máy POS nào được kích hoạt cho công ty này.",
  "settings.qerkoTerminal.terminals.empty.help":
    "Chỉ bộ phận hỗ trợ Qerko mới thiết lập được máy POS cho công ty của bạn. Hãy liên hệ, nhờ họ kích hoạt máy POS, rồi quay lại thử lại.",
  "settings.qerkoTerminal.terminals.failed":
    "Không tải được danh sách máy POS.",
  "settings.qerkoTerminal.terminals.keyRejected":
    "Qerko không còn chấp nhận ghép nối này. Có thể nó đã bị thu hồi trong Qerko. Hãy ghép nối lại để tiếp tục.",
  "settings.qerkoTerminal.terminals.keyRejected.action": "Ghép nối lại",
  "settings.qerkoTerminal.terminals.later": "Chọn sau",
  "settings.qerkoTerminal.terminals.platform.physical": "Máy POS",
  "settings.qerkoTerminal.terminals.platform.softPos": "SoftPOS",
  "settings.qerkoTerminal.terminals.retry": "Thử lại",
  "settings.qerkoTerminal.terminals.title": "Chọn máy POS",
  "settings.qerkoTerminal.test.action": "Thử kết nối",
  "settings.qerkoTerminal.test.bankUnreachable":
    "Máy POS đã kết nối nhưng không liên lạc được với đơn vị xử lý thanh toán.",
  "settings.qerkoTerminal.test.busy": "Máy POS đang bận thao tác khác.",
  "settings.qerkoTerminal.test.connected": "Máy POS đã kết nối.",
  "settings.qerkoTerminal.test.notActivated":
    "Máy POS chưa được kích hoạt trong Qerko.",
  "settings.qerkoTerminal.test.notConnected": "Máy POS chưa kết nối.",
  "settings.qerkoTerminal.test.running": "Đang thử…",
  "settings.qerkoTerminal.test.unknownTerminal":
    "Qerko không biết máy POS này. Hãy chọn lại.",
  "settings.qerkoTerminal.test.upstreamError":
    "Qerko không liên lạc được với máy POS.",
  "settings.qerkoTerminal.test.upstreamTimeout":
    "Máy POS không phản hồi kịp thời.",
  "settings.qerkoTerminal.title": "Máy POS Qerko",
  "settings.qerkoTerminal.unpair.action": "Hủy ghép nối",
  "settings.qerkoTerminal.unpair.confirm.cancel": "Hủy",
  "settings.qerkoTerminal.unpair.confirm.confirm": "Hủy ghép nối",
  "settings.qerkoTerminal.unpair.confirm.description":
    "Thanh toán thẻ trên máy POS Qerko sẽ dừng trên mọi thiết bị. Các khoản đã nhận giữ nguyên.",
  "settings.qerkoTerminal.unpair.confirm.title": "Hủy ghép nối với Qerko?",
  "settings.qerkoTerminal.unpaired.description":
    "Kết nối tài khoản Qerko của công ty để nhận thanh toán thẻ trên các máy POS của nó. Qerko gửi mã xác nhận đến e-mail của công ty.",
  "settings.qerkoTerminal.unpaired.title": "Ghép nối với Qerko",
  "settings.security.mnemonic.copied": "Đã sao chép cụm từ khôi phục.",
  "settings.security.mnemonic.copy": "Sao chép",
  "settings.security.mnemonic.copyError":
    "Không sao chép được cụm từ khôi phục.",
  "settings.security.mnemonic.description":
    "Đọc cụm từ khôi phục của tài khoản đang dùng trên thiết bị.",
  "settings.security.mnemonic.help":
    "Hãy giữ kín cụm từ này. Ai có nó đều khôi phục được tài khoản.",
  "settings.security.mnemonic.label": "Cụm từ khôi phục",
  "settings.security.mnemonic.title": "Khôi phục tài khoản",
  "settings.security.mnemonic.warning":
    "Nếu mất cụm từ này, tài khoản và dữ liệu sẽ không bao giờ khôi phục được — kể cả bởi chúng tôi.",
  "settings.security.mnemonic.intro":
    "20 từ này là cách duy nhất để lấy lại tài khoản trên thiết bị khác hoặc sau khi mất điện thoại này. Hãy giữ trong trình quản lý mật khẩu hoặc trên giấy — không chụp màn hình hay gửi qua tin nhắn. Không ai, kể cả {appName}, khôi phục được thay bạn.",
  "settings.security.mnemonic.savePasswords": "Lưu vào mật khẩu",
  "settings.security.mnemonic.savePasswords.saved":
    "Đã lưu cụm từ khôi phục vào trình quản lý mật khẩu.",
  "settings.security.mnemonic.savePasswords.unsupported":
    "Trình duyệt này không lưu được vào trình quản lý mật khẩu. Hãy sao chép hoặc viết cụm từ ra.",
  "settings.security.mnemonic.savePasswords.failed":
    "Không lưu được vào trình quản lý mật khẩu.",
  "settings.security.verify.action": "Kiểm tra bản sao lưu",
  "settings.security.verify.title": "Kiểm tra bản sao lưu của bạn",
  "settings.security.verify.description":
    "Nhập các từ {slots} từ bản bạn đã viết. Bước này không bắt buộc và không chặn gì cả.",
  "settings.security.verify.wordLabel": "Từ {index}",
  "settings.security.verify.submit": "Kiểm tra",
  "settings.security.verify.cancel": "Hủy",
  "settings.security.verify.wrong":
    "Các từ không khớp với cụm từ khôi phục. Hãy kiểm tra bản của bạn rồi thử lại.",
  "settings.security.verify.success": "Đã kiểm tra bản sao lưu.",
  "settings.security.verify.status.verified": "Đã kiểm tra {date}",
  "settings.security.verify.status.unverified": "Chưa kiểm tra",
  "settings.security.backup.description":
    "Cụm từ khôi phục đã được sao lưu và kiểm tra hay chưa.",
  "settings.security.backup.open": "Sao lưu",
  "settings.security.backup.view": "Xem bản sao lưu",
  "settings.security.backup.start": "Hiện cụm từ khôi phục",
  "settings.security.backup.continue": "Tôi đã viết ra — kiểm tra",
  "settings.security.verify.skip": "Bỏ qua kiểm tra",
  "settings.security.transports.add": "Thêm máy chủ",
  "settings.security.transports.demo":
    "Đây là tài khoản demo: không bao giờ đồng bộ nên các relay luôn tắt.",
  "settings.security.transports.description":
    "Thiết lập các điểm đồng bộ WebSocket Evolu cho tài khoản này trên thiết bị.",
  "settings.security.transports.empty": "Chưa lưu máy chủ nào.",
  "settings.security.transports.footer":
    "Máy chủ không hoạt động vẫn được lưu nhưng bị bỏ qua khi mở dữ liệu ứng dụng.",
  "settings.security.transports.inactive": "Không hoạt động",
  "settings.security.transports.saved": "Đã thêm máy chủ.",
  "settings.security.transports.status.synced": "Đã đồng bộ",
  "settings.security.transports.status.syncing": "Đang đồng bộ…",
  "settings.security.transports.status.connecting": "Đang kết nối…",
  "settings.security.transports.status.offline": "Ngoại tuyến",
  "settings.security.transports.status.error": "Lỗi đồng bộ",
  "settings.security.transports.status.errors.version":
    "Ứng dụng và relay dùng phiên bản không tương thích. Hãy cập nhật ứng dụng.",
  "settings.security.transports.status.errors.writeKey":
    "Relay từ chối khóa ghi của tài khoản này.",
  "settings.security.transports.status.errors.quota":
    "Dung lượng của relay cho tài khoản này đã đầy.",
  "settings.security.transports.status.errors.decrypt":
    "Không giải mã được dữ liệu từ relay.",
  "settings.security.transports.status.errors.generic":
    "Đồng bộ với relay này không thành công.",
  "settings.security.transports.status.lastSynced": "Đồng bộ gần nhất {time}",
  "settings.security.transports.status.firstSync": "Đồng bộ lần đầu",
  "settings.security.transports.status.unreachable": "Không kết nối được relay",
  "settings.security.transports.status.offlineSince": "Từ {time}",
  "settings.security.transports.accountId": "mã tài khoản",
  "settings.security.transports.toggle": "Đồng bộ qua {url}",
  "settings.security.transports.title": "Máy chủ đồng bộ Evolu",
  "settings.security.transports.url.description":
    "Chỉ nhận URL WebSocket bảo mật bắt đầu bằng wss:.",
  "settings.security.transports.url.invalid": "Nhập URL wss hợp lệ.",
  "settings.security.transports.url.label": "URL WebSocket",
  "settings.sparkAccount.enabled.label": "Bật tài khoản Spark",
  "settings.sparkAccount.advanced": "Tùy chọn nâng cao",
  "settings.sparkAccount.form.customDescription":
    "{appName} nhận thanh toán Spark vào ví của chính bạn.",
  "settings.sparkAccount.form.description":
    "{appName} tạo ví Spark này từ khóa khôi phục tài khoản của bạn.",
  "settings.sparkAccount.form.title": "Tài khoản Spark",
  "settings.sparkAccount.mnemonic.description":
    "Hãy giữ kín mnemonic này. Ai có nó đều truy cập được ví Spark.",
  "settings.sparkAccount.mnemonic.label": "Mnemonic của ví",
  "settings.sparkAccount.privacyMode.description":
    "Bật chế độ riêng tư của ví Spark cho thanh toán Lightning.",
  "settings.sparkAccount.privacyMode.label": "Bật chế độ riêng tư",
  "settings.sparkAccount.privacyMode.loadError":
    "Không tải được cài đặt chế độ riêng tư Spark.",
  "settings.sparkAccount.privacyMode.loading": "Đang tải chế độ riêng tư...",
  "settings.sparkAccount.syncPointer.description":
    "Mốc đồng bộ trên thiết bị cho việc quét lại lịch sử định kỳ. Nếu chưa có mốc, dùng ngày hôm nay; việc quét chỉ lùi lại 72 giờ từ mốc.",
  "settings.sparkAccount.syncPointer.invalid": "Nhập ngày hợp lệ.",
  "settings.sparkAccount.syncPointer.label": "Ngày đồng bộ gần nhất",
  "settings.sparkAccount.wallet.cancel": "Hủy",
  "settings.sparkAccount.wallet.change": "Đổi ví…",
  "settings.sparkAccount.wallet.changeDialog.current": "Ví này đang được dùng.",
  "settings.sparkAccount.wallet.changeDialog.description":
    "Chọn ví nhận các khoản Spark mới.",
  "settings.sparkAccount.wallet.changeDialog.inUse": "Đang dùng.",
  "settings.sparkAccount.wallet.changeDialog.invalid":
    "Đây không phải mnemonic 12 từ hợp lệ.",
  "settings.sparkAccount.wallet.changeDialog.title": "Đổi ví",
  "settings.sparkAccount.wallet.changeDialog.wordCount": "{value}/12 từ",
  "settings.sparkAccount.wallet.custom.description":
    "Ví Spark bạn mang đến bằng mnemonic 12 từ.",
  "settings.sparkAccount.wallet.custom.title": "Ví của riêng bạn",
  "settings.sparkAccount.wallet.label": "Ví",
  "settings.sparkAccount.wallet.payky.description":
    "Được tạo từ khóa khôi phục tài khoản của bạn.",
  "settings.sparkAccount.wallet.payky.title": "Ví {appName}",
  "settings.sparkAccount.wallet.switch": "Chuyển sang",
  "settings.sparkAccount.wallet.warning.funds":
    "Tiền vẫn ở ví hiện tại và không còn hiện ở đây. Hãy rút trước, hoặc giữ mnemonic của nó.",
  "settings.sparkAccount.wallet.warning.invoices":
    "Các hóa đơn chưa trả của ví hiện tại sẽ không còn được phát hiện.",
  "settings.supportChat.teamUnavailable":
    "Hiện không có hỗ trợ. Hãy kiểm tra kết nối rồi thử lại.",
  "settings.supportChat.inbox.unverified":
    "Chúng tôi không kiểm tra được nơi bộ phận hỗ trợ có thể trả lời bạn, nên có thể họ chưa trả lời được.",
  "settings.supportChat.inbox.publishFailed":
    "Bộ phận hỗ trợ chưa thể trả lời bạn: không đăng được danh sách relay nhận trả lời.",
  "settings.supportChat.inbox.publishAnyway": "Vẫn đăng",
  "settings.supportChat.inbox.confirm.title":
    "Vẫn đăng các relay nhận trả lời?",
  "settings.supportChat.inbox.confirm.description":
    "Nếu tài khoản của bạn đã có danh sách relay cho tin nhắn trực tiếp, ví dụ từ Linky, nó sẽ bị thay thế và tin nhắn gửi đến các relay trước đó có thể không còn đến bạn ở đó.",
  "settings.supportChat.inbox.confirm.confirm": "Đăng",
  "settings.supportChat.inbox.confirm.cancel": "Hủy",
  "settings.supportChat.title": "Liên hệ hỗ trợ",
  "settings.supportChat.description": "Trò chuyện với đội ngũ {appName}",
  "settings.supportChat.empty":
    "Chưa có tin nhắn. Hãy mô tả điều bạn cần giúp và đội ngũ {appName} sẽ trả lời ở đây.",
  "settings.supportChat.loadFailed":
    "Không tải được cuộc trò chuyện. Hãy kiểm tra kết nối rồi thử lại.",
  "settings.supportChat.retry": "Thử lại",
  "settings.supportChat.message.label": "Tin nhắn",
  "settings.supportChat.message.placeholder": "Viết tin nhắn…",
  "settings.supportChat.send": "Gửi",
  "settings.supportChat.sent": "Đã gửi",
  "settings.supportChat.sending": "Đang gửi…",
  "settings.supportChat.notDelivered": "Chưa gửi được. Thử lại",
  "settings.assistant.title": "Trợ lý AI",
  "settings.assistant.description":
    "Hỏi về đơn, thanh toán và cách {appName} hoạt động",
  "settings.assistant.empty":
    "Hãy hỏi về đơn và thanh toán của bạn, hoặc cách {appName} hoạt động. Trợ lý đọc dữ liệu trên thiết bị này và tài liệu của {appName}, rồi trả lời qua một nhà cung cấp AI.",
  "settings.assistant.emptyPublic":
    "Hãy hỏi cách {appName} hoạt động. Trợ lý đọc tài liệu và mã nguồn của {appName}, không đọc dữ liệu của bạn, rồi trả lời qua một nhà cung cấp AI.",
  "settings.assistant.suggestion.openBills": "Những đơn nào còn đang mở?",
  "settings.assistant.suggestion.latestPayments":
    "Các khoản thanh toán gần nhất của tôi là gì?",
  "settings.assistant.suggestion.today": "Hôm nay tôi thu được bao nhiêu?",
  "settings.assistant.suggestion.howSplit": "Tách đơn hoạt động thế nào?",
  "settings.assistant.suggestion.howRefund":
    "Làm sao để hoàn tiền một khoản thanh toán?",
  "settings.assistant.message.label": "Câu hỏi",
  "settings.assistant.message.placeholder": "Đặt câu hỏi…",
  "settings.assistant.send": "Gửi",
  "settings.assistant.stop": "Dừng",
  "settings.assistant.thinking": "Đang suy nghĩ…",
  "settings.assistant.lookingUp.data": "Đang xem dữ liệu của bạn…",
  "settings.assistant.lookingUp.docs": "Đang đọc tài liệu…",
  "settings.assistant.newConversation": "Cuộc trò chuyện mới",
  "settings.chat.scrollToLatest": "Đến tin nhắn mới nhất",
  "settings.assistant.stopped": "Đã dừng",
  "settings.assistant.failed": "Không trả lời được. Thử lại",
  "settings.support": "Hỗ trợ và thông tin",
  "catalog.tables.add": "Thêm bàn",
  "catalog.tables.delete": "Xóa bàn",
  "catalog.tables.delete.confirm.cancel": "Hủy",
  "catalog.tables.delete.confirm.confirm": "Xóa",
  "catalog.tables.delete.confirm.description":
    "Các đơn đã đóng vẫn lưu {name}, nhưng sẽ không thể gán cho đơn mới nữa.",
  "catalog.tables.delete.confirm.title": "Xóa {name}?",
  "catalog.tables.delete.hasOpenBills":
    "{name} vẫn còn đơn đang mở. Hãy đóng đơn hoặc chuyển sang bàn khác trước.",
  "catalog.tables.description": "Quản lý bàn và chỗ ngồi",
  "catalog.tables.empty.description":
    "Thêm các bàn trong quán để gán đơn cho chúng.",
  "catalog.tables.empty.title": "Chưa có bàn nào",
  "catalog.tables.emptySearch": "Không có bàn nào khớp.",
  "catalog.tables.form.card.description":
    "Tên và số chỗ tùy chọn hiện khi gán bàn này cho đơn.",
  "catalog.tables.form.card.title": "Chi tiết",
  "catalog.tables.form.code.description":
    "Chưa dùng — dành cho mã QR nhận diện bàn này trong tương lai.",
  "catalog.tables.form.code.label": "Mã",
  "catalog.tables.form.invalidId": "Mã bàn không hợp lệ.",
  "catalog.tables.form.name.invalid": "Nhập tên.",
  "catalog.tables.form.name.label": "Tên",
  "catalog.tables.form.name.placeholder": "vd. Bàn 5",
  "catalog.tables.form.notFound": "Bàn này không còn tồn tại.",
  "catalog.tables.form.save.create": "Thêm bàn",
  "catalog.tables.form.saved.create": "Đã thêm bàn.",
  "catalog.tables.form.seatCount.invalid": "Nhập số chỗ hợp lệ.",
  "catalog.tables.form.seatCount.label": "Số chỗ",
  "catalog.tables.form.seatCount.placeholder": "Không bắt buộc — vd. 4",
  "catalog.tables.form.title.create": "Thêm bàn",
  "catalog.tables.form.title.edit": "Sửa bàn",
  "catalog.tables.search": "Tìm bàn...",
  "catalog.tables.search.clear.aria": "Xóa tìm kiếm",
  "catalog.tables.seatCount": "{value} chỗ",
  "catalog.tables.title": "Bàn",
  "catalog.tables.areasTitle": "Bàn và khu vực",
  "catalog.tables.areasHint":
    "Bạn có thể chia bàn theo khu vực, như sảnh, sân hiên hay quầy bar, mỗi khu có sơ đồ riêng.",
  "catalog.tables.noArea": "Không thuộc khu vực",
  "catalog.tables.addToArea": "Thêm bàn vào {area}",
  "catalog.tables.more": "Tùy chọn cho {name}",
  "catalog.tables.moveUp": "Di chuyển lên",
  "catalog.tables.moveDown": "Di chuyển xuống",
  "catalog.tables.form.area.label": "Khu vực",
  "catalog.tables.form.area.none": "Không thuộc khu vực",
  "catalog.tables.form.shape.label": "Hình dạng",
  "catalog.tables.form.shape.square": "Vuông",
  "catalog.tables.form.shape.round": "Tròn",
  "catalog.tables.form.shape.rect": "Chữ nhật",
  "catalog.tables.form.place": "Đặt trên sơ đồ",
  "catalog.tables.form.place.placed": "Trên sơ đồ của {area}.",
  "catalog.tables.form.place.unplaced":
    "Chưa có trên sơ đồ. Bàn vẫn bán hàng bình thường.",
  "catalog.areas.add": "Thêm khu vực",
  "catalog.areas.plan": "Sơ đồ",
  "catalog.areas.summary.tables": "Bàn: {count}",
  "catalog.areas.summary.seats": "Chỗ: {count}",
  "catalog.areas.summary.noPlan": "Chưa có sơ đồ",
  "catalog.areas.form.title.create": "Thêm khu vực",
  "catalog.areas.form.title.edit": "Sửa khu vực",
  "catalog.areas.form.invalidId": "Mã khu vực không hợp lệ.",
  "catalog.areas.form.notFound": "Khu vực này không còn tồn tại.",
  "catalog.areas.form.card.title": "Chi tiết",
  "catalog.areas.form.name.label": "Tên",
  "catalog.areas.form.name.placeholder": "vd. Sân hiên",
  "catalog.areas.form.name.invalid": "Nhập tên.",
  "catalog.areas.form.room.title": "Phòng",
  "catalog.areas.form.room.description":
    "Căn phòng mà sơ đồ vẽ, theo từng nửa mét.",
  "catalog.areas.form.width.label": "Chiều rộng",
  "catalog.areas.form.width.decrease": "Hẹp hơn",
  "catalog.areas.form.width.increase": "Rộng hơn",
  "catalog.areas.form.depth.label": "Chiều sâu",
  "catalog.areas.form.depth.decrease": "Nông hơn",
  "catalog.areas.form.depth.increase": "Sâu hơn",
  "catalog.areas.form.save.create": "Thêm khu vực",
  "catalog.areas.plan.title": "Sơ đồ",
  "catalog.areas.plan.edit": "Sửa sơ đồ",
  "catalog.areas.stats.tables": "Bàn",
  "catalog.areas.stats.seats": "Chỗ ngồi",
  "catalog.areas.stats.room": "Phòng",
  "catalog.areas.delete": "Xóa khu vực",
  "catalog.areas.delete.description":
    "Các bàn vẫn còn, không thuộc khu vực nào, và mất vị trí trên sơ đồ.",
  "catalog.areas.delete.confirm.title": "Xóa khu vực {name}?",
  "catalog.areas.delete.confirm.description":
    "Khu vực và sơ đồ của nó sẽ bị xóa. Các bàn vẫn còn, chuyển sang nhóm bàn không thuộc khu vực và mất vị trí trên sơ đồ.",
  "catalog.areas.delete.confirm.confirm": "Xóa",
  "catalog.areas.delete.confirm.cancel": "Hủy",
  "settings.taxRates.activate": "Kích hoạt lại {name}",
  "settings.taxRates.activate.confirm.cancel": "Hủy",
  "settings.taxRates.activate.confirm.confirm": "Kích hoạt lại",
  "settings.taxRates.activate.confirm.description":
    "{name} sẽ lại có thể chọn khi gán mức thuế cho mặt hàng.",
  "settings.taxRates.activate.confirm.title": "Kích hoạt lại {name}?",
  "settings.taxRates.active.title": "Đang dùng",
  "settings.taxRates.add": "Thêm mức thuế",
  "settings.taxRates.add.title": "Thêm mức thuế",
  "settings.taxRates.archive": "Lưu trữ {name}",
  "settings.taxRates.archive.confirm.cancel": "Hủy",
  "settings.taxRates.archive.confirm.confirm": "Lưu trữ",
  "settings.taxRates.archive.confirm.description":
    "{name} sẽ bị ẩn với mặt hàng mới. Mặt hàng hiện có vẫn giữ cho đến khi thay đổi. Bạn có thể kích hoạt lại sau.",
  "settings.taxRates.archive.confirm.title": "Lưu trữ {name}?",
  "settings.taxRates.archived.title": "Đã lưu trữ",
  "settings.taxRates.default.set": "Đặt {name} làm mặc định",
  "settings.taxRates.default.unset": "Bỏ {name} khỏi mặc định",
  "settings.taxRates.description":
    "Không thể sửa hay xóa mức thuế sau khi tạo — hãy lưu trữ thay vì đổi phần trăm, và thêm mức mới nếu mức thuế thay đổi.",
  "settings.taxRates.empty": "Chưa có mức thuế nào.",
  "settings.taxRates.generalItems.description":
    "Những gì được bán từ bàn phím số ở mỗi mức thuế. Phân cách các tên bằng dấu phẩy, nhân viên chọn một tên khi tính tiền.",
  "settings.taxRates.generalItems.title": "Bán từ bàn phím số",
  "settings.taxRates.keypad.description":
    "Mức VAT của số tiền nhập trên bàn phím số, được ghi trên biên lai Qerko. Nếu không có, biên lai không ghi VAT.",
  "settings.taxRates.keypad.label": "Mức VAT của số tiền nhập tay",
  "settings.taxRates.keypad.none": "Chưa đặt",
  "settings.taxRates.name.invalid": "Nhập tên.",
  "settings.taxRates.name.label": "Tên",
  "settings.taxRates.name.placeholder": "vd. Mức tiêu chuẩn",
  "settings.taxRates.rate.description":
    "Phần trăm, vd. 21 hoặc 12.5. Không thể thay đổi sau khi lưu.",
  "settings.taxRates.rate.invalid": "Nhập phần trăm từ 0 đến 100.",
  "settings.taxRates.rate.label": "Mức (%)",
  "settings.taxRates.rename": "Đổi tên {name}",
  "settings.taxRates.rename.input": "Tên mới cho {name}",
  "settings.taxRates.title": "Mức thuế",
  "settings.theme.animations.description":
    "Khi tắt hiệu ứng, ứng dụng phản hồi nhanh hơn trên các thiết bị chậm như máy POS thanh toán thẻ.",
  "settings.theme.animations.off.description":
    "Không bao giờ dùng hiệu ứng, để phản hồi nhanh nhất",
  "settings.theme.animations.off.title": "Tắt",
  "settings.theme.animations.on.description": "Luôn dùng hiệu ứng",
  "settings.theme.animations.on.title": "Bật",
  "settings.theme.animations.system.description": "Theo cài đặt hệ điều hành",
  "settings.theme.animations.system.title": "Tự động",
  "settings.theme.animations.title": "Hiệu ứng chuyển động",
  "settings.theme.dark.description": "Luôn dùng giao diện tối",
  "settings.theme.dark.title": "Tối",
  "settings.theme.light.description": "Luôn dùng giao diện sáng",
  "settings.theme.light.title": "Sáng",
  "settings.theme.mode.description":
    "Chọn giao diện cố định hoặc theo cài đặt thiết bị.",
  "settings.theme.mode.title": "Chế độ giao diện",
  "settings.theme.system.description": "Theo cài đặt hệ điều hành",
  "settings.theme.system.title": "Tự động",
  "settings.theme.title": "Giao diện",
  "settings.tips.enabled.description":
    "Khách có thể thêm tiền tip khi thanh toán.",
  "settings.tips.enabled.label": "Bật tiền tip",
  "settings.tips.fixedAmounts.add": "Thêm số tiền cố định",
  "settings.tips.fixedAmounts.description":
    "Khách có thể chọn các số tiền {currency} này khi thanh toán đơn.",
  "settings.tips.fixedAmounts.duplicate": "Số tiền này đã có trong danh sách.",
  "settings.tips.fixedAmounts.invalid":
    "Nhập số dương có tối đa hai chữ số thập phân.",
  "settings.tips.fixedAmounts.label": "Số tiền cố định đặt sẵn",
  "settings.tips.fixedAmounts.maximum":
    "Bạn có thể thêm tối đa bốn số tiền cố định.",
  "settings.tips.fixedAmounts.placeholder": "vd. 20.00",
  "settings.tips.form.description":
    "Thiết lập các lựa chọn tiền tip nhanh hiện khi thanh toán đơn.",
  "settings.tips.form.title": "Lựa chọn tiền tip",
  "settings.tips.percentages.add": "Thêm phần trăm",
  "settings.tips.percentages.description":
    "Khách có thể chọn các phần trăm này khi thanh toán đơn.",
  "settings.tips.percentages.duplicate": "Phần trăm này đã có trong danh sách.",
  "settings.tips.percentages.invalid": "Nhập phần trăm nguyên từ 1 đến 100.",
  "settings.tips.percentages.label": "Phần trăm đặt sẵn",
  "settings.tips.percentages.maximum": "Bạn có thể thêm tối đa bốn phần trăm.",
  "settings.tips.percentages.placeholder": "vd. 15",
  "settings.tips.percentages.value": "{value}%",
  "settings.tips.preset.remove": "Xóa {value}",
  "settings.tips.preset.removeLabel": "Xóa",
  "settings.tips.removeConfirm.title": "Xóa {value}?",
  "settings.tips.removeConfirm.description":
    "Khách sẽ không còn thấy lựa chọn này khi thanh toán.",
  "settings.tips.removeConfirm.confirm": "Xóa",
  "settings.tips.removeConfirm.cancel": "Hủy",
  "settings.tips.resetConfirm.title": "Đặt lại lựa chọn tiền tip?",
  "settings.tips.resetConfirm.description":
    "Các phần trăm và số tiền cố định của bạn sẽ được thay bằng mặc định.",
  "settings.tips.resetConfirm.confirm": "Đặt lại",
  "settings.tips.resetConfirm.cancel": "Hủy",
  "settings.tips.reset": "Đặt lại mặc định",
  "settings.tips.save": "Lưu tiền tip",
  "settings.tips.saved": "Đã lưu cài đặt tiền tip.",
  "settings.tips.title": "Tiền tip",
  "settings.tips.entry.customer.description":
    "Khách tự chọn trên màn hình bạn xoay về phía họ.",
  "settings.tips.entry.staff.description": "Bạn nhập tổng số tiền khách trả.",
  "settings.tips.staff.roundUp.description":
    "Hiện {totals} phía trên bàn phím, chỉ cần chạm.",
  "settings.tips.staff.howItWorks": "Cách hoạt động",
  "settings.tips.staff.example.order": "Hóa đơn",
  "settings.tips.staff.example.said": "“Lấy tròn {amount}”",
  "settings.tips.staff.example.tip": "Tiền tip",
  "settings.tips.staff.explanation":
    "Sau khi bấm Thu, bàn phím mở với số tiền hóa đơn. Nhập số khách nói, phần chênh lệch là tiền tip.",
  "settings.tips.staff.section": "Khi nhập",
  "settings.tips.preview.title": "Khách hàng sẽ thấy",
  "settings.tips.preset.add": "Thêm",
  "settings.tips.entry.label": "Ai nhập tiền tip",
  "settings.tips.entry.customer.label": "Khách hàng",
  "settings.tips.entry.staff.label": "Nhân viên",
  "settings.tips.staff.roundUp.label": "Gợi ý số tiền làm tròn",
  "settings.tips.staff.confirm.label": "Xác nhận tiền tip cao",
  "settings.tips.staff.confirm.description":
    "Hỏi lại trước khi thu khi tiền tip vượt quá tỷ lệ này của hóa đơn, để bắt lỗi gõ như 2.000 thay vì 200.",
  "settings.tips.staff.confirm.never": "Không bao giờ",
  "settings.title": "Cài đặt",
  "settings.withdrawals.description":
    "Gửi bitcoin từ tài khoản Spark qua on-chain hoặc Lightning",
  "settings.withdrawals.title": "Rút tiền",
  "settings.taxesGroup": "Thuế và chứng từ",
  "settings.tips.nav.on": "Bật",
  "settings.tips.nav.off": "Tắt",
  "settings.paymentAccounts.nav.none": "Không có",
  "settings.taxRates.nav.description": "Mức VAT cho các mặt hàng",
  "access.action.acknowledgeExcess": "Xác nhận khoản trả thừa",
  "access.action.addDiscount": "Thêm giảm giá vào đơn",
  "access.action.moveDiscount": "Chuyển giảm giá sang đơn khác",
  "access.action.aiAccess": "Thay đổi quyền dữ liệu của AI",
  "access.action.serviceProxy": "Thay đổi proxy cho dịch vụ đã kết nối",
  "access.action.cashuMints": "Thay đổi các mint Cashu",
  "access.action.moveCashuFunds": "Chuyển tiền giữa các mint",
  "access.action.cancelPayment": "Hủy thanh toán",
  "access.action.changePin": "Đổi mã PIN",
  "access.action.confirmClosedDespiteCancellation":
    "Đánh dấu đơn đã hủy là đã đóng",
  "access.action.confirmPaidDespiteCancellation":
    "Đánh dấu khoản thanh toán đã hủy là đã trả",
  "access.action.createItem": "Tạo mặt hàng",
  "access.action.disable": "Tắt kiểm soát truy cập",
  "access.action.exportDatabase": "Xuất cơ sở dữ liệu ứng dụng",
  "access.action.revealRecoveryPhrase": "Hiện cụm từ khôi phục",
  "access.action.deletePayment": "Xóa khoản thanh toán",
  "access.action.sendLogToSupport": "Gửi nhật ký cho bộ phận hỗ trợ",
  "access.action.takeNumberingCode": "Cấp mã đánh số mới cho thiết bị này",
  "access.action.editFavorites": "Sửa các mặt hàng yêu thích",
  "access.action.editKeypadTile": "Chỉnh sửa một ô trên bàn phím số",
  "access.action.discardBill": "Hủy đơn",
  "access.action.enable": "Bật kiểm soát truy cập bằng mã PIN hiện tại",
  "access.action.finishBill": "Hoàn tất đơn không cần thanh toán",
  "access.action.markCashPaid": "Xác nhận đã nhận tiền mặt",
  "access.action.markIbanPaid": "Xác nhận chuyển khoản đã đến",
  "access.action.markCardPaid": "Xác nhận thanh toán thẻ",
  "access.action.correctToCash": "Sửa thanh toán thành tiền mặt",
  "access.action.cancelSurplusDocument": "Hủy chứng từ thừa",
  "access.action.issueCorrectiveDocument":
    "Phát hành chứng từ điều chỉnh cho khoản hoàn tiền",
  "access.action.issueDocumentHere": "Phát hành chứng từ trên thiết bị này",
  "access.action.giveDocumentRates": "Chọn mức VAT cho chứng từ",
  "access.action.giveDocumentBuyer": "Nhập người mua của chứng từ",
  "access.action.nameDocumentItems":
    "Chọn các mặt hàng mà khoản thanh toán đã trả",
  "access.action.issueWithoutBuyer": "Phát hành chứng từ không có người mua",
  "access.action.removeAccount": "Xóa tài khoản khỏi thiết bị này",
  "access.action.removeLines": "Xóa mặt hàng khỏi đơn",
  "access.action.switchAccount": "Chuyển tài khoản",
  "access.action.unblock": "Bỏ chặn thiết bị",
  "access.action.withdraw": "Rút tiền",
  "access.attempts.continue": "Tiếp tục",
  "access.attempts.title":
    "Số lần nhập sai PIN trên thiết bị này kể từ lần đúng gần nhất: {count}",
  "access.cancel": "Hủy",
  "access.changePin": "Đổi mã PIN",
  "access.description":
    "Một mã PIN của chủ khóa cài đặt và các thao tác rủi ro. Mỗi thiết bị giữ các quyền bạn cấp; mã PIN mở khóa mọi thứ khác. Cách này ngăn nhân viên và khách ở quầy — không phải là bảo vệ trước kẻ tấn công.",
  "access.device.adminWarning":
    "Với quyền Chủ, thiết bị này không cần mã PIN cho việc gì, trừ đổi mã PIN, tắt kiểm soát truy cập và bỏ chặn thiết bị.",
  "access.device.blocked": "Mã PIN bị chặn",
  "access.device.name": "Tên thiết bị",
  "access.device.permissions": "Quyền",
  "access.device.permissions.description":
    "Thiết bị này được làm gì mà không cần mã PIN. Chọn mẫu có sẵn rồi điều chỉnh.",
  "access.device.preset": "Quyền của {name}",
  "access.device.remove": "Xóa",
  "access.device.remove.confirm": "Xóa thiết bị",
  "access.device.remove.description":
    "Ngay khi kết nối lại, thiết bị sẽ bị đăng xuất khỏi tài khoản và xóa dữ liệu của tài khoản. Những thay đổi chưa được gửi đi từ thiết bị sẽ không đến được tài khoản. Các quyền của nó bị xóa.",
  "access.device.remove.title": "Xóa {name}?",
  "access.device.rename": "Đổi tên",
  "access.device.this": "Thiết bị này",
  "access.device.unblock": "Bỏ chặn",
  "access.devices.add": "Thêm thiết bị",
  "access.devices.description":
    "Các thiết bị của tài khoản này và những gì mỗi thiết bị được làm mà không cần mã PIN. Thiết bị hiện ra sau khi đã đồng bộ.",
  "access.devices.title": "Thiết bị",
  "access.list.blocked.title": "{name} đã bị khóa nhập PIN",
  "access.list.blocked.description":
    "Ai đó đã nhập sai PIN {count} lần trên thiết bị này. Thiết bị vẫn giữ các quyền của mình, chỉ là không thể nhập PIN trên đó.",
  "access.list.others": "Thiết bị khác",
  "access.list.lock.title": "Khóa bằng PIN",
  "access.list.lock.switch": "Bật khóa bằng PIN",
  "access.list.lock.on":
    "Thiết bị chỉ được làm những gì bạn cho phép. Mã PIN của chủ mở khóa phần còn lại.",
  "access.list.lock.off":
    "Đang tắt — mọi thiết bị hiện được làm mọi thứ, kể cả hoàn tiền và cài đặt.",
  "access.list.lock.changePin": "Đổi mã PIN của chủ",
  "access.list.lock.footer.on":
    "Khóa này ngăn nhân viên và khách tại quầy, không ngăn kẻ tấn công.",
  "access.list.lock.footer.off":
    "Vai trò áp dụng cả khi không bật khóa: nó cho biết thiết bị dùng để làm gì. Quyền chỉ có hiệu lực khi bật khóa.",
  "access.detail.role.title": "Thiết bị dùng để làm gì",
  "access.detail.permissions.title": "Được phép khi không có PIN",
  "access.detail.permissions.description":
    "Mã PIN của chủ mở khóa phần còn lại. Thay đổi được lưu ngay.",
  "access.detail.permissions.off":
    "Quyền chỉ có hiệu lực khi bật khóa PIN. Cho đến lúc đó, mọi thiết bị được làm mọi thứ.",
  "access.detail.group.sales": "Bán hàng",
  "access.detail.group.money": "Tiền",
  "access.detail.group.management": "Quản lý",
  "access.detail.loseAdmin.confirm": "Gỡ",
  "access.detail.loseAdmin.description":
    "Thiết bị này sẽ yêu cầu PIN cho Cài đặt → Thiết bị ngay lập tức. Chỉ PIN mới trả lại quyền Quản trị.",
  "access.detail.loseAdmin.title": "Gỡ quyền Quản trị khỏi thiết bị này?",
  "access.detail.notFound": "Thiết bị này không còn trong tài khoản.",
  "access.detail.remove": "Xóa khỏi tài khoản",
  "access.newPin.description":
    "4–8 chữ số. Đừng dùng lại mã PIN của thẻ ngân hàng hay điện thoại: mã băm của nó được lưu trên mọi thiết bị của tài khoản này và trong mọi bản xuất cơ sở dữ liệu.",
  "access.newPin.label": "Mã PIN mới",
  "access.newPin.mismatch": "Hai mã PIN không khớp.",
  "access.newPin.repeat": "Nhập lại mã PIN",
  "access.permission.activity": "Lịch sử",
  "access.permission.activity.description":
    "Lịch sử thanh toán và đơn, chi tiết thanh toán, gửi lại EET, trợ lý AI",
  "access.permission.admin": "Quản trị",
  "access.permission.admin.description":
    "Tài khoản thanh toán, tài khoản, hồ sơ, bảo mật, EET, xuất dữ liệu, console gỡ lỗi, quyền dữ liệu của AI, kiểm soát truy cập",
  "access.permission.catalog": "Danh sách hàng",
  "access.permission.catalog.description":
    "Mặt hàng, danh mục và bàn, cùng việc tạo mặt hàng từ đơn",
  "access.permission.confirm": "Xác nhận thanh toán",
  "access.permission.confirm.description":
    "Xác nhận thủ công đã nhận tiền mặt hoặc chuyển khoản",
  "access.permission.discard": "Hủy bỏ",
  "access.permission.discard.description":
    "Hủy đơn, xóa mặt hàng khỏi đơn, hủy thanh toán",
  "access.permission.refund": "Hoàn tiền",
  "access.permission.refund.description":
    "Hoàn tiền và xác nhận khoản trả thừa",
  "access.permission.sell": "Bán hàng",
  "access.permission.sell.description":
    "Trang chủ, đơn, tách đơn, thanh toán và tiền tip",
  "access.permission.settings": "Cài đặt",
  "access.permission.settings.description":
    "Thông tin cửa hàng, thuế, dãy số, tiền tip, trang chủ, trò chuyện hỗ trợ",
  "access.permission.stats": "Thống kê",
  "access.permission.stats.description":
    "Thống kê doanh số: doanh thu, phương thức thanh toán, mặt hàng bán chạy, tiền mặt dự kiến",
  "access.phrase.back": "Quay lại mã PIN",
  "access.phrase.description":
    "Cụm từ khôi phục của tài khoản mở khóa mọi thứ trên thiết bị này và gỡ chặn mã PIN.",
  "access.phrase.label": "Cụm từ khôi phục",
  "access.phrase.setNewPin": "Đặt mã PIN mới",
  "access.phrase.submit": "Mở khóa",
  "access.phrase.warning":
    "Nhập cụm từ khôi phục ở quầy có thể để lộ trước camera và người xung quanh. Nó mở toàn bộ tài khoản. Tốt hơn là bỏ chặn từ thiết bị khác trong Cài đặt → Thiết bị.",
  "access.phrase.wrong": "Đây không phải cụm từ khôi phục của tài khoản này.",
  "access.pin.blocked.description":
    "Nhập sai mã PIN quá nhiều lần. Chủ có thể bỏ chặn thiết bị này từ thiết bị khác trong Cài đặt → Thiết bị, hoặc bằng cụm từ khôi phục tại đây. Trong lúc đó thiết bị vẫn giữ các quyền riêng.",
  "access.pin.blocked.title": "Thiết bị này bị chặn nhập mã PIN",
  "access.pin.cancel": "Hủy",
  "access.pin.entered": "Số chữ số đã nhập: {count}",
  "access.pin.erase": "Xóa chữ số",
  "access.pin.forgot": "Quên mã PIN",
  "access.pin.help":
    "Không biết mã PIN? Hãy nhờ chủ nhập, hoặc cho phép {permission} trên thiết bị này.",
  "access.pin.submit": "OK",
  "access.pin.title": "Nhập mã PIN",
  "access.pin.why.action": "{action} cần mã PIN",
  "access.pin.why.route": "Màn hình này cần quyền {permission}",
  "access.pin.wrong":
    "Sai mã PIN. Số lần còn lại trước khi thiết bị bị chặn: {count}",
  "access.preset.basic": "Cơ bản",
  "access.preset.custom": "Tùy chỉnh",
  "access.preset.manager": "Quản lý",
  "access.preset.none": "Không có",
  "access.preset.owner": "Chủ",
  "access.preset.shiftLead": "Trưởng ca",
  "access.preset.staff": "Nhân viên",
  "access.role.counter": "Quầy thu ngân chính",
  "access.role.counter.description": "Máy tính hoặc máy tính bảng tại quầy",
  "access.role.waiter": "Điện thoại phục vụ",
  "access.role.waiter.description": "Điện thoại của nhân viên phục vụ tại bàn",
  "access.role.customerDisplay": "Màn hình khách hàng",
  "access.role.customerDisplay.description": "Máy tính bảng quay về phía khách",
  "access.role.owner": "Chủ",
  "access.role.owner.description": "Điện thoại của bạn, mọi thứ không cần PIN",
  "access.save": "Lưu",
  "access.status.off": "Kiểm soát truy cập đang tắt",
  "access.status.on": "Kiểm soát truy cập đang bật",
  "access.turnOff": "Tắt",
  "access.turnOn": "Bật",
  "access.webWarning":
    "Trong trình duyệt máy tính, khóa này chỉ mang tính hình thức: ai mở công cụ nhà phát triển đều vượt qua được. Nó chỉ có ý nghĩa trong ứng dụng Android, tốt nhất ở chế độ kiosk.",
  "access.wizard.back": "Quay lại",
  "access.wizard.devices.description":
    "Mỗi thiết bị được làm gì mà không cần mã PIN. Thiết bị chưa đồng bộ không có trong danh sách và bắt đầu không có quyền nào.",
  "access.wizard.devices.title": "Quyền mặc định của thiết bị",
  "access.wizard.keepPin": "Dùng mã PIN hiện tại",
  "access.wizard.next": "Tiếp",
  "access.wizard.noPin": "Hãy đặt mã PIN mới; hiện chưa có.",
  "access.wizard.pin.description":
    "Mã PIN của chủ mở khóa mọi thứ. Chỉ chủ nên biết.",
  "access.wizard.pin.title": "Mã PIN của chủ",
  "access.wizard.title": "Bật khóa bằng mã PIN",
  "access.wizard.step.devices": "Thiết bị",
  "access.wizard.pin.heading": "Chọn mã PIN của chủ",
  "access.wizard.pin.hint":
    "4–8 chữ số chỉ chủ biết. Đừng dùng mã PIN của thẻ hay điện thoại: dấu vết của nó có trên mọi thiết bị của tài khoản.",
  "access.wizard.roles.title": "Mỗi thiết bị được làm gì?",
  "access.wizard.roles.description":
    "Theo vai trò. Không có mã PIN, thiết bị chỉ được làm những gì vai trò cho phép; phần còn lại mở bằng mã PIN.",
  "access.wizard.roles.missing":
    "Thiết bị không có ở đây là chưa đồng bộ. Nó bắt đầu không có quyền nào cho đến khi bạn gán vai trò cho nó.",
  "access.wizard.role.label": "Vai trò của {name}",
  "access.wizard.turnOn": "Bật khóa",
  "access.wizard.allowsAll": "mọi thứ",
  "access.wizard.allowsNothing": "không gì cả",
  "access.changePin.description":
    "Mã PIN mới thay mã hiện tại trên mọi thiết bị của tài khoản. Trước khi lưu, bạn cần nhập mã hiện tại.",
  "access.addDevice.role.title": "Thiết bị mới sẽ được dùng thế nào?",
  "access.addDevice.role.allows":
    "Không có mã PIN, thiết bị được: {permissions}.",
  "settings.paymentAccounts.method.lightningAddress": "Địa chỉ Lightning",
  "settings.paymentAccounts.status.missingLightningAddress":
    "Chưa đặt địa chỉ Lightning",
  "settings.lightningAddress.enabled.label":
    "Nhận thanh toán vào địa chỉ Lightning",
  "settings.lightningAddress.form.title": "Ví của riêng bạn",
  "settings.lightningAddress.form.description":
    "Tiền về thẳng ví đứng sau địa chỉ. {appName} chỉ xin ví hóa đơn và theo dõi hóa đơn đã được trả chưa; không giữ khóa hay tiền.",
  "settings.lightningAddress.address.label": "Địa chỉ Lightning",
  "settings.lightningAddress.address.placeholder": "ten@wallet.com",
  "settings.lightningAddress.address.description":
    "Ví phải hỗ trợ LUD-21 verify và cung cấp bằng chứng thanh toán (preimage). Nếu không, {appName} không biết được khoản thanh toán đã được trả.",
  "settings.lightningAddress.address.required": "Nhập địa chỉ Lightning.",
  "settings.lightningAddress.address.invalid":
    "Đây không phải địa chỉ Lightning. Địa chỉ có dạng ten@wallet.com.",
  "settings.lightningAddress.submit": "Kiểm tra và lưu",
  "settings.lightningAddress.saved": "Đã lưu.",
  "settings.lightningAddress.error.verifyUnsupported":
    "Ví này không cho {appName} kiểm tra hóa đơn đã được trả chưa (LUD-21 verify). Hãy dùng ví khác.",
  "settings.lightningAddress.error.rejected":
    "Ví từ chối yêu cầu. Hãy kiểm tra địa chỉ.",
  "settings.lightningAddress.error.unreachable":
    "Không kết nối được ví. Hãy kiểm tra địa chỉ và kết nối.",
  "settings.lightningAddress.error.invalid":
    "Ví phản hồi nội dung mà {appName} không dùng được.",
  "settings.paymentAccounts.method.bitcoin": "Bitcoin",
  "settings.bitcoin.enabled.label": "Nhận Bitcoin",
  "settings.bitcoin.wallet.spark": "Spark",
  "settings.bitcoin.wallet.linky": "Ví Linky",
  "settings.salesGroup": "Bán hàng",
  "catalog.items.form.category.search": "Tìm hoặc thêm danh mục",
  "catalog.items.form.category.add": "Thêm “{name}”",
  "catalog.items.form.category.edit.aria": "Sửa danh mục {name}",
  "catalog.items.form.category.edit.name": "Tên danh mục",
  "catalog.items.form.businessActivity.label": "Mảng kinh doanh",
  "catalog.items.form.businessActivity.help":
    "Bản xuất chứng từ cho kế toán được chia theo mảng kinh doanh. Thay đổi áp dụng cho các lần bán sau.",
  "catalog.items.form.businessActivity.default": "mặc định",
  "catalog.items.form.businessActivity.defaultName": "Mảng kinh doanh chính",
  "catalog.items.form.businessActivity.search": "Tìm hoặc thêm mảng kinh doanh",
  "catalog.items.form.businessActivity.add": "Thêm “{name}”",
  "catalog.items.form.businessActivity.edit.aria": "Sửa mảng kinh doanh {name}",
  "catalog.businessActivity.form.title.edit": "Sửa mảng kinh doanh",
  "catalog.businessActivity.form.title.editDefault":
    "Sửa mảng kinh doanh mặc định",
  "catalog.businessActivity.form.name.label": "Tên mảng kinh doanh",
  "catalog.businessActivity.form.name.placeholder": "vd. Cửa hàng",
  "catalog.businessActivity.form.name.invalid": "Nhập tên.",
  "catalog.businessActivity.form.name.taken":
    "Mảng kinh doanh khác đã có tên này.",
  "catalog.businessActivity.form.notFound":
    "Mảng kinh doanh này đã bị xóa trong lúc đó.",
  "catalog.businessActivity.form.defaultNotDeletable":
    "Không thể xóa mảng kinh doanh mặc định. Các mặt hàng không thuộc mảng khác, số tiền nhập tự do từ bàn phím và tiền tip đều thuộc về nó.",
  "catalog.businessActivity.form.save": "Lưu",
  "catalog.businessActivity.form.cancel": "Hủy",
  "catalog.businessActivity.delete": "Xóa mảng kinh doanh",
  "catalog.businessActivity.delete.confirm.title":
    "Xóa mảng kinh doanh {name}?",
  "catalog.businessActivity.delete.confirm.description":
    "Sau khi xóa, các mặt hàng thuộc {name} sẽ chuyển sang mảng kinh doanh mặc định {defaultName}. Các lần bán trước vẫn giữ mảng kinh doanh của chúng trong bản xuất.",
  "catalog.businessActivity.delete.confirm.confirm": "Xóa",
  "catalog.businessActivity.delete.confirm.cancel": "Hủy",
  "catalog.categories.form.name.taken": "Danh mục khác đã có tên này.",
  "catalog.categories.form.save.edit": "Lưu",
  "catalog.categories.form.cancel": "Hủy",
  "catalog.library.suggestionsLabel": "Gợi ý từ thư viện sản phẩm",
  "catalog.library.linked": "Từ thư viện: {name}",
  "catalog.library.unlink": "Bỏ liên kết với thư viện",
  "catalog.library.inCatalog": "Đã có trong danh mục",
  "catalog.editor.more": "Thêm tùy chọn",
  "catalog.editor.addDiscount": "Thêm giảm giá",
  "catalog.editor.addDiscount.description": "Món có giá âm",
  "catalog.editor.addFull": "Món với đầy đủ thông tin",
  "catalog.editor.addFull.description": "Mã vạch, SKU, mô tả, tên nội bộ",
  "catalog.editor.column.name": "Tên",
  "catalog.editor.column.price": "Giá",
  "catalog.editor.column.vat": "VAT",
  "catalog.editor.row.vat": "VAT {rate} %",
  "catalog.editor.row.noVat": "—",
  "catalog.editor.row.open": "Mở mặt hàng {name}",
  "catalog.editor.row.name": "Tên của {name}",
  "catalog.editor.row.price": "Giá của {name}",
  "catalog.editor.row.vatLabel": "VAT của {name}",
  "catalog.editor.vat.none": "Không VAT",
  "catalog.editor.vat.rate": "{rate} %",
  "catalog.editor.added": "Đã thêm",
  "catalog.editor.section.count": "{count} món",
  "catalog.editor.section.name": "Tên danh mục {name}",
  "catalog.editor.section.rename": "Đổi tên",
  "catalog.editor.section.rename.aria": "Đổi tên danh mục {name}",
  "catalog.editor.section.more": "Tùy chọn danh mục {name}",
  "catalog.editor.section.moveUp": "Di chuyển lên",
  "catalog.editor.section.moveDown": "Di chuyển xuống",
  "catalog.editor.newItem.name": "Món mới trong {category}",
  "catalog.editor.newItem.name.placeholder": "Món mới",
  "catalog.editor.newItem.price": "Giá của món mới trong {category}",
  "catalog.editor.newItem.vat": "VAT của món mới trong {category}",
  "catalog.editor.newItem.hint":
    "Gợi ý sẽ điền tên, hình ảnh và VAT. Nếu không chọn, Enter sẽ chuyển bạn đến ô giá.",
  "catalog.editor.newItem.duplicate":
    "{name} đã có trong danh mục này. Món sẽ được thêm một lần nữa.",
  "catalog.editor.newItem.discount": "Thêm giảm giá qua ⋯ › Thêm giảm giá.",
  "catalog.editor.newCategory": "Danh mục mới",
  "catalog.editor.newCategory.placeholder": "Danh mục mới, ví dụ Cà phê",
  "catalog.editor.empty.title": "Danh mục của riêng bạn",
  "catalog.editor.empty.description":
    "Nhập tên và nhấn Enter. Sau đó nhập ngay các món dưới danh mục: tên, giá, VAT.",
  "catalog.editor.empty.hint":
    "Thêm giảm giá hoặc món có mã vạch qua ⋯ ở trên cùng.",
  "catalog.editor.empty.heading": "Chưa có món nào",
  "catalog.editor.empty.intro":
    "Bắt đầu với thực đơn có sẵn, hoặc tự nhập danh mục và món của bạn.",
  "catalog.editor.empty.or": "hoặc",
  "catalog.starterPack.priceLabel": "Giá của {name}",
  "catalog.starterPack.pricePlaceholder": "Giá",
  "catalog.starterPack.unreadablePrice":
    "Không đọc được giá đã đánh dấu. Hãy sửa lại hoặc xóa để bỏ qua sản phẩm đó.",
  "catalog.starterPack.pricingFailed":
    "Mặt hàng giá 0 cần có mức VAT, và một mặt hàng của bạn chưa có. Hãy nhập giá khác hoặc xóa giá để bỏ qua sản phẩm đó.",
  "catalog.starterPack.withoutTaxRate":
    "Khi bật chứng từ thuế, mọi mặt hàng đều cần mức VAT, và một sản phẩm ở đây chưa có. Hãy thêm mức VAT đó trong Cài đặt hoặc xóa giá để bỏ qua sản phẩm.",
  "catalog.starterPack.title": "Gói khởi đầu",
  "catalog.starterPack.description":
    "Nhập giá cho các sản phẩm bạn bán. Chỉ sản phẩm có giá mới được thêm, kèm tên, hình ảnh và VAT từ thư viện.",
  "catalog.starterPack.hint":
    "Sản phẩm không có giá sẽ được bỏ qua. Enter chuyển sang ô giá trống tiếp theo.",
  "catalog.starterPack.add": "Thêm món ({count})",
  "catalog.starterPack.cancel": "Hủy",
  "catalog.editor.empty.packs.title": "Bắt đầu với thực đơn có sẵn",
  "catalog.editor.empty.packs.description":
    "Sản phẩm từ thư viện có sẵn tên, hình ảnh và VAT. Bạn chỉ cần nhập giá.",
  "catalog.library.title": "Thư viện sản phẩm",
  "catalog.library.hint":
    "Sản phẩm bạn chọn sẽ vào danh mục của nó, hoặc vào mục bạn đang nhập dở một món. Bạn nhập giá trong trình chỉnh sửa.",
  "catalog.library.hint.typing":
    "Sản phẩm bạn chọn bây giờ sẽ vào mục {section}, nơi bạn đang nhập dở một món. Bạn nhập giá trong trình chỉnh sửa.",
  "catalog.library.packs": "Các gói khởi đầu",
  "catalog.library.search": "Tìm trong thư viện",
  "catalog.library.search.clear": "Xóa tìm kiếm trong thư viện",
  "catalog.library.empty": "Không có sản phẩm phù hợp.",
  "catalog.library.addCategory": "Thêm cả danh mục",
  "catalog.library.addCategory.label": "Thêm cả danh mục {name}",
  "catalog.library.add": "Thêm {name} vào {section}",
  "catalog.library.addTo": "vào {section}",
  "catalog.library.pending": "Chờ nhập giá",
  "catalog.library.pendingCount": "Đang chờ nhập giá: {count}",
  "catalog.library.discard": "Bỏ",
  "catalog.editor.related.title": "Thêm cả:",
  "catalog.editor.related.dismiss": "Ẩn gợi ý",
  "catalog.editor.pending.drop": "Bỏ {name}",
  "catalog.editor.pending.hint":
    "Enter lưu và chuyển sang giá còn thiếu tiếp theo · Tab: giá → VAT · Esc bỏ",
  "catalog.editor.section.new": "Mới",
  "catalog.editor.leave.title": "Bỏ các món đang dở?",
  "catalog.editor.leave.description":
    "Những món này chưa có giá hợp lệ nên chưa được lưu: {names}. Nếu bạn rời đi, chúng sẽ không có trong danh mục.",
  "catalog.editor.leave.stay": "Ở lại",
  "catalog.editor.leave.discard": "Bỏ và rời đi",
  "settings.paymentAccounts.status.nativeOnly": "Chỉ có trong ứng dụng gốc",
  "settings.cashuAccount.balance.switchUnit": "Đổi đơn vị",
  "settings.fiat.czk.symbol": "Kč",
  "settings.fiat.eur.symbol": "€",
  "settings.fiat.usd.symbol": "$",
  "settings.profile.vatPayer": "Người nộp VAT",
  "settings.bitcoin.mainMethod": "Phương thức chính",
  "settings.cashuAccount.qr.title": "Mã QR thanh toán",
  "settings.cashuAccount.qr.both": "Cả hai",
  "settings.cashuAccount.qr.cashu": "Cashu",
  "settings.cashuAccount.qr.lightning": "Lightning",
  "accountShare.title": "Yêu cầu tài khoản",
  "accountShare.caller": "{caller} yêu cầu tài khoản này",
  "accountShare.claimed": "Ứng dụng tự gọi là “{claimed}”.",
  "accountShare.mismatch.title": "Tên không khớp",
  "accountShare.mismatch.description":
    "Android cho biết đây là {caller}, nhưng yêu cầu tự nhận đến từ “{claimed}”. Chỉ chấp thuận yêu cầu do chính bạn bắt đầu, trong ứng dụng bạn tin tưởng.",
  "accountShare.code.instructions": "Hãy kiểm tra {caller} hiện cùng một mã:",
  "accountShare.account": "Tài khoản chia sẻ: {name}",
  "accountShare.warning.title": "Toàn quyền truy cập tài khoản",
  "accountShare.warning.description":
    "Khi chấp thuận, bạn cho ứng dụng này toàn quyền truy cập tài khoản và tiền trong đó. Bộ phận hỗ trợ {appName} không bao giờ yêu cầu bạn việc này.",
  "accountShare.validFor": "Còn hiệu lực {time}",
  "accountShare.approve": "Chấp thuận",
  "accountShare.reject": "Từ chối",
  "accountShare.expired":
    "Yêu cầu đã hết hạn hoặc bị thay bằng yêu cầu khác. Hãy bắt đầu lại trong ứng dụng đã yêu cầu.",
  "accountShare.none": "Không có yêu cầu tài khoản nào cần trả lời.",
  "settings.cardClosure.title": "Chốt sổ máy POS",
  "settings.cardClosure.action": "Chốt sổ",
  "access.action.closeCardBatch": "Chốt sổ máy POS",
  "access.action.exportForAccountant": "Xuất dữ liệu cho kế toán",
  "access.action.exportSales": "Xuất đơn bán",
  "settings.cardClosure.confirm.title": "Chốt sổ máy POS?",
  "settings.cardClosure.confirm.description":
    "Các khoản thanh toán thẻ kể từ lần chốt trước sẽ được gửi đi quyết toán.",
  "settings.cardClosure.confirm.cancel": "Hủy",
  "settings.cardClosure.thisTerminal.title": "Máy POS này",
  "settings.cardClosure.thisTerminal.description":
    "Chốt sổ sẽ gửi các khoản thanh toán thẻ nhận trên máy POS này đi quyết toán. Hãy chốt mỗi ngày sau khi hết ca.",
  "settings.cardClosure.thisTerminal.last": "Lần chốt gần nhất",
  "settings.cardClosure.thisTerminal.never": "Chưa chốt lần nào",
  "settings.cardClosure.result.title": "Tóm tắt",
  "settings.cardClosure.result.payments": "Thanh toán (gồm tiền tip)",
  "settings.cardClosure.result.refunds": "Thanh toán đã hoàn",
  "settings.cardClosure.result.adjustments": "Điều chỉnh thanh toán",
  "settings.cardClosure.result.countAndAmount": "{count}× · {amount}",
  "settings.cardClosure.result.batch": "Số lô",
  "settings.cardClosure.result.shift": "Số ca",
  "settings.cardClosure.result.terminalTime": "Giờ trên máy POS",
  "settings.cardClosure.result.batchAndShift": "Lô {batch}, ca {shift}",
  "settings.cardClosure.terminals.title": "Tất cả máy POS",
  "settings.cardClosure.terminals.description":
    "Chỉ có thể chốt sổ ngay trên chính máy POS.",
  "settings.cardClosure.terminals.notClosedToday": "Hôm nay chưa chốt",
  "settings.cardClosure.terminals.closedToday": "Hôm nay đã chốt",
  "settings.cardClosure.terminals.thisDevice": "Thiết bị này",
  "settings.cardClosure.terminals.unknownDevice": "Thiết bị không xác định",
  "settings.cardClosure.terminals.empty": "Chưa có lần chốt sổ nào.",
  "settings.cardClosure.detail.title": "Chi tiết chốt sổ",
  "settings.cardClosure.detail.notFound": "Không tìm thấy lần chốt sổ.",
  "settings.cardClosure.result.device": "Máy POS",
  "settings.cardClosure.history.title": "Lịch sử chốt sổ",
  "settings.cardClosure.history.empty": "Chưa có lần chốt sổ nào",
  "settings.cardClosure.error.failed":
    "Chốt sổ không thành công. Hãy thử lại hoặc kiểm tra trong ứng dụng SwitchioPay.",
  "settings.cardClosure.error.busy":
    "Máy POS đang xử lý thao tác khác. Hãy hoàn tất rồi thử lại.",
  "settings.cardClosure.error.demo":
    "Không thể chốt sổ máy POS thật trong tài khoản demo.",
  "settings.cardClosure.error.unavailable":
    "Ứng dụng SwitchioPay không có trên thiết bị này.",
  "settings.cardClosure.error.accountMissing": "Thanh toán thẻ chưa được bật.",
  "settings.cardClosure.error.unknown":
    "Chúng tôi không biết việc chốt sổ có thành công không. Hãy kiểm tra trong ứng dụng SwitchioPay.",
  "settings.cardClosure.restored.closed": "Đã chốt sổ máy POS.",
  "settings.cardClosure.restored.unanswered":
    "Lần chốt sổ máy POS không nhận được phản hồi từ SwitchioPay. Hãy kiểm tra trong ứng dụng SwitchioPay xem lô đã được chốt chưa.",
  "settings.cardClosure.restored.unresolved":
    "Không đọc được kết quả chốt sổ. Hãy kiểm tra trong ứng dụng SwitchioPay.",
  "settings.cardSwitchioAccount.closureLink": "Chốt sổ máy POS",
  "devices.title": "Thiết bị",
  "devices.nav.description":
    "Các thiết bị của tài khoản này và những gì mỗi thiết bị được làm mà không cần mã PIN",
  "devices.removedHere":
    "Thiết bị này đã bị xóa khỏi {name}. Dữ liệu của tài khoản đang được xóa khỏi thiết bị.",
  "access.action.removeDevice": "Xóa thiết bị",
  "settings.backup.title": "Sao lưu",
  "settings.backup.description": "Cụm từ khôi phục của tài khoản này",
  "settings.backup.lead":
    "20 từ này đưa tài khoản trở lại trên điện thoại mới. Ai có chúng cũng mở được tài khoản. Nếu bạn làm mất, ngay cả chúng tôi cũng không khôi phục được.",
  "settings.backup.show": "Hiện các từ",
  "settings.backup.hide": "Ẩn các từ",
  "settings.backup.save": "Lưu vào trình quản lý mật khẩu",
  "settings.backup.save.hint": "Các từ không hiện ra khi lưu.",
  "settings.backup.save.again": "Lưu lại vào trình quản lý mật khẩu",
  "settings.backup.copy": "Sao chép cho trình quản lý mật khẩu",
  "settings.backup.copy.hint":
    "Trình duyệt không tự lưu được các từ. Hãy dán vào trình quản lý mật khẩu như một mật khẩu.",
  "settings.backup.written": "Tôi đã viết ra",
  "settings.backup.done": "Đã sao lưu {date}",
  "settings.backup.missing": "Chưa có",
  "settings.backup.noManager.title":
    "Không thể lưu vào trình quản lý mật khẩu tại đây",
  "settings.backup.noManager.description":
    "Hãy viết các từ ra giấy, hoặc sao lưu tài khoản từ thiết bị khác đang mở tài khoản này.",
  "settings.backup.confirmSaved.title": "Các từ đã được lưu chưa?",
  "settings.backup.confirmSaved.description":
    "Trình duyệt không báo lại cho ứng dụng, bạn hãy tự xác nhận.",
  "settings.backup.confirmSaved.yes": "Rồi, đã lưu",
  "settings.backup.confirmSaved.no": "Chưa",
  "settings.backup.check.title": "Từ số {number} là từ nào?",
  "settings.backup.check.step": "{step}/{total}",
  "settings.backup.check.description": "Hãy xem bản bạn đã viết.",
  "settings.backup.check.wrong": "Từ này không khớp. Hãy kiểm tra bản viết.",
  "settings.backup.check.back": "Quay lại các từ",
  "settings.backends.title": "Máy chủ đồng bộ",
  "settings.backends.description": "Các máy chủ mà tài khoản này đồng bộ qua",
  "settings.accounts.add.description":
    "Mở cửa hàng mới hoặc mở tài khoản bạn đã có",
  "settings.accounts.remove.confirm.otherDevices":
    "Thiết bị này sẽ quên tài khoản và xóa dữ liệu của nó. Những thay đổi chưa được gửi đi sẽ không bao giờ được gửi. Tài khoản vẫn còn trên các thiết bị khác.",
  "settings.accounts.remove.backupFirst.title":
    "Hãy sao lưu cụm từ khôi phục trước",
  "settings.accounts.remove.backupFirst.description":
    "{name} không có trên thiết bị nào khác và cụm từ khôi phục chưa được sao lưu. Nếu xóa bây giờ, tài khoản sẽ mất vĩnh viễn.",
  "settings.accounts.remove.backupFirst.confirm": "Sao lưu",
  "settings.features.title": "Tính năng thử nghiệm",
  "settings.features.description": "Dùng thử các tính năng chưa hoàn thiện.",
  "settings.features.website": "Trang web",
  "settings.features.websiteDescription":
    "Trang công khai cho doanh nghiệp của bạn. Hiện thẻ Trang web trong menu và giữ trang luôn cập nhật.",
  "settings.features.openingHours": "Giờ mở cửa",
  "settings.features.openingHoursDescription":
    "Thiết lập giờ mở cửa cho doanh nghiệp của bạn, gồm các mùa, ngày ngoại lệ và ngày lễ.",
  "settings.openingHours.title": "Giờ mở cửa",
  "settings.openingHours.save": "Lưu",
  "settings.openingHours.delete": "Xóa",
  "settings.openingHours.cancel": "Hủy",
  "settings.openingHours.closed": "Đóng cửa",
  "settings.openingHours.opens": "Mở cửa lúc",
  "settings.openingHours.closes": "Đóng cửa lúc",
  "settings.openingHours.addInterval": "Thêm khung giờ",
  "settings.openingHours.removeInterval": "Xóa khung giờ này",
  "settings.openingHours.midnight":
    "Giờ đóng cửa 00:00 nghĩa là mở cửa đến nửa đêm.",
  "settings.openingHours.interval.missingTime": "Hãy chọn cả hai giờ.",
  "settings.openingHours.interval.closesBeforeOpens":
    "Giờ đóng cửa phải sau giờ mở cửa.",
  "settings.openingHours.interval.overlap": "Các khung giờ bị chồng lên nhau.",
  "settings.openingHours.from": "Từ",
  "settings.openingHours.to": "Đến",
  "settings.openingHours.rangeBackwards":
    "Ngày kết thúc không được trước ngày bắt đầu.",
  "settings.openingHours.tooLong": "Tối đa 255 ký tự.",
  "settings.openingHours.week.title": "Tuần",
  "settings.openingHours.week.description":
    "Giờ mở cửa thường ngày của bạn, theo từng ngày.",
  "settings.openingHours.holidays.title": "Ngày lễ",
  "settings.openingHours.holidays.description":
    "Đóng cửa vào các ngày lễ của quốc gia đã chọn, trừ khi có ngày ngoại lệ quy định khác.",
  "settings.openingHours.holidays.none": "Không đóng cửa",
  "settings.openingHours.seasons.title": "Mùa",
  "settings.openingHours.seasons.description":
    "Một tuần khác giữa hai ngày, chẳng hạn giờ mở cửa mùa hè.",
  "settings.openingHours.seasons.add": "Thêm mùa",
  "settings.openingHours.season.new": "Mùa mới",
  "settings.openingHours.season.edit": "Mùa",
  "settings.openingHours.season.unnamed": "Mùa",
  "settings.openingHours.season.notFound": "Mùa này không còn tồn tại.",
  "settings.openingHours.season.name": "Tên",
  "settings.openingHours.season.namePlaceholder": "Mùa hè",
  "settings.openingHours.season.nameDescription":
    "Không bắt buộc. Công khai: có thể hiển thị trên trang công khai của doanh nghiệp bạn.",
  "settings.openingHours.season.delete": "Xóa mùa",
  "settings.openingHours.season.delete.title": "Xóa mùa này?",
  "settings.openingHours.season.delete.description":
    "Các ngày của mùa này sẽ trở lại theo tuần thường ngày.",
  "settings.openingHours.exceptions.title": "Ngày ngoại lệ",
  "settings.openingHours.exceptions.description":
    "Đóng cửa hoặc giờ khác vào những ngày cụ thể, chẳng hạn kỳ nghỉ hoặc kiểm kê.",
  "settings.openingHours.exceptions.add": "Thêm ngày ngoại lệ",
  "settings.openingHours.exception.new": "Ngày ngoại lệ mới",
  "settings.openingHours.exception.edit": "Ngày ngoại lệ",
  "settings.openingHours.exception.notFound":
    "Ngày ngoại lệ này không còn tồn tại.",
  "settings.openingHours.exception.mode": "Giờ mở cửa vào những ngày này",
  "settings.openingHours.exception.otherHours": "Giờ khác",
  "settings.openingHours.exception.note": "Ghi chú",
  "settings.openingHours.exception.notePlaceholder": "Kiểm kê",
  "settings.openingHours.exception.noteDescription":
    "Không bắt buộc. Công khai: có thể hiển thị trên trang công khai của doanh nghiệp bạn.",
  "settings.openingHours.exception.delete": "Xóa ngày ngoại lệ",
  "settings.openingHours.exception.delete.title": "Xóa ngày ngoại lệ này?",
  "settings.openingHours.exception.delete.description":
    "Những ngày này sẽ lại theo giờ mở cửa còn lại của bạn.",
  "settings.openingHours.nextDays.title": "14 ngày tới",
  "settings.openingHours.nextDays.description":
    "Giờ mở cửa của bạn diễn ra thế nào, theo từng ngày.",
  "settings.openingHours.source.exception": "Ngày ngoại lệ",
  "settings.openingHours.source.exceptionNote": "Ngày ngoại lệ: {note}",
  "settings.openingHours.source.holiday": "Ngày lễ",
  "settings.features.offers": "Thực đơn",
  "settings.features.offersDescription":
    "Soạn những món bạn phục vụ và hiển thị trên trang web. Thêm thẻ Thực đơn vào menu.",
  "settings.features.reservations": "Đặt bàn",
  "settings.features.reservationsDescription":
    "Lưu các lượt đặt bàn nhân viên nhận qua điện thoại hoặc trực tiếp, trên mọi thiết bị của tài khoản. Thêm thẻ Đặt bàn vào menu.",
  "settings.features.businessActivities": "Mảng kinh doanh",
  "settings.features.businessActivitiesDescription":
    "Có thể gán mảng kinh doanh cho mặt hàng, và bản xuất chứng từ cho kế toán sẽ được chia theo đó.",
  "settings.website.title": "Trang web",
  "settings.website.empty.title": "Chưa kết nối trang web nào",
  "settings.website.empty.description":
    "Hãy xin liên kết ghép nối cho trang web của bạn, rồi kết nối tại đây.",
  "settings.website.connect": "Kết nối trang web",
  "settings.website.connect.description":
    "Dán liên kết ghép nối bạn nhận được cho trang web. Liên kết chỉ dùng được một lần.",
  "settings.website.connect.link": "Liên kết ghép nối",
  "settings.website.connect.submit": "Kết nối",
  "settings.website.connect.error.invalid":
    "Đây không phải liên kết ghép nối. Hãy sao chép toàn bộ liên kết và thử lại.",
  "settings.website.connect.error.foreignSite":
    "Liên kết này dẫn đến một trang web mà {appName} không thể kết nối.",
  "settings.website.connect.error.missingCode":
    "Liên kết thiếu mã ghép nối. Hãy sao chép toàn bộ liên kết, kể cả phần sau dấu #.",
  "settings.website.connect.error.refused":
    "Liên kết ghép nối này đã hết hạn hoặc đã được dùng. Hãy xin liên kết mới.",
  "settings.website.connect.error.unreachable":
    "Không thể kết nối tới trang web. Hãy kiểm tra kết nối mạng và thử lại.",
  "settings.website.cancel": "Hủy",
  "settings.website.notFound": "Trang web này không còn được kết nối.",
  "settings.website.status.live": "Đã cập nhật",
  "settings.website.status.live.description":
    "Khách truy cập thấy những thay đổi mới nhất của bạn.",
  "settings.website.status.hidden": "Chưa công khai",
  "settings.website.status.hidden.description":
    "Chưa công khai: khách truy cập không thấy gì ở địa chỉ này.",
  "settings.website.status.waiting": "Đang chờ đăng",
  "settings.website.status.waiting.description":
    "Những thay đổi mới nhất chưa đến trang web. Chúng sẽ được gửi ngay khi thiết bị có mạng.",
  "settings.website.status.disconnected": "Đã ngắt kết nối",
  "settings.website.status.disconnected.description":
    "Trang web không còn chấp nhận kết nối này. Hãy xin liên kết ghép nối mới và kết nối lại.",
  "settings.website.status.blocked": "Đã bị gỡ",
  "settings.website.status.blocked.description":
    "Trang web đã bị gỡ xuống. Hãy liên hệ bộ phận hỗ trợ để khôi phục.",
  "settings.website.status.unreachable": "Không truy cập được",
  "settings.website.status.unreachable.description":
    "Không thể kết nối tới trang web. Thay đổi của bạn được giữ lại và sẽ gửi khi trang web phản hồi.",
  "settings.website.open": "Mở trang web",
  "settings.website.skipped":
    "Một số trường của trang web này cần phiên bản {appName} mới hơn. Hãy cập nhật để điền chúng.",
  "settings.website.unreadable":
    "Trang web này cần phiên bản {appName} mới hơn. Hãy cập nhật để chỉnh sửa.",
  "settings.website.required": "Vui lòng điền trường này.",
  "settings.website.invalid": "Hãy kiểm tra giá trị này.",
  "settings.website.offer.none": "Không có",
  "settings.website.offer.off":
    "Thực đơn đang tắt: hãy bật trong Tính năng thử nghiệm để chỉnh sửa.",
  "settings.website.openingHours.edit": "Sửa giờ mở cửa",
  "settings.website.openingHours.off":
    "Giờ mở cửa đang tắt: hãy bật trong Tính năng thử nghiệm để hiển thị ở đây.",
  "settings.website.published.label": "Công khai",
  "settings.website.published.description":
    "Khi tắt, trang web không hiển thị gì cho khách truy cập.",
  "settings.website.save": "Lưu",
  "settings.website.disconnect": "Ngắt kết nối",
  "settings.website.disconnect.title": "Ngắt kết nối {name}?",
  "settings.website.disconnect.description":
    "Trang web vẫn hiển thị nội dung nhận được lần cuối. Để gỡ xuống, hãy tắt Công khai và lưu trước khi ngắt kết nối.",
  "offers.title": "Thực đơn",
  "offers.new": "Thực đơn mới",
  "offers.name.label": "Tên",
  "offers.name.placeholder": "Thực đơn trưa",
  "offers.name.invalid": "Nhập tên, tối đa 255 ký tự.",
  "offers.cancel": "Hủy",
  "offers.empty.title": "Chưa có thực đơn",
  "offers.empty.description":
    "Soạn thực đơn từ các mặt hàng của bạn và đăng lên trang web.",
  "offers.status.draft": "Bản nháp",
  "offers.status.published": "Công khai",
  "offers.status.live": "Đang hiển thị trên web",
  "offers.status.scheduled": "Đã lên lịch từ {date}",
  "offers.status.ended": "Đã kết thúc",
  "offers.notFound": "Thực đơn này không còn tồn tại.",
  "offers.link.copy": "Sao chép liên kết",
  "offers.link.copied": "Đã sao chép liên kết.",
  "offers.link.copyFailed": "Không thể sao chép liên kết.",
  "offers.link.open": "Mở trên trang web",
  "offers.link.copySite": "Sao chép liên kết tới {site}",
  "offers.link.openSite": "Mở {site}",
  "offers.moveUp": "Di chuyển lên",
  "offers.moveDown": "Di chuyển xuống",
  "offers.section.add": "Thêm mục",
  "offers.section.name.label": "Tên mục",
  "offers.section.delete": "Xóa mục",
  "offers.section.delete.confirm.title": "Xóa {name}?",
  "offers.section.delete.confirm.description":
    "Mục này sẽ bị xóa cùng tất cả các mặt hàng.",
  "offers.section.empty": "Chưa có món nào. Nhập món đầu tiên bên dưới.",
  "offers.sections.empty":
    "Thêm một mục, như Súp hoặc Món chính, rồi nhập các món của mục đó.",
  "offers.items.add": "Thêm từ danh sách mặt hàng",
  "offers.picker.search": "Tìm mặt hàng",
  "offers.picker.search.clear": "Xóa tìm kiếm",
  "offers.picker.add": "Thêm {name}",
  "offers.picker.added": "Đã thêm {name}",
  "offers.picker.empty": "Không có mặt hàng phù hợp.",
  "offers.picker.noItems": "Danh mục chưa có mặt hàng nào.",
  "offers.done": "Xong",
  "offers.line.title": "Mặt hàng",
  "offers.line.description.label": "Mô tả",
  "offers.line.description.placeholder": "Ăn kèm bánh mì",
  "offers.line.description.invalid": "Tối đa 255 ký tự.",
  "offers.line.price.label": "Giá",
  "offers.line.availability.label": "Tình trạng",
  "offers.line.availability.description":
    "Món hết được gạch ngang, món ẩn không hiển thị trên trang web.",
  "offers.line.available": "Còn món",
  "offers.line.soldOut": "Hết món",
  "offers.line.hidden": "Ẩn",
  "offers.line.delete": "Xóa khỏi thực đơn",
  "offers.line.delete.confirm.title": "Xóa {name}?",
  "offers.line.delete.confirm.description": "Mặt hàng vẫn còn trong danh mục.",
  "offers.line.delete.confirm.confirm": "Xóa",
  "offers.duplicate": "Nhân bản",
  "offers.copyName": "{name} (bản sao)",
  "offers.delete": "Xóa thực đơn",
  "offers.delete.confirm.title": "Xóa {name}?",
  "offers.delete.confirm.description": "Thực đơn cũng sẽ bị gỡ khỏi trang web.",
  "offers.delete.confirm.confirm": "Xóa",
  "offers.publish": "Đăng lên web",
  "offers.unpublish": "Gỡ khỏi web",
  "offers.repeatOn": "Lặp lại vào {date}",
  "offers.more": "Thêm thao tác",
  "offers.validity.current": "Hiệu lực: {validity}",
  "offers.validity.none": "Không giới hạn",
  "offers.validity.today": "Hôm nay",
  "offers.validity.tomorrow": "Ngày mai",
  "offers.validity.thisWeek": "Tuần này",
  "offers.validity.custom": "Tùy chỉnh",
  "offers.newLine.name.label": "Món mới",
  "offers.newLine.name.placeholder": "Tên món…",
  "offers.newLine.price.label": "Giá của món mới",
  "offers.newLine.suggestions": "Mặt hàng phù hợp",
  "offers.newLine.suggestion": "Thêm {name} từ danh sách mặt hàng",
  "offers.newLine.suggestion.added":
    "Thêm lại {name} từ danh sách mặt hàng, món này đã có trong thực đơn",
  "offers.section.new.placeholder": "Tên mục mới…",
  "offers.section.target": "Thêm vào đây",
  "offers.sections.emptyWithCatalog":
    "Đặt tên cho một mục bên dưới rồi nhập các món, hoặc chọn một danh mục hay mặt hàng bên cạnh.",
  "offers.catalog.title": "Mặt hàng",
  "offers.catalog.other": "Khác",
  "offers.catalog.addCategory": "Thêm cả danh mục",
  "offers.catalog.addCategory.label": "Thêm cả danh mục {name}",
  "offers.catalog.byCategory":
    "Mặt hàng được thêm vào mục mang tên danh mục của nó. Chọn Thêm vào đây ở một mục để thêm vào mục đó.",
  "offers.catalog.target": "Đang thêm vào {name}.",
  "offers.catalog.byCategory.action": "Thêm theo danh mục",
  "offers.line.open": "Mở {name}",
  "offers.validity.title": "Thời gian hiệu lực",
  "offers.validity.description":
    "Thực đơn chỉ hiển thị trên trang web của bạn trong khoảng thời gian này. Nếu không đặt, thực đơn hiển thị suốt thời gian được đăng.",
  "offers.validity.from": "Có hiệu lực từ",
  "offers.validity.from.date": "Ngày bắt đầu",
  "offers.validity.from.time": "Giờ bắt đầu",
  "offers.validity.from.clear": "Xóa thời điểm bắt đầu",
  "offers.validity.to": "Có hiệu lực đến",
  "offers.validity.to.date": "Ngày kết thúc",
  "offers.validity.to.time": "Giờ kết thúc",
  "offers.validity.to.clear": "Xóa thời điểm kết thúc",
  "offers.validity.dateMissing": "Hãy chọn cả ngày.",
  "offers.validity.backwards":
    "Thời điểm kết thúc không được trước thời điểm bắt đầu.",
  "offers.validity.since": "Từ {date}",
  "offers.validity.until": "Đến {date}",
  "offers.defaultName": "Thực đơn {date}",
  "offers.dailyName": "Thực đơn trong ngày {date}",
  "offers.group.live": "Đang trên trang web",
  "offers.group.scheduled": "Đã lên lịch",
  "offers.group.draft": "Bản nháp",
  "offers.group.past": "Đã qua ({count})",
  "offers.newMenu.empty.title": "Trống",
  "offers.newMenu.empty.description": "Tự thêm mục và mặt hàng.",
  "offers.newMenu.today.title": "Thực đơn hôm nay",
  "offers.newMenu.today.description": "Chỉ áp dụng hôm nay.",
  "offers.newMenu.catalog.title": "Từ danh mục",
  "offers.newMenu.catalog.description":
    "Mỗi nhóm danh mục thành một mục, kèm mọi mặt hàng của nhóm.",
  "offers.newMenu.catalog.noItems": "Danh mục chưa có mặt hàng nào.",
  "settings.receiptPrinter.title": "Máy in",
  "settings.receiptPrinter.nav.none": "Không có",
  "settings.receiptPrinter.printer.title": "Máy in hóa đơn",
  "settings.receiptPrinter.printer.description":
    "Máy in Bluetooth đã ghép nối với điện thoại này. Lựa chọn chỉ áp dụng cho thiết bị này.",
  "settings.receiptPrinter.printer.descriptionBuiltIn":
    "Máy POS này in bằng máy in của chính nó, hoặc bằng máy in Bluetooth đã ghép nối với nó. Lựa chọn chỉ áp dụng cho thiết bị này.",
  "settings.receiptPrinter.empty":
    "Chưa có máy in nào ghép nối với điện thoại này. Hãy ghép nối trong cài đặt Bluetooth của Android bằng mã PIN trong hướng dẫn của máy in, thường là 0000.",
  "settings.receiptPrinter.openBluetoothSettings": "Mở cài đặt Bluetooth",
  "settings.receiptPrinter.showAll": "Hiện mọi thiết bị đã ghép nối",
  "settings.receiptPrinter.notPrinter": "Không phải máy in",
  "settings.receiptPrinter.builtIn": "Máy in của máy POS",
  "settings.receiptPrinter.builtIn.description": "Tích hợp trong máy POS này",
  "settings.receiptPrinter.otherPrinter": "Máy in khác",
  "settings.receiptPrinter.remove": "Gỡ máy in",
  "settings.receiptPrinter.choosePrinter": "Chọn máy in",
  "settings.receiptPrinter.browserPrinter": "Máy in đã chọn trong trình duyệt",
  "settings.receiptPrinter.connectAnotherWay": "Kết nối cách khác",
  "settings.receiptPrinter.way.serialPort": "Qua cổng nối tiếp Bluetooth",
  "settings.receiptPrinter.way.bluetoothLe": "Qua Bluetooth LE",
  "settings.receiptPrinter.bluetoothFlag.title": "Để Chrome nhớ máy in",
  "settings.receiptPrinter.bluetoothFlag.description":
    "Chrome quên máy in khi tải lại trang, nên lần in đầu tiên sau khi tải lại sẽ hỏi lại máy in. Để Chrome nhớ máy in, hãy mở địa chỉ này, bật “Use the new permissions backend for Web Bluetooth” và khởi động lại Chrome.",
  "settings.receiptPrinter.bluetoothFlag.copy": "Sao chép địa chỉ",
  "settings.receiptPrinter.bluetoothFlag.copied": "Đã sao chép địa chỉ",
  "settings.receiptPrinter.bluetoothFlag.copyFailed":
    "Không sao chép được địa chỉ",
  "settings.receiptPrinter.chosenGone":
    "Máy in {name} không còn ghép nối với điện thoại này.",
  "settings.receiptPrinter.charset.title": "Ký tự",
  "settings.receiptPrinter.charset.description":
    "Cách máy in nhận chữ. Hãy in trang thử và chọn tùy chọn có dòng đọc đúng.",
  "settings.receiptPrinter.charset.windows1250.title": "Windows-1250",
  "settings.receiptPrinter.charset.windows1250.description":
    "Hầu hết máy in bán ở Séc, ví dụ DIR-E58V.",
  "settings.receiptPrinter.charset.cp852.title": "Latin 2",
  "settings.receiptPrinter.charset.cp852.description":
    "Máy in đặt bảng mã 852, ví dụ Goojprt đã chuyển sang bảng mã đó.",
  "settings.receiptPrinter.charset.plain.title": "Không dấu",
  "settings.receiptPrinter.charset.plain.description":
    "Mọi máy in. Chữ được in không có dấu.",
  "settings.receiptPrinter.testPage": "In trang thử",
  "settings.receiptPrinter.testPage.sent": "Đã gửi trang thử tới {name}",
  "settings.receiptPrinter.goojprt.title": "Máy in Goojprt",
  "settings.receiptPrinter.goojprt.description":
    "Thử nghiệm. Máy in Goojprt chỉ in được chữ tiếng Séc và tiếng Slovakia sau khi chuyển sang Latin 2.",
  "settings.receiptPrinter.goojprt.action": "Chuyển sang Latin 2",
  "settings.receiptPrinter.goojprt.confirm.title":
    "Chuyển máy in sang Latin 2?",
  "settings.receiptPrinter.goojprt.confirm.description":
    "Thao tác này thay đổi một cài đặt lưu ngay trong máy in và dành cho máy in Goojprt. Máy in khác có thể in sai hoặc bị thay đổi theo cách {appName} không hoàn tác được.",
  "settings.receiptPrinter.goojprt.confirm.cancel": "Hủy",
  "settings.receiptPrinter.goojprt.switched.title": "Đã chuyển máy in",
  "settings.receiptPrinter.goojprt.switched.description":
    "In trang thử và kiểm tra dòng Latin 2?",
  "settings.receiptPrinter.goojprt.switched.later": "Để sau",
  "settings.receiptPrinter.failure.unsupported":
    "Thiết bị này không in được qua Bluetooth.",
  "settings.receiptPrinter.failure.bluetoothOff":
    "Bluetooth đang tắt. Hãy bật lên rồi thử lại.",
  "settings.receiptPrinter.failure.permissionDenied":
    "Việc in cần quyền Thiết bị lân cận. Hãy cho phép trong cài đặt của ứng dụng.",
  "settings.receiptPrinter.failure.notPaired":
    "Máy in không còn ghép nối với điện thoại này. Hãy ghép nối lại hoặc chọn máy in khác.",
  "settings.receiptPrinter.failure.noAnswer":
    "Máy in không phản hồi. Hãy kiểm tra máy in đã bật và ở gần.",
  "settings.receiptPrinter.failure.writeFailed":
    "Máy in đã ngừng nhận lệnh in. Hãy thử lại.",
  "settings.receiptPrinter.failure.noAnswerOrBluetoothOff":
    "Máy in không phản hồi. Hãy kiểm tra Bluetooth đã bật, máy in đã bật và ở gần.",
  "settings.receiptPrinter.failure.accessWithdrawn":
    "Trình duyệt không còn quyền truy cập máy in. Hãy chọn lại.",
  "settings.receiptPrinter.failure.outOfPaper":
    "Máy in đã hết giấy. Hãy lắp cuộn giấy mới rồi thử lại.",
  "settings.receiptPrinter.failure.overheated":
    "Máy in quá nóng. Hãy để máy nguội rồi thử lại.",
  "settings.receiptPrinter.failure.busy":
    "Máy in đang bận. Hãy đợi một chút rồi thử lại.",
  "settings.receiptPrinter.tryAgain": "Thử lại",
  "settings.receiptPrinter.openAppSettings": "Mở cài đặt ứng dụng",
  "settings.accountTransactions.title": "Giao dịch tài khoản",
  "settings.accountTransactions.empty.title": "Chưa có giao dịch",
  "settings.accountTransactions.empty.description":
    "Tiền tài khoản này nhận hoặc gửi đi sẽ hiển thị ở đây.",
  "settings.accountTransactions.accountNotFound":
    "Không tìm thấy tài khoản này.",
  "settings.accountTransactions.incoming": "Tiền vào",
  "settings.accountTransactions.outgoing": "Tiền ra",
  "settings.accountTransactions.linked.payment": "Thanh toán",
  "settings.accountTransactions.linked.withdrawal": "Rút tiền",
  "settings.accountTransactions.detail.title": "Giao dịch",
  "settings.accountTransactions.detail.notFound":
    "Không tìm thấy giao dịch này.",
  "settings.accountTransactions.detail.direction": "Chiều",
  "settings.accountTransactions.detail.kind": "Loại",
  "settings.accountTransactions.detail.linked": "Liên kết với",
  "settings.accountTransactions.detail.constantSymbol": "Ký hiệu cố định",
  "settings.accountTransactions.detail.specificSymbol": "Ký hiệu riêng",
  "settings.accountTransactions.detail.exitSpeed": "Tốc độ",
  "settings.accountTransactions.detail.cashuQuoteId": "Mã báo giá",
  "settings.accountTransactions.detail.cashuOperationId": "Thao tác Cashu",
  "settings.accountTransactions.detail.coopExitRequestId": "Yêu cầu rút ra",
  "settings.accountTransactions.detail.sparkInvoice": "Hóa đơn Spark",
  "settings.accountTransactions.detail.internalTransfer": "Chuyển nội bộ",
  "settings.accountTransactions.detail.sentToRecipient":
    "Đã gửi cho người nhận",
  "settings.accountTransactions.detail.paidByPayer": "Người trả đã thanh toán",
  "catalog.tablePlan.title": "Sơ đồ",
  "catalog.tablePlan.namePrefix": "Bàn",
  "catalog.tablePlan.undo": "Hoàn tác",
  "catalog.tablePlan.redo": "Làm lại",
  "catalog.tablePlan.more": "Thao tác khác",
  "catalog.tablePlan.arrange": "Tự động sắp xếp",
  "catalog.tablePlan.arrange.description":
    "Đặt các bàn chưa có vị trí vào chỗ trống",
  "catalog.tablePlan.numbering": "Đánh số bàn",
  "catalog.tablePlan.numbering.description":
    "Đổi tên các bàn theo thứ tự bạn chạm",
  "catalog.tablePlan.roomSize": "Kích thước phòng",
  "catalog.tablePlan.clear": "Xóa sơ đồ",
  "catalog.tablePlan.clear.confirm.title": "Xóa sơ đồ?",
  "catalog.tablePlan.clear.confirm.description":
    "Mọi bàn rời khỏi sơ đồ và vẫn ở trong khu vực, chưa có vị trí. Các vùng được giữ lại.",
  "catalog.tablePlan.zoom.in": "Phóng to",
  "catalog.tablePlan.zoom.out": "Thu nhỏ",
  "catalog.tablePlan.zoom.fit": "Vừa cửa sổ",
  "catalog.tablePlan.zoom.value": "{value} %",
  "catalog.tablePlan.metres": "{value} m",
  "catalog.tablePlan.size": "{w} × {h} m",
  "catalog.tablePlan.position": "X {x} m · Y {y} m",
  "catalog.tablePlan.unplaced": "Chưa có trên sơ đồ",
  "catalog.tablePlan.summary": "Trên sơ đồ: {placed}/{total} bàn · {seats} chỗ",
  "catalog.tablePlan.dropToRemove": "Thả vào đây để bỏ khỏi sơ đồ",
  "catalog.tablePlan.inspector.empty":
    "Chạm vào một bàn hoặc một vùng để chỉnh sửa. Nhấn giữ một bàn để chọn nhiều bàn.",
  "catalog.tablePlan.seats": "Chỗ ngồi",
  "catalog.tablePlan.seats.decrease": "Bớt một chỗ",
  "catalog.tablePlan.seats.increase": "Thêm một chỗ",
  "catalog.tablePlan.width": "Chiều rộng",
  "catalog.tablePlan.width.decrease": "Hẹp hơn",
  "catalog.tablePlan.width.increase": "Rộng hơn",
  "catalog.tablePlan.depth": "Chiều sâu",
  "catalog.tablePlan.depth.decrease": "Nông hơn",
  "catalog.tablePlan.depth.increase": "Sâu hơn",
  "catalog.tablePlan.turn": "Xoay 90°",
  "catalog.tablePlan.duplicate": "Nhân bản",
  "catalog.tablePlan.place": "Đặt lên sơ đồ",
  "catalog.tablePlan.unplace": "Bỏ khỏi sơ đồ",
  "catalog.tablePlan.openForm": "Tất cả",
  "catalog.tablePlan.zone.untitled": "Vùng",
  "catalog.tablePlan.zone.label": "Nhãn",
  "catalog.tablePlan.zone.label.invalid": "Hãy nhập nhãn ngắn hơn.",
  "catalog.tablePlan.zone.add": "Vùng có nhãn",
  "catalog.tablePlan.zone.delete": "Xóa vùng",
  "catalog.tablePlan.zone.delete.confirm.title": "Xóa vùng này?",
  "catalog.tablePlan.zone.delete.confirm.description":
    "Vùng sẽ rời khỏi sơ đồ. Các bàn vẫn ở nguyên chỗ.",
  "catalog.tablePlan.selection.title": "Đã chọn {count} bàn",
  "catalog.tablePlan.selection.summary": "{seats} chỗ",
  "catalog.tablePlan.selection.clear": "Bỏ chọn",
  "catalog.tablePlan.align": "Căn chỉnh",
  "catalog.tablePlan.align.left": "Căn trái",
  "catalog.tablePlan.align.centre": "Căn giữa theo chiều ngang",
  "catalog.tablePlan.align.right": "Căn phải",
  "catalog.tablePlan.align.top": "Căn trên",
  "catalog.tablePlan.align.middle": "Căn giữa theo chiều dọc",
  "catalog.tablePlan.align.bottom": "Căn dưới",
  "catalog.tablePlan.distribute": "Phân bố đều",
  "catalog.tablePlan.distribute.horizontal": "Theo chiều ngang",
  "catalog.tablePlan.distribute.vertical": "Theo chiều dọc",
  "catalog.tablePlan.add": "Thêm vào sơ đồ",
  "catalog.tablePlan.add.tables": "Bàn mới",
  "catalog.tablePlan.add.elements": "Thành phần",
  "catalog.tablePlan.add.hint":
    "Chạm để đặt vào chỗ trống đầu tiên. Bàn mới cũng xuất hiện trong danh sách bàn.",
  "catalog.tablePlan.preset": "{shape} · {seats}",
  "catalog.tablePlan.preset.square": "Vuông",
  "catalog.tablePlan.preset.round": "Tròn",
  "catalog.tablePlan.preset.rect": "Chữ nhật",
  "catalog.tablePlan.unplacedTables": "Chưa đặt: {count}",
  "catalog.tablePlan.unplacedTables.none":
    "Mọi bàn của khu vực đều đã ở trên sơ đồ.",
  "catalog.tablePlan.noRoom":
    "Phòng không còn chỗ trống nên một bàn vẫn ở ngoài sơ đồ.",
  "catalog.tablePlan.empty.title": "Sơ đồ còn trống",
  "catalog.tablePlan.empty.description":
    "Tự động sắp xếp các bàn của khu vực, hoặc thêm từng bàn qua Thêm vào sơ đồ.",
  "catalog.tablePlan.empty.description.wide":
    "Tự động sắp xếp các bàn của khu vực, hoặc chạm vào từng bàn chưa đặt ở bên trái.",
  "catalog.tablePlan.empty.noTables":
    "Khu vực này chưa có bàn nào. Hãy thêm một bàn mới vào sơ đồ.",
  "catalog.tablePlan.checks.ok": "Không có xung đột",
  "catalog.tablePlan.checks.errors": "Lỗi: {count}",
  "catalog.tablePlan.checks.warnings": "Cảnh báo: {count}",
  "catalog.tablePlan.checks.title": "Kiểm tra sơ đồ",
  "catalog.tablePlan.checks.summary": "Lỗi: {errors} · cảnh báo: {warnings}",
  "catalog.tablePlan.checks.show": "Xem",
  "catalog.tablePlan.checks.footnote":
    "Sơ đồ vẫn được lưu dù có lỗi. Nhân viên sẽ thấy các bàn đúng như ở đây.",
  "catalog.tablePlan.issue.tablesOverlap": "{a} và {b} chồng lên nhau",
  "catalog.tablePlan.issue.tablesOverlap.hint": "Khách sẽ không ngồi vừa.",
  "catalog.tablePlan.issue.tableOverlapsElement":
    "{table} lấn vào vùng {element}",
  "catalog.tablePlan.issue.tableOverlapsElement.hint":
    "Một phần bàn nằm trên vùng.",
  "catalog.tablePlan.issue.tableOutsideRoom":
    "{table} vượt ra ngoài phòng {cm} cm",
  "catalog.tablePlan.issue.tableOutsideRoom.hint":
    "Một phần bàn nằm ngoài tường.",
  "catalog.tablePlan.issue.duplicateTableName":
    "Tên {name} được dùng cho {count} bàn",
  "catalog.tablePlan.issue.duplicateTableName.hint":
    "Nhân viên sẽ không phân biệt được các bàn này.",
  "catalog.tablePlan.issue.narrowPassage": "Giữa {a} và {b} chỉ có {cm} cm",
  "catalog.tablePlan.issue.narrowPassage.hint":
    "Nên chừa ít nhất 60 cm để nhân viên đi qua.",
  "catalog.tablePlan.numbering.hint":
    "Chạm vào các bàn theo thứ tự muốn đánh số. Chạm lần nữa để bỏ số.",
  "catalog.tablePlan.numbering.prefix": "Tiền tố",
  "catalog.tablePlan.numbering.start": "Bắt đầu từ",
  "catalog.tablePlan.numbering.start.decrease": "Giảm",
  "catalog.tablePlan.numbering.start.increase": "Tăng",
  "catalog.tablePlan.numbering.progress": "Đã đánh số: {count}/{total}",
  "catalog.tablePlan.numbering.leftToRight": "Từ trái sang phải",
  "catalog.tablePlan.numbering.cancel": "Hủy",
  "catalog.tablePlan.numbering.apply": "Áp dụng",
} satisfies Record<keyof typeof enSettings, string>
