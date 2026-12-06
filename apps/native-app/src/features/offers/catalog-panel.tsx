import type { InferRow, SharedOwner } from "@evolu/common"
import { catalogCategoriesQuery } from "@payky/core/modules/catalog-category/catalog-category-queries"
import { catalogItemsQuery } from "@payky/core/modules/catalog-item/catalog-item-queries"
import type { CatalogItemId } from "@payky/core/modules/catalog-item/catalog-item-types"
import {
  addOfferLines,
  addOfferSection,
} from "@payky/core/modules/offer/offer-actions"
import type { OfferSectionId } from "@payky/core/modules/offer/offer-types"
import { offerCatalogItemIds } from "@payky/core/modules/offer/offer-utils"
import {
  type NonEmptyString255,
  NonEmptyString255Schema,
} from "@payky/core/modules/shared/schema"
import { foldDiacritics } from "@payky/core/utils/sql-text-search"
import Check from "lucide-react-native/icons/check"
import ListPlus from "lucide-react-native/icons/list-plus"
import Plus from "lucide-react-native/icons/plus"
import { Suspense, useLayoutEffect, useRef, useState } from "react"
import { Platform, ScrollView } from "react-native"
import { Text, XStack, YStack } from "tamagui"
import { EmptyState } from "../../components/empty-state.tsx"
import {
  LibraryPictureSlot,
  libraryPictureUrlReader,
  ROW_PICTURE_SIZE,
} from "../../components/library-picture.tsx"
import { ListSkeleton } from "../../components/list-skeleton.tsx"
import { SearchInput } from "../../components/search-input.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import {
  VerticalNav,
  type VerticalNavItem,
} from "../../components/vertical-nav.tsx"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useProductLibrary } from "../../hooks/use-product-library.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import type { WriteQueue } from "../shared/use-write-queue.ts"
import {
  type CatalogSection,
  catalogItemMatches,
  catalogSections,
} from "./catalog-sections.ts"
import type { OfferDetail } from "./offer-line-dialog.tsx"

type CatalogItemRow = InferRow<typeof catalogItemsQuery>

/**
 * The catalog to build an offer from (offer/0012): searched by name, grouped
 * by category (`catalogSections`), the uncategorized last under "Other",
 * discounts left out (catalog/0002). Each category's first row adds the
 * items of it not yet in the offer to the section named after it; an item
 * tap adds that item to `targetSectionId`, or, with none, to the section
 * named after its category; either makes that section when the offer has
 * none. Items already in the offer are checked and not added again, nor by
 * their category. Each row leads with the item's library picture, which the
 * line copies (offer/0005). Every write goes through the editor's `enqueue`,
 * one after another with its other appends.
 *
 * `fill` takes the height it is given and scrolls the list under the
 * search, for a side panel; without it the list runs on, inside the sheet
 * that scrolls it.
 */
export function CatalogPanel({
  owner,
  offer,
  targetSectionId,
  enqueue,
  fill = false,
}: {
  readonly owner: SharedOwner
  readonly offer: OfferDetail
  readonly targetSectionId: OfferSectionId | null
  readonly enqueue: WriteQueue
  readonly fill?: boolean
}) {
  const { t } = useTranslation()
  const [search, setSearch] = useState("")
  const list = (
    <Suspense fallback={<ListSkeleton rows={3} />}>
      <CatalogGroups
        owner={owner}
        offer={offer}
        targetSectionId={targetSectionId}
        enqueue={enqueue}
        search={search}
      />
    </Suspense>
  )
  return (
    <YStack gap={16} {...(fill ? { flex: 1, minH: 0 } : {})}>
      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder={t("offers.picker.search")}
        clearAriaLabel={t("offers.picker.search.clear")}
      />
      {fill ? (
        <ScrollView
          // The web's 5 px scrollbar (`web-styles.web.ts`) sits at the
          // scroll's end, right against the list: reaching 9 px into the
          // panel's 12 px end padding, with the list padded 4, it sits in
          // the middle of what is left to the window's edge, and the list
          // still ends where the search above it does.
          style={[{ flex: 1 }, Platform.OS === "web" && { marginRight: -9 }]}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            gap: 16,
            paddingBottom: 16,
            paddingRight: Platform.OS === "web" ? 4 : 0,
          }}
        >
          {list}
        </ScrollView>
      ) : (
        list
      )}
    </YStack>
  )
}

function CatalogGroups({
  owner,
  offer,
  targetSectionId,
  enqueue,
  search,
}: {
  readonly owner: SharedOwner
  readonly offer: OfferDetail
  readonly targetSectionId: OfferSectionId | null
  readonly enqueue: WriteQueue
  readonly search: string
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const runToast = useRunToast()
  usePreloadEvoluQueries([catalogItemsQuery, catalogCategoriesQuery])
  const items = useEvoluQuery(catalogItemsQuery).data
  const categories = useEvoluQuery(catalogCategoriesQuery).data
  // One read of the library for every row's picture, as the catalog list.
  const productLibrary = useProductLibrary()
  const pictureUrl = libraryPictureUrlReader(productLibrary)
  const picture = (libraryProductId: string | null) =>
    productLibrary.library === undefined ? undefined : (
      <LibraryPictureSlot
        url={pictureUrl(libraryProductId, ROW_PICTURE_SIZE)}
      />
    )
  // Marked at once, until the offer reads the new lines back or the write
  // fails, so a line deleted later leaves its item unmarked.
  const [added, setAdded] = useState<ReadonlySet<CatalogItemId>>(new Set())
  const offerItemIds = offerCatalogItemIds(offer)
  // Each write reads the offer as it is by then (`latest`), so a second
  // item of a new category finds the section the first one made (`made`,
  // until the offer reads it back) rather than making its own.
  const latest = useRef(offer)
  const made = useRef(new Map<string, OfferSectionId>())
  useLayoutEffect(() => {
    latest.current = offer
    // Once read back, a section is found by its name, and a later
    // deletion leaves no stale id behind.
    for (const [name, id] of made.current)
      if (offer.sections.some((section) => section.id === id))
        made.current.delete(name)
    setAdded((current) =>
      [...current].some((id) => offerItemIds.has(id))
        ? new Set([...current].filter((id) => !offerItemIds.has(id)))
        : current
    )
  })

  const inOffer = new Set([...offerItemIds, ...added])
  const sections = catalogSections(items, categories)
  if (sections.length === 0)
    return <EmptyState description={t("offers.picker.noItems")} />

  const sectionName = (
    section: CatalogSection<CatalogItemRow>
  ): NonEmptyString255 =>
    section.name ?? NonEmptyString255Schema.parse(t("offers.catalog.other"))

  /**
   * Copies `catalogItems` into the target section when `toTarget`, else
   * into the one named `name`, made when the offer has none.
   */
  const write = (
    name: NonEmptyString255,
    catalogItems: ReadonlyArray<CatalogItemRow>,
    toTarget: boolean
  ) => {
    const ids = new Set(catalogItems.map((item) => item.id))
    setAdded((current) => new Set([...current, ...ids]))
    void enqueue(async () => {
      const saved = await runToast(async (run) => {
        const { sections } = latest.current
        const sectionId =
          (toTarget
            ? sections.find((section) => section.id === targetSectionId)?.id
            : undefined) ??
          sections.find((section) => section.name === name)?.id ??
          made.current.get(name)
        if (sectionId !== undefined) {
          await run.ok(
            addOfferLines({
              owner,
              offerSectionId: sectionId,
              lines: catalogItems,
            })
          )
          return
        }
        made.current.set(
          name,
          await run.ok(
            addOfferSection({
              owner,
              offerId: offer.id,
              name,
              lines: catalogItems,
            })
          )
        )
      })
      if (!saved)
        setAdded(
          (current) => new Set([...current].filter((id) => !ids.has(id)))
        )
    })
  }

  const addCategory = (section: CatalogSection<CatalogItemRow>) =>
    write(
      sectionName(section),
      section.items.filter((item) => !inOffer.has(item.id)),
      false
    )

  const addItem = (
    section: CatalogSection<CatalogItemRow>,
    item: CatalogItemRow
  ) => write(sectionName(section), [item], true)

  const term = foldDiacritics(search.trim())
  const matches = (item: CatalogItemRow) =>
    term === "" || catalogItemMatches(item, term)
  const shown = sections.flatMap((section) => {
    const sectionItems = section.items.filter(matches)
    return sectionItems.length === 0 ? [] : [{ section, sectionItems }]
  })
  if (shown.length === 0)
    return <EmptyState description={t("offers.picker.empty")} />

  return shown.map(({ section, sectionItems }) => {
    const complete = section.items.every((item) => inOffer.has(item.id))
    const categoryRow: VerticalNavItem = {
      kind: "button",
      id: "category",
      label: t("offers.catalog.addCategory"),
      icon: <Icon icon={ListPlus} color="accent-text" />,
      disabled: complete,
      accessibilityLabel: t("offers.catalog.addCategory.label", {
        name: sectionName(section),
      }),
      onPress: () => addCategory(section),
    }
    const itemRows = sectionItems.map((item): VerticalNavItem => {
      const label = itemLabel(
        item.name,
        formatMoney({ value: item.unitAmount, currency: item.currency }, locale)
      )
      const icon = picture(item.libraryProductId)
      return inOffer.has(item.id)
        ? {
            kind: "static",
            id: item.id,
            label,
            icon,
            accessibilityLabel: t("offers.picker.added", { name: item.name }),
            action: <Icon icon={Check} color="accent-text" />,
          }
        : {
            kind: "button",
            id: item.id,
            label,
            icon,
            accessibilityLabel: t("offers.picker.add", { name: item.name }),
            action: <Icon icon={Plus} color="muted-foreground" />,
            onPress: () => addItem(section, item),
          }
    })
    return (
      <VerticalNav
        key={section.categoryId ?? "other"}
        title={sectionName(section)}
        items={[categoryRow, ...itemRows]}
      />
    )
  })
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
