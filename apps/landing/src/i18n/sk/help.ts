import type { enHelp } from "../en/help.ts"

/** The help center (landing/0018, landing/0021), on Finito's landing only. */
export const skHelp = {
  "landing.menu.help": "Pomoc",
  "landing.help.meta.title":
    "Pomoc k aplikácii {appName}: návody krok za krokom",
  "landing.help.meta.description":
    "Návody k aplikácii {appName}: inštalácia, predaj na účty a stoly, položky a DPH, prepitné, bitcoin, vrátenie peňazí, viac zariadení a PIN, štatistiky, Fio, MONETA, EET a záloha účtu.",
  "landing.help.title": "Pomoc",
  "landing.help.body":
    "Návody krok za krokom, ako {appName} nainštalovať, nastaviť a používať.",
  "landing.help.all": "Všetky návody",
  "landing.help.heading": "Pomoc k {appNameDat}",
  "landing.help.account": "Účet a aplikácia",
  "landing.help.account.lead":
    "Inštalácia, záloha účtu, prechod na nový telefón a pomoc v aplikácii.",
  "landing.help.startBand.title": "Len začínate?",
  "landing.help.startBand.body":
    "Od inštalácie k prvej platbe za 10 minút. Štyri kroky na jednej stránke, platbu si vyskúšate nanečisto.",
  "landing.help.selling": "Predaj",
  "landing.help.selling.lead":
    "Predaj zadaním sumy, predaj na účty, stoly a plán, položky a kategórie, sadzby DPH a čiarové kódy.",
  "landing.help.payments": "Platby",
  "landing.help.payments.lead":
    "Hotovosť, platby kartou, bankové prevody overené cez Fio a MONETA, bitcoin, prepitné a vrátenie peňazí.",
  "landing.help.devices": "Zariadenia a obsluha",
  "landing.help.devices.lead":
    "Ďalšie telefóny a tablety v podniku, PIN majiteľa, čo smie obsluha a tlačiareň účteniek.",
  "landing.help.reports": "Prehľady",
  "landing.help.reports.lead":
    "Štatistiky, hotovosť na konci dňa a číslovanie platieb.",
  "landing.help.eet": "EET a doklady",
  "landing.help.eet.lead":
    "Evidencia tržieb priamo z aplikácie, pokladničný certifikát a doklady pre zákazníkov.",
  "landing.help.advanced": "Pokročilé funkcie",
  "landing.help.advanced.lead":
    "Viac podnikov v jednej aplikácii, demo účet na vyskúšanie a AI asistent.",
  "landing.help.breadcrumb": "Kde ste",
  "landing.help.contents": "Obsah",
  "landing.help.updated": "Aktualizované",
  "landing.help.tip": "Tip",
  "landing.help.warning": "Pozor",
  "landing.help.related": "Súvisiace návody",
  "landing.help.previous": "Predchádzajúci návod",
  "landing.help.next": "Ďalší návod",
  "landing.help.contact.title": "Nenašli ste odpoveď?",
  "landing.help.contact.body": "Napíšte nám a poradíme vám.",
  "landing.help.contact.action": "Napísať nám",
  "landing.help.search.label": "Hľadať v pomoci",
  "landing.help.search.placeholder": "Hľadajte, napríklad Fio alebo EET",
  "landing.help.search.guides": "Návody",
  "landing.help.search.sections": "Časti návodov",
  "landing.help.search.questions": "Otázky",
  "landing.help.search.empty": "Nič sme nenašli.",
  "landing.help.tasks": "Časté úlohy:",
  "landing.help.task.install": "Nainštalovať aplikáciu",
  "landing.help.task.fio": "Prepojiť Fio banku",
  "landing.help.task.eet": "Nastaviť EET",
  "landing.help.task.refund": "Vrátiť peniaze",
  "landing.help.task.backup": "Zálohovať účet",
  "landing.help.topics": "Témy",
  "landing.help.contact.inApp":
    "Napíšte nám alebo sa opýtajte priamo v aplikácii.",
  "landing.help.contact.inAppAction": "Pomoc v aplikácii",
} as const satisfies Record<keyof typeof enHelp, string>
