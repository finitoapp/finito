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
import { useId, useState } from "react"
import { Button } from "@/components/ui/button.tsx"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field.tsx"
import { Input } from "@/components/ui/input.tsx"
import { useLocale } from "@/hooks/use-locale.ts"
import { useTranslation } from "@/hooks/use-translation.ts"
import { formatMoney } from "@/lib/format-utils.ts"

export function SaleDialog({
  question,
  open,
  onOpenChange,
  onSell,
}: {
  readonly question: SaleQuestion | null
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly onSell: (question: SaleQuestion, sale: Sale) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {question !== null && (
          <SaleForm
            question={question}
            onSell={(sale) => {
              onSell(question, sale)
              onOpenChange(false)
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function SaleForm({
  question,
  onSell,
}: {
  readonly question: SaleQuestion
  readonly onSell: (sale: Sale) => void
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const id = useId()
  const [text, setText] = useState(() => prefilledAnswer(question, locale))
  const { priceError, quantityError, sale } = readAnswer(question, text)
  const { catalogItem } = question
  const unit = unitLabel(catalogItem.unit, t)

  return (
    <form
      className="contents"
      onSubmit={(event) => {
        event.preventDefault()
        if (sale !== null) onSell(sale)
      }}
    >
      <DialogHeader>
        <DialogTitle>{getStaffDisplayName(catalogItem)}</DialogTitle>
        <DialogDescription>{t(saleDescriptionKey(question))}</DialogDescription>
      </DialogHeader>
      <FieldGroup>
        {question.asksName && (
          <Field>
            <FieldLabel htmlFor={`${id}-name`}>
              {t("catalog.items.form.name.label")}
            </FieldLabel>
            <Input
              id={`${id}-name`}
              autoComplete="off"
              autoFocus
              maxLength={255}
              value={text.name}
              onChange={(event) =>
                setText({ ...text, name: event.currentTarget.value })
              }
            />
          </Field>
        )}
        {question.asksPrice && (
          <Field data-invalid={priceError !== null}>
            <FieldLabel htmlFor={`${id}-price`}>
              {isDiscountPrice(catalogItem.unitAmount)
                ? t("catalog.items.form.discount.label")
                : t("bill.sale.price.label", { unit })}
            </FieldLabel>
            <Input
              id={`${id}-price`}
              inputMode="decimal"
              autoComplete="off"
              autoFocus={!question.asksName}
              aria-invalid={priceError !== null}
              value={text.price}
              onChange={(event) =>
                setText({ ...text, price: event.currentTarget.value })
              }
            />
            <FieldError>
              {priceError === null ? null : t(priceError)}
            </FieldError>
          </Field>
        )}
        {question.asksQuantity && (
          <Field data-invalid={quantityError !== null}>
            <FieldLabel htmlFor={`${id}-quantity`}>
              {t("bill.brick.quantity.input.aria")}
            </FieldLabel>
            <div className="flex items-center gap-2">
              <Input
                id={`${id}-quantity`}
                inputMode={catalogItem.unit === null ? "numeric" : "decimal"}
                autoComplete="off"
                autoFocus={!question.asksName && !question.asksPrice}
                aria-invalid={quantityError !== null}
                value={text.quantity}
                onChange={(event) => {
                  const quantity = event.currentTarget.value
                  if (isQuantityText(quantity, catalogItem.unit))
                    setText({ ...text, quantity })
                }}
              />
              <span className="text-sm text-muted-foreground">{unit}</span>
            </div>
            <FieldError>
              {quantityError === null ? null : t(quantityError)}
            </FieldError>
          </Field>
        )}
      </FieldGroup>
      <p className="flex justify-between text-sm font-medium">
        <span>{t("bill.summary.total")}</span>
        <span className="tabular-nums">
          {sale === null
            ? "–"
            : formatMoney(
                { value: sale.total, currency: catalogItem.currency },
                locale
              )}
        </span>
      </p>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>
          {t("bill.brick.quantity.cancel")}
        </DialogClose>
        <Button type="submit" disabled={sale === null}>
          {t("bill.brick.quantity.confirm")}
        </Button>
      </DialogFooter>
    </form>
  )
}
