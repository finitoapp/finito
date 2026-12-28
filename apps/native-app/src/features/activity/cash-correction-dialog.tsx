import { sqliteTrue } from "@evolu/common"
import { paymentMethodLabelKey } from "@payky/app-shared/activity-labels"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { paymentDocumentsQueries } from "@payky/app-shared/payment-documents"
import { cashRegisterAccountQuery } from "@payky/core/modules/account/account-queries"
import type { CashCorrectableKind } from "@payky/core/modules/account-transaction/account-transaction-types"
import { correctPaymentToCash } from "@payky/core/modules/payment/payment-actions"
import { cashCorrectionOf } from "@payky/core/modules/payment/payment-cash-correction-utils"
import type { CorrectPaymentToCashError } from "@payky/core/modules/payment/payment-errors"
import {
  paymentCardSwitchioByIdQuery,
  paymentReconciliationsQuery,
} from "@payky/core/modules/payment/payment-queries"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { refundsByPaymentIdQuery } from "@payky/core/modules/refund/refund-queries"
import type {
  FiatCurrency,
  NonNegativeInteger,
  TimestampMs,
} from "@payky/core/modules/shared/schema"
import { useAtomValue } from "jotai"
import type { LucideIcon } from "lucide-react-native"
import ArrowRight from "lucide-react-native/icons/arrow-right"
import Check from "lucide-react-native/icons/check"
import Minus from "lucide-react-native/icons/minus"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { useRef, useState } from "react"
import { Text, XStack, YStack } from "tamagui"
import { accountAtom } from "../../atoms/account.ts"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "../../components/ui/alert.tsx"
import { Button } from "../../components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { useRequirePermission } from "../../core/use-access.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useToast } from "../../hooks/use-toast.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { edge, fontSize, fontWeight, shape } from "../../theme/tokens.ts"
import { paymentMethodIcon } from "../shared/payment-method-display.ts"
import { usePaymentDocuments } from "../shared/use-payment-documents.ts"

const correctionErrorKeys = {
  PaymentNotFound: "paymentDetail.notFound",
  PaymentNotCorrectableToCash:
    "paymentDetail.cashCorrection.error.notCorrectable",
  CashRegisterAccountNotFound:
    "paymentDetail.cashCorrection.error.noCashRegister",
} satisfies Record<CorrectPaymentToCashError["type"], TranslationKey>

/** What the money may still turn out to be, and where it is taken off. */
const correctionTextKeys = {
  cardSwitchio: {
    warning: "paymentDetail.cashCorrection.warning.card",
    moves: "paymentDetail.cashCorrection.moves.card",
  },
  iban: {
    warning: "paymentDetail.cashCorrection.warning.transfer",
    moves: "paymentDetail.cashCorrection.moves.transfer",
  },
} satisfies Record<
  CashCorrectableKind,
  { readonly warning: TranslationKey; readonly moves: TranslationKey }
>

interface CorrectablePayment {
  readonly id: PaymentId
  readonly amount: NonNegativeInteger
  readonly tipAmount: NonNegativeInteger
  readonly currency: FiatCurrency
  readonly canceledAt: TimestampMs | null
}

/**
 * What `useCashCorrection` and its dialog read, for the preloads of the
 * screens that offer it.
 */
export const cashCorrectionQueries = (paymentId: PaymentId) =>
  [
    paymentReconciliationsQuery(paymentId),
    paymentCardSwitchioByIdQuery(paymentId),
    refundsByPaymentIdQuery(paymentId),
    cashRegisterAccountQuery,
    ...paymentDocumentsQueries(paymentId),
  ] as const

/**
 * Correcting a payment confirmed by hand to cash (payment/0044,
 * payment/0046), for the screens that offer it: whether it may be, what its
 * open dialog corrects, and the permission asked before the dialog opens.
 * Called by the screen, not in its header: a header that suspends is lifted
 * into its `Screen` again and again (`useLiftInto`).
 */
export function useCashCorrection(
  paymentId: PaymentId,
  /** `undefined` for a payment that is not there. */
  payment: CorrectablePayment | undefined
) {
  const { require } = useRequirePermission()
  // Kept while the dialog is open: the correction itself changes the rows.
  const [fromKind, setFromKind] = useState<CashCorrectableKind | null>(null)
  const reconciliations = useEvoluQuery(
    paymentReconciliationsQuery(paymentId)
  ).data
  const [card] = useEvoluQuery(paymentCardSwitchioByIdQuery(paymentId)).data
  const refunds = useEvoluQuery(refundsByPaymentIdQuery(paymentId)).data
  const [cash] = useEvoluQuery(cashRegisterAccountQuery).data

  const correction =
    payment !== undefined &&
    cash !== undefined &&
    cash.isDeleted !== sqliteTrue &&
    cash.currency === payment.currency
      ? cashCorrectionOf({
          payment,
          reconciliations,
          card,
          refundCount: refunds.length,
        })
      : null

  return {
    canCorrect: correction !== null,
    fromKind,
    close: () => setFromKind(null),
    start: async () => {
      if (correction === null) return
      if (await require("confirm", "access.action.correctToCash")) {
        setFromKind(correction.fromKind)
      }
    },
  }
}

/**
 * "Correct the payment to cash?": what the correction is for and what it
 * does, and what it does not — it only corrects the records, so a card the
 * terminal charged, or a transfer that came, is not returned by it.
 */
export function CashCorrectionDialog({
  payment,
  fromKind,
  onClose,
  onCorrected,
}: {
  readonly payment: CorrectablePayment
  /** What it corrects while it is open, `null` while closed. */
  readonly fromKind: CashCorrectableKind | null
  readonly onClose: () => void
  readonly onCorrected?: () => void
}) {
  return (
    <Dialog
      open={fromKind !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      {fromKind !== null ? (
        <CashCorrectionContent
          payment={payment}
          fromKind={fromKind}
          onClose={onClose}
          onCorrected={onCorrected}
        />
      ) : null}
    </Dialog>
  )
}

function CashCorrectionContent({
  payment,
  fromKind,
  onClose,
  onCorrected,
}: {
  readonly payment: CorrectablePayment
  readonly fromKind: CashCorrectableKind
  readonly onClose: () => void
  readonly onCorrected: (() => void) | undefined
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const toast = useToast()
  const runToast = useRunToast()
  const { device } = useAtomValue(accountAtom)
  const { cashCorrectionNotices } = usePaymentDocuments(payment.id)
  // The correction itself changes what the dialog reads while it closes.
  const [notices] = useState(cashCorrectionNotices)
  const [pending, setPending] = useState(false)
  // Two taps can land before React re-renders `pending`.
  const confirmingRef = useRef(false)

  const correct = async () => {
    if (confirmingRef.current) return
    confirmingRef.current = true
    setPending(true)
    const corrected = await runToast(async (run) => {
      const result = await run(
        correctPaymentToCash({ paymentId: payment.id, deviceId: device.id })
      )
      return result.ok ? undefined : correctionErrorKeys[result.error.type]
    })
    confirmingRef.current = false
    setPending(false)
    onClose()
    if (!corrected) return
    toast.success(t("paymentDetail.cashCorrection.done"))
    onCorrected?.()
  }

  return (
    <DialogContent closeLabel={t("dialog.close")}>
      <DialogHeader>
        <DialogTitle>{t("paymentDetail.cashCorrection.title")}</DialogTitle>
      </DialogHeader>
      <XStack items="center" gap={8}>
        <MethodTile
          icon={paymentMethodIcon[fromKind]}
          label={t(paymentMethodLabelKey[fromKind])}
          replaced
        />
        <Icon icon={ArrowRight} size={20} color="muted-foreground" />
        <MethodTile
          icon={paymentMethodIcon.cashRegister}
          label={t(paymentMethodLabelKey.cashRegister)}
        />
      </XStack>
      <Alert variant="warning" icon={TriangleAlert}>
        <AlertTitle numberOfLines={2}>
          {t("paymentDetail.cashCorrection.warning.title")}
        </AlertTitle>
        <AlertDescription>
          {t(correctionTextKeys[fromKind].warning)}
        </AlertDescription>
      </Alert>
      <YStack gap={8}>
        <Effect
          icon={Check}
          text={t(correctionTextKeys[fromKind].moves, {
            amount: formatMoney(
              { value: payment.amount, currency: payment.currency },
              locale
            ),
          })}
        />
        {notices.map((key) => (
          <Effect key={key} icon={Minus} text={t(key)} />
        ))}
        <Text
          pt={4}
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
        >
          {t("paymentDetail.cashCorrection.irreversible")}
        </Text>
      </YStack>
      {/* The footer stacks from the bottom up: Correct on top, Back under it. */}
      <DialogFooter>
        <Button
          size="lg"
          variant="secondary"
          label={t("paymentDetail.cashCorrection.cancel")}
          disabled={pending}
          onPress={onClose}
        />
        <Button
          size="lg"
          label={t("paymentDetail.cashCorrection.confirm")}
          pending={pending}
          onPress={() => void correct()}
        />
      </DialogFooter>
    </DialogContent>
  )
}

/** One side of the change: the method recorded now, struck out, or the new one. */
function MethodTile({
  icon,
  label,
  replaced = false,
}: {
  readonly icon: LucideIcon
  readonly label: string
  readonly replaced?: boolean
}) {
  const color = replaced ? "muted-foreground" : "foreground"
  return (
    <XStack
      flex={1}
      minW={0}
      items="center"
      gap={8}
      px={12}
      py={12}
      bg="tile"
      {...edge("block")}
      rounded={shape.control}
    >
      <Icon icon={icon} size={16} color={color} />
      <Text
        flex={1}
        numberOfLines={1}
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={fontWeight.semibold}
        color={color}
        textDecorationLine={replaced ? "line-through" : "none"}
      >
        {label}
      </Text>
    </XStack>
  )
}

function Effect({
  icon,
  text,
}: {
  readonly icon: LucideIcon
  readonly text: string
}) {
  return (
    <XStack gap={8}>
      <Icon icon={icon} size={16} color="muted-foreground" />
      <Text flex={1} fontSize={fontSize.sm} lineHeight={fontSize.sm}>
        {text}
      </Text>
    </XStack>
  )
}
