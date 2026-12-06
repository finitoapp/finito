import {
  isStarterProductPriceInvalid,
  type StarterPackPricing,
  starterPackGroups,
  starterPackGroupVat,
} from "@payky/app-shared/starter-pack"
import { taxRatePercentageToDecimalString } from "@payky/core/modules/tax-rate/tax-rate-utils"
import Check from "lucide-react-native/icons/check"
import { useRef } from "react"
import { Text, View, XStack, YStack } from "tamagui"
import {
  LibraryPicture,
  libraryPictureUrlReader,
} from "../../components/library-picture.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { Input } from "../../components/ui/input.tsx"
import { VerticalNavTitle } from "../../components/vertical-nav.tsx"
import { useProductLibrary } from "../../hooks/use-product-library.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatAmountParts } from "../../lib/format-money.ts"
import { control, fontSize } from "../../theme/tokens.ts"

/** A product's picture beside its name, as small as a list row allows. */
const PICTURE_SIZE = 40

type Focusable = { readonly focus: () => void } | null

/**
 * The picked starter pack's products to price (onboarding/0017), grouped
 * under their library category, headed by the VAT rate they share in the
 * account's country (`starterPackGroupVat`): each with its picture, its
 * name and a price field in the account's currency, its unit written as the
 * catalog's rows write it ("Kč"). A product with a price is added, a blank
 * one skipped, so there is nothing to check; a price that does not read is
 * marked. A product the catalog already has is dimmed as "In the catalog",
 * with no field. The keyboard's Enter goes on to the next blank price, so
 * prices go in one after another without a tap. Shared by onboarding's last
 * step and the catalog editor, each with its own `pricing`.
 */
export function StarterPackPrices({
  pricing,
  disabled,
  onPriceChange,
}: {
  readonly pricing: StarterPackPricing
  readonly disabled: boolean
  readonly onPriceChange: (productId: string, price: string) => void
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const pictureUrl = libraryPictureUrlReader(useProductLibrary())
  const fields = useRef(new Map<string, Focusable>())
  const { library, starterPack, language, currency, country, inCatalog } =
    pricing
  const unit = formatAmountParts(0, currency, locale).unit
  const groups =
    starterPack.source === null
      ? []
      : starterPackGroups(library, starterPack.source, language)
  // The fields in the order shown, which Enter walks.
  const priceable = groups
    .flatMap(({ products }) => products)
    .map(({ product }) => product.id)
    .filter((id) => !inCatalog.has(id))
  const nextBlank = (id: string) =>
    priceable
      .slice(priceable.indexOf(id) + 1)
      .find((other) => (starterPack.prices[other] ?? "").trim() === "")

  return (
    <YStack gap={4}>
      {groups.map((group) => {
        const { categoryName, products } = group
        const vat = starterPackGroupVat(group, country)
        return (
          <YStack key={categoryName ?? ""}>
            {categoryName === null ? null : (
              <XStack items="flex-end" gap={8}>
                <VerticalNavTitle
                  flex={1}
                  px={0}
                  pt={12}
                  role="heading"
                  aria-level={3}
                >
                  {categoryName}
                </VerticalNavTitle>
                {vat === undefined ? null : (
                  <Text
                    pb={4}
                    fontSize={fontSize.xs}
                    lineHeight={fontSize.xs}
                    color="muted-foreground"
                  >
                    {t("catalog.editor.row.vat", {
                      rate: taxRatePercentageToDecimalString(vat),
                    })}
                  </Text>
                )}
              </XStack>
            )}
            {products.map(({ product, name }) => {
              const added = inCatalog.has(product.id)
              const next = added ? undefined : nextBlank(product.id)
              return (
                <XStack
                  key={product.id}
                  items="center"
                  gap={12}
                  minH={control.lg}
                  opacity={added ? 0.55 : 1}
                >
                  <LibraryPicture
                    url={pictureUrl(product.id, PICTURE_SIZE)}
                    size={PICTURE_SIZE}
                  />
                  <Text flex={1} numberOfLines={2}>
                    {name}
                  </Text>
                  {added ? (
                    <XStack items="center" gap={6}>
                      <Icon icon={Check} size={16} color="muted-foreground" />
                      <Text color="muted-foreground" fontSize={fontSize.sm}>
                        {t("catalog.library.inCatalog")}
                      </Text>
                    </XStack>
                  ) : (
                    <View w={110}>
                      <Input
                        ref={(element) => {
                          fields.current.set(product.id, element)
                          return () => {
                            fields.current.delete(product.id)
                          }
                        }}
                        keyboardType="decimal-pad"
                        text="right"
                        pr={48}
                        value={starterPack.prices[product.id] ?? ""}
                        placeholder={t("catalog.starterPack.pricePlaceholder")}
                        aria-label={t("catalog.starterPack.priceLabel", {
                          name,
                        })}
                        disabled={disabled}
                        invalid={isStarterProductPriceInvalid(
                          starterPack,
                          product.id,
                          currency
                        )}
                        returnKeyType={next === undefined ? "done" : "next"}
                        // The keyboard stays up from one price to the next.
                        submitBehavior={
                          next === undefined ? "blurAndSubmit" : "submit"
                        }
                        onSubmitEditing={() => {
                          if (next !== undefined)
                            fields.current.get(next)?.focus()
                        }}
                        onChangeText={(price) =>
                          onPriceChange(product.id, price)
                        }
                      />
                      <View
                        position="absolute"
                        t={0}
                        b={0}
                        r={12}
                        justify="center"
                        pointerEvents="none"
                      >
                        <Text
                          fontSize={fontSize.sm}
                          lineHeight={fontSize.sm}
                          color="muted-foreground"
                        >
                          {unit}
                        </Text>
                      </View>
                    </View>
                  )}
                </XStack>
              )
            })}
          </YStack>
        )
      })}
    </YStack>
  )
}
