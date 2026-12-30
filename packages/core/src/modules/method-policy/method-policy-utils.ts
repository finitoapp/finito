import type { TimestampMs } from "../shared/schema.ts"
import type {
  MethodGroup,
  MethodPolicy,
  MethodPolicyChangeId,
} from "./method-policy-types.ts"

/**
 * What a group without a policy of a subject does: its payments get a
 * document (tax-document/0039) and EET reports them (eet/0032).
 */
const unsetMethodPolicy: MethodPolicy = "always"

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
 * at or before it, the greater id on a tie, and `unsetMethodPolicy` while
 * none is.
 */
export const methodPolicyAt = (
  changes: ReadonlyArray<MethodPolicyChange>,
  group: MethodGroup,
  at: TimestampMs
): MethodPolicy => latestChange(changes, group, at)?.policy ?? unsetMethodPolicy

/** Each group's latest policy, as the settings show it. */
export type CurrentMethodPolicies = Readonly<Record<MethodGroup, MethodPolicy>>

export const currentMethodPolicies = (
  changes: ReadonlyArray<MethodPolicyChange>
): CurrentMethodPolicies => {
  const current = (group: MethodGroup): MethodPolicy =>
    latestChange(changes, group, null)?.policy ?? unsetMethodPolicy
  return {
    cash: current("cash"),
    card: current("card"),
    transfer: current("transfer"),
    bitcoin: current("bitcoin"),
    qerkoPayment: current("qerkoPayment"),
  }
}
