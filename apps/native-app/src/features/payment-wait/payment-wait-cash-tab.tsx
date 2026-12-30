import Banknote from "lucide-react-native/icons/banknote"
import { Text, View } from "tamagui"
import { Icon } from "../../components/ui/icon.tsx"
import { useTranslation } from "../../hooks/use-translation.ts"
import { fontSize, fontWeight, shape } from "../../theme/tokens.ts"
import { PaymentBoxCard, PaymentBoxPreparing } from "./payment-wait-box.tsx"

export function CashPaymentTab({
  hasRegister,
  payable,
}: {
  readonly hasRegister: boolean
  readonly payable: boolean
}) {
  const { t } = useTranslation()

  if (!hasRegister && payable)
    return <PaymentBoxPreparing label={t("paymentWait.preparing.cash")} />
  if (!hasRegister)
    return (
      <PaymentBoxCard>
        <Text
          maxW={288}
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          color="muted-foreground"
          text="center"
        >
          {t("paymentWait.cashPaid.unavailable")}
        </Text>
      </PaymentBoxCard>
    )
  return (
    <PaymentBoxCard>
      <View
        w={72}
        h={72}
        mb={8}
        items="center"
        justify="center"
        rounded={shape.pill}
        bg="neutral-soft"
      >
        <Icon icon={Banknote} size={32} />
      </View>
      <Text
        fontSize={fontSize.lg}
        lineHeight={fontSize.lg}
        fontWeight={fontWeight.semibold}
        text="center"
      >
        {t("paymentWait.cashPaid.prompt")}
      </Text>
    </PaymentBoxCard>
  )
}
