import type { EetSetupStep } from "@payky/core/modules/eet/eet-types"
import { deriveEetCertificateExpiry } from "@payky/core/modules/eet/eet-utils"
import { type ReactNode, useEffect, useEffectEvent, useState } from "react"
import { BackHandler, Platform } from "react-native"
import { Text, View, XStack, YStack } from "tamagui"
import { FadeHeader, goBack } from "../../../components/fade-header.tsx"
import { Screen, screenPaddingX } from "../../../components/screen.tsx"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize, fontWeight, shape } from "../../../theme/tokens.ts"
import { useEetSettings } from "../../shared/use-eet-settings.ts"
import { EetCertificateFromComputer } from "./eet-certificate-from-computer.tsx"
import { EetCertificateFromPhone } from "./eet-certificate-from-phone.tsx"
import { EetSetupCertificateStep } from "./eet-setup-certificate-step.tsx"
import { EetSetupEnableStep } from "./eet-setup-enable-step.tsx"
import { EetSetupPolicyStep } from "./eet-setup-policy-step.tsx"
import {
  EetSetupActivateStep,
  EetSetupIntroStep,
  EetSetupLoginStep,
  EetSetupUnitStep,
} from "./eet-setup-portal-steps.tsx"

/**
 * The wizard's screens: the opening question, the three portal steps that
 * store nothing but the establishment number at their end, the certificate
 * (and where it comes from), which payments to report (settings/0012), and
 * the check that turns reporting on.
 */
export type EetWizardStep =
  | "intro"
  | "login"
  | "activate"
  | "unit"
  | "certificate"
  | "certificatePhone"
  | "certificateComputer"
  | "policy"
  | "enable"

/** The step counted in "Step n of 6"; the opening question has none. */
const progressOf = {
  intro: null,
  login: 1,
  activate: 2,
  unit: 3,
  certificate: 4,
  certificatePhone: 4,
  certificateComputer: 4,
  policy: 5,
  enable: 6,
} satisfies Record<EetWizardStep, number | null>

const STEP_COUNT = 6

const previousOf = {
  intro: null,
  login: "intro",
  activate: "login",
  unit: "activate",
  certificate: "unit",
  certificatePhone: "certificate",
  certificateComputer: "certificate",
  policy: "certificate",
  enable: "policy",
} satisfies Record<EetWizardStep, EetWizardStep | null>

/**
 * Where the wizard opens for what is stored (eet/0014). Its last stop opens
 * at the policy step, which nothing stored marks as done and which shows
 * the policy already chosen.
 */
export const wizardStepOf = {
  start: "intro",
  certificate: "certificate",
  enable: "policy",
} as const satisfies Record<EetSetupStep, EetWizardStep>

/**
 * EET setup as a guide through the tax administration's portal (eet/0014).
 * It keeps only which screen is open: what it stores is the establishment
 * number and the certificate, from which the settings page picks the screen
 * it opens at, so the merchant can leave for the days DIS+ takes to
 * activate and come back to the same place on any device.
 *
 * `onExit` is the way back to the overview when the wizard was opened from
 * it (to replace the certificate, to go live from the sandbox): going back
 * from the screen it opened at returns there instead of leaving the page.
 */
export function EetSetupWizard({
  initialStep,
  onExit,
  onEnabled,
}: {
  readonly initialStep: EetWizardStep
  readonly onExit?: () => void
  readonly onEnabled: () => void
}) {
  const [step, setStep] = useState<EetWizardStep>(initialStep)
  const eet = useEetSettings()
  const validTo = eet.settings?.validTo ?? null
  // A number fixed from the final check goes back to it when the merchant's
  // own certificate is already stored.
  const hasOwnCertificate =
    validTo !== null &&
    !eet.isTestCertificate &&
    deriveEetCertificateExpiry({
      validTo: new Date(validTo),
      now: new Date(),
    }) !== "expired"

  /** One screen back; `false` when the page itself should go back. */
  const back = (): boolean => {
    if (step === initialStep && onExit !== undefined) {
      onExit()
      return true
    }
    const previous = previousOf[step]
    if (previous === null) return false
    setStep(previous)
    return true
  }

  const onHardwareBack = useEffectEvent(back)
  // Android's back button walks the steps before it leaves the page. The web
  // export has no such button, and react-native-web's BackHandler only warns
  // that it is unsupported.
  useEffect(() => {
    if (Platform.OS === "web") return
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      onHardwareBack
    )
    return () => subscription.remove()
  }, [])

  const nav = {
    progress: progressOf[step],
    onBack: () => {
      if (!back()) goBack()
    },
  }

  switch (step) {
    case "intro":
      return <EetSetupIntroStep nav={nav} onStart={() => setStep("login")} />
    case "login":
      return <EetSetupLoginStep nav={nav} onNext={() => setStep("activate")} />
    case "activate":
      return <EetSetupActivateStep nav={nav} onNext={() => setStep("unit")} />
    case "unit":
      return (
        <EetSetupUnitStep
          nav={nav}
          onNext={() => setStep(hasOwnCertificate ? "policy" : "certificate")}
        />
      )
    case "certificate":
      return (
        <EetSetupCertificateStep
          nav={nav}
          onPhone={() => setStep("certificatePhone")}
          onComputer={() => setStep("certificateComputer")}
        />
      )
    case "certificatePhone":
      return (
        <EetCertificateFromPhone nav={nav} onStored={() => setStep("policy")} />
      )
    case "certificateComputer":
      return (
        <EetCertificateFromComputer
          nav={nav}
          onStored={() => setStep("policy")}
        />
      )
    case "policy":
      return <EetSetupPolicyStep nav={nav} onNext={() => setStep("enable")} />
    case "enable":
      return (
        <EetSetupEnableStep
          nav={nav}
          onFixUnit={() => setStep("unit")}
          onFixCertificate={() => setStep("certificate")}
          onEnabled={onEnabled}
        />
      )
  }
}

/** What every step screen gets from the wizard for its header. */
export interface WizardNav {
  readonly progress: number | null
  readonly onBack: () => void
}

/**
 * A step's screen: the header whose back button walks the steps, the
 * progress through the six steps, the content, and its actions pinned
 * under the scrolling content.
 */
export function WizardScreen({
  nav,
  footer,
  children,
}: {
  readonly nav: WizardNav
  readonly footer?: ReactNode
  readonly children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <Screen
      footer={
        footer === undefined ? undefined : (
          <YStack px={screenPaddingX} pt={12} pb={16} gap={10}>
            {footer}
          </YStack>
        )
      }
    >
      <FadeHeader
        title={t("settings.eet.title")}
        customStartAddonOnClick={nav.onBack}
      />
      {nav.progress === null ? null : <SetupProgress step={nav.progress} />}
      {children}
    </Screen>
  )
}

function SetupProgress({ step }: { readonly step: number }) {
  const { t } = useTranslation()
  const label = t("settings.eet.setup.progress", {
    step: String(step),
    count: String(STEP_COUNT),
  })
  return (
    <YStack gap={8} aria-label={label}>
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        fontWeight={fontWeight.semibold}
        color="muted-foreground"
      >
        {label}
      </Text>
      <XStack gap={6} importantForAccessibility="no-hide-descendants">
        {Array.from({ length: STEP_COUNT }, (_, index) => index + 1).map(
          (segment) => (
            <View
              key={segment}
              flex={1}
              h={4}
              rounded={shape.pill}
              bg={segment <= step ? "primary" : "track"}
            />
          )
        )}
      </XStack>
    </YStack>
  )
}

/** A primary action that fills the footer's width. */
export const footerButtonProps = { size: "lg", w: "100%" } as const
