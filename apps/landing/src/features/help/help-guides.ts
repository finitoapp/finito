import type { ShotName } from "@payky/doc-mockups/compose-mockup"
import { landingHelpPaths } from "@/core/landing-site.ts"
import { aiAsistent } from "@/features/help/guides/ai-asistent.ts"
import { cislovaniPlateb } from "@/features/help/guides/cislovani-plateb.ts"
import { doklady } from "@/features/help/guides/doklady.ts"
import { fioBanka } from "@/features/help/guides/fio-banka.ts"
import { instalace } from "@/features/help/guides/instalace.ts"
import { monetaMoneyBank } from "@/features/help/guides/moneta-money-bank.ts"
import { nastaveniEet } from "@/features/help/guides/nastaveni-eet.ts"
import { platbaVHotovosti } from "@/features/help/guides/platba-v-hotovosti.ts"
import { platbyBitcoinem } from "@/features/help/guides/platby-bitcoinem.ts"
import { platbyKartou } from "@/features/help/guides/platby-kartou.ts"
import { polozkyADph } from "@/features/help/guides/polozky-a-dph.ts"
import { pomocVAplikaci } from "@/features/help/guides/pomoc-v-aplikaci.ts"
import { prodejCastkou } from "@/features/help/guides/prodej-castkou.ts"
import { prodejNaUcty } from "@/features/help/guides/prodej-na-ucty.ts"
import { prvniPlatba } from "@/features/help/guides/prvni-platba.ts"
import { prvniSpusteni } from "@/features/help/guides/prvni-spusteni.ts"
import { spropitne } from "@/features/help/guides/spropitne.ts"
import { statistiky } from "@/features/help/guides/statistiky.ts"
import { stolyAPlanek } from "@/features/help/guides/stoly-a-planek.ts"
import { tiskarnaUctenek } from "@/features/help/guides/tiskarna-uctenek.ts"
import { vicePodniku } from "@/features/help/guides/vice-podniku.ts"
import { viceZarizeni } from "@/features/help/guides/vice-zarizeni.ts"
import { vraceniPenez } from "@/features/help/guides/vraceni-penez.ts"
import { zalohaUctu } from "@/features/help/guides/zaloha-uctu.ts"
import type { HelpGuide, HelpSlug } from "@/features/help/help-guide.ts"
import type { Language } from "@/i18n/resources.ts"

/**
 * Every guide of the help center (landing/0018) by its slug.
 * ponytail: all of them ship in the client bundle; load each page's own
 * through a non-eager `import.meta.glob` once that weighs.
 */
export const helpGuides: Readonly<Record<HelpSlug, HelpGuide>> = {
  instalace,
  "prvni-spusteni": prvniSpusteni,
  "prvni-platba": prvniPlatba,
  "zaloha-uctu": zalohaUctu,
  "vice-podniku": vicePodniku,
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
  "cislovani-plateb": cislovaniPlateb,
  "nastaveni-eet": nastaveniEet,
  "platba-v-hotovosti": platbaVHotovosti,
  "platby-kartou": platbyKartou,
  "tiskarna-uctenek": tiskarnaUctenek,
  doklady,
}

/** The help center's index in every language; only Finito's landing has one. */
export function helpIndexPaths(): Readonly<Record<Language, string>> {
  if (landingHelpPaths === undefined) {
    throw new Error("This landing has no help center.")
  }
  return landingHelpPaths
}

/** A guide's address in every language: its slug under the help center's `index`. */
export const guidePathsUnder = (
  index: Readonly<Record<Language, string>>,
  slug: HelpSlug
): Readonly<Record<Language, string>> => ({
  cs: `${index.cs}/${slug}`,
  en: `${index.en}/${slug}`,
  sk: `${index.sk}/${slug}`,
})

/** A guide's address on this landing in every language. */
export const helpGuidePaths = (
  slug: HelpSlug
): Readonly<Record<Language, string>> => guidePathsUnder(helpIndexPaths(), slug)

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
 * The native app's screens as its documentation captures them, phone-framed
 * (`apps/native-app/docs/mockup/<language>/<shot>.webp`). Globbed, so a
 * screen not captured yet leaves its step without a picture instead of
 * failing the build; `help-shots.test.ts` fails on it instead.
 */
const mockupFiles = import.meta.glob<string>(
  "../../../../native-app/docs/mockup/*/*.webp",
  { eager: true, import: "default" }
)

const mockupPath = /\/mockup\/(cs|en|sk)\/([a-z-]+)\.webp$/u

export const helpShotUrl = (
  language: Language,
  shot: ShotName
): string | undefined =>
  Object.entries(mockupFiles).find(([path]) => {
    const [, pathLanguage, name] = mockupPath.exec(path) ?? []
    return pathLanguage === language && name === shot
  })?.[1]
