import { catalogItemPrice } from "@payky/app-shared/catalog-item-price"
import type { CatalogItemRow } from "@payky/core/modules/catalog-item/catalog-item"
import { getStaffDisplayName } from "@payky/core/modules/catalog-item/catalog-item-utils"
import { setItemFavorite } from "@payky/core/modules/catalog-item/favorite-item-actions"
import Pencil from "lucide-react-native/icons/pencil"
import Star from "lucide-react-native/icons/star"
import StarOff from "lucide-react-native/icons/star-off"
import { useState } from "react"
import { Text, XStack, YStack } from "tamagui"
import { LibraryPicture } from "../../components/library-picture.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../../components/ui/dialog.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { VerticalNav } from "../../components/vertical-nav.tsx"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import type { WriteQueue } from "../shared/use-write-queue.ts"

interface ShownItem {
  readonly item: CatalogItemRow
  readonly categoryName: string | undefined
  readonly pictureUrl: string | undefined
}

/**
 * What a long press on a bill's brick opens (navigation/0025): the item
 * added to or taken off the favorites (catalog/0023), and its form. Either
 * closes the dialog at once; a failed write toasts. The caller asks for the
 * `catalog` permission before opening it. Finito only.
 */
export function FavoriteItemDialog({
  item,
  categoryName,
  pictureUrl,
  enqueue,
  onClose,
  onEditItem,
}: {
  /** `null` while closed. */
  readonly item: CatalogItemRow | null
  /** `undefined` for an item without a category. */
  readonly categoryName: string | undefined
  readonly pictureUrl: string | undefined
  /** The bill's one queue for writes of its favorites. */
  readonly enqueue: WriteQueue
  readonly onClose: () => void
  readonly onEditItem: (item: CatalogItemRow) => void
}) {
  // The last item stays while the closed dialog slides out, also once its
  // own write has landed.
  const [shown, setShown] = useState<ShownItem | null>(null)
  if (
    item !== null &&
    (item !== shown?.item ||
      categoryName !== shown.categoryName ||
      pictureUrl !== shown.pictureUrl)
  )
    setShown({ item, categoryName, pictureUrl })

  return (
    <Dialog
      open={item !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      {shown === null ? null : (
        <FavoriteItemContent
          {...shown}
          enqueue={enqueue}
          onClose={onClose}
          onEditItem={onEditItem}
        />
      )}
    </Dialog>
  )
}

function FavoriteItemContent({
  item,
  categoryName,
  pictureUrl,
  enqueue,
  onClose,
  onEditItem,
}: ShownItem & {
  readonly enqueue: WriteQueue
  readonly onClose: () => void
  readonly onEditItem: (item: CatalogItemRow) => void
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const runToast = useRunToast()
  const favorite = item.favoriteSortOrder !== null
  const price = catalogItemPrice(item, t, (money) => formatMoney(money, locale))

  const toggle = () => {
    onClose()
    void enqueue(() =>
      runToast(async (run) => {
        await run.ok(setItemFavorite({ id: item.id, favorite: !favorite }))
      })
    )
  }

  return (
    <DialogContent closeLabel={t("dialog.close")}>
      {/* Clear of the close button. */}
      <XStack items="center" gap={12} pr={32}>
        <LibraryPicture url={pictureUrl} size={48} />
        <YStack flex={1} minW={0} gap={4}>
          <DialogTitle numberOfLines={2}>
            {getStaffDisplayName(item)}
          </DialogTitle>
          <DialogDescription>
            {categoryName === undefined ? price : `${categoryName} · ${price}`}
          </DialogDescription>
        </YStack>
      </XStack>
      <VerticalNav
        items={[
          {
            kind: "button",
            id: "favorite",
            icon: (
              <Icon icon={favorite ? StarOff : Star} color="muted-foreground" />
            ),
            label: favorite ? (
              t("bill.favorites.item.remove")
            ) : (
              <YStack gap={4}>
                <Text
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                  fontWeight={fontWeight.medium}
                >
                  {t("bill.favorites.item.add")}
                </Text>
                <Text
                  fontSize={fontSize.xs}
                  lineHeight={fontSize.xs}
                  color="muted-foreground"
                >
                  {t("bill.favorites.item.add.description")}
                </Text>
              </YStack>
            ),
            accessibilityLabel: t(
              favorite
                ? "bill.favorites.item.remove"
                : "bill.favorites.item.add"
            ),
            disableAction: true,
            onPress: toggle,
          },
          {
            kind: "button",
            id: "edit",
            icon: <Icon icon={Pencil} color="muted-foreground" />,
            label: t("bill.favorites.item.edit"),
            disableAction: true,
            onPress: () => onEditItem(item),
          },
        ]}
      />
    </DialogContent>
  )
}
