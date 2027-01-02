import { formatDate } from "@payky/app-shared/format-date"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type {
  EetOverviewStatus,
  EetVerificationFix,
} from "@payky/core/modules/eet/eet-types"
import type { TimestampMs } from "@payky/core/modules/shared/schema"
import { router } from "expo-router"
import type { LucideIcon } from "lucide-react-native"
import CircleCheck from "lucide-react-native/icons/circle-check"
import CircleDashed from "lucide-react-native/icons/circle-dashed"
import CircleX from "lucide-react-native/icons/circle-x"
import Clock from "lucide-react-native/icons/clock"
import CloudOff from "lucide-react-native/icons/cloud-off"
import FlaskConical from "lucide-react-native/icons/flask-conical"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import type { ReactNode } from "react"
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "../../../components/ui/alert.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"

export const certificateHref = "/settings/eet/certificate"

/** Which payments EET does not get by themselves, already translated. */
export interface EetLeftOut {
  readonly text: string
  readonly href: "/settings/eet/advanced" | "/settings/receipts"
}

const verificationTitleKeys = {
  certificate: "settings.eet.status.verification.certificate.title",
  unit: "settings.eet.status.verification.unit.title",
  clock: "settings.eet.status.verification.clock.title",
  other: "settings.eet.status.verification.title",
} satisfies Record<EetVerificationFix, TranslationKey>

/** What a failed verification says, for the fixes EET names a reason for. */
const verificationFixKeys = {
  certificate: "settings.eet.setup.enable.verify.warning.eic",
  unit: "settings.eet.setup.enable.verify.warning.unit",
  clock: "settings.eet.setup.enable.verify.warning.clock",
} satisfies Record<Exclude<EetVerificationFix, "other">, TranslationKey>

/**
 * The one status block (eet/0028), at the head of the page's first card
 * (eet/0034), with its one action at most: a new certificate, the number to
 * fix (focused in its row), the connection test run again where nothing in
 * the app fixes it, or the way out of the sandbox (`onGoLive`, none in a
 * build without production). A calm state says that all is ready and an
 * unset one what is missing, with no action.
 */
export function EetStatusBlock({
  status,
  missing,
  leftOut,
  startsAt,
  verified,
  onFixUnit,
  onVerifyAgain,
  onGoLive,
}: {
  readonly status: EetOverviewStatus
  /** Already translated: what the setup still lacks. */
  readonly missing: string
  /** The payments the policies leave out of EET, and where to change it. */
  readonly leftOut: EetLeftOut | null
  /** When production opens, while reporting there waits for it (eet/0018). */
  readonly startsAt: TimestampMs | null
  /** EET accepted a verification of what is stored now. */
  readonly verified: boolean
  readonly onFixUnit: () => void
  readonly onVerifyAgain: () => void
  readonly onGoLive: (() => void) | null
}): ReactNode {
  const { t } = useTranslation()
  const locale = useLocale()
  const toCertificate = () => router.push(certificateHref)
  const verifyAgain = {
    label: t("settings.eet.status.verifyAgain"),
    onPress: onVerifyAgain,
  }
  const verificationActions = {
    certificate: {
      label: t("settings.eet.status.otherCertificate"),
      onPress: toCertificate,
    },
    unit: {
      label: t("settings.eet.setup.enable.verify.fixUnit"),
      onPress: onFixUnit,
    },
    clock: verifyAgain,
    other: verifyAgain,
  } satisfies Record<EetVerificationFix, StatusAction>

  switch (status.type) {
    case "none":
      return (
        <StatusAlert
          variant="default"
          icon={CircleDashed}
          title={t("settings.eet.status.none.title")}
          description={t("settings.eet.status.none.description", { missing })}
        />
      )
    case "expired":
      return (
        <StatusAlert
          variant="destructive"
          icon={CircleX}
          title={t("settings.eet.status.expired.title")}
          description={t("settings.eet.status.expired.description", {
            date: formatDate(new Date(status.validTo), locale),
          })}
          action={{
            label: t("settings.eet.status.newCertificate"),
            onPress: toCertificate,
          }}
        />
      )
    case "unconfirmed":
      return (
        <StatusAlert
          variant="warning"
          icon={Clock}
          title={t("settings.eet.status.unconfirmed.title", {
            count: status.count,
          })}
          description={t("settings.eet.status.unconfirmed.description")}
          action={{
            label: t("settings.eet.reports.show"),
            onPress: () =>
              router.push({
                pathname: "/settings/eet/sales",
                params: { filter: "waiting" },
              }),
          }}
        />
      )
    case "documentsOff":
      return (
        <StatusAlert
          variant="warning"
          icon={TriangleAlert}
          title={t("settings.eetPolicy.documentsOff.title")}
          description={t("settings.eetPolicy.documentsOff.description")}
          action={{
            label: t("settings.receipts.off.switchOn"),
            onPress: () => router.push("/settings/receipts"),
          }}
        />
      )
    case "nothingReported":
      return (
        <StatusAlert
          variant="warning"
          icon={TriangleAlert}
          title={t("settings.eet.partial.none")}
          description={leftOut?.text ?? ""}
          {...(leftOut === null
            ? {}
            : {
                action: {
                  label: t("settings.eet.partial.change"),
                  onPress: () => router.push(leftOut.href),
                },
              })}
        />
      )
    case "unanswered":
      return (
        <StatusAlert
          variant="warning"
          icon={CloudOff}
          title={t("settings.eet.status.unanswered.title")}
          // Production resets every connection before it opens (eet/0018).
          description={
            startsAt === null
              ? t(
                  status.enabled
                    ? "settings.eet.status.unanswered.description"
                    : "settings.eet.status.unanswered.off"
                )
              : t("settings.eet.productionStart.pending", {
                  date: formatDate(new Date(startsAt), locale),
                })
          }
        />
      )
    case "verificationFailed":
      return (
        <StatusAlert
          variant="warning"
          icon={TriangleAlert}
          title={t(verificationTitleKeys[status.fix])}
          description={
            status.fix !== "other"
              ? t(verificationFixKeys[status.fix])
              : status.code === null
                ? t("settings.eet.setup.enable.verify.failed", {
                    message: status.message ?? "",
                  })
                : t("settings.eet.setup.enable.verify.warning.other", {
                    message: status.message ?? "",
                    code: String(status.code),
                  })
          }
          action={verificationActions[status.fix]}
        />
      )
    case "sandbox":
      return (
        <StatusAlert
          variant="info"
          icon={FlaskConical}
          title={t("settings.eet.overview.sandbox.title")}
          description={t("settings.eet.overview.sandbox.description")}
          {...(onGoLive === null
            ? {}
            : {
                action: {
                  label: t("settings.eet.overview.sandbox.goLive"),
                  onPress: onGoLive,
                },
              })}
        />
      )
    case "reporting":
      return (
        <StatusAlert
          variant="success"
          icon={CircleCheck}
          title={t(
            startsAt === null && verified
              ? "settings.eet.status.reporting.title"
              : "settings.eet.status.scheduled.title"
          )}
          description={
            startsAt === null
              ? t("settings.eet.status.reporting.description")
              : t("settings.eet.status.reporting.startsOn", {
                  date: formatDate(new Date(startsAt), locale),
                })
          }
        />
      )
    case "ready":
      return (
        <StatusAlert
          variant="info"
          icon={CircleCheck}
          title={t("settings.eet.status.ready.title")}
          description={t("settings.eet.status.ready.description")}
        />
      )
    case "expiresSoon":
      return (
        <StatusAlert
          variant="warning"
          icon={TriangleAlert}
          title={t("settings.eet.certificate.expiresSoon.title")}
          description={t("settings.eet.certificate.expiresSoon.description")}
          action={{
            label: t("settings.eet.overview.replaceCertificate"),
            onPress: toCertificate,
          }}
        />
      )
  }
}

interface StatusAction {
  readonly label: string
  readonly onPress: () => void
}

function StatusAlert({
  variant,
  icon,
  title,
  description,
  action,
}: {
  readonly variant: "default" | "destructive" | "warning" | "info" | "success"
  readonly icon: LucideIcon
  readonly title: string
  readonly description: string
  readonly action?: StatusAction
}) {
  return (
    <Alert flush variant={variant} icon={icon}>
      <AlertTitle numberOfLines={2}>{title}</AlertTitle>
      <AlertDescription>{description}</AlertDescription>
      {action === undefined ? null : (
        <AlertAction>
          <Button size="sm" label={action.label} onPress={action.onPress} />
        </AlertAction>
      )}
    </Alert>
  )
}
