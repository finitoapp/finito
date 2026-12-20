import type { TimestampMs } from "../shared/schema.ts"
import {
  type MethodGroup,
  type MethodPolicy,
  type MethodPolicyChangeId,
  type MethodPolicySubject,
  methodGroups,
} from "./method-policy-types.ts"

/**
 * What a group without a policy of the subject does: a document asks, with
 * "and next time?" (tax-document/0027), while EET reports (eet/0032).
 */
export const unsetMethodPolicy = {
  document: undefined,
  eet: "always",
} as const satisfies Record<MethodPolicySubject, MethodPolicy | undefined>

/** A row of `methodPolicyChangesQuery`. */
export interface MethodPolicyChange {
  readonly id: MethodPolicyChangeId
  readonly methodGroup: MethodGroup
  readonly policy: MethodPolicy
  readonly effectiveFrom: TimestampMs
}

const isLater = (
  change: MethodPolicyChange,
  than: MethodPolicyChange
): boolean =>
  change.effectiveFrom === than.effectiveFrom
    ? change.id > than.id
    : change.effectiveFrom > than.effectiveFrom

const latestChange = (
  changes: ReadonlyArray<MethodPolicyChange>,
  group: MethodGroup,
  at: TimestampMs | null
): MethodPolicyChange | undefined =>
  changes.reduce<MethodPolicyChange | undefined>(
    (latest, change) =>
      change.methodGroup === group &&
      (at === null || change.effectiveFrom <= at) &&
      (latest === undefined || isLater(change, latest))
        ? change
        : latest,
    undefined
  )

/**
 * The policy that decides a payment of `group` settled at `at`
 * (tax-document/0027): the group's change with the latest `effectiveFrom`
 * at or before it, the greater id on a tie. `undefined` while none is: the
 * group was unset then.
 */
export const methodPolicyAt = (
  changes: ReadonlyArray<MethodPolicyChange>,
  group: MethodGroup,
  at: TimestampMs
): MethodPolicy | undefined => latestChange(changes, group, at)?.policy

/**
 * Each group's latest policy, as the settings show it; a group without one
 * takes `unset`, and is unset while that is `undefined`.
 */
export type CurrentMethodPolicies = Partial<Record<MethodGroup, MethodPolicy>>

export const currentMethodPolicies = (
  changes: ReadonlyArray<MethodPolicyChange>,
  unset?: MethodPolicy
): CurrentMethodPolicies =>
  Object.fromEntries(
    methodGroups.flatMap((group) => {
      const policy = latestChange(changes, group, null)?.policy ?? unset
      return policy === undefined ? [] : [[group, policy]]
    })
  )
