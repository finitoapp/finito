import type { Language, TranslationKey } from "@payky/app-shared/i18n/resources"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { router } from "expo-router"
import type { LucideIcon } from "lucide-react-native"
import Check from "lucide-react-native/icons/check"
import Compass from "lucide-react-native/icons/compass"
import Copy from "lucide-react-native/icons/copy"
import Download from "lucide-react-native/icons/download"
import Ellipsis from "lucide-react-native/icons/ellipsis"
import Info from "lucide-react-native/icons/info"
import Share from "lucide-react-native/icons/share"
import SquarePlus from "lucide-react-native/icons/square-plus"
import Store from "lucide-react-native/icons/store"
import {
  type ReactNode,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react"
import { Image, Linking, View as RNView } from "react-native"
import { Text, View, XStack, YStack } from "tamagui"
import appIcon from "../../../assets/app-icon.png"
import { FadeHeader } from "../../components/fade-header.tsx"
import { Screen } from "../../components/screen.tsx"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "../../components/ui/alert.tsx"
import { Button } from "../../components/ui/button.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import {
  type InstallWay,
  installPointerOf,
  installWayOf,
} from "../../core/install-guide.ts"
import { showMenuRoot } from "../../core/menu-navigation.ts"
import { useCopyToClipboard } from "../../hooks/use-copy-to-clipboard.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useSetLanguage, useTranslation } from "../../hooks/use-translation.ts"
import {
  getInstallState,
  isInstalledApp,
  promptInstall,
  subscribeInstallState,
} from "../../platform/install-prompt.web.ts"
import { isReduceMotionEnabled } from "../../platform/reduce-motion.ts"
import { cssLoops } from "../../theme/css-loops.ts"
import {
  control,
  fontSize,
  fontWeight,
  maxWidth,
  rowRule,
  shape,
} from "../../theme/tokens.ts"
import { LanguageSelect } from "./language-select.tsx"

const googlePlayUrl =
  "https://play.google.com/store/apps/details?id=fit.finito.app"

interface Step {
  readonly icon: LucideIcon
  readonly title: TranslationKey
  readonly description: TranslationKey
}

/** The first step of each browser on iOS, where its Share is; the rest is the same. */
const shareSteps = {
  safariMenu: {
    icon: Ellipsis,
    title: "installGuide.step.menu.title",
    description: "installGuide.step.menu.description",
  },
  safariShare: {
    icon: Share,
    title: "installGuide.step.shareBottom.title",
    description: "installGuide.step.share.description",
  },
  safariTop: {
    icon: Share,
    title: "installGuide.step.shareTop.title",
    description: "installGuide.step.share.description",
  },
  chromeTop: {
    icon: Share,
    title: "installGuide.step.shareTop.title",
    description: "installGuide.step.share.description",
  },
  iosBrowser: {
    icon: Share,
    title: "installGuide.step.shareMenu.title",
    description: "installGuide.step.share.description",
  },
} as const satisfies Partial<Record<InstallWay, Step>>

const addSteps: ReadonlyArray<Step> = [
  {
    icon: SquarePlus,
    title: "installGuide.step.add.title",
    description: "installGuide.step.add.description",
  },
  {
    icon: Check,
    title: "installGuide.step.confirm.title",
    description: "installGuide.step.confirm.description",
  },
]

function Steps({ steps }: { readonly steps: ReadonlyArray<Step> }) {
  const { t } = useTranslation()
  return (
    <YStack role="list">
      {steps.map((step, index) => (
        <XStack
          key={step.title}
          role="listitem"
          items="center"
          gap={14}
          py={12}
          {...rowRule(index === 0)}
        >
          <View
            w={control.lg}
            h={control.lg}
            rounded={shape.control}
            bg="neutral-soft"
            items="center"
            justify="center"
          >
            <Icon icon={step.icon} size={24} />
          </View>
          <YStack flex={1} gap={2}>
            <Text
              fontSize={fontSize.base}
              lineHeight={fontSize.base}
              fontWeight={fontWeight.semibold}
            >
              {index + 1}. {t(step.title)}
            </Text>
            <Text
              color="muted-foreground"
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
            >
              {t(step.description)}
            </Text>
          </YStack>
        </XStack>
      ))}
    </YStack>
  )
}

/** The bubble at the page's edge, right by the browser's button to tap first. */
function Pointer({
  at,
}: {
  readonly at: NonNullable<(typeof installPointerOf)[InstallWay]>
}) {
  const { t } = useTranslation()
  const up = at === "topRight"
  return (
    <View
      position="absolute"
      l={0}
      r={0}
      {...(up ? { t: 12 } : { b: 12 })}
      px={16}
      items={at === "bottomCenter" ? "center" : "flex-end"}
      pointerEvents="none"
      // The first step says the same.
      aria-hidden
    >
      <RNView style={isReduceMotionEnabled() ? null : cssLoops?.nudge}>
        <View bg="foreground" rounded={shape.control} px={16} py={10}>
          <Text
            color="background"
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            fontWeight={fontWeight.semibold}
          >
            {t("installGuide.pointer")}
          </Text>
        </View>
        <View
          position="absolute"
          w={14}
          h={14}
          rounded={3}
          rotate="45deg"
          bg="foreground"
          {...(up ? { t: -6 } : { b: -6 })}
          {...(at === "bottomCenter"
            ? { l: "50%" as const, ml: -7 }
            : { r: 14 })}
        />
      </RNView>
    </View>
  )
}

/** Where an account made in the browser's tab would stay behind. */
function AccountWarning({ title }: { readonly title: TranslationKey }) {
  const { t } = useTranslation()
  return (
    <Alert variant="warning" icon={Info}>
      <AlertTitle numberOfLines={2}>{t(title)}</AlertTitle>
      <AlertDescription>
        {t("installGuide.account.description")}
      </AlertDescription>
    </Alert>
  )
}

/** The title by the logo, in a row over the steps, which need the height. */
function Heading({
  title,
  description,
  overSteps = false,
}: {
  readonly title: TranslationKey
  readonly description: TranslationKey
  readonly overSteps?: boolean
}) {
  const { t } = useTranslation()
  const logoSize = overSteps ? 56 : 80
  const text = overSteps ? "left" : "center"
  return (
    <YStack gap={overSteps ? 12 : 8}>
      <View
        flexDirection={overSteps ? "row" : "column"}
        items="center"
        gap={overSteps ? 14 : 16}
      >
        <Image
          source={appIcon}
          style={{ width: logoSize, height: logoSize }}
          accessibilityIgnoresInvertColors
          aria-hidden
        />
        <Text
          shrink={1}
          fontSize={fontSize["2xl"]}
          lineHeight={fontSize["2xl"]}
          fontWeight={fontWeight.bold}
          text={text}
          role="heading"
          aria-level={1}
        >
          {t(title)}
        </Text>
      </View>
      <Text color="muted-foreground" text={text}>
        {t(description)}
      </Text>
    </YStack>
  )
}

function CopyLinkButton({ url }: { readonly url: string }) {
  const { t } = useTranslation()
  const copy = useCopyToClipboard()
  return (
    <Button
      size="lg"
      variant="secondary"
      iconStart={Copy}
      label={t("installGuide.copyLink")}
      onPress={() =>
        void copy(url, {
          copied: t("appError.copied"),
          failed: t("appError.copyFailed"),
        })
      }
    />
  )
}

/** What to do in this browser, its heading first. */
function WayContent({ way }: { readonly way: InstallWay }): ReactNode {
  const { language, t } = useTranslation()
  const installState = useSyncExternalStore(
    subscribeInstallState,
    getInstallState
  )
  const guide = `${window.location.host}/install?lang=${language}`

  // Before the ways: a Chrome that has just installed the app says so.
  if (installState === "installed") {
    return (
      <Heading
        title="installGuide.installed.title"
        description="installGuide.installed.description"
      />
    )
  }
  switch (way) {
    case "safariMenu":
    case "safariShare":
    case "safariTop":
    case "chromeTop":
    case "iosBrowser":
      return (
        <>
          <Heading
            title="installGuide.title"
            description="installGuide.intro"
            overSteps
          />
          <Steps steps={[shareSteps[way], ...addSteps]} />
          <AccountWarning title="installGuide.account.title" />
        </>
      )
    case "inApp":
      return (
        <>
          <Heading
            title="installGuide.inApp.title"
            description="installGuide.inApp.description"
          />
          <YStack gap={8}>
            <Button
              size="lg"
              iconStart={Compass}
              label={t("installGuide.inApp.open")}
              // Safari's own scheme, which most in-app browsers hand over;
              // the link to copy is for those that do nothing.
              onPress={() =>
                window.location.assign(`x-safari-https://${guide}`)
              }
            />
            <CopyLinkButton url={`https://${guide}`} />
          </YStack>
          <Text
            color="muted-foreground"
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            text="center"
          >
            {t("installGuide.inApp.help")}
          </Text>
        </>
      )
    case "dock":
      return (
        <>
          <Heading
            title="installGuide.dock.title"
            description="installGuide.dock.description"
          />
          <AccountWarning title="installGuide.dock.account.title" />
        </>
      )
    case "prompt":
      // Chrome asks only once it has checked the app, and not at all where
      // it is installed already; its own menu installs it meanwhile.
      return installState === "ready" ? (
        <>
          <Heading
            title="installGuide.prompt.title"
            description="installGuide.prompt.description"
          />
          <Button
            size="lg"
            iconStart={Download}
            label={t("installGuide.prompt.action")}
            onPress={() => void promptInstall()}
          />
        </>
      ) : (
        <Heading
          title="installGuide.prompt.title"
          description="installGuide.prompt.manual"
        />
      )
    case "android":
      return (
        <>
          <Heading
            title="installGuide.prompt.title"
            description="installGuide.android.description"
          />
          <Button
            size="lg"
            iconStart={Store}
            label={t("installGuide.android.action")}
            onPress={() => void Linking.openURL(googlePlayUrl)}
          />
        </>
      )
    case "unsupported":
      return (
        <>
          <Heading
            title="installGuide.prompt.title"
            description="installGuide.unsupported.description"
          />
          <CopyLinkButton url={`https://${guide}`} />
        </>
      )
  }
}

/**
 * The PWA's install guide (landing/0032), which the landing page opens before
 * onboarding: on iOS and in Safari on a Mac the installed app keeps storage
 * of its own, so an account set up in the browser's tab would stay there. It
 * shows the steps of the browser it runs in, and points at the button to tap
 * first where that button has one place.
 */
export function InstallPage({
  landingLanguage,
}: {
  readonly landingLanguage?: Language | undefined
}) {
  const { t } = useTranslation()
  const setLanguage = useSetLanguage()
  const [settings] = useEvoluQuery(settingsQuery).data
  const [way] = useState(() => installWayOf(navigator))
  const [installed] = useState(isInstalledApp)
  const pointer = installPointerOf[way]

  useEffect(() => {
    if (installed) showMenuRoot("/")
  }, [installed])

  // As onboarding does (landing/0003): a device whose account is set up keeps
  // its language, and the parameter is dropped once read.
  useEffect(() => {
    if (landingLanguage === undefined || settings !== undefined) return
    setLanguage(landingLanguage)
    router.setParams({ lang: undefined })
  }, [landingLanguage, settings, setLanguage])

  if (installed) return null
  return (
    <View flex={1}>
      <Screen>
        {/* Grows only: taller than the window, the content scrolls. */}
        <YStack grow={1} gap={16} w="100%" self="center" maxW={maxWidth.md}>
          {/* Out of the pointer's corner where it points up. */}
          {pointer === "topRight" ? (
            <FadeHeader startAddon={<LanguageSelect />} />
          ) : (
            <FadeHeader startAddon={null} endAddon={<LanguageSelect />} />
          )}
          <YStack
            grow={1}
            justify="center"
            gap={16}
            pb={pointer === null || pointer === "topRight" ? 0 : 56}
          >
            <WayContent way={way} />
            <Button
              variant="link"
              label={t("installGuide.continue")}
              onPress={() =>
                settings === undefined
                  ? router.push("/onboarding")
                  : showMenuRoot("/")
              }
            />
          </YStack>
        </YStack>
      </Screen>
      {pointer === null ? null : <Pointer at={pointer} />}
    </View>
  )
}
