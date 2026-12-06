import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { fetchPlaygroundCertificates } from "@payky/core/integrations/eet/playground-certificates-client"
import {
  enableEet,
  saveEetEstablishmentId,
  selectEetEnvironment,
  storeEetCertificate,
} from "@payky/core/modules/eet/eet-actions"
import {
  type EetEstablishmentId,
  EetEstablishmentIdSchema,
} from "@payky/core/modules/eet/eet-types"
import { looksLikeDisEstablishmentId } from "@payky/core/modules/eet/eet-utils"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import type { LucideIcon } from "lucide-react-native"
import Clock from "lucide-react-native/icons/clock"
import ExternalLink from "lucide-react-native/icons/external-link"
import FlaskConical from "lucide-react-native/icons/flask-conical"
import Info from "lucide-react-native/icons/info"
import KeyRound from "lucide-react-native/icons/key-round"
import MonitorSmartphone from "lucide-react-native/icons/monitor-smartphone"
import Stamp from "lucide-react-native/icons/stamp"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { useState } from "react"
import { Linking } from "react-native"
import { Text, View, XStack, YStack } from "tamagui"
import { Section } from "../../../components/section.tsx"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "../../../components/ui/alert.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import { Field, FieldError, FieldLabel } from "../../../components/ui/field.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import { Input } from "../../../components/ui/input.tsx"
import { apiUrl } from "../../../core/native-env.ts"
import { useEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { eetNativeCrypto } from "../../../platform/eet-crypto"
import { fontSize, fontWeight, shape } from "../../../theme/tokens.ts"
import { useEetSettings } from "../../shared/use-eet-settings.ts"
import {
  CopyValue,
  EET_GOV_START_URL,
  PortalCard,
  PortalText,
  portalLabel,
  SetupHeading,
  StepList,
  strong,
} from "./eet-setup-parts.tsx"
import {
  footerButtonProps,
  type WizardNav,
  WizardScreen,
} from "./eet-setup-wizard.tsx"

/**
 * The establishment number a trial runs under. The playground checks only
 * its format, and this one looks like DIS+'s (at least two digits, the last
 * 1 to 4), so the trial answers without warning 6.
 */
const TRIAL_ESTABLISHMENT_ID: EetEstablishmentId =
  EetEstablishmentIdSchema.decode("11")

/**
 * "Do I have to report?": who the law covers, with a link to the tax
 * administration rather than advice, what the setup takes, and the way to
 * try EET in the sandbox first.
 */
export function EetSetupIntroStep({
  nav,
  onStart,
}: {
  readonly nav: WizardNav
  readonly onStart: () => void
}) {
  const { t } = useTranslation()
  const trial = useEetTrial()

  return (
    <WizardScreen
      nav={nav}
      footer={
        <>
          <Button
            {...footerButtonProps}
            label={t("settings.eet.setup.intro.start")}
            disabled={trial.pending}
            onPress={onStart}
          />
          <Button
            {...footerButtonProps}
            variant="secondary"
            iconStart={FlaskConical}
            label={t("settings.eet.setup.intro.trial")}
            pending={trial.pending}
            onPress={() => void trial.start()}
          />
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
            text="center"
          >
            {t("settings.eet.setup.intro.trialNote")}
          </Text>
        </>
      }
    >
      <View
        w={64}
        h={64}
        rounded={shape.pill}
        bg="tile-primary-10"
        items="center"
        justify="center"
      >
        <Icon icon={Stamp} size={32} color="accent-text" />
      </View>
      <SetupHeading
        title={t("settings.eet.setup.intro.title")}
        description={
          <YStack gap={10} items="flex-start">
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
            >
              {t("settings.eet.setup.intro.scope")}
            </Text>
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
            >
              {t("settings.eet.setup.intro.eetOff")}
            </Text>
            <Button
              variant="link"
              size="sm"
              px={0}
              label={t("settings.eet.setup.intro.details")}
              iconEnd={ExternalLink}
              onPress={() => void Linking.openURL(EET_GOV_START_URL)}
            />
          </YStack>
        }
      />
      <Section title={t("settings.eet.setup.intro.needs")}>
        <Card>
          <CardContent>
            <YStack gap={16}>
              <NeedRow
                icon={KeyRound}
                title="settings.eet.setup.intro.login.title"
                description="settings.eet.setup.intro.login.description"
              />
              <NeedRow
                icon={Clock}
                title="settings.eet.setup.intro.time.title"
                description="settings.eet.setup.intro.time.description"
              />
              <NeedRow
                icon={MonitorSmartphone}
                title="settings.eet.setup.intro.device.title"
                description="settings.eet.setup.intro.device.description"
              />
            </YStack>
          </CardContent>
        </Card>
      </Section>
    </WizardScreen>
  )
}

function NeedRow({
  icon,
  title,
  description,
}: {
  readonly icon: LucideIcon
  readonly title: TranslationKey
  readonly description: TranslationKey
}) {
  const { t } = useTranslation()
  return (
    <XStack gap={12} items="flex-start">
      <Icon icon={icon} color="muted-foreground" />
      <YStack flex={1} gap={2}>
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.semibold}
        >
          {t(title)}
        </Text>
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          color="muted-foreground"
        >
          {t(description)}
        </Text>
      </YStack>
    </XStack>
  )
}

/**
 * EET in the sandbox in one tap (eet/0004): the first of the tax
 * administration's official test certificates, an establishment number that
 * looks like one, the playground, and reporting on. The settings then show
 * the sandbox's overview, from which the merchant goes live.
 */
function useEetTrial() {
  const runToast = useRunToast()
  const [pending, setPending] = useState(false)

  const start = async () => {
    setPending(true)
    await runToast(async (run) => {
      const certificates = await run(
        fetchPlaygroundCertificates(
          apiUrl("/api/eet/playground-certificates"),
          eetNativeCrypto
        )
      )
      const certificate = certificates.ok ? certificates.value[0] : undefined
      if (certificate === undefined) {
        return "settings.eet.setup.intro.trialFailed"
      }
      await run.ok(
        storeEetCertificate({ certificate, isTestCertificate: true })
      )
      await run.ok(saveEetEstablishmentId(TRIAL_ESTABLISHMENT_ID))
      await run.orThrow(selectEetEnvironment("playground"))
      const enabled = await run(enableEet())
      return enabled.ok ? undefined : "settings.eet.enabled.incomplete"
    })
    setPending(false)
  }

  return { pending, start }
}

/** Step 1: log in to DIS+, whose first activation can take two days. */
export function EetSetupLoginStep({
  nav,
  onNext,
}: {
  readonly nav: WizardNav
  readonly onNext: () => void
}) {
  const { t } = useTranslation()
  return (
    <WizardScreen
      nav={nav}
      footer={
        <Button
          {...footerButtonProps}
          label={t("settings.eet.setup.done")}
          onPress={onNext}
        />
      }
    >
      <SetupHeading
        title={t("settings.eet.setup.login.title")}
        description={t("settings.eet.setup.login.description")}
      />
      <PortalCard emphasized />
      <StepList
        steps={[
          {
            id: "method",
            content: <PortalText text={t("settings.eet.setup.login.step1")} />,
          },
          {
            id: "activate",
            content: (
              <PortalText
                text={t("settings.eet.setup.login.step2", {
                  button: portalLabel(t("settings.eet.portal.activate")),
                })}
              />
            ),
          },
        ]}
      />
      <Alert variant="info" icon={Clock}>
        <AlertDescription>
          {t("settings.eet.setup.login.wait")}
        </AlertDescription>
      </Alert>
    </WizardScreen>
  )
}

/** Step 2: turn EET on in DIS+, three confirmations. */
export function EetSetupActivateStep({
  nav,
  onNext,
}: {
  readonly nav: WizardNav
  readonly onNext: () => void
}) {
  const { t } = useTranslation()
  const activateEet = portalLabel(t("settings.eet.portal.activateEet"))
  return (
    <WizardScreen
      nav={nav}
      footer={
        <Button
          {...footerButtonProps}
          label={t("settings.eet.setup.done")}
          onPress={onNext}
        />
      }
    >
      <SetupHeading
        title={t("settings.eet.setup.activate.title")}
        description={t("settings.eet.setup.activate.description")}
      />
      <PortalCard />
      <StepList
        steps={[
          {
            id: "activate",
            content: (
              <PortalText
                text={t("settings.eet.setup.activate.step1", {
                  button: activateEet,
                })}
              />
            ),
          },
          {
            id: "confirm",
            content: (
              <PortalText
                text={t("settings.eet.setup.activate.step2", {
                  button: activateEet,
                })}
              />
            ),
          },
          {
            id: "understand",
            content: (
              <PortalText
                text={t("settings.eet.setup.activate.step3", {
                  button: portalLabel(t("settings.eet.portal.understand")),
                })}
              />
            ),
          },
        ]}
      />
      <Alert icon={Info}>
        <AlertTitle>
          {t("settings.eet.setup.activate.missing.title")}
        </AlertTitle>
        <AlertDescription>
          <PortalText
            muted
            size="xs"
            text={t("settings.eet.setup.activate.missing.description", {
              tab: portalLabel(t("settings.eet.portal.salesTab")),
            })}
          />
        </AlertDescription>
      </Alert>
    </WizardScreen>
  )
}

/**
 * Step 3: create the establishment in DIS+ and type the number it got. The
 * number is the first thing the wizard stores; one that does not look like
 * DIS+'s only warns (eet/0015).
 */
export function EetSetupUnitStep({
  nav,
  onNext,
}: {
  readonly nav: WizardNav
  readonly onNext: () => void
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const { settings, isTestCertificate } = useEetSettings()
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const businessName = legalEntity?.publicName ?? null
  // A trial's number is the sandbox's, not one from DIS+.
  const [value, setValue] = useState(
    isTestCertificate ? "" : (settings?.establishmentId ?? "")
  )
  const [submitted, setSubmitted] = useState(false)
  const [pending, setPending] = useState(false)
  const salesTab = portalLabel(t("settings.eet.portal.salesTab"))

  const parsed = EetEstablishmentIdSchema.safeParse(value.trim())
  const invalid = submitted && !parsed.success
  const unusual = parsed.success && !looksLikeDisEstablishmentId(parsed.data)

  const save = async () => {
    setSubmitted(true)
    if (!parsed.success) return
    setPending(true)
    const saved = await runToast(async (run) => {
      await run.ok(saveEetEstablishmentId(parsed.data))
    })
    setPending(false)
    if (saved) onNext()
  }

  return (
    <WizardScreen
      nav={nav}
      footer={
        <Button
          {...footerButtonProps}
          label={t("settings.eet.setup.unit.save")}
          pending={pending}
          onPress={() => void save()}
        />
      }
    >
      <SetupHeading
        title={t("settings.eet.setup.unit.title")}
        description={t("settings.eet.setup.unit.description")}
      />
      <PortalCard />
      <StepList
        steps={[
          {
            id: "new",
            content: (
              <PortalText
                text={t("settings.eet.setup.unit.step1", {
                  tab: salesTab,
                  button: portalLabel(t("settings.eet.portal.newUnit")),
                })}
              />
            ),
          },
          {
            id: "kind",
            content: (
              <>
                <PortalText text={t("settings.eet.setup.unit.step2")} />
                <PortalText
                  muted
                  text={`${strong(t("settings.eet.portal.fixedUnit"))} ${t("settings.eet.setup.unit.fixed")}`}
                />
                <PortalText
                  muted
                  text={`${strong(t("settings.eet.portal.mobileUnit"))} ${t("settings.eet.setup.unit.mobile")}`}
                />
              </>
            ),
          },
          {
            id: "activity",
            content: <PortalText text={t("settings.eet.setup.unit.step3")} />,
          },
          ...(businessName === null
            ? []
            : [
                {
                  id: "name",
                  content: (
                    <>
                      <PortalText text={t("settings.eet.setup.unit.step4")} />
                      <CopyValue value={businessName} />
                    </>
                  ),
                },
              ]),
          {
            id: "sales",
            content: (
              <PortalText
                text={t("settings.eet.setup.unit.step5", {
                  question: t("settings.eet.portal.salesQuestion"),
                  answer: strong(t("settings.eet.portal.answerYes")),
                })}
              />
            ),
          },
          {
            id: "address",
            content: (
              <PortalText
                text={t("settings.eet.setup.unit.step6", {
                  search: portalLabel(t("settings.eet.portal.searchRegister")),
                  select: portalLabel(t("settings.eet.portal.select")),
                  finish: portalLabel(t("settings.eet.portal.finishUnit")),
                })}
              />
            ),
          },
        ]}
      />
      <Card>
        <CardContent>
          <Field>
            <FieldLabel>{t("settings.eet.establishment.label")}</FieldLabel>
            <Input
              value={value}
              invalid={invalid}
              keyboardType="number-pad"
              inputMode="numeric"
              disabled={pending}
              onChangeText={setValue}
              onSubmitEditing={() => void save()}
            />
            {invalid ? (
              <FieldError>{t("settings.eet.establishment.invalid")}</FieldError>
            ) : unusual ? (
              <XStack gap={8} items="flex-start">
                <Icon icon={TriangleAlert} size={16} color="warning" />
                <Text
                  flex={1}
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                  color="warning"
                  role="alert"
                >
                  {t("settings.eet.setup.unit.warning")}
                </Text>
              </XStack>
            ) : (
              <PortalText
                muted
                size="xs"
                text={t("settings.eet.setup.unit.hint", { tab: salesTab })}
              />
            )}
          </Field>
        </CardContent>
      </Card>
    </WizardScreen>
  )
}
