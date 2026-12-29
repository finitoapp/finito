import {
  type CategoryChoice,
  categoryChoiceKey,
  categoryChoiceOf,
  resolveCategoryChoice,
} from "@payky/app-shared/catalog-category-choice"
import { catalogItemPricingErrorKeys } from "@payky/app-shared/catalog-item-form-schema"
import { NO_OPTION } from "@payky/app-shared/inline-edit-codecs"
import {
  offeredStarterPacks,
  type StarterSource,
} from "@payky/app-shared/starter-pack"
import {
  type LibraryProduct,
  libraryLanguage,
  type ProductLibrary,
} from "@payky/core/integrations/product-library/product-library-client"
import { libraryCategoryName } from "@payky/core/integrations/product-library/product-library-utils"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { getFiatCurrency } from "@payky/core/modules/app-settings/app-settings-utils"
import { catalogCategoriesQuery } from "@payky/core/modules/catalog-category/catalog-category-queries"
import { createCatalogItemAtEnd } from "@payky/core/modules/catalog-item/catalog-item-actions"
import { catalogItemsQuery } from "@payky/core/modules/catalog-item/catalog-item-queries"
import type { CatalogItemId } from "@payky/core/modules/catalog-item/catalog-item-types"
import {
  findCatalogItemsByScanCode,
  lacksVatRate,
} from "@payky/core/modules/catalog-item/catalog-item-utils"
import { isKeypadTileEligible } from "@payky/core/modules/catalog-item/keypad-tile-utils"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { taxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
import { taxRatePercentageToDecimalString } from "@payky/core/modules/tax-rate/tax-rate-utils"
import { router, useFocusEffect, useLocalSearchParams } from "expo-router"
import BadgePercent from "lucide-react-native/icons/badge-percent"
import Ellipsis from "lucide-react-native/icons/ellipsis"
import ListPlus from "lucide-react-native/icons/list-plus"
import Package from "lucide-react-native/icons/package"
import Tag from "lucide-react-native/icons/tag"
import {
  type Dispatch,
  type SetStateAction,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import {
  KeyboardAvoidingView,
  type LayoutChangeEvent,
  Platform,
  ScrollView,
  SectionList,
  useWindowDimensions,
} from "react-native"
import { useTheme, View, XStack, YStack } from "tamagui"
import { EmptyState } from "../../../components/empty-state.tsx"
import { FadeHeader } from "../../../components/fade-header.tsx"
import {
  LibraryPictureSlot,
  libraryPictureUrlReader,
  ROW_PICTURE_SIZE,
} from "../../../components/library-picture.tsx"
import { ListSkeleton } from "../../../components/list-skeleton.tsx"
import { menuSidebarMinWidth } from "../../../components/menu-nav.tsx"
import { SafeAreaView } from "../../../components/safe-area-view.tsx"
import { screenPadding, screenPaddingX } from "../../../components/screen.tsx"
import { SearchInput } from "../../../components/search-input.tsx"
import { Button } from "../../../components/ui/button.tsx"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../../components/ui/card.tsx"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../../components/ui/dropdown-menu.tsx"
import { FieldSeparator } from "../../../components/ui/field.tsx"
import { Separator } from "../../../components/ui/separator.tsx"
import { scrollbarOutside } from "../../../components/web-column.tsx"
import { useAsksForVatRates } from "../../../hooks/use-asks-for-vat-rates.ts"
import { useDebouncedValue } from "../../../hooks/use-debounced-value.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../../hooks/use-evolu-query.ts"
import { useHardwareScanner } from "../../../hooks/use-hardware-scanner.ts"
import { useIsConfirmOpen } from "../../../hooks/use-is-confirm-open.ts"
import { useProductLibrary } from "../../../hooks/use-product-library.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { edgeWidth, shape } from "../../../theme/tokens.ts"
import {
  type CatalogItemSection,
  catalogItemSections,
  type SectionKey,
} from "../../shared/catalog-item-sections.ts"
import { useCatalogItemOptions } from "../../shared/use-catalog-item-options.ts"
import { useWriteQueue, type WriteQueue } from "../../shared/use-write-queue.ts"
import {
  type NewItemSubmit,
  newItemSubmit,
  withoutScan,
} from "./catalog-editor.ts"
import {
  CatalogItemPhoneRow,
  CatalogItemTableRow,
  CatalogTableHeader,
  type EditorItem,
} from "./catalog-item-row.tsx"
import { CategorySectionHeader, NewCategoryInput } from "./category-section.tsx"
import { LibraryPanel, StarterPackButtons } from "./library-panel.tsx"
import { NEW_ITEM_FROM_LIST } from "./new-item-return.ts"
import { NewItemRow } from "./new-item-row.tsx"
import { PendingItemRow } from "./pending-item-row.tsx"
import {
  dropPendingItems,
  type FocusedRow,
  nextMissingPrice,
  type PendingItem,
  type PendingItems,
  pendingDestination,
  pendingItemOf,
  pendingNewCategories,
  pendingSectionKey,
  queuePendingItem,
  relatedAfterSave,
  relatedChips,
  settledPendingCategory,
  typingSection,
  updatePendingItem,
} from "./pending-items.ts"
import { RelatedChips } from "./related-chips.tsx"
import { StarterPackDialog } from "./starter-pack-dialog.tsx"
import { useLeaveGuard } from "./use-leave-guard.ts"

/** From this width of the editor's own column, its rows are a table edited in place. */
const TABLE_MIN_WIDTH = 520

/**
 * From this width of the screen the library stands beside the editor, as
 * the catalog beside an offer (offer/0012); below it the library is reached
 * through the create rows' suggestions, the related products' chips and
 * the packs.
 */
const LIBRARY_PANEL_MIN_WIDTH = 900
const LIBRARY_PANEL_WIDTH = 360

/**
 * Keeps the last width measured: on the web a screen hidden under another (a
 * form opened over the editor) lays out at 0, which would drop the library
 * panel, its search with it, and the table until it shows again.
 */
const keepWidth =
  (setWidth: (width: number) => void) => (event: LayoutChangeEvent) => {
    const { width } = event.nativeEvent.layout
    if (width > 0) setWidth(width)
  }

/** How long a saved item says "Added". */
const ADDED_MS = 2000

/**
 * How soon after a hardware scan an Enter is the scan's own: on Android its
 * event reaches the scanner first, and the field still gets the key.
 */
const SCAN_ENTER_MS = 100

type Focusable = { readonly focus: () => void } | null

/** The last hardware scan, a new object per scan, which the fields it typed into take back out. */
type Scan = { readonly code: string } | null

/** The full form, from the header menu; it returns to the editor once it saves. */
const newItemForm = (discount: boolean) =>
  ({
    pathname: "/settings/items/new",
    params: {
      from: NEW_ITEM_FROM_LIST,
      ...(discount ? { discount: "1" } : {}),
    },
  }) as const

/**
 * What the editor and its rows read, started together: the catalog, the
 * account's currency, VAT payer flag and VAT rates the create rows judge a
 * price by, and the categories a library pick matches.
 */
const editorQueries = [
  catalogCategoriesQuery,
  catalogItemsQuery,
  settingsQuery,
  legalEntityQuery,
  taxRatesQuery,
]

/** The section a queued product lands in, by name. */
const destinationName = (
  choice: CategoryChoice,
  categories: ReadonlyArray<{ readonly id: string; readonly name: string }>,
  uncategorized: string
): string => {
  switch (choice.kind) {
    case "none":
      return uncategorized
    case "existing":
      return (
        categories.find((category) => category.id === choice.id)?.name ??
        uncategorized
      )
    case "new":
      return choice.name
  }
}

/** The library products the catalog has, by its items' `libraryProductId`. */
const useInCatalog = (): ReadonlySet<string> => {
  const { data: items } = useEvoluQuery(catalogItemsQuery)
  return useMemo(
    () =>
      new Set(
        items.flatMap((item) =>
          item.libraryProductId === null ? [] : [item.libraryProductId]
        )
      ),
    [items]
  )
}

/**
 * Settings › Items in Finito: the catalog editor (catalog/0010), behind the
 * route the items list had (navigation/0003). One card holds a section per
 * category in its order, empty ones included, the items without one last;
 * each lists its items and ends with its create row (`NewItemRow`), and the
 * card ends with "New category". On a phone a row opens the item's form; on
 * a wide window, which it takes whole beside the rail (navigation/0014),
 * the rows are a table edited in place under a column header that stays,
 * and the item's form opens in a dialog over the editor, which stays
 * mounted under it with its queue. An empty catalog says so and offers the
 * starter packs, then its own first category.
 * The header's menu opens the full form, for a discount with its switch on
 * (catalog/0002), and the starter packs. A search filters the rows and hides
 * what types new ones; a hardware scan opens the item it identifies, lists
 * several, or opens the full form carrying an unknown code.
 *
 * With the product library loaded (catalog/0011), a wide enough screen has
 * it beside the editor (`LibraryPanel`): a product picked there waits for a
 * price (`PendingItemRow`) in the section a typed-in create row names, else
 * in its own category's (`pendingDestination`), the queue held here, in this
 * screen's state alone, and asked about before the screen goes
 * (`useLeaveGuard`). The packs and "Add the whole category" open the price
 * dialog (`StarterPackDialog`), as an empty catalog's packs do.
 *
 * A library item saved here, from a create or queued row or the full form
 * returning with it (`?added=`), offers its related products as chips under
 * its section's create row (`RelatedChips`, catalog/0012), each queuing its
 * product for a price, the phone's way to queue library products.
 */
export function CatalogEditorPage() {
  const { t, language } = useTranslation()
  const { library } = useProductLibrary()
  const [queue, setQueue] = useState<PendingItems>([])
  // The create row with the cursor, whose section library products go to
  // while something is typed in it (`pendingDestination`).
  const [focusedRow, setFocusedRow] = useState<FocusedRow | null>(null)
  const [packSource, setPackSource] = useState<StarterSource | null>(null)
  const [scan, setScan] = useState<Scan>(null)
  const enqueue = useWriteQueue()
  useLeaveGuard({ queue, onDiscard: () => setQueue([]) })

  const roomy = useWindowDimensions().width >= menuSidebarMinWidth
  const [width, setWidth] = useState(0)
  const panel =
    library !== undefined && roomy && width >= LIBRARY_PANEL_MIN_WIDTH
  const packs =
    library === undefined ? [] : offeredStarterPacks(library, language)
  const [firstPack] = packs

  return (
    <XStack flex={1} bg="background" onLayout={keepWidth(setWidth)}>
      <SafeAreaView
        style={{
          flex: 1,
          paddingHorizontal: screenPaddingX,
          paddingBottom: 16,
        }}
      >
        {/* As far from the top and from the content below as a `Screen`'s
            bar: 6 above it, its 4 and the content's 12 under it. */}
        <View pt={6} pb={16}>
          <FadeHeader
            title={t("catalog.items.title")}
            endAddon={
              <EditorMenu
                packNames={packs
                  .map((pack) => pack.names[libraryLanguage(language)])
                  .join(", ")}
                onStarterPack={
                  firstPack === undefined
                    ? undefined
                    : () => setPackSource({ kind: "pack", id: firstPack.id })
                }
              />
            }
          />
        </View>
        <Suspense fallback={<ListSkeleton />}>
          <CatalogEditor
            library={library}
            queue={queue}
            setQueue={setQueue}
            setFocusedRow={setFocusedRow}
            packSource={packSource}
            setPackSource={setPackSource}
            scan={scan}
            setScan={setScan}
            enqueue={enqueue}
          />
        </Suspense>
      </SafeAreaView>
      {library !== undefined && panel ? (
        <SafeAreaView
          edges={["top", "right", "bottom"]}
          style={{ width: LIBRARY_PANEL_WIDTH }}
        >
          <YStack
            flex={1}
            pt={screenPadding}
            pr={screenPaddingX}
            pb={screenPadding}
          >
            <Suspense fallback={null}>
              <EditorLibraryPanel
                library={library}
                queue={queue}
                setQueue={setQueue}
                focusedRow={focusedRow}
                scan={scan}
                onPack={setPackSource}
              />
            </Suspense>
          </YStack>
        </SafeAreaView>
      ) : null}
    </XStack>
  )
}

/**
 * The header's ⋯: the full form, for a discount or for every field, and,
 * apart, the starter packs, each saying what it is for in a second line.
 */
function EditorMenu({
  packNames,
  onStarterPack,
}: {
  /** Already joined: the packs the library offers, for the second line. */
  readonly packNames: string
  /** `undefined` while the library offers no pack. */
  readonly onStarterPack: (() => void) | undefined
}) {
  const { t } = useTranslation()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            iconStart={Ellipsis}
            aria-label={t("catalog.editor.more")}
          />
        }
      />
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          icon={BadgePercent}
          description={t("catalog.editor.addDiscount.description")}
          onPress={() => router.push(newItemForm(true))}
        >
          {t("catalog.editor.addDiscount")}
        </DropdownMenuItem>
        <DropdownMenuItem
          icon={ListPlus}
          description={t("catalog.editor.addFull.description")}
          onPress={() => router.push(newItemForm(false))}
        >
          {t("catalog.editor.addFull")}
        </DropdownMenuItem>
        {onStarterPack === undefined ? null : (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              icon={Package}
              description={packNames}
              onPress={onStarterPack}
            >
              {t("catalog.starterPack.title")}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * The library panel over the account's catalog: a product picked goes to
 * `pendingDestination` (`pendingItemOf`), and the panel names the section
 * while a typed-in create row decides it.
 */
function EditorLibraryPanel({
  library,
  queue,
  setQueue,
  focusedRow,
  scan,
  onPack,
}: {
  readonly library: ProductLibrary
  readonly queue: PendingItems
  readonly setQueue: Dispatch<SetStateAction<PendingItems>>
  readonly focusedRow: FocusedRow | null
  readonly scan: Scan
  readonly onPack: (source: StarterSource) => void
}) {
  const { t, language } = useTranslation()
  const { data: categories } = useEvoluQuery(catalogCategoriesQuery)
  const { data: taxRates } = useEvoluQuery(taxRatesQuery)
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const { defaultTaxRate } = useCatalogItemOptions()
  const inCatalog = useInCatalog()

  const destination = (product: LibraryProduct) =>
    pendingDestination({
      focusedRow,
      categories,
      libraryCategoryName: libraryCategoryName(library, product, language),
    })
  const typing = typingSection(focusedRow)

  return (
    <LibraryPanel
      library={library}
      inCatalog={inCatalog}
      queued={new Set(queue.map((item) => item.libraryProductId))}
      typingIn={
        typing === undefined
          ? undefined
          : destinationName(
              typing,
              categories,
              t("catalog.items.category.uncategorized")
            )
      }
      destinationOf={(product) =>
        destinationName(
          destination(product),
          categories,
          t("catalog.items.category.uncategorized")
        )
      }
      scan={scan}
      onQueue={(product) => {
        const pending = pendingItemOf({
          product,
          category: destination(product),
          language,
          country: legalEntity?.country ?? null,
          taxRates,
          defaultTaxRateId: defaultTaxRate?.id ?? NO_OPTION,
        })
        setQueue((current) => queuePendingItem(current, pending, inCatalog))
      }}
      onDiscard={() => setQueue([])}
      onPack={onPack}
    />
  )
}

type Section = CatalogItemSection<EditorItem>

function CatalogEditor({
  library,
  queue,
  setQueue,
  setFocusedRow,
  packSource,
  setPackSource,
  scan,
  setScan,
  enqueue,
}: {
  readonly library: ProductLibrary | undefined
  readonly queue: PendingItems
  readonly setQueue: Dispatch<SetStateAction<PendingItems>>
  readonly setFocusedRow: Dispatch<SetStateAction<FocusedRow | null>>
  readonly packSource: StarterSource | null
  readonly setPackSource: (source: StarterSource | null) => void
  readonly scan: Scan
  readonly setScan: (scan: Scan) => void
  readonly enqueue: WriteQueue
}) {
  usePreloadEvoluQueries(editorQueries)
  const { t, language } = useTranslation()
  const runToast = useRunToast()
  const { data: items } = useEvoluQuery(catalogItemsQuery)
  const theme = useTheme()
  const { data: categories } = useEvoluQuery(catalogCategoriesQuery)
  const { data: taxRates } = useEvoluQuery(taxRatesQuery)
  const [settings] = useEvoluQuery(settingsQuery).data
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const currency = getFiatCurrency(settings)
  const asksForVatRates = useAsksForVatRates()
  const { defaultTaxRate } = useCatalogItemOptions()
  const [search, setSearch] = useState("")
  const debouncedSearch = useDebouncedValue(search, 250)
  const searching = debouncedSearch.trim() !== ""
  // The create row to put the cursor in once its section is drawn: a
  // category just made.
  const [focusKey, setFocusKey] = useState<SectionKey | null>(null)
  const clearFocusKey = useCallback(() => setFocusKey(null), [])
  // The item a create or queued row saved last, marked for a moment.
  const [addedId, setAddedId] = useState<CatalogItemId | null>(null)
  useEffect(() => {
    if (addedId === null) return
    const timer = setTimeout(() => setAddedId(null), ADDED_MS)
    return () => clearTimeout(timer)
  }, [addedId])
  // The library item whose related products are offered (catalog/0012):
  // the one saved last, or the full form's (`?added=`), until dismissed,
  // nothing is left to offer, or the editor is left.
  const [relatedTo, setRelatedTo] = useState<string | null>(null)
  const { added: addedFromForm } = useLocalSearchParams<{ added?: string }>()
  const [handedOver, setHandedOver] = useState<string | undefined>(undefined)
  if (addedFromForm !== handedOver) {
    setHandedOver(addedFromForm)
    if (addedFromForm !== undefined) setRelatedTo(addedFromForm)
  }
  useFocusEffect(useCallback(() => () => setRelatedTo(null), []))
  const lastScanAt = useRef(Number.NEGATIVE_INFINITY)
  const scanEnter = useCallback(
    () => Date.now() - lastScanAt.current < SCAN_ENTER_MS,
    []
  )
  const pendingInputs = useRef(new Map<string, Focusable>())
  // The queued row meant to have the cursor, which takes it back when it
  // moves to its new category's section, made by the row saved before it.
  const pendingFocus = useRef<string | null>(null)

  const roomy = useWindowDimensions().width >= menuSidebarMinWidth
  const [width, setWidth] = useState(0)
  const table = roomy && width >= TABLE_MIN_WIDTH
  // With the library loaded every row leads with the same slot, a picture
  // or the tag icon, so the names line up (catalog/0009). Read once.
  const productLibrary = useProductLibrary()
  const pictures = productLibrary.library !== undefined
  const pictureUrl = libraryPictureUrlReader(productLibrary)
  const picture = (libraryProductId: string | null) =>
    pictures ? (
      <LibraryPictureSlot
        url={pictureUrl(libraryProductId, ROW_PICTURE_SIZE)}
      />
    ) : undefined

  const pendingBySection = useMemo(
    () => Map.groupBy(queue, (item) => pendingSectionKey(item, categories)),
    [queue, categories]
  )
  const sections = useMemo(
    () =>
      catalogItemSections({
        items,
        categories,
        search: debouncedSearch,
        newCategories: pendingNewCategories(queue, categories),
        pendingUncategorized: pendingBySection.has("uncategorized"),
      }),
    [items, categories, debouncedSearch, queue, pendingBySection]
  )
  // The queued rows in the order shown, which Enter walks.
  const shownPending = sections.flatMap(
    (section) => pendingBySection.get(section.key) ?? []
  )
  const inCatalog = useInCatalog()
  const offer =
    library === undefined || relatedTo === null
      ? undefined
      : relatedChips({
          library,
          saved: relatedTo,
          items,
          queue,
          categories,
          language,
        })
  if (offer?.chips.length === 0) setRelatedTo(null)
  const vatLabels = useMemo(
    () =>
      new Map(
        taxRates.map((rate) => [
          rate.id,
          t("catalog.editor.row.vat", {
            rate: taxRatePercentageToDecimalString(rate.rate),
          }),
        ])
      ),
    [taxRates, t]
  )
  // A marked item the keypad does not offer (an edit made it ineligible)
  // gets no badge (payment/0041).
  const onKeypad = (item: EditorItem) =>
    item.keypadSortOrder !== null &&
    isKeypadTileEligible(item, { asksForVatRates, currency })
  const vatLabelOf = (item: EditorItem) => {
    if (item.taxRateId !== null) return vatLabels.get(item.taxRateId)
    return asksForVatRates && lacksVatRate(item)
      ? t("catalog.items.withoutTaxRate")
      : undefined
  }
  const empty =
    items.length === 0 && categories.length === 0 && queue.length === 0
  const packs =
    library === undefined ? [] : offeredStarterPacks(library, language)

  // A scan opens the item it identifies, or the full form carrying the
  // code. Several matches (the code is not unique across devices) are left
  // to the search, which shows exactly them. A field it typed into gets
  // back what it held, and the Enter closing it submits no row.
  const confirmOpen = useIsConfirmOpen()
  useHardwareScanner({
    enabled: !confirmOpen && packSource === null,
    onScan: (code) => {
      lastScanAt.current = Date.now()
      setScan({ code })
      setQueue((current) =>
        current.map((item) => ({
          ...item,
          price: withoutScan(item.price, code),
        }))
      )
      const matches = findCatalogItemsByScanCode(items, code)
      const [match] = matches
      setSearch((current) => withoutScan(current, code))
      if (matches.length > 1) setSearch(code)
      else if (match === undefined)
        router.push({
          pathname: "/settings/items/new",
          params: { scan: code, from: NEW_ITEM_FROM_LIST },
        })
      else
        router.push({
          pathname: "/settings/items/[catalogItemId]",
          params: { catalogItemId: match.id },
        })
    },
  })

  /**
   * A create row took the cursor, had text typed or cleared, or lost the
   * cursor (`null`, unmounting included): library picks go to its section
   * while something is typed in it (catalog/0011).
   */
  const trackRow = (
    section: CategoryChoice,
    row: { readonly typed: boolean } | null
  ) => {
    if (row !== null) pendingFocus.current = null
    setFocusedRow((current) => {
      const same =
        current !== null &&
        categoryChoiceKey(current.section) === categoryChoiceKey(section)
      if (row === null) return same ? null : current
      return same && current.typed === row.typed
        ? current
        : { section, typed: row.typed }
    })
  }

  const savePending = (
    item: PendingItem,
    values: Extract<NewItemSubmit, { kind: "save" }>["values"]
  ) => {
    const next = nextMissingPrice(shownPending, item.libraryProductId)
    setQueue((current) =>
      dropPendingItems(current, new Set([item.libraryProductId]))
    )
    pendingFocus.current = next?.libraryProductId ?? null
    if (next !== undefined)
      pendingInputs.current.get(next.libraryProductId)?.focus()
    const category = settledPendingCategory(item.category, categories)
    void enqueue(async () => {
      const saved = await runToast(async (run) => {
        // A new category is made with its first saved row (catalog/0011).
        const categoryId = await run.ok(resolveCategoryChoice(category))
        const result = await run(
          createCatalogItemAtEnd({
            deviceId: null,
            categoryId,
            name: values.name,
            description: null,
            internalName: null,
            internalDescription: null,
            sku: null,
            currency,
            unitAmount: values.unitAmount,
            scanCode: null,
            taxRateId: values.taxRateId,
            libraryProductId: item.libraryProductId,
          })
        )
        if (!result.ok) return catalogItemPricingErrorKeys[result.error.type]
        setAddedId(result.value)
        setRelatedTo(result.value)
        return undefined
      })
      // A refused row comes back with what was typed.
      if (!saved)
        setQueue((current) => queuePendingItem(current, item, new Set()))
    })
  }

  const newCategory = (
    <NewCategoryInput enqueue={enqueue} onAdded={(id) => setFocusKey(id)} />
  )
  const categoryCount = categories.length

  const sectionFooter = (section: Section) => {
    if (searching) return null
    const pending = pendingBySection.get(section.key) ?? []
    return (
      <>
        {pending.map((item, index) => (
          <PendingItemRow
            key={item.libraryProductId}
            item={item}
            table={table}
            picture={picture(item.libraryProductId)}
            currency={currency}
            {...(table && index === pending.length - 1
              ? { hint: t("catalog.editor.pending.hint") }
              : {})}
            inputRef={(element) => {
              pendingInputs.current.set(item.libraryProductId, element)
            }}
            focusOnMount={() => pendingFocus.current === item.libraryProductId}
            onFocusChange={(has) => {
              if (has) pendingFocus.current = item.libraryProductId
              else if (pendingFocus.current === item.libraryProductId)
                pendingFocus.current = null
            }}
            judge={(row) =>
              newItemSubmit(row, { currency, legalEntity, asksForVatRates })
            }
            scanEnter={scanEnter}
            onChange={(patch) =>
              setQueue((current) =>
                updatePendingItem(current, item.libraryProductId, patch)
              )
            }
            onDrop={() =>
              setQueue((current) =>
                dropPendingItems(current, new Set([item.libraryProductId]))
              )
            }
            onSave={(values) => savePending(item, values)}
          />
        ))}
        {section.newName === undefined ? (
          <NewItemRow
            categoryId={section.category?.id ?? null}
            categoryName={
              section.category?.name ??
              t("catalog.items.category.uncategorized")
            }
            items={section.data}
            table={table}
            pictures={pictures}
            inCatalog={inCatalog}
            enqueue={enqueue}
            focusRequested={section.key === focusKey}
            onFocused={clearFocusKey}
            onSaved={(saved) => {
              setAddedId(saved.id)
              setRelatedTo((current) => relatedAfterSave(current, saved))
            }}
            onCursorChange={(row) =>
              trackRow(categoryChoiceOf(section.category?.id ?? null), row)
            }
            scan={scan}
            scanEnter={scanEnter}
          />
        ) : null}
        {offer !== undefined && offer.section === section.key ? (
          <RelatedChips
            chips={offer.chips.map((chip) => {
              const name = chip.product.names[libraryLanguage(language)]
              return {
                id: chip.product.id,
                name,
                section: destinationName(
                  chip.category,
                  categories,
                  t("catalog.items.category.uncategorized")
                ),
              }
            })}
            onQueue={(id) => {
              const chip = offer.chips.find((each) => each.product.id === id)
              if (chip === undefined) return
              const pending = pendingItemOf({
                product: chip.product,
                category: chip.category,
                language,
                country: legalEntity?.country ?? null,
                taxRates,
                defaultTaxRateId: defaultTaxRate?.id ?? NO_OPTION,
              })
              setQueue((current) =>
                queuePendingItem(current, pending, inCatalog)
              )
            }}
            onDismiss={() => setRelatedTo(null)}
          />
        ) : null}
      </>
    )
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <YStack flex={1} gap={12} onLayout={keepWidth(setWidth)}>
        {empty ? (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ gap: 12, paddingBottom: 16 }}
            keyboardShouldPersistTaps="handled"
          >
            <EmptyState
              icon={Tag}
              title={t("catalog.editor.empty.heading")}
              description={t("catalog.editor.empty.intro")}
            />
            {library === undefined || packs.length === 0 ? null : (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle>
                      {t("catalog.editor.empty.packs.title")}
                    </CardTitle>
                    <CardDescription>
                      {t("catalog.editor.empty.packs.description")}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <StarterPackButtons
                      library={library}
                      onPack={setPackSource}
                    />
                  </CardContent>
                </Card>
                <FieldSeparator>{t("catalog.editor.empty.or")}</FieldSeparator>
              </>
            )}
            <Card>
              <CardHeader>
                <CardTitle>{t("catalog.editor.empty.title")}</CardTitle>
                <CardDescription>
                  {t("catalog.editor.empty.description")}
                </CardDescription>
              </CardHeader>
              <CardContent>{newCategory}</CardContent>
            </Card>
            <CardDescription text="center">
              {t("catalog.editor.empty.hint")}
            </CardDescription>
          </ScrollView>
        ) : (
          <>
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder={t("catalog.items.search")}
              clearAriaLabel={t("catalog.items.search.clear.aria")}
            />
            {/* The card is drawn by the list's content, not around the
                list: on web a scroll view keeps its scrollbar's room inside
                itself, which ended the sections' rules short of a card
                drawn around it. The table's header stays put above the
                rows as the card's top, the rows scroll as its body, and the
                scrollbar sits just outside the card (`scrollbarOutside`). */}
            <YStack shrink={1} minH={0} testID="catalog-editor">
              {table ? (
                <View
                  bg="card"
                  borderColor="border-subtle"
                  borderTopWidth={edgeWidth}
                  borderLeftWidth={edgeWidth}
                  borderRightWidth={edgeWidth}
                  borderTopLeftRadius={shape.card}
                  borderTopRightRadius={shape.card}
                >
                  <CatalogTableHeader pictures={pictures} />
                </View>
              ) : null}
              <SectionList<EditorItem, Section>
                // RN's ScrollView grows by default; the card ends with the
                // last row.
                style={[{ flexGrow: 0 }, scrollbarOutside]}
                contentContainerStyle={{
                  backgroundColor: theme.card?.val,
                  borderColor: theme["border-subtle"]?.val,
                  borderWidth: edgeWidth,
                  borderRadius: shape.card,
                  overflow: "hidden",
                  ...(table
                    ? {
                        borderTopWidth: 0,
                        borderTopLeftRadius: 0,
                        borderTopRightRadius: 0,
                      }
                    : {}),
                }}
                sections={sections}
                keyExtractor={(item) => item.id}
                extraData={[addedId, focusKey, table, queue, scan, relatedTo]}
                keyboardShouldPersistTaps="handled"
                stickySectionHeadersEnabled={false}
                // Generous, so a row edited in place stays mounted while
                // the list scrolls a little.
                windowSize={31}
                renderSectionHeader={({ section }) => {
                  const index =
                    section.category === null
                      ? -1
                      : categories.findIndex(
                          (category) => category.id === section.key
                        )
                  return (
                    <CategorySectionHeader
                      category={section.category}
                      {...(section.newName === undefined
                        ? {}
                        : { newName: section.newName })}
                      count={section.data.length}
                      first={sections[0]?.key === section.key}
                      canMoveUp={index > 0}
                      canMoveDown={index >= 0 && index < categoryCount - 1}
                    />
                  )
                }}
                renderItem={({ item }) =>
                  table ? (
                    <CatalogItemTableRow
                      item={item}
                      picture={picture(item.libraryProductId)}
                      added={item.id === addedId}
                      onKeypad={onKeypad(item)}
                    />
                  ) : (
                    <CatalogItemPhoneRow
                      item={item}
                      picture={picture(item.libraryProductId)}
                      vatLabel={vatLabelOf(item)}
                      added={item.id === addedId}
                      onKeypad={onKeypad(item)}
                    />
                  )
                }
                renderSectionFooter={({ section }) => sectionFooter(section)}
                ListEmptyComponent={
                  <EmptyState description={t("catalog.items.emptySearch")} />
                }
                ListFooterComponent={
                  searching ? undefined : (
                    <YStack>
                      <Separator />
                      <YStack px={16} pt={12} pb={16}>
                        {newCategory}
                      </YStack>
                    </YStack>
                  )
                }
              />
            </YStack>
          </>
        )}
      </YStack>
      {library === undefined ? null : (
        <StarterPackDialog
          library={library}
          source={packSource}
          inCatalog={inCatalog}
          enqueue={enqueue}
          onAdded={(added) =>
            setQueue((current) => dropPendingItems(current, added))
          }
          onClose={() => setPackSource(null)}
        />
      )}
    </KeyboardAvoidingView>
  )
}
