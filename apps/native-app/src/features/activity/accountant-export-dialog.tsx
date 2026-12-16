import { formatDate } from "@payky/app-shared/format-date"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { useNow } from "@payky/app-shared/use-now"
import {
  accountantExportFileName,
  loadAccountantExport,
} from "@payky/core/modules/closing/closing-export-actions"
import { TimestampMs } from "@payky/core/modules/shared/schema"
import { useQuery } from "@tanstack/react-query"
import { parseISO, startOfTomorrow } from "date-fns"
import { strToU8, zipSync } from "fflate"
import { useAtomValue } from "jotai"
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
import { FieldGroup } from "../../components/ui/field.tsx"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../components/ui/toggle-group.tsx"
import { useAppRun } from "../../hooks/use-app-run.ts"
import { useToast } from "../../hooks/use-toast.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { shareFile } from "../../platform/share-file"
import {
  accountantExportErrorKey,
  type ExportDays,
  exportPresetDays,
  exportRange,
} from "./closing-view.ts"

const periodKinds = ["lastMonth", "thisMonth", "custom"] as const
type PeriodKind = (typeof periodKinds)[number]

const periodLabelKeys = {
  lastMonth: "closing.export.period.lastMonth",
  thisMonth: "closing.export.period.thisMonth",
  custom: "closing.export.period.custom",
} as const satisfies Record<PeriodKind, TranslationKey>

/**
 * The export for the accountant (closing/0007, closing/0008): a period of
 * whole Prague days, last month by default, what `loadAccountantExport`
 * finds in it and the closings still syncing, then the five CSV files
 * zipped to the share sheet (a download on the PWA). Opened behind `admin`,
 * from Documents on the month it shows (navigation/0020).
 */
export function AccountantExportDialog({
  open,
  onClose,
  days: initialDays,
}: {
  readonly open: boolean
  readonly onClose: () => void
  /** The period it opens on, as chosen days; the last month without it. */
  readonly days?: ExportDays
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const toast = useToast()
  const appRun = useAppRun()
  const account = useAtomValue(accountAtom)
  // Ticks at midnight: the Closings tab stays mounted, so the presets move on.
  const now = useNow([TimestampMs(startOfTomorrow().getTime())])
  const [kind, setKind] = useState<PeriodKind>(
    initialDays === undefined ? "lastMonth" : "custom"
  )
  const [custom, setCustom] = useState<ExportDays>(
    () => initialDays ?? exportPresetDays("lastMonth", now)
  )
  const [pending, setPending] = useState(false)
  const days = kind === "custom" ? custom : exportPresetDays(kind, now)
  const range = exportRange(days)
  const fileName = accountantExportFileName(range)

  const query = useQuery({
    queryKey: ["accountantExport", account.id, range.from, range.to],
    enabled: open,
    queryFn: async () => {
      await using run = appRun()
      await using reading = run.create({
        ...run.deps,
        deviceId: account.device.id,
        deviceAccountId: account.id,
      })
      return await reading(loadAccountantExport(range))
    },
  })
  const loaded = query.data?.ok === true ? query.data.value : null
  const error =
    query.data?.ok === false
      ? t(accountantExportErrorKey[query.data.error.type])
      : query.isError
        ? t("closing.export.failed")
        : null

  const exportZip = async () => {
    if (loaded === null) return
    setPending(true)
    try {
      const outcome = await shareFile({
        filename: fileName,
        mimeType: "application/zip",
        bytes: zipSync(
          Object.fromEntries(
            loaded.files.map(({ name, content }) => [name, strToU8(content)])
          )
        ),
      })
      if (outcome === "unavailable") {
        toast.error(t("closing.export.failed"))
        return
      }
      if (outcome === "saved") toast.success(t("closing.export.saved"))
      onClose()
    } catch {
      toast.error(t("closing.export.failed"))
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
          <DialogTitle>{t("closing.export.title")}</DialogTitle>
        </DialogHeader>
        <FieldGroup>
          <YStack gap={8}>
            <ToggleGroup
              aria-label={t("closing.export.period")}
              value={kind}
              variant="outline"
              size="sm"
              spacing={1}
              columns={3}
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
            {kind === "custom" ? (
              <XStack gap={8}>
                <YStack flex={1}>
                  <DateField
                    label={t("closing.export.from")}
                    value={custom.from}
                    disabled={pending}
                    onChange={(from) => {
                      if (from !== null) setCustom({ ...custom, from })
                    }}
                  />
                </YStack>
                <YStack flex={1}>
                  <DateField
                    label={t("closing.export.to")}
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
          <DetailRow
            label={t("closing.export.period")}
            value={[days.from, days.to]
              .toSorted()
              .map((day) => formatDate(parseISO(day), locale))
              .join(" – ")}
          />
          {loaded === null ? null : (
            <>
              <DetailRow
                label={t("closing.export.closings")}
                value={String(loaded.closingCount)}
              />
              <DetailRow
                label={t("closing.export.documents")}
                value={String(loaded.documentCount)}
              />
            </>
          )}
          <DetailRow label={t("closing.export.file")} value={fileName} />
          {loaded === null || loaded.incompleteClosings.length === 0 ? null : (
            <Alert variant="warning" icon={TriangleAlert}>
              <AlertDescription>
                {t("closing.export.incomplete", {
                  numbers: loaded.incompleteClosings.join(", "),
                })}
              </AlertDescription>
            </Alert>
          )}
          {error === null ? null : (
            <Alert variant="destructive" icon={TriangleAlert}>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </FieldGroup>
        <DialogFooter>
          <Button
            variant="ghost"
            label={t("closing.export.cancel")}
            disabled={pending}
            onPress={onClose}
          />
          <Button
            label={t("closing.export.submit")}
            pending={pending || query.isFetching}
            disabled={loaded === null}
            onPress={() => void exportZip()}
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
