import type { InferRow, SharedOwner } from "@evolu/common"
import {
  createPriceCodec,
  priceErrorKey,
} from "@payky/app-shared/catalog-item-form-schema"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  optionalTextCodec,
  requiredTextCodec,
} from "@payky/app-shared/inline-edit-codecs"
import {
  deleteOfferLine,
  moveOfferLine,
  updateOfferLine,
} from "@payky/core/modules/offer/offer-actions"
import type { offerDetailQuery } from "@payky/core/modules/offer/offer-queries"
import type { OfferLineAvailability } from "@payky/core/modules/offer/offer-types"
import type { FiatCurrency } from "@payky/core/modules/shared/schema"
import ArrowDown from "lucide-react-native/icons/arrow-down"
import ArrowUp from "lucide-react-native/icons/arrow-up"
import Trash2 from "lucide-react-native/icons/trash-2"
import { useMemo } from "react"
import { Text, XStack } from "tamagui"
import { InlineEditField } from "../../components/inline-edit-field.tsx"
import { Button } from "../../components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog.tsx"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "../../components/ui/field.tsx"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../components/ui/toggle-group.tsx"
import { useConfirmedRun } from "../../hooks/use-confirmed-run.ts"
import { useInlineChoice } from "../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { fontSize } from "../../theme/tokens.ts"
import { ItemLibraryPicture } from "../shared/item-library-picture.tsx"

/** An offer as its screen reads it (`offerDetailQuery`), its sections and lines in order. */
export type OfferDetail = InferRow<ReturnType<typeof offerDetailQuery>>
export type OfferDetailSection = OfferDetail["sections"][number]
export type OfferDetailLine = OfferDetailSection["lines"][number]

/** The line the dialog edits, with where it stands in its section. */
export interface OpenOfferLine {
  readonly line: OfferDetailLine
  readonly first: boolean
  readonly last: boolean
}

export type Availability = OfferLineAvailability | "available"

export const availabilityLabels = {
  available: "offers.line.available",
  soldOut: "offers.line.soldOut",
  hidden: "offers.line.hidden",
} as const satisfies Record<Availability, TranslationKey>

export const availabilities = Object.keys(availabilityLabels) as ReadonlyArray<
  keyof typeof availabilityLabels
>

/**
 * One line of an offer: its name, description and price, each saved on its
 * own as the item form's fields are, its availability saved as it is
 * chosen, and up, down and remove. The line belongs to the offer, so none of
 * it reaches the catalog item it was copied from. Its library product shows
 * on top, with "Unlink from library", which takes its picture away for good
 * (offer/0005). `null` keeps it closed.
 */
export function OfferLineDialog({
  owner,
  open,
  onClose,
}: {
  readonly owner: SharedOwner
  readonly open: OpenOfferLine | null
  readonly onClose: () => void
}) {
  return (
    <Dialog
      open={open !== null}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      {open === null ? null : (
        <OfferLineForm owner={owner} {...open} onClose={onClose} />
      )}
    </Dialog>
  )
}

/** A line's currency, after its price in the price field: the line keeps its item's. */
export function CurrencyCode({
  currency,
}: {
  readonly currency: FiatCurrency
}) {
  return (
    <Text
      fontSize={fontSize.sm}
      lineHeight={fontSize.sm}
      color="muted-foreground"
    >
      {currency}
    </Text>
  )
}

/**
 * What a line's editors share, the dialog and a wide window's table row: its
 * saves, its availability saved as it is chosen, its moves and its removal
 * behind a confirmation, and the codec its price is typed in.
 */
export function useOfferLine(owner: SharedOwner, line: OfferDetailLine) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const confirmedRun = useConfirmedRun()
  // How many minor units the price means depends on the line's currency.
  const priceCodec = useMemo(
    () => createPriceCodec({ currency: line.currency, discount: false }),
    [line.currency]
  )

  const save = (
    values: Omit<Parameters<typeof updateOfferLine>[0], "owner" | "id">
  ) =>
    runToast(async (run) => {
      await run.ok(updateOfferLine({ owner, id: line.id, ...values }))
    })

  const availability = useInlineChoice<Availability>(
    line.availability ?? "available",
    (next) => save({ availability: next === "available" ? null : next })
  )

  const move = (direction: "up" | "down") =>
    void runToast(async (run) => {
      await run.ok(moveOfferLine({ owner, id: line.id, direction }))
    })

  const remove = () =>
    confirmedRun(
      {
        title: t("offers.line.delete.confirm.title", { name: line.name }),
        description: t("offers.line.delete.confirm.description"),
        confirmLabel: t("offers.line.delete.confirm.confirm"),
        cancelLabel: t("offers.cancel"),
        variant: "destructive",
      },
      deleteOfferLine({ owner, id: line.id })
    )

  return { priceCodec, save, availability, move, remove }
}

function OfferLineForm({
  owner,
  line,
  first,
  last,
  onClose,
}: OpenOfferLine & {
  readonly owner: SharedOwner
  readonly onClose: () => void
}) {
  const { t } = useTranslation()
  const { priceCodec, save, availability, move, remove } = useOfferLine(
    owner,
    line
  )

  return (
    <DialogContent closeLabel={t("dialog.close")}>
      <DialogHeader>
        <DialogTitle>{t("offers.line.title")}</DialogTitle>
      </DialogHeader>
      <FieldGroup>
        <ItemLibraryPicture
          libraryProductId={line.libraryProductId}
          onUnlink={() => void save({ libraryProductId: null })}
        />
        <InlineEditField
          label={t("offers.name.label")}
          defaultValue={line.name}
          codec={requiredTextCodec}
          errorKey="offers.name.invalid"
          onSave={(name) => save({ name })}
        />
        <InlineEditField
          label={t("offers.line.description.label")}
          placeholder={t("offers.line.description.placeholder")}
          defaultValue={line.description}
          codec={optionalTextCodec}
          errorKey="offers.line.description.invalid"
          onSave={(description) => save({ description })}
        />
        <InlineEditField
          label={t("offers.line.price.label")}
          keyboardType="decimal-pad"
          defaultValue={line.unitAmount}
          codec={priceCodec}
          errorKey={priceErrorKey(false)}
          trailing={<CurrencyCode currency={line.currency} />}
          onSave={(unitAmount) => save({ unitAmount })}
        />
        <Field>
          <FieldLabel>{t("offers.line.availability.label")}</FieldLabel>
          <ToggleGroup
            value={availability.value}
            onValueChange={(next) => void availability.choose(next)}
            aria-label={t("offers.line.availability.label")}
            variant="outline"
            spacing={1}
            columns={3}
            disabled={availability.saving}
          >
            {availabilities.map((value) => (
              <ToggleGroupItem key={value} value={value}>
                {t(availabilityLabels[value])}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <FieldDescription>
            {t("offers.line.availability.description")}
          </FieldDescription>
        </Field>
      </FieldGroup>
      {/* The footer stacks its actions from the bottom up: Done on top,
          the moves under it, and the removal last, farthest from Done. */}
      <DialogFooter>
        <Button
          label={t("offers.line.delete")}
          iconStart={Trash2}
          variant="destructive"
          onPress={() => {
            // The confirmation is a dialog of its own, so this one closes first.
            onClose()
            void remove()
          }}
        />
        <XStack gap={8}>
          <Button
            flex={1}
            variant="secondary"
            iconStart={ArrowUp}
            label={t("offers.moveUp")}
            disabled={first}
            onPress={() => move("up")}
          />
          <Button
            flex={1}
            variant="secondary"
            iconStart={ArrowDown}
            label={t("offers.moveDown")}
            disabled={last}
            onPress={() => move("down")}
          />
        </XStack>
        <Button label={t("offers.done")} onPress={onClose} />
      </DialogFooter>
    </DialogContent>
  )
}
