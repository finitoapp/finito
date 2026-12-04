import { Children, isValidElement, type ReactNode } from "react"
import { View, XStack } from "tamagui"
import { Card, CardContent, CardHeader } from "../../../components/ui/card.tsx"
import { FieldGroup } from "../../../components/ui/field.tsx"
import { VerticalNavTitle } from "../../../components/vertical-nav.tsx"

/** The currency select after a price field, wide enough for "CZK". */
export const CURRENCY_SELECT_WIDTH = 96

/**
 * A section of an item's form, its create and edit screens alike: a card of
 * its own on a phone; in the dialog over the catalog editor
 * (navigation/0014) its fields straight on the dialog's surface, where
 * `DetailFrame` draws every card flat. A `title` heads it as a settings
 * group is headed, small, muted and in capitals.
 */
export function ItemFormSection({
  title,
  children,
}: {
  /** Already translated. */
  readonly title?: string
  readonly children: ReactNode
}) {
  return (
    <Card>
      {title === undefined ? null : (
        <CardHeader>
          <VerticalNavTitle px={0} pt={0} pb={0} role="heading" aria-level={3}>
            {title}
          </VerticalNavTitle>
        </CardHeader>
      )}
      <CardContent>
        <FieldGroup>{children}</FieldGroup>
      </CardContent>
    </Card>
  )
}

/**
 * Fields side by side while each gets 240 of the row, stacked one under
 * another where it does not (a phone); a lone field takes the whole row.
 */
export function ItemFormRow({ children }: { readonly children: ReactNode }) {
  return (
    <XStack flexWrap="wrap" gap={16}>
      {Children.toArray(children).map((child) =>
        isValidElement(child) ? (
          <View key={child.key} flexBasis={240} grow={1} minW={0}>
            {child}
          </View>
        ) : null
      )}
    </XStack>
  )
}
