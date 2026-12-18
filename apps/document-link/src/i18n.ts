import { useSyncExternalStore } from "react"

/**
 * The viewer's copy. Czech is the source and the default; the language is
 * the visitor's browser's first one the table has, picked once per load.
 * The app is named only through `{appName}`, which `t` fills.
 */
const cs = {
  "header.title": "Digitální účtenka",
  "home.title": "Digitální účtenky z pokladny {appName}",
  "home.lead":
    "Tady se otevírají účtenky, které vám podnik pošle z pokladny {appName}.",
  "home.scan": "Naskenovat QR kód",
  "home.stepsTitle": "Jak získat účtenku",
  "home.step1": "Po zaplacení požádejte obsluhu o digitální účtenku.",
  "home.step2":
    "Terminál ukáže QR kód. Naskenujte ho tlačítkem výše, nebo fotoaparátem telefonu.",
  "home.step3": "Účtenka se otevře přímo na této stránce.",
  "home.storageNote":
    "Účtenka je uložená jen v odkazu a ten po čase přestane fungovat. Odkaz si uschovejte, nebo si účtenku stáhněte jako PDF.",
  "home.forBusinesses": "Pro podniky: pokladna {appName}",
  "scanner.title": "Naskenujte QR kód",
  "scanner.lead": "Účtenka se otevře, jakmile se kód načte.",
  "scanner.hint": "Namiřte na QR kód na terminálu",
  "scanner.torch": "Svítilna",
  "scanner.close": "Zavřít skener",
  "denied.title": "Kamera není dostupná",
  "denied.lead": "Prohlížeč stránce nepovolil kameru, nebo ji zařízení nemá.",
  "denied.howTitle": "Jak kameru povolit",
  "denied.how1": "Klepněte na ikonu vlevo od adresy stránky.",
  "denied.how2": "U položky Kamera zvolte Povolit.",
  "denied.how3": "Vraťte se sem a zkuste to znovu.",
  "denied.retry": "Zkusit znovu",
  "denied.cameraAppTitle": "Použijte aplikaci Fotoaparát",
  "denied.cameraAppText":
    "Namiřte fotoaparát telefonu na QR kód na terminálu. Účtenka se otevře v prohlížeči.",
  "common.backHome": "Zpět na úvod",
  "language.label": "Jazyk",
  "theme.label": "Vzhled",
  "theme.system": "Auto",
  "theme.light": "Světlý",
  "theme.dark": "Tmavý",
  "foreign.title": "Tohle není účtenka {appName}",
  "foreign.lead":
    "Naskenovaný kód nevede na digitální účtenku. Namiřte na QR kód, který po zaplacení ukáže terminál.",
  "foreign.scanned": "Načtený kód",
  "foreign.scanAgain": "Skenovat znovu",
  "loading.title": "Načítám účtenku…",
  "loading.lead":
    "Hledám ji na serverech, kam ji obchodník odeslal. Chvíli to může trvat.",
  "receipt.total": "Celkem",
  "receipt.number": "Doklad {number}",
  "receipt.issued": "Vydáno {date}",
  "receipt.downloadPdf": "Stáhnout PDF",
  "receipt.share": "Sdílet",
  "receipt.copied": "Zkopírováno",
  "receipt.limitedNote":
    "Digitální účtenka je dostupná jen omezenou dobu, potom odkaz přestane fungovat. Stáhněte si ji jako PDF, ať vám zůstane.",
  "receipt.footnote":
    "Digitální účtenka slouží pro informaci. Platným dokladem je kopie, kterou má obchodník.",
  "receipt.issuedBy": "Vydáno pokladnou {appName} · finito.fit",
  "receipt.fileName": "Účtenka {number}",
  "unavailable.title": "Účtenka už není dostupná",
  "unavailable.lead":
    "Digitální účtenky platí jen omezenou dobu a tahle už ze serverů zmizela.",
  "unavailable.askTitle": "Požádejte obchodníka o nové odeslání.",
  "unavailable.askText":
    "Pošle vám ji znovu ze své pokladny, stačí naskenovat nový QR kód.",
  "common.retry": "Zkusit znovu",
  "invalid.title": "Neplatný odkaz",
  "invalid.lead":
    "Odkaz na účtenku je neúplný nebo poškozený. Naskenujte QR kód znovu, nebo požádejte obchodníka o nové odeslání.",
  "invalid.opened": "Otevřený odkaz",
  "unreadable.title": "Tuto účtenku neumíme zobrazit",
  "unreadable.lead":
    "Účtenka je novější než tato stránka. Aktualizujte stránku a zkuste to znovu.",
  "failed.title": "Účtenku se nepodařilo načíst",
  "failed.lead":
    "Zavřete ostatní karty s účtenkou, aktualizujte stránku a zkuste to znovu.",
  "unreachable.title": "Nepodařilo se spojit se servery",
  "unreachable.lead":
    "Účtenka tam nejspíš je, jen se k ní teď nedá dostat. Zkontrolujte připojení k internetu a zkuste to znovu, případně přes mobilní data.",
  "common.reload": "Aktualizovat stránku",
} as const

export type TranslationKey = keyof typeof cs

const en = {
  "header.title": "Digital receipt",
  "home.title": "Digital receipts from the {appName} till",
  "home.lead":
    "This is where the receipts a business sends you from its {appName} till open.",
  "home.scan": "Scan QR code",
  "home.stepsTitle": "How to get your receipt",
  "home.step1": "After paying, ask the staff for a digital receipt.",
  "home.step2":
    "The terminal shows a QR code. Scan it with the button above, or with your phone's camera.",
  "home.step3": "The receipt opens right on this page.",
  "home.storageNote":
    "The receipt is kept only in the link, and the link stops working after a while. Keep the link, or download the receipt as a PDF.",
  "home.forBusinesses": "For businesses: the {appName} till",
  "scanner.title": "Scan the QR code",
  "scanner.lead": "The receipt opens as soon as the code is read.",
  "scanner.hint": "Point at the QR code on the terminal",
  "scanner.torch": "Flashlight",
  "scanner.close": "Close the scanner",
  "denied.title": "The camera is not available",
  "denied.lead":
    "The browser did not allow this page to use the camera, or the device has none.",
  "denied.howTitle": "How to allow the camera",
  "denied.how1": "Tap the icon left of the page's address.",
  "denied.how2": "Set Camera to Allow.",
  "denied.how3": "Come back here and try again.",
  "denied.retry": "Try again",
  "denied.cameraAppTitle": "Use the Camera app",
  "denied.cameraAppText":
    "Point your phone's camera at the QR code on the terminal. The receipt opens in the browser.",
  "common.backHome": "Back to start",
  "language.label": "Language",
  "theme.label": "Appearance",
  "theme.system": "Auto",
  "theme.light": "Light",
  "theme.dark": "Dark",
  "foreign.title": "This is not a {appName} receipt",
  "foreign.lead":
    "The scanned code does not lead to a digital receipt. Point at the QR code the terminal shows after you pay.",
  "foreign.scanned": "Scanned code",
  "foreign.scanAgain": "Scan again",
  "loading.title": "Loading the receipt…",
  "loading.lead":
    "Looking for it on the servers the business sent it to. This may take a moment.",
  "receipt.total": "Total",
  "receipt.number": "Document {number}",
  "receipt.issued": "Issued {date}",
  "receipt.downloadPdf": "Download PDF",
  "receipt.share": "Share",
  "receipt.copied": "Copied",
  "receipt.limitedNote":
    "A digital receipt is available for a limited time only, then the link stops working. Download it as a PDF to keep it.",
  "receipt.footnote":
    "The digital receipt is for your information. The valid document is the copy the business keeps.",
  "receipt.issuedBy": "Issued by the {appName} till · finito.fit",
  "receipt.fileName": "Receipt {number}",
  "unavailable.title": "The receipt is no longer available",
  "unavailable.lead":
    "Digital receipts last a limited time only, and this one is gone from the servers.",
  "unavailable.askTitle": "Ask the business to send it again.",
  "unavailable.askText":
    "They will send it again from their till; just scan the new QR code.",
  "common.retry": "Try again",
  "invalid.title": "Invalid link",
  "invalid.lead":
    "The receipt link is incomplete or damaged. Scan the QR code again, or ask the business to send it again.",
  "invalid.opened": "Opened link",
  "unreadable.title": "We cannot show this receipt",
  "unreadable.lead":
    "The receipt is newer than this page. Reload the page and try again.",
  "failed.title": "The receipt could not be loaded",
  "failed.lead":
    "Close other tabs with a receipt, reload the page and try again.",
  "unreachable.title": "Could not reach the servers",
  "unreachable.lead":
    "The receipt is probably there, it just cannot be reached right now. Check your internet connection and try again, or switch to mobile data.",
  "common.reload": "Reload the page",
} satisfies Record<TranslationKey, string>

const sk = {
  "header.title": "Digitálny doklad",
  "home.title": "Digitálne doklady z pokladne {appName}",
  "home.lead":
    "Tu sa otvárajú doklady, ktoré vám prevádzka pošle z pokladne {appName}.",
  "home.scan": "Naskenovať QR kód",
  "home.stepsTitle": "Ako získať doklad",
  "home.step1": "Po zaplatení požiadajte obsluhu o digitálny doklad.",
  "home.step2":
    "Terminál ukáže QR kód. Naskenujte ho tlačidlom vyššie alebo fotoaparátom telefónu.",
  "home.step3": "Doklad sa otvorí priamo na tejto stránke.",
  "home.storageNote":
    "Doklad je uložený len v odkaze a ten po čase prestane fungovať. Odkaz si uschovajte alebo si doklad stiahnite ako PDF.",
  "home.forBusinesses": "Pre prevádzky: pokladňa {appName}",
  "scanner.title": "Naskenujte QR kód",
  "scanner.lead": "Doklad sa otvorí, hneď ako sa kód načíta.",
  "scanner.hint": "Namierte na QR kód na termináli",
  "scanner.torch": "Baterka",
  "scanner.close": "Zavrieť skener",
  "denied.title": "Kamera nie je dostupná",
  "denied.lead":
    "Prehliadač stránke nepovolil kameru alebo ju zariadenie nemá.",
  "denied.howTitle": "Ako povoliť kameru",
  "denied.how1": "Ťuknite na ikonu vľavo od adresy stránky.",
  "denied.how2": "Pri položke Kamera zvoľte Povoliť.",
  "denied.how3": "Vráťte sa sem a skúste to znova.",
  "denied.retry": "Skúsiť znova",
  "denied.cameraAppTitle": "Použite aplikáciu Fotoaparát",
  "denied.cameraAppText":
    "Namierte fotoaparát telefónu na QR kód na termináli. Doklad sa otvorí v prehliadači.",
  "common.backHome": "Späť na úvod",
  "language.label": "Jazyk",
  "theme.label": "Vzhľad",
  "theme.system": "Auto",
  "theme.light": "Svetlý",
  "theme.dark": "Tmavý",
  "foreign.title": "Toto nie je doklad {appName}",
  "foreign.lead":
    "Naskenovaný kód nevedie na digitálny doklad. Namierte na QR kód, ktorý po zaplatení ukáže terminál.",
  "foreign.scanned": "Načítaný kód",
  "foreign.scanAgain": "Skenovať znova",
  "loading.title": "Načítavam doklad…",
  "loading.lead":
    "Hľadám ho na serveroch, kam ho prevádzka odoslala. Chvíľu to môže trvať.",
  "receipt.total": "Spolu",
  "receipt.number": "Doklad {number}",
  "receipt.issued": "Vydané {date}",
  "receipt.downloadPdf": "Stiahnuť PDF",
  "receipt.share": "Zdieľať",
  "receipt.copied": "Skopírované",
  "receipt.limitedNote":
    "Digitálny doklad je dostupný len obmedzený čas, potom odkaz prestane fungovať. Stiahnite si ho ako PDF, nech vám zostane.",
  "receipt.footnote":
    "Digitálny doklad slúži na informáciu. Platným dokladom je kópia, ktorú má prevádzka.",
  "receipt.issuedBy": "Vydané pokladňou {appName} · finito.fit",
  "receipt.fileName": "Doklad {number}",
  "unavailable.title": "Doklad už nie je dostupný",
  "unavailable.lead":
    "Digitálne doklady platia len obmedzený čas a tento už zo serverov zmizol.",
  "unavailable.askTitle": "Požiadajte prevádzku o nové odoslanie.",
  "unavailable.askText":
    "Pošle vám ho znova zo svojej pokladne, stačí naskenovať nový QR kód.",
  "common.retry": "Skúsiť znova",
  "invalid.title": "Neplatný odkaz",
  "invalid.lead":
    "Odkaz na doklad je neúplný alebo poškodený. Naskenujte QR kód znova alebo požiadajte prevádzku o nové odoslanie.",
  "invalid.opened": "Otvorený odkaz",
  "unreadable.title": "Tento doklad nevieme zobraziť",
  "unreadable.lead":
    "Doklad je novší ako táto stránka. Obnovte stránku a skúste to znova.",
  "failed.title": "Doklad sa nepodarilo načítať",
  "failed.lead":
    "Zatvorte ostatné karty s dokladom, obnovte stránku a skúste to znova.",
  "unreachable.title": "Nepodarilo sa spojiť so servermi",
  "unreachable.lead":
    "Doklad tam pravdepodobne je, len sa k nemu teraz nedá dostať. Skontrolujte pripojenie na internet a skúste to znova, prípadne cez mobilné dáta.",
  "common.reload": "Obnoviť stránku",
} satisfies Record<TranslationKey, string>

const vi = {
  "header.title": "Hóa đơn điện tử",
  "home.title": "Hóa đơn điện tử từ máy tính tiền {appName}",
  "home.lead":
    "Đây là nơi mở các hóa đơn mà cửa hàng gửi cho bạn từ máy tính tiền {appName}.",
  "home.scan": "Quét mã QR",
  "home.stepsTitle": "Cách nhận hóa đơn",
  "home.step1":
    "Sau khi thanh toán, hãy yêu cầu nhân viên gửi hóa đơn điện tử.",
  "home.step2":
    "Máy sẽ hiển thị mã QR. Quét mã bằng nút ở trên hoặc bằng camera điện thoại.",
  "home.step3": "Hóa đơn sẽ mở ngay trên trang này.",
  "home.storageNote":
    "Hóa đơn chỉ được lưu trong đường liên kết và liên kết sẽ hết hiệu lực sau một thời gian. Hãy giữ liên kết hoặc tải hóa đơn về dạng PDF.",
  "home.forBusinesses": "Dành cho doanh nghiệp: máy tính tiền {appName}",
  "scanner.title": "Quét mã QR",
  "scanner.lead": "Hóa đơn sẽ mở ngay khi đọc được mã.",
  "scanner.hint": "Hướng camera vào mã QR trên máy",
  "scanner.torch": "Đèn pin",
  "scanner.close": "Đóng máy quét",
  "denied.title": "Không dùng được camera",
  "denied.lead":
    "Trình duyệt chưa cho phép trang này dùng camera, hoặc thiết bị không có camera.",
  "denied.howTitle": "Cách cho phép camera",
  "denied.how1": "Chạm vào biểu tượng bên trái địa chỉ trang.",
  "denied.how2": "Ở mục Camera, chọn Cho phép.",
  "denied.how3": "Quay lại đây và thử lại.",
  "denied.retry": "Thử lại",
  "denied.cameraAppTitle": "Dùng ứng dụng Camera",
  "denied.cameraAppText":
    "Hướng camera điện thoại vào mã QR trên máy. Hóa đơn sẽ mở trong trình duyệt.",
  "common.backHome": "Về trang đầu",
  "language.label": "Ngôn ngữ",
  "theme.label": "Giao diện",
  "theme.system": "Tự động",
  "theme.light": "Sáng",
  "theme.dark": "Tối",
  "foreign.title": "Đây không phải hóa đơn {appName}",
  "foreign.lead":
    "Mã vừa quét không dẫn đến hóa đơn điện tử. Hãy quét mã QR mà máy hiển thị sau khi bạn thanh toán.",
  "foreign.scanned": "Mã đã quét",
  "foreign.scanAgain": "Quét lại",
  "loading.title": "Đang tải hóa đơn…",
  "loading.lead":
    "Đang tìm hóa đơn trên các máy chủ mà cửa hàng đã gửi đến. Có thể mất một lúc.",
  "receipt.total": "Tổng cộng",
  "receipt.number": "Chứng từ {number}",
  "receipt.issued": "Phát hành {date}",
  "receipt.downloadPdf": "Tải PDF",
  "receipt.share": "Chia sẻ",
  "receipt.copied": "Đã sao chép",
  "receipt.limitedNote":
    "Hóa đơn điện tử chỉ có trong thời gian giới hạn, sau đó liên kết sẽ hết hiệu lực. Hãy tải về dạng PDF để giữ lại.",
  "receipt.footnote":
    "Hóa đơn điện tử chỉ để tham khảo. Chứng từ có giá trị là bản lưu của cửa hàng.",
  "receipt.issuedBy": "Phát hành bởi máy tính tiền {appName} · finito.fit",
  "receipt.fileName": "Hóa đơn {number}",
  "unavailable.title": "Hóa đơn không còn nữa",
  "unavailable.lead":
    "Hóa đơn điện tử chỉ tồn tại trong thời gian giới hạn và hóa đơn này đã bị xóa khỏi máy chủ.",
  "unavailable.askTitle": "Hãy nhờ cửa hàng gửi lại.",
  "unavailable.askText":
    "Cửa hàng sẽ gửi lại từ máy tính tiền, bạn chỉ cần quét mã QR mới.",
  "common.retry": "Thử lại",
  "invalid.title": "Liên kết không hợp lệ",
  "invalid.lead":
    "Liên kết hóa đơn bị thiếu hoặc bị hỏng. Hãy quét lại mã QR hoặc nhờ cửa hàng gửi lại.",
  "invalid.opened": "Liên kết đã mở",
  "unreadable.title": "Không thể hiển thị hóa đơn này",
  "unreadable.lead": "Hóa đơn mới hơn trang này. Hãy tải lại trang và thử lại.",
  "failed.title": "Không tải được hóa đơn",
  "failed.lead": "Hãy đóng các thẻ hóa đơn khác, tải lại trang và thử lại.",
  "unreachable.title": "Không kết nối được với máy chủ",
  "unreachable.lead":
    "Hóa đơn có lẽ vẫn còn, chỉ là hiện không truy cập được. Hãy kiểm tra kết nối internet và thử lại, hoặc chuyển sang dữ liệu di động.",
  "common.reload": "Tải lại trang",
} satisfies Record<TranslationKey, string>

const translations = { cs, en, sk, vi } as const

export type Language = keyof typeof translations

/** The brand, the same in every language. */
export const appName = "Finito"

/** The first of the browser's languages the viewer speaks, else Czech. */
export const pickLanguage = (preferred: ReadonlyArray<string>): Language =>
  preferred
    .map((tag) => tag.toLowerCase().split("-")[0])
    .find(
      (code): code is Language =>
        code !== undefined && Object.hasOwn(translations, code)
    ) ?? "cs"

/** The menu's order, the landing's: Czech first, then by reach. */
export const languages: ReadonlyArray<Language> = ["cs", "en", "sk", "vi"]

/** Each language's name in itself, for the language menu. */
export const languageNames = {
  cs: "Čeština",
  en: "English",
  sk: "Slovenčina",
  vi: "Tiếng Việt",
} satisfies Record<Language, string>

/** The visitor's choice, kept per browser like the theme (use-theme.ts). */
const languageStorageKey = "documentLink.language"

const readStoredLanguage = (): Language | undefined => {
  try {
    const stored = localStorage.getItem(languageStorageKey)
    return stored !== null && Object.hasOwn(translations, stored)
      ? (stored as Language)
      : undefined
  } catch {
    // Storage blocked (private browsing, disabled site data, ...).
    return undefined
  }
}

let language: Language =
  readStoredLanguage() ??
  pickLanguage(typeof navigator === "undefined" ? [] : navigator.languages)

const languageListeners = new Set<() => void>()

/** The language `t` writes in now. */
export const currentLanguage = (): Language => language

/** Re-renders a component, the app's root, when the language changes. */
export const useLanguage = (): Language =>
  useSyncExternalStore((listener) => {
    languageListeners.add(listener)
    return () => {
      languageListeners.delete(listener)
    }
  }, currentLanguage)

/** Names the document's language and title after the current language. */
export const applyLanguageToDocument = () => {
  document.documentElement.lang = language
  document.title = `${t("header.title")} · ${appName}`
}

export const setLanguage = (next: Language) => {
  try {
    localStorage.setItem(languageStorageKey, next)
  } catch {
    // Storage blocked: the choice lasts this page load only.
  }
  language = next
  applyLanguageToDocument()
  for (const listener of languageListeners) listener()
}

export const t = (
  key: TranslationKey,
  params: Readonly<Record<string, string>> = {}
): string =>
  translations[language][key].replace(
    /\{(\w+)\}/gu,
    (placeholder, name: string) =>
      name === "appName" ? appName : (params[name] ?? placeholder)
  )
