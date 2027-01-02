import {
  booleanToSqliteBoolean,
  type ConsoleDep,
  type MutationOptions,
  sqliteFalse,
} from "@evolu/common"
import { z } from "zod"

import type { DateDep, EvoluOwnerDep } from "../../deps.ts"
import type {
  EetApiDep,
  EetDeliveryOutcome,
  EetReceipt,
  EetSigningCertificate,
  EetSubmission,
} from "../../integrations/eet/eet-client.ts"
import type { DeviceId } from "../device/device-types.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import type { RefundId } from "../refund/refund-types.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import {
  createRowId,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import {
  type FiatCurrency,
  Integer,
  NonEmptyString255,
  TimestampMs,
} from "../shared/schema.ts"
import type { EetAttemptRow } from "./eet.ts"
import { deriveEetLogOwner } from "./eet-log-owner.ts"
import {
  type EetAttemptId,
  type EetAttemptKind,
  EetCashRegisterIdSchema,
  type EetCertificateId,
  EetDateTimeSchema,
  EetEicSchema,
  type EetEnvironment,
  EetEstablishmentIdSchema,
  type EetReversalId,
  type EetSaleId,
  EetSequenceNumberSchema,
  type EetVerification,
  type EetXml,
  EetXmlSchema,
} from "./eet-types.ts"
import {
  EetWarningsJson,
  extractEetMessageUuid,
  formatEetDateTime,
  toEetNonEmpty,
  toEetNonEmpty255,
} from "./eet-utils.ts"

/*
 * The one writer of `eetAttempt`, always under the account's EET log owner,
 * derived from the app owner every run already carries, never the app owner
 * itself (eet/0017, `eet-attempt-isolation.test.ts`). Keeping the log never
 * changes an attempt: a write that fails is reported to the console and the
 * attempt goes on as if there were no log (eet/0002).
 */

/**
 * How long a log write may hold up an attempt. The first write runs inside
 * the client's 10 s request timeout, so it may spend this much of it.
 */
export const EET_LOG_WRITE_TIMEOUT_MS = 1_000

/** A request or response exactly as it went, `null` past `EetXmlSchema`'s bound. */
const toEetXml = (value: string | null): EetXml | null => {
  const parsed = EetXmlSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}

const toEetAttemptOutcomeValues = (
  outcome: EetDeliveryOutcome
): Partial<EetAttemptRow> => {
  const globalTransactionId = toEetNonEmpty255(outcome.globalTransactionId)
  switch (outcome.type) {
    case "accepted":
      return {
        outcome: outcome.type,
        unanswered: sqliteFalse,
        pok: NonEmptyString255(outcome.pok),
        receivedAt: formatEetDateTime(new Date(outcome.receivedAt)),
        isTest: booleanToSqliteBoolean(outcome.isTest),
        warningsJson: z.encode(EetWarningsJson, outcome.warnings),
        messageUuid: NonEmptyString255(outcome.messageUuid),
        globalTransactionId,
      }
    case "verified":
      return {
        outcome: outcome.type,
        unanswered: sqliteFalse,
        isTest: booleanToSqliteBoolean(outcome.isTest),
        warningsJson: z.encode(EetWarningsJson, outcome.warnings),
        globalTransactionId,
      }
    case "retry":
    case "rejected":
      return {
        outcome: outcome.type,
        unanswered: booleanToSqliteBoolean(outcome.unanswered),
        errorType: toEetNonEmpty255(outcome.errorType),
        errorCode: outcome.code === null ? null : Integer(outcome.code),
        errorMessage: toEetNonEmpty(outcome.message),
        globalTransactionId,
      }
  }
}

/** What `submit` returned, and the verdict its row in the log holds. */
export interface EetLoggedSubmission extends EetSubmission {
  readonly attempt: EetVerification & { readonly id: EetAttemptId }
}

/**
 * Sends one request to EET through `eetApi.submit` and keeps it in the EET
 * log, in two writes: when the signed request is built, before it leaves the
 * device, the row with all that was sent and no outcome; once `submit`
 * returns, how it ended and the response. A row the first write left without
 * an outcome is a request whose answer never came. An attempt that fails
 * before anything is sent gets its row from the second write, with no XML.
 *
 * A plain function for the delivery Tasks to call in place of `submit`; it
 * returns what `submit` does, with the log row's verdict whether or not the
 * row was kept, and throws what it throws.
 */
export const submitEetAttempt = async (
  run: {
    readonly deps: EvoluDep & EvoluOwnerDep & DateDep & EetApiDep & ConsoleDep
  },
  {
    kind,
    saleId,
    reversalId,
    paymentId,
    refundId,
    deviceId,
    amount,
    currency,
    certificateId,
    ...request
  }: {
    readonly kind: EetAttemptKind
    readonly saleId: EetSaleId | null
    readonly reversalId: EetReversalId | null
    /** For a reversal too, so a payment lists every attempt of its own. */
    readonly paymentId: PaymentId | null
    readonly refundId: RefundId | null
    /** The device sending the request. */
    readonly deviceId: DeviceId
    /** `receipt.totalAmount` in minor units, negative for a reversal. */
    readonly amount: Integer
    readonly currency: FiatCurrency
    readonly environment: EetEnvironment
    readonly certificateId: EetCertificateId
    readonly certificate: EetSigningCertificate
    readonly receipt: EetReceipt
    readonly firstSubmission: boolean
    readonly verification: boolean
  }
): Promise<EetLoggedSubmission> => {
  const { evolu, evoluOwner, date, eetApi, console } = run.deps
  const id = createRowId<"EetAttempt">()
  const owner = deriveEetLogOwner(evoluOwner)
  const attemptedAt = TimestampMs(date.now().getTime())
  const { receipt } = request
  const eic = EetEicSchema.decode(receipt.eic)
  const establishmentId = EetEstablishmentIdSchema.decode(
    receipt.establishmentId
  )

  /** Everything the attempt sent, for whichever write creates the row. */
  const describe = (rawRequest: string | null) => ({
    id,
    kind,
    saleId,
    reversalId,
    paymentId,
    refundId,
    deviceId,
    environment: request.environment,
    firstSubmission: booleanToSqliteBoolean(request.firstSubmission),
    amount,
    currency,
    totalAmount: NonEmptyString255(receipt.totalAmount),
    eic,
    establishmentId,
    certificateId,
    cashRegisterId: EetCashRegisterIdSchema.decode(receipt.cashRegisterId),
    sequenceNumber: EetSequenceNumberSchema.decode(receipt.sequenceNumber),
    saleAt: EetDateTimeSchema.decode(receipt.saleAt),
    messageUuid:
      rawRequest === null
        ? null
        : toEetNonEmpty255(extractEetMessageUuid(rawRequest)),
    requestXml: toEetXml(rawRequest),
  })

  /**
   * Whether the write landed within `EET_LOG_WRITE_TIMEOUT_MS`; a failure is
   * only reported. The wait is bounded because Evolu never completes a write
   * its worker failed, and the first write runs inside the client's request
   * timeout (eet/0002).
   */
  const keep = async (
    write: (options: MutationOptions) => void
  ): Promise<boolean> => {
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      const landed = await Promise.race([
        (async () => {
          await runMutationWithCompletion(write)
          return true
        })(),
        new Promise<false>((resolve) => {
          timer = setTimeout(() => resolve(false), EET_LOG_WRITE_TIMEOUT_MS)
        }),
      ])
      if (!landed) {
        console.warn("An EET attempt's log write did not finish in time.", {
          id,
        })
      }
      return landed
    } catch (error) {
      console.warn("Could not keep an EET attempt in the log.", { id, error })
      return false
    } finally {
      clearTimeout(timer)
    }
  }

  // Set by `onRequest`, which `submit` awaits before it sends.
  const sent: { at: TimestampMs | null; kept: boolean } = {
    at: null,
    kept: false,
  }
  const submission = await eetApi.submit({
    ...request,
    onRequest: async (rawRequest) => {
      sent.kept = await keep((options) =>
        evolu.upsert(
          "eetAttempt",
          {
            ...describe(rawRequest),
            startedAt: TimestampMs(date.now().getTime()),
          },
          { ...options, owner }
        )
      )
      // When the request really leaves, after the write, so the time it
      // took to answer leaves the write out.
      sent.at = TimestampMs(date.now().getTime())
    },
  })

  const finishedAt = TimestampMs(date.now().getTime())
  const outcomeValues = toEetAttemptOutcomeValues(submission.outcome)
  await keep((options) => {
    const finish = {
      ...(sent.at === null ? {} : { startedAt: sent.at }),
      finishedAt,
      ...outcomeValues,
      responseXml: toEetXml(submission.rawResponse),
    }
    if (sent.kept) {
      evolu.update("eetAttempt", { ...finish, id }, { ...options, owner })
    } else {
      evolu.upsert(
        "eetAttempt",
        {
          ...describe(submission.rawRequest),
          startedAt: sent.at ?? attemptedAt,
          ...finish,
          id,
        },
        { ...options, owner }
      )
    }
  })

  return {
    ...submission,
    attempt: {
      id,
      outcome: submission.outcome.type,
      environment: request.environment,
      startedAt: sent.at ?? attemptedAt,
      eic,
      establishmentId,
      certificateId,
      errorCode: outcomeValues.errorCode ?? null,
      errorMessage: outcomeValues.errorMessage ?? null,
      warningsJson: outcomeValues.warningsJson ?? null,
    },
  }
}
