import { paymentMethodLabelKey } from "@payky/app-shared/activity-labels"
import type { AccountTransactionKind } from "@payky/core/modules/account-transaction/account-transaction-types"
import type { Href } from "expo-router"
import Receipt from "lucide-react-native/icons/receipt"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { type ReactElement, type ReactNode, useState } from "react"
import { Animated, View as RNView } from "react-native"
import { Text, View, XStack, YStack } from "tamagui"
import { ListSkeleton } from "../../components/list-skeleton.tsx"
import {
  screenPadding,
  screenPaddingX,
  useScreenScroll,
  useScrollAwayHeaderInset,
} from "../../components/screen.tsx"
import { Badge } from "../../components/ui/badge.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { VerticalNav, VerticalNavRow } from "../../components/vertical-nav.tsx"
import { useColumnScroll } from "../../components/web-column.tsx"
import { useTranslation } from "../../hooks/use-translation.ts"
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
 * The pieces the payment and bill lists share, so the two activity tabs read
 * the same way, as web's `activity-row.tsx`: each day is a `VerticalNav`
 * card titled with the day and its total; a row has its status icon, the
 * title over a muted details line with the settling methods' icons, the
 * issue badges, and the amount over its status label.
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

/** The row's right column: the amount, bold, over its status label. */
export function ActivityAmount({
  amount,
  isVoid,
  statusLabel,
}: {
  readonly amount: string
  /** Struck through: money that never arrived and never will. */
  readonly isVoid: boolean
  readonly statusLabel: string
}) {
  return (
    <YStack items="flex-end" gap={4}>
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={fontWeight.semibold}
        fontVariant={["tabular-nums"]}
        color={isVoid ? "muted-foreground" : "color"}
        textDecorationLine={isVoid ? "line-through" : "none"}
      >
        {amount}
      </Text>
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        fontWeight={fontWeight.medium}
        color="muted-foreground"
      >
        {statusLabel}
      </Text>
    </YStack>
  )
}

export interface ActivityRowData {
  readonly id: string
  /** Already translated or user-entered. */
  readonly title: string
  /** Time, table, tip: the parts of the muted details line. */
  readonly details: ReadonlyArray<string>
  readonly methodKinds: ReadonlyArray<AccountTransactionKind>
  readonly issues: ReadonlyArray<string>
  /** A badge under the details, such as the refund badge. */
  readonly extra?: ReactNode
  readonly statusIcon: ReactNode
  readonly amount: string
  readonly isVoid: boolean
  readonly statusLabel: string
  readonly href: Href
  /** Starts loading the screen `href` opens, as the row is pressed. */
  readonly onOpen?: () => void
  /** The row's cell per column key, when its list draws a table. */
  readonly cells?: Readonly<Record<string, ReactNode>>
  /** Drawn under the row before it, as a corrective document under its original. */
  readonly indent?: boolean
}

/** One column of an activity table (navigation/0020). */
export interface ActivityColumn {
  readonly key: string
  /** Already translated. */
  readonly label: string
  /** The column's share of the row's width. */
  readonly flex: number
  readonly align?: "end"
}

/**
 * The width from which a list with columns draws them as a table, as on the
 * desktop's mockups, rather than as the phone's two-line rows.
 */
const tableMinWidth = 640

/** A table's rail beside it (the accounts on Transactions) and its gap. */
const railWidth = 220
const railGap = 16

/** The tones a link pill takes (navigation/0020). */
export type LinkPillTone = "done" | "missing" | "pending" | "neutral"

const linkPillColors = {
  done: { bg: "success-10", color: "success" },
  missing: { bg: "warning-10", color: "warning" },
  pending: { bg: "transparent", color: "muted-foreground" },
  neutral: { bg: "neutral-soft", color: "muted-foreground" },
} as const satisfies Record<
  LinkPillTone,
  { readonly bg: ThemeColor | "transparent"; readonly color: ThemeColor }
>

/**
 * One of a payment's links on its row (navigation/0020): its document, its
 * money, a refund, its closing. Green once there, amber while missing,
 * dashed while it cannot be there yet.
 */
export function LinkPill({
  label,
  tone,
}: {
  readonly label: string
  readonly tone: LinkPillTone
}) {
  const colors = linkPillColors[tone]
  return (
    <View
      px={6}
      py={2}
      rounded={6}
      bg={colors.bg}
      {...(tone === "pending"
        ? { ...edge("control"), borderStyle: "dashed" as const }
        : {})}
    >
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        fontWeight={fontWeight.medium}
        color={colors.color}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  )
}

export function LinkPills({
  pills,
}: {
  readonly pills: ReadonlyArray<{
    /** Unique among the row's pills: two closings may share a number. */
    readonly id: string
    readonly label: string
    readonly tone: LinkPillTone
  }>
}) {
  if (pills.length === 0)
    return (
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        color="muted-foreground"
      >
        —
      </Text>
    )
  return (
    <XStack flexWrap="wrap" gap={4}>
      {pills.map((pill) => (
        <LinkPill key={pill.id} label={pill.label} tone={pill.tone} />
      ))}
    </XStack>
  )
}

/**
 * A table cell: a string on one line, shortened to fit; a node as is. The
 * columns' names are small capitals in the muted ink, and the first column
 * (the number) is set semibold, as the mockups' tables.
 */
function Cell({
  column,
  children,
  muted = false,
  strong = false,
}: {
  readonly column: ActivityColumn
  readonly children: ReactNode
  readonly muted?: boolean
  readonly strong?: boolean
}) {
  return (
    <View
      flex={column.flex}
      minW={0}
      items={column.align === "end" ? "flex-end" : "flex-start"}
    >
      {typeof children === "string" ? (
        <Text
          numberOfLines={1}
          fontSize={muted ? fontSize.xs : fontSize.sm}
          lineHeight={muted ? fontSize.xs : fontSize.sm}
          fontWeight={muted || strong ? fontWeight.semibold : fontWeight.normal}
          fontVariant={["tabular-nums"]}
          textTransform={muted ? "uppercase" : "none"}
          color={muted ? "muted-foreground" : "color"}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </View>
  )
}

/** A table's column names, once at its top. */
function ActivityTableColumns({
  columns,
}: {
  readonly columns: ReadonlyArray<ActivityColumn>
}) {
  return (
    <XStack w="100%" gap={12} px={16} pt={14} pb={10}>
      {columns.map((column) => (
        <Cell key={column.key} column={column} muted>
          {column.label}
        </Cell>
      ))}
    </XStack>
  )
}

/**
 * A table day (navigation/0020): the days of a wide list are one card, as
 * the mockups' table, its column names at its top and each day a muted
 * heading row with its total between the rows. A row is opened by pressing
 * it anywhere, so it draws no chevron, and the selected one, whose detail
 * is open beside the table, takes the gold stripe.
 */
function ActivityTableDay({
  group,
  columns,
  first,
  last,
}: {
  readonly group: ActivityGroup
  readonly columns: ReadonlyArray<ActivityColumn>
  /** The card's first day, under the column names. */
  readonly first: boolean
  /** The card's last day, closing it. */
  readonly last: boolean
}) {
  return (
    <YStack
      bg="card"
      overflow="hidden"
      // The card's edge, its top on the first day and its bottom on the last.
      {...edge("block")}
      borderTopWidth={first ? edgeWidth : 0}
      borderBottomWidth={last ? edgeWidth : 0}
      borderTopLeftRadius={first ? shape.card : 0}
      borderTopRightRadius={first ? shape.card : 0}
      borderBottomLeftRadius={last ? shape.card : 0}
      borderBottomRightRadius={last ? shape.card : 0}
    >
      {first ? <ActivityTableColumns columns={columns} /> : null}
      <XStack px={16} py={8} bg="neutral-soft" {...rowRule(false)}>
        <Text
          role="heading"
          numberOfLines={1}
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          fontWeight={fontWeight.semibold}
          color="muted-foreground"
        >
          {group.title}
        </Text>
      </XStack>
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
            accessibilityLabel: `${row.title}, ${row.amount}, ${row.statusLabel}`,
            stripeColor: row.issues.length > 0 ? "warning-fill" : undefined,
            activeStripeColor: "primary",
            disableAction: true,
            label: (
              <XStack w="100%" gap={12} items="center">
                {columns.map((column, index) => (
                  <Cell key={column.key} column={column} strong={index === 0}>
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
    </YStack>
  )
}

export interface ActivityGroup {
  readonly key: string
  /** The day heading with its total. */
  readonly title: string
  readonly rows: ReadonlyArray<ActivityRowData>
}

/** One day card: web's per-day `VerticalNav` of activity rows. */
function ActivityDay({ group }: { readonly group: ActivityGroup }) {
  return (
    <VerticalNav
      title={group.title}
      items={group.rows.map((row) => ({
        id: row.id,
        kind: "link" as const,
        href: row.href,
        onOpen: row.onOpen,
        accessibilityLabel: `${row.title}, ${row.amount}, ${row.statusLabel}`,
        stripeColor:
          row.issues.length > 0 ? ("warning-fill" as const) : undefined,
        icon: (
          <View p={8} ml={row.indent === true ? 24 : 0}>
            {row.statusIcon}
          </View>
        ),
        label: (
          <YStack w="100%" gap={4} items="flex-start">
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              fontWeight={fontWeight.semibold}
              numberOfLines={1}
            >
              {row.title}
            </Text>
            <XStack flexWrap="wrap" items="center" gap={8}>
              <Text
                fontSize={fontSize.xs}
                lineHeight={fontSize.xs}
                color="muted-foreground"
              >
                {row.details.join(" · ")}
              </Text>
              <PaymentMethodIcons kinds={row.methodKinds} />
            </XStack>
            <ActivityIssueBadges issues={row.issues} />
            {row.extra}
          </YStack>
        ),
        action: (
          <ActivityAmount
            amount={row.amount}
            isVoid={row.isVoid}
            statusLabel={row.statusLabel}
          />
        ),
      }))}
    />
  )
}

/**
 * Day-grouped, paginated list (`useInfinitePages`) as one `FlatList` of day
 * cards with stable keys, so live updates move rows instead of remounting
 * the list. An empty history is the titled card with web's empty state.
 * It starts below `ActivityLayout`'s header and tabs and scrolls them away
 * with it (`ScrollAwayHeader`).
 */
export function ActivityList({
  groups,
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
  /**
   * The rows' columns: a list as wide as `tableMinWidth` draws each day as
   * a table of them (navigation/0020).
   */
  readonly columns?: ReadonlyArray<ActivityColumn>
  /** Above the days, scrolling with them: the payments' filter chips. */
  readonly header?: ReactElement
  /**
   * Beside a table on a window wide enough for both, standing while the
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
  const headerInset = useScrollAwayHeaderInset()
  const scrollY = useScreenScroll()
  const column = useColumnScroll()
  const [width, setWidth] = useState(0)
  const inner = width - 2 * (screenPaddingX + column.padding)
  const table =
    columns !== undefined && inner >= tableMinWidth ? columns : undefined
  const showRail =
    rail !== undefined &&
    table !== undefined &&
    inner >= tableMinWidth + railWidth + railGap
  const list = (
    <Animated.FlatList
      style={[{ flex: 1 }, column.style]}
      contentContainerStyle={{
        gap: table === undefined ? 16 : 0,
        // Padded inside the scroll, so the list and its scrollbar span the
        // screen's full width.
        padding: screenPadding,
        paddingTop: headerInset ?? screenPadding,
        paddingHorizontal: screenPaddingX + column.padding,
        ...(showRail ? { paddingLeft: railGap } : {}),
      }}
      scrollEventThrottle={16}
      onScroll={
        scrollY === null
          ? undefined
          : Animated.event(
              [{ nativeEvent: { contentOffset: { y: scrollY } } }],
              { useNativeDriver: true }
            )
      }
      data={groups}
      keyExtractor={(group) => group.key}
      ListHeaderComponent={
        <YStack gap={8} pb={table === undefined ? 0 : 16}>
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
      renderItem={({ item, index }) =>
        table === undefined ? (
          <ActivityDay group={item} />
        ) : (
          <ActivityTableDay
            group={item}
            columns={table}
            first={index === 0}
            last={index === groups.length - 1}
          />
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
          w={railWidth + screenPaddingX + column.padding}
          pl={screenPaddingX + column.padding}
          pt={headerInset ?? screenPadding}
        >
          {rail}
        </YStack>
      ) : null}
      {list}
    </RNView>
  )
}
