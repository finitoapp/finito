import { type ComponentProps, useContext, useEffect, useRef } from "react"
import { Platform } from "react-native"
import { type GetProps, isWeb, styled, useComposedRefs } from "tamagui"
import { Input as TamaguiInput } from "tamagui/unstyled"
import { control, edge, fontSize, shape } from "../../theme/tokens.ts"
import { useFieldLabelId, useFieldLabelText } from "./field.tsx"
import { SheetSettledContext } from "./sheet-settled.ts"

/**
 * Web `apps/web-app/src/components/ui/input.tsx`, on Tamagui `Input`, in
 * fazole.fit's field (Linky's `packages/ui/src/styles.ts` `fieldStyle`): a
 * 12-round filled control `control.md` (40) high, `px-3`, body text, set off by the
 * kit's control edge (`tokens.ts`'s `edge`, design/0003) for web's
 * `border-input`. Focus lifts the fill to `neutral-soft` and `invalid`
 * tints it, where web recolors the border; the edge stays as it is.
 *
 * Native differences: `invalid` stands in for `aria-invalid`. Every
 * TextInput prop passes through, so `secureTextEntry`, `contextMenuHidden`
 * and the autofill props keep working where a screen relies on them.
 */

const InputFrame = styled(TamaguiInput, {
  name: "Input",
  // Fixed, as the select and the button beside it: with `py` and the
  // body text, Android's TextInput grew a minimum height to 44.
  h: control.md,
  rounded: shape.control,
  // The kit's edge, never the browser's focus outline: focus lifts the fill.
  ...edge("control"),
  outlineWidth: 0,
  bg: "input-bg focus:neutral-soft",
  // Not `px`: on native Tamagui expands it to paddingStart/End too, which
  // beat a caller's `pl`/`pr` (an icon inside the field).
  pl: 12,
  pr: 12,
  py: 0,
  color: "color",
  ...(isWeb ? { fontFamily: "body" } : {}),
  fontSize: fontSize.base,
  placeholderTextColor: "foreground-40",
  caretColor: "primary",

  variants: {
    invalid: { true: { bg: "destructive-tint" } },
  } as const,
})

export type InputProps = GetProps<typeof InputFrame>

/** The field itself, for a screen that moves focus between fields. */
export type InputHandle = ComponentProps<typeof InputFrame>["ref"]

/**
 * Inside a `ui/field` `Field`, TalkBack names it after the `FieldLabel`. Its
 * name is also its `testID`, so an e2e flow finds the input by its label with
 * one `id:` on both platforms (on Android the label's own text matches a text
 * selector too).
 */
export function Input(rawProps: InputProps & { readonly ref?: InputHandle }) {
  const web = Platform.OS === "web"
  const field = useRef<{ readonly focus: () => void } | null>(null)
  const ref = useComposedRefs(field, rawProps.ref)
  // Tamagui's native input drops `autoFocus` for its `autoFocusNative`,
  // which focuses a field as it is attached. In a sheet that focus was lost
  // as the sheet slid into place, so there the field is focused here once
  // the sheet has settled.
  const autoFocus = !web && rawProps.autoFocus === true
  const sheetSettled = useContext(SheetSettledContext)
  useEffect(() => {
    if (autoFocus && sheetSettled === true) field.current?.focus()
  }, [autoFocus, sheetSettled])
  const props = web
    ? toWebInputProps(rawProps)
    : {
        ...rawProps,
        autoFocus: undefined,
        autoFocusNative: autoFocus && sheetSettled === null,
      }
  const fieldLabel = useFieldLabelText()
  const name = props["aria-label"] ?? fieldLabel
  // The disabled look is applied here, not as a variant, so `disabled`
  // still reaches Tamagui's input and makes it read-only.
  const disabledStyle =
    props.disabled === true
      ? ({ opacity: 0.5, bg: "input-disabled" } as const)
      : {}
  return (
    <InputFrame
      aria-labelledby={useFieldLabelId()}
      aria-label={name}
      testID={name}
      {...disabledStyle}
      {...props}
      ref={ref}
    />
  )
}

/**
 * Tamagui's web `Input` is a plain `<input>` that drops the React Native
 * props it marks native-only, so a screen written for Android would lose
 * them in the web export without a word: `secureTextEntry` becomes web's
 * `type="password"`, and `onKeyPress` is fed from `onKeyDown` with the
 * same `{ nativeEvent: { key } }` shape.
 */
function toWebInputProps(
  props: InputProps & { readonly ref?: InputHandle }
): InputProps & { readonly ref?: InputHandle } {
  const { secureTextEntry, onKeyPress, onKeyDown, ...rest } = props
  return {
    ...rest,
    ...(secureTextEntry === true ? { type: "password" } : {}),
    onKeyDown:
      onKeyPress === undefined
        ? onKeyDown
        : (event) => {
            onKeyPress({ nativeEvent: { key: event.key } } as Parameters<
              typeof onKeyPress
            >[0])
            onKeyDown?.(event)
          },
  }
}
