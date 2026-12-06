import {
  hasUnreadableStarterPrice,
  offeredStarterPacks,
  onboardingStarterPackPricing,
  pickStarterPack,
  type StarterPackState,
  setStarterProductPrice,
  starterPackAddCount,
} from "@payky/app-shared/starter-pack"
import type { ProductLibrary } from "@payky/core/integrations/product-library/product-library-client"
import { libraryLanguage } from "@payky/core/integrations/product-library/product-library-client"
import { Text, YStack } from "tamagui"
import { Card, CardContent } from "../../components/ui/card.tsx"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../components/ui/toggle-group.tsx"
import { useTranslation } from "../../hooks/use-translation.ts"
import { control, fontSize, fontWeight } from "../../theme/tokens.ts"
import { StarterPackPrices } from "../shared/starter-pack-prices.tsx"

/** "Start empty" in the pack choice; a library id is never empty. */
const START_EMPTY = ""

/**
 * "Start with a menu" on onboarding's last step, under "Bills"
 * (onboarding/0017): the library's starter packs, named in the device
 * language, beside "Start empty", the initial choice; a picked pack lists
 * its products to price in the onboarding currency (`StarterPackPrices`),
 * and says how many of them finishing adds. The page keeps Finish
 * unavailable while a typed price does not read (`canFinishOnboarding`), so
 * this section says so; and while the pack picked is one a fresher library
 * no longer offers (`isPickedStarterPackUnavailable`), it asks for another
 * pick, which "Start empty" answers too. Finito only for now: starter packs
 * land in Finito first.
 */
export function StarterPackSection({
  library,
  starterPack,
  unavailable,
  pending,
  onStarterPackChange,
}: {
  readonly library: ProductLibrary
  readonly starterPack: StarterPackState
  /** The pack picked is no longer offered. */
  readonly unavailable: boolean
  readonly pending: boolean
  readonly onStarterPackChange: (
    update: (current: StarterPackState) => StarterPackState
  ) => void
}) {
  const { language, t } = useTranslation()
  const packs = offeredStarterPacks(library, language)
  const pricing = onboardingStarterPackPricing({
    library,
    starterPack,
    language,
  })
  const listed = starterPack.source !== null && !unavailable
  return (
    <YStack gap={12}>
      <YStack gap={4} px={4}>
        <Text
          fontSize={fontSize.base}
          lineHeight={fontSize.base}
          fontWeight={fontWeight.semibold}
          role="heading"
          aria-level={2}
        >
          {t("onboarding.starterPack.title")}
        </Text>
        <Text color="muted-foreground" fontSize={fontSize.sm}>
          {t("onboarding.starterPack.description")}
        </Text>
      </YStack>
      <ToggleGroup
        value={starterPack.source?.id ?? START_EMPTY}
        onValueChange={(packId) =>
          onStarterPackChange((current) =>
            pickStarterPack(current, packId === START_EMPTY ? null : packId)
          )
        }
        aria-label={t("onboarding.starterPack.title")}
        variant="outline"
        columns={2}
        disabled={pending}
      >
        <ToggleGroupItem value={START_EMPTY} minH={control.md}>
          {t("onboarding.starterPack.empty")}
        </ToggleGroupItem>
        {packs.map((pack) => (
          <ToggleGroupItem key={pack.id} value={pack.id} minH={control.md}>
            {pack.names[libraryLanguage(language)]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {listed ? (
        <Card size="sm">
          <CardContent>
            <StarterPackPrices
              pricing={pricing}
              disabled={pending}
              onPriceChange={(productId, price) =>
                onStarterPackChange((current) =>
                  setStarterProductPrice(current, productId, price)
                )
              }
            />
          </CardContent>
        </Card>
      ) : null}
      {unavailable ? (
        <Text px={4} color="muted-foreground" fontSize={fontSize.sm}>
          {t("onboarding.starterPack.unavailable")}
        </Text>
      ) : null}
      {listed ? (
        <Text
          px={4}
          color={
            hasUnreadableStarterPrice(pricing)
              ? "destructive"
              : "muted-foreground"
          }
          fontSize={fontSize.sm}
        >
          {hasUnreadableStarterPrice(pricing)
            ? t("catalog.starterPack.unreadablePrice")
            : t("onboarding.starterPack.addCount", {
                count: starterPackAddCount(pricing),
              })}
        </Text>
      ) : null}
    </YStack>
  )
}
