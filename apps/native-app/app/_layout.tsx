import { QueryClientProvider } from "@tanstack/react-query"
import {
  DarkTheme,
  DefaultTheme,
  router,
  Stack,
  ThemeProvider,
  usePathname,
} from "expo-router"
import * as SplashScreen from "expo-splash-screen"
import { StatusBar } from "expo-status-bar"
import { createStore, Provider, useAtomValue } from "jotai"
import {
  type ComponentType,
  type ReactNode,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react"
import { useColorScheme, useWindowDimensions } from "react-native"
import { TamaguiProvider, Theme, useTheme, View, XStack } from "tamagui"
import { appClosingAtom } from "../src/atoms/app-closing.ts"
import { AccessGate } from "../src/components/app/access-gate.tsx"
import {
  AppEvoluConsumers,
  CashuEvoluConsumers,
} from "../src/components/app/app-background-jobs.tsx"
import { AppErrorScreen } from "../src/components/app/app-error-screen.tsx"
import { AppLoader } from "../src/components/app/app-loader.tsx"
import { AppMigrations } from "../src/components/app/app-migrations.tsx"
import { BannerSlot } from "../src/components/app/banner-slot.tsx"
import { ConfirmHost } from "../src/components/app/confirm-host.tsx"
import { DemoDataSeed } from "../src/components/app/demo-data-seed.tsx"
import {
  DetailFrame,
  panelMargin,
} from "../src/components/app/detail-frame.tsx"
import { DeviceRegistration } from "../src/components/app/device-registration.tsx"
import { EvoluStartupError } from "../src/components/app/evolu-startup-error.tsx"
import { NotOnboardedRedirect } from "../src/components/app/not-onboarded-redirect.tsx"
import { PersistentStorageRequest } from "../src/components/app/persistent-storage-request.tsx"
import { PinPromptHost } from "../src/components/app/pin-prompt-host.tsx"
import {
  PwaUpdateBanner,
  PwaUpdateCheck,
} from "../src/components/app/pwa-update-banner.tsx"
import { SentryController } from "../src/components/app/sentry-controller.tsx"
import { SwitchioRestoredClosure } from "../src/components/app/switchio-restored-closure.tsx"
import { SwitchioRestoredRefund } from "../src/components/app/switchio-restored-refund.tsx"
import { SwitchioRestoredResult } from "../src/components/app/switchio-restored-result.tsx"
import { TaxRatePromptHost } from "../src/components/app/tax-rate-prompt-host.tsx"
import { ToastHost } from "../src/components/app/toast-host.tsx"
import {
  MenuBar,
  MenuNav,
  menuSidebarMinWidth,
  menuSidebarWidth,
} from "../src/components/menu-nav.tsx"
import { screenPaddingX } from "../src/components/screen.tsx"
import { paneGap, WebColumn } from "../src/components/web-column.tsx"
import { resolveReduceMotion } from "../src/core/animations-preference.ts"
import { recordPathname } from "../src/core/current-pathname.ts"
import {
  isFirstScreenReady,
  routeFallbackMounted,
  routeFallbackUnmounted,
  useIdleAfterFirstScreen,
} from "../src/core/first-screen.ts"
import {
  detailPaneWidthOf,
  dialogDetailWidthOf,
  fullWindowDialogOf,
  isFullWindowDetail,
  MasterPaneContext,
  masterPaneWidthOf,
} from "../src/core/master-pane.ts"
import { menuDetailRootOf, menuPositionOf } from "../src/core/menu-routes.ts"
import {
  nativeConsole,
  nativeConsoleHistory,
  unhandledConsole,
} from "../src/core/native-runtime.ts"
import { queryClient } from "../src/core/query-client.ts"
import {
  type TabSwitchTiming,
  tabSwitchTimer,
} from "../src/core/tab-switch-timing.ts"
import { resolveTheme } from "../src/core/theme-preference.ts"
import { ActivityLayout } from "../src/features/activity/activity-layout.tsx"
import { BillHistoryPage } from "../src/features/activity/bill-history-page.tsx"
import { DocumentsPage } from "../src/features/activity/documents-page.tsx"
import { PaymentHistoryPage } from "../src/features/activity/payment-history-page.tsx"
import { TransactionsPage } from "../src/features/activity/transactions-page.tsx"
import { OffersPage } from "../src/features/offers/offers-page.tsx"
import { ReservationsPage } from "../src/features/reservations/reservations-page.tsx"
import { SettingsPage } from "../src/features/settings/settings-page.tsx"
import { EetSandboxBanner } from "../src/features/shared/eet-sandbox-banner.tsx"
import { WebsitePage } from "../src/features/website/website-page.tsx"
import { useAnimationsPreference } from "../src/hooks/use-animations-preference.ts"
import { useThemePreference } from "../src/hooks/use-theme-preference.ts"
import { setBrowserThemeColor } from "../src/platform/browser-theme-color"
import {
  isSystemReduceMotionEnabled,
  setAnimationsPreference,
  subscribeSystemReduceMotion,
} from "../src/platform/reduce-motion.ts"
import { removeStaleSharedFiles } from "../src/platform/share-file"
import { captureUnhandledErrors } from "../src/platform/unhandled-errors"
import { WindowSafeArea } from "../src/platform/window-safe-area"
import { AppColorsContext } from "../src/theme/app-colors.ts"
import { appThemes } from "../src/theme/themes.ts"
import { tamaguiConfig } from "../tamagui.config.ts"

// Kept until the first screen is ready (src/core/first-screen.ts) instead
// of Expo Router hiding it as soon as this layout renders, so the start
// shows the splash's logo throughout rather than loaders in turn.
void SplashScreen.preventAutoHideAsync()
// Android fades it out with an accelerating curve, by default over 400 ms:
// most of the fade comes at the end, so the ready screen sat behind a
// lingering logo. 150 ms still reads as a fade.
SplashScreen.setOptions({ duration: 150 })

// Errors nothing caught reach Settings › Debug console too.
captureUnhandledErrors(unhandledConsole)

/**
 * Expo Router's fallback for a route that suspends, empty on the navigator's
 * background as its default is. It also tells `first-screen.ts` a route is
 * still on its way, so the splash waits for it.
 *
 * Past the first screen, a route that lands here shows nothing at all until
 * its data comes, its header included: development builds log which route
 * and for how long, so the read that held it can get its own Suspense and a
 * skeleton where it is drawn.
 */
export function SuspenseFallback({ route }: { readonly route: string }) {
  useEffect(() => {
    routeFallbackMounted()
    const startedAt = __DEV__ && isFirstScreenReady() ? Date.now() : null
    return () => {
      routeFallbackUnmounted()
      if (startedAt === null) return
      console.info(
        `[route-suspense] ${route} showed an empty screen for ${Date.now() - startedAt} ms`
      )
    }
  }, [route])
  return null
}

/**
 * A tab switch's timing (`tab-switch-timing.ts`), in Settings › Debug
 * console on every build: a release build's console keeps warnings only,
 * and only a release build on the terminal itself times what a merchant
 * feels. It names a route and two numbers, nothing an owner or a relay
 * could be read from.
 */
const logTabSwitch = ({ pathname, commitMs, frameMs }: TabSwitchTiming) => {
  const args = [
    `[tab-switch] ${pathname}: committed ${commitMs} ms, next frame ${frameMs} ms after the press`,
  ]
  if (__DEV__) nativeConsole.info(...args)
  else nativeConsoleHistory.write({ method: "info", path: [], args })
}

/**
 * Expo Router's root error boundary. `retry` remounts this layout, whose
 * fresh jotai store recreates the app Evolu client, which is what web's
 * "try again" does with `reloadAppEvoluAtom`; a device-database failure
 * would fail again, as on web.
 */
export function ErrorBoundary({
  error,
  retry,
}: {
  readonly error: Error
  readonly retry: () => void
}) {
  return <AppErrorScreen error={error} retry={retry} />
}

export default function RootLayout() {
  const [store] = useState(createStore)
  // Once per process: clear shared files (Evolu export, console log) an earlier run left in the cache.
  useEffect(() => {
    try {
      removeStaleSharedFiles()
    } catch {
      // Best effort; the next export clears them too.
    }
  }, [])

  return (
    <WindowSafeArea>
      <Provider store={store}>
        <EvoluStartupError />
        <UnlessClosing>
          <Suspense fallback={<AppLoader />}>
            <ThemedApp />
          </Suspense>
        </UnlessClosing>
      </Provider>
    </WindowSafeArea>
  )
}

/**
 * Renders the loader instead of the app while it reloads after deleting its
 * databases (access/0014): their clients are disposed, and a screen reading
 * one would throw.
 */
function UnlessClosing({ children }: { readonly children: ReactNode }) {
  return useAtomValue(appClosingAtom) ? <AppLoader /> : children
}

/**
 * Everything under the Tamagui theme, which follows the device theme
 * preference (settings): `system` the OS scheme, light/dark forced. The
 * preference lives in the device database, so this suspends until it is
 * open; `AppLoader` covers that wait on the system scheme's background.
 */
function ThemedApp() {
  const preference = useThemePreference()
  const systemScheme = useColorScheme()
  const theme = resolveTheme(preference, systemScheme)
  const animations = useAnimationsPreference()
  // During render, before any screen below renders or starts an animation:
  // they read it synchronously through `isReduceMotionEnabled`.
  setAnimationsPreference(animations)
  const animated = !resolveReduceMotion(
    animations,
    useSyncExternalStore(
      subscribeSystemReduceMotion,
      isSystemReduceMotionEnabled
    )
  )
  useEffect(() => {
    setBrowserThemeColor(theme)
  }, [theme])
  // App jobs first, the Cashu one after, each once the screen is left alone.
  const appJobsMayStart = useIdleAfterFirstScreen(1500)
  const cashuJobsMayStart = useIdleAfterFirstScreen(3000)

  return (
    <QueryClientProvider client={queryClient}>
      <TamaguiProvider config={tamaguiConfig} defaultTheme={theme}>
        <Theme name={theme}>
          <AppColorsContext value={appThemes[theme]}>
            <StatusBar style={theme === "dark" ? "light" : "dark"} />
            <AccessGate>
              {/* Mounted again when the choice changes: a kit view reads it once per mount (`useKitTransition`). */}
              <ThemedStack
                key={animated ? "animated" : "still"}
                dark={theme === "dark"}
                animated={animated}
              />
            </AccessGate>
            {/* After the first screen and a pause in tapping: their start blocks the JS thread. */}
            {appJobsMayStart ? <AppEvoluConsumers /> : null}
            {cashuJobsMayStart ? <CashuEvoluConsumers /> : null}
            <ConfirmHost />
            <TaxRatePromptHost />
            <PinPromptHost />
            <ToastHost key={animated ? "animated" : "still"} />
            {/* Its own boundary: the pending check suspends on every account switch. */}
            <Suspense fallback={null}>
              <AppMigrations />
            </Suspense>
            <Suspense fallback={null}>
              <NotOnboardedRedirect />
              <PersistentStorageRequest />
            </Suspense>
            <PwaUpdateCheck />
            <Suspense fallback={null}>
              <SentryController />
              <DeviceRegistration />
              <DemoDataSeed />
              <SwitchioRestoredResult />
              <SwitchioRestoredClosure />
              <SwitchioRestoredRefund />
            </Suspense>
          </AppColorsContext>
        </Theme>
      </TamaguiProvider>
    </QueryClientProvider>
  )
}

/**
 * The root screens a wide window draws beside their details
 * (navigation/0002), by the path `menuDetailRootOf` names: the same page
 * components the routes render, mounted a second time left of the stack.
 */
const masterPages: Readonly<Record<string, ComponentType>> = {
  // Under the header and tabs `app/activity/(tabs)` draws around them.
  "/activity": () => (
    <ActivityLayout>
      <PaymentHistoryPage />
    </ActivityLayout>
  ),
  "/activity/bills": () => (
    <ActivityLayout>
      <BillHistoryPage />
    </ActivityLayout>
  ),
  "/activity/documents": () => (
    <ActivityLayout>
      <DocumentsPage />
    </ActivityLayout>
  ),
  "/activity/transactions": () => (
    <ActivityLayout>
      <TransactionsPage />
    </ActivityLayout>
  ),
  "/settings": SettingsPage,
  "/website": WebsitePage,
  "/offers": OffersPage,
  "/reservations": ReservationsPage,
}

// Screen transitions off with every other animation (settings/0007): the
// native stack animates whatever the system's animation scales say.
const stackScreenOptions = { headerShown: false } as const
const stillStackScreenOptions = {
  headerShown: false,
  animation: "none",
} as const

/**
 * A wide window's detail in a dialog over the full-window screen it was
 * opened from (navigation/0014): a transparent modal, so that screen stays
 * drawn under it, the dialog's own fade standing in for a transition.
 */
const overFullWindowScreenOptions = {
  headerShown: false,
  presentation: "transparentModal",
  animation: "none",
} as const

const fullWindowDialogClosers = new Map<string, () => void>()

/**
 * Closes a dialog over a full-window screen: back to what opened it, the
 * editor under it, or to that screen when it was opened cold. One function
 * per screen, so the dialog's context stays the same between renders.
 */
const closeOverFullWindow = (root: string): (() => void) => {
  const known = fullWindowDialogClosers.get(root)
  if (known !== undefined) return known
  const close = () => {
    if (router.canGoBack()) router.back()
    else router.dismissTo(root)
  }
  fullWindowDialogClosers.set(root, close)
  return close
}

/**
 * The navigator on the app's theme. React Navigation draws screens and their
 * transitions on its own theme's background, light grey by default, so a
 * route that suspends on its first open (rendering nothing until its data is
 * there) showed that grey meanwhile: a white flash, most visible in dark.
 */
function ThemedStack({
  dark,
  animated,
}: {
  readonly dark: boolean
  readonly animated: boolean
}) {
  const theme = useTheme()
  const background = theme.background.val
  // Everything that does not follow the route is built once per theme: a
  // navigation changes the route, which renders this again, and a new theme
  // object or a new `Stack` element renders every screen and the navigator
  // under it again too (on a PAX A920Pro ~150 components on each screen
  // change, 2026-11-17).
  const navigationTheme = useMemo(() => {
    const base = dark ? DarkTheme : DefaultTheme
    return { ...base, colors: { ...base.colors, background, card: background } }
  }, [dark, background])
  const banner = useMemo(
    () => (
      <>
        {/* Its own boundary: the EET settings query suspends on an account switch. */}
        <Suspense fallback={null}>
          <EetSandboxBanner />
        </Suspense>
        <PwaUpdateBanner />
      </>
    ),
    []
  )
  const wide = useWindowDimensions().width >= menuSidebarMinWidth
  // An item's form over the catalog editor (navigation/0014): framed as a
  // dialog in every width, so resizing across never remounts it, and drawn
  // as one, the editor left under it, on a wide window.
  const stack = useMemo(
    () => (
      <Stack
        screenOptions={({ route }) =>
          wide && fullWindowDialogOf(`/${route.name}`) !== undefined
            ? overFullWindowScreenOptions
            : animated
              ? stackScreenOptions
              : stillStackScreenOptions
        }
        screenLayout={({ route, children }) => {
          const over = fullWindowDialogOf(`/${route.name}`)
          return over === undefined ? (
            children
          ) : (
            <DetailFrame
              panes={false}
              dialogWidth={wide ? over.width : undefined}
              root={over.root}
              close={closeOverFullWindow(over.root)}
            >
              {children}
            </DetailFrame>
          )
        }}
      />
    ),
    [animated, wide]
  )
  // The tabs (navigation/0001, navigation/0002): the rail on every screen of
  // them on a large window, the terminal's included; the bottom bar on a
  // menu tab's root screen otherwise (home keeps its hamburger).
  const pathname = usePathname()
  // Before paint, so a screen selecting from the route draws it right.
  useLayoutEffect(() => {
    recordPathname(pathname)
    tabSwitchTimer.arrive(pathname, logTabSwitch)
  }, [pathname])
  const menu = menuPositionOf(pathname)
  const sidebar = menu !== undefined && wide
  const bar = menu?.root === true && menu.tab !== "terminal" && !wide
  // A detail screen on a wide window sits right of the root it was opened
  // from, as Linky's desktop split view. The stack keeps its place in the
  // tree either way, so navigation state survives the window resizing.
  // A detail that takes the whole window beside the rail draws no root
  // beside it, nor do the dialogs over it (navigation/0014).
  const fullWindow =
    wide &&
    (isFullWindowDetail(pathname) || fullWindowDialogOf(pathname) !== undefined)
  const masterPath =
    wide && !fullWindow ? menuDetailRootOf(pathname) : undefined
  const MasterPage =
    masterPath === undefined ? undefined : masterPages[masterPath]
  const panes = MasterPage !== undefined
  // A detail in a dialog over its root (navigation/0011): the root over the
  // whole window as it is with none open, the stack in a card over it.
  const dialogWidth = panes ? dialogDetailWidthOf(masterPath) : undefined
  // A root at a fixed width (navigation/0013): the detail takes the rest of
  // the window, past web's column.
  const masterWidth = panes ? masterPaneWidthOf(masterPath) : undefined
  // A detail at a fixed width (navigation/0020): the root takes the rest of
  // the window, past web's column.
  const detailWidth = panes ? detailPaneWidthOf(masterPath) : undefined
  return (
    <ThemeProvider value={navigationTheme}>
      <View flex={1} bg="background">
        <XStack flex={1}>
          {sidebar ? <MenuNav active={menu.tab} variant="sidebar" /> : null}
          <View flex={1}>
            <WebColumn
              reservedWidth={sidebar ? menuSidebarWidth : 0}
              panes={panes}
              fullWidth={
                fullWindow ||
                dialogWidth !== undefined ||
                masterWidth !== undefined ||
                detailWidth !== undefined
              }
            >
              <View flex={1}>
                <BannerSlot banner={banner}>
                  <XStack
                    flex={1}
                    gap={
                      !panes ||
                      dialogWidth !== undefined ||
                      masterWidth !== undefined
                        ? 0
                        : detailWidth !== undefined
                          ? // A panel beside a table: its margin from the
                            // table's card, past the table screen's padding.
                            panelMargin - screenPaddingX
                          : paneGap
                    }
                  >
                    {MasterPage === undefined ? null : (
                      <View
                        flex={
                          masterWidth !== undefined
                            ? undefined
                            : dialogWidth === undefined &&
                                detailWidth === undefined
                              ? 0.88
                              : 1
                        }
                        w={masterWidth}
                        shrink={masterWidth === undefined ? undefined : 0}
                        // The two screens' side paddings would add up to twice
                        // the gap the offer leaves to its catalog panel; the
                        // list's own overlaps the offer's, so one is left.
                        mr={
                          masterWidth === undefined
                            ? undefined
                            : -screenPaddingX
                        }
                        minW={0}
                      >
                        <MasterPaneContext value={masterPath ?? null}>
                          {/* Its own boundary: the root's queries must not blank the detail. */}
                          <Suspense fallback={null}>
                            <MasterPage />
                          </Suspense>
                        </MasterPaneContext>
                      </View>
                    )}
                    <DetailFrame
                      panes={panes}
                      dialogWidth={dialogWidth}
                      paneWidth={detailWidth}
                      root={masterPath}
                    >
                      {stack}
                    </DetailFrame>
                  </XStack>
                </BannerSlot>
              </View>
            </WebColumn>
          </View>
        </XStack>
        {wide ? null : <MenuBar tab={bar ? menu.tab : undefined} />}
      </View>
    </ThemeProvider>
  )
}
