import { sqliteTrue } from "@evolu/common"
import { askGeneralItemAtom } from "@payky/app-shared/tax-rate-prompt"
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
  type FiatCurrency,
  NonNegativeInteger,
} from "@payky/core/modules/shared/schema"
import { Redirect, router } from "expo-router"
import { useAtomValue, useSetAtom } from "jotai"
import Menu from "lucide-react-native/icons/menu"
import { Suspense, useEffect, useState, useSyncExternalStore } from "react"
import { ActivityIndicator, Platform, useWindowDimensions } from "react-native"
import { useTheme, View, XStack, YStack } from "tamagui"
import { accountAtom } from "../../atoms/account.ts"
import { evoluAtom } from "../../atoms/evolu.ts"
import {
  generalItemOfKeypadSaleAtom,
  terminalAmountInputAtom,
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
import { tabSwitchTimer } from "../../core/tab-switch-timing.ts"
import { useActiveNotifications } from "../../hooks/use-active-notifications.ts"
import { useLoadRatesAskedAtTheTill } from "../../hooks/use-asks-for-vat-rates.ts"
import { useCreateTerminalPayment } from "../../hooks/use-create-terminal-payment.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useHardwareScanner } from "../../hooks/use-hardware-scanner.ts"
import { useIsConfirmOpen } from "../../hooks/use-is-confirm-open.ts"
import { usePreloadActivity } from "../../hooks/use-preload-activity.ts"
import { useScreenWakeLock } from "../../hooks/use-screen-wake-lock.ts"
import { useTerminalHomeMode } from "../../hooks/use-terminal-home-mode.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { control, maxWidth } from "../../theme/tokens.ts"
import { AmountKeypad } from "../shared/amount-keypad.tsx"
import { HomeNumberingCollisionAlert } from "../shared/numbering-collision-alert.tsx"
import { usePreloadBill } from "../shared/use-preload-bill.ts"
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
 * amount, through the tip step while tips are on.
 */
function TerminalPaymentKeypadLoader({
  currency,
  tipsEnabled,
}: {
  readonly currency: FiatCurrency
  readonly tipsEnabled: boolean
}) {
  const { t } = useTranslation()
  const createTerminalPayment = useCreateTerminalPayment()
  const loadRatesAsked = useLoadRatesAskedAtTheTill()
  const askGeneralItem = useSetAtom(askGeneralItemAtom)
  const setGeneralItemOfSale = useSetAtom(generalItemOfKeypadSaleAtom)

  const charge = async (amount: NonNegativeInteger): Promise<boolean> => {
    const asksForGeneralItem = (await loadRatesAsked()).ofItems
    const generalItem = asksForGeneralItem
      ? await askGeneralItem({
          title: t("taxRatePrompt.keypad.title"),
          description: t("taxRatePrompt.keypad.description"),
        })
      : null
    if (asksForGeneralItem && generalItem === null) return false
    setGeneralItemOfSale(generalItem)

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

  return (
    <AmountKeypad
      amountInputAtom={terminalAmountInputAtom}
      currency={currency}
      submitLabel={t("home.pay")}
      onSubmit={charge}
    />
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
