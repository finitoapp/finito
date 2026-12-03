import { err, ok, sqliteFalse, sqliteTrue, type Task } from "@evolu/common"

import type { DateDep, EvoluOwnerDep } from "../../deps.ts"
import { defineError } from "../../error.ts"
import { settingsQuery } from "../app-settings/app-settings-queries.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import {
  removeUndefinedValues,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import { type NonEmptyString255, TimestampMs } from "../shared/schema.ts"
import type { LegalEntityRow } from "./legal-entity.ts"
import { legalEntityQuery } from "./legal-entity-queries.ts"
import type { CountryCode } from "./legal-entity-types.ts"
import {
  documentsAreOn,
  isVatPayer,
  legalEntityId,
  missingIdentityValues,
  type RequiredIdentityValue,
} from "./legal-entity-utils.ts"

const createIdentityIncompleteError = defineError("IdentityIncomplete")<{
  readonly missing: ReadonlyArray<RequiredIdentityValue>
}>()
export type IdentityIncompleteError = ReturnType<
  typeof createIdentityIncompleteError
>

const createIdentityValueEmptiedError = defineError("IdentityValueEmptied")<{
  readonly emptied: ReadonlyArray<RequiredIdentityValue>
}>()
export type IdentityValueEmptiedError = ReturnType<
  typeof createIdentityValueEmptiedError
>

const createVatPayerWithoutDicError = defineError("VatPayerWithoutDic")()
export type VatPayerWithoutDicError = ReturnType<
  typeof createVatPayerWithoutDicError
>

const createDocumentsAreOnError = defineError("DocumentsAreOn")()
export type DocumentsAreOnError = ReturnType<typeof createDocumentsAreOnError>

const loadEntityWhoseDocumentsAreOn =
  (): Task<LegalEntityRow | undefined, never, EvoluDep> => async (run) => {
    const [[entity], [settings]] = await Promise.all([
      run.deps.evolu.loadQuery(legalEntityQuery),
      run.deps.evolu.loadQuery(settingsQuery),
    ])
    return ok(documentsAreOn(entity, settings) ? entity : undefined)
  }

export const requireDocumentsOff =
  (): Task<void, DocumentsAreOnError, EvoluDep> => async (run) =>
    (await run.ok(loadEntityWhoseDocumentsAreOn())) === undefined
      ? ok()
      : err(createDocumentsAreOnError())

/**
 * Upserts the singleton `legalEntity` row — always writes both
 * fields together so neither can be left stale. The public name is left as
 * it is.
 */
export const setLegalEntity =
  (input: {
    readonly country: CountryCode | null
    readonly vatPayer: boolean | null
  }): Task<typeof legalEntityId, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evoluOwner } = run.deps

    await runMutationWithCompletion((options) =>
      run.deps.evolu.upsert(
        "legalEntity",
        {
          id: legalEntityId,
          country: input.country,
          vatPayer:
            input.vatPayer === null
              ? null
              : input.vatPayer
                ? sqliteTrue
                : sqliteFalse,
        },
        { ...options, owner: evoluOwner }
      )
    )
    return ok(legalEntityId)
  }

export const setGuardedLegalEntity =
  (input: {
    readonly country: CountryCode | null
    readonly vatPayer: boolean
  }): Task<
    typeof legalEntityId,
    DocumentsAreOnError | VatPayerWithoutDicError,
    EvoluDep & EvoluOwnerDep
  > =>
  async (run) => {
    const entity = await run.ok(loadEntityWhoseDocumentsAreOn())
    if (entity !== undefined) {
      if (input.country !== entity.country) {
        return err(createDocumentsAreOnError())
      }
      const becomesVatPayer = input.vatPayer && !isVatPayer(entity)
      if (becomesVatPayer && entity.dic === null) {
        return err(createVatPayerWithoutDicError())
      }
    }
    return await run(setLegalEntity(input))
  }

export type BusinessIdentityValues = Partial<
  Pick<
    LegalEntityRow,
    | "legalName"
    | "legalNameAddition"
    | "seatStreet"
    | "seatTown"
    | "seatPostalCode"
    | "ico"
    | "dic"
    | "registerEntry"
    | "establishmentAddress"
  >
>

const requiredValuesTheSaveEmpties = (
  entity: LegalEntityRow,
  values: BusinessIdentityValues
): ReadonlyArray<RequiredIdentityValue> => {
  const missingBefore = missingIdentityValues(entity)
  return missingIdentityValues({
    ...entity,
    ...removeUndefinedValues(values),
  }).filter((value) => !missingBefore.includes(value))
}

export const saveBusinessIdentity =
  (
    values: BusinessIdentityValues
  ): Task<void, IdentityValueEmptiedError, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const entity = await run.ok(loadEntityWhoseDocumentsAreOn())
    if (entity !== undefined) {
      const emptied = requiredValuesTheSaveEmpties(entity, values)
      if (emptied.length > 0) {
        return err(createIdentityValueEmptiedError({ emptied }))
      }
    }

    await runMutationWithCompletion((options) =>
      run.deps.evolu.upsert(
        "legalEntity",
        removeUndefinedValues({ id: legalEntityId, ...values }),
        { ...options, owner: run.deps.evoluOwner }
      )
    )
    return ok()
  }

export const switchDocumentsOn =
  (): Task<void, IdentityIncompleteError, EvoluDep & EvoluOwnerDep & DateDep> =>
  async (run) => {
    const [entity] = await run.deps.evolu.loadQuery(legalEntityQuery)
    const missing = missingIdentityValues(entity)
    if (missing.length > 0) {
      return err(createIdentityIncompleteError({ missing }))
    }
    const alreadyOn =
      entity !== undefined && entity.documentsIssuedFrom !== null
    if (alreadyOn) return ok()

    await runMutationWithCompletion((options) =>
      run.deps.evolu.upsert(
        "legalEntity",
        {
          id: legalEntityId,
          documentsIssuedFrom: TimestampMs(run.deps.date.now().getTime()),
        },
        { ...options, owner: run.deps.evoluOwner }
      )
    )
    return ok()
  }

export const switchDocumentsOff =
  (): Task<void, never, EvoluDep & EvoluOwnerDep> => async (run) => {
    await runMutationWithCompletion((options) =>
      run.deps.evolu.upsert(
        "legalEntity",
        { id: legalEntityId, documentsIssuedFrom: null },
        { ...options, owner: run.deps.evoluOwner }
      )
    )
    return ok()
  }

/**
 * Stores the business's public name (onboarding/0016); `null` clears it.
 * Publishing it as the Nostr profile name is the caller's.
 */
export const setLegalEntityPublicName =
  (input: {
    readonly publicName: NonEmptyString255 | null
  }): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    await runMutationWithCompletion((options) =>
      run.deps.evolu.upsert(
        "legalEntity",
        { id: legalEntityId, publicName: input.publicName },
        { ...options, owner: run.deps.evoluOwner }
      )
    )
    return ok()
  }

/**
 * Takes the published profile's name as the public name while the account
 * has none: accounts named before the name was stored here keep it
 * (onboarding/0016). A stored name, even one differing from the profile,
 * stays; the profile editor shows the difference.
 */
export const adoptPublishedPublicName =
  (input: {
    readonly name: NonEmptyString255
  }): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const [entity] = await run.deps.evolu.loadQuery(legalEntityQuery)
    if (entity !== undefined && entity.publicName !== null) return ok()
    return run(setLegalEntityPublicName({ publicName: input.name }))
  }
