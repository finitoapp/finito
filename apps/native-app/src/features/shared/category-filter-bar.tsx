import type { CatalogCategoryId } from "@payky/core/modules/catalog-category/catalog-category-types"
import type { CategoryFilter } from "@payky/core/modules/catalog-item/catalog-item-types"
import type { LucideIcon } from "lucide-react-native"
import { useMemo } from "react"
import { ScrollView } from "react-native"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../components/ui/toggle-group.tsx"
import { control } from "../../theme/tokens.ts"

interface FilterChip<Value extends string> {
  readonly value: Value
  readonly label: string
  readonly icon?: LucideIcon
  readonly iconFilled?: boolean
}

/**
 * The bill grid's category chips, as web's `CategoryFilterBar`: the caller's
 * `leadingOptions` (the favorites, navigation/0025), "all", the caller's
 * other filters, then only the categories that hold an item in the
 * bill's currency, then "uncategorized" when some item has none.
 */
export function CategoryFilterBar<Extra extends string = never>({
  categories,
  usedCategoryIds,
  value,
  onValueChange,
  allLabel,
  uncategorizedLabel,
  leadingOptions = [],
  extraOptions = [],
}: {
  readonly categories: ReadonlyArray<{
    readonly id: CatalogCategoryId
    readonly name: string
  }>
  readonly usedCategoryIds: ReadonlySet<CatalogCategoryId | null>
  readonly value: CategoryFilter | Extra
  readonly onValueChange: (value: CategoryFilter | Extra) => void
  readonly allLabel: string
  readonly uncategorizedLabel: string
  readonly leadingOptions?: ReadonlyArray<FilterChip<Extra>>
  readonly extraOptions?: ReadonlyArray<FilterChip<Extra>>
}) {
  const chips = useMemo(() => {
    const result: FilterChip<CategoryFilter | Extra>[] = [
      ...leadingOptions,
      { value: "all", label: allLabel },
      ...extraOptions,
      ...categories
        .filter((category) => usedCategoryIds.has(category.id))
        .map((category) => ({ value: category.id, label: category.name })),
    ]
    if (usedCategoryIds.has(null)) {
      result.push({ value: "uncategorized", label: uncategorizedLabel })
    }
    return result
  }, [
    allLabel,
    categories,
    extraOptions,
    leadingOptions,
    uncategorizedLabel,
    usedCategoryIds,
  ])

  // Nothing to choose between.
  if (chips.length <= 1) return null

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0 }}
    >
      <ToggleGroup
        value={value}
        onValueChange={onValueChange}
        variant="outline"
      >
        {chips.map((chip) => (
          <ToggleGroupItem
            key={chip.value}
            value={chip.value}
            icon={chip.icon}
            iconFilled={chip.iconFilled}
            minH={control.md}
            px={16}
          >
            {chip.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </ScrollView>
  )
}
