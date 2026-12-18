import { useState } from "react"
import { isQuantityText, quantityText, readQuantity } from "./quantity-entry.ts"

export const useQuantityText = ({
  quantity,
  unit,
  locale,
  onChange,
}: {
  readonly quantity: number
  readonly unit: string | null
  readonly locale: string
  readonly onChange: (quantity: number) => void
}) => {
  const [typed, setTyped] = useState(() => quantityText(quantity, locale))
  const read = readQuantity(typed, unit)
  const typedMatchesQuantity = (read.quantity ?? 0) === quantity
  return {
    text: typedMatchesQuantity ? typed : quantityText(quantity, locale),
    error: typedMatchesQuantity ? read.error : null,
    changeText: (text: string) => {
      if (!isQuantityText(text, unit)) return
      setTyped(text)
      onChange(readQuantity(text, unit).quantity ?? 0)
    },
  }
}
