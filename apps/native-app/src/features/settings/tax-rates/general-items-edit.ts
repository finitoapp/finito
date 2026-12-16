import { err, ok, type Result } from "@evolu/common"
import type { NonEmptyString255 } from "@payky/core/modules/shared/schema"
import {
  type EditableGeneralItems,
  type GeneralItemNamesError,
  joinGeneralItemNames,
} from "@payky/core/modules/tax-document/tax-document-line-utils"
import type { TaxRateId } from "@payky/core/modules/tax-rate/tax-rate-types"

/** A general item where it is stored: its rate and its place in the rate's names. */
export interface GeneralItemPlace {
  readonly taxRateId: TaxRateId
  readonly index: number
}

/**
 * Where a general item stands now, found by its rate and name: an edit opened
 * on one place must not land on another item after a sync or a drag moved
 * it. `undefined` once it is gone.
 */
export const findGeneralItem = (
  rates: ReadonlyArray<EditableGeneralItems>,
  taxRateId: TaxRateId,
  name: string
): GeneralItemPlace | undefined => {
  const index =
    rates.find((rate) => rate.taxRateId === taxRateId)?.names.indexOf(name) ??
    -1
  return index === -1 ? undefined : { taxRateId, index }
}

export interface GeneralItemEdit {
  readonly from?: GeneralItemPlace
  readonly to?: { readonly taxRateId: TaxRateId; readonly name: string }
}

/**
 * The rates an edit of one general item changes, each with the names it is
 * left with, for `setGeneralItemNames`: `from` is the item edited (none when
 * one is added), `to` the rate and name it ends with (none when it is
 * deleted). Renamed within its rate it keeps its place; moved to another
 * rate it becomes that rate's last. A rate the edit leaves as it was is not
 * written, so a rate still on its defaults keeps them.
 */
export const changeGeneralItem = (
  rates: ReadonlyArray<EditableGeneralItems>,
  edit: GeneralItemEdit
): Result<
  ReadonlyArray<{
    readonly id: TaxRateId
    readonly names: NonEmptyString255 | ""
  }>,
  GeneralItemNamesError
> => {
  const { from, to } = edit
  const changes: Array<{
    readonly id: TaxRateId
    readonly names: NonEmptyString255 | ""
  }> = []
  for (const rate of rates) {
    const isFrom = from?.taxRateId === rate.taxRateId
    const isTo = to?.taxRateId === rate.taxRateId
    if (!isFrom && !isTo) continue
    const kept =
      isFrom && from !== undefined && !isTo
        ? rate.names.toSpliced(from.index, 1)
        : rate.names
    const names =
      to === undefined || !isTo
        ? kept
        : isFrom && from !== undefined
          ? kept.with(from.index, to.name.trim())
          : [...kept, to.name.trim()]
    if (
      names.length === rate.names.length &&
      names.every((name, index) => name === rate.names[index])
    )
      continue
    const joined = joinGeneralItemNames(names)
    if (!joined.ok) return err(joined.error)
    changes.push({ id: rate.taxRateId, names: joined.value })
  }
  return ok(changes)
}

/** `list` with its `index`th entry swapped with the next or the previous one; `undefined` at an end. */
export const moveByOne = <T>(
  list: ReadonlyArray<T>,
  index: number,
  offset: -1 | 1
): ReadonlyArray<T> | undefined => {
  const entry = list[index]
  const neighbour = list[index + offset]
  if (entry === undefined || neighbour === undefined) return undefined
  return list.with(index, neighbour).with(index + offset, entry)
}
