import { id } from "@evolu/common"
import { z } from "zod"
import { standardSchemaToZod } from "../../zod-utils.ts"
import type { TimestampMs } from "../shared/schema.ts"

export const EetSettingsIdRaw = id("EetSettings")
export const EetSettingsId = standardSchemaToZod(EetSettingsIdRaw)
export type EetSettingsId = typeof EetSettingsIdRaw.Output

export const EetCertificateIdRaw = id("EetCertificate")
export const EetCertificateId = standardSchemaToZod(EetCertificateIdRaw)
export type EetCertificateId = typeof EetCertificateIdRaw.Output

export const EetSaleIdRaw = id("EetSale")
export const EetSaleId = standardSchemaToZod(EetSaleIdRaw)
export type EetSaleId = typeof EetSaleIdRaw.Output

export const EetReversalIdRaw = id("EetReversal")
export const EetReversalId = standardSchemaToZod(EetReversalIdRaw)
export type EetReversalId = typeof EetReversalIdRaw.Output

export const EetAttemptIdRaw = id("EetAttempt")
export const EetAttemptId = standardSchemaToZod(EetAttemptIdRaw)
export type EetAttemptId = typeof EetAttemptIdRaw.Output

export const EetEnvironmentSchema = z.enum(["production", "playground"])
export type EetEnvironment = z.output<typeof EetEnvironmentSchema>

export const EetTipOwnerSchema = z.enum(["business", "employees"])
export type EetTipOwner = z.output<typeof EetTipOwnerSchema>

export const EetEstablishmentIdSchema = z
  .string()
  .regex(/^[1-9][0-9]{0,8}$/u)
  .brand<"EetEstablishmentId">()
export type EetEstablishmentId = z.output<typeof EetEstablishmentIdSchema>

export const EetEicSchema = z
  .string()
  .regex(/^CZ[0-9]{8,10}$/u)
  .brand<"EetEic">()
export type EetEic = z.output<typeof EetEicSchema>

export const EetCashRegisterIdSchema = z
  .string()
  .regex(/^[0-9a-zA-Z.,:;/#\-_ ]{1,20}$/u)
  .brand<"EetCashRegisterId">()
export type EetCashRegisterId = z.output<typeof EetCashRegisterIdSchema>

export const EetSequenceNumberSchema = z
  .string()
  .regex(/^[0-9a-zA-Z.,:;/#\-_ ]{1,25}$/u)
  .brand<"EetSequenceNumber">()
export type EetSequenceNumber = z.output<typeof EetSequenceNumberSchema>

export const EetDateTimeSchema = z
  .string()
  .regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(Z|[+-]\d\d:\d\d)$/u)
  .brand<"EetDateTime">()
export type EetDateTime = z.output<typeof EetDateTimeSchema>

export const EetBase64Schema = z
  .string()
  .regex(/^[A-Za-z0-9+/]+={0,2}$/u)
  .brand<"EetBase64">()
export type EetBase64 = z.output<typeof EetBase64Schema>

export const EetUnsupportedReasonSchema = z.enum([
  "currency",
  "amount",
  "disabled",
  "environment",
  "taxpayer",
  /** A production sale made before reporting to production starts (eet/0018). */
  "beforeProductionStart",
])
export type EetUnsupportedReason = z.output<typeof EetUnsupportedReasonSchema>

export const EetAttemptResultSchema = z.enum(["retry", "rejected"])
export type EetAttemptResult = z.output<typeof EetAttemptResultSchema>

/**
 * What one request to EET was (eet/0017): a sale's or a reversal's delivery,
 * or one of the settings' test messages, which report nothing.
 */
export const EetAttemptKindSchema = z.enum([
  "sale",
  "reversal",
  "verification",
  "testSale",
])
export type EetAttemptKind = z.output<typeof EetAttemptKindSchema>

/** How a request to EET ended: `EetDeliveryOutcome`'s type. */
export const EetAttemptOutcomeSchema = z.enum([
  "accepted",
  "verified",
  "retry",
  "rejected",
])
export type EetAttemptOutcome = z.output<typeof EetAttemptOutcomeSchema>

/**
 * Where one request to EET stands for the screens (`deriveEetAttemptState`):
 * confirmed (`accepted`, a test message `verified`), sent with no answer read
 * (`unanswered`), answered with a code to send again (`retry`) or refused
 * (`rejected`), failed before anything left (`unsent`), or left by an app
 * that stopped before the answer came (`unfinished`).
 */
export type EetAttemptState =
  | "accepted"
  | "verified"
  | "unanswered"
  | "retry"
  | "rejected"
  | "unsent"
  | "unfinished"

/**
 * A request or response to EET, exactly as sent or received. Bounded so a
 * row always fits one Evolu mutation; a real message is a few kB.
 */
export const EetXmlSchema = z.string().min(1).max(65_536).brand<"EetXml">()
export type EetXml = z.output<typeof EetXmlSchema>

export const EetWarningSchema = z.object({
  code: z.number().int(),
  message: z.string().optional(),
})
export type EetWarning = z.output<typeof EetWarningSchema>

export type EetSaleStatus =
  | "pending"
  | "confirmed"
  | "testConfirmed"
  | "rejected"
  | "unsupported"
  /** Made before reporting to production starts, so never sent (eet/0018). */
  | "beforeProductionStart"

export type EetCertificateExpiry = "valid" | "expiresSoon" | "expired"

export type EetConfigurationGap =
  | "certificate"
  | "certificateExpired"
  | "establishment"

/**
 * What the latest verification message asks the merchant to fix (eet/0028):
 * the establishment number, the certificate (its DIČ is not the business's),
 * the device's clock, or something only EET's own words describe.
 */
export type EetVerificationFix = "unit" | "certificate" | "clock" | "other"

/** How a verification message ended and what it checked, as the log has it. */
export interface EetVerification {
  readonly outcome: EetAttemptOutcome
  readonly environment: EetEnvironment
  readonly startedAt: TimestampMs
  readonly eic: EetEic
  readonly establishmentId: EetEstablishmentId
  readonly certificateId: EetCertificateId | null
  readonly errorCode: number | null
  readonly errorMessage: string | null
  readonly warningsJson: string | null
}

export interface EetVerificationFailure {
  readonly fix: EetVerificationFix
  /** EET's code and words for it, which an `other` fix shows. */
  readonly code: number | null
  readonly message: string | null
}

/**
 * The one status block the EET settings show (eet/0028), most urgent first:
 * an expired certificate, sales EET has yet to confirm, reporting on while
 * documents are off or while every payment is left out, a connection test
 * without an answer, a failed verification, the sandbox, a certificate about
 * to expire; `none` before EET is set up.
 */
export type EetOverviewStatus =
  | { readonly type: "none" }
  | { readonly type: "expired"; readonly validTo: TimestampMs }
  | { readonly type: "unconfirmed"; readonly count: number }
  /** Reporting is on, but documents are off, so nothing is reported. */
  | { readonly type: "documentsOff" }
  /** Reporting is on, but the policies leave every payment out (eet/0034). */
  | { readonly type: "nothingReported" }
  /**
   * The connection test just run got no answer (eet/0034); `enabled` says
   * whether sales wait for EET to answer.
   */
  | { readonly type: "unanswered"; readonly enabled: boolean }
  | ({ readonly type: "verificationFailed" } & EetVerificationFailure)
  | { readonly type: "sandbox" }
  | { readonly type: "expiresSoon"; readonly validTo: TimestampMs }
  /** Reporting is on and nothing needs the merchant. */
  | { readonly type: "reporting" }
  /** Set up but off: the switch is all that is left. */
  | { readonly type: "ready" }
