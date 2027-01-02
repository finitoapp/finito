import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import Check from "lucide-react-native/icons/check"
import X from "lucide-react-native/icons/x"
import { type ComponentProps, type ReactNode, useEffect, useState } from "react"
import { Text, View, XStack } from "tamagui"
import { z } from "zod"
import { useToast } from "../hooks/use-toast.ts"
import { useTranslation } from "../hooks/use-translation.ts"
import { control, fontSize, fontWeight } from "../theme/tokens.ts"
import { Button } from "./ui/button.tsx"
import { Field, FieldDescription, FieldError, FieldLabel } from "./ui/field.tsx"
import { Input, type InputHandle } from "./ui/input.tsx"

/**
 * A name edited where it is shown: its text as a heading, on no fill until
 * hovered or focused, and no edge, so at rest it reads as the title it is,
 * drawn out to the left by the input's own padding (`headingInset`), so its
 * text lines up with the content under it and the fill grows outward.
 */
const headingInset = 12

const headingLooks = {
  title: {
    fontSize: fontSize["2xl"],
    lineHeight: fontSize["2xl"],
    fontWeight: fontWeight.bold,
  },
  heading: {
    fontSize: fontSize.lg,
    lineHeight: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
} as const

/**
 * Native counterpart of web's `InlineEditField`: the first keystroke starts an
 * edit, Save (or the keyboard's submit key) commits it, Discard drops it. Unlike
 * web there is no focus to hold, so leaving the field changes nothing: the draft
 * stays until it is saved or discarded. `codec` is the same
 * `@payky/app-shared/inline-edit-codecs` codec web uses; `onSave` resolves
 * `true` once the value is stored (a `useRunToast` result), and a `false` keeps
 * the draft so the user can retry.
 *
 * Drawn as web's: label, then the input with Save (a default icon button with
 * `Check`) and Discard (outline, `X`) inside it on the right while editing,
 * then the description and the error.
 *
 * `look` other than `field` draws it as a title or a heading (`headingLooks`)
 * with its label for TalkBack only; `hideLabel` does that for a field whose
 * column says what it is (a table row). `quiet` is such a table cell: its
 * value as plain text, on no fill and no edge until hovered or focused, when
 * it fills as a field, and Escape drops its draft (catalog/0010). `row` is a
 * quiet field at the end of a settings row: its value aligned to the end,
 * beside the pencil, and its placeholder in the accent's ink, inviting a value.
 *
 * `display` is what the field shows while it is neither edited nor focused,
 * in place of the value as typed: a price formatted as the rows around it
 * write it ("55,50 Kč"), with no `trailing` then. `fit` sizes a heading to
 * its text, so what follows it (a pencil, a count) sits right after it,
 * widening to the room left while it is edited, for its Save and Discard.
 * `onActiveChange` tells the caller when the field starts and stops being
 * focused or edited, for one that lays it out otherwise meanwhile (a fitted
 * heading taking its whole row while it is renamed).
 */
export function InlineEditField<T extends string | number | null>({
  label,
  description,
  placeholder,
  keyboardType,
  defaultValue,
  codec,
  errorKey,
  labelAction,
  trailing,
  onSave,
  startEditing = false,
  onEditFinished,
  look = "field",
  hideLabel = false,
  inputRef,
  display,
  fit = false,
  onActiveChange,
}: {
  /** Already translated. */
  readonly label: string
  /** Already translated. */
  readonly description?: string
  readonly placeholder?: string
  readonly keyboardType?: ComponentProps<typeof Input>["keyboardType"]
  readonly defaultValue: T
  readonly codec: z.core.$ZodType<T, string>
  readonly errorKey: TranslationKey
  /** A control beside the label, hidden while editing with its space kept. */
  readonly labelAction?: ReactNode
  /** A control inside the input while idle, hidden during an edit. */
  readonly trailing?: ReactNode
  readonly onSave: (value: T) => Promise<boolean>
  /**
   * Mounts the field already in edit mode, for a caller that renders it only
   * in response to an explicit "edit this" action (a row's rename).
   */
  readonly startEditing?: boolean
  /** Called once the field is back to idle, saved or discarded. */
  readonly onEditFinished?: () => void
  readonly look?: "field" | "quiet" | "row" | keyof typeof headingLooks
  /** Names the input for TalkBack only; implied by any other `look`. */
  readonly hideLabel?: boolean
  /** The input, for a caller that starts an edit from elsewhere (a pencil). */
  readonly inputRef?: InputHandle
  /** Already formatted: shown at rest, neither edited nor focused. */
  readonly display?: string
  /** A heading `look` as wide as its text, not the whole row. */
  readonly fit?: boolean
  /** Whether the field is focused or holds a draft, each time that changes. */
  readonly onActiveChange?: (active: boolean) => void
}) {
  const { t } = useTranslation()
  const toast = useToast()
  const [draft, setDraft] = useState<string | null>(
    startEditing ? z.encode(codec, defaultValue) : null
  )
  const [invalid, setInvalid] = useState(false)
  const [saving, setSaving] = useState(false)
  const [focused, setFocused] = useState(false)
  const formatted = draft === null && !focused && display !== undefined
  const shown = draft ?? (formatted ? display : z.encode(codec, defaultValue))
  const quiet = look === "quiet" || look === "row"
  const headingStyle =
    look === "title" || look === "heading" ? headingLooks[look] : undefined
  const fitted = fit && headingStyle !== undefined
  const padEnd =
    draft !== null
      ? look === "row"
        ? 92
        : 80
      : trailing === undefined
        ? 10
        : look === "row"
          ? 32
          : 48
  const active = focused || draft !== null
  useEffect(() => {
    onActiveChange?.(active)
  }, [active, onActiveChange])

  const discard = () => {
    setDraft(null)
    setInvalid(false)
    onEditFinished?.()
  }

  const commit = async () => {
    if (draft === null || saving) return
    const parsed = z.safeDecode(codec, draft)
    if (!parsed.success) {
      setInvalid(true)
      return
    }
    if (parsed.data === defaultValue) {
      discard()
      return
    }
    setSaving(true)
    const saved = await onSave(parsed.data)
    setSaving(false)
    if (!saved) return
    discard()
    toast.success(t("inlineEdit.saved"))
  }

  return (
    <Field>
      {hideLabel || look !== "field" ? null : labelAction === undefined ? (
        <FieldLabel>{label}</FieldLabel>
      ) : (
        <XStack w="100%" items="center" justify="space-between" gap="2">
          <FieldLabel>{label}</FieldLabel>
          <View
            opacity={draft === null ? 1 : 0}
            pointerEvents={draft === null ? "auto" : "none"}
            aria-hidden={draft !== null}
          >
            {labelAction}
          </View>
        </XStack>
      )}
      <View
        position="relative"
        // Fitted, it is as wide as its text, which its row's room caps.
        {...(fitted ? { h: control.md, ml: -headingInset } : {})}
      >
        {fitted ? (
          // Sizes the field: the input lies over this copy of its text.
          <Text
            aria-hidden
            opacity={0}
            numberOfLines={1}
            pl={12}
            pr={padEnd + 2}
            {...headingStyle}
          >
            {shown === "" ? (placeholder ?? " ") : shown}
          </Text>
        ) : null}
        <Input
          value={shown}
          placeholder={placeholder}
          keyboardType={keyboardType}
          disabled={saving}
          autoCorrect={false}
          invalid={invalid}
          aria-label={label}
          ref={inputRef}
          pr={padEnd}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...(fitted ? { position: "absolute", t: 0, r: 0, b: 0, l: 0 } : {})}
          {...(look === "field"
            ? {}
            : quiet
              ? {
                  borderWidth: 0,
                  ...(look === "row"
                    ? {
                        text: "right",
                        fontSize: fontSize.sm,
                        placeholderTextColor: "accent-text",
                      }
                    : {}),
                  ...(invalid
                    ? {}
                    : { bg: "transparent hover:input-bg focus:neutral-soft" }),
                }
              : {
                  fontSize: headingLooks[look].fontSize,
                  fontWeight: headingLooks[look].fontWeight,
                  borderWidth: 0,
                  ...(fit ? {} : { ml: -headingInset }),
                  ...(invalid
                    ? {}
                    : {
                        bg: "transparent hover:neutral-soft focus:neutral-soft",
                      }),
                })}
          onChangeText={(text) => {
            setDraft(text)
            setInvalid(false)
          }}
          onSubmitEditing={() => {
            void commit()
          }}
          {...(quiet
            ? {
                onKeyPress: (event: { nativeEvent: { key: string } }) => {
                  if (
                    event.nativeEvent.key === "Escape" &&
                    draft !== null &&
                    !saving
                  )
                    discard()
                },
              }
            : {})}
        />
        {draft === null && !formatted && trailing !== undefined ? (
          <View
            position="absolute"
            t={0}
            b={0}
            r={look === "row" ? 0 : 8}
            justify="center"
          >
            {trailing}
          </View>
        ) : null}
        {draft === null ? null : (
          <XStack position="absolute" t={0} b={0} r={4} items="center" gap={2}>
            <Button
              size="icon"
              iconStart={Check}
              aria-label={t("inlineEdit.save")}
              pending={saving}
              onPress={() => {
                void commit()
              }}
            />
            <Button
              variant="outline"
              size="icon"
              iconStart={X}
              aria-label={t("inlineEdit.discard")}
              disabled={saving}
              onPress={discard}
            />
          </XStack>
        )}
      </View>
      {description === undefined ? null : (
        <FieldDescription>{description}</FieldDescription>
      )}
      <FieldError>{invalid ? t(errorKey) : undefined}</FieldError>
    </Field>
  )
}
