import type { DeviceId } from "../device/device-types.ts"
import type {
  MethodGroup,
  MethodPolicy,
} from "../method-policy/method-policy-types.ts"
import {
  currentMethodPolicies,
  type MethodPolicyChange,
  methodPolicyAt,
  unsetMethodPolicy,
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
  unset: MethodPolicy | undefined,
  yes: Yes,
  no: No
): Yes | No | "undecided" => {
  if (answer === "yes") return yes
  if (answer === "no") return no
  const policy = methodPolicyAt(changes, group, settledAt) ?? unset
  if (policy === undefined || policy === "ask") return "undecided"
  return policy === "never" ? no : yes
}

export const documentDecision = ({
  issue,
  ...facts
}: PolicyFacts & {
  readonly issue: TaxDocumentInput["issue"]
}): DocumentDecision =>
  decide(facts, issue, unsetMethodPolicy.document, "issue", "declined")

/**
 * Meaningful only when the document decision is to issue. A group without
 * an EET policy at the settlement reports (eet/0032).
 */
export const eetDecision = ({
  eet,
  ...facts
}: PolicyFacts & {
  readonly eet: TaxDocumentInput["eet"]
}): EetDecision => decide(facts, eet, unsetMethodPolicy.eet, "report", "skip")

/**
 * Whether answering a payment of this group is followed by "and next
 * time?": only while the group has no document policy at all.
 */
export const asksNextTime = (
  changes: ReadonlyArray<MethodPolicyChange>,
  group: MethodGroup
): boolean => currentMethodPolicies(changes)[group] === undefined

/** What staff give for a payment's document, merged into its input row. */
export type GivenInput = Partial<
  Pick<TaxDocumentInput, "lineRates" | "buyer" | "namedItems" | "issue" | "eet">
>

/**
 * What giving `given` writes over a payment's input row as it is now:
 * - `none`: nothing. A no answers only an undecided payment, and a yes to a
 *   payment that gets a document anyway brings no EET answer to keep
 *   (tax-document/0030).
 * - `eetAnswer`: only the EET answer of a payment that gets a document
 *   anyway, under its own `eetGivenAt`, keeping its owner and `givenAt`;
 *   it issues nothing (tax-document/0028).
 * - `input`: the row the answering device owns, its document issued in the
 *   same batch when it is due here.
 *
 * An EET answer given already stays either way (tax-document/0030).
 */
export type DocumentInputWrite =
  | { readonly type: "none" }
  | { readonly type: "eetAnswer" | "input"; readonly input: TaxDocumentInput }

export const documentInputToWrite = ({
  given,
  input,
  decided,
  deviceId,
  now,
}: {
  readonly given: GivenInput
  readonly input: TaxDocumentInput | null
  /** `paymentDocumentDecision` of the payment as it is now. */
  readonly decided: {
    readonly decision: DocumentDecision
    readonly owner: DeviceId | null
  } | null
  readonly deviceId: DeviceId
  readonly now: TimestampMs
}): DocumentInputWrite => {
  if (given.issue === "no" && decided?.decision !== "undecided") {
    return { type: "none" }
  }
  const { eet: givenEet, ...answer } = given
  const eet = input?.eet === undefined ? givenEet : undefined
  if (answer.issue === "yes" && decided?.decision === "issue") {
    return eet === undefined
      ? { type: "none" }
      : {
          type: "eetAnswer",
          input: {
            lineRates: [],
            deviceId: decided.owner ?? deviceId,
            ...input,
            eet,
            eetGivenAt: now,
          },
        }
  }
  return {
    type: "input",
    input: {
      lineRates: [],
      ...input,
      ...answer,
      ...(eet === undefined ? {} : { eet }),
      deviceId,
      givenAt: now,
    },
  }
}
