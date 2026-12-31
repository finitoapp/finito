import { formatAddressGroups } from "@payky/app-shared/format-text"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type { AccountId } from "@payky/core/modules/account/account-types"
import { activeFioPluginsQuery } from "@payky/core/modules/fio-plugin/fio-plugin-queries"
import { activeMonetaPluginsQuery } from "@payky/core/modules/moneta-plugin/moneta-plugin-queries"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { czechIbanToBban } from "@payky/core/modules/shared/iban-utils"
import { router } from "expo-router"
import Check from "lucide-react-native/icons/check"
import Ellipsis from "lucide-react-native/icons/ellipsis"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { useState } from "react"
import { ActivityIndicator, useWindowDimensions } from "react-native"
import { Text, XStack, YStack } from "tamagui"
import { CopyableQrCode } from "../../components/copyable-qr-code.tsx"
import { DetailRow } from "../../components/detail-row.tsx"
import { screenPaddingX } from "../../components/screen.tsx"
import { Button } from "../../components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { fontSize, fontWeight, maxWidth, shape } from "../../theme/tokens.ts"
import { useMonetaPaymentWatch } from "./use-moneta-payment-watch.ts"

interface MonetaPaymentWatchProps {
  readonly paymentId: PaymentId
  /** The bank account the transfer goes to. */
  readonly accountId: AccountId
  readonly createdAt: string | null
  /** The payment is still waiting for money. */
  readonly payable: boolean
}

/**
 * What the bank's check of the transfer has to say: `waiting` while the
 * transfer can still arrive and a bank reports it by itself, the account
 * having a FIO token (the sync job polls it) or a MONETA one; `warningKey`
 * when MONETA does not check it, which staff must know.
 */
function useBankWatch(props: MonetaPaymentWatchProps) {
  const fioPlugins = useEvoluQuery(activeFioPluginsQuery).data
  const monetaPlugins = useEvoluQuery(activeMonetaPluginsQuery).data
  const { result, statusKey } = useMonetaPaymentWatch(props)
  const warningKey =
    result === undefined || result === "answered" ? null : statusKey
  const watched =
    fioPlugins.some(
      ({ accountId, tokens }) =>
        accountId === props.accountId && tokens.length > 0
    ) || monetaPlugins.some(({ accountId }) => accountId === props.accountId)
  return {
    waiting: props.payable && watched && warningKey === null,
    warningKey,
    unauthorized: result === "unauthorized",
  }
}

function BankWatchWarning({
  warningKey,
  unauthorized,
}: {
  readonly warningKey: TranslationKey
  readonly unauthorized: boolean
}) {
  const { t } = useTranslation()
  return (
    <XStack w="100%" maxW={maxWidth.md} items="center" gap={8} role="alert">
      <Icon icon={TriangleAlert} size={16} color="warning" />
      <Text
        flex={1}
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        color="warning"
      >
        {t(warningKey)}
      </Text>
      {unauthorized ? (
        <Button
          variant="link"
          label={t("nav.settings")}
          aria-label={t("paymentWait.monetaWatch.openSettings")}
          onPress={() => {
            router.push("/settings/payment-accounts/iban/moneta-plugin")
          }}
        />
      ) : null}
    </XStack>
  )
}

/** The smallest the QR gets before the screen scrolls instead. */
const minQrSide = 240

/**
 * The bank QR as wide as the screen, or only as high as the screen has left
 * for it, so the buttons under it stay on a small display (design/0022).
 * The layout alone sizes it: the row grows from `minQrSide` up to its own
 * width, and the QR is as wide as the row is high.
 */
function FittedQrCode({ value }: { readonly value: string }) {
  const windowWidth = useWindowDimensions().width
  // Right at once on a phone; beside the menu's rail its layout corrects it.
  const [width, setWidth] = useState(
    Math.min(windowWidth, maxWidth.xl) - 2 * screenPaddingX
  )
  return (
    <XStack
      w="100%"
      grow={1}
      flexBasis={minQrSide}
      maxH={width}
      justify="center"
      items="stretch"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <CopyableQrCode value={value} fitHeight />
    </XStack>
  )
}

/**
 * The bank QR and the manual "paid" action, as web's `IbanPaymentTab`, but
 * pared down for the counter: the QR in the account's default format alone
 * (`ibanDefaultQrFormat`, no format switch), "I received the transfer" as
 * the main button and "⋯" beside it, a dialog with the transfer's details
 * (variable symbol, account, recipient) and the cancel action, which the
 * page then leaves out. With a FIO or MONETA token on the account the bank
 * reports the transfer by itself: the dialog says the app is waiting for
 * it, and the page speaks only when that check fails (design/0022).
 */
export function IbanPaymentTab({
  paymentId,
  accountId,
  createdAt,
  payable,
  qrPayload,
  iban,
  recipient,
  variableSymbol,
  preparing,
  canMarkPaid,
  pending,
  errorKey,
  onMarkPaid,
  cancelPending,
  onCancel,
}: {
  readonly qrPayload: string | null
  readonly iban: string
  /** Whom the transfer goes to: the profile name, as the QR names it. */
  readonly recipient: string | null
  readonly variableSymbol: string | null
  readonly preparing: boolean
  readonly canMarkPaid: boolean
  readonly pending: boolean
  readonly errorKey: TranslationKey | null
  readonly onMarkPaid: () => void
  readonly cancelPending: boolean
  readonly onCancel: () => void
} & MonetaPaymentWatchProps) {
  const { t } = useTranslation()
  const [detailsOpen, setDetailsOpen] = useState(false)
  const bankWatch = useBankWatch({ paymentId, accountId, createdAt, payable })
  // A Czech account reads as its number/bank code, as the customer types it.
  const czechAccount = czechIbanToBban(iban)

  return (
    <YStack w="100%" grow={1} gap={12} items="center">
      {qrPayload !== null ? (
        <FittedQrCode value={qrPayload} />
      ) : preparing ? (
        <XStack items="center" gap={8}>
          <ActivityIndicator />
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
          >
            {t("paymentWait.preparing.iban")}
          </Text>
        </XStack>
      ) : null}
      {bankWatch.warningKey === null ? null : (
        <BankWatchWarning
          warningKey={bankWatch.warningKey}
          unauthorized={bankWatch.unauthorized}
        />
      )}
      <XStack w="100%" maxW={maxWidth.md} gap={8}>
        <Button
          flex={1}
          size="lg"
          iconStart={Check}
          label={
            pending
              ? t("paymentWait.ibanPaid.pending")
              : t("paymentWait.ibanPaid.action")
          }
          pending={pending}
          disabled={!canMarkPaid || cancelPending}
          onPress={onMarkPaid}
        />
        <Button
          size="icon-lg"
          variant="secondary"
          rounded={shape.control}
          iconStart={Ellipsis}
          aria-label={t("paymentWait.ibanDetails.more")}
          onPress={() => setDetailsOpen(true)}
        />
      </XStack>
      {errorKey === null ? null : (
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.medium}
          color="destructive"
          role="alert"
        >
          {t(errorKey)}
        </Text>
      )}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent closeLabel={t("dialog.close")}>
          <DialogHeader>
            <DialogTitle>{t("paymentWait.ibanDetails.title")}</DialogTitle>
          </DialogHeader>
          {bankWatch.waiting ? (
            <XStack items="center" gap={8} testID="payment-bank-watch">
              <ActivityIndicator size="small" />
              <Text
                flex={1}
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                color="muted-foreground"
              >
                {t("paymentWait.bankWatch.waiting")}{" "}
                {t("paymentWait.bankWatch.automatic")}
              </Text>
            </XStack>
          ) : null}
          <YStack gap={12}>
            {variableSymbol === null ? null : (
              <DetailRow
                label={t("paymentWait.ibanDetails.variableSymbol.label")}
                value={variableSymbol}
              />
            )}
            {czechAccount === null ? (
              <DetailRow
                label={t("paymentWait.ibanDetails.iban.label")}
                value={formatAddressGroups(iban)}
                stacked
              />
            ) : (
              <DetailRow
                label={t("paymentWait.ibanDetails.account.label")}
                value={czechAccount}
              />
            )}
            {recipient === null ? null : (
              <DetailRow
                label={t("paymentWait.ibanDetails.recipient.label")}
                value={recipient}
              />
            )}
          </YStack>
          <Button
            variant="secondary"
            label={t("paymentWait.cancel")}
            pending={cancelPending}
            disabled={pending}
            onPress={() => {
              // Closed first: cancelling may ask for the PIN in a dialog of its own.
              setDetailsOpen(false)
              onCancel()
            }}
          />
        </DialogContent>
      </Dialog>
    </YStack>
  )
}
