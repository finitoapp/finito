import type { EetCertificateFile } from "@payky/core/integrations/eet/eet-certificate"
import Copy from "lucide-react-native/icons/copy"
import ExternalLink from "lucide-react-native/icons/external-link"
import Landmark from "lucide-react-native/icons/landmark"
import ShieldCheck from "lucide-react-native/icons/shield-check"
import type { ReactNode } from "react"
import { Linking } from "react-native"
import { Text, View, XStack, YStack } from "tamagui"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import { useCopyToClipboard } from "../../../hooks/use-copy-to-clipboard.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import {
  control,
  edge,
  fontSize,
  fontWeight,
  shape,
} from "../../../theme/tokens.ts"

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

/** A step screen's heading: its title and what it is for. */
export function SetupHeading({
  title,
  description,
}: {
  readonly title: string
  readonly description?: ReactNode
}) {
  return (
    <YStack gap={8}>
      <Text
        fontSize={fontSize.base}
        lineHeight={fontSize.base}
        fontWeight={fontWeight.semibold}
        role="heading"
        aria-level={1}
      >
        {title}
      </Text>
      {description === undefined ? null : typeof description === "string" ? (
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          color="muted-foreground"
        >
          {description}
        </Text>
      ) : (
        description
      )}
    </YStack>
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
                  {index + 1}
                </Text>
              </View>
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

/**
 * What a certificate just read says about itself: the merchant checks the
 * tax ID, the one field that tells a wrong download apart.
 */
export function CertificateSummary({
  certificate,
}: {
  readonly certificate: Pick<
    EetCertificateFile,
    "eic" | "validTo" | "description"
  >
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const rows: ReadonlyArray<readonly [string, string]> = [
    [t("settings.eet.setup.result.eic"), certificate.eic],
    [
      t("settings.eet.setup.result.validTo"),
      new Intl.DateTimeFormat(locale).format(certificate.validTo),
    ],
    ...(certificate.description === null
      ? []
      : [
          [
            t("settings.eet.setup.result.label"),
            certificate.description,
          ] as const,
        ]),
  ]

  return (
    <YStack
      gap={12}
      p={16}
      rounded={shape.card}
      bg="success-10"
      {...edge("block")}
      testID="eet-setup-certificate-summary"
    >
      <XStack items="center" gap={10}>
        <Icon icon={ShieldCheck} color="success" />
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.semibold}
        >
          {t("settings.eet.setup.result.title")}
        </Text>
      </XStack>
      <YStack gap={8}>
        {rows.map(([label, value]) => (
          <XStack key={label} justify="space-between" gap={12}>
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
            >
              {label}
            </Text>
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              fontWeight={fontWeight.semibold}
              shrink={1}
              text="right"
              testID={
                label === t("settings.eet.setup.result.eic")
                  ? "eet-certificate-eic"
                  : undefined
              }
            >
              {value}
            </Text>
          </XStack>
        ))}
      </YStack>
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        color="muted-foreground"
      >
        {t("settings.eet.setup.result.check")}
      </Text>
    </YStack>
  )
}
