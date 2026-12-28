import { activityDayHeading } from "@payky/app-shared/activity-history"
import { paymentMethodLabelKey } from "@payky/app-shared/activity-labels"
import { useNow } from "@payky/app-shared/use-now"
import type { AccountTransactionKind } from "@payky/core/modules/account-transaction/account-transaction-types"
import {
  businessDayOf,
  businessDayStart,
} from "@payky/core/modules/shared/business-day"
import { TimestampMs } from "@payky/core/modules/shared/schema"
import { addDays } from "date-fns"
import type { Href } from "expo-router"
import Receipt from "lucide-react-native/icons/receipt"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { type ReactElement, type ReactNode, useState } from "react"
import { Animated, Platform, View as RNView } from "react-native"
import { Text, View, XStack, YStack } from "tamagui"
import { ListSkeleton } from "../../components/list-skeleton.tsx"
import {
  screenPadding,
  screenPaddingX,
  useFixedHeaderInset,
  useScreenScroll,
} from "../../components/screen.tsx"
import { Badge } from "../../components/ui/badge.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { VerticalNav, VerticalNavRow } from "../../components/vertical-nav.tsx"
import {
  scrollbarWidth,
  useColumnScroll,
} from "../../components/web-column.tsx"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import type { ThemeColor } from "../../theme/themes.ts"
import {
  edge,
  edgeWidth,
  fontSize,
  fontWeight,
  rowRule,
  shape,
} from "../../theme/tokens.ts"
import { paymentMethodIcon } from "../shared/payment-method-display.ts"

/**
 * The pieces Activity's lists share, so its tabs read the same way
 * (navigation/0021): each day is a card of its own under a tab naming the
 * day, with the day's summary beside the tab; a row says what it is and
 * only what needs attention, as pills.
 */

export function ActivityIssueBadges({
  issues,
}: {
  readonly issues: ReadonlyArray<string>
}) {
  if (issues.length === 0) return null
  return (
    <XStack flexWrap="wrap" gap={4}>
      {issues.map((issue) => (
        <Badge
          key={issue}
          icon={TriangleAlert}
          bg="warning-10"
          labelColor="warning"
          label={issue}
        />
      ))}
    </XStack>
  )
}

export function PaymentMethodIcons({
  kinds,
}: {
  readonly kinds: ReadonlyArray<AccountTransactionKind>
}) {
  const { t } = useTranslation()
  if (kinds.length === 0) return null
  return (
    <XStack items="center" gap={4}>
      {Array.from(new Set(kinds), (kind) => (
        <View key={kind} accessible aria-label={t(paymentMethodLabelKey[kind])}>
          <Icon
            icon={paymentMethodIcon[kind]}
            size={14}
            color="muted-foreground"
          />
        </View>
      ))}
    </XStack>
  )
}

/** The row's right column: the amount, bold, over its status label if any. */
export function ActivityAmount({
  amount,
  isVoid,
  color = "color",
  statusLabel,
}: {
  readonly amount: string
  /** Struck through: money that never arrived and never will. */
  readonly isVoid: boolean
  readonly color?: ThemeColor
  readonly statusLabel?: string
}) {
  return (
    <YStack items="flex-end" gap={4}>
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={isVoid ? fontWeight.normal : fontWeight.bold}
        fontVariant={["tabular-nums"]}
        color={isVoid ? "muted-foreground" : color}
        textDecorationLine={isVoid ? "line-through" : "none"}
      >
        {amount}
      </Text>
      {statusLabel === undefined ? null : (
        <Text
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          fontWeight={fontWeight.medium}
          color="muted-foreground"
        >
          {statusLabel}
        </Text>
      )}
    </YStack>
  )
}

/**
 * How a row's pill reads (navigation/0021): `attention` asks staff to act,
 * in amber, and gives the row its amber stripe; `neutral` states a fact (a
 * refund); `muted` is plain muted text (how an ended payment ended).
 */
export type ActivityPillTone = "attention" | "neutral" | "muted"

export interface ActivityPill {
  /** Unique among the row's pills. */
  readonly id: string
  /** Already translated. */
  readonly label: string
  readonly tone: ActivityPillTone
}

const pillColors = {
  attention: { bg: "warning-10", color: "warning" },
  neutral: { bg: "neutral-soft", color: "muted-foreground" },
} as const satisfies Record<
  Exclude<ActivityPillTone, "muted">,
  { readonly bg: ThemeColor; readonly color: ThemeColor }
>

/** A row's pills, wrapping; nothing without any. */
export function ActivityPills({
  pills,
}: {
  readonly pills: ReadonlyArray<ActivityPill>
}) {
  if (pills.length === 0) return null
  return (
    <XStack flexWrap="wrap" items="center" gap={4}>
      {pills.map((pill) =>
        pill.tone === "muted" ? (
          <Text
            key={pill.id}
            numberOfLines={1}
            fontSize={fontSize.xs}
            lineHeight={fontSize.xs}
            color="muted-foreground"
          >
            {pill.label}
          </Text>
        ) : (
          <Badge
            key={pill.id}
            bg={pillColors[pill.tone].bg}
            labelColor={pillColors[pill.tone].color}
            label={pill.label}
          />
        )
      )}
    </XStack>
  )
}

export interface ActivityRowData {
  readonly id: string
  /** Already translated or user-entered. */
  readonly title: string
  /**
   * The time, in a column of its own left of a phone's row in place of the
   * status icon (navigation/0021).
   */
  readonly time?: string
  /** The parts of the muted details line, after the methods' icons. */
  readonly details: ReadonlyArray<string>
  readonly methodKinds: ReadonlyArray<AccountTransactionKind>
  /** What needs attention, under the details (navigation/0021). */
  readonly pills?: ReadonlyArray<ActivityPill>
  /** Left of a phone's row, where it has no `time`. */
  readonly statusIcon?: ReactNode
  readonly amount: string
  /** The amount's ink on a phone, as incoming money's green. */
  readonly amountColor?: ThemeColor
  readonly isVoid: boolean
  /** Under the amount on a phone; none leaves the amount alone. */
  readonly statusLabel?: string
  readonly href: Href
  /** Starts loading the screen `href` opens, as the row is pressed. */
  readonly onOpen?: () => void
  /** The row's cell per column key, when its list draws a table. */
  readonly cells?: Readonly<Record<string, ReactNode>>
  /** Drawn under the row before it, as a corrective document under its original. */
  readonly indent?: boolean
  /**
   * Drawn in a table only: a split bill's payments, which the bill's row on
   * a phone sums up.
   */
  readonly tableOnly?: boolean
}

/** Whether a row asks staff to act, and so takes the amber stripe. */
const needsAttention = (row: ActivityRowData): boolean =>
  (row.pills ?? []).some((pill) => pill.tone === "attention")

/**
 * What a screen reader reads for a row: its label replaces what the row
 * draws, so it names the pills too.
 */
const rowLabel = (row: ActivityRowData): string =>
  [
    row.time,
    row.title,
    row.amount,
    row.statusLabel,
    ...(row.pills ?? []).map((pill) => pill.label),
  ]
    .filter((part) => part !== undefined)
    .join(", ")

/** One column of an activity table (navigation/0020). */
export interface ActivityColumn {
  readonly key: string
  /** Already translated. */
  readonly label: string
  /** The column's share of the row's width. */
  readonly flex: number
  readonly align?: "end"
  /** How the column's string cells are set: semibold, or muted. */
  readonly emphasis?: "strong" | "muted"
}

export interface ActivityGroup {
  readonly key: string
  /** The day, named on its tab (`activityDayHeading`). */
  readonly date: Date
  /**
   * Right of the tab: a muted count (on a wide list only) and the bold
   * total, each left out when unknown, as for a day that may continue on
   * the next page.
   */
  readonly summary?: { readonly label?: string; readonly total?: string }
  /**
   * The cells of the row closing the day's table, per column key: what the
   * day comes to (navigation/0021). Only a table draws it.
   */
  readonly totals?: Readonly<Record<string, ReactNode>>
  readonly rows: ReadonlyArray<ActivityRowData>
  /**
   * Above the day's tab, scrolling with the list: a heading for the days
   * from here on, as the documents summary's earlier days (closing/0020).
   */
  readonly heading?: ReactNode
  /**
   * The card's own body in place of `rows`, given the columns while the
   * list draws a table: the documents summary's day (closing/0020).
   */
  readonly content?: (
    table: ReadonlyArray<ActivityColumn> | undefined
  ) => ReactNode
}

/**
 * The width from which a list with columns draws them as a table, as on the
 * desktop's mockups, rather than as the phone's two-line rows.
 */
const tableMinWidth = 640

/** A table's rail beside it (the accounts on Transactions) and its gap. */
const railWidth = 220
const railGap = 16

/** The space between two days' cards. */
const dayGap = 20

/** A tab's top corners, a control's: rounder would pinch its short sides. */
const tabRadius = shape.control

/**
 * A table cell: a string on one line, shortened to fit; a node as is. The
 * columns' names are small capitals in the muted ink; a totals row is set
 * semibold.
 */
export function Cell({
  column,
  children,
  kind,
}: {
  readonly column: ActivityColumn
  readonly children: ReactNode
  readonly kind: "head" | "body" | "total"
}) {
  const head = kind === "head"
  const strong = kind === "total" || column.emphasis === "strong"
  return (
    <View
      flex={column.flex}
      minW={0}
      items={column.align === "end" ? "flex-end" : "flex-start"}
    >
      {typeof children === "string" ? (
        <Text
          numberOfLines={1}
          fontSize={head ? fontSize.xs : fontSize.sm}
          lineHeight={head ? fontSize.xs : fontSize.sm}
          fontWeight={head || strong ? fontWeight.semibold : fontWeight.normal}
          fontVariant={["tabular-nums"]}
          textTransform={head ? "uppercase" : "none"}
          color={
            head || (kind === "body" && column.emphasis === "muted")
              ? "muted-foreground"
              : "color"
          }
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </View>
  )
}

/**
 * A day's tab (navigation/0021): the day's name and date on the card's fill,
 * rimmed by the card's edge but at its foot, where it reaches over the
 * card's top edge so the two read as one shape; beside it, on the page, the
 * day's summary. It stays at the top while its day scrolls under it, on the
 * page's fill, so the rows do not show through the summary.
 */
function DayTab({
  group,
  dayEndHour,
  wide,
}: {
  readonly group: ActivityGroup
  readonly dayEndHour: number
  readonly wide: boolean
}) {
  const locale = useLocale()
  // Ticks at the day's end, so a list left open overnight renames its days.
  const now = useNow((at) => [
    TimestampMs(
      businessDayStart(
        addDays(businessDayOf(at, dayEndHour), 1),
        dayEndHour
      ).getTime()
    ),
  ])
  const heading = activityDayHeading({
    date: group.date,
    now: businessDayOf(now, dayEndHour),
    locale,
    weekday: wide ? "long" : "short",
  })
  const label = wide ? group.summary?.label : undefined
  const total = group.summary?.total
  return (
    <XStack bg="background" items="flex-end" justify="space-between" gap={12}>
      <XStack
        role="heading"
        items="baseline"
        gap={wide ? 10 : 8}
        px={wide ? 18 : 14}
        pt={wide ? 11 : 10}
        pb={wide ? 10 : 9}
        bg="card"
        {...edge("block")}
        borderBottomWidth={0}
        borderTopLeftRadius={tabRadius}
        borderTopRightRadius={tabRadius}
        // Over the card's top edge, which the tab's fill hides beneath it.
        mb={-edgeWidth}
        z={1}
      >
        <Text
          fontSize={wide ? fontSize.base : fontSize.sm}
          lineHeight={wide ? fontSize.base : fontSize.sm}
          fontWeight={fontWeight.bold}
        >
          {heading.title}
        </Text>
        <Text
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
        >
          {heading.subtitle}
        </Text>
      </XStack>
      {label === undefined && total === undefined ? null : (
        <XStack shrink={1} items="baseline" gap={6} px={4} pb={9}>
          {label === undefined ? null : (
            <Text
              numberOfLines={1}
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
            >
              {total === undefined ? label : `${label} ·`}
            </Text>
          )}
          {total === undefined ? null : (
            <Text
              numberOfLines={1}
              fontSize={wide ? fontSize.base : fontSize.sm}
              lineHeight={wide ? fontSize.base : fontSize.sm}
              fontWeight={fontWeight.bold}
              fontVariant={["tabular-nums"]}
            >
              {total}
            </Text>
          )}
        </XStack>
      )}
    </XStack>
  )
}

/** A table's column names, at the top of each day's card. */
export function ActivityTableColumns({
  columns,
}: {
  readonly columns: ReadonlyArray<ActivityColumn>
}) {
  return (
    <XStack w="100%" gap={12} px={16} pt={14} pb={10}>
      {columns.map((column) => (
        <Cell key={column.key} column={column} kind="head">
          {column.label}
        </Cell>
      ))}
    </XStack>
  )
}

/**
 * A day's rows in a table (navigation/0020, 0021): the column names, then
 * the rows, each opened by pressing it anywhere, so it draws no chevron,
 * the selected one, whose detail is open beside the table, taking the gold
 * stripe; then the day's totals, when the list gives them.
 */
function ActivityTableRows({
  group,
  columns,
}: {
  readonly group: ActivityGroup
  readonly columns: ReadonlyArray<ActivityColumn>
}) {
  return (
    <>
      <ActivityTableColumns columns={columns} />
      {group.rows.map((row) => (
        <VerticalNavRow
          key={row.id}
          first={false}
          borderBottomLeftRadius={0}
          borderBottomRightRadius={0}
          item={{
            id: row.id,
            kind: "link",
            href: row.href,
            onOpen: row.onOpen,
            accessibilityLabel: rowLabel(row),
            stripeColor: needsAttention(row) ? "warning-fill" : undefined,
            activeStripeColor: "primary",
            disableAction: true,
            label: (
              <XStack w="100%" gap={12} items="center">
                {columns.map((column, index) => (
                  <Cell key={column.key} column={column} kind="body">
                    {index === 0 && row.indent === true ? (
                      <Text
                        numberOfLines={1}
                        pl={16}
                        fontSize={fontSize.sm}
                        lineHeight={fontSize.sm}
                        color="muted-foreground"
                      >
                        {`↳ ${String(row.cells?.[column.key] ?? "")}`}
                      </Text>
                    ) : (
                      (row.cells?.[column.key] ?? "")
                    )}
                  </Cell>
                ))}
              </XStack>
            ),
          }}
        />
      ))}
      {group.totals === undefined ? null : (
        <XStack
          w="100%"
          gap={12}
          px={16}
          py={14}
          items="flex-start"
          bg="neutral-soft"
          {...rowRule(false)}
        >
          {columns.map((column) => (
            <Cell key={column.key} column={column} kind="total">
              {group.totals?.[column.key] ?? ""}
            </Cell>
          ))}
        </XStack>
      )}
    </>
  )
}

/**
 * A day's rows on a phone (navigation/0021): the time, or the status icon,
 * left; the title over the methods and details, and the pills; the amount
 * right.
 */
function ActivityListRows({ group }: { readonly group: ActivityGroup }) {
  const rows = group.rows.filter((row) => row.tableOnly !== true)
  return rows.map((row, index) => (
    <VerticalNavRow
      key={row.id}
      first={index === 0}
      borderTopLeftRadius={0}
      borderTopRightRadius={0}
      borderBottomLeftRadius={0}
      borderBottomRightRadius={0}
      item={{
        id: row.id,
        kind: "link",
        href: row.href,
        onOpen: row.onOpen,
        accessibilityLabel: rowLabel(row),
        stripeColor: needsAttention(row) ? "warning-fill" : undefined,
        icon:
          row.time === undefined ? (
            <View p={8} ml={row.indent === true ? 24 : 0}>
              {row.statusIcon}
            </View>
          ) : (
            <View w={40} self="flex-start" ml={row.indent === true ? 24 : 0}>
              <Text
                fontSize={fontSize.xs}
                lineHeight={fontSize.sm}
                fontVariant={["tabular-nums"]}
                color="muted-foreground"
              >
                {row.time}
              </Text>
            </View>
          ),
        label: (
          <YStack w="100%" gap={4} items="flex-start">
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              fontWeight={row.isVoid ? fontWeight.normal : fontWeight.semibold}
              color={row.isVoid ? "muted-foreground" : "color"}
              numberOfLines={1}
            >
              {row.title}
            </Text>
            <XStack flexWrap="wrap" items="center" gap={6}>
              <PaymentMethodIcons kinds={row.methodKinds} />
              {row.details.length === 0 ? null : (
                <Text
                  fontSize={fontSize.xs}
                  lineHeight={fontSize.xs}
                  color="muted-foreground"
                >
                  {row.details.join(" · ")}
                </Text>
              )}
            </XStack>
            <ActivityPills pills={row.pills ?? []} />
          </YStack>
        ),
        action: (
          <View self="flex-start">
            <ActivityAmount
              amount={row.amount}
              isVoid={row.isVoid}
              color={row.amountColor}
              statusLabel={row.statusLabel}
            />
          </View>
        ),
      }}
    />
  ))
}

/** A day's card under its tab, its corner under the tab square. */
function DayCard({
  group,
  columns,
}: {
  readonly group: ActivityGroup
  readonly columns: ReadonlyArray<ActivityColumn> | undefined
}) {
  return (
    <View pb={dayGap}>
      <YStack
        bg="card"
        overflow="hidden"
        {...edge("block")}
        rounded={shape.card}
        borderTopLeftRadius={0}
      >
        {group.content !== undefined ? (
          group.content(columns)
        ) : columns === undefined ? (
          <ActivityListRows group={group} />
        ) : (
          <ActivityTableRows group={group} columns={columns} />
        )}
      </YStack>
    </View>
  )
}

/** A list item: a heading above a day, a day's tab, which sticks, or the card under it. */
interface DayItem {
  readonly part: "heading" | "tab" | "card"
  readonly group: ActivityGroup
}

/**
 * Day-grouped, paginated list (`useInfinitePages`) as one `FlatList` of each
 * day's tab and card with stable keys, so live updates move rows instead of
 * remounting the list; a day's tab sticks at the top while its day scrolls
 * under it (`stickyHeaderIndices`). An empty history is the titled card
 * with web's empty state. It scrolls under `ActivityLayout`'s header and
 * tabs, which stand still above it (`FixedHeader`), so a tab sticks right
 * under them.
 */
export function ActivityList({
  groups,
  dayEndHour = 0,
  columns,
  header,
  rail,
  withoutRail,
  emptyListTitle,
  emptyTitle,
  emptyDescription,
  hasMore,
  isPending,
  loadMore,
}: {
  readonly groups: ReadonlyArray<ActivityGroup>
  /** The hour the groups' days end at (settings/0014); midnight if left out. */
  readonly dayEndHour?: number
  /**
   * The rows' columns: a list as wide as `tableMinWidth` draws each day as
   * a table of them (navigation/0020).
   */
  readonly columns?: ReadonlyArray<ActivityColumn>
  /** Above the days, scrolling with them: the payments' filter chips. */
  readonly header?: ReactElement
  /**
   * Left of a table on a window wide enough for both, standing while the
   * days scroll: Transactions' accounts (navigation/0020).
   */
  readonly rail?: ReactElement
  /** Above `header` where the rail is not drawn: the rail's choice as chips. */
  readonly withoutRail?: ReactElement
  /** The card title of the empty list, e.g. "Payments". */
  readonly emptyListTitle: string
  readonly emptyTitle: string
  readonly emptyDescription: string
  readonly hasMore: boolean
  readonly isPending: boolean
  readonly loadMore: () => void
}) {
  const headerInset = useFixedHeaderInset()
  const scrollY = useScreenScroll()
  const column = useColumnScroll()
  const [width, setWidth] = useState(0)
  const sidePadding = screenPaddingX + column.padding
  // On web the list keeps its scrollbar's room on both edges, so its days
  // stand that much further in than `sidePadding`: the rail takes the same
  // room on its left, to line up with the header's tabs, and the list gives
  // it back on its left, so the rail and the table stand `railGap` apart.
  const scrollbarRoom = Platform.OS === "web" ? scrollbarWidth : 0
  const inner = width - 2 * sidePadding
  const table =
    columns !== undefined && inner >= tableMinWidth ? columns : undefined
  const showRail =
    rail !== undefined &&
    table !== undefined &&
    inner >= tableMinWidth + railWidth + railGap
  const items: ReadonlyArray<DayItem> = groups.flatMap((group) => [
    ...(group.heading === undefined
      ? []
      : [{ part: "heading" as const, group }]),
    { part: "tab" as const, group },
    { part: "card" as const, group },
  ])
  const list = (
    <Animated.FlatList
      style={[{ flex: 1 }, column.style]}
      contentContainerStyle={{
        // Padded inside the scroll, so the list and its scrollbar span the
        // screen's full width.
        padding: screenPadding,
        paddingTop: headerInset ?? screenPadding,
        paddingHorizontal: sidePadding,
        ...(showRail ? { paddingLeft: railGap - scrollbarRoom } : {}),
      }}
      // Off for good: with sticky tabs, Android's ScrollView turns clipping
      // off its content and back on whenever the list empties, and turning it
      // off re-attaches only the rows on screen, so the next day inserted
      // past them crashes the mount (`addViewAt: failed to insert view`).
      removeClippedSubviews={false}
      scrollEventThrottle={16}
      onScroll={
        scrollY === null
          ? undefined
          : Animated.event(
              [{ nativeEvent: { contentOffset: { y: scrollY } } }],
              { useNativeDriver: true }
            )
      }
      data={items}
      keyExtractor={(item) => `${item.part}:${item.group.key}`}
      // The list's header comes first, so each tab is one further on.
      stickyHeaderIndices={items.flatMap((item, index) =>
        item.part === "tab" ? [index + 1] : []
      )}
      ListHeaderComponent={
        <YStack gap={8} pb={16}>
          {withoutRail === undefined || showRail ? null : withoutRail}
          {header}
        </YStack>
      }
      onEndReachedThreshold={0.5}
      onEndReached={() => {
        if (hasMore && !isPending) loadMore()
      }}
      ListEmptyComponent={
        <VerticalNav
          title={emptyListTitle}
          items={[]}
          empty={
            <YStack items="center" gap={32} py={40} w="100%">
              <Icon icon={Receipt} size={40} color="muted-foreground" />
              <Text fontSize={fontSize.lg} lineHeight={fontSize.lg}>
                {emptyTitle}
              </Text>
              <Text
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                color="muted-foreground"
                text="center"
              >
                {emptyDescription}
              </Text>
            </YStack>
          }
        />
      }
      ListFooterComponent={
        hasMore && isPending ? <ListSkeleton rows={5} /> : undefined
      }
      extraData={table}
      renderItem={({ item }) =>
        item.part === "heading" ? (
          <View pb={12}>{item.group.heading}</View>
        ) : item.part === "tab" ? (
          <DayTab
            group={item.group}
            dayEndHour={dayEndHour}
            wide={table !== undefined}
          />
        ) : (
          <DayCard group={item.group} columns={table} />
        )
      }
    />
  )
  return (
    <RNView
      style={{ flex: 1, flexDirection: "row" }}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      {showRail ? (
        <YStack
          w={railWidth + sidePadding + scrollbarRoom}
          pl={sidePadding + scrollbarRoom}
          pt={headerInset ?? screenPadding}
        >
          {rail}
        </YStack>
      ) : null}
      {list}
    </RNView>
  )
}
