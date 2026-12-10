import { err, ok, type Result, sqliteTrue, type Task } from "@evolu/common"

import type { DateDep, EvoluOwnerDep, FetchDep } from "../../deps.ts"
import { defineError } from "../../error.ts"
import {
  type ComgateClientError,
  type ComgateClosingFailedError,
  type ComgateTerminalApiDep,
  closeComgateTerminal,
} from "../../integrations/comgate/comgate-terminal-client.ts"
import {
  interpretSwitchioClosureResult,
  type SwitchioClosure,
  type SwitchioClosureDep,
  type SwitchioClosureError,
  type SwitchioNativeRestoredClosure,
} from "../../switchio.ts"
import {
  cardSwitchioAccountByIdQuery,
  cardSwitchioAccountQuery,
} from "../account/account-queries.ts"
import type { AccountId } from "../account/account-types.ts"
import {
  cardSwitchioProtocol,
  comgateCredentialsOf,
} from "../account/account-utils.ts"
import type { DeviceId } from "../device/device-types.ts"
import {
  type CardSwitchioNotComgateError,
  type ComgateLoginMissingError,
  createCardSwitchioNotComgateError,
  createComgateLoginMissingError,
} from "../payment/payment-errors.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import {
  createRowId,
  removeUndefinedValues,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import {
  type FiatCurrency,
  Integer,
  NonEmptyString255,
  NonNegativeInteger,
  TimestampMs,
} from "../shared/schema.ts"
import { cardSwitchioClosureByIdQuery } from "./card-switchio-closure-queries.ts"
import { CardSwitchioClosureId } from "./card-switchio-closure-types.ts"
import {
  createCardSwitchioClosureId,
  createComgateClosureId,
} from "./card-switchio-closure-utils.ts"

const createCardSwitchioClosureAccountNotFoundError = defineError(
  "CardSwitchioClosureAccountNotFound"
)()
export type CardSwitchioClosureAccountNotFoundError = ReturnType<
  typeof createCardSwitchioClosureAccountNotFoundError
>

export type CloseCardSwitchioBatchError =
  | CardSwitchioClosureAccountNotFoundError
  | SwitchioClosureError

/** A closure as it was recorded: the terminal's totals and what this app added. */
export interface RecordedCardSwitchioClosure extends SwitchioClosure {
  readonly id: CardSwitchioClosureId
  readonly accountId: AccountId
  readonly deviceId: DeviceId
  readonly currency: FiatCurrency
  readonly closedAt: TimestampMs
}

/** The card account a closure is recorded under, in its currency. */
interface CardSwitchioClosureAccount {
  readonly id: AccountId
  readonly currency: FiatCurrency
}

/** Reads the card account at closing time: its currency is the closure's. */
const loadCardSwitchioAccount =
  (): Task<
    CardSwitchioClosureAccount,
    CardSwitchioClosureAccountNotFoundError,
    EvoluDep
  > =>
  async (run) => {
    const [row] = await run.deps.evolu.loadQuery(cardSwitchioAccountQuery)
    if (row === undefined || row.isDeleted === sqliteTrue) {
      return err(createCardSwitchioClosureAccountNotFoundError())
    }
    return ok({ id: row.id, currency: row.currency })
  }

/**
 * Writes one closed batch as the row `id`, the closure's own id minted
 * before the terminal was launched, so the same closure recorded twice
 * leaves one row (payment/0008); the second time returns the first record
 * untouched, keeping its `closedAt`, which orders the history and bounds a
 * closure's window.
 *
 * `account` is the card account as it was read before the terminal was
 * launched, never read again here: the batch is closed at the bank by now,
 * so a card account switched off meanwhile must not lose the record.
 */
const recordCardSwitchioClosure =
  ({
    id,
    closure,
    deviceId,
    account,
  }: {
    readonly id: CardSwitchioClosureId
    readonly closure: SwitchioClosure
    readonly deviceId: DeviceId
    readonly account: Result<
      CardSwitchioClosureAccount,
      CardSwitchioClosureAccountNotFoundError
    >
  }): Task<
    RecordedCardSwitchioClosure,
    CardSwitchioClosureAccountNotFoundError,
    EvoluDep & EvoluOwnerDep & DateDep
  > =>
  async (run) => {
    const [existing] = await run.deps.evolu.loadQuery(
      cardSwitchioClosureByIdQuery(id)
    )
    if (existing !== undefined) {
      return ok({
        ...closure,
        id,
        accountId: existing.accountId,
        deviceId,
        currency: existing.currency,
        closedAt: existing.closedAt,
      })
    }

    if (!account.ok) return account

    const recorded: RecordedCardSwitchioClosure = {
      ...closure,
      id,
      accountId: account.value.id,
      deviceId,
      currency: account.value.currency,
      closedAt: TimestampMs(run.deps.date.now().getTime()),
    }

    await runMutationWithCompletion((options) =>
      run.deps.evolu.upsert(
        "cardSwitchioClosure",
        removeUndefinedValues({
          id: recorded.id,
          accountId: recorded.accountId,
          deviceId,
          currency: recorded.currency,
          batchNumber: NonNegativeInteger(closure.batchNumber),
          shiftNumber: NonNegativeInteger(closure.shiftNumber),
          debitsCount: NonNegativeInteger(closure.debitsCount),
          debitsAmount: Integer(closure.debitsAmount),
          creditsCount: NonNegativeInteger(closure.creditsCount),
          creditsAmount: Integer(closure.creditsAmount),
          adjsCount: NonNegativeInteger(closure.adjsCount),
          adjsAmount: Integer(closure.adjsAmount),
          terminalDateTime:
            closure.terminalDateTime === null
              ? null
              : NonEmptyString255(closure.terminalDateTime.slice(0, 255)),
          closedAt: recorded.closedAt,
        }),
        { ...options, owner: run.deps.evoluOwner }
      )
    )

    return ok(recorded)
  }

const recordClosureResult =
  ({
    id,
    result,
    deviceId,
    account,
  }: {
    /** The closure's id; derived from its totals when none was stored. */
    readonly id: CardSwitchioClosureId | null
    readonly result: Result<SwitchioClosure, SwitchioClosureError>
    readonly deviceId: DeviceId
    readonly account: Result<
      CardSwitchioClosureAccount,
      CardSwitchioClosureAccountNotFoundError
    >
  }): Task<
    RecordedCardSwitchioClosure,
    CloseCardSwitchioBatchError,
    EvoluDep & EvoluOwnerDep & DateDep
  > =>
  async (run) => {
    if (!result.ok) {
      run.deps.console.warn("[switchio] Batch closure failed", result.error)
      return result
    }
    return await run(
      recordCardSwitchioClosure({
        id:
          id ??
          createCardSwitchioClosureId({ deviceId, closure: result.value }),
        closure: result.value,
        deviceId,
        account,
      })
    )
  }

/**
 * Closes the batch of the SwitchioPay terminal on this phone and records it
 * when it succeeds (payment/0008). A failed or unreadable result is returned
 * as it came and writes nothing.
 */
export const closeCardSwitchioBatch =
  ({
    deviceId,
  }: {
    readonly deviceId: DeviceId
  }): Task<
    RecordedCardSwitchioClosure,
    CloseCardSwitchioBatchError,
    EvoluDep & EvoluOwnerDep & DateDep & SwitchioClosureDep
  > =>
  async (run) => {
    const account = await run(loadCardSwitchioAccount())
    if (!account.ok) return account

    const id = createRowId<"CardSwitchioClosure">()
    const result = await run.deps.switchioClosure.close({ closureId: id })
    return await run(recordClosureResult({ id, result, deviceId, account }))
  }

const parseStoredClosureId = (
  closureId: string | null
): CardSwitchioClosureId | null => {
  if (closureId === null) return null
  const parsed = CardSwitchioClosureId.safeParse(closureId)
  return parsed.success ? parsed.data : null
}

/**
 * Records a closure result whose promise was lost when Android killed the
 * app while SwitchioPay was in the foreground, as the row of the closure id
 * stored with it. A result stored by a build that minted no closure id is
 * recorded under one derived from its totals, as that build did. Nothing
 * read the card account before this closure in this process, so it is read
 * now.
 */
export const recordRestoredCardSwitchioClosure =
  ({
    restored,
    deviceId,
  }: {
    readonly restored: SwitchioNativeRestoredClosure
    readonly deviceId: DeviceId
  }): Task<
    RecordedCardSwitchioClosure,
    CloseCardSwitchioBatchError,
    EvoluDep & EvoluOwnerDep & DateDep
  > =>
  async (run) =>
    await run(
      recordClosureResult({
        id: parseStoredClosureId(restored.closureId),
        result: interpretSwitchioClosureResult(restored),
        deviceId,
        account: await run(loadCardSwitchioAccount()),
      })
    )

export type CloseComgateCardTerminalError =
  | CardSwitchioClosureAccountNotFoundError
  | CardSwitchioNotComgateError
  | ComgateLoginMissingError
  | ComgateClientError
  | ComgateClosingFailedError

/**
 * Closes the batch of the card account's Comgate terminal and records it
 * when Comgate reports it closed (comgate/0007). Any device of the account
 * that reaches Comgate may run it; `deviceId` is the one that did. The
 * closure is the terminal's, under its login, and its id derives from the
 * login and Comgate's batch number, so the same answer written twice is one
 * row. Of Comgate's totals per currency only the account's currency is
 * kept (none means nothing was taken in it); the others are logged. A
 * failure writes nothing and is never retried here: closing again is
 * staff's call.
 */
export const closeComgateCardTerminal =
  ({
    accountId,
    deviceId,
  }: {
    readonly accountId: AccountId
    readonly deviceId: DeviceId
  }): Task<
    CardSwitchioClosureId,
    CloseComgateCardTerminalError,
    EvoluDep & EvoluOwnerDep & DateDep & ComgateTerminalApiDep & FetchDep
  > =>
  async (run) => {
    const { evolu } = run.deps
    const [account] = await evolu.loadQuery(
      cardSwitchioAccountByIdQuery(accountId)
    )
    if (account === undefined) {
      return err(createCardSwitchioClosureAccountNotFoundError())
    }
    if (cardSwitchioProtocol(account) !== "comgate") {
      return err(createCardSwitchioNotComgateError({ id: accountId }))
    }
    const credentials = comgateCredentialsOf(account)
    if (credentials === null) {
      return err(createComgateLoginMissingError({ id: accountId }))
    }

    const closing = await run(closeComgateTerminal(credentials))
    if (!closing.ok) {
      run.deps.console.warn("[comgate] Terminal closing failed", closing.error)
      return closing
    }
    const { batchNumber, batchData } = closing.value
    const others = batchData.filter(({ curr }) => curr !== account.currency)
    if (others.length > 0) {
      run.deps.console.info(
        "[comgate] Closed totals in other currencies than the account's",
        others
      )
    }

    const id = createComgateClosureId({
      terminalId: credentials.login,
      batchNumber,
    })
    const [existing] = await evolu.loadQuery(cardSwitchioClosureByIdQuery(id))
    if (existing !== undefined) return ok(id)

    const totals = batchData.find(({ curr }) => curr === account.currency)
    await runMutationWithCompletion((options) =>
      evolu.upsert(
        "cardSwitchioClosure",
        {
          id,
          accountId,
          deviceId,
          currency: account.currency,
          batchNumber: NonNegativeInteger(batchNumber),
          shiftNumber: null,
          debitsCount: NonNegativeInteger(totals?.debitsCount ?? 0),
          debitsAmount: Integer(totals?.debitsAmount ?? 0),
          creditsCount: NonNegativeInteger(totals?.creditsCount ?? 0),
          creditsAmount: Integer(totals?.creditsAmount ?? 0),
          adjsCount: null,
          adjsAmount: null,
          terminalDateTime: null,
          terminalId: NonEmptyString255(credentials.login),
          closedAt: TimestampMs(run.deps.date.now().getTime()),
        },
        { ...options, owner: run.deps.evoluOwner }
      )
    )
    return ok(id)
  }
