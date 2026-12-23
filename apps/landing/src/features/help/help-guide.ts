import { csBill } from "@payky/app-shared/i18n/cs/bill"
import { csCommon } from "@payky/app-shared/i18n/cs/common"
import { csOnboarding } from "@payky/app-shared/i18n/cs/onboarding"
import { csPayment } from "@payky/app-shared/i18n/cs/payment"
import { csSettings } from "@payky/app-shared/i18n/cs/settings"
import { csWithdraw } from "@payky/app-shared/i18n/cs/withdraw"
import { enBill } from "@payky/app-shared/i18n/en/bill"
import { enCommon } from "@payky/app-shared/i18n/en/common"
import { enOnboarding } from "@payky/app-shared/i18n/en/onboarding"
import { enPayment } from "@payky/app-shared/i18n/en/payment"
import { enSettings } from "@payky/app-shared/i18n/en/settings"
import { enWithdraw } from "@payky/app-shared/i18n/en/withdraw"
import { skBill } from "@payky/app-shared/i18n/sk/bill"
import { skCommon } from "@payky/app-shared/i18n/sk/common"
import { skOnboarding } from "@payky/app-shared/i18n/sk/onboarding"
import { skPayment } from "@payky/app-shared/i18n/sk/payment"
import { skSettings } from "@payky/app-shared/i18n/sk/settings"
import { skWithdraw } from "@payky/app-shared/i18n/sk/withdraw"
import type { ShotName } from "@payky/doc-mockups/compose-mockup"
import type { Language } from "@/i18n/resources.ts"

/**
 * The help center's guides (landing/0018), in the order its index lists
 * them and its guides lead on to the next. A guide's address is its slug
 * under the help center's, in every language.
 */
export const helpSlugs = [
  "instalace",
  "zaloha-uctu",
  "pomoc-v-aplikaci",
  "prodej-castkou",
  "prodej-na-ucty",
  "stoly-a-planek",
  "polozky-a-dph",
  "prodej-na-vahu",
  "fio-banka",
  "moneta-money-bank",
  "platba-v-hotovosti",
  "platby-kartou",
  "platby-bitcoinem",
  "spropitne",
  "vraceni-penez",
  "vice-zarizeni",
  "tiskarna-uctenek",
  "prehled-prodeju",
  "statistiky",
  "transakce",
  "podklady-pro-ucetni",
  "nastaveni-eet",
  "doklady",
  "kdy-vystavit-doklad",
  "vzhled-uctenky",
  "uctenka-do-mobilu",
  "cislovani-dokladu",
  "vice-podniku",
  "vice-cinnosti",
  "ai-asistent",
] as const

export type HelpSlug = (typeof helpSlugs)[number]

/** The help center's categories, in the order its index shows them. */
export const helpCategories = [
  "account",
  "selling",
  "payments",
  "devices",
  "reports",
  "eet",
  "advanced",
] as const

export type HelpCategory = (typeof helpCategories)[number]

export const isHelpSlug = (slug: string): slug is HelpSlug =>
  (helpSlugs as ReadonlyArray<string>).includes(slug)

/**
 * A guide's text: brand and host placeholders as the landing's copy has
 * them, `**label**` for a label the app shows, and `[text](target)` for a
 * link, whose target is a guide's slug or an address.
 */
type HelpText = string

export type HelpBlock =
  | { readonly kind: "paragraph"; readonly text: HelpText }
  | { readonly kind: "list"; readonly items: ReadonlyArray<HelpText> }
  | {
      readonly kind: "steps"
      readonly items: ReadonlyArray<{
        readonly text: HelpText
        /** The app's screen at this step, as its documentation captures it. */
        readonly shot?: { readonly name: ShotName; readonly alt: string }
      }>
    }
  | {
      readonly kind: "note"
      readonly tone: "tip" | "warning"
      readonly text: HelpText
    }
  | {
      readonly kind: "faq"
      readonly items: ReadonlyArray<{
        readonly question: string
        readonly answer: HelpText
      }>
    }
  /** Every way to get the app, as the home page offers them. */
  | { readonly kind: "getApp" }

/** Every piece of text a block shows. */
export function blockTexts(block: HelpBlock): ReadonlyArray<string> {
  switch (block.kind) {
    case "paragraph":
    case "note":
      return [block.text]
    case "list":
      return block.items
    case "steps":
      return block.items.map((item) => item.text)
    case "faq":
      return block.items.flatMap((item) => [item.question, item.answer])
    case "getApp":
      return []
  }
}

export interface HelpSection {
  /** The section's anchor, which the guide's contents lead to. */
  readonly id: string
  readonly title: string
  readonly blocks: ReadonlyArray<HelpBlock>
}

export interface HelpArticle {
  /** The guide's heading and the title search results show. */
  readonly title: string
  /** The line under the heading, and the description search results show. */
  readonly description: string
  readonly sections: ReadonlyArray<HelpSection>
}

export interface HelpGuide {
  readonly category: HelpCategory
  /** When the guide last changed, `yyyy-MM-dd`: the page and the sitemap say so. */
  readonly updated: string
  readonly related: ReadonlyArray<HelpSlug>
  readonly content: Readonly<Record<Language, HelpArticle>>
}

const appCopy = {
  cs: {
    ...csBill,
    ...csCommon,
    ...csOnboarding,
    ...csPayment,
    ...csSettings,
    ...csWithdraw,
  },
  en: {
    ...enBill,
    ...enCommon,
    ...enOnboarding,
    ...enPayment,
    ...enSettings,
    ...enWithdraw,
  },
  sk: {
    ...skBill,
    ...skCommon,
    ...skOnboarding,
    ...skPayment,
    ...skSettings,
    ...skWithdraw,
  },
} satisfies Record<Language, Readonly<Record<string, string>>>

type AppLabelKey = keyof typeof appCopy.en

/**
 * A label the app shows, quoted from the app's own copy in `language`, so a
 * renamed button renames the guide too.
 */
export const appLabels =
  (language: Language) =>
  (key: AppLabelKey): HelpText =>
    `**${appCopy[language][key]}**`

/** The app's own text in `language`, unmarked, for a sentence it shows. */
export const appTexts =
  (language: Language) =>
  (key: AppLabelKey): string =>
    appCopy[language][key]
