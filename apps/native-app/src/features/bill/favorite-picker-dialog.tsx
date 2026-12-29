import { catalogItemPrice } from "@payky/app-shared/catalog-item-price"
import type { CatalogCategoryId } from "@payky/core/modules/catalog-category/catalog-category-types"
import type { CatalogItemRow } from "@payky/core/modules/catalog-item/catalog-item"
import { getStaffDisplayName } from "@payky/core/modules/catalog-item/catalog-item-utils"
import { setItemFavorite } from "@payky/core/modules/catalog-item/favorite-item-actions"
import type { NonEmptyString255 } from "@payky/core/modules/shared/schema"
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
import { useInlineChoice } from "../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { control, fontSize, fontWeight } from "../../theme/tokens.ts"
import { catalogItemSections } from "../shared/catalog-item-sections.ts"
import type { WriteQueue } from "../shared/use-write-queue.ts"

interface FavoritePickerProps {
  /** The catalog items of the bill's currency. */
  readonly items: ReadonlyArray<CatalogItemRow>
  /** In their order. */
  readonly categories: ReadonlyArray<{
    readonly id: CatalogCategoryId
    readonly name: NonEmptyString255
  }>
  readonly pictureUrlOf: (item: CatalogItemRow) => string | undefined
  /** The bill's one queue for writes of its favorites. */
  readonly enqueue: WriteQueue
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
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <FavoritePickerContent {...props} onDone={() => onOpenChange(false)} />
    </Dialog>
  )
}

/** Mounted while the dialog is, so each opening starts without a search. */
function FavoritePickerContent({
  items,
  categories,
  pictureUrlOf,
  enqueue,
  onDone,
}: FavoritePickerProps & {
  readonly onDone: () => void
}) {
  const { t } = useTranslation()
  const { height } = useWindowDimensions()
  const [search, setSearch] = useState("")
  const deferredSearch = useDeferredValue(search)
  const sections = useMemo(
    () =>
      catalogItemSections({ items, categories, search: deferredSearch }).filter(
        (section) => section.data.length > 0
      ),
    [items, categories, deferredSearch]
  )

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
              count: items.filter((item) => item.favoriteSortOrder !== null)
                .length,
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
        initialNumToRender={12}
        windowSize={7}
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) =>
          sections.length > 1 ? (
            <ListGroupLabel>
              {section.category?.name ?? t("bill.category.uncategorized")}
            </ListGroupLabel>
          ) : null
        }
        renderItem={({ item }) => (
          <FavoriteRow
            item={item}
            pictureUrl={pictureUrlOf(item)}
            enqueue={enqueue}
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
  enqueue,
}: {
  readonly item: CatalogItemRow
  readonly pictureUrl: string | undefined
  readonly enqueue: WriteQueue
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const runToast = useRunToast()
  const { value: favorite, choose } = useInlineChoice(
    item.favoriteSortOrder !== null,
    (next) =>
      enqueue(() =>
        runToast(async (run) => {
          await run.ok(setItemFavorite({ id: item.id, favorite: next }))
        })
      )
  )
  return (
    <ListItemFrame
      gap={12}
      minH={control.lg}
      px={16}
      py={6}
      bg={pressFillClause({ rest: "transparent", pressed: "neutral-soft" })}
      cursor="web:pointer"
      onPress={() => void choose(!favorite)}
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
