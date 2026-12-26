import type { BrandId } from "@payky/app-shared/brand"
import type { StaticImageData } from "next/image"
import { landingSite } from "@/core/landing-site.ts"
import type { Language } from "@/i18n/resources.ts"
import finitoCzechAccountingDesktop from "../../../../native-app/docs/desktop/cs/accounting-documents.webp"
import finitoEnglishAccountingDesktop from "../../../../native-app/docs/desktop/en/accounting-documents.webp"
import finitoCzechBillMockup from "../../../../native-app/docs/mockup/cs/bill.webp"
import finitoCzechHomeMockup from "../../../../native-app/docs/mockup/cs/home.webp"
import finitoCzechItemsMockup from "../../../../native-app/docs/mockup/cs/items.webp"
import finitoCzechPaidMockup from "../../../../native-app/docs/mockup/cs/paid.webp"
import finitoCzechPaymentMockup from "../../../../native-app/docs/mockup/cs/payment.webp"
import finitoCzechSplitMockup from "../../../../native-app/docs/mockup/cs/split.webp"
import finitoCzechTableBillMockup from "../../../../native-app/docs/mockup/cs/table-bill.webp"
import finitoCzechTablesMockup from "../../../../native-app/docs/mockup/cs/tables.webp"
import finitoEnglishBillMockup from "../../../../native-app/docs/mockup/en/bill.webp"
import finitoEnglishHomeMockup from "../../../../native-app/docs/mockup/en/home.webp"
import finitoEnglishItemsMockup from "../../../../native-app/docs/mockup/en/items.webp"
import finitoEnglishPaidMockup from "../../../../native-app/docs/mockup/en/paid.webp"
import finitoEnglishPaymentMockup from "../../../../native-app/docs/mockup/en/payment.webp"
import finitoEnglishSplitMockup from "../../../../native-app/docs/mockup/en/split.webp"
import finitoEnglishTableBillMockup from "../../../../native-app/docs/mockup/en/table-bill.webp"
import finitoEnglishTablesMockup from "../../../../native-app/docs/mockup/en/tables.webp"
import finitoSlovakBillMockup from "../../../../native-app/docs/mockup/sk/bill.webp"
import finitoSlovakHomeMockup from "../../../../native-app/docs/mockup/sk/home.webp"
import finitoSlovakItemsMockup from "../../../../native-app/docs/mockup/sk/items.webp"
import finitoSlovakPaidMockup from "../../../../native-app/docs/mockup/sk/paid.webp"
import finitoSlovakPaymentMockup from "../../../../native-app/docs/mockup/sk/payment.webp"
import finitoSlovakSplitMockup from "../../../../native-app/docs/mockup/sk/split.webp"
import finitoSlovakTableBillMockup from "../../../../native-app/docs/mockup/sk/table-bill.webp"
import finitoSlovakTablesMockup from "../../../../native-app/docs/mockup/sk/tables.webp"
import paykyCzechBillMockup from "../../../../web-app/docs/mockup/cs/bill.webp"
import paykyCzechHomeMockup from "../../../../web-app/docs/mockup/cs/home.webp"
import paykyCzechItemsMockup from "../../../../web-app/docs/mockup/cs/items.webp"
import paykyCzechPaidMockup from "../../../../web-app/docs/mockup/cs/paid.webp"
import paykyCzechPaymentMockup from "../../../../web-app/docs/mockup/cs/payment.webp"
import paykyCzechSplitMockup from "../../../../web-app/docs/mockup/cs/split.webp"
import paykyCzechTableBillMockup from "../../../../web-app/docs/mockup/cs/table-bill.webp"
import paykyCzechTablesMockup from "../../../../web-app/docs/mockup/cs/tables.webp"
import paykyEnglishBillMockup from "../../../../web-app/docs/mockup/en/bill.webp"
import paykyEnglishHomeMockup from "../../../../web-app/docs/mockup/en/home.webp"
import paykyEnglishItemsMockup from "../../../../web-app/docs/mockup/en/items.webp"
import paykyEnglishPaidMockup from "../../../../web-app/docs/mockup/en/paid.webp"
import paykyEnglishPaymentMockup from "../../../../web-app/docs/mockup/en/payment.webp"
import paykyEnglishSplitMockup from "../../../../web-app/docs/mockup/en/split.webp"
import paykyEnglishTableBillMockup from "../../../../web-app/docs/mockup/en/table-bill.webp"
import paykyEnglishTablesMockup from "../../../../web-app/docs/mockup/en/tables.webp"
import paykySlovakBillMockup from "../../../../web-app/docs/mockup/sk/bill.webp"
import paykySlovakHomeMockup from "../../../../web-app/docs/mockup/sk/home.webp"
import paykySlovakItemsMockup from "../../../../web-app/docs/mockup/sk/items.webp"
import paykySlovakPaidMockup from "../../../../web-app/docs/mockup/sk/paid.webp"
import paykySlovakPaymentMockup from "../../../../web-app/docs/mockup/sk/payment.webp"
import paykySlovakSplitMockup from "../../../../web-app/docs/mockup/sk/split.webp"
import paykySlovakTableBillMockup from "../../../../web-app/docs/mockup/sk/table-bill.webp"
import paykySlovakTablesMockup from "../../../../web-app/docs/mockup/sk/tables.webp"

/**
 * The app screens the page shows, as each app's `scripts/generate-doc-screenshots.ts`
 * captures them: the web app's for Payky's landing, the native app's for
 * Finito's.
 */
export type MockupScreen =
  | "bill"
  | "home"
  | "items"
  | "paid"
  | "payment"
  | "split"
  | "tableBill"
  | "tables"

/** Every mockup's pixel size, so the page reserves its space before it loads. */
export const mockupWidth = 1164
export const mockupHeight = 2044

export type LandingMockups = Readonly<Record<MockupScreen, StaticImageData>>

const mockupsByBrand: Readonly<
  Record<BrandId, Readonly<Record<Language, LandingMockups>>>
> = {
  payky: {
    cs: {
      bill: paykyCzechBillMockup,
      home: paykyCzechHomeMockup,
      items: paykyCzechItemsMockup,
      paid: paykyCzechPaidMockup,
      payment: paykyCzechPaymentMockup,
      split: paykyCzechSplitMockup,
      tableBill: paykyCzechTableBillMockup,
      tables: paykyCzechTablesMockup,
    },
    en: {
      bill: paykyEnglishBillMockup,
      home: paykyEnglishHomeMockup,
      items: paykyEnglishItemsMockup,
      paid: paykyEnglishPaidMockup,
      payment: paykyEnglishPaymentMockup,
      split: paykyEnglishSplitMockup,
      tableBill: paykyEnglishTableBillMockup,
      tables: paykyEnglishTablesMockup,
    },
    sk: {
      bill: paykySlovakBillMockup,
      home: paykySlovakHomeMockup,
      items: paykySlovakItemsMockup,
      paid: paykySlovakPaidMockup,
      payment: paykySlovakPaymentMockup,
      split: paykySlovakSplitMockup,
      tableBill: paykySlovakTableBillMockup,
      tables: paykySlovakTablesMockup,
    },
  },
  finito: {
    cs: {
      bill: finitoCzechBillMockup,
      home: finitoCzechHomeMockup,
      items: finitoCzechItemsMockup,
      paid: finitoCzechPaidMockup,
      payment: finitoCzechPaymentMockup,
      split: finitoCzechSplitMockup,
      tableBill: finitoCzechTableBillMockup,
      tables: finitoCzechTablesMockup,
    },
    en: {
      bill: finitoEnglishBillMockup,
      home: finitoEnglishHomeMockup,
      items: finitoEnglishItemsMockup,
      paid: finitoEnglishPaidMockup,
      payment: finitoEnglishPaymentMockup,
      split: finitoEnglishSplitMockup,
      tableBill: finitoEnglishTableBillMockup,
      tables: finitoEnglishTablesMockup,
    },
    sk: {
      bill: finitoSlovakBillMockup,
      home: finitoSlovakHomeMockup,
      items: finitoSlovakItemsMockup,
      paid: finitoSlovakPaidMockup,
      payment: finitoSlovakPaymentMockup,
      split: finitoSlovakSplitMockup,
      tableBill: finitoSlovakTableBillMockup,
      tables: finitoSlovakTablesMockup,
    },
  },
}

/** This landing's app, in each language (landing/0013). */
export const mockupsByLanguage = mockupsByBrand[landingSite.brand.id]

/**
 * The languages whose home page shows documents: Finito issues them for a
 * Czech business only (landing/0025, landing/0026).
 */
export type DocumentsLanguage = Exclude<Language, "sk">

/** Accounting's documents of a month in a desktop window, which only Finito has. */
export const accountingDesktops: Readonly<
  Record<DocumentsLanguage, StaticImageData>
> = {
  cs: finitoCzechAccountingDesktop,
  en: finitoEnglishAccountingDesktop,
}

interface MockupBox {
  readonly top: number
  readonly left: number
  readonly width: number
  readonly height: number
}

export interface MockupTap {
  readonly left: number
  readonly top: number
}

/** Where the page's effects sit over a brand's mockups, in percent of the mockup. */
export interface MockupMarks {
  /** The payment mockup's QR card, which the scan line sweeps. */
  readonly qrCard: MockupBox
  /** The paid mockup's check: its centre's height and its width, centred across. */
  readonly paidCheck: { readonly top: number; readonly width: number }
  /** Where a finger taps on a screen, in order: its left and top. */
  readonly taps: Partial<
    Readonly<Record<MockupScreen, ReadonlyArray<MockupTap>>>
  >
}

// Measured on the mockups; the same in every language.
const mockupMarksByBrand: Readonly<Record<BrandId, MockupMarks>> = {
  payky: {
    qrCard: { top: 37.1, left: 21.8, width: 56.4, height: 32 },
    paidCheck: { top: 37.8, width: 15.3 },
    taps: {},
  },
  finito: {
    qrCard: { top: 34.8, left: 19.3, width: 61.3, height: 35 },
    paidCheck: { top: 22.1, width: 11.6 },
    taps: {
      // 5 , 9 and Pay: the amount the screen shows.
      home: [
        { left: 50, top: 55.4 },
        { left: 31.1, top: 69.3 },
        { left: 68.6, top: 62.2 },
        { left: 50, top: 84.5 },
      ],
      // A new item's name and price.
      items: [
        { left: 50, top: 47 },
        { left: 40, top: 51.4 },
      ],
      // Two cappuccinos, a croissant and Pay.
      bill: [
        { left: 32, top: 31.5 },
        { left: 32, top: 31.5 },
        { left: 32, top: 46 },
        { left: 70.5, top: 84.6 },
      ],
      // Two tables with their bills and a new one.
      tables: [
        { left: 29, top: 24 },
        { left: 50, top: 24 },
        { left: 70, top: 85 },
      ],
      tableBill: [
        { left: 32, top: 31.5 },
        { left: 32, top: 46 },
        { left: 50, top: 46 },
      ],
      // One croissant, one cheesecake and Split.
      split: [
        { left: 75.8, top: 68.4 },
        { left: 75.8, top: 74.2 },
        { left: 65.3, top: 84.6 },
      ],
    },
  },
}

export const mockupMarks = mockupMarksByBrand[landingSite.brand.id]

/** `box` as the inline style that places an element over it. */
export const mockupBoxStyle = (box: MockupBox) => ({
  top: `${box.top}%`,
  left: `${box.left}%`,
  width: `${box.width}%`,
  height: `${box.height}%`,
})
