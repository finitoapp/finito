import { csCertificate } from "./cs/certificate.ts"
import { csCommon } from "./cs/common.ts"
import { csHelp } from "./cs/help.ts"
import { csLanding } from "./cs/landing.ts"
import { csPrivacy } from "./cs/privacy.ts"
import { csStart } from "./cs/start.ts"
import { csTerminal } from "./cs/terminal.ts"
import type { TranslationKey } from "./en.ts"
export const cs = {
  ...csCommon,
  ...csLanding,
  ...csPrivacy,
  ...csTerminal,
  ...csCertificate,
  ...csHelp,
  ...csStart,
} as const satisfies Record<TranslationKey, string>
