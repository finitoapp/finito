import { type InferRow, sqliteTrue } from "@evolu/common"
import { resolvePaymentTitle } from "@payky/app-shared/activity-history"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  eetAttemptByIdQuery,
  eetRecordAttemptsQuery,
} from "@payky/core/modules/eet/eet-attempt-queries"
import {
  EetAttemptId,
  type EetAttemptState,
} from "@payky/core/modules/eet/eet-types"
import {
  deriveEetAttemptState,
  parseEetWarnings,
} from "@payky/core/modules/eet/eet-utils"
import { Integer } from "@payky/core/modules/shared/schema"
import { parseISO } from "date-fns"
import { useLocalSearchParams } from "expo-router"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { Suspense } from "react"
import { Text, XStack, YStack } from "tamagui"
import { DetailRow } from "../../../components/detail-row.tsx"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { ListSkeleton } from "../../../components/list-skeleton.tsx"
import { NotFoundCard } from "../../../components/not-found-card.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { Alert, AlertDescription } from "../../../components/ui/alert.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import {
  VerticalNav,
  type VerticalNavItem,
} from "../../../components/vertical-nav.tsx"
import { useEetLogOwnerId } from "../../../hooks/use-eet-log-owner-id.ts"
import {
  useEvoluQuery,
  useOptionalEvoluQuery,
} from "../../../hooks/use-evolu-query.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { formatMoney } from "../../../lib/format-money.ts"
import { fontSize, fontWeight } from "../../../theme/tokens.ts"
import {
  EetAttemptStateIcon,
  EetAttemptStateLabel,
  eetAttemptDetails,
  eetAttemptStateLabel,
  eetAttemptTitle,
  eetEnvironmentLabelKey,
} from "../../shared/eet-attempt-display.tsx"
import { EetMessages } from "../../shared/eet-xml-section.tsx"

type EetAttemptRow = InferRow<ReturnType<typeof eetAttemptByIdQuery>>

/** What the warning note says of a request that left with no answer read. */
const noAnswerNoteKeys = {
  unanswered: "settings.eet.attempt.note.unanswered",
  unfinished: "settings.eet.attempt.note.unfinished",
} as const satisfies Record<
  Extract<EetAttemptState, "unanswered" | "unfinished">,
  TranslationKey
>

const failedStates: ReadonlySet<EetAttemptState> = new Set([
  "unanswered",
  "retry",
  "rejected",
  "unsent",
])

/** A date and time to the second. */
const formatSecond = (at: Date, locale: string): string =>
  at.toLocaleString(locale, { dateStyle: "medium", timeStyle: "medium" })

/**
 * `/settings/eet/log/[attemptId]`: one request of the EET log (eet/0017),
 * how it ended, what it is about and how it went, the sale it sent, and the
 * request and the response exactly as they went, to read laid out, and to
 * copy or share byte for byte.
 */
export function EetAttemptPage() {
  const { t } = useTranslation()
  const { attemptId } = useLocalSearchParams<{ attemptId: string }>()
  const parsed = EetAttemptId.safeParse(attemptId)

  return (
    <Screen>
      <FadeHeader title={t("settings.eet.attempt.title")} />
      {parsed.success ? (
        <Suspense fallback={<ListSkeleton rows={4} />}>
          <EetAttempt id={parsed.data} />
        </Suspense>
      ) : (
        <NotFoundCard messageKey="settings.eet.attempt.notFound" />
      )}
    </Screen>
  )
}

function EetAttempt({ id }: { readonly id: EetAttemptId }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const ownerId = useEetLogOwnerId()
  const [attempt] = useEvoluQuery(eetAttemptByIdQuery(ownerId, id)).data
  if (attempt === undefined)
    return <NotFoundCard messageKey="settings.eet.attempt.notFound" />

  const state = deriveEetAttemptState({
    ...attempt,
    hasRequest: attempt.requestXml !== null,
  })
  const title = eetAttemptTitle(attempt, t)
  const note =
    state === "unanswered" || state === "unfinished"
      ? noAnswerNoteKeys[state]
      : null
  const warnings =
    attempt.warningsJson === null ? [] : parseEetWarnings(attempt.warningsJson)

  return (
    <YStack gap={16}>
      <Card>
        <CardContent gap={12}>
          <XStack items="center" gap={12}>
            <EetAttemptStateIcon state={state} />
            <YStack flex={1} minW={0} gap={4}>
              <EetAttemptStateLabel
                state={state}
                label={eetAttemptStateLabel(state, attempt, t)}
                size="lg"
              />
              <Text
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                color="muted-foreground"
              >
                {t(
                  attempt.firstSubmission === sqliteTrue
                    ? "settings.eet.attempt.subtitle.first"
                    : "settings.eet.attempt.subtitle.repeat",
                  { title }
                )}
              </Text>
            </YStack>
          </XStack>
          {attempt.pok === null ? null : (
            <DetailRow
              label={t("paymentDetail.eet.pok")}
              value={attempt.pok}
              mono
            />
          )}
        </CardContent>
      </Card>

      {note === null ? null : (
        <Alert variant="warning" icon={TriangleAlert}>
          <AlertDescription>{t(note)}</AlertDescription>
        </Alert>
      )}

      <Suspense fallback={null}>
        <AttemptLinks attempt={attempt} />
      </Suspense>

      <Section title={t("settings.eet.attempt.progress")}>
        <Card>
          <CardContent gap={12}>
            <DetailRow
              label={t("settings.eet.attempt.sentAt")}
              value={formatSecond(new Date(attempt.startedAt), locale)}
            />
            {attempt.finishedAt === null ? null : (
              <DetailRow
                label={t(
                  attempt.responseXml === null
                    ? "settings.eet.attempt.waited"
                    : "settings.eet.attempt.answeredIn"
                )}
                value={t("settings.eet.attempt.milliseconds", {
                  ms: attempt.finishedAt - attempt.startedAt,
                })}
              />
            )}
            <DetailRow
              label={t("settings.eet.attempt.submission")}
              value={t(
                attempt.firstSubmission === sqliteTrue
                  ? "settings.eet.attempt.submission.first"
                  : "settings.eet.attempt.submission.repeat"
              )}
            />
            <DetailRow
              label={t("settings.eet.attempt.device")}
              value={attempt.deviceName ?? attempt.deviceId}
            />
            <DetailRow
              label={t("settings.eet.environment.title")}
              value={t(eetEnvironmentLabelKey[attempt.environment])}
            />
            {failedStates.has(state) ? (
              <>
                {attempt.errorMessage === null ? null : (
                  <DetailRow
                    label={t("settings.eet.attempt.error")}
                    value={attempt.errorMessage}
                    stacked
                  />
                )}
                {attempt.errorType === null ? null : (
                  <DetailRow
                    label={t("settings.eet.attempt.errorType")}
                    value={attempt.errorType}
                    mono
                  />
                )}
                {attempt.errorCode === null ? null : (
                  <DetailRow
                    label={t("settings.eet.attempt.errorCode")}
                    value={String(attempt.errorCode)}
                  />
                )}
              </>
            ) : null}
            {warnings.map((warning) => (
              <DetailRow
                key={warning.code}
                label={t("paymentDetail.eet.warning", { code: warning.code })}
                value={warning.message ?? ""}
              />
            ))}
          </CardContent>
        </Card>
      </Section>

      <Section title={t("settings.eet.attempt.sale")}>
        <Card>
          <CardContent gap={12}>
            <DetailRow
              label={t("settings.eet.attempt.totalAmount")}
              value={formatMoney(
                { value: attempt.amount, currency: attempt.currency },
                locale
              )}
            />
            {attempt.saleAt === null ? null : (
              <DetailRow
                label={t("paymentDetail.eet.saleAt")}
                value={formatSecond(parseISO(attempt.saleAt), locale)}
              />
            )}
            <OptionalDetail
              label={t("paymentDetail.eet.eic")}
              value={attempt.eic}
            />
            <OptionalDetail
              label={t("paymentDetail.eet.establishment")}
              value={attempt.establishmentId}
            />
            <OptionalDetail
              label={t("paymentDetail.eet.cashRegister")}
              value={attempt.cashRegisterId}
              mono
            />
            <OptionalDetail
              label={t("paymentDetail.eet.sequenceNumber")}
              value={attempt.sequenceNumber}
              mono
            />
            <OptionalDetail
              label={t("settings.eet.attempt.messageUuid")}
              value={attempt.messageUuid}
              mono
            />
            {attempt.receivedAt === null ? null : (
              <DetailRow
                label={t("paymentDetail.eet.receivedAt")}
                value={formatSecond(parseISO(attempt.receivedAt), locale)}
              />
            )}
            {attempt.isTest === sqliteTrue ? (
              <Text
                fontSize={fontSize.xs}
                lineHeight={fontSize.xs}
                color="info"
              >
                {t("paymentDetail.eet.test")}
              </Text>
            ) : null}
          </CardContent>
        </Card>
      </Section>

      <EetMessages attempt={attempt} />
    </YStack>
  )
}

function OptionalDetail({
  label,
  value,
  mono = false,
}: {
  readonly label: string
  readonly value: string | null
  readonly mono?: boolean
}) {
  return value === null ? null : (
    <DetailRow label={label} value={value} mono={mono} />
  )
}

/**
 * Where the request leads: its payment, the refund a reversal reports, and
 * the attempts to deliver the same sale or reversal before and after it.
 */
function AttemptLinks({ attempt }: { readonly attempt: EetAttemptRow }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const ownerId = useEetLogOwnerId()
  const record =
    attempt.reversalId !== null
      ? { reversalId: attempt.reversalId }
      : attempt.kind === "sale" && attempt.saleId !== null
        ? { saleId: attempt.saleId }
        : null
  const attempts = useOptionalEvoluQuery(
    record === null ? null : eetRecordAttemptsQuery(ownerId, record)
  ).data
  const index = attempts.findIndex((row) => row.id === attempt.id)
  const previous = index > 0 ? attempts[index - 1] : undefined
  const next = index >= 0 ? attempts[index + 1] : undefined

  const attemptItem = (
    row: (typeof attempts)[number],
    labelKey: TranslationKey
  ): VerticalNavItem => {
    const state = deriveEetAttemptState({
      ...row,
      hasRequest: row.hasRequest === sqliteTrue,
    })
    const stateLabel = eetAttemptStateLabel(state, row, t)
    const details = eetAttemptDetails({ ...row, deviceName: null }, t, locale)
    return {
      id: row.id,
      kind: "link",
      href: {
        pathname: "/settings/eet/log/[attemptId]",
        params: { attemptId: row.id },
      },
      accessibilityLabel: [t(labelKey), details, stateLabel].join(", "),
      label: (
        <YStack gap={4}>
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            fontWeight={fontWeight.semibold}
          >
            {t(labelKey)}
          </Text>
          <Text
            fontSize={fontSize.xs}
            lineHeight={fontSize.xs}
            color="muted-foreground"
          >
            {details}
          </Text>
        </YStack>
      ),
      action: <EetAttemptStateLabel state={state} label={stateLabel} />,
    }
  }

  const items: ReadonlyArray<VerticalNavItem | null> = [
    attempt.paymentId === null
      ? null
      : {
          id: "payment",
          kind: "link",
          href: {
            pathname: "/activity/[paymentId]",
            params: { paymentId: attempt.paymentId },
          },
          label: resolvePaymentTitle(attempt, t),
        },
    attempt.paymentId === null ||
    attempt.refundId === null ||
    attempt.refundAmount === null
      ? null
      : {
          id: "refund",
          kind: "link",
          href: {
            pathname: "/activity/[paymentId]/refunds/[refundId]",
            params: {
              paymentId: attempt.paymentId,
              refundId: attempt.refundId,
            },
          },
          label: t("settings.eet.attempt.refund", {
            amount: formatMoney(
              {
                value: Integer(attempt.refundAmount),
                currency: attempt.currency,
              },
              locale
            ),
          }),
        },
    previous === undefined
      ? null
      : attemptItem(previous, "settings.eet.attempt.previous"),
    next === undefined ? null : attemptItem(next, "settings.eet.attempt.next"),
  ]
  const shown = items.filter((item) => item !== null)
  if (shown.length === 0) return null
  return <VerticalNav items={shown} />
}
