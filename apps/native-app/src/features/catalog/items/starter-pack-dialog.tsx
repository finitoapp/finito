import {
  finishOnboardingErrorKeys,
  hasUnreadableStarterPrice,
  offeredStarterPacks,
  pickStarterPack,
  type StarterPackPricing,
  type StarterPackState,
  type StarterSource,
  setStarterProductPrice,
  starterItems,
} from "@payky/app-shared/starter-pack"
import {
  libraryLanguage,
  type ProductLibrary,
} from "@payky/core/integrations/product-library/product-library-client"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { getFiatCurrency } from "@payky/core/modules/app-settings/app-settings-utils"
import { createStarterItems } from "@payky/core/modules/catalog-item/catalog-item-actions"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { useState } from "react"
import { useWindowDimensions } from "react-native"
import { Text } from "tamagui"
import { Button } from "../../../components/ui/button.tsx"
import {
  cardMinWindowWidth,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog.tsx"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../../components/ui/toggle-group.tsx"
import { useEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { control, fontSize } from "../../../theme/tokens.ts"
import { StarterPackPrices } from "../../shared/starter-pack-prices.tsx"
import type { WriteQueue } from "../../shared/use-write-queue.ts"

/**
 * The catalog editor's price list for a starter pack or a whole library
 * category (catalog/0011), a sheet on a phone and a centered card 640 wide
 * on a wide window (navigation/0012), only its list scrolling: the title,
 * what a price does and the pack switch stay above it, the hint and the
 * buttons under it. Priced as on onboarding's last step
 * (onboarding/0017): a typed price adds its product, a blank one skips it,
 * one that does not read blocks the button, and the products the catalog
 * has are dimmed without a field. Here the prices are in the account's
 * currency and the VAT is its country's. A pack can be switched for
 * another, the prices typed kept. The button counts the items it adds, is
 * unavailable while that is none, and writes them, their new categories with them, in one batch through the
 * editor's `enqueue`; `onAdded` then names their library products. `null`
 * keeps it closed.
 */
export function StarterPackDialog({
  library,
  source,
  inCatalog,
  enqueue,
  onAdded,
  onClose,
}: {
  readonly library: ProductLibrary
  readonly source: StarterSource | null
  readonly inCatalog: ReadonlySet<string>
  readonly enqueue: WriteQueue
  readonly onAdded: (libraryProductIds: ReadonlySet<string>) => void
  readonly onClose: () => void
}) {
  return (
    <Dialog
      open={source !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      {source === null ? null : (
        <PriceList
          library={library}
          initial={source}
          inCatalog={inCatalog}
          enqueue={enqueue}
          onAdded={onAdded}
          onClose={onClose}
        />
      )}
    </Dialog>
  )
}

function PriceList({
  library,
  initial,
  inCatalog,
  enqueue,
  onAdded,
  onClose,
}: {
  readonly library: ProductLibrary
  readonly initial: StarterSource
  readonly inCatalog: ReadonlySet<string>
  readonly enqueue: WriteQueue
  readonly onAdded: (libraryProductIds: ReadonlySet<string>) => void
  readonly onClose: () => void
}) {
  const { t, language } = useTranslation()
  const runToast = useRunToast()
  const [settings] = useEvoluQuery(settingsQuery).data
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const currency = getFiatCurrency(settings)
  const [starterPack, setStarterPack] = useState<StarterPackState>({
    source: initial,
    prices: {},
  })
  const [pending, setPending] = useState(false)
  const pricing: StarterPackPricing = {
    library,
    starterPack,
    language,
    currency,
    country: legalEntity?.country ?? null,
    inCatalog,
  }
  const items = starterItems(pricing)
  const unreadable = hasUnreadableStarterPrice(pricing)
  const packs = offeredStarterPacks(library, language)
  // A wide window's footer is a row, the hint beside the buttons.
  const footerRow = useWindowDimensions().width >= cardMinWindowWidth

  const addItems = async () => {
    setPending(true)
    const saved = await enqueue(() =>
      runToast(async (run) => {
        const result = await run(createStarterItems({ items, currency }))
        // A product given away for 0 that the account has no VAT rate for
        // (catalog/0001), as on onboarding's last step.
        if (!result.ok) return finishOnboardingErrorKeys[result.error.type]
        return undefined
      })
    )
    setPending(false)
    if (!saved) return
    onAdded(new Set(items.map((item) => item.libraryProductId)))
    onClose()
  }

  const hint = (
    <Text
      flex={footerRow ? 1 : undefined}
      color={unreadable ? "destructive" : "muted-foreground"}
      fontSize={fontSize.sm}
    >
      {t(
        unreadable
          ? "catalog.starterPack.unreadablePrice"
          : "catalog.starterPack.hint"
      )}
    </Text>
  )
  const add = (
    <Button
      label={t("catalog.starterPack.add", { count: items.length })}
      disabled={unreadable || items.length === 0}
      pending={pending}
      onPress={() => void addItems()}
    />
  )
  const cancel = (
    <Button
      variant="outline"
      label={t("catalog.starterPack.cancel")}
      disabled={pending}
      onPress={onClose}
    />
  )

  return (
    <DialogContent closeLabel={t("dialog.close")} size="wide" scroll="body">
      {/* Clear of the close button. */}
      <DialogHeader pr={32}>
        <DialogTitle>
          {initial.kind === "category"
            ? t("catalog.library.addCategory")
            : t("catalog.starterPack.title")}
        </DialogTitle>
        <DialogDescription>
          {t("catalog.starterPack.description")}
        </DialogDescription>
      </DialogHeader>
      {starterPack.source?.kind === "pack" ? (
        <ToggleGroup
          value={starterPack.source.id}
          onValueChange={(packId) =>
            setStarterPack((current) => pickStarterPack(current, packId))
          }
          aria-label={t("catalog.library.packs")}
          variant="outline"
          columns={packs.length > 3 ? 2 : packs.length}
          disabled={pending}
        >
          {packs.map((pack) => (
            <ToggleGroupItem key={pack.id} value={pack.id} minH={control.md}>
              {pack.names[libraryLanguage(language)]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      ) : null}
      <DialogBody>
        <StarterPackPrices
          pricing={pricing}
          disabled={pending}
          onPriceChange={(productId, price) =>
            setStarterPack((current) =>
              setStarterProductPrice(current, productId, price)
            )
          }
        />
      </DialogBody>
      {footerRow ? (
        <DialogFooter flexDirection="row" items="center">
          {hint}
          {cancel}
          {add}
        </DialogFooter>
      ) : (
        <>
          {hint}
          {/* A column drawn bottom up, as web's footer on a phone. */}
          <DialogFooter>
            {cancel}
            {add}
          </DialogFooter>
        </>
      )}
    </DialogContent>
  )
}
