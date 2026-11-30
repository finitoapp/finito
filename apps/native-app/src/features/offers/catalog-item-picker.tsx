import type { SharedOwner } from "@evolu/common"
import { catalogItemsQuery } from "@payky/core/modules/catalog-item/catalog-item-queries"
import type { CatalogItemId } from "@payky/core/modules/catalog-item/catalog-item-types"
import { isDiscountPrice } from "@payky/core/modules/catalog-item/catalog-item-utils"
import { addOfferLines } from "@payky/core/modules/offer/offer-actions"
import type { OfferSectionId } from "@payky/core/modules/offer/offer-types"
import { foldDiacritics } from "@payky/core/utils/sql-text-search"
import Check from "lucide-react-native/icons/check"
import Plus from "lucide-react-native/icons/plus"
import { Suspense, useState } from "react"
import { Text, XStack } from "tamagui"
import { EmptyState } from "../../components/empty-state.tsx"
import {
  LibraryPictureSlot,
  libraryPictureUrlReader,
  ROW_PICTURE_SIZE,
} from "../../components/library-picture.tsx"
import { ListSkeleton } from "../../components/list-skeleton.tsx"
import { SearchInput } from "../../components/search-input.tsx"
import { Button } from "../../components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { VerticalNav } from "../../components/vertical-nav.tsx"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useProductLibrary } from "../../hooks/use-product-library.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"

/**
 * The sheet "Add items" opens on a section: the catalog's items, searched
 * by name, each copied into the section by a tap (`addOfferLines`) and then
 * shown as added; it stays open until Done, so several go in at once.
 * Discounts are left out (catalog/0002): a discount has no place on a menu.
 * Each row leads with the item's library picture, as the catalog list's do,
 * and the line copies its library product (offer/0005). `null` keeps it
 * closed.
 */
export function CatalogItemPicker({
  owner,
  sectionId,
  onClose,
}: {
  readonly owner: SharedOwner
  readonly sectionId: OfferSectionId | null
  readonly onClose: () => void
}) {
  return (
    <Dialog
      open={sectionId !== null}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      {sectionId === null ? null : (
        <Picker owner={owner} sectionId={sectionId} onClose={onClose} />
      )}
    </Dialog>
  )
}

function Picker({
  owner,
  sectionId,
  onClose,
}: {
  readonly owner: SharedOwner
  readonly sectionId: OfferSectionId
  readonly onClose: () => void
}) {
  const { t } = useTranslation()
  const [search, setSearch] = useState("")
  return (
    <DialogContent closeLabel={t("dialog.close")}>
      <DialogHeader>
        <DialogTitle>{t("offers.items.add")}</DialogTitle>
      </DialogHeader>
      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder={t("offers.picker.search")}
        clearAriaLabel={t("offers.picker.search.clear")}
      />
      <Suspense fallback={<ListSkeleton rows={3} />}>
        <PickerItems owner={owner} sectionId={sectionId} search={search} />
      </Suspense>
      <DialogFooter>
        <Button label={t("offers.done")} onPress={onClose} />
      </DialogFooter>
    </DialogContent>
  )
}

function PickerItems({
  owner,
  sectionId,
  search,
}: {
  readonly owner: SharedOwner
  readonly sectionId: OfferSectionId
  readonly search: string
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const runToast = useRunToast()
  const { data: catalogItems } = useEvoluQuery(catalogItemsQuery)
  // One read of the library for every row's picture, as the catalog list.
  const productLibrary = useProductLibrary()
  const pictureUrl = libraryPictureUrlReader(productLibrary)
  const picture = (libraryProductId: string | null) =>
    productLibrary.library === undefined ? undefined : (
      <LibraryPictureSlot
        url={pictureUrl(libraryProductId, ROW_PICTURE_SIZE)}
      />
    )
  // The items added since the sheet opened.
  const [added, setAdded] = useState<ReadonlySet<CatalogItemId>>(new Set())

  const offerable = catalogItems.filter(
    (item) => !isDiscountPrice(item.unitAmount)
  )
  if (offerable.length === 0)
    return <EmptyState description={t("offers.picker.noItems")} />

  const term = foldDiacritics(search.trim())
  const shown =
    term === ""
      ? offerable
      : offerable.filter((item) =>
          foldDiacritics(`${item.name} ${item.internalName ?? ""}`).includes(
            term
          )
        )

  const add = (item: (typeof offerable)[number]) => {
    // Shown as added at once; a failure toasts.
    setAdded((current) => new Set(current).add(item.id))
    void runToast(async (run) => {
      await run.ok(
        addOfferLines({
          owner,
          offerSectionId: sectionId,
          // The row as `catalogItemsQuery` reads it, its library product included.
          catalogItems: [item],
        })
      )
    })
  }

  return (
    <VerticalNav
      empty={t("offers.picker.empty")}
      items={shown.map((item) => {
        const label = itemLabel(
          item.name,
          formatMoney(
            { value: item.unitAmount, currency: item.currency },
            locale
          )
        )
        const icon = picture(item.libraryProductId)
        return added.has(item.id)
          ? {
              kind: "static",
              id: item.id,
              label,
              icon,
              accessibilityLabel: t("offers.picker.added", {
                name: item.name,
              }),
              action: <Icon icon={Check} color="primary" />,
            }
          : {
              kind: "button",
              id: item.id,
              label,
              icon,
              accessibilityLabel: t("offers.picker.add", { name: item.name }),
              action: <Icon icon={Plus} color="muted-foreground" />,
              onPress: () => add(item),
            }
      })}
    />
  )
}

/** An item's row: its name, and its price after it. */
const itemLabel = (name: string, price: string) => (
  <XStack items="center" gap={8}>
    <Text
      flex={1}
      minW={0}
      numberOfLines={1}
      fontSize={fontSize.sm}
      lineHeight={fontSize.sm}
      fontWeight={fontWeight.medium}
    >
      {name}
    </Text>
    <Text
      fontSize={fontSize.sm}
      lineHeight={fontSize.sm}
      color="muted-foreground"
    >
      {price}
    </Text>
  </XStack>
)
