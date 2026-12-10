import { sqliteTrue } from "@evolu/common"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { useNow } from "@payky/app-shared/use-now"
import type { DeviceId } from "@payky/core/modules/device/device-types"
import type {
  EetAttemptResult,
  EetDateTime,
  EetEnvironment,
  EetSaleStatus,
  EetUnsupportedReason,
} from "@payky/core/modules/eet/eet-types"
import {
  deriveEetSaleStatus,
  getEetPriorityEndsAt,
  getEetRecordingDeviceWaitEndsAt,
  getEetSaleOverdueAt,
  isEetSaleOverdue,
} from "@payky/core/modules/eet/eet-utils"
import type { TimestampMs } from "@payky/core/modules/shared/schema"
import { Badge } from "@/components/ui/badge.tsx"
import { useTranslation } from "@/hooks/use-translation.ts"
import { cn } from "@/lib/utils.ts"

interface EetSaleStatusFields {
  readonly environment: EetEnvironment
  readonly saleAt: EetDateTime
  readonly unsupportedReason: EetUnsupportedReason | null
  readonly lastAttemptResult: EetAttemptResult | null
  readonly pok: string | null
  readonly isTest: 0 | 1 | null
}

const eetSaleStatusLabelKey = {
  pending: "eet.status.pending",
  confirmed: "eet.status.confirmed",
  testConfirmed: "eet.status.testConfirmed",
  rejected: "eet.status.rejected",
  unsupported: "eet.status.unsupported",
  beforeProductionStart: "eet.status.beforeProductionStart",
} satisfies Record<EetSaleStatus, TranslationKey>

const eetSaleStatusBadgeClassName = {
  pending: "bg-warning/10 text-warning",
  confirmed: "bg-success/10 text-success",
  testConfirmed: "bg-info/10 text-info",
  rejected: "bg-destructive/10 text-destructive",
  unsupported: "bg-destructive/10 text-destructive",
  beforeProductionStart: "bg-muted text-muted-foreground",
} satisfies Record<EetSaleStatus, string>

export function useEetSaleStatus(sale: EetSaleStatusFields) {
  const now = useNow([getEetSaleOverdueAt(sale.saleAt)])
  const status = deriveEetSaleStatus({
    confirmation:
      sale.pok === null ? null : { isTest: sale.isTest === sqliteTrue },
    environment: sale.environment,
    unsupportedReason: sale.unsupportedReason,
    lastAttemptResult: sale.lastAttemptResult,
  })

  return {
    status,
    isOverdue: isEetSaleOverdue({ status, saleAt: sale.saleAt, now }),
  }
}

export function useEetRecordingDeviceWait({
  attempts,
  recordingDeviceId,
  deviceId,
  startsAt,
}: {
  readonly attempts: {
    readonly attemptStartedAt: TimestampMs | null
    readonly lastAttemptAt: TimestampMs | null
  }
  readonly recordingDeviceId: DeviceId
  readonly deviceId: DeviceId
  readonly startsAt: TimestampMs | null
}): TimestampMs | null {
  const now = useNow([
    startsAt === null ? null : getEetPriorityEndsAt(startsAt),
  ])
  return startsAt === null
    ? null
    : getEetRecordingDeviceWaitEndsAt({
        attempts,
        recordingDeviceId,
        deviceId,
        startsAt,
        now,
      })
}

export function EetSaleStatusBadge({
  sale,
  className,
}: {
  readonly sale: EetSaleStatusFields
  readonly className?: string
}) {
  const { t } = useTranslation()
  const { status, isOverdue } = useEetSaleStatus(sale)

  return (
    <Badge
      variant="secondary"
      className={cn(eetSaleStatusBadgeClassName[status], className)}
      data-testid="eet-sale-status"
    >
      {t(eetSaleStatusLabelKey[status])}
      {isOverdue ? ` · ${t("eet.status.overdue")}` : null}
    </Badge>
  )
}
