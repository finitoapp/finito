import { setDocumentFooter } from "@payky/core/modules/app-settings/app-settings-actions"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import {
  type DocumentFooter,
  DocumentFooterSchema,
  documentFooterMaxLines,
} from "@payky/core/modules/app-settings/app-settings-types"
import { useMemo, useState } from "react"
import { XStack } from "tamagui"
import { z } from "zod"
import { FadeHeader, goBack } from "../../../components/fade-header.tsx"
import { Screen, screenPaddingX } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "../../../components/ui/field.tsx"
import { Textarea } from "../../../components/ui/textarea.tsx"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { paperLines } from "../../shared/paper-lines.ts"
import { ReceiptPreview } from "../../shared/receipt-preview.tsx"
import { appendFooterLine, footerCounts } from "./receipts-utils.ts"
import { sampleReceiptQueries, useSampleReceipt } from "./use-sample-receipt.ts"

/** Blank clears the footer; otherwise at most 4 lines and 255 characters. */
const footerCodec = z.codec(z.string(), DocumentFooterSchema.nullable(), {
  decode: (text) => (text.trim() === "" ? null : text),
  encode: (footer) => footer ?? "",
})

/** The paper lines above the footer the preview keeps: the total and the payment. */
const linesAboveFooter = 4

/**
 * The text every document ends with from its next issue on
 * (tax-document/0025, settings/0011): typed with a counter of its lines and
 * characters, lines to start from, and the end of the next receipt as it
 * would print the draft, the footer tinted; saved with its button.
 */
export function ReceiptFooterPage() {
  usePreloadEvoluQueries(sampleReceiptQueries)
  const { t } = useTranslation()
  const runToast = useRunToast()
  const [settings] = useEvoluQuery(settingsQuery).data
  const stored = z.encode(footerCodec, settings?.documentFooter ?? null)
  const [draft, setDraft] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const text = draft ?? stored
  const decoded = z.safeDecode(footerCodec, text)
  const counts = footerCounts(text)
  const max = { max: String(documentFooterMaxLines) }
  // The last valid draft stands in the preview while the text is invalid.
  const [shown, setShown] = useState<DocumentFooter | null>(
    () => settings?.documentFooter ?? null
  )
  const previewed = decoded.success ? decoded.data : shown

  const change = (next: string) => {
    setDraft(next)
    const valid = z.safeDecode(footerCodec, next)
    if (valid.success) setShown(valid.data)
  }

  const save = async () => {
    if (!decoded.success) return
    setSaving(true)
    const saved = await runToast(async (run) => {
      await run.ok(setDocumentFooter(decoded.data))
    })
    setSaving(false)
    if (saved) goBack()
  }

  return (
    <Screen
      footer={
        <XStack px={screenPaddingX} pt={12} pb={16} gap={8}>
          <Button
            flex={1}
            size="lg"
            variant="secondary"
            label={t("settings.receipts.footer.cancel")}
            onPress={goBack}
          />
          <Button
            flex={2}
            size="lg"
            label={t("settings.receipts.footer.save")}
            pending={saving}
            disabled={!decoded.success || draft === null || draft === stored}
            onPress={() => void save()}
          />
        </XStack>
      }
    >
      <FadeHeader title={t("settings.receipts.footer.label")} />
      <Card>
        <CardContent>
          <Field>
            <FieldLabel>{t("settings.receipts.footer.label")}</FieldLabel>
            <Textarea
              value={text}
              placeholder={t("settings.receipts.footer.placeholder")}
              invalid={!decoded.success}
              disabled={saving}
              onChangeText={change}
            />
            <XStack justify="space-between">
              <FieldDescription>
                {t("settings.receipts.footer.lines", {
                  count: String(counts.lines),
                  ...max,
                })}
              </FieldDescription>
              <FieldDescription>
                {t("settings.receipts.footer.characters", {
                  count: String(counts.characters),
                })}
              </FieldDescription>
            </XStack>
            <FieldError>
              {decoded.success
                ? undefined
                : t("settings.receipts.footer.invalid", max)}
            </FieldError>
            <XStack flexWrap="wrap" gap={6}>
              {(
                [
                  [
                    "settings.receipts.footer.insertThanks",
                    "settings.receipts.footer.placeholder",
                  ],
                  [
                    "settings.receipts.footer.insertWifi",
                    "settings.receipts.footer.wifiText",
                  ],
                  [
                    "settings.receipts.footer.insertWeb",
                    "settings.receipts.footer.webText",
                  ],
                ] as const
              ).map(([label, line]) => (
                <Button
                  key={label}
                  variant="secondary"
                  size="sm"
                  label={t(label)}
                  disabled={saving}
                  onPress={() => change(appendFooterLine(text, t(line)))}
                />
              ))}
            </XStack>
          </Field>
        </CardContent>
      </Card>
      <FooterPreview footer={previewed} />
    </Screen>
  )
}

/** The end of the next receipt with `footer` in it, the footer tinted. */
function FooterPreview({ footer }: { readonly footer: DocumentFooter | null }) {
  const { t } = useTranslation()
  const rows = useSampleReceipt({ footer })
  const without = useSampleReceipt({ footer: null })
  const from = useMemo(
    () =>
      without === null
        ? 0
        : Math.max(0, paperLines(without).length - linesAboveFooter),
    [without]
  )
  // The footer's own lines, below the separator that opens it.
  const footerFrom = useMemo(
    () => (without === null ? 0 : paperLines(without).length + 1),
    [without]
  )

  return (
    <Section
      title={t("settings.receipts.footer.previewTitle")}
      footnote={t(
        rows === null
          ? "settings.receipts.preview.unavailable"
          : "settings.receipts.footer.previewFootnote"
      )}
    >
      {rows === null ? null : (
        <ReceiptPreview rows={rows} from={from} highlightFrom={footerFrom} />
      )}
    </Section>
  )
}
