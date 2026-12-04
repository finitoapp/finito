import { decimalAmountToMinorUnits } from "@payky/core/modules/shared/money"
import {
  type ItemNaming,
  nameChoice,
  netOfNamedItems,
  type PaidLines,
} from "@payky/core/modules/tax-document/tax-document-line-utils"
import type { ItemChoice } from "@payky/core/modules/tax-document/tax-document-types"
import { useState } from "react"
import type { TranslationKey } from "./i18n/resources.ts"

type LineToName = PaidLines["goods"][number]

interface LineEntry {
  readonly pieces: string
  readonly amount: string
}

const noEntry: LineEntry = { pieces: "", amount: "" }

export const lineKey = (line: LineToName): string => line.itemId ?? line.name

const wholePieces = (text: string): number | null => {
  const digits = text.trim()
  return /^\d+$/u.test(digits) && Number(digits) > 0 ? Number(digits) : null
}

const choiceOf = (line: LineToName, entry: LineEntry): ItemChoice | null => {
  const pieces = wholePieces(entry.pieces)
  if (pieces !== null) {
    return { by: "pieces", itemId: line.itemId, quantity: pieces }
  }
  const amount = decimalAmountToMinorUnits({
    currency: "CZK",
    value: entry.amount,
  })
  return amount === null ? null : { by: "amount", itemId: line.itemId, amount }
}

export const useItemChoices = (naming: ItemNaming) => {
  const [entries, setEntries] = useState<ReadonlyMap<string, LineEntry>>(
    new Map()
  )
  const entryOf = (line: LineToName): LineEntry =>
    entries.get(lineKey(line)) ?? noEntry
  const enter = (line: LineToName, entry: LineEntry) =>
    setEntries((current) => new Map(current).set(lineKey(line), entry))
  const typed = (line: LineToName): boolean => {
    const entry = entryOf(line)
    return entry.pieces.trim() !== "" || entry.amount.trim() !== ""
  }
  const unreadable = naming.left.filter(
    (line) => typed(line) && choiceOf(line, entryOf(line)) === null
  )
  const chosen = naming.left.flatMap((line) => {
    const choice = choiceOf(line, entryOf(line))
    return choice === null
      ? []
      : [{ key: lineKey(line), choice, named: nameChoice(naming, choice) }]
  })
  const named = chosen.flatMap((entry) =>
    entry.named === null ? [] : [entry.named]
  )
  const stillToName = naming.goods - netOfNamedItems(named)
  const lineError = (line: LineToName): TranslationKey | null => {
    if (unreadable.includes(line)) {
      return "paymentDetail.taxDocument.items.notAChoice"
    }
    return chosen.some(
      (entry) => entry.key === lineKey(line) && entry.named === null
    )
      ? "paymentDetail.taxDocument.items.moreThanLeft"
      : null
  }

  return {
    piecesOf: (line: LineToName) => entryOf(line).pieces,
    amountOf: (line: LineToName) => entryOf(line).amount,
    changePieces: (line: LineToName, pieces: string) =>
      enter(line, { ...noEntry, pieces }),
    changeAmount: (line: LineToName, amount: string) =>
      enter(line, { ...noEntry, amount }),
    lineError,
    choices: chosen.map((entry) => entry.choice),
    stillToName,
    canSave:
      unreadable.length === 0 &&
      chosen.length > 0 &&
      named.length === chosen.length &&
      stillToName === 0,
  }
}
