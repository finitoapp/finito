import { isQuantityText } from "@payky/app-shared/quantity-entry"
import {
  prefilledAnswer,
  readAnswer,
  type Sale,
  type SaleQuestion,
  saleDescriptionKey,
} from "@payky/app-shared/sale-question"
import { unitLabel } from "@payky/app-shared/unit-labels"
import {
  getStaffDisplayName,
  isDiscountPrice,
} from "@payky/core/modules/catalog-item/catalog-item-utils"
import { useState } from "react"
import { Keyboard } from "react-native"
import { Text, XStack } from "tamagui"
import { Button } from "../../components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog.tsx"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "../../components/ui/field.tsx"
import { Input } from "../../components/ui/input.tsx"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"

export function SaleDialog({
  question,
  onClose,
  onSell,
}: {
  readonly question: SaleQuestion | null
  readonly onClose: () => void
  readonly onSell: (question: SaleQuestion, sale: Sale) => void
}) {
  const close = () => {
    Keyboard.dismiss()
    onClose()
  }

  return (
    <Dialog
      open={question !== null}
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      {question === null ? null : (
        <SaleForm
          question={question}
          onClose={close}
          onSell={(sale) => {
            onSell(question, sale)
            close()
          }}
        />
      )}
    </Dialog>
  )
}

function SaleForm({
  question,
  onClose,
  onSell,
}: {
  readonly question: SaleQuestion
  readonly onClose: () => void
  readonly onSell: (sale: Sale) => void
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const [text, setText] = useState(() => prefilledAnswer(question, locale))
  const { priceError, quantityError, sale } = readAnswer(question, text)
  const { catalogItem } = question
  const unit = unitLabel(catalogItem.unit, t)

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{getStaffDisplayName(catalogItem)}</DialogTitle>
        <DialogDescription>{t(saleDescriptionKey(question))}</DialogDescription>
      </DialogHeader>
      <FieldGroup>
        {question.asksName ? (
          <Field>
            <FieldLabel>{t("catalog.items.form.name.label")}</FieldLabel>
            <Input
              autoComplete="off"
              autoFocus
              maxLength={255}
              value={text.name}
              onChangeText={(name) => setText({ ...text, name })}
            />
          </Field>
        ) : null}
        {question.asksPrice ? (
          <Field>
            <FieldLabel>
              {isDiscountPrice(catalogItem.unitAmount)
                ? t("catalog.items.form.discount.label")
                : t("bill.sale.price.label", { unit })}
            </FieldLabel>
            <Input
              keyboardType="decimal-pad"
              autoComplete="off"
              autoFocus={!question.asksName}
              invalid={priceError !== null}
              value={text.price}
              onChangeText={(price) => setText({ ...text, price })}
            />
            <FieldError>
              {priceError === null ? undefined : t(priceError)}
            </FieldError>
          </Field>
        ) : null}
        {question.asksQuantity ? (
          <Field>
            <FieldLabel>{t("bill.brick.quantity.input.aria")}</FieldLabel>
            <XStack items="center" gap={8}>
              <Input
                flex={1}
                keyboardType={
                  catalogItem.unit === null ? "number-pad" : "decimal-pad"
                }
                autoComplete="off"
                autoFocus={!question.asksName && !question.asksPrice}
                invalid={quantityError !== null}
                value={text.quantity}
                onChangeText={(quantity) => {
                  if (isQuantityText(quantity, catalogItem.unit))
                    setText({ ...text, quantity })
                }}
              />
              <Text
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                color="muted-foreground"
              >
                {unit}
              </Text>
            </XStack>
            <FieldError>
              {quantityError === null ? undefined : t(quantityError)}
            </FieldError>
          </Field>
        ) : null}
      </FieldGroup>
      <XStack justify="space-between">
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.medium}
        >
          {t("bill.summary.total")}
        </Text>
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.medium}
          fontVariant={["tabular-nums"]}
        >
          {sale === null
            ? "–"
            : formatMoney(
                { value: sale.total, currency: catalogItem.currency },
                locale
              )}
        </Text>
      </XStack>
      <DialogFooter>
        <Button
          variant="outline"
          label={t("bill.brick.quantity.cancel")}
          onPress={onClose}
        />
        <Button
          label={t("bill.brick.quantity.confirm")}
          disabled={sale === null}
          onPress={() => {
            if (sale !== null) onSell(sale)
          }}
        />
      </DialogFooter>
    </DialogContent>
  )
}
