import { ok, type Task } from "@evolu/common"

import type { EvoluOwnerDep } from "../../deps.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import {
  removeUndefinedValues,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import type { EstablishmentRow } from "./establishment.ts"
import { establishmentId } from "./establishment-utils.ts"

/** Saves only the parts given; `null` clears one. */
export const saveEstablishmentAddress =
  (
    values: Partial<
      Pick<EstablishmentRow, "addressLine" | "city" | "postalCode">
    >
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
