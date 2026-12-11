import { ok, sqliteTrue, type Task } from "@evolu/common"

import type { EvoluOwnerDep } from "../../deps.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import {
  removeUndefinedValues,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import type { NonEmptyString255 } from "../shared/schema.ts"
import type { EstablishmentRow } from "./establishment.ts"
import { establishmentId } from "./establishment-utils.ts"

const upsertEstablishment =
  (
    values: Partial<Omit<EstablishmentRow, "id">>
  ): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    await runMutationWithCompletion((options) =>
      run.deps.evolu.upsert(
        "establishment",
        removeUndefinedValues({ id: establishmentId, ...values }),
        { ...options, owner: run.deps.evoluOwner }
      )
    )
    return ok()
  }

/** Saves only the parts given; `null` clears one. */
export const saveEstablishmentAddress = (
  values: Partial<Pick<EstablishmentRow, "addressLine" | "city" | "postalCode">>
): Task<void, never, EvoluDep & EvoluOwnerDep> => upsertEstablishment(values)

/**
 * Switches printing the premises on documents on or off
 * (business-identity/0007). The address is kept either way.
 */
export const setEstablishmentPrinting = (
  print: boolean
): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  upsertEstablishment({ printOnDocuments: print ? sqliteTrue : null })

/**
 * Saves an address picked from ARES's premises or typed whole, and switches
 * printing it on in the same write (business-identity/0007).
 */
export const printEstablishmentAddress = (address: {
  readonly addressLine: NonEmptyString255
  readonly city: NonEmptyString255
  readonly postalCode: NonEmptyString255
}): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  upsertEstablishment({ ...address, printOnDocuments: sqliteTrue })
