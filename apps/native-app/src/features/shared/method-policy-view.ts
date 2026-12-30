import type { EetPolicyWarning } from "@payky/core/modules/eet/eet-utils"
import type {
  MethodGroup,
  MethodPolicy,
} from "@payky/core/modules/method-policy/method-policy-types"
import type { CurrentMethodPolicies } from "@payky/core/modules/method-policy/method-policy-utils"

/** The one policy every group has, or `null` while they differ. */
export const commonPolicy = (
  policies: CurrentMethodPolicies
): MethodPolicy | null => {
  const [first = null, ...others] = new Set(Object.values(policies))
  return others.length === 0 ? first : null
}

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
