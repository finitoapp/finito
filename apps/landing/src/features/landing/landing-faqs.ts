import { landingTerminalPaths } from "@/core/landing-site.ts"
import type { TranslationKey } from "@/i18n/resources.ts"

/**
 * A page's questions, which open one at a time (`landing-faq.tsx`) and are
 * also the page's FAQ structured data for search results
 * (`landing-head.ts`), so both say the same.
 */
export interface FaqItem {
  readonly question: TranslationKey
  readonly answer: TranslationKey
}

/**
 * The home page's (landing/0002). The landing that documents the card
 * terminal, Finito's, answers what card payments cost instead of saying they
 * are still to come (landing/0030).
 */
export const homeFaqItems: ReadonlyArray<FaqItem> = [
  {
    question: "landing.faq.catch.question",
    answer:
      landingTerminalPaths === undefined
        ? "landing.faq.catch.answer"
        : "landing.faq.catch.cardAnswer",
  },
  {
    question: "landing.faq.money.question",
    answer: "landing.faq.money.answer",
  },
  {
    question: "landing.faq.eet.question",
    answer: "landing.faq.eet.answer",
  },
  landingTerminalPaths === undefined
    ? {
        question: "landing.faq.terminal.question",
        answer: "landing.faq.terminal.answer",
      }
    : {
        question: "landing.faq.card.question",
        answer: "landing.faq.card.answer",
      },
]

/** The EET page's (landing/0006). */
export const eetFaqItems: ReadonlyArray<FaqItem> = [
  {
    question: "landing.eet.faq.start.question",
    answer: "landing.eet.faq.start.answer",
  },
  {
    question: "landing.eet.faq.fine.question",
    answer: "landing.eet.faq.fine.answer",
  },
  {
    question: "landing.eet.faq.device.question",
    answer: "landing.eet.faq.device.answer",
  },
  {
    question: "landing.eet.faq.offline.question",
    answer: "landing.eet.faq.offline.answer",
  },
  {
    question: "landing.eet.faq.receipt.question",
    answer: "landing.eet.faq.receipt.answer",
  },
  {
    question: "landing.eet.faq.card.question",
    answer: "landing.eet.faq.card.answer",
  },
  {
    question: "landing.eet.faq.bitcoin.question",
    answer: "landing.eet.faq.bitcoin.answer",
  },
  {
    question: "landing.eet.faq.tip.question",
    answer: "landing.eet.faq.tip.answer",
  },
  {
    question: "landing.eet.faq.refund.question",
    answer: "landing.eet.faq.refund.answer",
  },
  {
    question: "landing.eet.faq.certificate.question",
    answer: "landing.eet.faq.certificate.answer",
  },
  {
    question: "landing.eet.faq.units.question",
    answer: "landing.eet.faq.units.answer",
  },
  {
    question: "landing.eet.faq.off.question",
    answer: "landing.eet.faq.off.answer",
  },
  {
    question: "landing.eet.faq.price.question",
    answer: "landing.eet.faq.price.answer",
  },
]

/** The page on how the app works' (landing/0008). */
export const techFaqItems: ReadonlyArray<FaqItem> = (
  [
    "where",
    "read",
    "signup",
    "kyc",
    "lostPhone",
    "lostAll",
    "offline",
    "server",
    "ownRelay",
    "openCode",
  ] as const
).map((id) => ({
  question: `landing.tech.faq.${id}.question` as const,
  answer: `landing.tech.faq.${id}.answer` as const,
}))

/** The card terminal documentation's (landing/0015). */
export const terminalFaqItems: ReadonlyArray<FaqItem> = [
  {
    question: "landing.terminal.faq.otherTerminal.question",
    answer: "landing.terminal.faq.otherTerminal.answer",
  },
  {
    question: "landing.terminal.faq.forgotClosure.question",
    answer: "landing.terminal.faq.forgotClosure.answer",
  },
  {
    question: "landing.terminal.faq.cardNumber.question",
    answer: "landing.terminal.faq.cardNumber.answer",
  },
  {
    question: "landing.terminal.faq.receipts.question",
    answer: "landing.terminal.faq.receipts.answer",
  },
  {
    question: "landing.terminal.faq.login.question",
    answer: "landing.terminal.faq.login.answer",
  },
]
