import type { LockManagerDep } from "@evolu/common"

import type { EvoluOwnerDep } from "../deps.ts"
import type { EvoluDep } from "../modules/shared/evolu-deps.ts"
import { createInProcessLockManager } from "../runtime/in-process-lock-manager.ts"

/**
 * The app Evolu deps nearly every action test runs with: the client, the
 * owner it writes as, and a lock manager for the Tasks that number under
 * one (payment/0039). Spread it into a test's deps object next to whatever
 * fakes that test adds, instead of spelling them out each time.
 */
export const evoluTestDeps = (
  evolu: EvoluDep["evolu"]
): EvoluDep & EvoluOwnerDep & LockManagerDep => ({
  evolu,
  evoluOwner: evolu.appOwner,
  lockManager: createInProcessLockManager(),
})
