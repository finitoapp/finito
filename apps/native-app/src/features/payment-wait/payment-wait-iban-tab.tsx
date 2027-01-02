import { formatAddressGroups } from "@payky/app-shared/format-text"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type { AccountId } from "@payky/core/modules/account/account-types"
import { activeFioPluginsQuery } from "@payky/core/modules/fio-plugin/fio-plugin-queries"
import { activeMonetaPluginsQuery } from "@payky/core/modules/moneta-plugin/moneta-plugin-queries"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { czechIbanToBban } from "@payky/core/modules/shared/iban-utils"
import { router } from "expo-router"
import Info from "lucide-react-native/icons/info"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { useState } from "react"
import { ActivityIndicator } from "react-native"
import { Text, XStack, YStack } from "tamagui"
import { CopyableQrCode } from "../../components/copyable-qr-code.tsx"
import { DetailRow } from "../../components/detail-row.tsx"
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
import { edge, fontSize, maxWidth, radius } from "../../theme/tokens.ts"
import { PaymentBox, PaymentBoxPreparing } from "./payment-wait-box.tsx"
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
  }
}

function BankWatchWarning({
  warningKey,
}: {
  readonly warningKey: TranslationKey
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
      {warningKey === "paymentWait.monetaWatch.unauthorized" ? (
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

/**
 * The bank QR, pared down for the counter: the QR in the account's default
 * format alone (`ibanDefaultQrFormat`, no format switch).
 * With a FIO or MONETA token on the account the bank reports the transfer
 * by itself: the details say the app is waiting for it, and the page speaks
 * only when that check fails (design/0022).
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
}: {
  readonly qrPayload: string | null
  readonly iban: string | null
  /** Whom the transfer goes to: the profile name, as the QR names it. */
  readonly recipient: string | null
  readonly variableSymbol: string | null
} & MonetaPaymentWatchProps) {
  const { t } = useTranslation()
  const bankWatch = useBankWatch({ paymentId, accountId, createdAt, payable })

  return (
    <YStack w="100%" grow={1} gap={12} items="center">
      {qrPayload === null ? (
        <PaymentBoxPreparing label={t("paymentWait.preparing.iban")} />
      ) : (
        <PaymentBox>
          <YStack
            flex={1}
            items="center"
            rounded={radius.xl}
            bg="card"
            overflow="hidden"
            {...edge("block")}
          >
            <CopyableQrCode value={qrPayload} fill />
            {iban === null ? null : (
              <TransferDetailsAction
                iban={iban}
                recipient={recipient}
                variableSymbol={variableSymbol}
                waitingForBank={bankWatch.waiting}
              />
            )}
          </YStack>
        </PaymentBox>
      )}
      {bankWatch.warningKey === null ? null : (
        <BankWatchWarning warningKey={bankWatch.warningKey} />
      )}
    </YStack>
  )
}

function TransferDetailsAction({
  iban,
  recipient,
  variableSymbol,
  waitingForBank,
}: {
  readonly iban: string
  readonly recipient: string | null
  readonly variableSymbol: string | null
  readonly waitingForBank: boolean
}) {
  const { t } = useTranslation()
  const [detailsOpen, setDetailsOpen] = useState(false)
  // A Czech account reads as its number/bank code, as the customer types it.
  const czechAccount = czechIbanToBban(iban)

  return (
    <>
      <Button
        variant="link"
        iconStart={Info}
        label={t("paymentWait.ibanDetails.more")}
        onPress={() => setDetailsOpen(true)}
      />
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent closeLabel={t("dialog.close")}>
          <DialogHeader>
            <DialogTitle>{t("paymentWait.ibanDetails.title")}</DialogTitle>
          </DialogHeader>
          {waitingForBank ? (
            <XStack items="center" gap={8} testID="payment-bank-watch">
              <ActivityIndicator size="small" />
              <Text
                flex={1}
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                color="muted-foreground"
              >
                {t("paymentWait.bankWatch.waiting")}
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
        </DialogContent>
      </Dialog>
    </>
  )
}
