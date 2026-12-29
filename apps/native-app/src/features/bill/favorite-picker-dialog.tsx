import { catalogItemPrice } from "@payky/app-shared/catalog-item-price"
import type { CatalogCategoryId } from "@payky/core/modules/catalog-category/catalog-category-types"
import type { CatalogItemRow } from "@payky/core/modules/catalog-item/catalog-item"
import type { CatalogItemId } from "@payky/core/modules/catalog-item/catalog-item-types"
import { getStaffDisplayName } from "@payky/core/modules/catalog-item/catalog-item-utils"
import { setItemFavorite } from "@payky/core/modules/catalog-item/favorite-item-actions"
import Star from "lucide-react-native/icons/star"
import { memo, useDeferredValue, useMemo, useState } from "react"
import { SectionList, useWindowDimensions } from "react-native"
import { Text, View, XStack, YStack } from "tamagui"
import { ListItemFrame } from "tamagui/unstyled"
import { EmptyState } from "../../components/empty-state.tsx"
import { LibraryPictureSlot } from "../../components/library-picture.tsx"
import { SearchInput } from "../../components/search-input.tsx"
import { ListGroupLabel } from "../../components/section.tsx"
import { Button } from "../../components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogListScroll,
  DialogTitle,
} from "../../components/ui/dialog.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { pressFillClause } from "../../components/ui/press-fill.tsx"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { control, fontSize, fontWeight } from "../../theme/tokens.ts"
import { useWriteQueue } from "../shared/use-write-queue.ts"
import { favoritePickerSections } from "./favorite-picker-sections.ts"

interface FavoritePickerProps {
  /** The catalog items of the bill's currency. */
  readonly items: ReadonlyArray<CatalogItemRow>
  /** In their order. */
  readonly categories: ReadonlyArray<{
    readonly id: CatalogCategoryId
    readonly name: string
  }>
  readonly pictureUrlOf: (item: CatalogItemRow) => string | undefined
}

/** A press whose write has not landed yet. */
interface PendingPress {
  readonly favorite: boolean
}

/**
 * Picks the bill's favorites (catalog/0023) out of the whole catalog: a
 * press on an item adds it after the last one or takes it off at once. The
 * list alone scrolls and draws only the rows near the screen, for a catalog
 * can hold thousands. The caller asks for the `catalog` permission before
 * opening it. Finito only.
 */
export function FavoritePickerDialog({
  open,
  onOpenChange,
  ...props
}: FavoritePickerProps & {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}) {
  const runToast = useRunToast()
  // Kept over closing and reopening the dialog: presses are written one
  // after another, as two at once would take the same place.
  const enqueue = useWriteQueue()
  const [pending, setPending] = useState<
    ReadonlyMap<CatalogItemId, PendingPress>
  >(new Map())

  // The star shows the press until its write lands, or fails with a toast;
  // an item pressed again meanwhile waits for its last write.
  const setFavorite = async (id: CatalogItemId, favorite: boolean) => {
    const press: PendingPress = { favorite }
    setPending((current) => new Map(current).set(id, press))
    await enqueue(() =>
      runToast(async (run) => {
        await run.ok(setItemFavorite({ id, favorite }))
      })
    )
    setPending((current) =>
      current.get(id) === press
        ? new Map([...current].filter(([other]) => other !== id))
        : current
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <FavoritePickerContent
        {...props}
        pending={pending}
        onFavoriteChange={(id, favorite) => void setFavorite(id, favorite)}
        onDone={() => onOpenChange(false)}
      />
    </Dialog>
  )
}

/** Mounted while the dialog is, so each opening starts without a search. */
function FavoritePickerContent({
  items,
  categories,
  pictureUrlOf,
  pending,
  onFavoriteChange,
  onDone,
}: FavoritePickerProps & {
  readonly pending: ReadonlyMap<CatalogItemId, PendingPress>
  readonly onFavoriteChange: (id: CatalogItemId, favorite: boolean) => void
  readonly onDone: () => void
}) {
  const { t } = useTranslation()
  const { height } = useWindowDimensions()
  const [search, setSearch] = useState("")
  const deferredSearch = useDeferredValue(search)
  const sections = useMemo(
    () => favoritePickerSections({ items, categories, search: deferredSearch }),
    [items, categories, deferredSearch]
  )
  const isFavorite = (item: CatalogItemRow) =>
    pending.get(item.id)?.favorite ?? item.favoriteSortOrder !== null

  return (
    <DialogContent closeLabel={t("dialog.close")} size="wide" scroll="body">
      {/* Clear of the close button. */}
      <DialogHeader pr={32}>
        <DialogTitle>{t("bill.favorites.choose")}</DialogTitle>
        <XStack gap={12} justify="space-between">
          <DialogDescription flex={1}>
            {t("bill.favorites.picker.description")}
          </DialogDescription>
          <DialogDescription>
            {t("bill.favorites.picker.selected", {
              count: items.filter(isFavorite).length,
            })}
          </DialogDescription>
        </XStack>
      </DialogHeader>
      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder={t("bill.search")}
        clearAriaLabel={t("bill.search.clear.aria")}
      />
      <SectionList
        // With the header, the search and Done, some 80 % of the window; it
        // keeps its height while a search narrows it and gives way on a low
        // window. Its rows reach the dialog's sides.
        style={{
          height: height * 0.6,
          flexGrow: 0,
          flexShrink: 1,
          marginHorizontal: -16,
        }}
        renderScrollComponent={(props) => <DialogListScroll {...props} />}
        sections={sections}
        keyExtractor={(item) => item.id}
        extraData={pending}
        initialNumToRender={12}
        windowSize={7}
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) =>
          sections.length > 1 ? (
            <ListGroupLabel>
              {section.name ?? t("bill.category.uncategorized")}
            </ListGroupLabel>
          ) : null
        }
        renderItem={({ item }) => (
          <FavoriteRow
            item={item}
            pictureUrl={pictureUrlOf(item)}
            favorite={isFavorite(item)}
            onFavoriteChange={onFavoriteChange}
          />
        )}
        ListEmptyComponent={<EmptyState description={t("bill.emptySearch")} />}
      />
      <DialogFooter>
        <Button size="lg" label={t("bill.favorites.done")} onPress={onDone} />
      </DialogFooter>
    </DialogContent>
  )
}

/** Its fill snaps on, as every list row's (design/0004). */
const FavoriteRow = memo(function FavoriteRow({
  item,
  pictureUrl,
  favorite,
  onFavoriteChange,
}: {
  readonly item: CatalogItemRow
  readonly pictureUrl: string | undefined
  readonly favorite: boolean
  readonly onFavoriteChange: (id: CatalogItemId, favorite: boolean) => void
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  return (
    <ListItemFrame
      gap={12}
      minH={control.lg}
      px={16}
      py={6}
      bg={pressFillClause({ rest: "transparent", pressed: "neutral-soft" })}
      cursor="web:pointer"
      onPress={() => onFavoriteChange(item.id, !favorite)}
      accessible
      role="checkbox"
      aria-checked={favorite}
    >
      <LibraryPictureSlot url={pictureUrl} />
      <YStack flex={1} minW={0} gap={4}>
        <Text
          numberOfLines={1}
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.semibold}
        >
          {getStaffDisplayName(item)}
        </Text>
        <Text
          numberOfLines={1}
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
        >
          {catalogItemPrice(item, t, (money) => formatMoney(money, locale))}
        </Text>
      </YStack>
      <View shrink={0}>
        <Icon
          icon={Star}
          color={favorite ? "accent-text" : "muted-foreground"}
          filled={favorite}
        />
      </View>
    </ListItemFrame>
  )
})
