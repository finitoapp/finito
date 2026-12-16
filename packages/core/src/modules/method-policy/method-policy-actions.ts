import { type MutationOptions, ok, type Task } from "@evolu/common"

import type { DateDep, EvoluOwnerDep } from "../../deps.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import { runMutationWithCompletion } from "../shared/evolu-utils.ts"
import { TimestampMs } from "../shared/schema.ts"
import {
  type MethodGroup,
  type MethodPolicy,
  type MethodPolicySubject,
  methodGroups,
} from "./method-policy-types.ts"

interface MethodPolicyChoice {
  readonly subject: MethodPolicySubject
  readonly group: MethodGroup | "all"
  readonly policy: MethodPolicy
}

/** Inserts one change per group the choice names ("all" names each). */
export const insertMethodPolicyChanges = (
  { evolu, evoluOwner }: EvoluDep & EvoluOwnerDep,
  {
    subject,
    group,
    policy,
    effectiveFrom,
  }: MethodPolicyChoice & { readonly effectiveFrom: TimestampMs },
  options: MutationOptions
): void => {
  for (const methodGroup of group === "all" ? methodGroups : [group]) {
    evolu.insert(
      "methodPolicyChange",
      { subject, methodGroup, policy, effectiveFrom },
      { ...options, owner: evoluOwner }
    )
  }
}

/**
 * Sets the document or EET policy of one group, or of every group, from
 * now on (tax-document/0027): a payment settled earlier keeps the policy
 * it settled under. Used by the settings, the EET setup and the "next
 * time" step.
 */
export const saveMethodPolicy =
  (
    choice: MethodPolicyChoice
  ): Task<void, never, EvoluDep & EvoluOwnerDep & DateDep> =>
  async (run) => {
    const effectiveFrom = TimestampMs(run.deps.date.now().getTime())
    await runMutationWithCompletion((options) => {
      insertMethodPolicyChanges(run.deps, { ...choice, effectiveFrom }, options)
    })
    return ok()
  }
