import { sqliteTrue } from "@evolu/common"
import { askKeypadTileAtom } from "@payky/app-shared/tax-rate-prompt"
import {
  findOwnerRelays,
  initialSyncIdleLimitMs,
  isInitialSyncPending,
} from "@payky/core/evolu/initial-sync-state"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import type { TerminalHomeMode } from "@payky/core/modules/app-settings/app-settings-types"
import {
  getFiatCurrency,
  terminalHomeModes,
} from "@payky/core/modules/app-settings/app-settings-utils"
import { createRandomBillId } from "@payky/core/modules/bill/bill-types"
import {
  type KeypadTileRef,
  soleCustomKeypadTile,
} from "@payky/core/modules/catalog-item/keypad-tile-utils"
import {
  type FiatCurrency,
  NonNegativeInteger,
  PositiveInteger,
} from "@payky/core/modules/shared/schema"
import { Redirect, router } from "expo-router"
import { useAtomValue, useSetAtom, useStore } from "jotai"
import ChevronRight from "lucide-react-native/icons/chevron-right"
import Menu from "lucide-react-native/icons/menu"
import { Suspense, useEffect, useState, useSyncExternalStore } from "react"
import { ActivityIndicator, Platform, useWindowDimensions } from "react-native"
import { Text, useTheme, View, XStack, YStack } from "tamagui"
import { accountAtom } from "../../atoms/account.ts"
import { evoluAtom } from "../../atoms/evolu.ts"
import {
  keypadSaleLinesAtom,
  terminalAmountInputAtom,
  terminalAmountTypedAtom,
} from "../../atoms/terminal-amount.ts"
import { LoadingView } from "../../components/loading-view.tsx"
import { menuSidebarMinWidth } from "../../components/menu-nav.tsx"
import type { SafeAreaEdge } from "../../components/safe-area-padding.ts"
import { SafeAreaView } from "../../components/safe-area-view.tsx"
import { screenPaddingX } from "../../components/screen.tsx"
import { Button } from "../../components/ui/button.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { NotificationDot } from "../../components/ui/notification-dot.tsx"
import { Tabs, TabsList, TabsTrigger } from "../../components/ui/tabs.tsx"
import { homeModeLabelKeys } from "../../core/home-mode-labels.ts"
import { nativeRun } from "../../core/native-runtime.ts"
import { routeAccess } from "../../core/route-access.ts"
import { tabSwitchTimer } from "../../core/tab-switch-timing.ts"
import { useRequirePermission } from "../../core/use-access.ts"
import { useActiveNotifications } from "../../hooks/use-active-notifications.ts"
import { useCreateTerminalPayment } from "../../hooks/use-create-terminal-payment.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useHardwareScanner } from "../../hooks/use-hardware-scanner.ts"
import { useIsConfirmOpen } from "../../hooks/use-is-confirm-open.ts"
import {
  keypadTilesQueries,
  useKeypadTiles,
  useLoadKeypadTiles,
} from "../../hooks/use-keypad-tiles.ts"
import { usePreloadActivity } from "../../hooks/use-preload-activity.ts"
import { useScreenWakeLock } from "../../hooks/use-screen-wake-lock.ts"
import { useTerminalHomeMode } from "../../hooks/use-terminal-home-mode.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { control, fontSize, maxWidth } from "../../theme/tokens.ts"
import { AmountKeypad } from "../shared/amount-keypad.tsx"
import {
  type EditedKeypadTile,
  KeypadTileSheet,
} from "../shared/keypad-tile-sheet.tsx"
import { HomeNumberingCollisionAlert } from "../shared/numbering-collision-alert.tsx"
import { usePreloadBill } from "../shared/use-preload-bill.ts"
import { addKeypadSaleLine, keypadSaleLinesTotal } from "./keypad-sale-lines.ts"
import { KeypadSaleLinesSheet } from "./keypad-sale-lines-sheet.tsx"
import { KeypadTileKeys } from "./keypad-tile-keys.tsx"
import { PosOverviewPage } from "./pos-overview-page.tsx"

/**
 * On a wide window web's keypad page is the `max-w-xl` column itself, with
 * the screen's sides outside it.
 */
const keypadColumn = {
  width: "100%",
  maxWidth: maxWidth.xl + 2 * screenPaddingX,
  alignSelf: "center",
} as const

const edgesAboveFoot: ReadonlyArray<SafeAreaEdge> = ["top", "left", "right"]

/**
 * The root screen, like web's `_terminal/` index: the keypad or the tables
 * grid, by the modes the account enables and the one this device last
 * chose, with a switch between them at the top left when both are enabled
 * (navigation/0004). An account without its appSettings row is not
 * onboarded and goes to onboarding (a restore runs its own sync screen
 * first, so no initial-sync wait is needed here).
 */
export function TerminalHomePage() {
  const theme = useTheme()
  const { t } = useTranslation()
  // What home and its keypad read: the keypad's tiles are made of them.
  usePreloadEvoluQueries(keypadTilesQueries)
  const [settings] = useEvoluQuery(settingsQuery).data
  const { mode, enabledModes, setMode } = useTerminalHomeMode()
  const showSwitch = enabledModes.length > 1
  // On a wide window the rail beside the screen holds the menu.
  const wide = useWindowDimensions().width >= menuSidebarMinWidth
  useScreenWakeLock(true)
  const confirmOpen = useIsConfirmOpen()
  // The hamburger stands for the menu, Notifications its tab, so it carries
  // their dot (a wide window shows it on the rail's tab instead).
  const unread = useActiveNotifications().length > 0
  const preloadActivity = usePreloadActivity()
  // A scan starts a new bill without a table; the bill then adds the item
  // as if it had been scanned there (scanner/0001).
  const preloadBill = usePreloadBill()
  useHardwareScanner({
    enabled: settings !== undefined && !confirmOpen,
    onScan: (code) => {
      const billId = createRandomBillId()
      preloadBill(billId)
      router.push({ pathname: "/bill", params: { billId, scan: code } })
    },
  })

  if (settings === undefined) return <NotOnboarded />

  return (
    <SafeAreaView
      // Sales draws its own foot: the bar on the bottom edge, or the room
      // for the bottom inset beside a wide window's panel.
      edges={mode === "pos" ? edgesAboveFoot : undefined}
      style={[
        {
          flex: 1,
          paddingTop: 16,
          paddingBottom: mode === "pos" ? 0 : 16,
          paddingHorizontal: screenPaddingX,
          backgroundColor: theme.background.val,
        },
        // The keypad keeps web's column; the grid takes the width.
        Platform.OS === "web" && mode === "numpad" ? keypadColumn : null,
      ]}
    >
      {/* Web's header and keypad add `px-4` to the screen's sides. The mode
          switch sits at the start; the hamburger opens the menu on its first
          tab (navigation/0001) and carries the notifications' dot, and a
          wide window has the rail instead, so a header with neither goes
          away. */}
      {wide && !showSwitch ? null : (
        <XStack
          items="center"
          justify="space-between"
          gap={12}
          mb={12}
          px={16}
          minH={control.md}
        >
          {showSwitch ? (
            <HomeModeSwitch mode={mode} onChange={setMode} />
          ) : (
            <View />
          )}
          {wide ? null : (
            <Button
              variant="ghost"
              aria-label={t(unread ? "nav.notificationsUnread" : "nav.menu")}
              onPress={() => {
                tabSwitchTimer.markPress("activity")
                preloadActivity()
                // Activity is a tab of the tabs navigator home is in
                // (navigation/0006): showing it is a tab switch.
                router.navigate("/activity")
              }}
            >
              <View>
                <Icon icon={Menu} size={24} strokeWidth={3} />
                {unread ? <NotificationDot /> : null}
              </View>
            </Button>
          )}
        </XStack>
      )}
      {/* Two devices numbering under one code (device/0001): the warning
          and a new code for this device, without holding home up. */}
      <Suspense fallback={null}>
        <HomeNumberingCollisionAlert />
      </Suspense>
      {mode === "numpad" ? (
        <YStack flex={1} px={16}>
          <TerminalPaymentKeypadLoader
            currency={getFiatCurrency(settings)}
            tipsEnabled={settings.tipsEnabled === sqliteTrue}
          />
        </YStack>
      ) : (
        <Suspense fallback={<LoadingView />}>
          <PosOverviewPage />
        </Suspense>
      )}
    </SafeAreaView>
  )
}

/**
 * Web's `TerminalPaymentKeypadLoader`: home's keypad charges the typed
 * amount, through the tip step while tips are on. It sells by the account's
 * keypad tiles (payment/0041): with none it charges a plain amount; with one
 * custom tile it charges the amount as that tile's line without a question,
 * the amount staying typed until the payment is made
 * (`useCreateTerminalPayment` makes the line); otherwise, a single built-in
 * tile included, a key under the keypad makes the typed amount a line,
 * Charge pays the lines and asks which tile a typed amount left over sold.
 */
function TerminalPaymentKeypadLoader({
  currency,
  tipsEnabled,
}: {
  readonly currency: FiatCurrency
  readonly tipsEnabled: boolean
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const keypad = useKeypadTiles()
  const { tiles } = keypad
  // A key row unless there is no tile or one custom tile.
  const showsKeys =
    tiles.length > 0 && soleCustomKeypadTile(keypad) === undefined
  const createTerminalPayment = useCreateTerminalPayment()
  const loadKeypadTiles = useLoadKeypadTiles()
  const askKeypadTile = useSetAtom(askKeypadTileAtom)
  const store = useStore()
  const lines = useAtomValue(keypadSaleLinesAtom)
  const [linesOpen, setLinesOpen] = useState(false)
  const [editedTile, setEditedTile] = useState<EditedKeypadTile>(null)
  const { require } = useRequirePermission()
  // A long press edits a tile under the gate of the tiles' settings screen.
  const editTile = async (tile: KeypadTileRef) => {
    if (
      await require(routeAccess[
        "/settings/general-items"
      ], "access.action.editKeypadTile")
    )
      setEditedTile(tile)
  }
  // A sheet whose lines are gone (paid, deleted) is closed, so it does not
  // open again by itself with the next line.
  if (linesOpen && lines.length === 0) setLinesOpen(false)
  const linesTotal = keypadSaleLinesTotal(lines)
  const money = (value: number) =>
    formatMoney({ value: NonNegativeInteger(value), currency }, locale)

  const pay = async (amount: NonNegativeInteger): Promise<boolean> => {
    if (tipsEnabled) {
      router.push({
        pathname: "/payment/tip",
        params: { amount: String(amount), currency },
      })
      return true
    }
    return await createTerminalPayment({
      amount,
      currency,
      tipAmount: NonNegativeInteger(0),
    })
  }

  // The tiles may change between render and press, so they are read again.
  const charge = async (typed: NonNegativeInteger): Promise<boolean> => {
    const keypadNow = await loadKeypadTiles()
    const { tiles: tilesNow } = keypadNow
    const soleTile = soleCustomKeypadTile(keypadNow)
    if (tilesNow.length === 0) {
      // No tile to sell by (a non-payer's keypad, or one whose tiles went
      // since it was drawn): its lines go, and only a typed amount is
      // charged, never the zero the empty keypad stands at.
      store.set(keypadSaleLinesAtom, [])
      if (typed === 0) return false
      return await pay(typed)
    }
    // One custom tile and no lines: the amount stays typed, so a payment
    // backed out of or failed leaves it there to charge again rather than
    // to type a second time; the payment makes it the tile's line.
    if (soleTile !== undefined && store.get(keypadSaleLinesAtom).length === 0) {
      if (typed === 0) return false
      return await pay(typed)
    }
    if (typed > 0) {
      const before = store.get(keypadSaleLinesAtom)
      const tile =
        soleTile ??
        (await askKeypadTile({
          title: t("taxRatePrompt.keypad.title"),
          description:
            before.length === 0
              ? t("taxRatePrompt.keypad.description")
              : t("home.saleLines.askDescription", {
                  amount: money(typed),
                  total: money(keypadSaleLinesTotal(before) + typed),
                }),
          keypadTiles: tilesNow,
        }))
      if (tile === null) return false
      store.set(
        keypadSaleLinesAtom,
        addKeypadSaleLine(
          store.get(keypadSaleLinesAtom),
          tile,
          PositiveInteger(typed)
        )
      )
      store.set(terminalAmountInputAtom, "")
    }
    const total = keypadSaleLinesTotal(store.get(keypadSaleLinesAtom))
    if (total === 0) return false
    return await pay(NonNegativeInteger(total))
  }

  // No key row without a tile or with one custom tile, unless lines are
  // left from when there were more.
  if (!showsKeys && lines.length === 0)
    return (
      <AmountKeypad
        amountInputAtom={terminalAmountInputAtom}
        currency={currency}
        submitLabel={t("home.pay")}
        onSubmit={charge}
      />
    )

  return (
    <>
      <AmountKeypad
        amountInputAtom={terminalAmountInputAtom}
        currency={currency}
        submitLabel={t("home.pay")}
        onSubmit={charge}
        emptyAmount={NonNegativeInteger(0)}
        describeSubmit={(typed) => {
          const total = linesTotal + typed
          return {
            label:
              total === 0
                ? t("home.pay")
                : t("home.saleLines.pay", { amount: money(total) }),
            disabled: total === 0,
          }
        }}
        header={
          lines.length === 0 ? undefined : (
            <Button
              self="center"
              size="sm"
              variant="secondary"
              iconEnd={ChevronRight}
              label={t("home.saleLines.pill", {
                count: lines.length,
                total: money(linesTotal),
              })}
              onPress={() => setLinesOpen(true)}
            />
          )
        }
        belowAmount={
          !showsKeys ? undefined : (
            <KeypadSaleHint hasLines={lines.length > 0} />
          )
        }
        aboveSubmit={
          !showsKeys ? undefined : (
            <KeypadTileKeys
              currency={currency}
              tiles={tiles}
              onEdit={(tile) => void editTile(tile)}
            />
          )
        }
        keyboardPaused={linesOpen || editedTile !== null}
      />
      <KeypadSaleLinesSheet
        open={linesOpen}
        onOpenChange={setLinesOpen}
        currency={currency}
      />
      <KeypadTileSheet tile={editedTile} onClose={() => setEditedTile(null)} />
    </>
  )
}

/**
 * What to do next on a keypad with tiles: type an amount, choose its tile,
 * or with lines already made, type more or pay. It reads only
 * whether an amount is typed, so a digit re-renders it only when the first
 * one lands or the last one goes.
 */
function KeypadSaleHint({ hasLines }: { readonly hasLines: boolean }) {
  const { t } = useTranslation()
  const typed = useAtomValue(terminalAmountTypedAtom)
  return (
    <Text
      fontSize={fontSize.sm}
      lineHeight={fontSize.sm}
      color="muted-foreground"
      text="center"
    >
      {t(
        typed
          ? "home.saleLines.hint.chooseItem"
          : hasLines
            ? "home.saleLines.hint.typeMore"
            : "home.saleLines.hint.typeAmount"
      )}
    </Text>
  )
}

/**
 * Web's home-mode toggle in its header: both modes named, the active one on
 * the kit's sliding pill. Shown only while both are enabled.
 */
function HomeModeSwitch({
  mode,
  onChange,
}: {
  readonly mode: TerminalHomeMode
  readonly onChange: (mode: TerminalHomeMode) => void
}) {
  const { t } = useTranslation()
  return (
    <Tabs value={mode} onValueChange={onChange}>
      <TabsList w={240}>
        {terminalHomeModes.map((option) => (
          <TabsTrigger
            key={option}
            value={option}
            aria-label={t(homeModeLabelKeys[option])}
          >
            {t(homeModeLabelKeys[option])}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}

/**
 * As web's `NotOnboarded`: a missing appSettings row means nothing while the
 * account's first sync is still transferring (a paired or restored account
 * reopened mid-sync), so this waits for that before sending the account to
 * onboarding, where finishing would overwrite the synced settings. An
 * account that does not sync (no transports, or a demo) never registers its
 * owner, so it goes straight on; one that does gets
 * `initialSyncIdleLimitMs` for the owner to be reported.
 */
function NotOnboarded() {
  const { t } = useTranslation()
  const theme = useTheme()
  const account = useAtomValue(accountAtom)
  const evolu = useAtomValue(evoluAtom)
  const { syncState } = nativeRun.deps
  const state = useSyncExternalStore(syncState.subscribe, syncState.get)
  const relays = findOwnerRelays(state, evolu.name, evolu.appOwner.id)
  const syncs = account.demo === null && account.transports.length > 0
  const ownerUnknown = syncs && relays === null
  const [ownerTimedOut, setOwnerTimedOut] = useState(false)
  useEffect(() => {
    if (!ownerUnknown) return
    const id = setTimeout(() => setOwnerTimedOut(true), initialSyncIdleLimitMs)
    return () => clearTimeout(id)
  }, [ownerUnknown])
  const waitingForSync =
    syncs && (relays === null ? !ownerTimedOut : isInitialSyncPending(relays))

  if (!waitingForSync) return <Redirect href="/onboarding" />
  return (
    <View flex={1} items="center" justify="center" bg="background">
      <ActivityIndicator
        size="large"
        color={theme["muted-foreground"]?.val}
        aria-label={t("accountRestore.syncing")}
      />
    </View>
  )
}
