import type { enCertificate } from "../en/certificate.ts"

/**
 * The page that sends an EET cash-register certificate from a computer to
 * the phone (eet/0016), on Finito's landing only. `[[LABEL]]` is a button
 * on the MOJE daně portal, quoted as the portal writes it.
 */
export const skCertificate = {
  "landing.certificate.meta.title": "Pošlite certifikát EET do {appNameGen}",
  "landing.certificate.meta.description":
    "Máte pokladničný certifikát EET 2.0 v počítači? Za minútu ho pošlete do {appNameGen} v telefóne, celou cestou šifrovane.",
  "landing.certificate.eyebrow": "EET 2.0",
  "landing.certificate.title": "Pošlite pokladničný certifikát do telefónu",
  "landing.certificate.body":
    "Máte certifikát z MOJE daně stiahnutý v tomto počítači? Tu ho za minútu prenesiete do {appNameGen}. Súbor putuje šifrovane priamo do telefónu.",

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
    "Certifikát ešte neplatí. Skontrolujte dátum a čas v počítači.",

  "landing.certificate.qr.title": "Naskenujte QR kód telefónom",
  "landing.certificate.qr.body":
    "V telefóne otvorte Nastavenia → EET. V kroku s certifikátom zvoľte „V počítači“ a ťuknite na „Naskenovať QR z počítača“.",
  "landing.certificate.qr.waiting": "Najprv vyberte a overte certifikát.",
  "landing.certificate.qr.expired": "Platnosť QR kódu vypršala.",
  "landing.certificate.qr.renew": "Ukázať nový QR kód",
  "landing.certificate.qr.alt": "QR kód pre telefón",
  "landing.certificate.qr.connected": "Telefón je pripojený.",
  "landing.certificate.qr.note":
    "QR kód funguje len pre jeden telefón a len kým je táto stránka otvorená.",

  "landing.certificate.code.title": "Opíšte kód z telefónu",
  "landing.certificate.code.label": "Šesťmiestny kód",
  "landing.certificate.code.waiting":
    "Telefón ukáže kód, len čo naskenuje QR kód.",
  "landing.certificate.code.mismatch":
    "Kód nesedí. Skontrolujte ho v telefóne.",
  "landing.certificate.send": "Poslať certifikát do telefónu",
  "landing.certificate.sending": "Odosielanie…",

  "landing.certificate.done.title": "Certifikát je v telefóne",
  "landing.certificate.done.body":
    "Nastavenie dokončite v telefóne. Túto stránku môžete zavrieť.",
  "landing.certificate.done.unconfirmed":
    "Certifikát odišiel, ale telefón jeho príjem zatiaľ nepotvrdil. Pozrite sa do telefónu.",
  "landing.certificate.failed.title": "Certifikát sa neodoslal",
  "landing.certificate.failed.cancelled": "Prenos sa v telefóne zrušil.",
  "landing.certificate.failed.conflict":
    "QR kód naskenovali dva telefóny, a tak sa prenos kvôli bezpečnosti ukončil.",
  "landing.certificate.failed.codeMismatch":
    "Kód bol trikrát zlý, a tak sa prenos kvôli bezpečnosti ukončil.",
  "landing.certificate.failed.timeout": "Kód neprišiel včas.",
  "landing.certificate.failed.network":
    "Spojenie sa nepodarilo. Skontrolujte pripojenie počítača k internetu.",
  "landing.certificate.restart": "Začať znova",
  "landing.certificate.security":
    "Súbor aj heslo zostávajú v tomto prehliadači, kým ich neodošlete. Potom putujú šifrovane len do telefónu, ktorý naskenoval QR kód. Počítač sa k vášmu účtu nepripojí.",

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
