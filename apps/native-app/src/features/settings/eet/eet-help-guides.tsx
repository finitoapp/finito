import { brandName } from "@payky/app-shared/brand"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { suggestEetCertificateLabel } from "@payky/core/modules/eet/eet-utils"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import type { LucideIcon } from "lucide-react-native"
import Clock from "lucide-react-native/icons/clock"
import Copy from "lucide-react-native/icons/copy"
import ExternalLink from "lucide-react-native/icons/external-link"
import Info from "lucide-react-native/icons/info"
import KeyRound from "lucide-react-native/icons/key-round"
import Landmark from "lucide-react-native/icons/landmark"
import Lock from "lucide-react-native/icons/lock"
import Monitor from "lucide-react-native/icons/monitor"
import MonitorSmartphone from "lucide-react-native/icons/monitor-smartphone"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import type { ReactNode } from "react"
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
import { Icon } from "../../../components/ui/icon.tsx"
import { appBrand } from "../../../core/app-brand.ts"
import { useCopyToClipboard } from "../../../hooks/use-copy-to-clipboard.ts"
import { useEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import {
  control,
  edge,
  fontSize,
  fontWeight,
  shape,
} from "../../../theme/tokens.ts"

/*
 * The guidance through the tax administration's portal MOJE daně: the parts
 * a click path is drawn from and the guides themselves, which the EET help's
 * articles (`eet-help-page.tsx`) show and the setup wizard's steps still
 * share.
 */

/** Where the merchant logs in to DIS+, as CA EET's own guide links it. */
export const MOJE_DANE_LOGIN_URL =
  "https://mojedane.gov.cz/pmd/home/prihlaseni-do-dis"

/** The tax administration's EET pages: who reports and EET OFF. */
export const EET_GOV_START_URL =
  "https://eet.gov.cz/cs/zacinam-s-eet/jak-zacit-evidovat"

/*
 * A step names the portal's buttons and fields verbatim, so the merchant can
 * look for them: its translation takes them as placeholders, each wrapped by
 * `portalLabel` or `strong`, and `PortalText` draws the marked parts.
 */
const labelStart = "\u0001"
const strongStart = "\u0003"
const markEnd = "\u0002"

/** A portal button's label, drawn as a chip inside a step's text. */
export const portalLabel = (text: string): string =>
  `${labelStart}${text}${markEnd}`

/** A portal field's name or an answer, drawn bold inside a step's text. */
export const strong = (text: string): string =>
  `${strongStart}${text}${markEnd}`

interface Segment {
  readonly kind: "plain" | "label" | "strong"
  readonly text: string
}

const parseSegments = (text: string): ReadonlyArray<Segment> =>
  text.split(markEnd).flatMap((part): ReadonlyArray<Segment> => {
    const labelAt = part.indexOf(labelStart)
    const strongAt = part.indexOf(strongStart)
    const markAt = labelAt === -1 ? strongAt : labelAt
    if (markAt === -1) return part === "" ? [] : [{ kind: "plain", text: part }]
    const before = part.slice(0, markAt)
    return [
      ...(before === "" ? [] : [{ kind: "plain" as const, text: before }]),
      {
        kind: markAt === labelAt ? "label" : "strong",
        text: part.slice(markAt + 1),
      },
    ]
  })

/** A chip is a size below its text, as the portal's small caps buttons. */
const chipSize = { base: "sm", sm: "xs", xs: "xs" } as const

/** A step's text with the portal's labels marked by `portalLabel`/`strong`. */
export function PortalText({
  text,
  muted = false,
  size = "sm",
}: {
  readonly text: string
  readonly muted?: boolean
  /** The surrounding text's size: an alert's description is `xs`. */
  readonly size?: "base" | "sm" | "xs"
}) {
  return (
    <Text
      fontSize={fontSize[size]}
      lineHeight={fontSize[size]}
      color={muted ? "muted-foreground" : "color"}
      shrink={1}
    >
      {parseSegments(text).map((segment, index) =>
        segment.kind === "plain" ? (
          segment.text
        ) : (
          <Text
            // Segments never move, so their order is their identity.
            // biome-ignore lint/suspicious/noArrayIndexKey: a static split
            key={index}
            fontWeight={fontWeight.bold}
            color="color"
            bg={segment.kind === "label" ? "surface-raised" : undefined}
            fontSize={
              segment.kind === "label" ? fontSize[chipSize[size]] : undefined
            }
            letterSpacing={segment.kind === "label" ? 0.3 : undefined}
          >
            {/* No-break pads stay with the label's words: a plain space wraps
                alone and leaves a sliver of the chip at the line's end. */}
            {segment.kind === "label"
              ? `\u00A0${segment.text}\u00A0`
              : segment.text}
          </Text>
        )
      )}
    </Text>
  )
}

/** The portal's row: its name and host, and a button that opens it. */
export function PortalCard({
  emphasized = false,
}: {
  /** The step's main action: the button takes the primary fill. */
  readonly emphasized?: boolean
}) {
  const { t } = useTranslation()
  return (
    <Card>
      <CardContent>
        <XStack items="center" gap={12}>
          <View
            w={40}
            h={40}
            rounded={shape.pill}
            bg="tile-primary-10"
            items="center"
            justify="center"
          >
            <Icon icon={Landmark} color="accent-text" />
          </View>
          <YStack flex={1} gap={2}>
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              fontWeight={fontWeight.semibold}
            >
              {t("settings.eet.setup.portal.name")}
            </Text>
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
            >
              {t("settings.eet.setup.portal.host")}
            </Text>
          </YStack>
          <Button
            size="sm"
            variant={emphasized ? "default" : "secondary"}
            label={t("settings.eet.setup.portal.open")}
            iconEnd={ExternalLink}
            onPress={() => void Linking.openURL(MOJE_DANE_LOGIN_URL)}
          />
        </XStack>
      </CardContent>
    </Card>
  )
}

/** One step of a click path, with an id that names it in the list. */
export interface PortalStep {
  readonly id: string
  readonly content: ReactNode
}

/** A numbered click path on the portal. */
export function StepList({
  steps,
}: {
  readonly steps: ReadonlyArray<PortalStep>
}) {
  return (
    <Card>
      <CardContent>
        <YStack gap={16}>
          {steps.map((step, index) => (
            <XStack key={step.id} gap={12}>
              <StepNumber number={index + 1} />
              <YStack flex={1} gap={8}>
                {step.content}
              </YStack>
            </XStack>
          ))}
        </YStack>
      </CardContent>
    </Card>
  )
}

/** A step's number in a round chip: a click path's, a help topic's. */
export function StepNumber({ number }: { readonly number: number }) {
  return (
    <View
      w={24}
      h={24}
      rounded={shape.pill}
      bg="surface-raised"
      {...edge("control")}
      items="center"
      justify="center"
    >
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        fontWeight={fontWeight.bold}
      >
        {number}
      </Text>
    </View>
  )
}

/** A value the merchant pastes into the portal, with its copy button. */
export function CopyValue({ value }: { readonly value: string }) {
  const { t } = useTranslation()
  const copy = useCopyToClipboard()
  return (
    <XStack
      items="center"
      gap={8}
      minH={control.md}
      pl={12}
      pr={6}
      rounded={shape.control}
      bg="input-bg"
      {...edge("control")}
    >
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        flex={1}
        numberOfLines={1}
        select="text"
      >
        {value}
      </Text>
      <Button
        size="sm"
        variant="secondary"
        iconStart={Copy}
        label={t("settings.eet.setup.copy")}
        onPress={() =>
          void copy(value, {
            copied: t("settings.eet.setup.copied"),
            failed: t("settings.eet.setup.copyFailed"),
          })
        }
      />
    </XStack>
  )
}

/** `finito.fit/eet`: the landing page that sends the certificate (eet/0016). */
export const certificatePageAddress = `${new URL(appBrand.websiteUrl).host}/eet`

/** Logging in to DIS+, whose first activation can take two days. */
export function EetLoginGuide() {
  const { t } = useTranslation()
  return (
    <>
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
    </>
  )
}

/** Turning EET on in DIS+, three confirmations. */
export function EetActivateGuide({
  portal = true,
}: {
  /** The portal's row, left out under a guide that already shows it. */
  readonly portal?: boolean
}) {
  const { t } = useTranslation()
  const activateEet = portalLabel(t("settings.eet.portal.activateEet"))
  return (
    <>
      {portal ? <PortalCard /> : null}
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
    </>
  )
}

/** Creating the establishment in DIS+, whose number the merchant copies. */
export function EetUnitGuide() {
  const { t } = useTranslation()
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const businessName = legalEntity?.publicName ?? null
  const salesTab = portalLabel(t("settings.eet.portal.salesTab"))
  return (
    <>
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
    </>
  )
}

/**
 * Creating the cash register certificate in DIS+. CA EET generates the key
 * itself, so the certificate always comes from the portal. The label to
 * paste is the one `suggestEetCertificateLabel` makes of the business.
 */
export function EetCertificateGuide() {
  const { t } = useTranslation()
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const label = suggestEetCertificateLabel({
    appName: brandName(appBrand),
    businessName: legalEntity?.publicName ?? null,
  })
  const salesTab = portalLabel(t("settings.eet.portal.salesTab"))

  return (
    <>
      <PortalCard />
      <StepList
        steps={[
          {
            id: "new",
            content: (
              <>
                <PortalText
                  text={t("settings.eet.setup.certificate.step1", {
                    tab: salesTab,
                    tile: portalLabel(t("settings.eet.portal.certificates")),
                    button: portalLabel(
                      t("settings.eet.portal.newCertificate")
                    ),
                  })}
                />
                <PortalText
                  muted
                  text={t("settings.eet.help.certificate.missingTab", {
                    button: portalLabel(t("settings.eet.portal.activateEet")),
                  })}
                />
              </>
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
    </>
  )
}

/**
 * Sending a certificate downloaded on another device (eet/0016): the page
 * at `certificatePageAddress`, the steps there and that only the phone
 * gets the certificate.
 */
export function EetTransferGuide() {
  const { t } = useTranslation()
  return (
    <>
      <Text fontSize={fontSize.sm} lineHeight={fontSize.sm}>
        {t("settings.eet.setup.computer.description")}
      </Text>
      <XStack
        items="center"
        justify="center"
        gap={12}
        px={16}
        py={20}
        rounded={shape.card}
        bg="tile-primary-10"
      >
        <Icon icon={Monitor} size={24} color="accent-text" />
        <Text
          fontSize={fontSize["2xl"]}
          lineHeight={fontSize["2xl"]}
          fontWeight={fontWeight.bold}
          color="accent-text"
          select="text"
        >
          {certificatePageAddress}
        </Text>
      </XStack>
      <StepList
        steps={(
          [
            "settings.eet.setup.computer.step1",
            "settings.eet.setup.computer.step2",
            "settings.eet.setup.computer.step3",
          ] as const
        ).map((key) => ({
          id: key,
          content: (
            <Text fontSize={fontSize.sm} lineHeight={fontSize.sm}>
              {t(key)}
            </Text>
          ),
        }))}
      />
      <Alert icon={Lock}>
        <AlertDescription>
          {t("settings.eet.setup.computer.secure")}
        </AlertDescription>
      </Alert>
    </>
  )
}

/**
 * "Do I have to report?": who the law covers, with a link to the tax
 * administration rather than advice, and what the setup takes.
 */
export function EetScopeGuide() {
  const { t } = useTranslation()
  return (
    <>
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
    </>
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
