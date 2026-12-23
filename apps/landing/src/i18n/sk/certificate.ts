import { skSettings } from "@payky/app-shared/i18n/sk/settings"
import type { enCertificate } from "../en/certificate.ts"

/**
 * The page that sends an EET cash-register certificate from the device that
 * downloaded it to the phone or terminal with the app (eet/0016), on
 * Finito's landing only. `[[LABEL]]` is a button on the MOJE daně portal,
 * quoted as the portal writes it.
 */
export const skCertificate = {
  "landing.certificate.meta.title": "Pošlite certifikát EET do {appNameGen}",
  "landing.certificate.meta.description":
    "Máte pokladničný certifikát EET 2.0 v počítači? Za minútu ho pošlete do {appNameGen} v telefóne alebo na platobnom termináli, celou cestou šifrovane.",
  "landing.certificate.eyebrow": "EET 2.0",
  "landing.certificate.title":
    "Pošlite pokladničný certifikát do telefónu alebo terminálu",
  "landing.certificate.body":
    "Máte tu stiahnutý certifikát z MOJE daně? Za minútu ho prenesiete do {appNameGen} v telefóne alebo na platobnom termináli. Súbor putuje šifrovane priamo tam.",

  "landing.certificate.file.title": "Vyberte certifikát",
  "landing.certificate.file.label": "Súbor s certifikátom (.p12)",
  "landing.certificate.file.choose": "Vybrať súbor",
  "landing.certificate.file.drop":
    "Presuňte sem stiahnutý súbor, alebo ho vyberte.",
  "landing.certificate.password.label": "Heslo k certifikátu",
  "landing.certificate.check": "Overiť certifikát",
  "landing.certificate.checking": "Overovanie…",
  "landing.certificate.valid": "Certifikát je v poriadku",
  "landing.certificate.eic": "DIČ",
  "landing.certificate.validTo": "Platí do",
  "landing.certificate.error.fileRequired": "Vyberte súbor s certifikátom.",
  "landing.certificate.error.unreadable":
    "Súbor sa nedá prečítať. Je to certifikát stiahnutý z MOJE daně?",
  "landing.certificate.error.wrongPassword":
    "Heslo k tomuto súboru nesedí. Na portáli ho skopírujte znova.",
  "landing.certificate.error.withoutKey":
    "V súbore chýba súkromný kľúč. Stiahnite certifikát z portálu znova.",
  "landing.certificate.error.withoutEic":
    "Certifikát neuvádza DIČ, pre EET sa nedá použiť.",
  "landing.certificate.error.expired":
    "Platnosť certifikátu skončila. Na portáli vytvorte nový.",
  "landing.certificate.error.notYetValid":
    "Certifikát ešte neplatí. Skontrolujte dátum a čas na tomto zariadení.",

  "landing.certificate.qr.title": "Naskenujte QR kód v aplikácii",
  "landing.certificate.qr.body": `V telefóne alebo na termináli otvorte Nastavenia → EET → ${skSettings["settings.eet.certificateScreen.title"]}, zvoľte „${skSettings["settings.eet.certificateScreen.otherDevice"]}“ a ťuknite na „${skSettings["settings.eet.transfer.scan"]}“.`,
  "landing.certificate.qr.waiting": "Najprv vyberte a overte certifikát.",
  "landing.certificate.qr.expired": "Platnosť QR kódu vypršala.",
  "landing.certificate.qr.renew": "Ukázať nový QR kód",
  "landing.certificate.qr.alt": "QR kód na naskenovanie v aplikácii",
  "landing.certificate.qr.connected": "Zariadenie je pripojené.",
  "landing.certificate.qr.note":
    "QR kód funguje len pre jedno zariadenie a len kým je táto stránka otvorená.",

  "landing.certificate.code.title": "Odpíšte kód z aplikácie",
  "landing.certificate.code.label": "Šesťmiestny kód",
  "landing.certificate.code.waiting":
    "Aplikácia ukáže kód, len čo naskenuje QR kód.",
  "landing.certificate.code.mismatch":
    "Kód nesedí. Skontrolujte ho v aplikácii.",
  "landing.certificate.send": "Poslať certifikát",
  "landing.certificate.sending": "Odosielanie…",

  "landing.certificate.done.title": "Certifikát je v aplikácii",
  "landing.certificate.done.body":
    "Skontrolujte tam DIČ a certifikát uložte. Túto stránku môžete zavrieť.",
  "landing.certificate.done.unconfirmed":
    "Certifikát odišiel, ale aplikácia jeho príjem zatiaľ nepotvrdila. Pozrite sa do nej.",
  "landing.certificate.failed.title": "Certifikát sa neodoslal",
  "landing.certificate.failed.cancelled": "Prenos sa v aplikácii zrušil.",
  "landing.certificate.failed.conflict":
    "QR kód naskenovali dve zariadenia, a tak sa prenos kvôli bezpečnosti ukončil.",
  "landing.certificate.failed.codeMismatch":
    "Kód bol trikrát zlý, a tak sa prenos kvôli bezpečnosti ukončil.",
  "landing.certificate.failed.timeout": "Kód neprišiel včas.",
  "landing.certificate.failed.network":
    "Spojenie sa nepodarilo. Skontrolujte, že je toto zariadenie pripojené k internetu.",
  "landing.certificate.restart": "Začať znova",
  "landing.certificate.security":
    "Súbor aj heslo zostávajú v tomto prehliadači, kým ich neodošlete. Potom putujú šifrovane len do zariadenia, ktoré naskenovalo QR kód. Toto zariadenie sa k vášmu účtu nepripojí.",

  "landing.certificate.guide.title": "Certifikát ešte nemáte?",
  "landing.certificate.guide.step1":
    "Prihláste sa do MOJE daně bankovou identitou, eObčankou alebo dátovou schránkou.",
  "landing.certificate.guide.step2":
    "Kliknite na [[AKTIVOVAT EET]], znova na [[AKTIVOVAT EET]] a potom na [[ROZUMÍM]].",
  "landing.certificate.guide.step3":
    "Na záložke [[EVIDENCE TRŽEB]] založte prevádzku cez [[NOVÁ EVIDENČNÍ JEDNOTKA]].",
  "landing.certificate.guide.step4":
    "Otvorte [[POKLADNÍ CERTIFIKÁTY]] a kliknite na [[VYTVOŘIT NOVÝ POKLADNÍ CERTIFIKÁT]]. Vyplňte e-mail, neskôr to už nejde.",
  "landing.certificate.guide.step5":
    "Kliknite na [[VYTVOŘIT CERTIFIKÁT]], potom na [[ZOBRAZIT HESLO A STÁHNOUT CERTIFIKÁT]] a skopírujte heslo.",
  "landing.certificate.guide.open": "Otvoriť MOJE daně",
  "landing.certificate.guide.more":
    "Celý postup krok za krokom ukazuje {appName} v Nastaveniach → EET.",
} as const satisfies Record<keyof typeof enCertificate, string>
