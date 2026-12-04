import {
  offeredStarterPacks,
  type StarterSource,
  starterPackOffer,
} from "@payky/app-shared/starter-pack"
import {
  type LibraryProduct,
  libraryLanguage,
  type ProductLibrary,
} from "@payky/core/integrations/product-library/product-library-client"
import { searchLibraryProducts } from "@payky/core/integrations/product-library/product-library-search"
import Check from "lucide-react-native/icons/check"
import Plus from "lucide-react-native/icons/plus"
import { useEffect, useMemo, useState } from "react"
import { Platform, ScrollView } from "react-native"
import { Text, View, XStack, YStack } from "tamagui"
import { EmptyState } from "../../../components/empty-state.tsx"
import {
  LibraryPictureSlot,
  libraryPictureUrlReader,
  ROW_PICTURE_SIZE,
} from "../../../components/library-picture.tsx"
import { SearchInput } from "../../../components/search-input.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import {
  VerticalNav,
  type VerticalNavItem,
  VerticalNavTitle,
} from "../../../components/vertical-nav.tsx"
import { useProductLibrary } from "../../../hooks/use-product-library.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { control, fontSize, fontWeight, shape } from "../../../theme/tokens.ts"
import { withoutScan } from "./catalog-editor.ts"

/**
 * The product library beside the catalog editor on a wide window
 * (catalog/0011): its title and what a pick does, naming the section while
 * a create row with text typed in it decides where picks go (`typingIn`),
 * so a touch screen without hover says it too; while rows wait for a price
 * how many and Discard; the starter packs, two to a row; a search; and the
 * library's products under their library categories, each heading ending
 * with "Add the whole category". A product reads as in the catalog (by its
 * `libraryProductId`, not to be picked), waiting for a price, or addable,
 * which on the web says on hover where it would go (`destinationOf`); a
 * press queues it (`onQueue`). The packs and "Add the whole category" open
 * the price dialog (`onPack`). A press on the list never takes the cursor
 * from the create row it targets. A hardware scan only acts: the code it
 * typed into the search is taken back out (`scan`, catalog/0010). Drawn
 * only with a loaded library.
 */
export function LibraryPanel({
  library,
  inCatalog,
  queued,
  typingIn,
  destinationOf,
  scan,
  onQueue,
  onDiscard,
  onPack,
}: {
  readonly library: ProductLibrary
  readonly inCatalog: ReadonlySet<string>
  /** The products waiting for a price. */
  readonly queued: ReadonlySet<string>
  /** Already translated: the section a typed-in create row sends picks to. */
  readonly typingIn: string | undefined
  /** Already translated: the section a product would land in. */
  readonly destinationOf: (product: LibraryProduct) => string
  /** The last hardware scan, a new object per scan. */
  readonly scan: { readonly code: string } | null
  readonly onQueue: (product: LibraryProduct) => void
  readonly onDiscard: () => void
  readonly onPack: (source: StarterSource) => void
}) {
  const { t, language } = useTranslation()
  const pictureUrl = libraryPictureUrlReader(useProductLibrary())
  const [search, setSearch] = useState("")
  useEffect(() => {
    if (scan !== null) setSearch((current) => withoutScan(current, scan.code))
  }, [scan])
  const packs = offeredStarterPacks(library, language)
  // ponytail: every product drawn at once (147 today); virtualize if the library grows tenfold
  const groups = useMemo(
    () =>
      library.categories.map((category) => ({
        category,
        products: starterPackOffer(
          library,
          { kind: "category", id: category.id },
          language
        ),
      })),
    [library, language]
  )
  const found = useMemo(
    () =>
      search.trim() === ""
        ? undefined
        : new Set(
            searchLibraryProducts(library, {
              query: search,
              language,
              limit: library.products.length,
            }).map((product) => product.id)
          ),
    [library, language, search]
  )
  const shown = groups.flatMap(({ category, products }) => {
    const matching =
      found === undefined
        ? products
        : products.filter(({ product }) => found.has(product.id))
    return matching.length === 0 ? [] : [{ category, products, matching }]
  })

  const productRow = ({
    product,
    name,
  }: (typeof groups)[number]["products"][number]): VerticalNavItem => {
    const label = (
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={fontWeight.medium}
        numberOfLines={1}
      >
        {name}
      </Text>
    )
    const icon = (
      <LibraryPictureSlot url={pictureUrl(product.id, ROW_PICTURE_SIZE)} />
    )
    if (inCatalog.has(product.id))
      return {
        kind: "static",
        id: product.id,
        label,
        icon,
        disabled: true,
        accessibilityLabel: `${name}, ${t("catalog.library.inCatalog")}`,
        action: (
          <XStack items="center" gap={4}>
            <Icon icon={Check} size={16} color="muted-foreground" />
            <Text
              fontSize={fontSize.xs}
              lineHeight={fontSize.xs}
              color="muted-foreground"
            >
              {t("catalog.library.inCatalog")}
            </Text>
          </XStack>
        ),
      }
    if (queued.has(product.id))
      return {
        kind: "static",
        id: product.id,
        label,
        icon,
        active: true,
        accessibilityLabel: `${name}, ${t("catalog.library.pending")}`,
        action: (
          <Text
            fontSize={fontSize.xs}
            lineHeight={fontSize.xs}
            fontWeight={fontWeight.semibold}
            color="accent-text"
          >
            {t("catalog.library.pending")}
          </Text>
        ),
      }
    const section = destinationOf(product)
    return {
      kind: "button",
      id: product.id,
      label,
      icon,
      accessibilityLabel: t("catalog.library.add", { name, section }),
      action: (
        <XStack items="center" gap={4}>
          {/* Where it would go, on a pointer's hover only. */}
          <Text
            display="none group-hover:flex"
            fontSize={fontSize.xs}
            lineHeight={fontSize.xs}
            fontWeight={fontWeight.semibold}
            numberOfLines={1}
          >
            {t("catalog.library.addTo", { section })}
          </Text>
          <Icon icon={Plus} color="muted-foreground" />
        </XStack>
      ),
      onPress: () => onQueue(product),
    }
  }

  return (
    <YStack flex={1} minH={0} gap={12}>
      <YStack gap={4}>
        <XStack items="center" minH={control.md}>
          <Text
            fontSize={fontSize.lg}
            lineHeight={fontSize.lg}
            fontWeight={fontWeight.semibold}
            role="heading"
            aria-level={2}
          >
            {t("catalog.library.title")}
          </Text>
        </XStack>
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          color="muted-foreground"
        >
          {typingIn === undefined
            ? t("catalog.library.hint")
            : t("catalog.library.hint.typing", { section: typingIn })}
        </Text>
      </YStack>
      {queued.size === 0 ? null : (
        <XStack
          items="center"
          gap={8}
          pl={14}
          pr={4}
          py={4}
          rounded={shape.control}
          bg="accent"
        >
          <Text
            flex={1}
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            fontWeight={fontWeight.semibold}
            color="accent-text"
          >
            {t("catalog.library.pendingCount", { count: queued.size })}
          </Text>
          <Button
            variant="ghost"
            size="sm"
            label={t("catalog.library.discard")}
            onPress={onDiscard}
          />
        </XStack>
      )}
      {packs.length === 0 ? null : (
        <YStack gap={8}>
          <VerticalNavTitle px={0} pt={0} pb={0} role="heading" aria-level={3}>
            {t("catalog.library.packs")}
          </VerticalNavTitle>
          <StarterPackButtons library={library} onPack={onPack} />
        </YStack>
      )}
      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder={t("catalog.library.search")}
        clearAriaLabel={t("catalog.library.search.clear")}
      />
      <ScrollView
        // As the offers' catalog panel: the web's scrollbar sits in the
        // panel's end padding, the list ending where the search does.
        style={[{ flex: 1 }, Platform.OS === "web" && { marginRight: -9 }]}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          gap: 16,
          paddingBottom: 16,
          paddingRight: Platform.OS === "web" ? 4 : 0,
        }}
      >
        {/* A press keeps the cursor in the create row it sends to. */}
        <View gap={16} onMouseDown={(event) => event.preventDefault()}>
          {shown.length === 0 ? (
            <EmptyState description={t("catalog.library.empty")} />
          ) : (
            shown.map(({ category, products, matching }) => {
              const categoryName = category.names[libraryLanguage(language)]
              return (
                <VerticalNav
                  key={category.id}
                  title={categoryName}
                  titleAction={
                    <Button
                      variant="link"
                      size="xs"
                      label={t("catalog.library.addCategory")}
                      aria-label={t("catalog.library.addCategory.label", {
                        name: categoryName,
                      })}
                      disabled={products.every(({ product }) =>
                        inCatalog.has(product.id)
                      )}
                      onPress={() =>
                        onPack({ kind: "category", id: category.id })
                      }
                    />
                  }
                  items={matching.map(productRow)}
                />
              )
            })
          )}
        </View>
      </ScrollView>
    </YStack>
  )
}

/**
 * The library's starter packs as buttons two to a row, so each name has
 * room (the panel's and an empty catalog's); a press opens the price dialog.
 */
export function StarterPackButtons({
  library,
  onPack,
}: {
  readonly library: ProductLibrary
  readonly onPack: (source: StarterSource) => void
}) {
  const { language } = useTranslation()
  const packs = offeredStarterPacks(library, language)
  const rows = Array.from({ length: Math.ceil(packs.length / 2) }, (_, row) =>
    packs.slice(row * 2, row * 2 + 2)
  )
  return (
    <YStack gap={8}>
      {rows.map((row) => (
        <XStack key={row.map((pack) => pack.id).join()} gap={8}>
          {row.map((pack) => (
            <View key={pack.id} flex={1} minW={0}>
              <Button
                variant="secondary"
                label={pack.names[libraryLanguage(language)]}
                onPress={() => onPack({ kind: "pack", id: pack.id })}
              />
            </View>
          ))}
          {row.length === 1 ? <View flex={1} /> : null}
        </XStack>
      ))}
    </YStack>
  )
}
