import { type InferRow, type SqliteBoolean, sqliteTrue } from "@evolu/common"
import {
  type PaymentHistoryRow,
  resolvePaymentTitle,
} from "@payky/app-shared/activity-history"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type { createTranslate } from "@payky/app-shared/i18n/translate"
import type { eetAttemptsQuery } from "@payky/core/modules/eet/eet-attempt-queries"
import type {
  EetAttemptKind,
  EetAttemptOutcome,
  EetAttemptState,
  EetEnvironment,
} from "@payky/core/modules/eet/eet-types"
import { deriveEetAttemptState } from "@payky/core/modules/eet/eet-utils"
import type { LucideIcon } from "lucide-react-native"
import Ban from "lucide-react-native/icons/ban"
import Check from "lucide-react-native/icons/check"
import CircleDashed from "lucide-react-native/icons/circle-dashed"
import Clock from "lucide-react-native/icons/clock"
import RotateCw from "lucide-react-native/icons/rotate-cw"
import X from "lucide-react-native/icons/x"
import { Text, View, YStack } from "tamagui"
import { Icon } from "../../components/ui/icon.tsx"
import type { VerticalNavItem } from "../../components/vertical-nav.tsx"
import { formatMoney } from "../../lib/format-money.ts"
import type { ThemeColor } from "../../theme/themes.ts"
import { fontSize, fontWeight, radius } from "../../theme/tokens.ts"

/*
 * How the EET log's screens and the payment detail draw one request to EET
 * (eet/0017): its state as a tinted icon and a colored label, its title, and
 * the time, sending and device line under it.
 */

/** An environment's name. */
export const eetEnvironmentLabelKey = {
  production: "settings.eet.environment.production.title",
  playground: "settings.eet.environment.playground.title",
} as const satisfies Record<EetEnvironment, TranslationKey>

type Translate = ReturnType<typeof createTranslate>

/** A request as the log's lists read it, without its XML. */
export type EetAttemptListRow = InferRow<ReturnType<typeof eetAttemptsQuery>>

interface Tone {
  readonly bg: ThemeColor
  readonly color: ThemeColor
  readonly icon: LucideIcon
}

const stateTones = {
  accepted: { bg: "success-10", color: "success", icon: Check },
  verified: { bg: "info-10", color: "info", icon: Check },
  unanswered: { bg: "warning-10", color: "warning", icon: Clock },
  retry: { bg: "warning-10", color: "warning", icon: RotateCw },
  rejected: { bg: "destructive-10", color: "destructive", icon: X },
  unsent: { bg: "neutral-soft", color: "muted-foreground", icon: Ban },
  unfinished: { bg: "warning-10", color: "warning", icon: CircleDashed },
} as const satisfies Record<EetAttemptState, Tone>

const stateLabelKeys = {
  accepted: "settings.eet.log.state.accepted",
  verified: "settings.eet.log.state.verified",
  unanswered: "settings.eet.log.state.unanswered",
  retry: "settings.eet.log.state.retry",
  rejected: "settings.eet.log.state.rejected",
  unsent: "settings.eet.log.state.unsent",
  unfinished: "settings.eet.log.state.unfinished",
} as const satisfies Record<EetAttemptState, TranslationKey>

const kindTitleKeys = {
  sale: "settings.eet.log.kind.sale",
  reversal: "settings.eet.log.kind.reversal",
  verification: "settings.eet.log.kind.verification",
  testSale: "settings.eet.log.kind.testSale",
} as const satisfies Record<EetAttemptKind, TranslationKey>

/** A list row's state: whether a request left is all it reads of the XML. */
export const eetAttemptListState = (row: {
  readonly outcome: EetAttemptOutcome | null
  readonly unanswered: SqliteBoolean | null
  readonly hasRequest: SqliteBoolean
}): EetAttemptState =>
  deriveEetAttemptState({ ...row, hasRequest: row.hasRequest === sqliteTrue })

/** "Přijato", "Odmítnuto · kód 4": a refusal names EET's code, or the error. */
export const eetAttemptStateLabel = (
  state: EetAttemptState,
  error: {
    readonly errorCode: number | null
    readonly errorType: string | null
  },
  t: Translate
): string => {
  const label = t(stateLabelKeys[state])
  if (state !== "retry" && state !== "rejected") return label
  const reason =
    error.errorCode === null
      ? error.errorType
      : t("settings.eet.log.code", { code: error.errorCode })
  return reason === null ? label : `${label} · ${reason}`
}

/** "Tržba · Platba č. 261215-A-12", "Storno · vratka k Platba č. 261215-A-12", "Ověřovací zpráva". */
export const eetAttemptTitle = (
  row: Pick<
    PaymentHistoryRow,
    | "billLabel"
    | "billDisplayNumber"
    | "paymentSerialNumber"
    | "paymentCodeIndex"
    | "paymentNumberDate"
  > & {
    readonly kind: EetAttemptKind
    /** Set on an extra money sale's attempt. */
    readonly saleExtraFrom: number | null
  },
  t: Translate
): string =>
  t(
    row.kind === "sale" && row.saleExtraFrom !== null
      ? "settings.eet.log.kind.extra"
      : kindTitleKeys[row.kind],
    { title: resolvePaymentTitle(row, t) }
  )

/** The time to the second, as EET's log is read. */
export const formatEetAttemptTime = (at: number, locale: string): string =>
  new Date(at).toLocaleTimeString(locale, { timeStyle: "medium" })

/** "14:32:05 · prvotní · Bar": when it left, which sending, from which device. */
export const eetAttemptDetails = (
  row: {
    readonly startedAt: number
    readonly firstSubmission: SqliteBoolean
    readonly deviceName: string | null
  },
  t: Translate,
  locale: string
): string =>
  [
    formatEetAttemptTime(row.startedAt, locale),
    t(
      row.firstSubmission === sqliteTrue
        ? "settings.eet.log.submission.first"
        : "settings.eet.log.submission.repeat"
    ),
    row.deviceName,
  ]
    .filter((part) => part !== null)
    .join(" · ")

/** "4,8 kB", "3,8 MB": a size to one decimal, as the log's XML and export show it. */
export const formatByteSize = (bytes: number, locale: string): string => {
  const megabytes = bytes >= 1_000_000
  const value = bytes / (megabytes ? 1_000_000 : 1_000)
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value)} ${megabytes ? "MB" : "kB"}`
}

/** The state as a filled 32 circle, as the activity rows draw a payment's. */
export function EetAttemptStateIcon({
  state,
}: {
  readonly state: EetAttemptState
}) {
  const tone = stateTones[state]
  return (
    <View
      w={32}
      h={32}
      shrink={0}
      rounded={radius.full}
      bg={tone.bg}
      items="center"
      justify="center"
    >
      <Icon icon={tone.icon} color={tone.color} />
    </View>
  )
}

/** The state's label in its tone, `lg` as a request's detail heads with it. */
export function EetAttemptStateLabel({
  state,
  label,
  size = "xs",
}: {
  readonly state: EetAttemptState
  readonly label: string
  readonly size?: "xs" | "lg"
}) {
  return (
    <Text
      fontSize={fontSize[size]}
      lineHeight={fontSize[size]}
      fontWeight={fontWeight.semibold}
      color={stateTones[state].color}
      numberOfLines={1}
    >
      {label}
    </Text>
  )
}

/**
 * One request as a `VerticalNav` row opening its detail: the state icon,
 * `title` over the details line, and on the right `amount` (when given)
 * over the state's label.
 */
export const eetAttemptNavItem = ({
  row,
  title,
  showAmount,
  t,
  locale,
}: {
  readonly row: EetAttemptListRow
  readonly title: string
  readonly showAmount: boolean
  readonly t: Translate
  readonly locale: string
}): VerticalNavItem => {
  const state = eetAttemptListState(row)
  const label = eetAttemptStateLabel(state, row, t)
  const details = eetAttemptDetails(row, t, locale)
  const amount = formatMoney(
    { value: row.amount, currency: row.currency },
    locale
  )
  return {
    id: row.id,
    kind: "link",
    href: {
      pathname: "/settings/eet/log/[attemptId]",
      params: { attemptId: row.id },
    },
    accessibilityLabel: [title, details, showAmount ? amount : null, label]
      .filter((part) => part !== null)
      .join(", "),
    icon: (
      <View p={8}>
        <EetAttemptStateIcon state={state} />
      </View>
    ),
    label: (
      <YStack w="100%" gap={4} items="flex-start">
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.semibold}
          numberOfLines={1}
        >
          {title}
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
    action: (
      <YStack items="flex-end" gap={4}>
        {showAmount ? (
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            fontWeight={fontWeight.semibold}
            fontVariant={["tabular-nums"]}
          >
            {amount}
          </Text>
        ) : null}
        <EetAttemptStateLabel state={state} label={label} />
      </YStack>
    ),
  }
}
