import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { nextMidnight, useNow } from "@payky/app-shared/use-now"
import { sendEetTestMessage } from "@payky/core/modules/eet/eet-actions"
import type { EetLoggedSubmission } from "@payky/core/modules/eet/eet-attempt-actions"
import type { EetVerification } from "@payky/core/modules/eet/eet-types"
import { router } from "expo-router"
import { useAtomValue } from "jotai"
import Check from "lucide-react-native/icons/check"
import PlugZap from "lucide-react-native/icons/plug-zap"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { useState } from "react"
import { Text, XStack } from "tamagui"
import { accountAtom } from "../../../atoms/account.ts"
import { SettingsTile } from "../../../components/settings-tile.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../../theme/tokens.ts"
import { formatDetailWhen } from "../../shared/format-detail-when.ts"

type LoggedVerification = EetVerification & { readonly id: string }

/**
 * A message the merchant sends EET to try it (eet/0034): the connection test,
 * a verification where the sales go, or the sandbox's test sale. Neither
 * records a sale. `attempt` is how the last one sent on this visit ended,
 * with what it checked.
 */
export function useEetTestMessage(kind: "verification" | "sale") {
  const runToast = useRunToast()
  const deviceId = useAtomValue(accountAtom).device.id
  const [pending, setPending] = useState(false)
  const [attempt, setAttempt] = useState<EetLoggedSubmission["attempt"] | null>(
    null
  )
  const send = async () => {
    setPending(true)
    await runToast(async (run) => {
      const result = await run(sendEetTestMessage({ kind, deviceId }))
      if (!result.ok) return "settings.eet.test.unavailable"
      setAttempt(result.value.attempt)
      return undefined
    })
    setPending(false)
  }
  return {
    pending,
    attempt,
    run: () => {
      if (!pending) void send()
    },
  }
}

const resultLabelKeys = {
  verified: "settings.eet.connection.result.verified",
  warning: "settings.eet.connection.result.warning",
  unanswered: "settings.eet.connection.result.unanswered",
  rejected: "settings.eet.connection.result.rejected",
} as const satisfies Record<string, TranslationKey>

const resultOf = (
  { outcome }: EetVerification,
  failed: boolean
): keyof typeof resultLabelKeys => {
  if (outcome === "retry") return "unanswered"
  if (outcome === "rejected") return "rejected"
  return failed ? "warning" : "verified"
}

/**
 * "Connection to EET" with its Test button: when the stored settings were
 * last checked, and after a test how it ended with a link to the message in
 * the log. What to do about a failure is the status block's, so the two
 * never disagree.
 */
export function EetConnectionRow({
  verification,
  failed,
  tested,
  pending,
  onTest,
}: {
  /** The latest of the stored settings (`isCurrentEetVerification`). */
  readonly verification: LoggedVerification | null
  /** Whether `verification` asks the merchant to fix something. */
  readonly failed: boolean
  /** Whether `verification` is the test run on this visit. */
  readonly tested: boolean
  readonly pending: boolean
  readonly onTest: () => void
}) {
  const { t } = useTranslation()
  const result = verification === null ? null : resultOf(verification, failed)

  return (
    <SettingsTile
      title={t("settings.eet.connection.title")}
      description={
        verification === null || result === null ? (
          t("settings.eet.connection.never")
        ) : tested && !pending ? (
          <EetTestResult
            attemptId={verification.id}
            label={t(resultLabelKeys[result])}
            passed={result === "verified"}
          />
        ) : (
          <LastChecked
            at={new Date(verification.startedAt)}
            passed={result === "verified"}
          />
        )
      }
      trailing={
        <Button
          variant="secondary"
          size="sm"
          iconStart={PlugZap}
          label={t(
            pending
              ? "settings.eet.connection.testing"
              : "settings.eet.connection.test"
          )}
          aria-label={t("settings.eet.test.connection")}
          pending={pending}
          onPress={onTest}
        />
      }
      testID="eet-connection"
    />
  )
}

function LastChecked({
  at,
  passed,
}: {
  readonly at: Date
  readonly passed: boolean
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const now = useNow((when) => [nextMidnight(when)])
  return (
    <Text
      fontSize={fontSize.xs}
      lineHeight={fontSize.xs}
      color="muted-foreground"
    >
      {t(
        passed
          ? "settings.eet.connection.lastVerified"
          : "settings.eet.connection.lastTried",
        { when: formatDetailWhen(at, now, t, locale) }
      )}
    </Text>
  )
}

/**
 * How a message just sent to EET ended, with the way to it in the log, which
 * holds what was sent and what EET answered.
 */
export function EetTestResult({
  attemptId,
  label,
  passed,
}: {
  readonly attemptId: string
  /** Already translated. */
  readonly label: string
  readonly passed: boolean
}) {
  const { t } = useTranslation()
  const color = passed ? "success" : "warning"
  return (
    <XStack items="center" gap={6} flexWrap="wrap" testID="eet-test-result">
      <Icon icon={passed ? Check : TriangleAlert} size={14} color={color} />
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        fontWeight={fontWeight.semibold}
        color={color}
      >
        {label}
      </Text>
      <Button
        variant="link"
        size="xs"
        px={0}
        minH={0}
        label={t("settings.eet.connection.details")}
        onPress={() =>
          router.push({
            pathname: "/settings/eet/log/[attemptId]",
            params: { attemptId },
          })
        }
      />
    </XStack>
  )
}
