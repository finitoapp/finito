import type { BillWithStats } from "@payky/app-shared/pos-overview"
import type { BillId } from "@payky/core/modules/bill/bill-types"
import { Text, View, XStack, YStack } from "tamagui"
import { Badge } from "../../components/ui/badge.tsx"
import { VerticalNav } from "../../components/vertical-nav.tsx"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { fontSize, fontWeight, shape } from "../../theme/tokens.ts"
import { billRowDisplay } from "./table-display.ts"
import { detailColors } from "./table-tile.tsx"

/**
 * Open bills as one block of rows (navigation/0016): the bills on no table,
 * or a table's in its sheet and panel. A row reads its name or number, a
 * payment under way, the pieces and how long it has been open, and its
 * total; it opens the bill. `avatars` leads each with the name's initials
 * (or its number), for the list a counter sells from.
 */
export function OpenBillList({
  rows,
  now,
  avatars = false,
  onOpen,
  title,
}: {
  readonly rows: ReadonlyArray<BillWithStats>
  readonly now: number
  readonly avatars?: boolean
  readonly onOpen: (billId: BillId) => void
  /** Already translated: a heading above the block. */
  readonly title?: string
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  return (
    <VerticalNav
      title={title}
      items={rows.map((row) => {
        const bill = billRowDisplay({ row, now, t, locale })
        return {
          id: bill.billId,
          kind: "button" as const,
          onPress: () => onOpen(bill.billId),
          // The bill's name alone, as the chips before it, which e2e flows
          // and a screen reader find it by.
          accessibilityLabel: bill.title,
          icon: avatars ? (
            <View
              w={36}
              h={36}
              shrink={0}
              rounded={shape.pill}
              bg={bill.numbered ? "neutral-soft" : "primary-20"}
              items="center"
              justify="center"
            >
              <Text
                fontSize={fontSize.xs}
                lineHeight={fontSize.xs}
                fontWeight={fontWeight.bold}
                color={bill.numbered ? "color" : "accent-text"}
              >
                {bill.avatar}
              </Text>
            </View>
          ) : undefined,
          label: (
            <YStack gap={2}>
              <XStack items="center" gap={8}>
                <Text
                  shrink={1}
                  minW={0}
                  numberOfLines={1}
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                  fontWeight={fontWeight.semibold}
                >
                  {bill.title}
                </Text>
                {bill.badgeLabel === undefined ? null : (
                  <Badge
                    variant="ghost"
                    bg="info"
                    labelColor="on-info"
                    label={bill.badgeLabel}
                  />
                )}
              </XStack>
              <Text
                fontSize={fontSize.xs}
                lineHeight={fontSize.xs}
                fontVariant={["tabular-nums"]}
                fontWeight={
                  bill.detailTone === "muted"
                    ? fontWeight.normal
                    : fontWeight.bold
                }
                color={detailColors[bill.detailTone]}
              >
                {bill.detail}
              </Text>
            </YStack>
          ),
          action: (
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              fontWeight={fontWeight.semibold}
              fontVariant={["tabular-nums"]}
            >
              {bill.amount}
            </Text>
          ),
        }
      })}
    />
  )
}
