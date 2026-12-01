import { formatDateTime } from "@payky/app-shared/format-date"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { firstInfinitePageQuery } from "@payky/app-shared/use-infinite-evolu-query"
import { useNow } from "@payky/app-shared/use-now"
import { cardSwitchioAccountQuery } from "@payky/core/modules/account/account-queries"
import {
  type CloseCardSwitchioBatchError,
  closeCardSwitchioBatch,
} from "@payky/core/modules/card-switchio-closure/card-switchio-closure-actions"
import {
  type CardSwitchioClosureListRow,
  cardSwitchioClosuresQuery,
  lastCardSwitchioClosurePerDeviceQuery,
} from "@payky/core/modules/card-switchio-closure/card-switchio-closure-queries"
import type { CardSwitchioClosureId } from "@payky/core/modules/card-switchio-closure/card-switchio-closure-types"
import { Integer, TimestampMs } from "@payky/core/modules/shared/schema"
import { isSameDay, startOfTomorrow } from "date-fns"
import type { Href } from "expo-router"
import { useAtomValue } from "jotai"
import CalendarCheck from "lucide-react-native/icons/calendar-check"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { type ReactNode, Suspense, useState } from "react"
import { FlatList } from "react-native"
import { Text, useTheme, View, XStack, YStack } from "tamagui"
import { accountAtom } from "../../../atoms/account.ts"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { LoadingView } from "../../../components/loading-view.tsx"
import { SafeAreaView } from "../../../components/safe-area-view.tsx"
import { screenPaddingX } from "../../../components/screen.tsx"
import { Alert, AlertDescription } from "../../../components/ui/alert.tsx"
import { Badge } from "../../../components/ui/badge.tsx"
import { Button } from "../../../components/ui/button.tsx"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../../components/ui/card.tsx"
import { Skeleton } from "../../../components/ui/skeleton.tsx"
import {
  VerticalNavRow,
  VerticalNavTitle,
} from "../../../components/vertical-nav.tsx"
import { useRequirePermission } from "../../../core/use-access.ts"
import { useAppRun } from "../../../hooks/use-app-run.ts"
import { useConfirm } from "../../../hooks/use-confirm.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../../hooks/use-evolu-query.ts"
import { useInfiniteEvoluQuery } from "../../../hooks/use-infinite-evolu-query.ts"
import { useIsSwitchioInstalled } from "../../../hooks/use-is-switchio-installed.ts"
import { useOpenDetail } from "../../../hooks/use-open-detail.ts"
import { useToast } from "../../../hooks/use-toast.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { formatMoney } from "../../../lib/format-money.ts"
import {
  control,
  edge,
  fontSize,
  fontWeight,
  shape,
} from "../../../theme/tokens.ts"
import { useClosureDeviceLabel } from "./use-closure-device-label.ts"

/** Every query the screen reads, started in one round trip. */
const cardClosurePageQueries = [
  cardSwitchioAccountQuery,
  lastCardSwitchioClosurePerDeviceQuery,
  // The history's first page, exactly as `CardClosureList` asks for it.
  firstInfinitePageQuery(cardSwitchioClosuresQuery),
]

const closureErrorKeys = {
  CardSwitchioClosureAccountNotFound:
    "settings.cardClosure.error.accountMissing",
  SwitchioUnavailable: "settings.cardClosure.error.unavailable",
  SwitchioClosureFailed: "settings.cardClosure.error.failed",
  SwitchioLaunchRefused: "settings.cardClosure.error.busy",
  SwitchioResultUnreadable: "settings.cardClosure.error.unknown",
} satisfies Record<CloseCardSwitchioBatchError["type"], TranslationKey>

const closureErrorKey = (
  error: CloseCardSwitchioBatchError
): TranslationKey => {
  if (error.type === "SwitchioUnavailable" && error.reason === "demo") {
    return "settings.cardClosure.error.demo"
  }
  if (error.type === "SwitchioClosureFailed" && error.busy) {
    return "settings.cardClosure.error.busy"
  }
  return closureErrorKeys[error.type]
}

/** The detail screen of one closure. */
export const cardClosureHref = (id: CardSwitchioClosureId): Href => ({
  pathname: "/settings/card-closure/[closureId]",
  params: { closureId: id },
})

/**
 * The daily closure of the SwitchioPay terminal (payment/0008, access/0011).
 * Finito only: web's Capacitor bridge takes card payments but does not close
 * batches. The button closes the terminal on this phone; the other devices'
 * closures are listed, never started, from here. One virtualized list, so
 * the history pages in as it scrolls: the cards above it are its header.
 */
export function CardClosurePage() {
  usePreloadEvoluQueries(cardClosurePageQueries)
  const theme = useTheme()
  const { t } = useTranslation()

  return (
    <SafeAreaView
      style={{
        flex: 1,
        paddingHorizontal: screenPaddingX,
        backgroundColor: theme.background.val,
      }}
    >
      <FadeHeader title={t("settings.cardClosure.title")} />
      <Suspense fallback={<LoadingView />}>
        <CardClosureList />
      </Suspense>
    </SafeAreaView>
  )
}

function CardClosureList() {
  const { t } = useTranslation()
  const locale = useLocale()
  const { rows, hasMore, isPending, loadMore } = useInfiniteEvoluQuery(
    [],
    cardSwitchioClosuresQuery
  )

  return (
    <FlatList
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingBottom: 24 }}
      data={rows}
      keyExtractor={(row) => row.id}
      onEndReachedThreshold={0.5}
      onEndReached={() => {
        if (hasMore && !isPending) loadMore()
      }}
      ListHeaderComponent={
        <YStack gap={24}>
          <ThisTerminalCard />
          <TerminalsCard />
          {/* The top of the history card, which its rows continue. */}
          <View
            bg="card"
            {...edge("block")}
            borderBottomWidth={0}
            px={8}
            pt={8}
            borderTopLeftRadius={shape.card}
            borderTopRightRadius={shape.card}
          >
            <VerticalNavTitle role="heading">
              {t("settings.cardClosure.history.title")}
            </VerticalNavTitle>
          </View>
        </YStack>
      }
      ListEmptyComponent={
        <HistoryRowFrame>
          <EmptyListRow label={t("settings.cardClosure.history.empty")} />
        </HistoryRowFrame>
      }
      ListFooterComponent={
        // The bottom of the history card.
        <View
          bg="card"
          {...edge("block")}
          borderTopWidth={0}
          px={8}
          pb={8}
          borderBottomLeftRadius={shape.card}
          borderBottomRightRadius={shape.card}
        >
          {hasMore ? <HistoryRowSkeleton /> : null}
        </View>
      }
      renderItem={({ item }) => (
        <HistoryRowFrame>
          <HistoryRow row={item} locale={locale} />
        </HistoryRowFrame>
      )}
    />
  )
}

/** `VerticalNav`'s `empty` row, for the lists this screen draws row by row. */
function EmptyListRow({ label }: { readonly label: string }) {
  return (
    <VerticalNavRow item={{ kind: "static", disableAction: true, label }} />
  )
}

/** The next history page loading: one row in `HistoryRow`'s shape. */
function HistoryRowSkeleton() {
  return (
    <XStack items="center" gap={12} minH={control.lg} px={12} py={8}>
      <YStack flex={1} items="flex-start" gap={8}>
        <Skeleton w={128} h={14} />
        <Skeleton w={96} h={12} />
      </YStack>
      <Skeleton w={56} h={14} />
    </XStack>
  )
}

/**
 * The history card's side padding and fill around one row, and the sides of
 * its block edge (`tokens.ts`'s `edge`): the list draws the card in pieces,
 * whose top and bottom close the edge.
 */
function HistoryRowFrame({ children }: { readonly children: ReactNode }) {
  return (
    <View
      bg="card"
      {...edge("block")}
      borderTopWidth={0}
      borderBottomWidth={0}
      px={8}
    >
      {children}
    </View>
  )
}

function HistoryRow({
  row,
  locale,
}: {
  readonly row: CardSwitchioClosureListRow
  readonly locale: string
}) {
  const { t } = useTranslation()
  const deviceLabel = useClosureDeviceLabel()
  const closedAt = formatDateTime(new Date(row.closedAt), locale)
  return (
    <VerticalNavRow
      item={{
        kind: "link",
        href: cardClosureHref(row.id),
        accessibilityLabel: closedAt,
        label: (
          <XStack items="center" gap={12}>
            <YStack flex={1} minW={0} gap={2}>
              <Text
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                fontWeight={fontWeight.semibold}
              >
                {closedAt}
              </Text>
              <Text
                color="muted-foreground"
                fontSize={fontSize.xs}
                lineHeight={fontSize.xs}
                numberOfLines={1}
              >
                {[
                  deviceLabel(row),
                  t("settings.cardClosure.result.batchAndShift", {
                    batch: String(row.batchNumber),
                    shift: String(row.shiftNumber),
                  }),
                ].join(" · ")}
              </Text>
            </YStack>
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              fontWeight={fontWeight.semibold}
            >
              {formatMoney(
                { value: Integer(row.debitsAmount), currency: row.currency },
                locale
              )}
            </Text>
          </XStack>
        ),
      }}
    />
  )
}

function ThisTerminalCard() {
  const { t } = useTranslation()
  const locale = useLocale()
  const deviceId = useAtomValue(accountAtom).device.id
  const appRun = useAppRun()
  const confirm = useConfirm()
  const toast = useToast()
  const openDetail = useOpenDetail()
  const { require } = useRequirePermission()
  const lastPerDevice = useEvoluQuery(
    lastCardSwitchioClosurePerDeviceQuery
  ).data
  const last = lastPerDevice.find((row) => row.deviceId === deviceId)
  const [unknownOutcome, setUnknownOutcome] = useState(false)
  const [pending, setPending] = useState(false)
  const installed = useIsSwitchioInstalled()

  const close = async () => {
    if (!(await require("confirm", "access.action.closeCardBatch"))) return
    const confirmed = await confirm({
      title: t("settings.cardClosure.confirm.title"),
      description: t("settings.cardClosure.confirm.description"),
      confirmLabel: t("settings.cardClosure.action"),
      cancelLabel: t("settings.cardClosure.confirm.cancel"),
    })
    if (!confirmed) return

    setPending(true)
    setUnknownOutcome(false)
    try {
      // Not `useRunToast`: a closed batch opens its detail, the totals staff
      // checks against the till.
      await using run = appRun()
      const result = await run(closeCardSwitchioBatch({ deviceId }))
      if (result.ok) {
        openDetail(cardClosureHref(result.value.id))
      } else if (result.error.type === "SwitchioResultUnreadable") {
        // Stays on screen: the batch may be closed, staff must check.
        setUnknownOutcome(true)
      } else {
        toast.error(t(closureErrorKey(result.error)))
      }
    } finally {
      setPending(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("settings.cardClosure.thisTerminal.title")}</CardTitle>
        <CardDescription>
          {t("settings.cardClosure.thisTerminal.description")}
        </CardDescription>
      </CardHeader>
      <CardContent gap={12}>
        {/* One row shape with or without a closure, so the card keeps its height. */}
        <VerticalNavRow
          item={{
            ...(last === undefined
              ? ({ kind: "static", disableAction: true } as const)
              : ({ kind: "link", href: cardClosureHref(last.id) } as const)),
            accessibilityLabel: t("settings.cardClosure.thisTerminal.last"),
            label: (
              <XStack items="center" justify="space-between" gap={12}>
                <Text
                  color="muted-foreground"
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                >
                  {t("settings.cardClosure.thisTerminal.last")}
                </Text>
                <Text
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                  fontWeight={fontWeight.semibold}
                >
                  {last === undefined
                    ? t("settings.cardClosure.thisTerminal.never")
                    : formatDateTime(new Date(last.closedAt), locale)}
                </Text>
              </XStack>
            ),
          }}
        />
        {installed ? null : (
          <Alert variant="warning" icon={TriangleAlert}>
            <AlertDescription>
              {t("settings.cardSwitchioAccount.notInstalledWarning")}
            </AlertDescription>
          </Alert>
        )}
        {unknownOutcome ? (
          <Alert variant="warning" icon={TriangleAlert}>
            <AlertDescription>
              {t("settings.cardClosure.error.unknown")}
            </AlertDescription>
          </Alert>
        ) : null}
      </CardContent>
      <CardFooter justify="flex-end">
        <Button
          iconStart={CalendarCheck}
          label={t("settings.cardClosure.action")}
          disabled={!installed}
          pending={pending}
          onPress={() => void close()}
        />
      </CardFooter>
    </Card>
  )
}

function TerminalsCard() {
  const { t } = useTranslation()
  const locale = useLocale()
  const deviceLabel = useClosureDeviceLabel()
  const rows = useEvoluQuery(lastCardSwitchioClosurePerDeviceQuery).data
  // "Closed today" turns over at midnight even with the screen left open.
  const now = useNow([TimestampMs(startOfTomorrow().getTime())])

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("settings.cardClosure.terminals.title")}</CardTitle>
        <CardDescription>
          {t("settings.cardClosure.terminals.description")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <EmptyListRow label={t("settings.cardClosure.terminals.empty")} />
        ) : (
          rows.map((row) => {
            const closedToday = isSameDay(new Date(row.closedAt), now)
            return (
              <VerticalNavRow
                key={row.deviceId}
                item={{
                  kind: "static",
                  accessibilityLabel: deviceLabel(row),
                  label: (
                    <YStack gap={2}>
                      <Text
                        fontSize={fontSize.sm}
                        lineHeight={fontSize.sm}
                        fontWeight={fontWeight.semibold}
                      >
                        {deviceLabel(row)}
                      </Text>
                      <Text
                        color="muted-foreground"
                        fontSize={fontSize.xs}
                        lineHeight={fontSize.xs}
                      >
                        {formatDateTime(new Date(row.closedAt), locale)}
                      </Text>
                    </YStack>
                  ),
                  action: (
                    <Badge
                      variant={closedToday ? "secondary" : "destructive"}
                      label={t(
                        closedToday
                          ? "settings.cardClosure.terminals.closedToday"
                          : "settings.cardClosure.terminals.notClosedToday"
                      )}
                    />
                  ),
                }}
              />
            )
          })
        )}
      </CardContent>
    </Card>
  )
}
