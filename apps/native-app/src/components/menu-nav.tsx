import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { anyAccountTransactionQuery } from "@payky/core/modules/account-transaction/account-transaction-queries"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { anyClosingQuery } from "@payky/core/modules/closing/closing-queries"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { documentsAreOn } from "@payky/core/modules/legal-entity/legal-entity-utils"
import { anyTaxDocumentQuery } from "@payky/core/modules/tax-document/tax-document-queries"
import { router } from "expo-router"
import type { LucideIcon } from "lucide-react-native"
import ActivityIcon from "lucide-react-native/icons/activity"
import Bell from "lucide-react-native/icons/bell"
import BookText from "lucide-react-native/icons/book-text"
import Calculator from "lucide-react-native/icons/calculator"
import CalendarClock from "lucide-react-native/icons/calendar-clock"
import Globe from "lucide-react-native/icons/globe"
import Settings from "lucide-react-native/icons/settings"
import Utensils from "lucide-react-native/icons/utensils"
import { memo, Suspense, useEffect, useState } from "react"
import {
  Animated,
  Easing,
  Image,
  Platform,
  useWindowDimensions,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { View, XStack, YStack } from "tamagui"
import appIcon from "../../assets/app-icon.png"
import { currentPathname } from "../core/current-pathname.ts"
import { showMenuRoot } from "../core/menu-navigation.ts"
import {
  type MenuTab,
  menuTabTargets,
  showsAccounting,
  visibleMenuTabs,
} from "../core/menu-routes.ts"
import { tabSwitchTimer } from "../core/tab-switch-timing.ts"
import { useAccess } from "../core/use-access.ts"
import { useActiveNotifications } from "../hooks/use-active-notifications.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../hooks/use-evolu-query.ts"
import { useFeatureEnabled } from "../hooks/use-feature-enabled.ts"
import {
  useNostrIdentity,
  useNostrProfile,
} from "../hooks/use-nostr-profile.ts"
import { usePreloadActivity } from "../hooks/use-preload-activity.ts"
import { useTranslation } from "../hooks/use-translation.ts"
import { control, edgeWidth, maxWidth, shape } from "../theme/tokens.ts"
import { animateTo } from "./motion.ts"
import { Icon } from "./ui/icon.tsx"
import { NotificationDot } from "./ui/notification-dot.tsx"
import {
  type PressFillColors,
  pressFillClause,
  useFastTransition,
  useKitTransition,
} from "./ui/press-fill.tsx"
import { SlidingPill } from "./ui/tabs.tsx"

/** The phone bar's entries: Linky's `TabBar`'s 44 squares, a step above the kit's `control.md` (design/0016). */
const barEntrySize = 44

/** The phone bar's height above the safe area: Linky's `TabBar`, 44 tabs in a `py-1` row. */
export const menuBarHeight = barEntrySize + 8

/** The wide window's rail, narrower than Linky's `NavigationRail` (`$hero`, 112): its entries are icons alone, and 72 holds their 48 squares and the logo tile (design/0016). */
export const menuSidebarWidth = 72

/** Linky's `wide` breakpoint, from which the rail replaces the bottom bar. */
export const menuSidebarMinWidth = 961

const menuTabFaces = {
  terminal: { icon: Calculator, labelKey: "nav.home" },
  activity: { icon: ActivityIcon, labelKey: "nav.activity" },
  accounting: { icon: BookText, labelKey: "nav.accounting" },
  reservations: { icon: CalendarClock, labelKey: "nav.reservations" },
  website: { icon: Globe, labelKey: "nav.website" },
  offers: { icon: Utensils, labelKey: "nav.offers" },
  notifications: { icon: Bell, labelKey: "nav.notifications" },
  settings: { icon: Settings, labelKey: "nav.settings" },
} as const satisfies Record<
  MenuTab,
  { readonly icon: LucideIcon; readonly labelKey: TranslationKey }
>

/**
 * Web `apps/web-app/src/components/menu-nav.tsx`: the menu section's
 * navigation (navigation/0001, native's navigation/0002), drawn as Linky's
 * (`packages/ui/src/navigation.tsx`): on a phone the `TabBar`, a row of
 * icon-only tabs on the raised surface, the active one on a solid accent
 * square that slides from the tab that had it; on a wide window the
 * `NavigationRail`, a 72-wide column of icon-only entries under the
 * business's picture, with Settings pinned to the bottom. Both mark the
 * active entry with the same solid gold 12-round square and its dark icon
 * (design/0013, design/0016), so a tab looks chosen the same way at any width. Unlike Linky's rail, which sits on the page, ours
 * takes the bar's fill (`nav-bar`), so the menu keeps one color when the
 * window widens; the kit's block edge (design/0003) sets the bar off along
 * its top and the rail along its right side. Both open with the terminal, a calculator: on the
 * phone it is Home, the way out of the section; on the rail, which stays
 * on every screen, it is the terminal's own tab. The root layout mounts
 * the rail beside its stack and the bar over it (`MenuBar`), and keeps
 * either mounted across the tab routes, which is what lets the pill travel.
 * The tabs' root screens live in their own tabs navigator
 * (`app/(menu)/_layout.tsx`): a tab switch shows the tab as it was left,
 * without a transition (navigation/0006), and Back from any tab leads home
 * instead of rewinding through tabs.
 *
 * Linky's labels are the entries' names (TalkBack, a browser tooltip),
 * never drawn. Motion is Linky's `base` transition, the kit's `slide`
 * (220 ms ease-out); reduced motion switches at once.
 */

/** The bar's quick slide in from below the screen and back out. */
const barEnter = { duration: 160, easing: Easing.out(Easing.cubic) }
const barExit = { duration: 140, easing: Easing.in(Easing.cubic) }

/**
 * The phone's bottom bar, drawn over the stack rather than beside it, so
 * showing or hiding it never resizes the screen under it: going from home
 * to Activity used to shrink home for a frame before Activity arrived.
 * The screens that have the bar keep its room themselves
 * (`MenuBarSpacer`). It slides in on `tab` and out on `undefined`, keeping
 * the tab it left on while it goes; mounted throughout, so the pill can
 * travel between tabs.
 *
 * A pressed entry answers at once: the pill sets off to it in that frame,
 * while the route takes a few more (Expo Router queues the navigation and
 * the root layout re-renders on the new path). Any route change brings the
 * pill back in line with the route.
 */
export const MenuBar = memo(function MenuBar({
  tab,
}: {
  readonly tab: MenuTab | undefined
}) {
  const insets = useSafeAreaInsets()
  const visible = tab !== undefined
  const [lastTab, setLastTab] = useState<MenuTab>(tab ?? "terminal")
  const [lastRouted, setLastRouted] = useState(tab)
  if (tab !== lastRouted) {
    setLastRouted(tab)
    if (tab !== undefined) setLastTab(tab)
  }
  const [hidden] = useState(() => new Animated.Value(visible ? 0 : 1))
  useEffect(() => {
    animateTo(hidden, visible ? 0 : 1, visible ? barEnter : barExit)
  }, [visible, hidden])
  return (
    <Animated.View
      pointerEvents={visible ? "box-none" : "none"}
      aria-hidden={!visible}
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        // Gone once it is all the way down: should a page ever end above
        // the screen's bottom edge, the bar slid below it must not show
        // there as a strip of tabs that take no presses.
        opacity: hidden.interpolate({
          inputRange: [0, 0.99, 1],
          outputRange: [1, 1, 0],
        }),
        transform: [
          {
            translateY: hidden.interpolate({
              inputRange: [0, 1],
              outputRange: [0, menuBarHeight + insets.bottom],
            }),
          },
        ],
      }}
    >
      <MenuNav
        active={lastTab}
        variant="bar"
        visible={visible}
        onSelect={setLastTab}
      />
    </Animated.View>
  )
})

/**
 * The room a screen with the bar leaves at its bottom for `MenuBar`, which
 * draws over it; nothing on a wide window, which has the rail instead. It
 * sits inside the screen's safe area, which already keeps the bottom inset
 * the bar pads itself with.
 */
export function MenuBarSpacer() {
  const wide = useWindowDimensions().width >= menuSidebarMinWidth
  return wide ? null : <View h={menuBarHeight} shrink={0} />
}

/** The rail's entries: a `control.lg` square each, the logo tile's size, 8 apart (design/0016). */
const railEntrySize = control.lg
const railGap = 8
/** Linky's rail header: Fazole's logo tile, `mb-5` above the entries, as large as an entry. */
const railLogoSize = railEntrySize

interface MenuNavProps {
  readonly active: MenuTab
  readonly variant: "bar" | "sidebar"
  /** False while the bar is hidden: it comes back with the pill in place. */
  readonly visible?: boolean
  /** Hears an entry as it is pressed, before the route follows. */
  readonly onSelect?: (tab: MenuTab) => void
}

/**
 * The tabs the account shows (`visibleMenuTabs`): Reservations, Website and
 * Offers only while each is switched on, Accounting while `accounting`
 * (`useAccountingEntry`).
 */
export function useMenuTabs(accounting = false): ReadonlyArray<MenuTab> {
  const reservationEnabled = useFeatureEnabled("reservationEnabled")
  const websiteEnabled = useFeatureEnabled("websiteEnabled")
  const offerEnabled = useFeatureEnabled("offerEnabled")
  return visibleMenuTabs(
    { reservationEnabled, websiteEnabled, offerEnabled },
    accounting
  )
}

const accountingQueries = [
  legalEntityQuery,
  settingsQuery,
  anyAccountTransactionQuery,
  anyClosingQuery,
  anyTaxDocumentQuery,
]

/**
 * Accounting's entry (navigation/0023), read only on a device allowed
 * `admin`, the one that may see it: whether the menu shows it, in a
 * business that issues documents, has an account transaction, has made a
 * closing or has issued a document before (`showsAccounting`), each asked
 * of one row. It carries no dot: one would be a query on every write.
 */
function useAccountingEntry() {
  usePreloadEvoluQueries(accountingQueries)
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const [settings] = useEvoluQuery(settingsQuery).data
  const transactions = useEvoluQuery(anyAccountTransactionQuery).data
  const closings = useEvoluQuery(anyClosingQuery).data
  const documents = useEvoluQuery(anyTaxDocumentQuery).data
  return showsAccounting({
    admin: true,
    issuesDocuments: documentsAreOn(legalEntity, settings),
    hasTransactions: transactions.length > 0,
    hasClosings: closings.length > 0,
    hasDocuments: documents.length > 0,
  })
}

/**
 * The bar or the rail with the account's tabs. While what depends on the
 * account loads (an account switch): whether Reservations, Website and
 * Offers are among the tabs, the notifications' dot and Activity's preload,
 * it draws the other tabs without the dot rather than suspending. Nothing the
 * fallback renders may suspend: the bar and the rail sit beside the Stack,
 * and a suspension past them hides the navigator, so Expo Router remounts
 * the root layout with a fresh jotai store (`access-gate.tsx`).
 */
export function MenuNav(props: MenuNavProps) {
  return (
    <Suspense fallback={<MenuNavTabs {...props} tabs={visibleMenuTabs({})} />}>
      <AccountMenuNav {...props} />
    </Suspense>
  )
}

/**
 * The account's tabs; Accounting's entry is read only on a device allowed
 * `admin`, so a staff device runs none of its queries.
 */
function AccountMenuNav(props: MenuNavProps) {
  const account = {
    ...props,
    unread: useActiveNotifications().length > 0,
    preloadActivity: usePreloadActivity(),
  }
  const others = <MenuNavTabs {...account} tabs={useMenuTabs()} />
  return useAccess().effective.has("admin") ? (
    // While the entry loads, the tabs without it.
    <Suspense fallback={others}>
      <AccountingMenuNav {...account} />
    </Suspense>
  ) : (
    others
  )
}

function AccountingMenuNav(props: MenuNavProps & MenuNavAccountProps) {
  return <MenuNavTabs {...props} tabs={useMenuTabs(useAccountingEntry())} />
}

interface MenuNavAccountProps {
  /** Whether the notifications' tab carries their dot (home's hamburger the same). */
  readonly unread?: boolean
  readonly preloadActivity?: () => void
}

function MenuNavTabs({
  active,
  variant,
  visible = true,
  onSelect,
  tabs: shown,
  unread = false,
  preloadActivity,
}: MenuNavProps &
  MenuNavAccountProps & { readonly tabs: ReadonlyArray<MenuTab> }) {
  const { t } = useTranslation()
  const insets = useSafeAreaInsets()
  // -1 for a hidden tab, only until its screen sends the user home.
  const index = shown.indexOf(active)
  // The row's width, not a tab's: a tab joining or leaving the bar does not
  // lay the row out again.
  const [rowWidth, setRowWidth] = useState(0)
  const tabWidth = rowWidth / shown.length

  if (variant === "sidebar") {
    const tabs = shown.filter((tab) => tab !== "settings")
    return (
      <YStack
        role="navigation"
        aria-label={t("nav.menu")}
        w={menuSidebarWidth}
        shrink={0}
        bg="nav-bar"
        // The kit's block edge on the side facing the screens only.
        borderRightWidth={edgeWidth}
        borderColor="border-subtle"
        pt={16 + insets.top}
        px={8}
        pb={12}
        gap={railGap}
      >
        <View items="center" mb={20}>
          <Suspense fallback={<RailTile picture={null} />}>
            <RailProfileTile />
          </Suspense>
        </View>
        <YStack flex={1} gap={railGap}>
          {tabs.map((tab) => (
            <MenuNavLink
              key={tab}
              tab={tab}
              active={tab === active}
              variant="rail"
              unread={unread}
              preloadActivity={preloadActivity}
            />
          ))}
        </YStack>
        <MenuNavLink
          tab="settings"
          active={active === "settings"}
          variant="rail"
        />
      </YStack>
    )
  }

  return (
    <View
      role="navigation"
      aria-label={t("nav.menu")}
      bg="nav-bar"
      // The kit's block edge on the side facing the screens only, inside
      // `menuBarHeight`.
      borderTopWidth={edgeWidth}
      borderColor="border-subtle"
      px={8}
      pt={4 - edgeWidth}
      pb={4 + insets.bottom}
    >
      <XStack
        role="tablist"
        h={barEntrySize}
        w="100%"
        maxW={maxWidth.xl}
        self="center"
        onLayout={(event) => setRowWidth(event.nativeEvent.layout.width)}
      >
        {tabWidth === 0 || index < 0 ? null : (
          <SlidingPill
            // Remounted as the bar hides and comes back, so it arrives on
            // its tab rather than sliding from the one it left on; its
            // first render (the first measure) places it at once too.
            key={visible ? "shown" : "hidden"}
            // A square centred in its tab, as the entry's fill (design/0016).
            layout={{
              x: index * tabWidth + (tabWidth - barEntrySize) / 2,
              y: 0,
              width: barEntrySize,
              height: barEntrySize,
            }}
            rounded={shape.control}
          />
        )}
        {shown.map((tab) => (
          <MenuNavLink
            key={tab}
            tab={tab}
            active={tab === active}
            variant="bar"
            onSelect={onSelect}
            unread={unread}
            preloadActivity={preloadActivity}
          />
        ))}
      </XStack>
    </View>
  )
}

/**
 * The business at the top of the rail: its published picture, the app's
 * icon until it has one, opening the profile editor (name and picture),
 * which on a wide window lands beside Settings (navigation/0002). The
 * stack is first dismissed to Settings, so Back from the editor returns
 * there wherever the tile was pressed.
 */
function RailProfileTile() {
  const { t } = useTranslation()
  const identity = useNostrIdentity()
  const profile = useNostrProfile(identity.pubkey)
  const name = profile.data?.name ?? null
  // The press dims the picture.
  const transition = useFastTransition()
  return (
    <View
      rounded={shape.control}
      overflow="hidden"
      transition={transition}
      opacity="1 hover:0.85 press:0.7"
      cursor="web:pointer"
      accessible
      role="link"
      aria-label={name ?? t("settings.profile.title")}
      {...(Platform.OS === "web"
        ? { title: name ?? t("settings.profile.title") }
        : {})}
      onPress={() => {
        if (currentPathname() === "/settings/profile") return
        showMenuRoot("/settings")
        router.push("/settings/profile")
      }}
    >
      <RailTile picture={profile.data?.picture ?? null} />
    </View>
  )
}

function RailTile({ picture }: { readonly picture: string | null }) {
  return (
    <Image
      source={picture === null ? appIcon : { uri: picture }}
      style={{
        width: railLogoSize,
        height: railLogoSize,
        borderRadius: shape.control,
      }}
      accessibilityIgnoresInvertColors
      aria-hidden
    />
  )
}

function MenuNavLink({
  tab,
  active,
  variant,
  onSelect,
  unread: anyUnread = false,
  preloadActivity,
}: MenuNavAccountProps & {
  readonly tab: MenuTab
  readonly active: boolean
  readonly variant: "bar" | "rail"
  readonly onSelect?: ((tab: MenuTab) => void) | undefined
}) {
  const { t } = useTranslation()
  const { icon, labelKey } = menuTabFaces[tab]
  const unread = anyUnread && tab === "notifications"
  // The terminal's entry on the bar is Home: it leaves the section the way
  // it was entered, as web's `MenuHomeEntry` (navigation/0001). Home is the
  // first of the tabs navigator's screens (`app/(menu)/_layout.tsx`), so
  // going there is one more tab switch, and so is Back from any tab.
  const home = tab === "terminal"
  return (
    <MenuNavEntry
      icon={icon}
      label={t(unread ? "nav.notificationsUnread" : labelKey)}
      dot={unread}
      role={home && variant === "bar" ? "button" : "tab"}
      active={active}
      variant={variant}
      onPress={() => {
        if (active) return
        onSelect?.(tab)
        tabSwitchTimer.markPress(tab)
        if (tab === "activity") preloadActivity?.()
        // The tab as it was left (navigation/0006); from a screen above the
        // tabs (the rail shows on every screen), the stack under it goes,
        // so Back from the tab does not return there.
        showMenuRoot(menuTabTargets[tab].href)
      }}
    />
  )
}

/** An entry's fill under the finger. */
const entryFill = {
  rest: "transparent",
  pressed: "neutral-soft",
} as const satisfies PressFillColors

/** The same fill on a bar entry's square, pressed through its whole tab. */
const groupPressFill: `${string} ${string}` = `${entryFill.rest} group-hover:${entryFill.pressed} group-press:${entryFill.pressed}`

/**
 * One entry of the bar or the rail: a tab's link or Home's button, an icon
 * named by its label. In the bar the icon cross-fades from muted to
 * `onAccent` as the pill arrives under it; in the rail the entry itself
 * is the pill, the same gold with the same dark icon (design/0013). `dot`
 * puts the notification dot on the icon's corner: the gold ink on the
 * menu's white, where the light gold would barely show, and the pill's
 * foreground on an active entry, where a gold dot would vanish into it.
 */
function MenuNavEntry({
  icon,
  label,
  dot,
  role,
  active,
  variant,
  onPress,
}: {
  readonly icon: LucideIcon
  /** Already translated. */
  readonly label: string
  readonly dot: boolean
  readonly role: "tab" | "button"
  readonly active: boolean
  readonly variant: "bar" | "rail"
  readonly onPress: () => void
}) {
  const fade = useKitTransition("slide")
  const transition = useFastTransition()
  const rail = variant === "rail"
  // One icon size on the bar and the rail, a step above Linky's default
  // (design/0016).
  const iconSize = 22
  // The active entry takes no press fill: the pill marks it, and a press on
  // it does nothing.

  return (
    <View
      flex={rail ? undefined : 1}
      w={rail ? railEntrySize : undefined}
      h={rail ? railEntrySize : barEntrySize}
      self={rail ? "center" : undefined}
      items="center"
      justify="center"
      // A control's corner on a square, on the rail as on the bar
      // (design/0016). A bar entry presses across its whole tab and fills
      // only the square under its icon, where the pill arrives.
      rounded={shape.control}
      group={!rail}
      bg={
        rail ? (active ? "primary" : pressFillClause(entryFill)) : "transparent"
      }
      transition={transition}
      cursor="web:pointer"
      onPress={onPress}
      accessible
      role={role}
      aria-label={label}
      aria-selected={role === "tab" ? active : undefined}
      aria-current={active ? "page" : undefined}
      {...(Platform.OS === "web" ? { title: label } : {})}
    >
      {rail ? (
        <View>
          <Icon
            icon={icon}
            size={iconSize}
            color={active ? "primary-foreground" : "muted-foreground"}
          />
          {dot ? (
            <NotificationDot
              color={active ? "primary-foreground" : "accent-text"}
            />
          ) : null}
        </View>
      ) : (
        <View
          w={barEntrySize}
          h={barEntrySize}
          rounded={shape.control}
          items="center"
          justify="center"
          bg={active ? "transparent" : groupPressFill}
          transition={transition}
        >
          <View w={iconSize} h={iconSize}>
            <View
              position="absolute"
              opacity={active ? 0 : 1}
              transition={fade}
            >
              <Icon icon={icon} size={iconSize} color="muted-foreground" />
            </View>
            <View
              position="absolute"
              opacity={active ? 1 : 0}
              transition={fade}
            >
              <Icon icon={icon} size={iconSize} color="primary-foreground" />
            </View>
            {dot ? (
              <NotificationDot
                color={active ? "primary-foreground" : "accent-text"}
              />
            ) : null}
          </View>
        </View>
      )}
    </View>
  )
}
