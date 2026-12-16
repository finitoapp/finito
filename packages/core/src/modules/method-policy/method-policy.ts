import type { IndexesConfig } from "@evolu/common/local-first"

import { TimestampMsSchema } from "../shared/schema.ts"
import {
  MethodGroupSchema,
  MethodPolicyChangeId,
  MethodPolicySchema,
  MethodPolicySubjectSchema,
} from "./method-policy-types.ts"

/**
 * One group's document or EET policy from `effectiveFrom` on
 * (tax-document/0027). Append-only: a save inserts a row per group and no
 * row is ever updated, so two devices' saves never merge into a mix, and
 * the policy in force when a payment settled stays what decides it.
 */
export const methodPolicyChange = {
  id: MethodPolicyChangeId,
  subject: MethodPolicySubjectSchema,
  methodGroup: MethodGroupSchema,
  policy: MethodPolicySchema,
  effectiveFrom: TimestampMsSchema,
} as const

export const methodPolicyChangeIndexes = ((create) => [
  // The triggers' latest change seeks it (tax-document/0008, eet/0013).
  create("methodPolicyChange_updatedAt")
    .on("methodPolicyChange")
    .column("updatedAt"),
]) satisfies IndexesConfig
