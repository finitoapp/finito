import { ok, type Task } from "@evolu/common"
import type { DateDep, EvoluOwnerDep } from "@payky/core/deps"
import { saveEetProductionFrom } from "@payky/core/modules/eet/eet-actions"
import {
  setLegalEntity,
  switchDocumentsOff,
} from "@payky/core/modules/legal-entity/legal-entity-actions"
import type { MethodPolicy } from "@payky/core/modules/method-policy/method-policy-types"
import type { EvoluDep } from "@payky/core/modules/shared/evolu-deps"
import { DateStringSchema } from "@payky/core/modules/shared/schema"
import {
  completeIdentityAndSwitchDocumentsOn,
  setPolicyFromTheStart,
} from "@payky/core/testing/documents"

export const setUpDocumentsForE2e =
  (account: {
    readonly vatPayer: boolean
    readonly switchOn: boolean
    /**
     * Every group's EET policy from the start (eet/0019), with production open
     * since 2020 (eet/0018) as the core's `configureEet` has it; left unset
     * otherwise, which asks.
     */
    readonly eetPolicy?: MethodPolicy
    /**
     * Every group's document policy from the start, `always` when left out
     * as the core's test accounts have it; `null` leaves it unset, which
     * asks and offers next time (tax-document/0027).
     */
    readonly documentPolicy?: MethodPolicy | null
  }): Task<void, never, EvoluDep & EvoluOwnerDep & DateDep> =>
  async (run) => {
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: account.vatPayer }))
    if (account.switchOn) {
      await completeIdentityAndSwitchDocumentsOn(run, account)
    } else {
      await run.ok(switchDocumentsOff())
    }
    if (account.eetPolicy !== undefined) {
      await setPolicyFromTheStart(run, "eet", account.eetPolicy)
      await run.ok(saveEetProductionFrom(DateStringSchema.decode("2020-01-01")))
    }
    return ok()
  }
