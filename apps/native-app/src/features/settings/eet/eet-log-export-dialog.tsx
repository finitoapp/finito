import type { OwnerId } from "@evolu/common"
import {
  eetAttemptsCsvFileName,
  formatEetAttemptsCsv,
} from "@payky/core/modules/eet/eet-attempt-csv"
import { eetAttemptsExportQuery } from "@payky/core/modules/eet/eet-attempt-queries"
import type { TimestampMs } from "@payky/core/modules/shared/schema"
import { useAtomValue } from "jotai"
import { useState } from "react"
import { evoluAtom } from "../../../atoms/evolu.ts"
import { DetailRow } from "../../../components/detail-row.tsx"
import { SwitchRow } from "../../../components/switch-row.tsx"
import { Button } from "../../../components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog.tsx"
import { FieldGroup } from "../../../components/ui/field.tsx"
import { useToast } from "../../../hooks/use-toast.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { shareFile } from "../../../platform/share-file"
import { formatByteSize } from "../../shared/eet-attempt-display.tsx"

/**
 * Bytes a request takes in the CSV, for the size the sheet foretells: about
 * 9 kB with the signed request and its answer (eet/0017), a line without.
 */
const csvBytesPerRequest = { withXml: 9_000, withoutXml: 250 } as const

/**
 * The most requests the CSV attaches XML to, about 18 MB: the file is built
 * whole in memory, several copies of it at once.
 * ponytail: whole-file export; page the query and write the file in chunks
 * if a longer period has to carry XML.
 */
const maxXmlExportRequests = 2_000

/**
 * The EET log's CSV export (eet/0017): the period and how many requests it
 * holds, whether to attach each request's and response's XML (on, as a
 * dispute needs it) with the file's rough size, and the file's name. The
 * file goes to the share sheet, which tells a completed share from a
 * dismissed one to no one, so only a browser download reports success.
 */
export function EetLogExportDialog({
  open,
  onClose,
  ownerId,
  from,
  to,
  rangeText,
  count,
}: {
  readonly open: boolean
  readonly onClose: () => void
  readonly ownerId: OwnerId
  readonly from: TimestampMs
  readonly to: TimestampMs
  /** The period as the log shows it. */
  readonly rangeText: string
  /** How many requests the period holds. */
  readonly count: number
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const toast = useToast()
  const evolu = useAtomValue(evoluAtom)
  const [xmlChosen, setXmlChosen] = useState(true)
  const [pending, setPending] = useState(false)
  const xmlAllowed = count <= maxXmlExportRequests
  const withXml = xmlChosen && xmlAllowed
  const fileName = eetAttemptsCsvFileName({ from, to })
  const size = formatByteSize(
    count *
      (withXml ? csvBytesPerRequest.withXml : csvBytesPerRequest.withoutXml),
    locale
  )

  const exportCsv = async () => {
    setPending(true)
    try {
      const rows = await evolu.loadQuery(
        eetAttemptsExportQuery(ownerId, from, to, withXml)
      )
      const outcome = await shareFile({
        filename: fileName,
        mimeType: "text/csv",
        bytes: new TextEncoder().encode(
          formatEetAttemptsCsv(rows, { withXml })
        ),
      })
      if (outcome === "unavailable") {
        toast.error(t("settings.eet.log.exportDialog.failed"))
        return
      }
      if (outcome === "saved")
        toast.success(t("settings.eet.log.exportDialog.saved"))
      onClose()
    } catch {
      toast.error(t("settings.eet.log.exportDialog.failed"))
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
          <DialogTitle>{t("settings.eet.log.export")}</DialogTitle>
        </DialogHeader>
        <FieldGroup>
          <DetailRow
            label={t("settings.eet.log.exportDialog.period")}
            value={rangeText}
          />
          <DetailRow
            label={t("settings.eet.log.exportDialog.count")}
            value={String(count)}
          />
          <SwitchRow
            label={t("settings.eet.log.exportDialog.withXml")}
            description={
              xmlAllowed
                ? t(
                    withXml
                      ? "settings.eet.log.exportDialog.withXml.on"
                      : "settings.eet.log.exportDialog.withXml.off",
                    { size }
                  )
                : t("settings.eet.log.exportDialog.withXml.tooMany", {
                    max: String(maxXmlExportRequests),
                  })
            }
            checked={withXml}
            disabled={pending || !xmlAllowed}
            onCheckedChange={setXmlChosen}
          />
          <DetailRow
            label={t("settings.eet.log.exportDialog.file")}
            value={fileName}
          />
        </FieldGroup>
        <DialogFooter>
          <Button
            variant="ghost"
            label={t("settings.eet.log.exportDialog.cancel")}
            disabled={pending}
            onPress={onClose}
          />
          <Button
            label={t("settings.eet.log.exportDialog.submit")}
            pending={pending}
            onPress={() => void exportCsv()}
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
