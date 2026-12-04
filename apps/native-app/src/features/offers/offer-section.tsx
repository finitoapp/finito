import type { SharedOwner } from "@evolu/common"
import { priceErrorKey } from "@payky/app-shared/catalog-item-form-schema"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  optionalTextCodec,
  requiredTextCodec,
} from "@payky/app-shared/inline-edit-codecs"
import {
  addOfferSection,
  deleteOfferSection,
  moveOfferSection,
  renameOfferSection,
} from "@payky/core/modules/offer/offer-actions"
import type {
  OfferId,
  OfferLineId,
  OfferSectionId,
} from "@payky/core/modules/offer/offer-types"
import { NonEmptyString255Schema } from "@payky/core/modules/shared/schema"
import ArrowDown from "lucide-react-native/icons/arrow-down"
import ArrowUp from "lucide-react-native/icons/arrow-up"
import BookOpen from "lucide-react-native/icons/book-open"
import ListPlus from "lucide-react-native/icons/list-plus"
import Plus from "lucide-react-native/icons/plus"
import Trash2 from "lucide-react-native/icons/trash-2"
import { type ReactNode, useState } from "react"
import { Text, View, XStack, YStack } from "tamagui"
import { InlineEditField } from "../../components/inline-edit-field.tsx"
import {
  LibraryPictureSlot,
  libraryPictureUrlReader,
  ROW_PICTURE_SIZE,
} from "../../components/library-picture.tsx"
import { Badge } from "../../components/ui/badge.tsx"
import { Button } from "../../components/ui/button.tsx"
import { CardContent, CardHeader } from "../../components/ui/card.tsx"
import { Field, FieldError } from "../../components/ui/field.tsx"
import { Input } from "../../components/ui/input.tsx"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select.tsx"
import { VerticalNavRow } from "../../components/vertical-nav.tsx"
import { useConfirmedRun } from "../../hooks/use-confirmed-run.ts"
import { useProductLibrary } from "../../hooks/use-product-library.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import type { WriteQueue } from "../shared/use-write-queue.ts"
import {
  availabilities,
  availabilityLabels,
  CurrencyCode,
  type OfferDetailLine,
  type OfferDetailSection,
  useOfferLine,
} from "./offer-line-dialog.tsx"

const availabilityBadges = {
  soldOut: { labelKey: "offers.line.soldOut", variant: "destructive" },
  hidden: { labelKey: "offers.line.hidden", variant: "outline" },
} as const satisfies Record<
  NonNullable<OfferDetailLine["availability"]>,
  {
    readonly labelKey: TranslationKey
    readonly variant: "destructive" | "outline"
  }
>

/**
 * A section: its name edited where it reads as the heading, with up, down
 * and delete, its lines, each led by its library picture (offer/0005), and
 * `newLine`, where the next one is typed (offer/0012). In a `table` every
 * line is a row edited in place; otherwise a line opens its dialog and "Add
 * from the catalog" opens the catalog sheet on the section. With the
 * catalog beside the offer (`onToggleTarget`), "Add here" in the header
 * makes the section the one the catalog adds to, or no longer, the button
 * filled while it is. Every section is a part of one card around the
 * offer's sections, a separator between each two.
 */
export function SectionCard({
  owner,
  section,
  first,
  last,
  table,
  selected,
  onToggleTarget,
  newLine,
  onAddItems,
  onOpenLine,
}: {
  readonly owner: SharedOwner
  readonly section: OfferDetailSection
  readonly first: boolean
  readonly last: boolean
  readonly table: boolean
  readonly selected: boolean
  /** `undefined` while the catalog is not beside the offer. */
  readonly onToggleTarget: (() => void) | undefined
  readonly newLine: ReactNode
  readonly onAddItems: () => void
  readonly onOpenLine: (id: OfferLineId) => void
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const runToast = useRunToast()
  const confirmedRun = useConfirmedRun()
  // One read of the library for every line's picture, as the catalog list.
  const productLibrary = useProductLibrary()
  const pictureUrl = libraryPictureUrlReader(productLibrary)
  const picture = (line: OfferDetailLine) =>
    productLibrary.library === undefined ? undefined : (
      <LibraryPictureSlot
        url={pictureUrl(line.libraryProductId, ROW_PICTURE_SIZE)}
      />
    )

  const move = (direction: "up" | "down") =>
    void runToast(async (run) => {
      await run.ok(moveOfferSection({ owner, id: section.id, direction }))
    })

  const remove = () =>
    void confirmedRun(
      {
        title: t("offers.section.delete.confirm.title", {
          name: section.name,
        }),
        description: t("offers.section.delete.confirm.description"),
        confirmLabel: t("offers.delete.confirm.confirm"),
        cancelLabel: t("offers.cancel"),
        variant: "destructive",
      },
      deleteOfferSection({ owner, id: section.id })
    )

  return (
    // One part of the offer's card (`OfferSections`): the card's padding
    // and gap reach its header and content through `CardContext`.
    <YStack gap={16}>
      <CardHeader>
        <XStack items="center" gap={4}>
          <View flex={1} minW={0}>
            <InlineEditField
              look="heading"
              label={t("offers.section.name.label")}
              defaultValue={section.name}
              codec={requiredTextCodec}
              errorKey="offers.name.invalid"
              onSave={(name) =>
                runToast(async (run) => {
                  await run.ok(
                    renameOfferSection({ owner, id: section.id, name })
                  )
                })
              }
            />
          </View>
          {onToggleTarget === undefined ? null : (
            <Button
              variant={selected ? "default" : "ghost"}
              size="icon-sm"
              iconStart={ListPlus}
              aria-label={t("offers.section.target")}
              aria-pressed={selected}
              // TalkBack reads no `aria-pressed`.
              aria-selected={selected}
              onPress={onToggleTarget}
            />
          )}
          <Button
            variant="ghost"
            size="icon-sm"
            iconStart={ArrowUp}
            aria-label={t("offers.moveUp")}
            disabled={first}
            onPress={() => move("up")}
          />
          <Button
            variant="ghost"
            size="icon-sm"
            iconStart={ArrowDown}
            aria-label={t("offers.moveDown")}
            disabled={last}
            onPress={() => move("down")}
          />
          <Button
            variant="ghost"
            size="icon-sm"
            iconStart={Trash2}
            aria-label={t("offers.section.delete")}
            onPress={remove}
          />
        </XStack>
      </CardHeader>
      {section.lines.length === 0 ? null : table ? (
        <CardContent>
          <YStack gap={12}>
            {section.lines.map((line, index) => (
              <OfferLineRow
                key={line.id}
                owner={owner}
                line={line}
                picture={picture(line)}
                first={index === 0}
                last={index === section.lines.length - 1}
                onOpen={() => onOpenLine(line.id)}
              />
            ))}
          </YStack>
        </CardContent>
      ) : (
        <YStack>
          {section.lines.map((line) => {
            const badge =
              line.availability === null
                ? null
                : availabilityBadges[line.availability]
            return (
              <VerticalNavRow
                key={line.id}
                item={{
                  kind: "button",
                  id: line.id,
                  icon: picture(line),
                  accessibilityLabel:
                    badge === null
                      ? t("offers.line.open", { name: line.name })
                      : `${t("offers.line.open", { name: line.name })}, ${t(badge.labelKey)}`,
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
                        {line.name}
                      </Text>
                      {badge === null ? null : (
                        <Badge
                          variant={badge.variant}
                          label={t(badge.labelKey)}
                        />
                      )}
                    </XStack>
                  ),
                  action: (
                    <Text
                      fontSize={fontSize.sm}
                      lineHeight={fontSize.sm}
                      color="muted-foreground"
                    >
                      {formatMoney(
                        { value: line.unitAmount, currency: line.currency },
                        locale
                      )}
                    </Text>
                  ),
                  onPress: () => onOpenLine(line.id),
                }}
              />
            )
          })}
        </YStack>
      )}
      <CardContent>
        <YStack gap={8}>
          {section.lines.length === 0 ? (
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
            >
              {t("offers.section.empty")}
            </Text>
          ) : null}
          {newLine}
          {/* Typing comes first; the catalog sheet is the shortcut. */}
          {onToggleTarget === undefined ? (
            <Button
              self="flex-start"
              variant="ghost"
              size="xs"
              iconStart={BookOpen}
              label={t("offers.items.add")}
              onPress={onAddItems}
            />
          ) : null}
        </YStack>
      </CardContent>
    </YStack>
  )
}

/**
 * A line on a wide window, edited in place: its name, description and
 * price, each saved on its own, its availability, up, down and remove. The
 * fields wrap under each other when the row runs out of width, the price
 * and the actions kept together at its end. Its picture opens the line's
 * dialog, where the library link can be undone (offer/0005).
 */
function OfferLineRow({
  owner,
  line,
  picture,
  first,
  last,
  onOpen,
}: {
  readonly owner: SharedOwner
  readonly line: OfferDetailLine
  readonly picture: ReactNode
  readonly first: boolean
  readonly last: boolean
  readonly onOpen: () => void
}) {
  const { t } = useTranslation()
  const { priceCodec, save, availability, move, remove } = useOfferLine(
    owner,
    line
  )
  return (
    <XStack flexWrap="wrap" items="flex-start" gap={8}>
      {picture === undefined ? null : (
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("offers.line.open", { name: line.name })}
          onPress={onOpen}
        >
          {picture}
        </Button>
      )}
      <View grow={3} flexBasis={200} minW={0}>
        <InlineEditField
          hideLabel
          label={t("offers.name.label")}
          defaultValue={line.name}
          codec={requiredTextCodec}
          errorKey="offers.name.invalid"
          onSave={(name) => save({ name })}
        />
      </View>
      <View grow={2} flexBasis={160} minW={0}>
        <InlineEditField
          hideLabel
          label={t("offers.line.description.label")}
          placeholder={t("offers.line.description.placeholder")}
          defaultValue={line.description}
          codec={optionalTextCodec}
          errorKey="offers.line.description.invalid"
          onSave={(description) => save({ description })}
        />
      </View>
      <XStack ml="auto" items="center" gap={8}>
        <View w={150}>
          <InlineEditField
            hideLabel
            label={t("offers.line.price.label")}
            keyboardType="decimal-pad"
            defaultValue={line.unitAmount}
            codec={priceCodec}
            errorKey={priceErrorKey(false)}
            trailing={<CurrencyCode currency={line.currency} />}
            onSave={(unitAmount) => save({ unitAmount })}
          />
        </View>
        <View w={140}>
          <Select
            value={availability.value}
            items={Object.fromEntries(
              availabilities.map((value) => [
                value,
                t(availabilityLabels[value]),
              ])
            )}
            disabled={availability.saving}
            onValueChange={(next) => void availability.choose(next)}
          >
            <SelectTrigger
              fullWidth
              aria-label={t("offers.line.availability.label")}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent title={t("offers.line.availability.label")}>
              <SelectGroup>
                {availabilities.map((value) => (
                  <SelectItem key={value} value={value}>
                    {t(availabilityLabels[value])}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </View>
        <Button
          variant="ghost"
          size="icon-sm"
          iconStart={ArrowUp}
          aria-label={t("offers.moveUp")}
          disabled={first}
          onPress={() => move("up")}
        />
        <Button
          variant="ghost"
          size="icon-sm"
          iconStart={ArrowDown}
          aria-label={t("offers.moveDown")}
          disabled={last}
          onPress={() => move("down")}
        />
        <Button
          variant="ghost"
          size="icon-sm"
          iconStart={Trash2}
          aria-label={t("offers.line.delete")}
          onPress={() => void remove()}
        />
      </XStack>
    </XStack>
  )
}

/**
 * A new section, named where it will stand: the name typed after the last
 * section and added on the keyboard's submit or the button, no dialog,
 * through the editor's `enqueue`, one after another with its other appends.
 */
export function NewSectionInput({
  owner,
  offerId,
  enqueue,
  onAdded,
}: {
  readonly owner: SharedOwner
  readonly offerId: OfferId
  readonly enqueue: WriteQueue
  readonly onAdded: (id: OfferSectionId) => void
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const [name, setName] = useState("")
  const [invalid, setInvalid] = useState(false)
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    if (saving) return
    const parsed = NonEmptyString255Schema.safeParse(name.trim())
    if (!parsed.success) {
      setInvalid(true)
      return
    }
    setSaving(true)
    const saved = await enqueue(() =>
      runToast(async (run) => {
        onAdded(
          await run.ok(addOfferSection({ owner, offerId, name: parsed.data }))
        )
      })
    )
    setSaving(false)
    if (saved) setName("")
  }

  return (
    <Field>
      <XStack gap={8}>
        <Input
          flex={1}
          minW={0}
          value={name}
          placeholder={t("offers.section.new.placeholder")}
          aria-label={t("offers.section.name.label")}
          invalid={invalid}
          disabled={saving}
          returnKeyType="done"
          onChangeText={(text) => {
            setName(text)
            setInvalid(false)
          }}
          onSubmitEditing={() => void submit()}
        />
        <Button
          variant="secondary"
          iconStart={Plus}
          label={t("offers.section.add")}
          pending={saving}
          onPress={() => void submit()}
        />
      </XStack>
      <FieldError>{invalid ? t("offers.name.invalid") : undefined}</FieldError>
    </Field>
  )
}
