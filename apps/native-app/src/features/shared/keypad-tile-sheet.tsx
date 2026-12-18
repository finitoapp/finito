import {
  type BusinessActivityChoice,
  businessActivityChoiceKey,
  businessActivityChoiceOf,
  resolveBusinessActivityChoice,
} from "@payky/app-shared/business-activity-choice"
import { NO_OPTION } from "@payky/app-shared/inline-edit-codecs"
import { keypadTileItemsQuery } from "@payky/core/modules/catalog-item/catalog-item-queries"
import {
  addKeypadTile,
  deleteKeypadTile,
  updateKeypadTile,
} from "@payky/core/modules/catalog-item/keypad-tile-actions"
import {
  builtInKeypadTiles,
  type KeypadTileRef,
} from "@payky/core/modules/catalog-item/keypad-tile-utils"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { isVatPayer } from "@payky/core/modules/legal-entity/legal-entity-utils"
import { NonEmptyString255Schema } from "@payky/core/modules/shared/schema"
import { activeTaxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
import type { TaxRateId } from "@payky/core/modules/tax-rate/tax-rate-types"
import { taxRatePercentageToDecimalString } from "@payky/core/modules/tax-rate/tax-rate-utils"
import Trash from "lucide-react-native/icons/trash"
import { useState } from "react"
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
  FieldError,
  FieldGroup,
  FieldLabel,
} from "../../components/ui/field.tsx"
import { Input } from "../../components/ui/input.tsx"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../components/ui/toggle-group.tsx"
import { useConfirmedRun } from "../../hooks/use-confirmed-run.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import {
  useKeypadTileEligibility,
  useKeypadTileLabel,
  useKeypadTiles,
} from "../../hooks/use-keypad-tiles.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { BusinessActivityField } from "./business-activity-field.tsx"

/** The tile the sheet edits, `"new"` adding one, `null` while closed. */
export type EditedKeypadTile = KeypadTileRef | "new" | null

/**
 * Edits one keypad tile as a tile (payment/0041), from the tiles' settings
 * and from a long press on home's key: its name, its VAT rate (a payer's;
 * required where the account asks for rates) and its business activity
 * (while the account switches them on). A tile is a catalog item underneath,
 * which the core actions write: a new one with no price and Custom price on,
 * so it always can be a tile; the first edit of the built-in set copies it
 * first. The form mounts only while open, so each opening starts afresh.
 */
export function KeypadTileSheet({
  tile,
  onClose,
}: {
  readonly tile: EditedKeypadTile
  readonly onClose: () => void
}) {
  return (
    <Dialog
      open={tile !== null}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      {tile === null ? null : <KeypadTileForm tile={tile} onClose={onClose} />}
    </Dialog>
  )
}

function KeypadTileForm({
  tile,
  onClose,
}: {
  readonly tile: KeypadTileRef | "new"
  readonly onClose: () => void
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const confirmedRun = useConfirmedRun()
  const tileLabel = useKeypadTileLabel()
  const { asksForVatRates } = useKeypadTileEligibility()
  const keypad = useKeypadTiles()
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const { data: taxRates } = useEvoluQuery(activeTaxRatesQuery)
  const { data: items } = useEvoluQuery(keypadTileItemsQuery)
  const vatPayer = isVatPayer(legalEntity)
  const builtIn = builtInKeypadTiles({ vatPayer, taxRates })

  // What the tile is now: a built-in one by its place, under its name in
  // the app's language, or its catalog item; `undefined` once gone.
  const shown =
    tile !== "new" && tile.kind === "builtIn" ? builtIn[tile.index] : undefined
  const item =
    tile !== "new" && tile.kind === "catalogItem"
      ? items.find((one) => one.id === tile.catalogItemId)
      : undefined
  const initial =
    tile === "new"
      ? {
          name: "",
          taxRateId: taxRates.find((rate) => rate.isDefault === 1)?.id ?? null,
          activity: businessActivityChoiceOf(null),
        }
      : shown !== undefined
        ? {
            name: tileLabel(shown).name,
            taxRateId: shown.taxRateId,
            activity: businessActivityChoiceOf(null),
          }
        : item !== undefined
          ? {
              name: item.name,
              taxRateId: item.taxRateId,
              activity: businessActivityChoiceOf(item.businessActivityId),
            }
          : undefined

  const [name, setName] = useState(initial?.name ?? "")
  const [taxRateId, setTaxRateId] = useState(initial?.taxRateId ?? null)
  const [activity, setActivity] = useState<BusinessActivityChoice>(
    initial?.activity ?? businessActivityChoiceOf(null)
  )
  const [nameInvalid, setNameInvalid] = useState(false)
  const [rateMissing, setRateMissing] = useState(false)

  // Gone meanwhile (deleted on another device): nothing left to edit.
  if (initial === undefined) return null

  const showsRate = vatPayer
  const isNew = tile === "new"
  // Deleting the only built-in tile would bring it straight back.
  const canDelete = !isNew && (keypad.source === "custom" || builtIn.length > 1)
  const lastTile = keypad.source === "custom" && keypad.tiles.length === 1

  const save = () => {
    const parsed = NonEmptyString255Schema.safeParse(name.trim())
    const rateMissingNow = showsRate && asksForVatRates && taxRateId === null
    setNameInvalid(!parsed.success)
    setRateMissing(rateMissingNow)
    if (!parsed.success || rateMissingNow) return
    // Only what changed is written: a built-in tile keeps the Czech name
    // its documents print unless it is renamed.
    const changedName = parsed.data === initial.name ? undefined : parsed.data
    const changedRate =
      !showsRate || taxRateId === initial.taxRateId ? undefined : taxRateId
    const changedActivity =
      businessActivityChoiceKey(activity) ===
      businessActivityChoiceKey(initial.activity)
        ? undefined
        : activity
    onClose()
    void runToast(async (run) => {
      const businessActivityId =
        changedActivity === undefined
          ? undefined
          : await run.ok(resolveBusinessActivityChoice(changedActivity))
      if (tile === "new") {
        await run.ok(
          addKeypadTile({
            name: parsed.data,
            taxRateId: showsRate ? taxRateId : null,
            businessActivityId: businessActivityId ?? null,
          })
        )
      } else {
        await run.ok(
          updateKeypadTile(tile, {
            name: changedName,
            taxRateId: changedRate,
            businessActivityId,
          })
        )
      }
    })
  }

  const remove = async () => {
    if (tile === "new") return
    // The confirmation is a dialog of its own, so this one closes first.
    onClose()
    await confirmedRun(
      {
        title: t("settings.keypadTiles.delete.confirm.title", {
          name: initial.name,
        }),
        description: t(
          lastTile
            ? "settings.keypadTiles.delete.confirm.lastDescription"
            : "settings.keypadTiles.delete.confirm.description"
        ),
        confirmLabel: t("settings.keypadTiles.delete.confirm.confirm"),
        cancelLabel: t("settings.keypadTiles.delete.confirm.cancel"),
        variant: "destructive",
      },
      deleteKeypadTile(tile)
    )
  }

  const rateOptions = [
    ...(asksForVatRates
      ? []
      : [{ value: NO_OPTION, label: t("catalog.items.form.taxRate.none") }]),
    ...taxRates.map((rate) => ({
      value: rate.id,
      label: t("home.saleLines.rate", {
        rate: taxRatePercentageToDecimalString(rate.rate),
      }),
    })),
  ]

  return (
    <DialogContent closeLabel={t("dialog.close")}>
      <DialogHeader>
        <DialogTitle>
          {t(
            isNew
              ? "settings.keypadTiles.new.title"
              : "settings.keypadTiles.edit.title"
          )}
        </DialogTitle>
      </DialogHeader>
      <FieldGroup>
        <Field>
          <FieldLabel>{t("settings.keypadTiles.name.label")}</FieldLabel>
          <Input
            value={name}
            maxLength={255}
            autoFocus={isNew}
            invalid={nameInvalid}
            aria-label={t("settings.keypadTiles.name.label")}
            returnKeyType="done"
            onChangeText={(text) => {
              setName(text)
              setNameInvalid(false)
            }}
            onSubmitEditing={save}
          />
          <FieldError>
            {nameInvalid ? t("settings.keypadTiles.name.invalid") : undefined}
          </FieldError>
        </Field>
        {showsRate ? (
          <Field>
            <FieldLabel>{t("settings.keypadTiles.rate.label")}</FieldLabel>
            <ToggleGroup<TaxRateId | typeof NO_OPTION>
              aria-label={t("settings.keypadTiles.rate.label")}
              value={taxRateId ?? (asksForVatRates ? null : NO_OPTION)}
              variant="outline"
              spacing={1}
              columns={Math.min(rateOptions.length, 3)}
              onValueChange={(next) => {
                setTaxRateId(next === NO_OPTION ? null : next)
                setRateMissing(false)
              }}
            >
              {rateOptions.map((option) => (
                <ToggleGroupItem key={option.value} value={option.value}>
                  {option.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <FieldError>
              {rateMissing
                ? t("settings.keypadTiles.rate.required")
                : undefined}
            </FieldError>
          </Field>
        ) : null}
        <BusinessActivityField value={activity} onValueChange={setActivity} />
      </FieldGroup>
      {/* The footer stacks from the bottom up: Save on top, the delete
          last, farthest from it. */}
      <DialogFooter>
        {canDelete ? (
          <Button
            size="lg"
            variant="destructive"
            iconStart={Trash}
            label={t("settings.keypadTiles.delete")}
            onPress={() => void remove()}
          />
        ) : null}
        <Button
          size="lg"
          label={t("settings.keypadTiles.save")}
          onPress={save}
        />
      </DialogFooter>
    </DialogContent>
  )
}
