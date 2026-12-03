import type { enCertificate } from "../en/certificate.ts"

/**
 * The page that sends an EET cash-register certificate from a computer to
 * the phone (eet/0016), on Finito's landing only. `[[LABEL]]` is a button
 * on the MOJE daně portal, quoted as the portal writes it.
 */
export const csCertificate = {
  "landing.certificate.meta.title": "Pošlete certifikát EET do {appNameGen}",
  "landing.certificate.meta.description":
    "Máte pokladní certifikát EET 2.0 v počítači? Za minutu ho pošlete do {appNameGen} v telefonu, celou cestu šifrovaně.",
  "landing.certificate.eyebrow": "EET 2.0",
  "landing.certificate.title": "Pošlete pokladní certifikát do telefonu",
  "landing.certificate.body":
    "Máte certifikát z MOJE daně stažený v tomto počítači? Tady ho za minutu přenesete do {appNameGen}. Soubor putuje šifrovaně rovnou do telefonu.",

  "landing.certificate.file.title": "Vyberte certifikát",
  "landing.certificate.file.label": "Soubor s certifikátem (.p12)",
  "landing.certificate.file.choose": "Vybrat soubor",
  "landing.certificate.file.drop":
    "Přetáhněte sem stažený soubor, nebo ho vyberte.",
  "landing.certificate.password.label": "Heslo k certifikátu",
  "landing.certificate.check": "Ověřit certifikát",
  "landing.certificate.checking": "Ověřování…",
  "landing.certificate.valid": "Certifikát je v pořádku",
  "landing.certificate.eic": "DIČ",
  "landing.certificate.validTo": "Platí do",
  "landing.certificate.error.fileRequired": "Vyberte soubor s certifikátem.",
  "landing.certificate.error.unreadable":
    "Soubor nejde přečíst. Je to certifikát stažený z MOJE daně?",
  "landing.certificate.error.wrongPassword":
    "Heslo k tomuto souboru nesedí. Na portálu ho zkopírujte znovu.",
  "landing.certificate.error.withoutKey":
    "V souboru chybí soukromý klíč. Stáhněte certifikát z portálu znovu.",
  "landing.certificate.error.withoutEic":
    "Certifikát neuvádí DIČ, pro EET ho nejde použít.",
  "landing.certificate.error.expired":
    "Platnost certifikátu skončila. Na portálu vytvořte nový.",
  "landing.certificate.error.notYetValid":
    "Certifikát ještě neplatí. Zkontrolujte datum a čas v počítači.",

  "landing.certificate.qr.title": "Naskenujte QR kód telefonem",
  "landing.certificate.qr.body":
    "Na telefonu otevřete Nastavení → EET. V kroku s certifikátem zvolte „V počítači“ a klepněte na „Naskenovat QR z počítače“.",
  "landing.certificate.qr.waiting": "Nejdřív vyberte a ověřte certifikát.",
  "landing.certificate.qr.expired": "Platnost QR kódu vypršela.",
  "landing.certificate.qr.renew": "Ukázat nový QR kód",
  "landing.certificate.qr.alt": "QR kód pro telefon",
  "landing.certificate.qr.connected": "Telefon je připojený.",
  "landing.certificate.qr.note":
    "QR kód funguje jen pro jeden telefon a jen dokud je tato stránka otevřená.",

  "landing.certificate.code.title": "Opište kód z telefonu",
  "landing.certificate.code.label": "Šestimístný kód",
  "landing.certificate.code.waiting":
    "Telefon ukáže kód, jakmile naskenuje QR kód.",
  "landing.certificate.code.mismatch":
    "Kód nesedí. Zkontrolujte ho na telefonu.",
  "landing.certificate.send": "Poslat certifikát do telefonu",
  "landing.certificate.sending": "Odesílání…",

  "landing.certificate.done.title": "Certifikát je v telefonu",
  "landing.certificate.done.body":
    "Nastavení dokončete na telefonu. Tuto stránku můžete zavřít.",
  "landing.certificate.done.unconfirmed":
    "Certifikát odešel, ale telefon jeho příjem zatím nepotvrdil. Podívejte se do telefonu.",
  "landing.certificate.failed.title": "Certifikát se neodeslal",
  "landing.certificate.failed.cancelled": "Přenos se na telefonu zrušil.",
  "landing.certificate.failed.conflict":
    "QR kód naskenovaly dva telefony, a tak se přenos kvůli bezpečnosti ukončil.",
  "landing.certificate.failed.codeMismatch":
    "Kód byl třikrát špatně, a tak se přenos kvůli bezpečnosti ukončil.",
  "landing.certificate.failed.timeout": "Kód nepřišel včas.",
  "landing.certificate.failed.network":
    "Spojení se nepodařilo. Zkontrolujte připojení počítače k internetu.",
  "landing.certificate.restart": "Začít znovu",
  "landing.certificate.security":
    "Soubor i heslo zůstávají v tomto prohlížeči, dokud je neodešlete. Pak putují šifrovaně jen do telefonu, který naskenoval QR kód. Počítač se k vašemu účtu nepřipojí.",

  "landing.certificate.guide.title": "Certifikát ještě nemáte?",
  "landing.certificate.guide.step1":
    "Přihlaste se do MOJE daně bankovní identitou, eObčankou nebo datovou schránkou.",
  "landing.certificate.guide.step2":
    "Klikněte na [[AKTIVOVAT EET]], znovu na [[AKTIVOVAT EET]] a pak na [[ROZUMÍM]].",
  "landing.certificate.guide.step3":
    "Na záložce [[EVIDENCE TRŽEB]] založte provozovnu přes [[NOVÁ EVIDENČNÍ JEDNOTKA]].",
  "landing.certificate.guide.step4":
    "Otevřete [[POKLADNÍ CERTIFIKÁTY]] a klikněte na [[VYTVOŘIT NOVÝ POKLADNÍ CERTIFIKÁT]]. Vyplňte e-mail, později už to nejde.",
  "landing.certificate.guide.step5":
    "Klikněte na [[VYTVOŘIT CERTIFIKÁT]], pak na [[ZOBRAZIT HESLO A STÁHNOUT CERTIFIKÁT]] a zkopírujte heslo.",
  "landing.certificate.guide.open": "Otevřít MOJE daně",
  "landing.certificate.guide.more":
    "Celý postup krok za krokem ukazuje {appName} v Nastavení → EET.",
} as const satisfies Record<keyof typeof enCertificate, string>
