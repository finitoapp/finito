import type { InferRow } from "@evolu/common"
import { formatXmlForReading } from "@payky/app-shared/format-xml"
import type { eetAttemptByIdQuery } from "@payky/core/modules/eet/eet-attempt-queries"
import Copy from "lucide-react-native/icons/copy"
import Share2 from "lucide-react-native/icons/share-2"
import { Text, XStack } from "tamagui"
import { Section } from "../../components/section.tsx"
import { Button } from "../../components/ui/button.tsx"
import { Card, CardContent } from "../../components/ui/card.tsx"
import {
  Collapsible,
  CollapsibleChevron,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../../components/ui/collapsible.tsx"
import { useCopyToClipboard } from "../../hooks/use-copy-to-clipboard.ts"
import { useToast } from "../../hooks/use-toast.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { shareFile } from "../../platform/share-file"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import { formatByteSize } from "./eet-attempt-display.tsx"

/** One request to EET and its response (eet/0017), each byte for byte. */
export function EetMessages({
  attempt,
}: {
  readonly attempt: InferRow<ReturnType<typeof eetAttemptByIdQuery>>
}) {
  const { t } = useTranslation()
  const fileStem = `eet-${attempt.messageUuid ?? attempt.id}`
  return (
    <>
      <EetXmlSection
        title={t("settings.eet.attempt.request")}
        xml={attempt.requestXml}
        emptyLabel={t("settings.eet.attempt.noRequest")}
        fileName={`${fileStem}-request.xml`}
      />
      <EetXmlSection
        title={t("settings.eet.attempt.response")}
        xml={attempt.responseXml}
        emptyLabel={t("settings.eet.attempt.noResponse")}
        fileName={`${fileStem}-response.xml`}
      />
    </>
  )
}

/**
 * An EET request or its response (eet/0017): its size, the XML laid out for reading once
 * opened, and Copy and Share, which hand on the exact text as it went.
 */
function EetXmlSection({
  title,
  xml,
  emptyLabel,
  fileName,
}: {
  readonly title: string
  readonly xml: string | null
  readonly emptyLabel: string
  readonly fileName: string
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const toast = useToast()
  const copyToClipboard = useCopyToClipboard()

  const share = async (value: string) => {
    try {
      const outcome = await shareFile({
        filename: fileName,
        mimeType: "application/xml",
        bytes: new TextEncoder().encode(value),
      })
      if (outcome === "unavailable")
        toast.error(t("settings.eet.attempt.shareFailed"))
    } catch {
      toast.error(t("settings.eet.attempt.shareFailed"))
    }
  }

  return (
    <Section title={title}>
      <Card>
        <CardContent gap={12}>
          {xml === null ? (
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
            >
              {emptyLabel}
            </Text>
          ) : (
            <Collapsible>
              <XStack items="center" gap={8}>
                <CollapsibleTrigger flex={1}>
                  <XStack items="center" gap={4}>
                    <Text
                      fontSize={fontSize.sm}
                      lineHeight={fontSize.sm}
                      fontWeight={fontWeight.medium}
                    >
                      {t("settings.eet.attempt.xmlSize", {
                        size: formatByteSize(
                          new TextEncoder().encode(xml).length,
                          locale
                        ),
                      })}
                    </Text>
                    <CollapsibleChevron color="muted-foreground" />
                  </XStack>
                </CollapsibleTrigger>
                <Button
                  variant="ghost"
                  size="icon"
                  iconStart={Copy}
                  aria-label={t("paymentDetail.copy", { label: title })}
                  onPress={() =>
                    void copyToClipboard(xml, {
                      copied: t("paymentDetail.copied"),
                      failed: t("paymentDetail.copyError"),
                    })
                  }
                />
                <Button
                  variant="ghost"
                  size="icon"
                  iconStart={Share2}
                  aria-label={t("settings.eet.attempt.share", {
                    label: title,
                  })}
                  onPress={() => void share(xml)}
                />
              </XStack>
              <CollapsibleContent pt={12}>
                <ReadableXml xml={xml} />
              </CollapsibleContent>
            </Collapsible>
          )}
        </CardContent>
      </Card>
    </Section>
  )
}

/** Laid out only once opened: `CollapsibleContent` mounts it then. */
function ReadableXml({ xml }: { readonly xml: string }) {
  return (
    <Text
      fontSize={fontSize.xs}
      lineHeight={fontSize.xs}
      select="text"
      style={{ fontFamily: "monospace" }}
    >
      {formatXmlForReading(xml)}
    </Text>
  )
}
