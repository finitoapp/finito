import type { ReactNode } from "react"
import { ActivityIndicator, useWindowDimensions } from "react-native"
import { Text, YStack } from "tamagui"
import { filledCodePaddingY } from "../../components/copyable-qr-code.tsx"
import { screenPaddingX } from "../../components/screen.tsx"
import {
  control,
  edge,
  edgeWidth,
  fontSize,
  maxWidth,
  radius,
} from "../../theme/tokens.ts"

const smallestCodeSize = 200
const codeLinkHeight = control.md
const smallestBoxHeight =
  smallestCodeSize + 2 * filledCodePaddingY + codeLinkHeight + 2 * edgeWidth
const smallestCardHeight = 160

/**
 * The layout alone sizes it: the box grows from `smallestBoxHeight` up to its
 * own width. The smallest side is a `minH`, since Yoga ignores a `flexBasis`
 * in a scroll's content.
 */
export function PaymentBox({
  minH = smallestBoxHeight,
  children,
}: {
  readonly minH?: number
  readonly children: ReactNode
}) {
  const windowWidth = useWindowDimensions().width
  const squareHeight = Math.min(windowWidth, maxWidth.xl) - 2 * screenPaddingX
  return (
    <YStack w="100%" flexBasis={0} grow={1} minH={minH} maxH={squareHeight}>
      {children}
    </YStack>
  )
}

export function PaymentBoxCard({ children }: { readonly children: ReactNode }) {
  return (
    <PaymentBox minH={smallestCardHeight}>
      <YStack
        flex={1}
        items="center"
        justify="center"
        gap={8}
        p={16}
        rounded={radius.xl}
        bg="card"
        {...edge("block")}
      >
        {children}
      </YStack>
    </PaymentBox>
  )
}

export function PaymentBoxPreparing({ label }: { readonly label: string }) {
  return (
    <PaymentBoxCard>
      <ActivityIndicator />
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        color="muted-foreground"
      >
        {label}
      </Text>
    </PaymentBoxCard>
  )
}
