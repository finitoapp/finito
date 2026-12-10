import { formatDateTime } from "@payky/app-shared/format-date"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { firstInfinitePageQuery } from "@payky/app-shared/use-infinite-evolu-query"
import { useNow } from "@payky/app-shared/use-now"
import type { ComgateClosingFailureReason } from "@payky/core/integrations/comgate/comgate-terminal-client"
import { cardSwitchioAccountQuery } from "@payky/core/modules/account/account-queries"
import type { AccountId } from "@payky/core/modules/account/account-types"
import { cardSwitchioProtocol } from "@payky/core/modules/account/account-utils"
import {
  type CloseCardSwitchioBatchError,
  type CloseComgateCardTerminalError,
  closeCardSwitchioBatch,
  closeComgateCardTerminal,
} from "@payky/core/modules/card-switchio-closure/card-switchio-closure-actions"
import {
  type CardSwitchioClosureListRow,
  cardSwitchioClosuresQuery,
  comgateTerminalClosuresQuery,
  lastCardSwitchioClosurePerDeviceQuery,
} from "@payky/core/modules/card-switchio-closure/card-switchio-closure-queries"
import type { CardSwitchioClosureId } from "@payky/core/modules/card-switchio-closure/card-switchio-closure-types"
import { isComgateClosureOutcomeUnknown } from "@payky/core/modules/card-switchio-closure/card-switchio-closure-utils"
import { openComgateRefundAttemptsQuery } from "@payky/core/modules/refund/refund-queries"
import {
  Integer,
  type NonEmptyString255,
  TimestampMs,
} from "@payky/core/modules/shared/schema"
import { isSameDay, startOfTomorrow } from "date-fns"
import type { Href } from "expo-router"
import { useAtomValue } from "jotai"
import CalendarCheck from "lucide-react-native/icons/calendar-check"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { type ReactNode, Suspense, useRef, useState } from "react"
import { FlatList } from "react-native"
import { Text, useTheme, View, XStack, YStack } from "tamagui"
import { accountAtom } from "../../../atoms/account.ts"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { LoadingView } from "../../../components/loading-view.tsx"
import { SafeAreaView } from "../../../components/safe-area-view.tsx"
import { screenPaddingX } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { Alert, AlertDescription } from "../../../components/ui/alert.tsx"
import { Badge } from "../../../components/ui/badge.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent, CardFooter } from "../../../components/ui/card.tsx"
import { Skeleton } from "../../../components/ui/skeleton.tsx"
import {
  VerticalNavRow,
  VerticalNavShell,
} from "../../../components/vertical-nav.tsx"
import { useRequirePermission } from "../../../core/use-access.ts"
import { useAppRun } from "../../../hooks/use-app-run.ts"
import { useComgateReachable } from "../../../hooks/use-comgate-reachable.ts"
import { useConfirm } from "../../../hooks/use-confirm.ts"
import {
  useEvoluQuery,
  useOptionalEvoluQuery,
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
  openComgateRefundAttemptsQuery,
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

const comgateClosureErrorKeys = {
  CardSwitchioClosureAccountNotFound:
    "settings.cardClosure.error.accountMissing",
  CardSwitchioNotComgate: "settings.cardClosure.comgate.error.failed",
  ComgateLoginMissing: "settings.cardClosure.comgate.error.loginMissing",
  ComgateUnauthorizedError: "settings.cardClosure.comgate.error.unauthorized",
  ComgateResultError: "settings.cardClosure.comgate.error.failed",
  ComgateHttpError: "settings.cardClosure.comgate.error.failed",
  ComgateApiError: "settings.cardClosure.comgate.error.unknown",
  ComgateNoResponseError: "settings.cardClosure.comgate.error.unknown",
  ComgateClosingFailedError: "settings.cardClosure.comgate.error.failed",
} satisfies Record<CloseComgateCardTerminalError["type"], TranslationKey>

/** Comgate's 503 closing failures, each with "try later" (comgate/0007). */
const comgateClosingFailureKeys = {
  busy: "settings.cardClosure.comgate.error.busy",
  notConnected: "settings.cardClosure.comgate.error.notConnected",
  unfinished: "settings.cardClosure.comgate.error.unfinished",
  providerUnavailable: "settings.cardClosure.comgate.error.providerUnavailable",
  other: "settings.cardClosure.comgate.error.failed",
} satisfies Record<ComgateClosingFailureReason, TranslationKey>

const comgateClosureErrorKey = (
  error: CloseComgateCardTerminalError
): TranslationKey =>
  error.type === "ComgateClosingFailedError"
    ? comgateClosingFailureKeys[error.reason]
    : comgateClosureErrorKeys[error.type]

/** The detail screen of one closure. */
export const cardClosureHref = (id: CardSwitchioClosureId): Href => ({
  pathname: "/settings/card-closure/[closureId]",
  params: { closureId: id },
})

/**
 * The daily closure of the card terminal (access/0011), by the card
 * account's protocol. On ECR (payment/0008) the button closes the
 * SwitchioPay terminal on this phone; the other devices' closures are
 * listed, never started, from here. On Comgate (comgate/0007) any device
 * that reaches Comgate closes the account's one terminal, and the history is
 * that terminal's. Finito only: web's Capacitor bridge takes card payments
 * but does not close batches. One virtualized list, so the history pages in
 * as it scrolls: the cards above it are its header.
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
        <CardClosureBody />
      </Suspense>
    </SafeAreaView>
  )
}

function CardClosureBody() {
  const [account] = useEvoluQuery(cardSwitchioAccountQuery).data
  if (account === undefined || cardSwitchioProtocol(account) === "ecr") {
    return (
      <CardClosureList
        header={
          <>
            <ThisTerminalCard />
            <TerminalsCard />
          </>
        }
        deps={[]}
        pageQuery={cardSwitchioClosuresQuery}
      />
    )
  }
  const terminalId = account.comgateLogin
  const header = (
    <ComgateTerminalCard accountId={account.id} terminalId={terminalId} />
  )
  // Without a login there is no terminal to list closures of.
  if (terminalId === null) return header
  return (
    <CardClosureList
      header={header}
      deps={[account.id, terminalId]}
      pageQuery={comgateTerminalClosuresQuery({
        accountId: account.id,
        terminalId,
      })}
    />
  )
}

function CardClosureList({
  header,
  deps,
  pageQuery,
}: {
  readonly header: ReactNode
  /** Every value `pageQuery` closes over, as `useInfiniteEvoluQuery` takes them. */
  readonly deps: ReadonlyArray<unknown>
  readonly pageQuery: typeof cardSwitchioClosuresQuery
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const { rows, hasMore, isPending, loadMore } = useInfiniteEvoluQuery(
    deps,
    pageQuery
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
          {header}
          <Section title={t("settings.cardClosure.history.title")}>
            {/* The top of the history card, which its rows continue. */}
            <View
              bg="card"
              {...edge("block")}
              borderBottomWidth={0}
              pt={8}
              borderTopLeftRadius={shape.card}
              borderTopRightRadius={shape.card}
            />
          </Section>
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
          pb={8}
          borderBottomLeftRadius={shape.card}
          borderBottomRightRadius={shape.card}
        >
          {hasMore ? <HistoryRowSkeleton /> : null}
        </View>
      }
      renderItem={({ item, index }) => (
        <HistoryRowFrame>
          <HistoryRow row={item} locale={locale} first={index === 0} />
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
 * The history card's fill around one row, and the sides of its block edge
 * (`tokens.ts`'s `edge`): the list draws the card in pieces, whose top and
 * bottom close the edge. Its rows run to the card's sides, split by the
 * block's rules.
 */
function HistoryRowFrame({ children }: { readonly children: ReactNode }) {
  return (
    <View bg="card" {...edge("block")} borderTopWidth={0} borderBottomWidth={0}>
      {children}
    </View>
  )
}

function HistoryRow({
  row,
  locale,
  first,
}: {
  readonly row: CardSwitchioClosureListRow
  readonly locale: string
  readonly first: boolean
}) {
  const { t } = useTranslation()
  const deviceLabel = useClosureDeviceLabel()
  const closedAt = formatDateTime(new Date(row.closedAt), locale)
  return (
    <VerticalNavRow
      first={first}
      // Square, so a pressed fill runs to the card's sides.
      borderTopLeftRadius={0}
      borderTopRightRadius={0}
      borderBottomLeftRadius={0}
      borderBottomRightRadius={0}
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
                  row.shiftNumber === null
                    ? t("settings.cardClosure.result.batchOnly", {
                        batch: String(row.batchNumber),
                      })
                    : t("settings.cardClosure.result.batchAndShift", {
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
    <Section
      title={t("settings.cardClosure.thisTerminal.title")}
      footnote={t("settings.cardClosure.thisTerminal.description")}
    >
      <Card>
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
    </Section>
  )
}

/**
 * The account's Comgate terminal (comgate/0007): its last closure and the
 * button that closes it from this device, where Comgate is reachable. A
 * failure is shown and never retried by itself; an answer that never came
 * stays on screen, since the batch may be closed.
 */
function ComgateTerminalCard({
  accountId,
  terminalId,
}: {
  readonly accountId: AccountId
  readonly terminalId: NonEmptyString255 | null
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const deviceId = useAtomValue(accountAtom).device.id
  const appRun = useAppRun()
  const confirm = useConfirm()
  const toast = useToast()
  const openDetail = useOpenDetail()
  const { require } = useRequirePermission()
  const reachable = useComgateReachable()
  const [last] = useOptionalEvoluQuery(
    terminalId === null
      ? null
      : comgateTerminalClosuresQuery({ accountId, terminalId })(1)
  ).data
  const openReversals =
    useEvoluQuery(openComgateRefundAttemptsQuery).data.length > 0
  const [unknownOutcome, setUnknownOutcome] = useState(false)
  const [pending, setPending] = useState(false)
  // Two taps can land before React re-renders `pending`: one closing only.
  const busyRef = useRef(false)

  const close = async () => {
    if (busyRef.current) return
    busyRef.current = true
    try {
      await closeOnce()
    } finally {
      busyRef.current = false
    }
  }

  const closeOnce = async () => {
    if (!(await require("confirm", "access.action.closeCardBatch"))) return
    const confirmed = await confirm({
      title: t("settings.cardClosure.confirm.title"),
      description: t(
        openReversals
          ? "settings.cardClosure.comgate.confirm.openReversals"
          : "settings.cardClosure.confirm.description"
      ),
      confirmLabel: t("settings.cardClosure.action"),
      cancelLabel: t("settings.cardClosure.confirm.cancel"),
    })
    if (!confirmed) return

    setPending(true)
    setUnknownOutcome(false)
    try {
      // Not `useRunToast`: a closed batch opens its detail, and an answer
      // that never came stays on screen.
      await using run = appRun()
      const result = await run(
        closeComgateCardTerminal({ accountId, deviceId })
      )
      if (result.ok) {
        openDetail(cardClosureHref(result.value))
      } else if (isComgateClosureOutcomeUnknown(result.error)) {
        // The batch may be closed: staff check Comgate's portal.
        setUnknownOutcome(true)
      } else {
        toast.error(t(comgateClosureErrorKey(result.error)))
      }
    } finally {
      setPending(false)
    }
  }

  return (
    <Section
      title={
        terminalId === null
          ? t("settings.cardClosure.thisTerminal.title")
          : t("settings.cardClosure.comgate.title", { terminal: terminalId })
      }
      footnote={t("settings.cardClosure.comgate.description")}
    >
      <Card>
        <CardContent gap={12}>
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
          {terminalId === null ? (
            <Alert variant="warning" icon={TriangleAlert}>
              <AlertDescription>
                {t("settings.cardClosure.comgate.error.loginMissing")}
              </AlertDescription>
            </Alert>
          ) : null}
          {reachable ? null : (
            <Alert variant="warning" icon={TriangleAlert}>
              <AlertDescription>
                {t("settings.cardClosure.comgate.unreachable")}
              </AlertDescription>
            </Alert>
          )}
          {unknownOutcome ? (
            <Alert variant="warning" icon={TriangleAlert}>
              <AlertDescription>
                {t("settings.cardClosure.comgate.error.unknown")}
              </AlertDescription>
            </Alert>
          ) : null}
        </CardContent>
        <CardFooter justify="flex-end">
          <Button
            iconStart={CalendarCheck}
            label={t("settings.cardClosure.action")}
            disabled={!reachable || terminalId === null}
            pending={pending}
            onPress={() => void close()}
          />
        </CardFooter>
      </Card>
    </Section>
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
    <Section
      title={t("settings.cardClosure.terminals.title")}
      footnote={t("settings.cardClosure.terminals.description")}
    >
      <VerticalNavShell>
        {rows.length === 0 ? (
          <EmptyListRow label={t("settings.cardClosure.terminals.empty")} />
        ) : (
          rows.map((row, index) => {
            const closedToday = isSameDay(new Date(row.closedAt), now)
            return (
              <VerticalNavRow
                key={row.deviceId}
                first={index === 0}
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
      </VerticalNavShell>
    </Section>
  )
}
