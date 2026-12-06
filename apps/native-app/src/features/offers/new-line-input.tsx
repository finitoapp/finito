import type { InferRow, SharedOwner } from "@evolu/common"
import {
  createPriceCodec,
  priceErrorKey,
} from "@payky/app-shared/catalog-item-form-schema"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { getFiatCurrency } from "@payky/core/modules/app-settings/app-settings-utils"
import { catalogItemsQuery } from "@payky/core/modules/catalog-item/catalog-item-queries"
import type { CatalogItemId } from "@payky/core/modules/catalog-item/catalog-item-types"
import {
  addOfferLines,
  type OfferLineSource,
} from "@payky/core/modules/offer/offer-actions"
import type { OfferSectionId } from "@payky/core/modules/offer/offer-types"
import { NonEmptyString255Schema } from "@payky/core/modules/shared/schema"
import Check from "lucide-react-native/icons/check"
import Plus from "lucide-react-native/icons/plus"
import { useEffect, useMemo, useRef, useState } from "react"
import { Text, View, XStack, YStack } from "tamagui"
import { z } from "zod"
import { Field, FieldError } from "../../components/ui/field.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { Input } from "../../components/ui/input.tsx"
import { VerticalNavRow } from "../../components/vertical-nav.tsx"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import type { WriteQueue } from "../shared/use-write-queue.ts"
import { suggestCatalogItems } from "./catalog-sections.ts"
import { CurrencyCode } from "./offer-line-dialog.tsx"

type CatalogItemRow = InferRow<typeof catalogItemsQuery>

type Focusable = { readonly focus: () => void } | null

/**
 * A section's new line, typed at the end of its lines (offer/0012): a dish's
 * name, then its price in the account's currency, each taken on the
 * keyboard's submit, so dish, price, dish, price go in without a tap. A
 * saved line clears both fields and puts the cursor back in the name.
 *
 * While the name is typed, the catalog items it may be are suggested under
 * it (`suggestCatalogItems`), those already in the offer checked; picking
 * one, by a tap or, on the web, the arrow keys and Enter, copies that item
 * in as the catalog panel does. A plain Enter goes on to the price: what is
 * typed wins. Every write goes through the editor's `enqueue`.
 *
 * `focusRequested` puts the cursor in the name once, for a section just
 * made, and `onFocused` takes the request back.
 */
export function NewLineInput({
  owner,
  sectionId,
  inOffer,
  enqueue,
  focusRequested,
  onFocused,
}: {
  readonly owner: SharedOwner
  readonly sectionId: OfferSectionId
  readonly inOffer: ReadonlySet<CatalogItemId>
  readonly enqueue: WriteQueue
  readonly focusRequested: boolean
  readonly onFocused: () => void
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const runToast = useRunToast()
  const [settings] = useEvoluQuery(settingsQuery).data
  const currency = getFiatCurrency(settings)
  const items = useEvoluQuery(catalogItemsQuery).data
  const priceCodec = useMemo(
    () => createPriceCodec({ currency, discount: false }),
    [currency]
  )
  const [name, setName] = useState("")
  const [price, setPrice] = useState("")
  const [nameInvalid, setNameInvalid] = useState(false)
  const [priceInvalid, setPriceInvalid] = useState(false)
  const [highlight, setHighlight] = useState<number | null>(null)
  const nameInput = useRef<Focusable>(null)
  const priceInput = useRef<Focusable>(null)

  const suggestions = suggestCatalogItems(items, name)
  const highlighted = highlight === null ? undefined : suggestions[highlight]

  useEffect(() => {
    if (!focusRequested) return
    nameInput.current?.focus()
    onFocused()
  }, [focusRequested, onFocused])

  const append = (lines: ReadonlyArray<OfferLineSource>) =>
    void enqueue(() =>
      runToast(async (run) => {
        await run.ok(addOfferLines({ owner, offerSectionId: sectionId, lines }))
      })
    )

  const clearName = () => {
    setName("")
    setNameInvalid(false)
    setHighlight(null)
    nameInput.current?.focus()
  }

  const pick = (item: CatalogItemRow) => {
    clearName()
    append([item])
  }

  const submitName = () => {
    if (highlighted !== undefined) {
      pick(highlighted)
      return
    }
    const trimmed = name.trim()
    if (trimmed === "") return
    if (!NonEmptyString255Schema.safeParse(trimmed).success) {
      setNameInvalid(true)
      return
    }
    priceInput.current?.focus()
  }

  const submitPrice = () => {
    const parsedName = NonEmptyString255Schema.safeParse(name.trim())
    if (!parsedName.success) {
      setNameInvalid(name.trim() !== "")
      nameInput.current?.focus()
      return
    }
    const parsedPrice = z.safeDecode(priceCodec, price)
    if (!parsedPrice.success) {
      setPriceInvalid(true)
      return
    }
    setPrice("")
    clearName()
    append([
      {
        id: null,
        name: parsedName.data,
        description: null,
        currency,
        unitAmount: parsedPrice.data,
        libraryProductId: null,
      },
    ])
  }

  const moveHighlight = (key: string) => {
    if (suggestions.length === 0) return
    if (key === "ArrowDown")
      setHighlight((current) =>
        current === null ? 0 : Math.min(current + 1, suggestions.length - 1)
      )
    else if (key === "ArrowUp")
      setHighlight((current) =>
        current === null || current === 0 ? null : current - 1
      )
    else if (key === "Escape") setHighlight(null)
  }

  return (
    <YStack gap={4}>
      <XStack items="flex-start" gap={8}>
        <Field flex={1} minW={0}>
          <Input
            ref={(element) => {
              nameInput.current = element
            }}
            value={name}
            placeholder={t("offers.newLine.name.placeholder")}
            aria-label={t("offers.newLine.name.label")}
            invalid={nameInvalid}
            returnKeyType="next"
            // The keyboard stays up from one field to the next.
            submitBehavior="submit"
            onChangeText={(text) => {
              setName(text)
              setNameInvalid(false)
              setHighlight(null)
            }}
            onKeyPress={(event) => moveHighlight(event.nativeEvent.key)}
            onSubmitEditing={submitName}
          />
          <FieldError>
            {nameInvalid ? t("offers.name.invalid") : undefined}
          </FieldError>
        </Field>
        <Field w={130}>
          <View>
            <Input
              ref={(element) => {
                priceInput.current = element
              }}
              value={price}
              placeholder={t("offers.line.price.label")}
              aria-label={t("offers.newLine.price.label")}
              keyboardType="decimal-pad"
              invalid={priceInvalid}
              returnKeyType="done"
              submitBehavior="submit"
              pr={48}
              onChangeText={(text) => {
                setPrice(text)
                setPriceInvalid(false)
              }}
              onSubmitEditing={submitPrice}
            />
            <View
              position="absolute"
              t={0}
              b={0}
              r={12}
              justify="center"
              pointerEvents="none"
            >
              <CurrencyCode currency={currency} />
            </View>
          </View>
          <FieldError>
            {priceInvalid ? t(priceErrorKey(false)) : undefined}
          </FieldError>
        </Field>
      </XStack>
      {suggestions.length === 0 ? null : (
        <YStack aria-label={t("offers.newLine.suggestions")}>
          {suggestions.map((item, index) => {
            const added = inOffer.has(item.id)
            return (
              <VerticalNavRow
                key={item.id}
                item={{
                  kind: "button",
                  id: item.id,
                  label: (
                    <XStack items="center" gap={8}>
                      <Text
                        flex={1}
                        minW={0}
                        numberOfLines={1}
                        fontSize={fontSize.sm}
                        lineHeight={fontSize.sm}
                        fontWeight={fontWeight.medium}
                      >
                        {item.name}
                      </Text>
                      <Text
                        fontSize={fontSize.sm}
                        lineHeight={fontSize.sm}
                        color="muted-foreground"
                      >
                        {formatMoney(
                          { value: item.unitAmount, currency: item.currency },
                          locale
                        )}
                      </Text>
                    </XStack>
                  ),
                  accessibilityLabel: t(
                    added
                      ? "offers.newLine.suggestion.added"
                      : "offers.newLine.suggestion",
                    { name: item.name }
                  ),
                  action: added ? (
                    <Icon icon={Check} color="accent-text" />
                  ) : (
                    <Icon icon={Plus} color="muted-foreground" />
                  ),
                  ...(index === highlight
                    ? { stripeColor: "primary" as const }
                    : {}),
                  onPress: () => pick(item),
                }}
              />
            )
          })}
        </YStack>
      )}
    </YStack>
  )
}
