import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  type EditableGeneralItems,
  editableGeneralItems,
  type GeneralItemNamesError,
  joinGeneralItemNames,
  offeredGeneralItems,
} from "@payky/core/modules/tax-document/tax-document-line-utils"
import type { TaxRateRow } from "@payky/core/modules/tax-rate/tax-rate"
import { setGeneralItemNames } from "@payky/core/modules/tax-rate/tax-rate-actions"
import { activeTaxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
import type { TaxRateId } from "@payky/core/modules/tax-rate/tax-rate-types"
import {
  formatTaxRateLabel,
  taxRatePercentageToDecimalString,
} from "@payky/core/modules/tax-rate/tax-rate-utils"
import ChevronRight from "lucide-react-native/icons/chevron-right"
import Plus from "lucide-react-native/icons/plus"
import { useState } from "react"
import { Pressable } from "react-native"
import { Text, View, XStack, YStack } from "tamagui"
import {
  DragHandle,
  DragRow,
  useDragReorder,
} from "../../../components/drag-reorder.tsx"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { Button } from "../../../components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog.tsx"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "../../../components/ui/field.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import { Input } from "../../../components/ui/input.tsx"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../../components/ui/toggle-group.tsx"
import { VerticalNavShell } from "../../../components/vertical-nav.tsx"
import { useEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import {
  edge,
  fontSize,
  fontWeight,
  rowRule,
  shape,
} from "../../../theme/tokens.ts"
import {
  changeGeneralItem,
  findGeneralItem,
  type GeneralItemEdit,
  type GeneralItemPlace,
  moveByOne,
} from "./general-items-edit.ts"

const generalItemNameErrorKeys = {
  comma: "settings.generalItems.error.comma",
  empty: "settings.generalItems.error.empty",
  duplicate: "settings.generalItems.error.duplicate",
  tooLong: "settings.generalItems.error.tooLong",
} satisfies Record<GeneralItemNamesError["type"], TranslationKey>

/** The general item the sheet edits: where it is stored (none for a new one), its rate and name. */
interface EditedGeneralItem {
  readonly from?: GeneralItemPlace
  readonly taxRateId: TaxRateId
  readonly name: string
}

const percentOf = (rate: Pick<TaxRateRow, "rate">) =>
  `${taxRatePercentageToDecimalString(rate.rate)}%`

/**
 * A VAT payer's general items (payment/0040), Finito only: web keeps them
 * as comma-separated names on its tax rates. One section per active rate,
 * lowest first as the keypad shows them, each item a row with a grip to
 * reorder it within its rate; a row or "Add" opens the sheet. A rate never
 * set shows its defaults in the app's language, as the keypad does; editing
 * it writes them as stored, in Czech.
 */
export function GeneralItemsSettingsPage() {
  const { t } = useTranslation()
  const { data: taxRates } = useEvoluQuery(activeTaxRatesQuery)
  const [edited, setEdited] = useState<EditedGeneralItem | null>(null)
  const rates = editableGeneralItems(taxRates)
  const offered = offeredGeneralItems(taxRates)
  const shownName = (item: (typeof offered)[number]) =>
    item.key === undefined
      ? item.name
      : t(`taxRatePrompt.generalItem.${item.key}`)
  const count = rates.reduce((sum, rate) => sum + rate.names.length, 0)

  return (
    <Screen>
      <FadeHeader title={t("settings.generalItems.title")} />
      <Text
        px={4}
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        color="muted-foreground"
      >
        {t("settings.generalItems.description")}
      </Text>
      {rates.map((rate) => {
        const taxRate = taxRates.find((row) => row.id === rate.taxRateId)
        if (taxRate === undefined) return null
        return (
          <RateSection
            key={rate.taxRateId}
            rate={rate}
            title={formatTaxRateLabel(taxRate)}
            percent={percentOf(taxRate)}
            shownNames={offered
              .filter((item) => item.taxRateId === rate.taxRateId)
              .map(shownName)}
            onOpen={(index) =>
              setEdited({
                from: { taxRateId: rate.taxRateId, index },
                taxRateId: rate.taxRateId,
                name: rate.names[index] ?? "",
              })
            }
            onAdd={() => setEdited({ taxRateId: rate.taxRateId, name: "" })}
          />
        )
      })}
      {offered.length === 0 ? null : (
        <Section title={t("settings.generalItems.keypad")}>
          <XStack flexWrap="wrap" gap={6}>
            {offered.map((item, index) => (
              <YStack
                // biome-ignore lint/suspicious/noArrayIndexKey: the order is the identity
                key={index}
                gap={2}
                px={10}
                py={8}
                rounded={shape.control}
                bg="card"
                {...edge("block")}
              >
                <Text
                  fontSize={fontSize.xs}
                  lineHeight={fontSize.xs}
                  fontWeight={fontWeight.semibold}
                >
                  {shownName(item)}
                </Text>
                <Text
                  fontSize={fontSize.xs}
                  lineHeight={fontSize.xs}
                  color="muted-foreground"
                >
                  {percentOf(item)}
                </Text>
              </YStack>
            ))}
          </XStack>
        </Section>
      )}
      <Dialog
        open={edited !== null}
        onOpenChange={(open) => {
          if (!open) setEdited(null)
        }}
      >
        {edited === null ? null : (
          <GeneralItemForm
            edited={edited}
            rates={rates}
            taxRates={taxRates}
            // Without one the keypad of a VAT payer has nothing to sell.
            canDelete={count > 1}
            onClose={() => setEdited(null)}
          />
        )}
      </Dialog>
    </Screen>
  )
}

function RateSection({
  rate,
  title,
  percent,
  shownNames,
  onOpen,
  onAdd,
}: {
  readonly rate: EditableGeneralItems
  readonly title: string
  readonly percent: string
  /** `rate.names` as the keypad shows them. */
  readonly shownNames: ReadonlyArray<string>
  /** Opens the item at this index of `rate.names`. */
  readonly onOpen: (index: number) => void
  readonly onAdd: () => void
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  // The order a drag ended on, as indices into the stored names, shown until
  // the store catches up (the names then differ) or the save fails.
  const namesKey = rate.names.join("\n")
  const [draft, setDraft] = useState<{
    readonly key: string
    readonly order: ReadonlyArray<number>
  } | null>(null)
  if (draft !== null && draft.key !== namesKey) setDraft(null)
  const order =
    draft !== null && draft.key === namesKey
      ? draft.order
      : rate.names.map((_, index) => index)

  const store = (next: ReadonlyArray<number>) => {
    setDraft({ key: namesKey, order: next })
    void runToast(async (run) => {
      const joined = joinGeneralItemNames(
        next.flatMap((index) => rate.names[index] ?? [])
      )
      if (!joined.ok) return generalItemNameErrorKeys[joined.error.type]
      await run.ok(
        setGeneralItemNames([{ id: rate.taxRateId, names: joined.value }])
      )
    }).then((stored) => {
      if (!stored) setDraft(null)
    })
  }
  const rowDrag = useDragReorder(order.map(String), (next) =>
    store(next.map(Number))
  )

  return (
    <Section title={title}>
      <VerticalNavShell>
        {order.map((index, position) => {
          const name = shownNames[index] ?? rate.names[index] ?? ""
          const drag = rowDrag(String(index))
          return (
            <DragRow key={index} drag={drag}>
              <XStack
                items="center"
                gap={8}
                py={4}
                pl={4}
                pr={12}
                bg={drag.isDragging ? "neutral-soft" : "transparent"}
                {...rowRule(position === 0)}
              >
                <DragHandle
                  label={t("settings.generalItems.reorder.aria", { name })}
                  moveUpLabel={t("settings.generalItems.moveUp.aria", {
                    name,
                  })}
                  moveDownLabel={t("settings.generalItems.moveDown.aria", {
                    name,
                  })}
                  drag={drag}
                  onMove={(offset) => {
                    const moved = moveByOne(order, position, offset)
                    if (moved !== undefined) store(moved)
                  }}
                />
                <Pressable
                  role="button"
                  aria-label={name}
                  style={{ flex: 1, minHeight: 48, justifyContent: "center" }}
                  onPress={() => onOpen(index)}
                >
                  <XStack items="center" gap={12}>
                    <Text
                      flex={1}
                      fontSize={fontSize.sm}
                      lineHeight={fontSize.sm}
                      fontWeight={fontWeight.medium}
                    >
                      {name}
                    </Text>
                    <Icon icon={ChevronRight} />
                  </XStack>
                </Pressable>
              </XStack>
            </DragRow>
          )
        })}
        <View {...rowRule(order.length === 0)} p={4}>
          <Button
            variant="ghost"
            iconStart={Plus}
            label={t("settings.generalItems.add", { rate: percent })}
            self="flex-start"
            onPress={onAdd}
          />
        </View>
      </VerticalNavShell>
    </Section>
  )
}

/**
 * The sheet editing one general item, or adding one: its name and its rate.
 * Saving writes the rates it changes, one or two (a move), in one batch, and
 * closes at once; a name the rate could not keep stays open with the error
 * under it. The form mounts only while open, so each opening starts afresh.
 */
function GeneralItemForm({
  edited,
  rates,
  taxRates,
  canDelete,
  onClose,
}: {
  readonly edited: EditedGeneralItem
  readonly rates: ReadonlyArray<EditableGeneralItems>
  readonly taxRates: ReadonlyArray<TaxRateRow>
  readonly canDelete: boolean
  readonly onClose: () => void
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const [name, setName] = useState(edited.name)
  const [taxRateId, setTaxRateId] = useState(edited.taxRateId)
  const [error, setError] = useState<TranslationKey | null>(null)
  const isNew = edited.from === undefined

  const write = (to: GeneralItemEdit["to"]) => {
    // Found again by its name: a sync or a drag may have moved it since the
    // sheet opened, and one deleted meanwhile is left alone.
    const from =
      edited.from === undefined
        ? undefined
        : findGeneralItem(rates, edited.from.taxRateId, edited.name)
    if (edited.from !== undefined && from === undefined) {
      onClose()
      return
    }
    const changes = changeGeneralItem(rates, { from, to })
    if (!changes.ok) {
      setError(generalItemNameErrorKeys[changes.error.type])
      return
    }
    onClose()
    void runToast(async (run) => {
      await run.ok(setGeneralItemNames(changes.value))
    })
  }
  const save = () => write({ taxRateId, name })

  return (
    <DialogContent closeLabel={t("dialog.close")}>
      <DialogHeader>
        <DialogTitle>
          {t(
            isNew
              ? "settings.generalItems.new.title"
              : "settings.generalItems.edit.title"
          )}
        </DialogTitle>
      </DialogHeader>
      <FieldGroup>
        <Field>
          <FieldLabel>{t("settings.generalItems.name.label")}</FieldLabel>
          <Input
            value={name}
            maxLength={255}
            autoFocus={isNew}
            invalid={error !== null}
            aria-label={t("settings.generalItems.name.label")}
            returnKeyType="done"
            onChangeText={(text) => {
              setName(text)
              setError(null)
            }}
            onSubmitEditing={save}
          />
          <FieldDescription>
            {t("settings.generalItems.name.description")}
          </FieldDescription>
          <FieldError>{error === null ? undefined : t(error)}</FieldError>
        </Field>
        <Field>
          <FieldLabel>{t("settings.generalItems.rate.label")}</FieldLabel>
          <ToggleGroup
            aria-label={t("settings.generalItems.rate.label")}
            value={taxRateId}
            variant="outline"
            spacing={1}
            columns={Math.min(rates.length, 3)}
            onValueChange={(next) => {
              setTaxRateId(next)
              setError(null)
            }}
          >
            {rates.map((rate) => (
              <ToggleGroupItem key={rate.taxRateId} value={rate.taxRateId}>
                {percentOf(
                  taxRates.find((row) => row.id === rate.taxRateId) ?? rate
                )}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <FieldDescription>
            {t("settings.generalItems.rate.description")}
          </FieldDescription>
        </Field>
      </FieldGroup>
      {/* The footer stacks from the bottom up: Save on top. */}
      <DialogFooter>
        {isNew ? (
          <Button
            size="lg"
            variant="secondary"
            label={t("settings.generalItems.cancel")}
            onPress={onClose}
          />
        ) : (
          <Button
            size="lg"
            variant="destructive"
            label={t("settings.generalItems.delete")}
            disabled={!canDelete}
            onPress={() => write(undefined)}
          />
        )}
        <Button
          size="lg"
          label={t("settings.generalItems.save")}
          onPress={save}
        />
      </DialogFooter>
    </DialogContent>
  )
}
