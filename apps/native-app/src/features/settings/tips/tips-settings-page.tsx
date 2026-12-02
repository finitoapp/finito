import { sqliteTrue } from "@evolu/common"
import {
  addTipFixedAmount,
  addTipPercentage,
  type TipPresetError,
} from "@payky/app-shared/tip-presets"
import type { AppSettingsRow } from "@payky/core/modules/app-settings/app-settings"
import { updateTipSettings } from "@payky/core/modules/app-settings/app-settings-actions"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import {
  defaultTipFixedAmounts,
  defaultTipPercentages,
  maxTipPresetCount,
  parseTipFixedAmounts,
  parseTipPercentages,
  readTipEntrySettings,
} from "@payky/core/modules/app-settings/app-settings-tips"
import { Integer } from "@payky/core/modules/shared/schema"
import Plus from "lucide-react-native/icons/plus"
import RotateCcw from "lucide-react-native/icons/rotate-ccw"
import X from "lucide-react-native/icons/x"
import { useState } from "react"
import { Text, XStack, YStack } from "tamagui"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { Screen } from "../../../components/screen.tsx"
import { SwitchRow } from "../../../components/switch-row.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import { Field, FieldError, FieldLabel } from "../../../components/ui/field.tsx"
import { Input } from "../../../components/ui/input.tsx"
import { Skeleton } from "../../../components/ui/skeleton.tsx"
import { useConfirm } from "../../../hooks/use-confirm.ts"
import { useEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { formatMoney } from "../../../lib/format-money.ts"
import { control, fontSize, shape } from "../../../theme/tokens.ts"
import { TipCustomerPreview, TipEntrySettings } from "./tip-entry-settings.tsx"

/** Smallest first, so the payment screen's options read in order. */
const ascending = (presets: ReadonlyArray<number>) =>
  presets.toSorted((a, b) => a - b)

/**
 * Tip suggestions, as web's `TipsSettingsPage` without its Save: every
 * change is written the moment it is made, and the presets are kept in
 * ascending order. No card, no descriptions (fazole-ui-minimal-copy).
 *
 * Who types the tip shows while tips are on (`TipEntrySettings`), and the
 * presets only while the customer does, as they do nothing otherwise.
 * Removing a preset and resetting to the defaults are confirmed first; the
 * reset replaces the presets only and leaves tips on or off as they are.
 * Until the settings are read, a skeleton holds the switch's place.
 */
export function TipsSettingsPage() {
  const { t } = useTranslation()
  const [settings] = useEvoluQuery(settingsQuery).data

  return (
    <Screen>
      <FadeHeader title={t("settings.tips.title")} />
      {settings === undefined ? (
        <Skeleton h={control.md} rounded={shape.control} />
      ) : (
        <TipsSettingsForm key={settings.id} settings={settings} />
      )}
    </Screen>
  )
}

function TipsSettingsForm({
  settings,
}: {
  readonly settings: Pick<
    AppSettingsRow,
    | "fiatCurrency"
    | "id"
    | "presetTipFixedAmountsJson"
    | "presetTipPercentagesJson"
    | "tipsEnabled"
    | "tipEntry"
    | "tipRoundUpEnabled"
    | "tipConfirmAbovePercent"
  >
}) {
  const runToast = useRunToast()
  const confirm = useConfirm()
  const { t } = useTranslation()
  const locale = useLocale()
  const enabled = settings.tipsEnabled === sqliteTrue
  const percentages = ascending(
    parseTipPercentages(settings.presetTipPercentagesJson)
  )
  const fixedAmounts = ascending(
    parseTipFixedAmounts(settings.presetTipFixedAmountsJson)
  )
  const [percentageInput, setPercentageInput] = useState("")
  const [fixedAmountInput, setFixedAmountInput] = useState("")
  const [percentageError, setPercentageError] = useState<TipPresetError | null>(
    null
  )
  const [fixedAmountError, setFixedAmountError] =
    useState<TipPresetError | null>(null)
  const [pending, setPending] = useState(false)

  // Every write carries the whole setting, as the presets are one setting.
  const save = async (next: {
    readonly enabled?: boolean
    readonly percentages?: ReadonlyArray<number>
    readonly fixedAmounts?: ReadonlyArray<number>
  }) => {
    setPending(true)
    const saved = await runToast(async (run) => {
      await run.ok(
        updateTipSettings({
          enabled: next.enabled ?? enabled,
          percentages: ascending(next.percentages ?? percentages),
          fixedAmounts: ascending(next.fixedAmounts ?? fixedAmounts),
        })
      )
    })
    setPending(false)
    return saved
  }
  const enabledChoice = useInlineChoice(enabled, (next) =>
    save({ enabled: next })
  )

  const addPercentage = async () => {
    const result = addTipPercentage(percentages, percentageInput)
    if (!result.ok) {
      setPercentageError(result.errorKey)
      return false
    }
    setPercentageError(null)
    const saved = await save({ percentages: result.presets })
    if (saved) setPercentageInput("")
    return saved
  }

  const addFixedAmount = async () => {
    const result = addTipFixedAmount(
      fixedAmounts,
      fixedAmountInput,
      settings.fiatCurrency
    )
    if (!result.ok) {
      setFixedAmountError(result.errorKey)
      return false
    }
    setFixedAmountError(null)
    const saved = await save({ fixedAmounts: result.presets })
    if (saved) setFixedAmountInput("")
    return saved
  }

  const resetToDefaults = async () => {
    const confirmed = await confirm({
      title: t("settings.tips.resetConfirm.title"),
      description: t("settings.tips.resetConfirm.description"),
      confirmLabel: t("settings.tips.resetConfirm.confirm"),
      cancelLabel: t("settings.tips.resetConfirm.cancel"),
      variant: "destructive",
    })
    if (!confirmed) return
    setPercentageInput("")
    setFixedAmountInput("")
    setPercentageError(null)
    setFixedAmountError(null)
    await save({
      percentages: [...defaultTipPercentages],
      fixedAmounts: [...defaultTipFixedAmounts],
    })
  }

  /** Asks before a preset is removed, naming it as the list shows it. */
  const confirmRemove = (text: string) =>
    confirm({
      title: t("settings.tips.removeConfirm.title", { value: text }),
      description: t("settings.tips.removeConfirm.description"),
      confirmLabel: t("settings.tips.removeConfirm.confirm"),
      cancelLabel: t("settings.tips.removeConfirm.cancel"),
      variant: "destructive",
    })

  const removePercentage = async (value: number, text: string) => {
    if (!(await confirmRemove(text))) return
    await save({
      percentages: percentages.filter((percentage) => percentage !== value),
    })
  }

  const removeFixedAmount = async (value: number, text: string) => {
    if (!(await confirmRemove(text))) return
    await save({
      fixedAmounts: fixedAmounts.filter((amount) => amount !== value),
    })
  }

  return (
    <YStack gap={20}>
      <Card size="sm">
        <CardContent>
          <SwitchRow
            label={t("settings.tips.enabled.label")}
            checked={enabledChoice.value}
            disabled={enabledChoice.saving}
            onCheckedChange={(next) => {
              void enabledChoice.choose(next)
            }}
          />
        </CardContent>
      </Card>

      {enabledChoice.value ? <TipEntrySettings settings={settings} /> : null}

      {enabledChoice.value &&
      readTipEntrySettings(settings).entry === "customer" ? (
        <>
          <TipCustomerPreview
            currency={settings.fiatCurrency}
            percentages={percentages}
            fixedAmounts={fixedAmounts}
          />

          <TipPresetField
            addLabel={t("settings.tips.percentages.add")}
            disabled={pending}
            error={percentageError}
            keyboardType="number-pad"
            inputValue={percentageInput}
            label={t("settings.tips.percentages.label")}
            maximumKey="settings.tips.percentages.maximum"
            onAdd={addPercentage}
            onInputChange={(value) => {
              setPercentageInput(value)
              setPercentageError(null)
            }}
            onRemove={(value, text) => void removePercentage(value, text)}
            placeholder={t("settings.tips.percentages.placeholder")}
            presets={percentages}
            renderPreset={(value) =>
              t("settings.tips.percentages.value", { value })
            }
          />

          <TipPresetField
            addLabel={t("settings.tips.fixedAmounts.add")}
            disabled={pending}
            error={fixedAmountError}
            keyboardType="decimal-pad"
            inputValue={fixedAmountInput}
            label={t("settings.tips.fixedAmounts.label")}
            maximumKey="settings.tips.fixedAmounts.maximum"
            onAdd={addFixedAmount}
            onInputChange={(value) => {
              setFixedAmountInput(value)
              setFixedAmountError(null)
            }}
            onRemove={(value, text) => void removeFixedAmount(value, text)}
            placeholder={t("settings.tips.fixedAmounts.placeholder")}
            presets={fixedAmounts}
            renderPreset={(value) =>
              formatMoney(
                { value: Integer(value), currency: settings.fiatCurrency },
                locale
              )
            }
          />

          <Button
            label={t("settings.tips.reset")}
            iconStart={RotateCcw}
            variant="ghost"
            disabled={pending}
            onPress={() => void resetToDefaults()}
          />
        </>
      ) : null}
    </YStack>
  )
}

/**
 * One list of presets as chips, each with its labelled remove, then an Add
 * chip while there is room for another (`maxTipPresetCount`) that opens the
 * input and its Add button under the chips; once the list is full, the
 * limit in its place, so it does not vanish without a word.
 */
function TipPresetField({
  addLabel,
  disabled,
  error,
  keyboardType,
  inputValue,
  label,
  maximumKey,
  onAdd,
  onInputChange,
  onRemove,
  placeholder,
  presets,
  renderPreset,
}: {
  readonly addLabel: string
  readonly disabled: boolean
  readonly error: TipPresetError | null
  readonly keyboardType: "number-pad" | "decimal-pad"
  readonly inputValue: string
  readonly label: string
  readonly maximumKey: TipPresetError
  /** Resolves `true` once the preset is stored. */
  readonly onAdd: () => Promise<boolean>
  readonly onInputChange: (value: string) => void
  readonly onRemove: (value: number, text: string) => void
  readonly placeholder: string
  readonly presets: ReadonlyArray<number>
  readonly renderPreset: (value: number) => string
}) {
  const { t } = useTranslation()
  const [adding, setAdding] = useState(false)
  const full = presets.length >= maxTipPresetCount
  const add = async () => {
    if (await onAdd()) setAdding(false)
  }

  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <XStack flexWrap="wrap" gap={8}>
        {presets.map((value) => {
          const text = renderPreset(value)
          return (
            <Button
              key={value}
              size="sm"
              variant="outline"
              rounded={shape.pill}
              label={text}
              aria-label={t("settings.tips.preset.remove", { value: text })}
              disabled={disabled}
              iconEnd={X}
              onPress={() => onRemove(value, text)}
            />
          )
        })}
        {full || adding ? null : (
          <Button
            size="sm"
            variant="secondary"
            rounded={shape.pill}
            label={t("settings.tips.preset.add")}
            aria-label={addLabel}
            iconStart={Plus}
            disabled={disabled}
            onPress={() => setAdding(true)}
          />
        )}
      </XStack>
      {full ? (
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          color="muted-foreground"
        >
          {t(maximumKey)}
        </Text>
      ) : adding ? (
        <XStack gap={8}>
          <YStack flex={1}>
            <Input
              value={inputValue}
              disabled={disabled}
              keyboardType={keyboardType}
              invalid={error !== null}
              placeholder={placeholder}
              autoFocus
              onChangeText={onInputChange}
              onSubmitEditing={() => void add()}
            />
          </YStack>
          <Button
            label={t("settings.tips.preset.add")}
            aria-label={addLabel}
            iconStart={Plus}
            disabled={disabled}
            onPress={() => void add()}
          />
        </XStack>
      ) : null}
      <FieldError>{error === null ? undefined : t(error)}</FieldError>
    </Field>
  )
}
