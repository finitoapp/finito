import { useEetSending } from "@payky/app-shared/use-eet-sending"
import type { IssuedDocument } from "@payky/core/modules/tax-document/tax-document-utils"
import QrCodeIcon from "lucide-react-native/icons/qr-code"
import { useEffect, useEffectEvent, useState } from "react"
import { ActivityIndicator, Linking, Text as RNText } from "react-native"
import { Text, useTheme, View, XStack } from "tamagui"
import { CopyLink } from "../../components/copy-link.tsx"
import { QrCode } from "../../components/qr-code.tsx"
import { Button } from "../../components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog.tsx"
import { useTranslation } from "../../hooks/use-translation.ts"
import { fontSize, radius } from "../../theme/tokens.ts"
import { useDocumentLink } from "./use-document-link.ts"

/**
 * "Digital receipt" beside the printout (document-link/0001): publishes the
 * document and shows its link as a QR for the customer's phone. Waits for
 * the EET answer as the printout does. Pressed again, it publishes again and
 * gives the same link; a press while a publish runs only reopens the dialog.
 */
export function DocumentLinkButton({
  issued,
  tile = false,
  publishNow = false,
}: {
  readonly issued: IssuedDocument
  /** A tile beside the printout's on the Paid screen (document-link/0008). */
  readonly tile?: boolean
  /**
   * Publishes as a press would, once it turns true: the Paid screen's
   * "Receipt to phone" pressed before the document was issued
   * (design/0020), passed on when it is issued and EET has answered.
   */
  readonly publishNow?: boolean
}) {
  const { t } = useTranslation()
  const sending = useEetSending(issued)
  const documentLink = useDocumentLink()
  const [open, setOpen] = useState(false)
  const { state } = documentLink

  const publish = () => {
    setOpen(true)
    void documentLink.publish(issued)
  }
  const publishPressedEarlier = useEffectEvent(publish)
  useEffect(() => {
    if (publishNow) publishPressedEarlier()
  }, [publishNow])

  return (
    <>
      <Button
        {...(tile
          ? { flex: 1, h: 80, flexDirection: "column" }
          : { w: "100%" })}
        size="lg"
        variant="secondary"
        iconStart={QrCodeIcon}
        label={t(
          sending && !tile
            ? "paymentDetail.taxDocument.sendingToEet"
            : "paymentDetail.taxDocument.digitalReceipt.toPhone"
        )}
        disabled={sending}
        onPress={publish}
      />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent closeLabel={t("dialog.close")}>
          <DialogHeader>
            <DialogTitle>
              {t("paymentDetail.taxDocument.digitalReceipt")}
            </DialogTitle>
          </DialogHeader>
          {state === null || state.type === "publishing" ? (
            <Publishing />
          ) : state.type === "published" ? (
            <>
              {/* White around the code whatever the theme, a wide quiet
                  zone for a phone scanning the terminal's screen. */}
              <View
                w="100%"
                aspectRatio={1}
                rounded={radius.xl}
                p={16}
                style={{ backgroundColor: "#fff" }}
                testID="document-link-qr"
              >
                <QrCode value={state.url} />
              </View>
              <DialogDescription text="center">
                {t("paymentDetail.taxDocument.digitalReceipt.scan")}
              </DialogDescription>
              <DocumentLinkUrl url={state.url} />
            </>
          ) : (
            <DialogDescription>{t(state.messageKey)}</DialogDescription>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              label={t("dialog.close")}
              onPress={() => setOpen(false)}
            />
            {state?.type === "failed" ? (
              <Button
                label={t("paymentDetail.taxDocument.digitalReceipt.retry")}
                onPress={publish}
              />
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

/** The link under the QR: opens on a tap, selectable, with a Copy button. */
function DocumentLinkUrl({ url }: { readonly url: string }) {
  const { t } = useTranslation()
  const theme = useTheme()
  return (
    <XStack gap="3" items="center">
      <RNText
        selectable
        accessibilityRole="link"
        onPress={() => void Linking.openURL(url)}
        style={{
          flex: 1,
          fontSize: 12,
          lineHeight: 16,
          color: theme.color.val,
          textDecorationLine: "underline",
        }}
        testID="document-link-url"
      >
        {url}
      </RNText>
      <CopyLink
        value={url}
        aria-label={t("paymentDetail.taxDocument.digitalReceipt.copyLink")}
        copied={t("paymentDetail.taxDocument.digitalReceipt.linkCopied")}
        failed={t("paymentDetail.taxDocument.digitalReceipt.linkCopyFailed")}
      />
    </XStack>
  )
}

function Publishing() {
  const { t } = useTranslation()
  const theme = useTheme()
  return (
    <XStack items="center" gap={8} py={16} aria-live="polite">
      <ActivityIndicator size="small" color={theme["muted-foreground"].val} />
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        color="muted-foreground"
      >
        {t("paymentDetail.taxDocument.digitalReceipt.sending")}
      </Text>
    </XStack>
  )
}
