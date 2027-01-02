import type { Href } from "expo-router"
import type { ReactNode } from "react"
import { Linking } from "react-native"
import { type GetProps, styled, Text, View } from "tamagui"
import { ListItemFrame, YGroup } from "tamagui/unstyled"
import { usePathnameSelect } from "../core/current-pathname.ts"
import { isDetailOf, useMasterPane } from "../core/master-pane.ts"
import { useOpenDetail } from "../hooks/use-open-detail.ts"
import { useAppColors } from "../theme/app-colors.ts"
import type { ThemeColor } from "../theme/themes.ts"
import {
  control,
  edge,
  fontSize,
  fontWeight,
  rowRule,
  shape,
} from "../theme/tokens.ts"
import { LucideGlyph } from "./lucide-glyph"
import { ListGroupLabel, Section } from "./section.tsx"
import { type PressFillColors, pressFillClause } from "./ui/press-fill.tsx"

/**
 * Web `apps/web-app/src/components/vertical-nav.tsx`: a card of rows, each
 * an icon, a label and a trailing action or chevron, drawn as fazole.fit's
 * list (Linky's `packages/ui/src/lists.tsx` `ListRow` in a `Card`): a
 * 16-round `bg-card` shell set off by the kit's block edge (`tokens.ts`'s
 * `edge`, design/0003), and rows `px-4 py-2` at least `control.lg` high that light
 * up with the neutral fill when pressed and the accent tint when active,
 * split by hairline rules in the block edge's tone (`tokens.ts`'s `rowRule`).
 * The title is a `Section` heading above the shell, and items carrying a
 * `group` are split into groups by a `ListGroupLabel` (design/0005).
 *
 * Native difference: a grouped list. The shell is Tamagui `YGroup` and each
 * row a Tamagui `ListItemFrame` running edge to edge, so a row's fill reaches
 * the card's sides and only the first and last rows round their outer
 * corners (the group squares the inner ones).
 *
 * Tailwind mirrored otherwise: the title `p-4 font-bold text-xs
 * text-muted-foreground`, the rows `gap-3 text-sm font-medium`, the chevron
 * `size-4`, the action `shrink-0 pl-2`.
 *
 * Native differences: the shell has no `shadow` (Tamagui 3 `styled()` takes
 * no elevation); a `link` row pushes an expo-router `href` (`useOpenDetail`:
 * in a wide window's master pane it replaces the detail beside it, and the
 * row of the detail shown there is tinted as active, navigation/0002), an
 * `href` row opens the URL outside the app.
 */

/** The shell a `VerticalNav` draws, shared with `ListSkeleton` so the two cannot drift apart. */
export const VerticalNavShell = styled(YGroup, {
  name: "VerticalNavShell",
  bg: "card",
  rounded: shape.card,
  ...edge("block"),
  overflow: "hidden",
})

/**
 * The eyebrow title a list drew inside its shell before design/0005. Kept
 * for the feature screens that still draw one; a new list puts its title in
 * a `Section` above the block instead.
 */
export const VerticalNavTitle = styled(Text, {
  name: "VerticalNavTitle",
  px: 16,
  pt: 16,
  pb: 4,
  fontSize: fontSize.xs,
  lineHeight: fontSize.xs,
  fontWeight: fontWeight.bold,
  letterSpacing: 1,
  textTransform: "uppercase",
  color: "muted-foreground",
})

type NavItemTarget =
  | {
      readonly kind: "link"
      readonly href: Href
      /** Runs as the row opens its screen, to start loading that screen. */
      readonly onOpen?: () => void
    }
  | { readonly kind: "href"; readonly href: string }
  | { readonly kind: "button"; readonly onPress?: () => void }
  /** A read-only row: no press, nothing to activate. */
  | { readonly kind: "static" }

export type VerticalNavItem = NavItemTarget & {
  /** Stable identity for list reconciliation; falls back to the index. */
  readonly id?: string
  /** Already translated; a string is drawn as the row's text. */
  readonly label: ReactNode
  /** Already translated: drawn `xs` muted under a string `label`. */
  readonly description?: string
  /**
   * Already translated: a fact the row states, right-aligned before its
   * action (a link's chevron). A string is drawn muted on one line,
   * shortened to fit; a node as is.
   */
  readonly value?: ReactNode
  readonly action?: ReactNode
  readonly icon?: ReactNode
  readonly disableAction?: boolean
  /** Keep the row visible and announced while preventing its action. */
  readonly disabled?: boolean
  /** Tint a selected static row, as in the active account list item. */
  readonly active?: boolean
  /**
   * Already translated: the group the row belongs to. Where it differs from
   * the previous item's, a `ListGroupLabel` heads the row inside the card.
   */
  readonly group?: string
  /** TalkBack name when `label` is not a string. */
  readonly accessibilityLabel?: string
  /**
   * A 3 px stripe on the row's leading edge, as web's activity rows mark an
   * issue with `shadow-[inset_3px_0_0_…]` (web passes it as `className`).
   */
  readonly stripeColor?: ThemeColor
  /**
   * The stripe the row takes while it is selected (its detail open beside
   * it), in place of `stripeColor`: an activity table's selected row.
   */
  readonly activeStripeColor?: ThemeColor
  /** Web's `data-testid` on the row, for e2e flows. */
  readonly testID?: string
}

export function VerticalNav({
  items,
  empty,
  title,
  titleAction,
  children,
  shrink = false,
  testID,
}: {
  readonly items: ReadonlyArray<VerticalNavItem>
  readonly empty?: ReactNode
  /** Already translated, sentence case: drawn as a `Section` heading above the card. */
  readonly title?: string
  /** A small control at the end of the title's line (a link button). */
  readonly titleAction?: ReactNode
  /** Custom virtualized body, still inside the shared card shell. */
  readonly children?: ReactNode
  /**
   * Size the card to an embedded list's rows but shrink it to its parent,
   * so a long list scrolls inside the card and a short one ends with it.
   */
  readonly shrink?: boolean
  /** Web's `data-testid` on the list, for e2e flows. */
  readonly testID?: string
}) {
  return (
    <Section title={title} action={titleAction} shrink={shrink}>
      <VerticalNavShell shrink={shrink ? 1 : undefined} testID={testID}>
        {children !== undefined ? (
          children
        ) : items.length === 0 && empty !== undefined ? (
          <YGroup.Item>
            <VerticalNavRow
              item={{ kind: "static", disableAction: true, label: empty }}
              first
            />
          </YGroup.Item>
        ) : (
          items.flatMap((item, index) => {
            const key = item.id ?? index
            const row = (
              <YGroup.Item key={key}>
                <VerticalNavRow item={item} first={index === 0} />
              </YGroup.Item>
            )
            if (
              item.group === undefined ||
              item.group === items[index - 1]?.group
            )
              return [row]
            return [
              <YGroup.Item key={`group-${key}`}>
                <View {...rowRule(index === 0)}>
                  <ListGroupLabel>{item.group}</ListGroupLabel>
                </View>
              </YGroup.Item>,
              <YGroup.Item key={key}>
                <VerticalNavRow item={item} first />
              </YGroup.Item>,
            ]
          })
        )}
      </VerticalNavShell>
    </Section>
  )
}

const press = (
  item: VerticalNavItem,
  openDetail: (href: Href) => void
): (() => void) | undefined => {
  switch (item.kind) {
    case "link":
      return () => {
        item.onOpen?.()
        openDetail(item.href)
      }
    case "href":
      return () => void Linking.openURL(item.href)
    case "button":
      return item.onPress
    case "static":
      return undefined
  }
}

/** A row's fill under the finger. */
const rowFill = {
  rest: "transparent",
  pressed: "neutral-soft",
} as const satisfies PressFillColors

/** The corners and edges `YGroup.Item` hands a row, squaring the inner ones. */
type GroupItemStyle = Pick<
  GetProps<typeof ListItemFrame>,
  | "borderTopLeftRadius"
  | "borderTopRightRadius"
  | "borderBottomLeftRadius"
  | "borderBottomRightRadius"
  | "borderTopWidth"
  | "borderBottomWidth"
>

/**
 * One row of a `VerticalNav`, also drawn alone by a few screens: a Tamagui
 * `ListItemFrame`, its fill a flat clause (`ui/press-fill.tsx`) that snaps
 * on with no transition (design/0004): a transition gives every row an
 * animated view, and a list's rows are many. Inside a `VerticalNav` its `YGroup.Item` squares
 * the corners it shares with its neighbours. The label is Tamagui `Text`,
 * the kit's type.
 */
export function VerticalNavRow({
  item,
  first = true,
  px = 16,
  ...groupStyle
}: {
  readonly item: VerticalNavItem
  /**
   * The block's first row, or the first under a group label: no rule above
   * it. A caller drawing rows of its own passes `index === 0`.
   */
  readonly first?: boolean
  /** The row's sides; 12 among a `SettingsTileList`'s own rows, in line with them. */
  readonly px?: 12 | 16
} & Partial<GroupItemStyle>) {
  const openDetail = useOpenDetail()
  const masterPane = useMasterPane()
  const colors = useAppColors()
  // In a master pane the row whose detail is open beside it reads as
  // selected. Only that fact is read from the route, so a navigation renders
  // the rows whose selection it changes, not the whole list under it.
  const detailOpen = usePathnameSelect(
    (pathname) =>
      masterPane !== null &&
      item.kind === "link" &&
      isDetailOf(pathname, item.href)
  )
  const disabled = item.disabled === true
  const onPress = disabled ? undefined : press(item, openDetail)
  const interactive = item.kind !== "static"
  const active = item.active ?? detailOpen
  const stripeColor = active
    ? (item.activeStripeColor ?? item.stripeColor)
    : item.stripeColor
  // The active row is tinted instead, and a static or disabled one is inert.
  const pressable = interactive && !disabled && !active && onPress !== undefined
  return (
    <ListItemFrame
      // So an action can show something on the row's hover (`group-hover:`).
      group
      gap={12}
      minH={control.lg}
      px={px}
      py={8}
      rounded={shape.card}
      {...groupStyle}
      {...rowRule(first)}
      // A rule runs straight across: a row under another squares its top
      // corners, and the shell's clipping rounds the block's own.
      {...(first ? {} : { borderTopLeftRadius: 0, borderTopRightRadius: 0 })}
      borderLeftWidth={stripeColor === undefined ? 0 : 3}
      borderLeftColor={stripeColor ?? "transparent"}
      bg={
        active ? "accent" : pressable ? pressFillClause(rowFill) : "transparent"
      }
      opacity={disabled ? 0.5 : 1}
      cursor={pressable ? "web:pointer" : undefined}
      onPress={pressable ? onPress : undefined}
      accessible={interactive ? true : undefined}
      role={
        item.kind === "link" || item.kind === "href"
          ? "link"
          : item.kind === "button"
            ? "button"
            : undefined
      }
      aria-label={
        item.accessibilityLabel ??
        (typeof item.label === "string"
          ? [item.label, item.description]
              .filter((part) => part !== undefined)
              .join(", ")
          : undefined)
      }
      aria-disabled={disabled || undefined}
      testID={item.testID}
    >
      {item.icon}
      {/* Beside a value the label keeps its width and the value shortens. */}
      <View
        flex={item.value === undefined ? 1 : undefined}
        shrink={item.value === undefined ? undefined : 0}
        minW={0}
        gap={4}
      >
        {typeof item.label === "string" ? (
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            fontWeight={fontWeight.medium}
          >
            {item.label}
          </Text>
        ) : (
          item.label
        )}
        {item.description === undefined ? null : (
          <Text
            fontSize={fontSize.xs}
            lineHeight={fontSize.xs}
            color="muted-foreground"
          >
            {item.description}
          </Text>
        )}
      </View>
      {item.value === undefined ? null : (
        <View flex={1} minW={0} items="flex-end">
          {typeof item.value === "string" ? (
            <Text
              numberOfLines={1}
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
              text="right"
            >
              {item.value}
            </Text>
          ) : (
            item.value
          )}
        </View>
      )}
      {item.disableAction === true ? null : (
        <View shrink={0} pl={8}>
          {item.action ?? (
            <LucideGlyph
              name="chevron-right"
              size={20}
              color={colors.color}
              allowFontScaling={false}
            />
          )}
        </View>
      )}
    </ListItemFrame>
  )
}
