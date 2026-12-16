import type { MethodGroup } from "../method-policy/method-policy-types.ts"
import {
  currentMethodPolicies,
  type MethodPolicyChange,
  methodPolicyAt,
} from "../method-policy/method-policy-utils.ts"
import type { TimestampMs } from "../shared/schema.ts"
import type { TaxDocumentInput } from "./tax-document-types.ts"

/**
 * Whether a paid payment gets a document (tax-document/0027): staff's answer
 * first, then the policy its group had when it settled. A group unset then
 * asks like "ask".
 */
export type DocumentDecision = "issue" | "declined" | "undecided"

/** Whether a payment that gets a document is reported to EET. */
export type EetDecision = "report" | "skip" | "undecided"

interface PolicyFacts {
  /** The subject's policy changes, `methodPolicyChangesQuery`. */
  readonly changes: ReadonlyArray<MethodPolicyChange>
  readonly group: MethodGroup
  /** When the payment settled, which picks the policy in force. */
  readonly settledAt: TimestampMs
}

const decide = <Yes, No>(
  { changes, group, settledAt }: PolicyFacts,
  answer: "yes" | "no" | undefined,
  yes: Yes,
  no: No
): Yes | No | "undecided" => {
  if (answer === "yes") return yes
  if (answer === "no") return no
  const policy = methodPolicyAt(changes, group, settledAt)
  if (policy === undefined || policy === "ask") return "undecided"
  return policy === "never" ? no : yes
}

export const documentDecision = ({
  issue,
  ...facts
}: PolicyFacts & {
  readonly issue: TaxDocumentInput["issue"]
}): DocumentDecision => decide(facts, issue, "issue", "declined")

/**
 * Meaningful only when the document decision is to issue. A group without
 * an EET policy at the settlement, as on an account that enabled EET
 * before policies, asks.
 */
export const eetDecision = ({
  eet,
  ...facts
}: PolicyFacts & {
  readonly eet: TaxDocumentInput["eet"]
}): EetDecision => decide(facts, eet, "report", "skip")

/**
 * Whether answering a payment of this group is followed by "and next
 * time?": only while the group has no document policy at all.
 */
export const asksNextTime = (
  changes: ReadonlyArray<MethodPolicyChange>,
  group: MethodGroup
): boolean => currentMethodPolicies(changes)[group] === undefined
