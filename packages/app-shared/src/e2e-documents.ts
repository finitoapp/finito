import { ok, type Task } from "@evolu/common"
import type { DateDep, EvoluOwnerDep } from "@payky/core/deps"
import { setFeatureEnabled } from "@payky/core/modules/app-settings/app-settings-actions"
import {
  setLegalEntity,
  switchDocumentsOff,
} from "@payky/core/modules/legal-entity/legal-entity-actions"
import type { EvoluDep } from "@payky/core/modules/shared/evolu-deps"
import { completeIdentityAndSwitchDocumentsOn } from "@payky/core/testing/documents"

export const setUpDocumentsForE2e =
  (account: {
    readonly vatPayer: boolean
    readonly switchOn: boolean
  }): Task<void, never, EvoluDep & EvoluOwnerDep & DateDep> =>
  async (run) => {
    await run.ok(setFeatureEnabled("taxDocumentsEnabled", true))
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: account.vatPayer }))
    if (account.switchOn) {
      await completeIdentityAndSwitchDocumentsOn(run, account)
    } else {
      await run.ok(switchDocumentsOff())
    }
    return ok()
  }
