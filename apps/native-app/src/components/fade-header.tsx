import { router } from "expo-router"
import ArrowLeft from "lucide-react-native/icons/arrow-left"
import Pencil from "lucide-react-native/icons/pencil"
import X from "lucide-react-native/icons/x"
import type { ReactNode } from "react"
import { Text, View, XStack } from "tamagui"
import { useDetailDialog } from "../core/master-pane.ts"
import { useTranslation } from "../hooks/use-translation.ts"
import { control, fontSize, fontWeight, radius } from "../theme/tokens.ts"
import { ScreenBar, ScreenDialogHeader } from "./screen.tsx"
import { Button } from "./ui/button.tsx"
import { Icon } from "./ui/icon.tsx"
import {
  type PressFillColors,
  pressFillClause,
  useFastTransition,
} from "./ui/press-fill.tsx"

/**
 * Back to the previous screen, or home when this one was opened cold: the
 * header's back button, and any screen's own back button drawn without it.
 */
export const goBack = () =>
  router.canGoBack() ? router.back() : router.replace("/")

/**
 * Web `apps/web-app/src/components/fade-header.tsx`: a centered title between
 * two slots, the start one holding a ghost back button, drawn as fazole.fit's
 * `TopBar` (Linky's `packages/ui/src/navigation.tsx`): a bar `control.md`
 * high, `gap-2`, slots as wide, a round ghost icon button with `ArrowLeft`, and a
 * bold 15 title in the text color, with a 12 muted subtitle under it.
 *
 * Inside a `Screen` it stands still above the scrolling content
 * (`ScreenBar`), which scrolls under it, with a line under it once it has
 * (design/0011); it neither fades nor drifts, though it keeps the name of
 * web's bar, which still does.
 *
 * In a dialog over a root (`useDetailDialog`, navigation/0011) it is a
 * dialog's header instead, still above the scrolling content and never
 * fading: the title at the start, as `ui/alert-dialog`'s, and a close button
 * at the end in place of the back button.
 *
 * Native differences: `px-4` comes from `Screen`'s padding; the title is
 * one line, in the text color and a step larger than web's muted one, and
 * the bar never fades (design/0011).
 */

/** A title that can be renamed: pressing it calls `onPress`. */
export interface TitleEdit {
  /** Already translated, the button's name. */
  readonly label: string
  readonly onPress: () => void
}

const titleEditFill = {
  rest: "transparent",
  pressed: "neutral-soft",
} as const satisfies PressFillColors

/**
 * The title as it is, or with `edit` a button around it with a small muted
 * pencil after it, as web's renamable bill title.
 */
export function EditableTitle({
  edit,
  children,
}: {
  readonly edit: TitleEdit | undefined
  readonly children: ReactNode
}) {
  const transition = useFastTransition()
  if (edit === undefined) return children
  return (
    <XStack
      role="button"
      aria-label={edit.label}
      cursor="web:pointer"
      onPress={edit.onPress}
      items="center"
      gap={4}
      px={8}
      mx={-8}
      rounded={radius.md}
      bg={pressFillClause(titleEditFill)}
      transition={transition}
    >
      <View shrink={1} minW={0}>
        {children}
      </View>
      <Icon icon={Pencil} size={14} color="muted-foreground" />
    </XStack>
  )
}

export function FadeHeader({
  title,
  titleEdit,
  subtitle,
  startAddon,
  endAddon,
  customStartAddonOnClick,
}: {
  /** Already translated. */
  readonly title?: string
  /** Makes the title a button that renames what it names. */
  readonly titleEdit?: TitleEdit
  /** A muted second line under the title, as web's bill header has. */
  readonly subtitle?: string
  /** Replaces the back button; `null` leaves the slot empty. */
  readonly startAddon?: ReactNode | null
  /** A trailing control, such as a list's "+". */
  readonly endAddon?: ReactNode
  readonly customStartAddonOnClick?: () => void
}) {
  const { t } = useTranslation()
  const dialog = useDetailDialog()

  if (dialog !== null)
    return (
      <ScreenDialogHeader>
        <XStack items="center" gap={8} pl={24} pr={12} pt={16} pb={8}>
          <View flex={1} minW={0} gap={4}>
            <EditableTitle edit={titleEdit}>
              <Text
                fontSize={fontSize.lg}
                lineHeight={fontSize.lg}
                fontWeight={fontWeight.semibold}
                numberOfLines={1}
                role="heading"
                aria-level={2}
              >
                {title}
              </Text>
            </EditableTitle>
            {subtitle === undefined ? null : (
              <Text
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                color="muted-foreground"
                numberOfLines={1}
              >
                {subtitle}
              </Text>
            )}
          </View>
          {endAddon}
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("dialog.close")}
            onPress={dialog.close}
          >
            <Icon icon={X} size={20} color="color" />
          </Button>
        </XStack>
      </ScreenDialogHeader>
    )

  const bar = (
    // `control.md` high with a button in a slot or without: a `py` on top
    // of the button made the bar 60 on the screens with one (a back, a "+")
    // and pushed their content 16 px further down than on the others.
    <XStack items="center" gap={8} minH={control.md}>
      <View minW={control.md} items="flex-start">
        {startAddon === undefined ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("nav.back")}
            onPress={customStartAddonOnClick ?? goBack}
          >
            <Icon icon={ArrowLeft} size={20} color="color" />
          </Button>
        ) : (
          startAddon
        )}
      </View>
      <View flex={1} items="center">
        <EditableTitle edit={titleEdit}>
          <Text
            text="center"
            fontSize={fontSize.base}
            lineHeight={fontSize.base}
            fontWeight={fontWeight.bold}
            numberOfLines={1}
            role="heading"
            aria-level={2}
          >
            {title}
          </Text>
        </EditableTitle>
        {subtitle === undefined ? null : (
          <Text
            fontSize={fontSize.xs}
            lineHeight={fontSize.xs}
            color="muted-foreground"
            numberOfLines={1}
          >
            {subtitle}
          </Text>
        )}
      </View>
      <View minW={control.md} items="flex-end">
        {endAddon}
      </View>
    </XStack>
  )
  return <ScreenBar>{bar}</ScreenBar>
}
