import type { EetPolicyWarning } from "@payky/core/modules/eet/eet-utils"
import {
  type MethodGroup,
  type MethodPolicy,
  methodGroups,
} from "@payky/core/modules/method-policy/method-policy-types"
import type { CurrentMethodPolicies } from "@payky/core/modules/method-policy/method-policy-utils"

export interface MethodPolicyView {
  /** The one policy every group has, or `null` while they differ or are unset. */
  readonly all: MethodPolicy | null
  /** `unset` while no group has a policy, `mixed` while the groups differ. */
  readonly allState: "same" | "mixed" | "unset"
  /** Each group's policy, `null` while unset (it asks, settings/0013). */
  readonly groups: ReadonlyArray<{
    readonly group: MethodGroup
    readonly policy: MethodPolicy | null
  }>
}

/** What the per-group policy rows show for each group's current policy. */
export const methodPolicyView = (
  policies: CurrentMethodPolicies
): MethodPolicyView => {
  const groups = methodGroups.map((group) => ({
    group,
    policy: policies[group] ?? null,
  }))
  const distinct = new Set(groups.map(({ policy }) => policy))
  const [only] = distinct
  if (distinct.size === 1 && only !== undefined)
    return {
      all: only,
      allState: only === null ? "unset" : "same",
      groups,
    }
  return { all: null, allState: "mixed", groups }
}

/** What the policy's choice cards select: one policy for all, or per method. */
export type PolicyChoice = MethodPolicy | "perMethod"

/**
 * The choice card selected (settings/0013): "per payment method" while the
 * groups differ or the merchant picked it, else the one policy every group
 * has, and none while no group has one.
 */
export const policyChoice = (
  view: MethodPolicyView,
  perMethodPicked: boolean
): PolicyChoice | null =>
  perMethodPicked || view.allState === "mixed" ? "perMethod" : view.all

/**
 * The EET screen's warnings (eet/0021): whether documents being off makes
 * reporting idle, and the groups whose rows are disabled since their
 * payments get no document by themselves.
 */
export const eetWarningView = (
  warnings: ReadonlyArray<EetPolicyWarning>
): {
  readonly documentsOff: boolean
  readonly documentNever: ReadonlySet<MethodGroup>
} => ({
  documentsOff: warnings.some(({ type }) => type === "documentsOff"),
  documentNever: new Set(
    warnings.flatMap((warning) =>
      warning.type === "documentNever" ? [warning.group] : []
    )
  ),
})
