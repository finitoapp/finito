import type { LibraryProduct } from "@payky/core/integrations/product-library/product-library-client"
import { libraryLanguage } from "@payky/core/integrations/product-library/product-library-client"
import { searchLibraryProducts } from "@payky/core/integrations/product-library/product-library-search"
import { libraryCategoryName } from "@payky/core/integrations/product-library/product-library-utils"
import { type ReactNode, useMemo, useState } from "react"
import { Text, View, XStack, YStack } from "tamagui"
import {
  LibraryPicture,
  libraryPictureUrlReader,
} from "../../components/library-picture.tsx"
import {
  Combobox,
  ComboboxItem,
  ComboboxList,
} from "../../components/ui/combobox.tsx"
import { Input, type InputHandle } from "../../components/ui/input.tsx"
import { useProductLibrary } from "../../hooks/use-product-library.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { fontSize, shape } from "../../theme/tokens.ts"

/** How many library products the name field suggests at most. */
const SUGGESTION_LIMIT = 6

/** The side of a suggestion's picture. */
const SUGGESTION_PICTURE_SIZE = 32

/**
 * An item's name field in the create forms, suggesting products of the
 * product library under it (`docs/plans/product-library.md`): while it is
 * focused and holds text, up to six products whose name or synonym matches,
 * each with its picture and its library category. Typing on ignores them, so
 * the item is saved with exactly what was typed; choosing one hands it to
 * `onChoose`, which fills the form (`libraryProductPrefill`), and hides the
 * list until the name is edited again. Without a loaded library it is the
 * plain name field.
 *
 * Built on the kit's combobox parts, whose input is the name field itself
 * rather than a search in a sheet: the list sits under the field, in the
 * form. Choosing keeps the field focused, so on Android the keyboard stays
 * (`keyboardShouldPersistTaps`); on the web the list keeps a press from
 * blurring the field, which would take the list away before the press
 * lands. Native-only for now: the product library lands in Finito first.
 *
 * On the web the arrow keys walk the suggestions and Enter picks the one
 * reached; a plain Enter never picks one (offer/0012's reason) and goes to
 * `onSubmitEditing`, Escape first leaves the suggestions, then goes to
 * `onEscape`. The catalog editor's create row (catalog/0010) also lists the
 * products the catalog already has (`inCatalog`) as such, not to be picked,
 * shows fewer (`limit`), says what a pick does (`hint`) and, on a phone,
 * draws its price and VAT rate between the name and the suggestions
 * (`beforeSuggestions`), so the price stays in view above the keyboard.
 */
export function LibraryNameField({
  value,
  onChangeText,
  onChoose,
  placeholder,
  invalid,
  disabled,
  autoFocus,
  inCatalog,
  limit = SUGGESTION_LIMIT,
  hint,
  inputRef,
  "aria-label": ariaLabel,
  onSubmitEditing,
  onEscape,
  onFocusChange,
  beforeSuggestions,
}: {
  readonly value: string
  readonly onChangeText: (value: string) => void
  readonly onChoose: (product: LibraryProduct) => void
  /** Already translated. */
  readonly placeholder: string
  readonly invalid: boolean
  readonly disabled: boolean
  readonly autoFocus?: boolean
  /** The library products the catalog has, listed but not to be picked. */
  readonly inCatalog?: ReadonlySet<string>
  readonly limit?: number
  /** Already translated; under the suggestions while there are any. */
  readonly hint?: string
  readonly inputRef?: InputHandle
  /** Already translated; the field's label inside a `Field` names it otherwise. */
  readonly "aria-label"?: string
  /** A plain Enter, with no suggestion reached by the arrow keys. */
  readonly onSubmitEditing?: () => void
  readonly onEscape?: () => void
  /** The field took or lost the cursor (the catalog editor's create row, catalog/0011). */
  readonly onFocusChange?: (focused: boolean) => void
  /** Drawn under the field, above its suggestions. */
  readonly beforeSuggestions?: ReactNode
}) {
  const { t, language } = useTranslation()
  const productLibrary = useProductLibrary()
  const { library } = productLibrary
  const pictureUrl = libraryPictureUrlReader(productLibrary)
  const [focused, setFocused] = useState(false)
  // Set once a suggestion is chosen, cleared by the next edit of the name.
  const [chosen, setChosen] = useState(false)
  // The suggestion the arrow keys reached, cleared by the next edit.
  const [highlight, setHighlight] = useState<string | null>(null)
  const active = library !== undefined && focused && !chosen && !disabled
  const suggestions = useMemo(
    () =>
      library === undefined || !active
        ? []
        : searchLibraryProducts(library, {
            query: value,
            language,
            limit,
          }),
    [library, active, value, language, limit]
  )
  const pickable = suggestions.filter(
    (product) => inCatalog?.has(product.id) !== true
  )
  const highlighted = pickable.find((product) => product.id === highlight)

  const choose = (product: LibraryProduct) => {
    setChosen(true)
    setHighlight(null)
    onChoose(product)
  }

  const edit = (next: string) => {
    setChosen(false)
    setHighlight(null)
    onChangeText(next)
  }

  const onKey = (key: string) => {
    const index = pickable.findIndex((product) => product.id === highlight)
    if (key === "ArrowDown" && pickable.length > 0)
      setHighlight(
        pickable[Math.min(index + 1, pickable.length - 1)]?.id ?? null
      )
    else if (key === "ArrowUp")
      setHighlight(index <= 0 ? null : (pickable[index - 1]?.id ?? null))
    else if (key === "Escape") {
      if (highlight === null) onEscape?.()
      else setHighlight(null)
    }
  }

  return (
    <Combobox<string>
      value={null}
      onValueChange={(id) => {
        const product = pickable.find((candidate) => candidate.id === id)
        if (product !== undefined) choose(product)
      }}
      inputValue={value}
      onInputValueChange={edit}
      disabled={disabled}
    >
      <Input
        ref={inputRef}
        // Only when given: an `aria-label` of `undefined` would hide the
        // field's label, which names the input otherwise.
        {...(ariaLabel === undefined ? {} : { "aria-label": ariaLabel })}
        value={value}
        disabled={disabled}
        invalid={invalid}
        autoComplete="off"
        autoCorrect={false}
        autoFocus={autoFocus}
        placeholder={placeholder}
        onFocus={() => {
          setFocused(true)
          onFocusChange?.(true)
        }}
        onBlur={() => {
          setFocused(false)
          onFocusChange?.(false)
        }}
        onChangeText={edit}
        onKeyPress={(event) => onKey(event.nativeEvent.key)}
        {...(onSubmitEditing === undefined
          ? {}
          : // The keyboard stays up from one field to the next.
            ({ returnKeyType: "next", submitBehavior: "submit" } as const))}
        onSubmitEditing={() => {
          if (highlighted !== undefined) choose(highlighted)
          else onSubmitEditing?.()
        }}
      />
      {beforeSuggestions}
      {library === undefined || suggestions.length === 0 ? null : (
        <View onMouseDown={(event) => event.preventDefault()}>
          <ComboboxList aria-label={t("catalog.library.suggestionsLabel")}>
            {suggestions.map((product) => (
              <ComboboxItem
                key={product.id}
                value={product.id}
                disabled={inCatalog?.has(product.id) === true}
                highlighted={product.id === highlight}
              >
                <XStack items="center" gap={10}>
                  <View
                    w={SUGGESTION_PICTURE_SIZE}
                    h={SUGGESTION_PICTURE_SIZE}
                    rounded={shape.control}
                    bg="neutral-soft"
                    overflow="hidden"
                  >
                    <LibraryPicture
                      url={pictureUrl(product.id, SUGGESTION_PICTURE_SIZE)}
                      size={SUGGESTION_PICTURE_SIZE}
                    />
                  </View>
                  <YStack flex={1} minW={0} gap={2}>
                    <Text
                      fontSize={fontSize.sm}
                      lineHeight={fontSize.sm}
                      numberOfLines={1}
                    >
                      {product.names[libraryLanguage(language)]}
                    </Text>
                    <Text
                      fontSize={fontSize.xs}
                      lineHeight={fontSize.xs}
                      color="muted-foreground"
                      numberOfLines={1}
                    >
                      {inCatalog?.has(product.id) === true
                        ? t("catalog.library.inCatalog")
                        : (libraryCategoryName(library, product, language) ??
                          "")}
                    </Text>
                  </YStack>
                </XStack>
              </ComboboxItem>
            ))}
          </ComboboxList>
          {hint === undefined ? null : (
            <Text
              pt={4}
              fontSize={fontSize.xs}
              lineHeight={fontSize.xs}
              color="muted-foreground"
            >
              {hint}
            </Text>
          )}
        </View>
      )}
    </Combobox>
  )
}
