import type { MethodPolicy } from "@payky/core/modules/method-policy/method-policy-types"
import type { CurrentMethodPolicies } from "@payky/core/modules/method-policy/method-policy-utils"

/** The one policy every group has, or `null` while they differ. */
export const commonPolicy = (
  policies: CurrentMethodPolicies
): MethodPolicy | null => {
  const [first = null, ...others] = new Set(Object.values(policies))
  return others.length === 0 ? first : null
}
