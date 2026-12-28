import { err, ok, type Result } from "@evolu/common"
import { formatDate } from "@payky/app-shared/format-date"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { nextMidnight, useNow } from "@payky/app-shared/use-now"
import {
  accountantExportFileName,
  type ExportRequest,
  loadAccountantExport,
  loadSalesExport,
  salesExportFileName,
} from "@payky/core/modules/accounting-export/accounting-export-actions"
import type { ExportDetail } from "@payky/core/modules/accounting-export/accounting-export-csv"
import type { DateString } from "@payky/core/modules/shared/schema"
import { useQuery } from "@tanstack/react-query"
import { parseISO } from "date-fns"
import { useAtomValue } from "jotai"
import CircleQuestionMark from "lucide-react-native/icons/circle-question-mark"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { useState } from "react"
import { XStack, YStack } from "tamagui"
import { accountAtom } from "../../atoms/account.ts"
import { DateField } from "../../components/date-time-field"
import { DetailRow } from "../../components/detail-row.tsx"
import { Alert, AlertDescription } from "../../components/ui/alert.tsx"
import { Button } from "../../components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog.tsx"
import { FieldDescription, FieldGroup } from "../../components/ui/field.tsx"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../components/ui/toggle-group.tsx"
import { useAppRun } from "../../hooks/use-app-run.ts"
import { useDayEndHour } from "../../hooks/use-day-end-hour.ts"
import { useToast } from "../../hooks/use-toast.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { shareFile } from "../../platform/share-file"
import {
  accountantExportErrorKey,
  type ExportDays,
  exportPresetDays,
  exportRange,
} from "./export-view.ts"

const periodKinds = ["lastMonth", "thisMonth", "day", "custom"] as const
type PeriodKind = (typeof periodKinds)[number]

const periodLabelKeys = {
  lastMonth: "accountingExport.period.lastMonth",
  thisMonth: "accountingExport.period.thisMonth",
  day: "accountingExport.period.day",
  custom: "accountingExport.period.custom",
} as const satisfies Record<PeriodKind, TranslationKey>

const exportDetails = [
  "summary",
  "records",
] as const satisfies ReadonlyArray<ExportDetail>

const detailLabelKeys = {
  summary: "accountingExport.detail.summary",
  records: "accountingExport.detail.records",
} as const satisfies Record<ExportDetail, TranslationKey>

/** A CSV file to share, and what it holds, counted under each label. */
interface ExportFile {
  readonly content: string
  readonly counts: ReadonlyArray<readonly [TranslationKey, number]>
}

interface ExportDialogProps {
  readonly open: boolean
  readonly onClose: () => void
  /** The period it opens on, as chosen days; the last month without it. */
  readonly days?: ExportDays
}

/**
 * An export of a period (closing/0008): whole Prague days, last month by
 * default, summed by day unless records are chosen (closing/0017), what
 * `read` finds in it, then its one CSV file to the share sheet
 * (a download on the PWA).
 */
function ExportDialog({
  open,
  onClose,
  days: initialDays,
  title,
  queryKey,
  detailHelp,
  note,
  fileNameOf,
  read,
}: ExportDialogProps & {
  readonly title: string
  readonly queryKey: string
  /** What each detail gives, shown under the question mark beside the choice. */
  readonly detailHelp: Readonly<Record<ExportDetail, TranslationKey>>
  /** Already translated; under the period's row. */
  readonly note?: string
  readonly fileNameOf: (request: ExportRequest) => string
  /** The file of the period, or the key of why there is none. */
  readonly read: (
    request: ExportRequest
  ) => Promise<Result<ExportFile, TranslationKey>>
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const toast = useToast()
  const account = useAtomValue(accountAtom)
  // Ticks at midnight: the screen stays mounted, so the presets move on.
  const now = useNow((at) => [nextMidnight(at)])
  const [kind, setKind] = useState<PeriodKind>(
    initialDays === undefined ? "lastMonth" : "custom"
  )
  // `null` until picked, so the days it opens on move on with `now` too.
  const [pickedCustom, setCustom] = useState<ExportDays | null>(null)
  const custom =
    pickedCustom ?? initialDays ?? exportPresetDays("lastMonth", now)
  const [pickedDay, setDay] = useState<DateString | null>(null)
  const day = pickedDay ?? exportPresetDays("today", now).from
  const [detail, setDetail] = useState<ExportDetail>("summary")
  const [helpOpen, setHelpOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const days =
    kind === "custom"
      ? custom
      : kind === "day"
        ? { from: day, to: day }
        : exportPresetDays(kind, now)
  const request: ExportRequest = { ...exportRange(days), detail }
  const fileName = fileNameOf(request)

  const query = useQuery({
    queryKey: [queryKey, account.id, request.from, request.to, detail],
    enabled: open,
    queryFn: () => read(request),
  })
  const loaded = query.data?.ok === true ? query.data.value : null
  const error =
    query.data?.ok === false
      ? t(query.data.error)
      : query.isError
        ? t("accountingExport.failed")
        : null

  const exportCsv = async () => {
    if (loaded === null) return
    setPending(true)
    try {
      const outcome = await shareFile({
        filename: fileName,
        mimeType: "text/csv",
        bytes: new TextEncoder().encode(loaded.content),
      })
      if (outcome === "unavailable") {
        toast.error(t("accountingExport.failed"))
        return
      }
      if (outcome === "saved") toast.success(t("accountingExport.saved"))
      onClose()
    } catch {
      toast.error(t("accountingExport.failed"))
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <DialogContent closeLabel={t("dialog.close")}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <FieldGroup>
          <YStack gap={8}>
            <ToggleGroup
              aria-label={t("accountingExport.period")}
              value={kind}
              variant="outline"
              size="sm"
              spacing={1}
              columns={2}
              disabled={pending}
              onValueChange={(next) => {
                if (next === "custom") setCustom(days)
                setKind(next)
              }}
            >
              {periodKinds.map((periodKind) => (
                <ToggleGroupItem key={periodKind} value={periodKind}>
                  {t(periodLabelKeys[periodKind])}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            {kind === "day" ? (
              <DateField
                label={t("accountingExport.period.day")}
                value={day}
                disabled={pending}
                onChange={(next) => {
                  if (next !== null) setDay(next)
                }}
              />
            ) : null}
            {kind === "custom" ? (
              <XStack gap={8}>
                <YStack flex={1}>
                  <DateField
                    label={t("accountingExport.from")}
                    value={custom.from}
                    disabled={pending}
                    onChange={(from) => {
                      if (from !== null) setCustom({ ...custom, from })
                    }}
                  />
                </YStack>
                <YStack flex={1}>
                  <DateField
                    label={t("accountingExport.to")}
                    value={custom.to}
                    disabled={pending}
                    onChange={(to) => {
                      if (to !== null) setCustom({ ...custom, to })
                    }}
                  />
                </YStack>
              </XStack>
            ) : null}
          </YStack>
          <YStack gap={8}>
            <XStack gap={8} items="center">
              <YStack flex={1}>
                <ToggleGroup
                  aria-label={t("accountingExport.detail")}
                  value={detail}
                  variant="outline"
                  size="sm"
                  spacing={1}
                  columns={2}
                  disabled={pending}
                  onValueChange={setDetail}
                >
                  {exportDetails.map((exportDetail) => (
                    <ToggleGroupItem key={exportDetail} value={exportDetail}>
                      {t(detailLabelKeys[exportDetail])}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </YStack>
              <Button
                variant="ghost"
                size="icon"
                iconStart={CircleQuestionMark}
                aria-label={t("accountingExport.detail.help")}
                onPress={() => setHelpOpen(!helpOpen)}
              />
            </XStack>
            {helpOpen ? (
              <Alert icon={CircleQuestionMark}>
                <AlertDescription>
                  {t(detailHelp.summary)}
                  {t(detailHelp.records)}
                </AlertDescription>
              </Alert>
            ) : null}
          </YStack>
          <DetailRow
            label={t("accountingExport.period")}
            value={[days.from, days.to]
              .toSorted()
              .map((day) => formatDate(parseISO(day), locale))
              .join(" – ")}
          />
          {note === undefined ? null : (
            <FieldDescription>{note}</FieldDescription>
          )}
          {loaded?.counts.map(([label, count]) => (
            <DetailRow key={label} label={t(label)} value={String(count)} />
          ))}
          <DetailRow label={t("accountingExport.file")} value={fileName} />
          {error === null ? null : (
            <Alert variant="destructive" icon={TriangleAlert}>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </FieldGroup>
        <DialogFooter>
          <Button
            variant="ghost"
            label={t("accountingExport.cancel")}
            disabled={pending}
            onPress={onClose}
          />
          <Button
            label={t("accountingExport.submit")}
            pending={pending || query.isFetching}
            disabled={loaded === null}
            onPress={() => void exportCsv()}
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * The export for the accountant (closing/0014): the documents of the
 * period. Opened behind `admin`, from Documents on the month it shows
 * (navigation/0020).
 */
export function AccountantExportDialog(props: ExportDialogProps) {
  const { t } = useTranslation()
  const appRun = useAppRun()
  return (
    <ExportDialog
      {...props}
      title={t("accountingExport.title")}
      queryKey="accountantExport"
      detailHelp={{
        summary: "accountingExport.detail.help.summary",
        records: "accountingExport.detail.help.records",
      }}
      fileNameOf={accountantExportFileName}
      read={async (request) => {
        await using run = appRun()
        const result = await run(loadAccountantExport(request))
        return result.ok
          ? ok({
              content: result.value.content,
              counts: [
                ["accountingExport.documents", result.value.documentCount],
              ],
            })
          : err(accountantExportErrorKey[result.error.type])
      }}
    />
  )
}

/**
 * The export of sales (closing/0015): the paid sales of the period and
 * their refunds. Opened behind `stats`, from Activity's sales. Its days are
 * calendar ones whatever hour the business day ends at, and it says so where
 * they differ (settings/0014).
 */
export function SalesExportDialog(props: ExportDialogProps) {
  const { t } = useTranslation()
  const appRun = useAppRun()
  const dayEndHour = useDayEndHour()
  return (
    <ExportDialog
      {...props}
      title={t("activity.salesExport.title")}
      note={
        dayEndHour === 0 ? undefined : t("activity.salesExport.calendarDays")
      }
      queryKey="salesExport"
      detailHelp={{
        summary: "activity.salesExport.help.summary",
        records: "activity.salesExport.help.records",
      }}
      fileNameOf={salesExportFileName}
      read={async (request) => {
        await using run = appRun()
        const { content, saleCount, refundCount } = await run.ok(
          loadSalesExport(request)
        )
        return ok({
          content,
          counts: [
            ["activity.salesExport.sales", saleCount],
            ["activity.salesExport.refunds", refundCount],
          ],
        })
      }}
    />
  )
}
