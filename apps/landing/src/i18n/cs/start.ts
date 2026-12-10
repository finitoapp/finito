import type { enStart } from "../en/start.ts"

/** Getting started (landing/0021), on Finito's landing only. */
export const csStart = {
  "landing.menu.start": "Začínáme",
  "landing.start.link": "Jak začít krok za krokem",
  "landing.start.meta.title":
    "Začínáme s aplikací {appName}: od instalace k první platbě",
  "landing.start.meta.description":
    "Nainstalujte {appName}, založte podnik, přijměte první platbu QR kódem a zazálohujte účet. Čtyři kroky na jedné stránce, platbu si vyzkoušíte nanečisto.",
} as const satisfies Record<keyof typeof enStart, string>
