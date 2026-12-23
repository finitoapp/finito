import { enSettings } from "@payky/app-shared/i18n/en/settings"

/**
 * The page that sends an EET cash-register certificate from the device that
 * downloaded it to the phone or terminal with the app (eet/0016), on
 * Finito's landing only. `[[LABEL]]` is a button on the MOJE daně portal,
 * quoted as the portal writes it.
 */
export const enCertificate = {
  "landing.certificate.meta.title": "Send your EET certificate to {appName}",
  "landing.certificate.meta.description":
    "Have your EET 2.0 cash-register certificate on a computer? Send it to {appName} on your phone or payment terminal in a minute, encrypted all the way.",
  "landing.certificate.eyebrow": "EET 2.0",
  "landing.certificate.title":
    "Send your cash-register certificate to your phone or terminal",
  "landing.certificate.body":
    "Have the certificate from MOJE daně downloaded here? Send it to {appName} on your phone or payment terminal in a minute. The file travels encrypted straight there.",

  "landing.certificate.file.title": "Choose the certificate",
  "landing.certificate.file.label": "Certificate file (.p12)",
  "landing.certificate.file.choose": "Choose file",
  "landing.certificate.file.drop":
    "Drop the downloaded file here, or choose it.",
  "landing.certificate.password.label": "Certificate password",
  "landing.certificate.check": "Check the certificate",
  "landing.certificate.checking": "Checking…",
  "landing.certificate.valid": "The certificate is valid",
  "landing.certificate.eic": "Tax ID (DIČ)",
  "landing.certificate.validTo": "Valid until",
  "landing.certificate.error.fileRequired": "Choose the certificate file.",
  "landing.certificate.error.unreadable":
    "The file cannot be read. Is it the certificate downloaded from MOJE daně?",
  "landing.certificate.error.wrongPassword":
    "The password does not fit this file. Copy it from the portal again.",
  "landing.certificate.error.withoutKey":
    "The file has no private key. Download the certificate from the portal again.",
  "landing.certificate.error.withoutEic":
    "The certificate names no tax ID, so EET cannot use it.",
  "landing.certificate.error.expired":
    "The certificate has expired. Create a new one on the portal.",
  "landing.certificate.error.notYetValid":
    "The certificate is not valid yet. Check this device's date and time.",

  "landing.certificate.qr.title": "Scan the QR code in the app",
  "landing.certificate.qr.body": `On your phone or terminal open Settings → EET → ${enSettings["settings.eet.certificateScreen.title"]}, choose “${enSettings["settings.eet.certificateScreen.otherDevice"]}” and tap “${enSettings["settings.eet.transfer.scan"]}”.`,
  "landing.certificate.qr.waiting": "Choose and check the certificate first.",
  "landing.certificate.qr.expired": "The QR code has expired.",
  "landing.certificate.qr.renew": "Show a new QR code",
  "landing.certificate.qr.alt": "QR code to scan in the app",
  "landing.certificate.qr.connected": "The device is connected.",
  "landing.certificate.qr.note":
    "The QR code works for one device, and only while this page stays open.",

  "landing.certificate.code.title": "Type the code from the app",
  "landing.certificate.code.label": "Six-digit code",
  "landing.certificate.code.waiting":
    "The app shows the code once it has scanned the QR code.",
  "landing.certificate.code.mismatch":
    "The code does not match. Check it in the app.",
  "landing.certificate.send": "Send the certificate",
  "landing.certificate.sending": "Sending…",

  "landing.certificate.done.title": "The certificate is in the app",
  "landing.certificate.done.body":
    "Check the tax ID there and save the certificate. You can close this page.",
  "landing.certificate.done.unconfirmed":
    "The certificate was sent, but the app has not confirmed it yet. Check the app.",
  "landing.certificate.failed.title": "The certificate was not sent",
  "landing.certificate.failed.cancelled":
    "The transfer was cancelled in the app.",
  "landing.certificate.failed.conflict":
    "Two devices scanned the QR code, so the transfer stopped to stay safe.",
  "landing.certificate.failed.codeMismatch":
    "The code was wrong three times, so the transfer stopped to stay safe.",
  "landing.certificate.failed.timeout": "The code did not come in time.",
  "landing.certificate.failed.network":
    "The connection failed. Check that this device is online.",
  "landing.certificate.restart": "Start again",
  "landing.certificate.security":
    "The file and its password stay in this browser until you send them. Then they travel encrypted only to the device that scanned the QR code. This device never connects to your account.",

  "landing.certificate.guide.title": "No certificate yet?",
  "landing.certificate.guide.step1":
    "Sign in to MOJE daně with a bank identity, eObčanka or a data box.",
  "landing.certificate.guide.step2":
    "Click [[AKTIVOVAT EET]], confirm with [[AKTIVOVAT EET]] again and then [[ROZUMÍM]].",
  "landing.certificate.guide.step3":
    "On the [[EVIDENCE TRŽEB]] tab add your premises with [[NOVÁ EVIDENČNÍ JEDNOTKA]].",
  "landing.certificate.guide.step4":
    "Open [[POKLADNÍ CERTIFIKÁTY]] and click [[VYTVOŘIT NOVÝ POKLADNÍ CERTIFIKÁT]]. Fill in the e-mail: it cannot be added later.",
  "landing.certificate.guide.step5":
    "Click [[VYTVOŘIT CERTIFIKÁT]], then [[ZOBRAZIT HESLO A STÁHNOUT CERTIFIKÁT]], and copy the password.",
  "landing.certificate.guide.open": "Open MOJE daně",
  "landing.certificate.guide.more":
    "{appName} walks you through every step in Settings → EET.",
} as const
