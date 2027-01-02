import type { DateString, TimestampMs } from "../shared/schema.ts"
import type {
  EetCertificateId,
  EetEic,
  EetEnvironment,
  EetEstablishmentId,
  EetOverviewStatus,
  EetUnsupportedReason,
  EetVerification,
  EetVerificationFailure,
  EetVerificationFix,
} from "./eet-types.ts"
import {
  deriveEetCertificateExpiry,
  getEetProductionStartsAt,
  isEetSandboxActive,
  parseEetWarnings,
} from "./eet-utils.ts"

/**
 * The warnings of the interface description (chapter 3.4.4) the merchant can
 * act on; any other is fixed only as EET words it.
 */
const eetWarningFixes: Readonly<Partial<Record<number, EetVerificationFix>>> = {
  1: "certificate",
  4: "clock",
  5: "clock",
  6: "unit",
}

/** Which of several fixes the one block offers: a wrong DIČ stops everything. */
const eetVerificationFixOrder: ReadonlyArray<EetVerificationFix> = [
  "certificate",
  "unit",
  "clock",
  "other",
]

/**
 * Whether a verification says anything about the settings stored now
 * (eet/0034): it checked the same DIČ, establishment number, certificate and
 * environment. Any other is no verdict on them, good or bad.
 */
export const isCurrentEetVerification = (
  verification: EetVerification,
  stored: {
    readonly eic: EetEic | null
    readonly establishmentId: EetEstablishmentId | null
    readonly certificateId: EetCertificateId | null
    readonly environment: EetEnvironment
  }
): boolean =>
  verification.eic === stored.eic &&
  verification.establishmentId === stored.establishmentId &&
  (verification.certificateId === null ||
    verification.certificateId === stored.certificateId) &&
  verification.environment === stored.environment

/**
 * What a verification message of the stored settings
 * (`isCurrentEetVerification`) asks the merchant to fix, `null` when it asks
 * nothing (eet/0028): it passed without a warning, it got no answer (a
 * network error, a timeout: no verdict on the settings), or it failed at
 * production before production opened (eet/0018).
 */
export const deriveEetVerificationFailure = ({
  verification,
  productionFrom,
}: {
  readonly verification: EetVerification | null
  readonly productionFrom: DateString | null
}): EetVerificationFailure | null => {
  if (verification === null || verification.outcome === "retry") return null
  if (verification.outcome === "rejected") {
    const beforeProductionStart =
      verification.environment === "production" &&
      verification.startedAt < getEetProductionStartsAt(productionFrom)
    return beforeProductionStart
      ? null
      : {
          fix: "other",
          code: verification.errorCode,
          message: verification.errorMessage,
        }
  }
  const failures = parseEetWarnings(verification.warningsJson ?? "[]").map(
    (warning): EetVerificationFailure => ({
      fix: eetWarningFixes[warning.code] ?? "other",
      code: warning.code,
      message: warning.message ?? null,
    })
  )
  return (
    eetVerificationFixOrder.flatMap((fix) =>
      failures.filter((failure) => failure.fix === fix)
    )[0] ?? null
  )
}

/**
 * Whether an unconfirmed sale or reversal still waits for EET: one EET never
 * takes (`unsupportedReason`, made before production opened among them,
 * eet/0018) does not. What the EET page's status counts and its list of
 * sales filters as waiting (eet/0033).
 */
export const isWaitingForEet = ({
  unsupportedReason,
}: {
  readonly unsupportedReason: EetUnsupportedReason | null
}): boolean => unsupportedReason === null

/**
 * The one status block the EET settings show (eet/0028): what needs the
 * merchant, the most urgent first, and otherwise that all is ready, reporting
 * or set up to be switched on. An expired certificate, unconfirmed sales,
 * which still go out, and what a verification of the stored settings found
 * show whether reporting is on or not (eet/0034). Reporting on with documents
 * off (eet/0021) or with every payment left out reports nothing, so it is
 * never "all ready" then (eet/0030).
 */
export const deriveEetOverviewStatus = ({
  enabledAt,
  environment,
  certificate,
  unconfirmed,
  verificationFailure,
  testUnanswered,
  configured,
  documentsOn,
  everythingLeftOut,
  now,
}: {
  readonly enabledAt: TimestampMs | null
  /** The environment reporting goes to, `resolveEetEnvironment`'s. */
  readonly environment: EetEnvironment
  readonly certificate: { readonly validTo: TimestampMs } | null
  /** `unconfirmedEetSalesQuery`'s and `unconfirmedEetReversalsQuery`'s rows. */
  readonly unconfirmed: ReadonlyArray<{
    readonly unsupportedReason: EetUnsupportedReason | null
  }>
  /** `deriveEetVerificationFailure`'s. */
  readonly verificationFailure: EetVerificationFailure | null
  /**
   * The connection test the merchant ran on this visit got no answer. Never
   * for a message the app sent by itself: it is no verdict on the settings.
   */
  readonly testUnanswered: boolean
  /** `findEetConfigurationGaps` names no gap. */
  readonly configured: boolean
  /** `documentsAreOn`'s: EET reports only payments with a document. */
  readonly documentsOn: boolean
  /** The policies report no payment by itself (`methodGroupsLeftOutOfEet`). */
  readonly everythingLeftOut: boolean
  readonly now: Date
}): EetOverviewStatus => {
  const enabled = enabledAt !== null
  const expiry =
    certificate === null
      ? null
      : deriveEetCertificateExpiry({
          validTo: new Date(certificate.validTo),
          now,
        })
  if (certificate !== null && expiry === "expired") {
    return { type: "expired", validTo: certificate.validTo }
  }
  const waiting = unconfirmed.filter(isWaitingForEet).length
  if (waiting > 0) return { type: "unconfirmed", count: waiting }
  if (enabled && !documentsOn) return { type: "documentsOff" }
  if (enabled && everythingLeftOut) return { type: "nothingReported" }
  if (testUnanswered) return { type: "unanswered", enabled }
  if (verificationFailure !== null) {
    return { type: "verificationFailed", ...verificationFailure }
  }
  if (isEetSandboxActive({ enabledAt, environment })) return { type: "sandbox" }
  if (enabled && certificate !== null && expiry === "expiresSoon") {
    return { type: "expiresSoon", validTo: certificate.validTo }
  }
  if (enabled) return { type: "reporting" }
  return configured ? { type: "ready" } : { type: "none" }
}
