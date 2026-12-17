import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { Redirect, router, useLocalSearchParams } from "expo-router"
import FlaskConical from "lucide-react-native/icons/flask-conical"
import ScanLine from "lucide-react-native/icons/scan-line"
import type { ReactNode } from "react"
import { Text } from "tamagui"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { Button } from "../../../components/ui/button.tsx"
import {
  VerticalNav,
  type VerticalNavItem,
} from "../../../components/vertical-nav.tsx"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize } from "../../../theme/tokens.ts"
import { backToEetSettings } from "./eet-certificate-page.tsx"
import {
  EetActivateGuide,
  EetCertificateGuide,
  EetLoginGuide,
  EetScopeGuide,
  EetTransferGuide,
  EetUnitGuide,
  PortalText,
  portalLabel,
  StepNumber,
} from "./eet-help-guides.tsx"
import { useEetTrial } from "./use-eet-trial.ts"

/** The EET help's articles: the three steps to start with, then the rest. */
const startArticles = ["login", "unit", "certificate"] as const
const moreArticles = ["otherDevice", "trial", "mustReport"] as const

export type EetHelpArticle =
  | (typeof startArticles)[number]
  | (typeof moreArticles)[number]

const articleTitleKeys = {
  login: "settings.eet.help.login.title",
  unit: "settings.eet.help.unit.title",
  certificate: "settings.eet.help.certificate.title",
  otherDevice: "settings.eet.help.otherDevice.title",
  trial: "settings.eet.help.trial.title",
  mustReport: "settings.eet.setup.intro.title",
} satisfies Record<EetHelpArticle, TranslationKey>

const isArticle = (value: unknown): value is EetHelpArticle =>
  typeof value === "string" && Object.hasOwn(articleTitleKeys, value)

/** Where an article is, for a link to it from the EET screens. */
export const eetHelpHref = (article: EetHelpArticle) =>
  ({
    pathname: "/settings/eet/help/[article]",
    params: { article },
  }) as const

/**
 * `/settings/eet/help`: how to get the establishment number and the
 * certificate on the tax administration's portal, numbered as the order to
 * take them in, and the rest under it. Each topic opens an article of its
 * own (`EetHelpArticlePage`).
 */
export function EetHelpPage() {
  const { t } = useTranslation()
  const item = (article: EetHelpArticle, number?: number): VerticalNavItem => ({
    kind: "link",
    id: article,
    href: eetHelpHref(article),
    label: t(articleTitleKeys[article]),
    icon: number === undefined ? undefined : <StepNumber number={number} />,
  })

  return (
    <Screen>
      <FadeHeader title={t("settings.eet.help.title")} />
      <VerticalNav
        title={t("settings.eet.help.start")}
        items={startArticles.map((article, index) => item(article, index + 1))}
      />
      <VerticalNav
        title={t("settings.eet.help.more")}
        items={moreArticles.map((article) => item(article))}
      />
    </Screen>
  )
}

/**
 * `/settings/eet/help/[article]`: one topic of the EET help, the guidance
 * through the portal that `eet-help-guides.tsx` draws. An unknown topic
 * opens the help's index.
 */
export function EetHelpArticlePage() {
  const { t } = useTranslation()
  const { article } = useLocalSearchParams<{ article: string }>()
  if (!isArticle(article)) return <Redirect href="/settings/eet/help" />

  return (
    <Screen>
      <FadeHeader title={t(articleTitleKeys[article])} />
      {articleBodies[article]}
    </Screen>
  )
}

function Lead({ children }: { readonly children: string }) {
  return (
    <Text
      fontSize={fontSize.sm}
      lineHeight={fontSize.sm}
      color="muted-foreground"
    >
      {children}
    </Text>
  )
}

function LoginArticle() {
  const { t } = useTranslation()
  return (
    <>
      <Lead>{t("settings.eet.setup.login.description")}</Lead>
      <EetLoginGuide />
      <Section title={t("settings.eet.setup.activate.title")}>
        <Lead>{t("settings.eet.setup.activate.description")}</Lead>
        <EetActivateGuide portal={false} />
      </Section>
    </>
  )
}

function UnitArticle() {
  const { t } = useTranslation()
  return (
    <>
      <Lead>{t("settings.eet.setup.unit.description")}</Lead>
      <EetUnitGuide />
      <PortalText
        muted
        text={t("settings.eet.setup.unit.hint", {
          tab: portalLabel(t("settings.eet.portal.salesTab")),
        })}
      />
    </>
  )
}

/**
 * Ends in the way on: the certificate's screen, where the merchant chose to
 * create one first, so the stack goes back to it rather than stacking it
 * twice.
 */
function CertificateArticle() {
  const { t } = useTranslation()
  return (
    <>
      <Lead>{t("settings.eet.setup.certificate.description")}</Lead>
      <EetCertificateGuide />
      <Button
        label={t("settings.eet.help.certificate.continue")}
        onPress={() => router.dismissTo("/settings/eet/certificate")}
      />
    </>
  )
}

function OtherDeviceArticle() {
  const { t } = useTranslation()
  return (
    <>
      <EetTransferGuide />
      <Button
        iconStart={ScanLine}
        label={t("settings.eet.transfer.scan")}
        onPress={() => router.push("/settings/eet/certificate/other-device")}
      />
    </>
  )
}

/** The sandbox with an official test certificate (eet/0004), in one tap. */
function TrialArticle() {
  const { t } = useTranslation()
  const trial = useEetTrial()
  const start = async () => {
    if (await trial.start()) backToEetSettings()
  }
  return (
    <>
      <Lead>{t("settings.eet.help.trial.description")}</Lead>
      <Lead>{t("settings.eet.setup.intro.trialNote")}</Lead>
      {trial.available ? (
        <Button
          variant="secondary"
          iconStart={FlaskConical}
          label={t("settings.eet.setup.intro.trial")}
          pending={trial.pending}
          onPress={() => void start()}
        />
      ) : null}
    </>
  )
}

const articleBodies = {
  login: <LoginArticle />,
  unit: <UnitArticle />,
  certificate: <CertificateArticle />,
  otherDevice: <OtherDeviceArticle />,
  trial: <TrialArticle />,
  mustReport: <EetScopeGuide />,
} satisfies Record<EetHelpArticle, ReactNode>
