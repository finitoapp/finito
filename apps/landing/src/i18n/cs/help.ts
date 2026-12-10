import type { enHelp } from "../en/help.ts"

/** The help center (landing/0018), on Finito's landing only. */
export const csHelp = {
  "landing.menu.help": "Nápověda",
  "landing.help.meta.title":
    "Nápověda k aplikaci {appName}: návody krok za krokem",
  "landing.help.meta.description":
    "Návody k aplikaci {appName}: instalace, první platba, prodej na účty a stoly, položky a DPH, spropitné, bitcoin, vrácení peněz, více zařízení a PIN, statistiky, Fio, MONETA, EET a záloha účtu.",
  "landing.help.title": "Nápověda",
  "landing.help.body":
    "Návody krok za krokem, jak {appName} nainstalovat, nastavit a používat.",
  "landing.help.all": "Všechny návody",
  "landing.help.start.lead":
    "Instalace, založení podniku, první platba, záloha účtu a pomoc v aplikaci.",
  "landing.help.heading": "Nápověda k {appNameDat}",
  "landing.help.start": "Začínáme",
  "landing.help.selling": "Prodej",
  "landing.help.selling.lead":
    "Prodej zadáním částky, prodej na účty, stoly a plánek, položky a kategorie, sazby DPH a čárové kódy.",
  "landing.help.payments": "Platby",
  "landing.help.payments.lead":
    "Hotovost, platby kartou, bankovní převody ověřené přes Fio a MONETA, bitcoin, spropitné a vrácení peněz.",
  "landing.help.devices": "Zařízení a obsluha",
  "landing.help.devices.lead":
    "Další telefony a tablety v podniku, PIN majitele, co smí obsluha a tiskárna účtenek.",
  "landing.help.reports": "Přehledy",
  "landing.help.reports.lead":
    "Statistiky, hotovost na konci dne a číslování plateb.",
  "landing.help.eet": "EET a doklady",
  "landing.help.eet.lead":
    "Evidence tržeb přímo z aplikace, pokladní certifikát a doklady pro zákazníky.",
  "landing.help.advanced": "Pokročilé funkce",
  "landing.help.advanced.lead":
    "Více podniků v jedné aplikaci, demo účet na vyzkoušení a AI asistent.",
  "landing.help.breadcrumb": "Kde jste",
  "landing.help.contents": "Obsah",
  "landing.help.updated": "Aktualizováno",
  "landing.help.tip": "Tip",
  "landing.help.warning": "Pozor",
  "landing.help.related": "Související návody",
  "landing.help.previous": "Předchozí návod",
  "landing.help.next": "Další návod",
  "landing.help.contact.title": "Nenašli jste odpověď?",
  "landing.help.contact.body": "Napište nám a poradíme vám.",
  "landing.help.contact.action": "Napsat nám",
  "landing.help.install": "Návod k instalaci",
  "landing.help.search.label": "Hledat v nápovědě",
  "landing.help.search.placeholder": "Hledejte, třeba Fio nebo EET",
  "landing.help.search.guides": "Návody",
  "landing.help.search.sections": "Části návodů",
  "landing.help.search.questions": "Otázky",
  "landing.help.search.empty": "Nic jsme nenašli.",
  "landing.help.tasks": "Časté úkoly:",
  "landing.help.task.install": "Nainstalovat aplikaci",
  "landing.help.task.firstPayment": "Přijmout první platbu",
  "landing.help.task.fio": "Propojit Fio banku",
  "landing.help.task.eet": "Nastavit EET",
  "landing.help.task.refund": "Vrátit peníze",
  "landing.help.task.backup": "Zálohovat účet",
  "landing.help.topics": "Témata",
  "landing.help.otherTopics": "Další témata",
  "landing.help.series.step": "Krok",
  "landing.help.series.next": "Další krok v sérii Začínáme",
  "landing.help.series.continue": "Pokračovat",
  "landing.help.contact.inApp":
    "Napište nám, nebo se zeptejte přímo v aplikaci.",
  "landing.help.contact.inAppAction": "Pomoc v aplikaci",
} as const satisfies Record<keyof typeof enHelp, string>
