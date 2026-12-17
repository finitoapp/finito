import { formatDate } from "@payky/app-shared/format-date"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type {
  EetDeliveryOutcome,
  EetSubmission,
} from "@payky/core/integrations/eet/eet-client"
import { sendEetTestMessage } from "@payky/core/modules/eet/eet-actions"
import type {
  EetConfigurationGap,
  EetEnvironment,
} from "@payky/core/modules/eet/eet-types"
import type { TimestampMs } from "@payky/core/modules/shared/schema"
import { useAtomValue } from "jotai"
import Info from "lucide-react-native/icons/info"
import PlugZap from "lucide-react-native/icons/plug-zap"
import Receipt from "lucide-react-native/icons/receipt"
import { useState } from "react"
import { Text, XStack, YStack } from "tamagui"
import { accountAtom } from "../../../atoms/account.ts"
import { Section } from "../../../components/section.tsx"
import { Alert, AlertDescription } from "../../../components/ui/alert.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import {
  Collapsible,
  CollapsibleChevron,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../../../components/ui/collapsible.tsx"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize, fontWeight, shape } from "../../../theme/tokens.ts"
import { useEetSettings } from "../../shared/use-eet-settings.ts"

type EetTestKind = "verification" | "sale"

const outcomeTitleKeys = {
  accepted: "settings.eet.test.outcome.accepted",
  verified: "settings.eet.test.outcome.verified",
  retry: "settings.eet.test.outcome.failed",
  rejected: "settings.eet.test.outcome.failed",
} satisfies Record<EetDeliveryOutcome["type"], TranslationKey>

/**
 * Sends a verification or (sandbox only) a test sale and shows what EET
 * answered. Never touches a real sale, so a failure here cannot block checkout.
 */
export function EetTestSection({
  environment,
  gaps,
}: {
  readonly environment: EetEnvironment
  readonly gaps: ReadonlyArray<EetConfigurationGap>
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const deviceId = useAtomValue(accountAtom).device.id
  const [pending, setPending] = useState(false)
  const [submission, setSubmission] = useState<EetSubmission | null>(null)
  const { isBeforeProductionStart, productionStartsAt } = useEetSettings()
  const canSend = gaps.length === 0 && !pending

  const send = async (kind: EetTestKind) => {
    setPending(true)
    setSubmission(null)
    await runToast(async (run) => {
      const result = await run(sendEetTestMessage({ kind, deviceId }))
      if (!result.ok) return "settings.eet.test.unavailable"
      setSubmission(result.value)
      return undefined
    })
    setPending(false)
  }

  return (
    <Section
      title={t("settings.eet.test.title")}
      footnote={t("settings.eet.test.description")}
    >
      <Card>
        <CardContent>
          <YStack gap={16}>
            <XStack gap={8} flexWrap="wrap">
              <Button
                label={t("settings.eet.test.connection")}
                variant="outline"
                iconStart={PlugZap}
                disabled={!canSend}
                pending={pending}
                onPress={() => {
                  void send("verification")
                }}
              />
              {environment === "playground" ? (
                <Button
                  label={t("settings.eet.test.sale")}
                  variant="outline"
                  iconStart={Receipt}
                  disabled={!canSend}
                  onPress={() => {
                    void send("sale")
                  }}
                />
              ) : null}
            </XStack>
            {/* A press always shows what came back, a reset connection
                included (eet/0027). Before production opens its connection
                test cannot pass: said up front, and under a failure. */}
            {submission === null ? null : (
              <EetTestResult submission={submission} />
            )}
            {isBeforeProductionStart &&
            (submission === null || !isSuccessful(submission.outcome)) ? (
              <EetProductionPendingAlert startsAt={productionStartsAt} />
            ) : null}
          </YStack>
        </CardContent>
      </Card>
    </Section>
  )
}

const isSuccessful = (outcome: EetDeliveryOutcome): boolean =>
  outcome.type === "accepted" || outcome.type === "verified"

/**
 * In place of a failed verification while production has not opened yet
 * (eet/0018): EET cannot be reached before then, so the failure says nothing
 * about the merchant's setup.
 */
export function EetProductionPendingAlert({
  startsAt,
}: {
  readonly startsAt: TimestampMs
}) {
  const { t } = useTranslation()
  const locale = useLocale()

  return (
    <Alert variant="info" icon={Info}>
      <AlertDescription>
        {t("settings.eet.productionStart.pending", {
          date: formatDate(new Date(startsAt), locale),
        })}
      </AlertDescription>
    </Alert>
  )
}

function EetTestResult({ submission }: { readonly submission: EetSubmission }) {
  const { t } = useTranslation()
  const { outcome } = submission
  const isSuccess = isSuccessful(outcome)

  return (
    <YStack
      gap={8}
      p={12}
      rounded={shape.control}
      bg="neutral-soft"
      testID="eet-test-result"
    >
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={fontWeight.bold}
        color={isSuccess ? "success" : "destructive"}
      >
        {t(outcomeTitleKeys[outcome.type])}
      </Text>
      {outcome.type === "accepted" ? (
        <Text
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          testID="eet-test-pok"
        >
          {t("settings.eet.test.pok", { pok: outcome.pok })}
        </Text>
      ) : null}
      {outcome.type === "retry" || outcome.type === "rejected" ? (
        <Text fontSize={fontSize.sm} lineHeight={fontSize.sm}>
          {outcome.code === null
            ? outcome.message
            : t("settings.eet.test.errorCode", {
                code: String(outcome.code),
                message: outcome.message,
              })}
        </Text>
      ) : null}
      <RawMessage
        label={t("settings.eet.test.rawRequest")}
        value={submission.rawRequest}
      />
      <RawMessage
        label={t("settings.eet.test.rawResponse")}
        value={submission.rawResponse}
      />
    </YStack>
  )
}

/** A collapsed XML message, selectable once opened. */
function RawMessage({
  label,
  value,
}: {
  readonly label: string
  readonly value: string | null
}) {
  if (value === null) return null

  return (
    <Collapsible>
      <CollapsibleTrigger flexDirection="row" items="center" gap={4}>
        <Text
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          fontWeight={fontWeight.medium}
          color="muted-foreground"
        >
          {label}
        </Text>
        <CollapsibleChevron size={14} color="muted-foreground" />
      </CollapsibleTrigger>
      <CollapsibleContent
        mt={8}
        maxH={256}
        overflow="scroll"
        rounded={shape.control}
        bg="surface-raised"
        p={8}
      >
        <Text fontSize={fontSize.xs} lineHeight={fontSize.xs} select="text">
          {value}
        </Text>
      </CollapsibleContent>
    </Collapsible>
  )
}
