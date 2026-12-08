import Search from "lucide-react-native/icons/search"
import X from "lucide-react-native/icons/x"
import { useState } from "react"
import { XStack } from "tamagui"
import { control, edge, fontSize, shape } from "../theme/tokens.ts"
import { Button } from "./ui/button.tsx"
import { Icon } from "./ui/icon.tsx"
import { Input } from "./ui/input.tsx"

/**
 * Web `apps/web-app/src/components/search-input.tsx`: a search field on the
 * card background, a muted `Search` icon inside on the left and
 * a round ghost clear button on the right while there is text.
 *
 * Tailwind mirrored: the input `h-12 bg-card pl-12 text-base`, the icon
 * `left-4 size-5 text-muted-foreground`, the clear button `size="icon-sm"
 * right-2 rounded-full`.
 *
 * Native differences: it is `control.md` high, as the kit's other fields
 * (design/0007), where web's is 48, and its icon sits 12 in with 8 before
 * the text, where web's has 16 on either side. Web overlays the icon and pads the input past it. On
 * Android the input's left padding did not take effect and the text ran
 * under the icon, so the row draws the frame and lays the icon, the input
 * and the clear button side by side. The row takes the kit Input's fill and
 * control edge (`tokens.ts`'s `edge`), the fill lifting while the input has
 * focus, and the input inside draws neither.
 */
export function SearchInput({
  value,
  onChange,
  placeholder,
  clearAriaLabel,
  autoFocus,
  onDismiss,
}: {
  readonly value: string
  readonly onChange: (value: string) => void
  /** Already translated, as both texts. */
  readonly placeholder: string
  readonly clearAriaLabel: string
  /** Focuses the field as it mounts, for one opened on demand. */
  readonly autoFocus?: boolean
  /**
   * Escape pressed, the field left while empty or its clear button pressed,
   * which then shows at all times: a field opened on demand closes
   * (navigation/0019).
   */
  readonly onDismiss?: () => void
}) {
  const [focused, setFocused] = useState(false)
  return (
    <XStack
      h={control.md}
      items="center"
      gap={2}
      pl={12}
      pr={8}
      rounded={shape.control}
      bg={focused ? "neutral-soft" : "input-bg"}
      {...edge("control")}
    >
      <Icon icon={Search} size={20} color="muted-foreground" />
      <Input
        flex={1}
        bg="transparent"
        borderWidth={0}
        pl={6}
        fontSize={fontSize.base}
        lineHeight={fontSize.base}
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete="off"
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        autoFocus={autoFocus}
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false)
          if (value === "") onDismiss?.()
        }}
        onKeyPress={(event) => {
          if (event.nativeEvent.key === "Escape") onDismiss?.()
        }}
      />
      {value === "" && onDismiss === undefined ? null : (
        <Button
          variant="ghost"
          size="icon-sm"
          rounded={shape.pill}
          aria-label={clearAriaLabel}
          iconStart={X}
          onPress={onDismiss ?? (() => onChange(""))}
        />
      )}
    </XStack>
  )
}
