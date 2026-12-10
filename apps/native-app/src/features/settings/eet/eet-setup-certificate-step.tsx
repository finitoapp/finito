import { brandName } from "@payky/app-shared/brand"
import { suggestEetCertificateLabel } from "@payky/core/modules/eet/eet-utils"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import Info from "lucide-react-native/icons/info"
import Monitor from "lucide-react-native/icons/monitor"
import Smartphone from "lucide-react-native/icons/smartphone"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { Text, YStack } from "tamagui"
import { Alert, AlertDescription } from "../../../components/ui/alert.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import { VerticalNav } from "../../../components/vertical-nav.tsx"
import { appBrand } from "../../../core/app-brand.ts"
import { useEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../../theme/tokens.ts"
import {
  CopyValue,
  PortalCard,
  PortalText,
  portalLabel,
  SetupHeading,
  StepList,
  strong,
} from "./eet-setup-parts.tsx"
import { type WizardNav, WizardScreen } from "./eet-setup-wizard.tsx"

/**
 * Step 4: create the cash register certificate in DIS+, then say where it
 * was downloaded. CA EET generates the key itself, so the certificate always
 * comes from the portal; it reaches the app from this device's downloads or,
 * from any other device, over an ephemeral encrypted session (eet/0016). The
 * choice names the device, not its kind: the app also runs as a PWA on a
 * computer and on card terminals.
 */
export function EetSetupCertificateStep({
  nav,
  onPhone,
  onComputer,
}: {
  readonly nav: WizardNav
  readonly onPhone: () => void
  readonly onComputer: () => void
}) {
  const { t } = useTranslation()
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const label = suggestEetCertificateLabel({
    appName: brandName(appBrand),
    businessName: legalEntity?.publicName ?? null,
  })
  const salesTab = portalLabel(t("settings.eet.portal.salesTab"))

  return (
    <WizardScreen nav={nav}>
      <SetupHeading
        title={t("settings.eet.setup.certificate.title")}
        description={t("settings.eet.setup.certificate.description")}
      />
      <PortalCard />
      <StepList
        steps={[
          {
            id: "new",
            content: (
              <PortalText
                text={t("settings.eet.setup.certificate.step1", {
                  tab: salesTab,
                  tile: portalLabel(t("settings.eet.portal.certificates")),
                  button: portalLabel(t("settings.eet.portal.newCertificate")),
                })}
              />
            ),
          },
          {
            id: "email",
            content: (
              <>
                <PortalText
                  text={t("settings.eet.setup.certificate.step2", {
                    field: strong(t("settings.eet.portal.email")),
                  })}
                />
                <Alert variant="warning" icon={TriangleAlert}>
                  <AlertDescription>
                    {t("settings.eet.setup.certificate.emailWarning")}
                  </AlertDescription>
                </Alert>
              </>
            ),
          },
          {
            id: "label",
            content: (
              <>
                <PortalText
                  text={t("settings.eet.setup.certificate.step3", {
                    field: strong(t("settings.eet.portal.certificateLabel")),
                  })}
                />
                <CopyValue value={label} />
              </>
            ),
          },
          {
            id: "create",
            content: (
              <PortalText
                text={t("settings.eet.setup.certificate.step4", {
                  create: portalLabel(
                    t("settings.eet.portal.createCertificate")
                  ),
                  download: portalLabel(t("settings.eet.portal.download")),
                })}
              />
            ),
          },
          {
            id: "finish",
            content: (
              <PortalText
                text={t("settings.eet.setup.certificate.step5", {
                  finish: portalLabel(t("settings.eet.portal.finish")),
                })}
              />
            ),
          },
        ]}
      />
      <Alert variant="info" icon={Info}>
        <AlertDescription>
          <PortalText
            size="xs"
            muted
            text={t("settings.eet.setup.certificate.later", {
              button: portalLabel(t("settings.eet.portal.later")),
            })}
          />
        </AlertDescription>
      </Alert>
      <VerticalNav
        title={t("settings.eet.setup.certificate.where")}
        testID="eet-setup-certificate-source"
        items={[
          {
            id: "phone",
            kind: "button",
            icon: <Icon icon={Smartphone} color="muted-foreground" />,
            label: (
              <SourceLabel
                title={t(
                  "settings.eet.setup.certificate.where.thisDevice.title"
                )}
                description={t(
                  "settings.eet.setup.certificate.where.thisDevice.description"
                )}
              />
            ),
            accessibilityLabel: t(
              "settings.eet.setup.certificate.where.thisDevice.title"
            ),
            onPress: onPhone,
          },
          {
            id: "computer",
            kind: "button",
            icon: <Icon icon={Monitor} color="muted-foreground" />,
            label: (
              <SourceLabel
                title={t(
                  "settings.eet.setup.certificate.where.otherDevice.title"
                )}
                description={t(
                  "settings.eet.setup.certificate.where.otherDevice.description"
                )}
              />
            ),
            accessibilityLabel: t(
              "settings.eet.setup.certificate.where.otherDevice.title"
            ),
            onPress: onComputer,
          },
        ]}
      />
    </WizardScreen>
  )
}

function SourceLabel({
  title,
  description,
}: {
  readonly title: string
  readonly description: string
}) {
  return (
    <YStack gap="1">
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={fontWeight.medium}
      >
        {title}
      </Text>
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        color="muted-foreground"
      >
        {description}
      </Text>
    </YStack>
  )
}
