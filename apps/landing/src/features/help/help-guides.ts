import type { ShotName } from "@payky/doc-mockups/compose-mockup"
import type { StaticImageData } from "next/image"
import { documentPaths } from "@/core/landing-documents.ts"
import { aiAsistent } from "@/features/help/guides/ai-asistent.ts"
import { cislovaniDokladu } from "@/features/help/guides/cislovani-dokladu.ts"
import { doklady } from "@/features/help/guides/doklady.ts"
import { fioBanka } from "@/features/help/guides/fio-banka.ts"
import { instalace } from "@/features/help/guides/instalace.ts"
import { kdyVystavitDoklad } from "@/features/help/guides/kdy-vystavit-doklad.ts"
import { monetaMoneyBank } from "@/features/help/guides/moneta-money-bank.ts"
import { nastaveniEet } from "@/features/help/guides/nastaveni-eet.ts"
import { platbaVHotovosti } from "@/features/help/guides/platba-v-hotovosti.ts"
import { platbyBitcoinem } from "@/features/help/guides/platby-bitcoinem.ts"
import { platbyKartou } from "@/features/help/guides/platby-kartou.ts"
import { podkladyProUcetni } from "@/features/help/guides/podklady-pro-ucetni.ts"
import { polozkyADph } from "@/features/help/guides/polozky-a-dph.ts"
import { pomocVAplikaci } from "@/features/help/guides/pomoc-v-aplikaci.ts"
import { prehledProdeju } from "@/features/help/guides/prehled-prodeju.ts"
import { prodejCastkou } from "@/features/help/guides/prodej-castkou.ts"
import { prodejNaUcty } from "@/features/help/guides/prodej-na-ucty.ts"
import { prodejNaVahu } from "@/features/help/guides/prodej-na-vahu.ts"
import { spropitne } from "@/features/help/guides/spropitne.ts"
import { statistiky } from "@/features/help/guides/statistiky.ts"
import { stolyAPlanek } from "@/features/help/guides/stoly-a-planek.ts"
import { tiskarnaUctenek } from "@/features/help/guides/tiskarna-uctenek.ts"
import { transakce } from "@/features/help/guides/transakce.ts"
import { uctenkaDoMobilu } from "@/features/help/guides/uctenka-do-mobilu.ts"
import { viceCinnosti } from "@/features/help/guides/vice-cinnosti.ts"
import { vicePodniku } from "@/features/help/guides/vice-podniku.ts"
import { viceZarizeni } from "@/features/help/guides/vice-zarizeni.ts"
import { vraceniPenez } from "@/features/help/guides/vraceni-penez.ts"
import { vzhledUctenky } from "@/features/help/guides/vzhled-uctenky.ts"
import { zalohaUctu } from "@/features/help/guides/zaloha-uctu.ts"
import type { HelpGuide, HelpSlug } from "@/features/help/help-guide.ts"
import type { ThemedShot } from "@/features/landing/landing-parts.tsx"
import type { Language } from "@/i18n/resources.ts"

/** Every guide of the help center (landing/0018) by its slug. */
export const helpGuides: Readonly<Record<HelpSlug, HelpGuide>> = {
  instalace,
  "zaloha-uctu": zalohaUctu,
  "vice-podniku": vicePodniku,
  "vice-cinnosti": viceCinnosti,
  "ai-asistent": aiAsistent,
  "pomoc-v-aplikaci": pomocVAplikaci,
  "prodej-castkou": prodejCastkou,
  "prodej-na-ucty": prodejNaUcty,
  "stoly-a-planek": stolyAPlanek,
  "polozky-a-dph": polozkyADph,
  "fio-banka": fioBanka,
  "moneta-money-bank": monetaMoneyBank,
  "platby-bitcoinem": platbyBitcoinem,
  spropitne,
  "vraceni-penez": vraceniPenez,
  "vice-zarizeni": viceZarizeni,
  statistiky,
  "nastaveni-eet": nastaveniEet,
  "platba-v-hotovosti": platbaVHotovosti,
  "platby-kartou": platbyKartou,
  "tiskarna-uctenek": tiskarnaUctenek,
  doklady,
  "kdy-vystavit-doklad": kdyVystavitDoklad,
  "cislovani-dokladu": cislovaniDokladu,
  "uctenka-do-mobilu": uctenkaDoMobilu,
  "vzhled-uctenky": vzhledUctenky,
  "podklady-pro-ucetni": podkladyProUcetni,
  transakce,
  "prehled-prodeju": prehledProdeju,
  "prodej-na-vahu": prodejNaVahu,
}

/** The help center's index in every language; only Finito's landing has one. */
export const helpIndexPaths = (): Readonly<Record<Language, string>> =>
  documentPaths("help")

/** A guide's address on this landing in every language. */
export const helpGuidePaths = (
  slug: HelpSlug
): Readonly<Record<Language, string>> => documentPaths(`help/${slug}`)

/** Every screen the guides show, which `help-shots.test.ts` holds. */
export const helpGuideShots: ReadonlyArray<ShotName> = Object.values(
  helpGuides
).flatMap((guide) =>
  Object.values(guide.content).flatMap((article) =>
    article.sections.flatMap((section) =>
      section.blocks.flatMap((block) =>
        block.kind === "steps"
          ? block.items.flatMap((item) =>
              item.shot === undefined ? [] : [item.shot.name]
            )
          : []
      )
    )
  )
)

/**
 * The native app's screens as its documentation captures them, phone-framed,
 * in the dark theme (`apps/native-app/docs/mockup/<language>/<shot>.webp`)
 * and in the light one (`docs/mockup-light`). Globbed, so a
 * screen not captured yet leaves its step without a picture instead of
 * failing the build; `help-shots.test.ts` fails on it instead.
 */
const mockupFiles = {
  dark: import.meta.glob<{ readonly default: StaticImageData }>(
    "../../../../native-app/docs/mockup/*/*.webp",
    { eager: true }
  ),
  light: import.meta.glob<{ readonly default: StaticImageData }>(
    "../../../../native-app/docs/mockup-light/*/*.webp",
    { eager: true }
  ),
}

const mockupPath = /\/(cs|en|sk)\/([a-z-]+)\.webp$/u

const shotUrl = (
  language: Language,
  shot: ShotName,
  theme: keyof ThemedShot
): string | undefined =>
  Object.entries(mockupFiles[theme]).find(([path]) => {
    const [, pathLanguage, name] = mockupPath.exec(path) ?? []
    return pathLanguage === language && name === shot
  })?.[1].default.src

export const helpShotUrls = (
  language: Language,
  shot: ShotName
): ThemedShot => ({
  light: shotUrl(language, shot, "light"),
  dark: shotUrl(language, shot, "dark"),
})
