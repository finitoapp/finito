import { derivePaymentDetailState } from "@payky/app-shared/activity-detail"
import { paymentMethodLabelKey } from "@payky/app-shared/activity-labels"
import { formatTime } from "@payky/app-shared/format-date"
import {
  paymentDetailQuery,
  paymentReconciliationsQuery,
} from "@payky/core/modules/payment/payment-queries"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { Integer } from "@payky/core/modules/shared/schema"
import { tablesQuery } from "@payky/core/modules/table/table-queries"
import { router } from "expo-router"
import Check from "lucide-react-native/icons/check"
import { type ReactNode, Suspense, useEffect, useMemo, useState } from "react"
import { Animated, StyleSheet } from "react-native"
import { Text, View, XStack, YStack } from "tamagui"
import { AmountFigure } from "../../components/amount-figure.tsx"
import { Screen, screenPaddingX } from "../../components/screen.tsx"
import { Button } from "../../components/ui/button.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney, formatMoneyParts } from "../../lib/format-money.ts"
import { hapticConfirm } from "../../platform/haptics.ts"
import { isReduceMotionEnabled } from "../../platform/reduce-motion.ts"
import { edge, fontSize, fontWeight, shape } from "../../theme/tokens.ts"
import { paymentMethodIcon } from "../shared/payment-method-display.ts"
import { useEetSettings } from "../shared/use-eet-settings.ts"
import { PaidDocument } from "./paid-document.tsx"
import { paidMoneyOf } from "./paid-summary.ts"

const goHome = () => router.dismissTo("/")

/**
 * The Paid screen (design/0012), shown from the derived status, so a
 * reopened paid payment shows it too, or from the Spark sync job's signal
 * before the status turns paid: the check, the amount and how it came,
 * then what the cashier does next with the money (the change to hand back,
 * the tip inside the amount) and with the document, and "Back to terminal"
 * pinned at the bottom under the thumb, the payment detail a quiet link
 * under it.
 */
export function Paid({ paymentId }: { readonly paymentId: PaymentId }) {
  const { t } = useTranslation()
  usePreloadEvoluQueries(
    useMemo(
      () => [
        paymentDetailQuery(paymentId),
        paymentReconciliationsQuery(paymentId),
        tablesQuery,
      ],
      [paymentId]
    )
  )
  useEffect(() => hapticConfirm(), [])

  return (
    <Screen
      footer={
        <YStack gap={4} px={screenPaddingX} pt={12} pb={16}>
          <Button
            size="lg"
            h={64}
            w="100%"
            label={t("paymentWait.back")}
            onPress={goHome}
          />
          <Button
            variant="ghost"
            w="100%"
            label={t("paymentWait.detail")}
            onPress={() =>
              router.push({
                pathname: "/activity/[paymentId]",
                params: { paymentId },
              })
            }
          />
        </YStack>
      }
    >
      <YStack gap={24} pt={32} testID="payment-paid-panel">
        <PaidHero paymentId={paymentId} />
        <Suspense fallback={null}>
          <PaidDocument paymentId={paymentId} />
        </Suspense>
      </YStack>
    </Screen>
  )
}

/**
 * The check, popping in on its halo, the amount and how it came. The Spark
 * signal can show Paid before Evolu commits the payment (see
 * `useAwaitedPaymentSignal`), so a payment not read yet shows the check and
 * title alone.
 */
function PaidHero({ paymentId }: { readonly paymentId: PaymentId }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const [payment] = useEvoluQuery(paymentDetailQuery(paymentId)).data
  const reconciliations = useEvoluQuery(
    paymentReconciliationsQuery(paymentId)
  ).data
  const tables = useEvoluQuery(tablesQuery).data
  const { isSandboxActive } = useEetSettings()
  const [entrance] = useState(() => new Animated.Value(0))
  useEffect(() => {
    if (isReduceMotionEnabled()) {
      entrance.setValue(1)
      return
    }
    Animated.spring(entrance, {
      toValue: 1,
      friction: 6,
      tension: 80,
      useNativeDriver: true,
    }).start()
  }, [entrance])

  const state =
    payment === undefined
      ? null
      : derivePaymentDetailState({ payment, reconciliations, now: new Date() })
  const tableName =
    payment === undefined || payment.tableId === null
      ? null
      : (tables.find((table) => table.id === payment.tableId)?.name ?? null)
  const headline =
    payment === undefined
      ? null
      : formatMoneyParts(
          { value: payment.amount, currency: payment.currency },
          locale
        )
  const money =
    payment === undefined || state === null
      ? null
      : paidMoneyOf({
          amount: payment.amount,
          cashReceivedAmount: payment.cashReceivedAmount,
          receivedTipAmount: state.receivedTipAmount,
        })
  const format = (value: number) =>
    payment === undefined
      ? ""
      : formatMoney(
          { value: Integer(value), currency: payment.currency },
          locale
        )

  return (
    <YStack gap={24}>
      <YStack items="center">
        <View w={104} h={104} items="center" justify="center">
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                opacity: entrance,
                transform: [
                  {
                    scale: entrance.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.5, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            <View
              flex={1}
              rounded={shape.pill}
              bg="success-fill"
              opacity={0.18}
            />
          </Animated.View>
          <Animated.View
            style={{
              transform: [
                {
                  scale: entrance.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.3, 1],
                  }),
                },
              ],
            }}
          >
            <View
              w={72}
              h={72}
              rounded={shape.pill}
              bg="success-fill"
              items="center"
              justify="center"
            >
              <Icon
                icon={Check}
                size={40}
                strokeWidth={3}
                color="success-foreground"
              />
            </View>
          </Animated.View>
        </View>
        <Text
          mt={16}
          fontSize={fontSize.base}
          lineHeight={fontSize.base}
          fontWeight={fontWeight.bold}
          color="success"
          role="heading"
        >
          {t("paymentWait.paid")}
        </Text>
        {headline === null ? null : (
          <AmountFigure
            size="xl"
            align="center"
            number={headline.number}
            unit={headline.unit}
            unitFirst={headline.unitFirst}
            label={headline.text}
          />
        )}
        {payment === undefined || state === null ? null : (
          <XStack
            mt={8}
            gap={8}
            items="center"
            justify="center"
            flexWrap="wrap"
          >
            {state.paymentMethodKinds.map((kind) => (
              <XStack
                key={kind}
                gap={6}
                items="center"
                h={28}
                px={10}
                rounded={shape.pill}
                bg="neutral-soft"
              >
                <Icon icon={paymentMethodIcon[kind]} size={16} />
                <Text
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                  fontWeight={fontWeight.semibold}
                >
                  {t(paymentMethodLabelKey[kind])}
                </Text>
              </XStack>
            ))}
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
            >
              {[tableName, formatTime(new Date(payment.createdAt), locale)]
                .filter((part) => part !== null)
                .join(" · ")}
            </Text>
          </XStack>
        )}
        {isSandboxActive ? (
          <Text
            mt={8}
            maxW={288}
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
            text="center"
          >
            {t("paymentWait.eetSandbox")}
          </Text>
        ) : null}
      </YStack>
      {money === null || money.change === null ? null : (
        <PaidMoneyCard tone="change" testID="paid-change">
          <YStack flex={1} gap={2}>
            <Text
              fontSize={fontSize.base}
              lineHeight={fontSize.base}
              fontWeight={fontWeight.bold}
            >
              {t("paymentWait.change.title")}
            </Text>
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
            >
              {t("paymentWait.change.received", {
                amount: format(money.change.received),
              })}
            </Text>
          </YStack>
          <Text
            fontSize={fontSize["3xl"]}
            lineHeight={fontSize["3xl"]}
            fontWeight={fontWeight.bold}
          >
            {format(money.change.change)}
          </Text>
        </PaidMoneyCard>
      )}
      {money === null || money.tip === null ? null : (
        <PaidMoneyCard tone="plain" testID="paid-tip">
          <YStack flex={1} gap={8}>
            <PaidMoneyRow
              label={t("paymentWait.spend")}
              value={format(money.tip.spend)}
            />
            <PaidMoneyRow
              label={t("paymentDetail.tipAmount")}
              value={`+ ${format(money.tip.tip)}`}
              strong
            />
          </YStack>
        </PaidMoneyCard>
      )}
    </YStack>
  )
}

function PaidMoneyCard({
  tone,
  testID,
  children,
}: {
  readonly tone: "change" | "plain"
  readonly testID: string
  readonly children: ReactNode
}) {
  return (
    <XStack
      items="center"
      gap={12}
      px={16}
      py={14}
      rounded={shape.card}
      bg={tone === "change" ? "tile-primary-15" : "card"}
      {...edge("block")}
      testID={testID}
    >
      {children}
    </XStack>
  )
}

function PaidMoneyRow({
  label,
  value,
  strong = false,
}: {
  readonly label: string
  readonly value: string
  readonly strong?: boolean
}) {
  return (
    <XStack justify="space-between" gap={12}>
      <Text
        fontSize={fontSize.base}
        lineHeight={fontSize.base}
        color="muted-foreground"
      >
        {label}
      </Text>
      <Text
        fontSize={fontSize.base}
        lineHeight={fontSize.base}
        fontWeight={strong ? fontWeight.bold : fontWeight.normal}
        {...(strong ? { color: "success" } : {})}
      >
        {value}
      </Text>
    </XStack>
  )
}
