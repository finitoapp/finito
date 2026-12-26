import type { SaleWayFrame } from "@payky/doc-mockups/sale-way-frames"
import type { StaticImageData } from "next/image"
import { landingSite } from "@/core/landing-site.ts"
import { mockupsByLanguage } from "@/features/landing/landing-mockups.ts"
import type { SaleWaysPhone } from "@/features/landing/landing-sale-ways.tsx"
import type { Language } from "@/i18n/resources.ts"
import filmed from "../../../../native-app/docs/sale-ways/frames.json"

/**
 * One sale of each way in Finito, a picture per tap, as
 * `apps/native-app/scripts/generate-sale-ways-frames.ts` films it (landing/0029).
 */
const files = import.meta.glob<{ readonly default: StaticImageData }>(
  "../../../../native-app/docs/sale-ways/*/*.webp",
  { eager: true }
)

const filmedByLanguage = filmed as Readonly<
  Record<Language, Readonly<Record<string, ReadonlyArray<SaleWayFrame>>>>
>

const finitoFrames = (language: Language): SaleWaysPhone["frames"] =>
  Object.fromEntries(
    Object.entries(filmedByLanguage[language]).map(([step, frames]) => [
      step,
      frames.map(({ file, ...frame }) => {
        const path = `../../../../native-app/docs/sale-ways/${language}/${file}.webp`
        const image = files[path]
        if (image === undefined) throw new Error(`No picture ${path}.`)
        return { ...frame, src: image.default.src }
      }),
    ])
  )

/** Payky's phone holds one screen per step: the web app's are not filmed. */
function paykyFrames(language: Language): SaleWaysPhone["frames"] {
  const mockups = mockupsByLanguage[language]
  const payment = [{ src: mockups.payment.src, shows: "qr" }] as const
  const bill = [{ src: mockups.bill.src }]
  const paid = [{ src: mockups.paid.src, shows: "check" }] as const
  return {
    "amount-1": [{ src: mockups.home.src }],
    "amount-2": payment,
    "amount-3": paid,
    "bill-1": bill,
    "bill-2": bill,
    "bill-3": payment,
    "tables-1": [{ src: mockups.tables.src }],
    "tables-2": [{ src: mockups.tableBill.src }],
    "tables-3": [{ src: mockups.split.src }],
    "tables-4": paid,
  }
}

/** What the phone plays in each step of the ways of selling. */
export const saleWaysFrames = (language: Language) =>
  landingSite.brand.id === "finito"
    ? finitoFrames(language)
    : paykyFrames(language)
