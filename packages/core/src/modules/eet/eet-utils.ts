import { TZDate } from "@date-fns/tz"
import {
  createIdFromString,
  type SqliteBoolean,
  sqliteTrue,
} from "@evolu/common"
import {
  addDays,
  addHours,
  addMilliseconds,
  format,
  parseISO,
  subDays,
} from "date-fns"
import { z } from "zod"
import { jsonCodec } from "../../zod-utils.ts"
import type { AccountTransactionId } from "../account-transaction/account-transaction-types.ts"
import type { DeviceId } from "../device/device-types.ts"
import {
  type MethodGroup,
  methodGroups,
} from "../method-policy/method-policy-types.ts"
import type {
  CurrentMethodPolicies,
  MethodPolicyChange,
} from "../method-policy/method-policy-utils.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import type { RefundId } from "../refund/refund-types.ts"
import {
  type ClaimedAmount,
  toPaymentCurrencyAmount,
} from "../shared/claimed-amount.ts"
import {
  type DateString,
  DateStringSchema,
  type FiatCurrency,
  NonEmptyString255,
  NonEmptyStringSchema,
  NonNegativeInteger,
  TimestampMs,
} from "../shared/schema.ts"
import { eetDecision } from "../tax-document/tax-document-decision-utils.ts"
import type { TaxDocumentInput } from "../tax-document/tax-document-types.ts"
import type { PaymentDocumentDecision } from "../tax-document/tax-document-utils.ts"
import {
  type EetAttemptOutcome,
  type EetAttemptResult,
  type EetAttemptState,
  type EetBase64,
  EetBase64Schema,
  type EetCashRegisterId,
  EetCashRegisterIdSchema,
  type EetCertificateExpiry,
  type EetCertificateId,
  type EetConfigurationGap,
  type EetDateTime,
  EetDateTimeSchema,
  type EetEnvironment,
  type EetEstablishmentId,
  type EetReversalId,
  type EetSaleId,
  type EetSaleStatus,
  type EetSettingsId,
  type EetSetupStep,
  type EetUnsupportedReason,
  type EetWarning,
  EetWarningSchema,
} from "./eet-types.ts"

export const eetSettingsId: EetSettingsId =
  createIdFromString<"EetSettings">("payky-eet-settings")

export const createEetSaleId = ({
  paymentId,
  accountTransactionId,
}: {
  readonly paymentId: PaymentId
  readonly accountTransactionId: AccountTransactionId
}): EetSaleId =>
  createIdFromString<"EetSale">(`eetSale:${paymentId}:${accountTransactionId}`)

/**
 * What a refund's storno may reverse before the cap of what the payment's
 * sales reported (eet/0011): the money the refund handed back. From the cash
 * register that is the cash handed out (refund/0012), else the refund's
 * amount, also for a cash refund an older version wrote without it. A tip
 * refund reverses only a tip the sale reported: all it handed back when the
 * sale reported the whole tip, nothing above the reported tip otherwise.
 */
export const deriveEetReversibleRefundAmount = ({
  amount,
  cashHandedAmount,
  isTip,
  reportedTipAmount,
}: {
  readonly amount: NonNegativeInteger
  readonly cashHandedAmount: NonNegativeInteger | null
  readonly isTip: boolean
  /** The tip the refunded payment's sale reports, `null` if it never recorded one. */
  readonly reportedTipAmount: NonNegativeInteger | null
}): NonNegativeInteger => {
  const handed = cashHandedAmount ?? amount
  if (!isTip) return handed
  const reportedTip = reportedTipAmount ?? 0
  return NonNegativeInteger(
    reportedTip >= amount ? handed : Math.min(handed, reportedTip)
  )
}

/**
 * What one refund's reversal sends (eet/0024): what the refund may
 * reverse, never more than the payment's sales report less their earlier
 * reversals. A refund of goods first returns the goods money no sale
 * reported (extra money, eet/0020, or a settlement two devices each took),
 * so only what the payment's refunds of goods return beyond it is reversed.
 * Counted over all the payment's refunds of goods, so the order in which
 * their reversals are created does not change the total.
 */
export const deriveEetReversalAmount = ({
  reversibleAmount,
  isTip,
  reportedAmount,
  reversedAmount,
  goodsReceivedAmount,
  goodsReportedAmount,
  goodsRefundedAmount,
  goodsReversedAmount,
}: {
  /** `deriveEetReversibleRefundAmount` of this refund. */
  readonly reversibleAmount: number
  readonly isTip: boolean
  /** What the payment's supported sales report together. */
  readonly reportedAmount: number
  /** What the payment's supported reversals reverse together. */
  readonly reversedAmount: number
  /** The goods money the payment's settlements brought: everything but the tip. */
  readonly goodsReceivedAmount: number
  /** What the payment's supported sales report less their reported tips. */
  readonly goodsReportedAmount: number
  /** What the payment's refunds of goods hand back, this one included. */
  readonly goodsRefundedAmount: number
  /** What the reversals of the payment's other refunds of goods reverse. */
  readonly goodsReversedAmount: number
}): number => {
  const unreversed = reportedAmount - reversedAmount
  if (isTip) return Math.max(0, Math.min(reversibleAmount, unreversed))
  const unreported = Math.max(0, goodsReceivedAmount - goodsReportedAmount)
  const goodsReversible =
    Math.max(0, goodsRefundedAmount - unreported) - goodsReversedAmount
  return Math.max(0, Math.min(reversibleAmount, unreversed, goodsReversible))
}

export const createEetReversalId = (refundId: RefundId): EetReversalId =>
  createIdFromString<"EetReversal">(`eetReversal:${refundId}`)

export const createEetCertificateId = (
  certificateDer: EetBase64
): EetCertificateId =>
  createIdFromString<"EetCertificate">(`eetCertificate:${certificateDer}`)

const EET_MAX_AMOUNT_MINOR_UNITS = 9_999_999_999

const EET_OVERDUE_AFTER_HOURS = 48

const EET_CERTIFICATE_EXPIRY_WARNING_DAYS = 21

export const EET_PRIORITY_PERIOD_MS = 10 * 60 * 1000

const EET_FIRST_SENDING_PERIOD_MS = 5 * 60 * 1000

/** The day EET 2.0 opens its production endpoint (eet/0018). */
export const EET_DEFAULT_PRODUCTION_FROM: DateString =
  DateStringSchema.decode("2027-01-01")

/**
 * When reporting to production starts (eet/0018): midnight in Prague of the
 * stored day, or of the day EET 2.0 opens when none is stored.
 */
export const getEetProductionStartsAt = (
  productionFrom: DateString | null
): TimestampMs => {
  const [year, month, day] = (productionFrom ?? EET_DEFAULT_PRODUCTION_FROM)
    .split("-")
    .map(Number)
  return TimestampMs(
    new TZDate(year ?? 0, (month ?? 1) - 1, day ?? 1, "Europe/Prague").getTime()
  )
}

export const toEetCashRegisterId = (deviceId: DeviceId): EetCashRegisterId =>
  EetCashRegisterIdSchema.decode(deviceId.slice(0, 20))

export const formatEetDateTime = (date: Date): EetDateTime =>
  EetDateTimeSchema.decode(format(date, "yyyy-MM-dd'T'HH:mm:ssXXX"))

export const parseEetDateTime = (value: EetDateTime): TimestampMs =>
  TimestampMs(parseISO(value).getTime())

export const getEetReversalStartsAt = ({
  refundedAt,
  saleConfirmedAt,
}: {
  readonly refundedAt: TimestampMs
  readonly saleConfirmedAt: EetDateTime
}): TimestampMs =>
  TimestampMs(Math.max(refundedAt, parseEetDateTime(saleConfirmedAt)))

export const calculateEetSettlementValue = ({
  settlement,
  amount,
}: {
  readonly settlement: ClaimedAmount
  readonly amount: NonNegativeInteger
}): NonNegativeInteger =>
  NonNegativeInteger(Math.min(amount, toPaymentCurrencyAmount(settlement)))

/**
 * Whether EET counts a payment at all (eet/0001, eet/0019): its first claim
 * came while EET was on, as `eetPaymentsToReportQuery` reads it. The app
 * asks no EET question for a payment this leaves out.
 */
export const eetCoversPayment = ({
  enabledAt,
  firstClaimedAt,
}: {
  readonly enabledAt: TimestampMs | null
  readonly firstClaimedAt: TimestampMs | null
}): boolean =>
  enabledAt !== null && firstClaimedAt !== null && firstClaimedAt >= enabledAt

/**
 * Whether a payment's sale may be created (eet/0019): the payment gets a
 * document, issued yet or not, and its group's EET policy at its
 * settlement or staff's answer reports it. A payment that holds a standing
 * document gets one whatever its policy says. `document` is `null` while
 * it gets none, as while documents are off, so nothing is reported then.
 */
export const eetReportsPayment = ({
  document,
  hasDocument,
  eetPolicies,
  input,
}: {
  readonly document: PaymentDocumentDecision | null
  readonly hasDocument: boolean
  /** The EET policy's changes, `methodPolicyChangesQuery("eet")`. */
  readonly eetPolicies: ReadonlyArray<MethodPolicyChange>
  readonly input: TaxDocumentInput | null
}): boolean =>
  document !== null &&
  (hasDocument || document.decision === "issue") &&
  eetDecision({
    changes: eetPolicies,
    group: document.group,
    settledAt: document.paidAt,
    eet: input?.eet,
  }) === "report"

/**
 * When the recording device's priority over a payment's sale starts
 * (eet/0009, eet/0019): the latest of the settlement, staff's answer
 * whether it gets a document (`givenAt` while `issue` is answered) and an
 * EET answer given by itself (`eetGivenAt`).
 */
export const getEetSaleStartsAt = ({
  settledAt,
  input,
}: {
  readonly settledAt: TimestampMs
  readonly input: TaxDocumentInput | null
}): TimestampMs =>
  TimestampMs(
    Math.max(
      settledAt,
      (input?.issue === undefined ? undefined : input.givenAt) ?? settledAt,
      input?.eetGivenAt ?? settledAt
    )
  )

/**
 * What the EET settings warn of, without refusing it (eet/0021): reporting
 * on while documents are off, which reports nothing, and a group whose
 * payments get no document by themselves but whose EET policy would report
 * them, so only those documented by hand are reported.
 */
export type EetPolicyWarning =
  | { readonly type: "documentsOff" }
  | { readonly type: "documentNever"; readonly group: MethodGroup }

export const eetPolicyWarnings = ({
  eetEnabled,
  documentsOn,
  documentPolicies,
  eetPolicies,
}: {
  readonly eetEnabled: boolean
  readonly documentsOn: boolean
  /** Each group's current policy (`currentMethodPolicies`). */
  readonly documentPolicies: CurrentMethodPolicies
  readonly eetPolicies: CurrentMethodPolicies
}): ReadonlyArray<EetPolicyWarning> => {
  const documentsOff: ReadonlyArray<EetPolicyWarning> =
    eetEnabled && !documentsOn ? [{ type: "documentsOff" }] : []
  return [
    ...documentsOff,
    ...methodGroups
      .filter(
        (group) =>
          documentPolicies[group] === "never" && eetPolicies[group] !== "never"
      )
      .map((group) => ({ type: "documentNever" as const, group })),
  ]
}

interface EetAttempts {
  readonly attemptStartedAt: TimestampMs | null
  readonly lastAttemptAt: TimestampMs | null
}

export const hasEetAttempt = ({
  attemptStartedAt,
  lastAttemptAt,
}: EetAttempts): boolean => attemptStartedAt !== null || lastAttemptAt !== null

export const hasLostEetAnswer = ({
  attemptStartedAt,
  lastAttemptAt,
}: EetAttempts): boolean =>
  attemptStartedAt !== null &&
  (lastAttemptAt === null || attemptStartedAt > lastAttemptAt)

export const isEetFirstSending = ({
  attempts,
  recordingDeviceId,
  deviceId,
  startsAt,
  now,
}: {
  readonly attempts: EetAttempts
  readonly recordingDeviceId: DeviceId
  readonly deviceId: DeviceId
  readonly startsAt: TimestampMs
  readonly now: Date
}): boolean =>
  !hasEetAttempt(attempts) &&
  recordingDeviceId === deviceId &&
  now.getTime() <= startsAt + EET_FIRST_SENDING_PERIOD_MS

export const getEetPriorityEndsAt = (startsAt: TimestampMs): TimestampMs =>
  TimestampMs(startsAt + EET_PRIORITY_PERIOD_MS)

export const getEetRecordingDeviceWaitEndsAt = ({
  attempts,
  recordingDeviceId,
  deviceId,
  startsAt,
  now,
}: {
  readonly attempts: EetAttempts
  readonly recordingDeviceId: DeviceId
  readonly deviceId: DeviceId
  readonly startsAt: TimestampMs
  readonly now: Date
}): TimestampMs | null => {
  const endsAt = getEetPriorityEndsAt(startsAt)
  return recordingDeviceId === deviceId ||
    hasEetAttempt(attempts) ||
    now.getTime() >= endsAt
    ? null
    : endsAt
}

export const bytesToEetBase64 = (bytes: Uint8Array): EetBase64 =>
  EetBase64Schema.decode(btoa(String.fromCharCode(...bytes)))

export const eetBase64ToBytes = (value: EetBase64): Uint8Array =>
  Uint8Array.from(atob(value), (character) => character.charCodeAt(0))

export const getEetUnsupportedReason = ({
  amount,
  currency,
  environment,
  settledAt,
  productionFrom,
}: {
  readonly amount: NonNegativeInteger
  readonly currency: FiatCurrency
  readonly environment: EetEnvironment
  readonly settledAt: TimestampMs
  readonly productionFrom: DateString | null
}): EetUnsupportedReason | null => {
  if (currency !== "CZK") return "currency"
  if (amount > EET_MAX_AMOUNT_MINOR_UNITS) return "amount"
  if (
    environment === "production" &&
    settledAt < getEetProductionStartsAt(productionFrom)
  ) {
    return "beforeProductionStart"
  }
  return null
}

export const resolveEetEnvironment = ({
  environment,
  isTestCertificate,
  isProductionAvailable,
}: {
  readonly environment: EetEnvironment | null
  readonly isTestCertificate: boolean
  readonly isProductionAvailable: boolean
}): EetEnvironment => {
  if (!isProductionAvailable || isTestCertificate) return "playground"
  return environment ?? "production"
}

export const deriveEetSaleStatus = ({
  confirmation,
  environment,
  unsupportedReason,
  lastAttemptResult,
}: {
  readonly confirmation: { readonly isTest: boolean } | null
  readonly environment: EetEnvironment
  readonly unsupportedReason: EetUnsupportedReason | null
  readonly lastAttemptResult: EetAttemptResult | null
}): EetSaleStatus => {
  if (confirmation !== null) {
    return confirmation.isTest || environment === "playground"
      ? "testConfirmed"
      : "confirmed"
  }
  if (unsupportedReason === "beforeProductionStart") {
    return "beforeProductionStart"
  }
  if (unsupportedReason !== null) return "unsupported"
  if (lastAttemptResult === "rejected") return "rejected"
  return "pending"
}

export const getEetSaleOverdueAt = (saleAt: EetDateTime): TimestampMs =>
  TimestampMs(addHours(parseISO(saleAt), EET_OVERDUE_AFTER_HOURS).getTime())

export const isEetSaleOverdue = ({
  status,
  saleAt,
  now,
}: {
  readonly status: EetSaleStatus
  readonly saleAt: EetDateTime
  readonly now: Date
}): boolean =>
  (status === "pending" || status === "rejected") &&
  now.getTime() > getEetSaleOverdueAt(saleAt)

export const isEetSandboxActive = ({
  enabledAt,
  environment,
}: {
  readonly enabledAt: TimestampMs | null
  readonly environment: EetEnvironment
}): boolean => enabledAt !== null && environment === "playground"

export const deriveEetCertificateExpiry = ({
  validTo,
  now,
}: {
  readonly validTo: Date
  readonly now: Date
}): EetCertificateExpiry => {
  if (now >= validTo) return "expired"
  if (addDays(now, EET_CERTIFICATE_EXPIRY_WARNING_DAYS) > validTo) {
    return "expiresSoon"
  }
  return "valid"
}

/**
 * When `deriveEetCertificateExpiry` next gives another answer for a
 * certificate valid to `validTo`, or `null` once it has expired: a timer set
 * for it wakes whoever shows the expiry exactly when it changes.
 */
export const getEetCertificateExpiryChangeAt = ({
  validTo,
  now,
}: {
  readonly validTo: Date
  readonly now: Date
}): Date | null => {
  const warningFrom = subDays(validTo, EET_CERTIFICATE_EXPIRY_WARNING_DAYS)
  // `deriveEetCertificateExpiry` warns only once strictly past this instant.
  if (now <= warningFrom) return addMilliseconds(warningFrom, 1)
  if (now < validTo) return validTo
  return null
}

export const findEetConfigurationGaps = ({
  validTo,
  establishmentId,
  now,
}: {
  readonly validTo: TimestampMs | null
  readonly establishmentId: EetEstablishmentId | null
  readonly now: Date
}): ReadonlyArray<EetConfigurationGap> => {
  const gaps: EetConfigurationGap[] = []
  if (validTo === null) {
    gaps.push("certificate")
  } else if (
    deriveEetCertificateExpiry({ validTo: new Date(validTo), now }) ===
    "expired"
  ) {
    gaps.push("certificateExpired")
  }
  if (establishmentId === null) gaps.push("establishment")
  return gaps
}

/**
 * The setup step the stored settings leave the merchant at (eet/0014). The
 * wizard keeps no state of its own: the establishment number and the
 * certificate are what it saves, so it resumes from them after the days DIS+
 * may take to activate, and on any device of the account. A test
 * certificate is no step done: going live needs the merchant's own.
 */
export const deriveEetSetupStep = ({
  establishmentId,
  certificate,
  now,
}: {
  readonly establishmentId: EetEstablishmentId | null
  readonly certificate: {
    readonly validTo: TimestampMs
    readonly isTestCertificate: boolean
  } | null
  readonly now: Date
}): EetSetupStep => {
  if (establishmentId === null) return "start"
  if (
    certificate === null ||
    certificate.isTestCertificate ||
    deriveEetCertificateExpiry({
      validTo: new Date(certificate.validTo),
      now,
    }) === "expired"
  ) {
    return "certificate"
  }
  return "enable"
}

/**
 * Whether `establishmentId` looks like a number DIS+ hands out: at least two
 * digits, the last of them 1 to 4 (eet/0015). EET checks the format only and
 * answers one that does not look so with warning 6, so the setup warns
 * rather than refuses: the interface description says "typically".
 */
export const looksLikeDisEstablishmentId = (
  establishmentId: EetEstablishmentId
): boolean => /^[1-9][0-9]*[1-4]$/u.test(establishmentId)

const EET_CERTIFICATE_LABEL_MAX_LENGTH = 64

/**
 * What the setup suggests the merchant types as the certificate's label in
 * DIS+, which writes it into the certificate: the app and the business, cut
 * to the portal's 64 characters.
 */
export const suggestEetCertificateLabel = ({
  appName,
  businessName,
}: {
  readonly appName: string
  readonly businessName: string | null
}): string => {
  const name = businessName?.trim() ?? ""
  const label = name === "" ? appName : `${appName} – ${name}`
  return Array.from(label)
    .slice(0, EET_CERTIFICATE_LABEL_MAX_LENGTH)
    .join("")
    .trim()
}

/** `eetSale.warningsJson` as stored. */
export const EetWarningsJson = jsonCodec(z.array(EetWarningSchema).readonly())

export const parseEetWarnings = (json: string): ReadonlyArray<EetWarning> => {
  const parsed = z.safeDecode(EetWarningsJson, json)
  return parsed.success ? parsed.data : []
}

/**
 * Where one request of the EET log stands (eet/0017). A row with no outcome
 * was sent by an app that stopped before the answer came; a failure with no
 * request never left the device; one whose answer was never read (a network
 * error, a timeout, a fault, an unreadable or unsigned response) may still
 * have reached EET, which is why the next attempt goes as a repeat.
 */
export const deriveEetAttemptState = ({
  outcome,
  unanswered,
  hasRequest,
}: {
  readonly outcome: EetAttemptOutcome | null
  readonly unanswered: SqliteBoolean | null
  readonly hasRequest: boolean
}): EetAttemptState => {
  if (outcome === null) return "unfinished"
  if (outcome === "accepted" || outcome === "verified") return outcome
  if (!hasRequest) return "unsent"
  return unanswered === sqliteTrue ? "unanswered" : outcome
}

/** Whether the EET log's owner syncs (eet/0017); `null`, never set, is off. */
export const isEetLogSyncEnabled = (
  settings: { readonly logSyncEnabled: SqliteBoolean | null } | undefined
): boolean => settings?.logSyncEnabled === sqliteTrue

/** `uuid_zpravy` of a request or response to EET, `null` when it has none. */
export const extractEetMessageUuid = (xml: string): string | null =>
  /\buuid_zpravy="([^"]+)"/u.exec(xml)?.[1] ?? null

/** A text EET or its client gave, trimmed and cut to 255, `null` when blank. */
export const toEetNonEmpty255 = (
  value: string | null
): NonEmptyString255 | null =>
  value === null || value.trim() === ""
    ? null
    : NonEmptyString255(value.trim().slice(0, 255))

export const toEetNonEmpty = (value: string) =>
  value.trim() === "" ? null : NonEmptyStringSchema.decode(value)
