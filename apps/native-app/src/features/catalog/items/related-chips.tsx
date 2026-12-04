import Plus from "lucide-react-native/icons/plus"
import X from "lucide-react-native/icons/x"
import { Text, XStack } from "tamagui"
import { Button } from "../../../components/ui/button.tsx"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize, shape } from "../../../theme/tokens.ts"

/**
 * "Add also:" under a section's create row (catalog/0012): the related
 * products of the library item saved last in it (`relatedChips`), a chip
 * each that queues its product for a price, and × to dismiss them. Each
 * chip's label names the section it queues to, as the library panel's
 * products do.
 */
export function RelatedChips({
  chips,
  onQueue,
  onDismiss,
}: {
  /** Already translated: the product's name and the section it goes to. */
  readonly chips: ReadonlyArray<{
    readonly id: string
    readonly name: string
    readonly section: string
  }>
  readonly onQueue: (id: string) => void
  readonly onDismiss: () => void
}) {
  const { t } = useTranslation()
  return (
    <XStack flexWrap="wrap" items="center" gap={8} px={16} pb={12}>
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        color="muted-foreground"
      >
        {t("catalog.editor.related.title")}
      </Text>
      {chips.map((chip) => (
        <Button
          key={chip.id}
          variant="secondary"
          size="sm"
          rounded={shape.pill}
          iconStart={Plus}
          label={chip.name}
          aria-label={t("catalog.library.add", {
            name: chip.name,
            section: chip.section,
          })}
          onPress={() => onQueue(chip.id)}
        />
      ))}
      <Button
        variant="ghost"
        size="icon-sm"
        iconStart={X}
        aria-label={t("catalog.editor.related.dismiss")}
        onPress={onDismiss}
      />
    </XStack>
  )
}
