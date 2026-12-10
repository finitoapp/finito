import { enCertificate } from "./en/certificate.ts"
import { enCommon } from "./en/common.ts"
import { enHelp } from "./en/help.ts"
import { enLanding } from "./en/landing.ts"
import { enPrivacy } from "./en/privacy.ts"
import { enStart } from "./en/start.ts"
import { enTerminal } from "./en/terminal.ts"
export const en = {
  ...enCommon,
  ...enLanding,
  ...enPrivacy,
  ...enTerminal,
  ...enCertificate,
  ...enHelp,
  ...enStart,
} as const
export type TranslationKey = keyof typeof en
