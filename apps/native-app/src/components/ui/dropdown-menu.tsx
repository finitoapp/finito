import type { LucideIcon } from "lucide-react-native"
import {
  type ComponentRef,
  cloneElement,
  createContext,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useContext,
  useRef,
  useState,
} from "react"
import { View as RNView, useWindowDimensions } from "react-native"
import { styled, Text, View } from "tamagui"
import { Dialog as TamaguiDialog } from "tamagui/unstyled"
import { control, edge, fontSize, shape } from "../../theme/tokens.ts"
import {
  cardMinWindowWidth,
  Dialog,
  DialogContent,
  useCloseOnBackButton,
} from "./dialog.tsx"
import { Icon } from "./icon.tsx"
import {
  type PressFillColors,
  pressFillClause,
  useFastTransition,
  useKitTransition,
} from "./press-fill.tsx"
import { Separator } from "./separator.tsx"

/**
 * Web `apps/web-app/src/components/ui/dropdown-menu.tsx`: `DropdownMenu`,
 * `DropdownMenuTrigger` (its `render` element opens the menu),
 * `DropdownMenuContent` (`align`), `DropdownMenuItem` (`variant`
 * `default`/`destructive`) and `DropdownMenuSeparator`; web's labels,
 * groups, checkbox, radio and sub menus are left out until a screen needs
 * them.
 *
 * Tailwind mirrored: content `rounded-lg bg-popover p-1 min-w-32`; item
 * `gap-1.5 rounded-md px-1.5 py-1 text-sm focus:bg-accent`, destructive
 * `text-destructive focus:bg-destructive/10`; separator `-mx-1 my-1 h-px
 * bg-border`. Drawn in the kit's shapes: a 16-round block set off by the
 * block edge (`tokens.ts`'s `edge`, design/0003), items `control.md` high and 12
 * round with a 20 icon, filled under the finger or the pointer.
 *
 * Native differences: on a wide window (`cardMinWindowWidth`, where
 * `ui/dialog` turns into a card) the menu is a popover under its trigger,
 * measured on opening and drawn through Tamagui's unstyled `Dialog` over a
 * clear overlay, so the portal (`react-native-teleport`), Escape and a
 * press outside behave as the kit's dialogs do; below it the items open in
 * `ui/dialog`'s bottom sheet. Android's back button closes either
 * (`useCloseOnBackButton`). The menu is uncontrolled; choosing an item
 * closes it before its `onPress` runs. An item takes its label as text and
 * its icon as `icon`, where web nests an `<svg>`, and may say more in a
 * muted second line, `description`, where web would nest a second `span`.
 */

interface Anchor {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

interface DropdownMenuContextValue {
  readonly open: boolean
  readonly anchor: Anchor | null
  readonly anchorRef: RefObject<ComponentRef<typeof RNView> | null>
  readonly openMenu: () => void
  readonly close: () => void
}

const DropdownMenuContext = createContext<DropdownMenuContextValue | null>(null)

const useDropdownMenu = (): DropdownMenuContextValue => {
  const context = useContext(DropdownMenuContext)
  if (context === null)
    throw new Error("DropdownMenu parts must be inside DropdownMenu")
  return context
}

export function DropdownMenu({ children }: { readonly children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [anchor, setAnchor] = useState<Anchor | null>(null)
  const anchorRef = useRef<ComponentRef<typeof RNView>>(null)
  const openMenu = () => {
    const node = anchorRef.current
    if (node === null) {
      setOpen(true)
      return
    }
    node.measureInWindow((x, y, width, height) => {
      setAnchor({ x, y, width, height })
      setOpen(true)
    })
  }
  return (
    <DropdownMenuContext
      value={{ open, anchor, anchorRef, openMenu, close: () => setOpen(false) }}
    >
      {children}
    </DropdownMenuContext>
  )
}

/** Web's `render` element, a kit `Button` usually, which opens the menu when pressed. */
export function DropdownMenuTrigger({
  render,
}: {
  readonly render: ReactElement<{
    readonly onPress?: () => void
    readonly "aria-haspopup"?: "menu"
    readonly "aria-expanded"?: boolean
  }>
}) {
  const menu = useDropdownMenu()
  return (
    <RNView ref={menu.anchorRef} collapsable={false}>
      {cloneElement(render, {
        onPress: menu.openMenu,
        "aria-haspopup": "menu",
        "aria-expanded": menu.open,
      })}
    </RNView>
  )
}

/** The space between the trigger and the popover, web's `sideOffset`. */
const sideOffset = 4

export function DropdownMenuContent({
  align = "start",
  children,
}: {
  /** Which edge of the trigger the popover lines up with. */
  readonly align?: "start" | "end"
  readonly children: ReactNode
}) {
  const menu = useDropdownMenu()
  const { width: windowWidth } = useWindowDimensions()
  const transition = useKitTransition("fast")
  useCloseOnBackButton(
    menu.open && windowWidth >= cardMinWindowWidth,
    menu.close
  )
  const onOpenChange = (next: boolean) => {
    if (!next) menu.close()
  }
  if (windowWidth < cardMinWindowWidth)
    return (
      <Dialog open={menu.open} onOpenChange={onOpenChange}>
        <DialogContent>
          <View role="menu" gap={2}>
            {children}
          </View>
        </DialogContent>
      </Dialog>
    )
  const anchor = menu.anchor
  // ponytail: always below the trigger; flip above it once a menu opens
  // near the window's foot.
  const place =
    anchor === null
      ? { t: 0, r: 0 }
      : {
          t: anchor.y + anchor.height + sideOffset,
          ...(align === "end"
            ? { r: windowWidth - anchor.x - anchor.width }
            : { l: anchor.x }),
        }
  return (
    <TamaguiDialog modal open={menu.open} onOpenChange={onOpenChange}>
      <TamaguiDialog.Portal>
        <TamaguiDialog.Overlay
          key="overlay"
          position="absolute"
          t={0}
          r={0}
          b={0}
          l={0}
          bg="transparent"
          onPress={menu.close}
        />
        <TamaguiDialog.Content
          key="content"
          position="absolute"
          {...place}
          minW={200}
          maxW={320}
          p={4}
          gap={2}
          rounded={shape.card}
          bg="popover"
          {...edge("block")}
          opacity="1 enter:0 exit:0"
          scale="1 enter:0.95 exit:0.95"
          transition={transition}
          role="menu"
        >
          {children}
        </TamaguiDialog.Content>
      </TamaguiDialog.Portal>
    </TamaguiDialog>
  )
}

const ItemFrame = styled(View, {
  name: "DropdownMenuItem",
  flexDirection: "row",
  items: "center",
  gap: 12,
  minH: control.md,
  px: 12,
  rounded: shape.control,
  cursor: "web:pointer",
  // At rest too, so enabling fades back (`useKitTransition`).
  opacity: 1,

  variants: {
    disabled: { true: { opacity: 0.5, pointerEvents: "none" } },
  } as const,
})

const itemFills = {
  default: { rest: "transparent", pressed: "neutral-soft" },
  destructive: { rest: "transparent", pressed: "destructive-10" },
} as const satisfies Record<"default" | "destructive", PressFillColors>

const itemColors = {
  default: "color",
  destructive: "destructive",
} as const

export function DropdownMenuItem({
  variant = "default",
  icon,
  description,
  disabled = false,
  onPress,
  children,
}: {
  readonly variant?: "default" | "destructive"
  readonly icon?: LucideIcon
  /** Already translated: a muted line under the label. */
  readonly description?: string
  readonly disabled?: boolean
  readonly onPress: () => void
  /** Already translated. */
  readonly children: string
}) {
  const menu = useDropdownMenu()
  const transition = useFastTransition()
  const color = itemColors[variant]
  return (
    <ItemFrame
      disabled={disabled}
      bg={pressFillClause(itemFills[variant])}
      transition={transition}
      onPress={
        disabled
          ? undefined
          : () => {
              menu.close()
              onPress()
            }
      }
      role="menuitem"
      aria-disabled={disabled}
    >
      {icon === undefined ? null : <Icon icon={icon} color={color} />}
      <View flex={1} minW={0} gap={4} py={description === undefined ? 0 : 8}>
        <Text
          numberOfLines={1}
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          color={color}
        >
          {children}
        </Text>
        {description === undefined ? null : (
          <Text
            numberOfLines={2}
            fontSize={fontSize.xs}
            lineHeight={fontSize.xs}
            color="muted-foreground"
          >
            {description}
          </Text>
        )}
      </View>
    </ItemFrame>
  )
}

export function DropdownMenuSeparator() {
  return <Separator my={4} />
}
