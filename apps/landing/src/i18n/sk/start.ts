import type { enStart } from "../en/start.ts"

/** Getting started (landing/0021), on Finito's landing only. */
export const skStart = {
  "landing.menu.start": "Začíname",
  "landing.start.link": "Ako začať krok za krokom",
  "landing.start.meta.title":
    "Začíname s aplikáciou {appName}: od inštalácie k prvej platbe",
  "landing.start.meta.description":
    "Nainštalujte {appName}, založte podnik, prijmite prvú platbu QR kódom a zazálohujte účet. Štyri kroky na jednej stránke, platbu si vyskúšate nanečisto.",
} as const satisfies Record<keyof typeof enStart, string>
