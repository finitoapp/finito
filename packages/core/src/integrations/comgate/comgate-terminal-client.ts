import { err, ok, type Result, type Task } from "@evolu/common"
import { base64 } from "@scure/base"
import { z } from "zod"
import { appFetchAsJson, type FetchDep } from "../../deps.ts"
import { defineError } from "../../error.ts"
import { IntegerSchema } from "../../modules/shared/schema.ts"

/**
 * Comgate CloudPOS REST API v2.0 (https://apidoc.comgate.cz/en/api/rest-terminal/):
 * remote control of a Comgate (SwitchioPay) card terminal over HTTP, the
 * `comgate` protocol of a `cardSwitchio` account (docs/plans/comgate-terminal.md).
 * Every call authenticates with HTTP Basic `login:secret` (the terminal's
 * "Terminal ID" and "Password"). Comgate sends no CORS headers, so only the
 * native app calls it.
 *
 * Every answer carries `code` (0 is success) and `message`; a non-zero code
 * is a {@link ComgateResultError} whatever the HTTP status.
 */

export const comgateBaseUrl = "https://payments.comgate.cz/v2.0"

/**
 * Whether `POST terminalPayment` answers at once or waits for the card is
 * not documented (phase 0 of the plan); 30 s is ample for an immediate answer.
 */
const COMGATE_TIMEOUT_MS = 30_000

export const ComgateCurrencySchema = z.enum(["CZK", "EUR"])
export type ComgateCurrency = z.output<typeof ComgateCurrencySchema>

/** What one payment may charge, in minor units, as Comgate documents it. */
export const comgateAmountLimits = {
  CZK: { min: 1_00, max: 1_000_000_00 },
  EUR: { min: 10, max: 40_000_00 },
} satisfies Record<
  ComgateCurrency,
  { readonly min: number; readonly max: number }
>

export interface ComgateTerminalApiDep {
  readonly comgateTerminalApi: {
    /** Comgate's production host unless an e2e build replaces it. */
    readonly baseUrl: string
  }
}

export const createComgateTerminalApiDep = ({
  baseUrl,
}: {
  readonly baseUrl?: string | undefined
} = {}): ComgateTerminalApiDep => ({
  comgateTerminalApi: {
    baseUrl: (baseUrl ?? comgateBaseUrl).replace(/\/+$/u, ""),
  },
})

/** A terminal's login. The secret never reaches an error or a log. */
export interface ComgateCredentials {
  readonly login: string
  readonly secret: string
}

const createComgateResultError = defineError("ComgateResultError")<{
  readonly code: number
  readonly message: string
  readonly status: number
}>()
/** Comgate answered with a non-zero `code` (1309 wrong amount, 1400 bad request, ...). */
export type ComgateResultError = ReturnType<typeof createComgateResultError>

const createComgateUnauthorizedError = defineError("ComgateUnauthorizedError")<{
  readonly status: number
}>()
/**
 * HTTP 401, or a 403 saying "Unauthorized access!" (or nothing readable):
 * the login or the secret is wrong, or the device's IP is not whitelisted.
 * Comgate answers other refusals with a 403 too (1400 "Invalid payment
 * status for storno."), which are {@link ComgateResultError}s.
 */
export type ComgateUnauthorizedError = ReturnType<
  typeof createComgateUnauthorizedError
>

const createComgateHttpError = defineError("ComgateHttpError")<{
  readonly message: string
  readonly status: number
  readonly responseBody: string
}>()
/** A non-2xx answer that carries no Comgate `code`. */
export type ComgateHttpError = ReturnType<typeof createComgateHttpError>

const createComgateApiError = defineError("ComgateApiError")<{
  readonly message: string
  readonly status: number
  readonly responseBody: string
  readonly cause?: unknown
}>()
/** A success answer that does not match the documented shape. */
export type ComgateApiError = ReturnType<typeof createComgateApiError>

const createComgateNoResponseError = defineError("ComgateNoResponseError")<{
  readonly error: unknown
}>()
/**
 * No answer at all: the network failed or the call timed out. For
 * {@link createComgateTerminalPayment} this means an unknown outcome: the
 * terminal may already be charging the card (comgate/0003).
 */
export type ComgateNoResponseError = ReturnType<
  typeof createComgateNoResponseError
>

export type ComgateClientError =
  | ComgateResultError
  | ComgateUnauthorizedError
  | ComgateHttpError
  | ComgateApiError
  | ComgateNoResponseError

/**
 * Comgate's codes that do not say the request was refused: 1100 "Unknown
 * error", 1200 "Database error", 1399 "Unexpected result", 1500 "Unknown
 * result".
 */
const comgateUnknownResultCodes: ReadonlySet<number> = new Set([
  1100, 1200, 1399, 1500,
])

export type ComgateTerminalRefusal = "busy" | "notConnected"

const comgateTerminalRefusals: Readonly<
  Record<string, ComgateTerminalRefusal>
> = {
  "Terminal busy": "busy",
  "Terminal not connected": "notConnected",
}

/**
 * Comgate's 1500 (HTTP 503) that names a terminal it could not reach: the
 * request never got to it, so the answer is a definite no (comgate/0003).
 * A payment created on a busy terminal comes back with a `transId` already
 * `CANCELLED`.
 */
export const comgateTerminalRefusal = (
  error: ComgateClientError
): ComgateTerminalRefusal | null =>
  error.type === "ComgateResultError" && error.code === 1500
    ? (comgateTerminalRefusals[error.message] ?? null)
    : null

/**
 * Whether a failed call may still have reached the terminal (comgate/0003):
 * no answer at all, a success answer we could not read, any server error
 * (HTTP 5xx, with or without a Comgate code), or one of Comgate's codes that
 * do not say the request was refused ({@link comgateUnknownResultCodes}).
 * A refused login, a code that refuses the request (1107, 1301, 1309, 1310,
 * 1400, ...) under a 4xx, and a terminal Comgate could not reach
 * ({@link comgateTerminalRefusal}) are a definite no. The reversal reads
 * an unknown result by the same rule (comgate/0006).
 */
export const isComgateUnknownOutcome = (error: ComgateClientError): boolean => {
  switch (error.type) {
    case "ComgateNoResponseError":
    case "ComgateApiError":
      return true
    case "ComgateUnauthorizedError":
      return false
    case "ComgateHttpError":
      return error.status >= 500
    case "ComgateResultError":
      return (
        comgateTerminalRefusal(error) === null &&
        (error.status >= 500 || comgateUnknownResultCodes.has(error.code))
      )
  }
}

const ResultEnvelopeSchema = z.object({
  code: z.number().int(),
  message: z.string().nullish(),
})

const request =
  <TSchema extends z.ZodType>({
    credentials,
    method,
    path,
    body,
    schema,
  }: {
    readonly credentials: ComgateCredentials
    readonly method: "GET" | "POST" | "DELETE"
    readonly path: string
    readonly body?: unknown
    readonly schema: TSchema
  }): Task<
    z.output<TSchema>,
    ComgateClientError,
    ComgateTerminalApiDep & FetchDep
  > =>
  async (run) => {
    const authorization = `Basic ${base64.encode(
      new TextEncoder().encode(`${credentials.login}:${credentials.secret}`)
    )}`
    const response = await run(
      appFetchAsJson(
        `${run.deps.comgateTerminalApi.baseUrl}/${path}`,
        {
          method,
          headers: {
            authorization,
            ...(body === undefined
              ? {}
              : { "content-type": "application/json" }),
          },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        },
        COMGATE_TIMEOUT_MS
      )
    )
    if (!response.ok) {
      return err(createComgateNoResponseError({ error: response.error.error }))
    }
    const { status, text, json } = response.value
    // Comgate's own failures may come with a 4xx/5xx status (closing's 503).
    const envelope = json.ok ? ResultEnvelopeSchema.safeParse(json.value) : null
    if (
      status === 401 ||
      (status === 403 &&
        (envelope?.success !== true ||
          envelope.data.message === "Unauthorized access!"))
    ) {
      return err(createComgateUnauthorizedError({ status }))
    }
    if (envelope?.success === true && envelope.data.code !== 0) {
      return err(
        createComgateResultError({
          code: envelope.data.code,
          message: envelope.data.message ?? "",
          status,
        })
      )
    }
    if (!response.value.ok) {
      return err(
        createComgateHttpError({
          message: `Comgate ${method} ${path} failed: ${status}`,
          status,
          responseBody: text,
        })
      )
    }
    const parsed = json.ok ? schema.safeParse(json.value) : null
    if (parsed?.success !== true) {
      return err(
        createComgateApiError({
          message: `Invalid Comgate ${method} ${path} response.`,
          status,
          responseBody: text,
          cause: json.ok ? parsed?.error : json.error,
        })
      )
    }
    return ok(parsed.data)
  }

/** An integer, tolerating a numeric string as Comgate's other APIs send. */
const LenientIntegerSchema = z.coerce.number().pipe(IntegerSchema)

const transIdPath = (transId: string) =>
  `terminalPayment/transId/${encodeURIComponent(transId)}.json`

// Payments

/**
 * Sends a payment to the terminal. `price` is the whole charge in minor
 * units, `tip` included (and `tip` below it). `refId` is ours, shown in
 * Comgate's portal. A {@link ComgateNoResponseError} is an unknown outcome.
 */
export const createComgateTerminalPayment =
  ({
    credentials,
    price,
    tip,
    currency,
    refId,
  }: {
    readonly credentials: ComgateCredentials
    readonly price: number
    readonly tip?: number
    readonly currency: ComgateCurrency
    readonly refId?: string
  }): Task<
    { readonly transId: string },
    ComgateClientError,
    ComgateTerminalApiDep & FetchDep
  > =>
  async (run) => {
    const response = await run(
      request({
        credentials,
        method: "POST",
        path: "terminalPayment.json",
        body: {
          price,
          ...(tip === undefined || tip === 0 ? {} : { tip }),
          curr: currency,
          ...(refId === undefined ? {} : { refId }),
        },
        schema: z.object({ transId: z.string().min(1) }),
      })
    )
    return response.ok ? ok({ transId: response.value.transId }) : response
  }

export const ComgatePaymentStatusSchema = z.enum([
  "PENDING",
  "PAID",
  "CANCELLED",
  "AUTHORIZED",
])
export type ComgatePaymentStatus = z.output<typeof ComgatePaymentStatusSchema>

const ComgatePaymentSchema = z.object({
  transId: z.string().min(1),
  status: ComgatePaymentStatusSchema,
  price: LenientIntegerSchema,
  tip: LenientIntegerSchema.nullish().transform((value) => value ?? null),
  curr: ComgateCurrencySchema,
  refId: z
    .string()
    .nullish()
    .transform((value) => value ?? null),
  /** Partial, e.g. `411111******1111`. */
  cardNumber: z
    .string()
    .nullish()
    .transform((value) => value || null),
  paymentErrorReason: z
    .string()
    .nullish()
    .transform((value) => value || null),
  reversed: z.boolean(),
})

/** One payment as Comgate reports it; `fee`, `cardValid` and `amountRefunded` are dropped. */
export type ComgatePayment = z.output<typeof ComgatePaymentSchema>

export const getComgateTerminalPayment = ({
  credentials,
  transId,
}: {
  readonly credentials: ComgateCredentials
  readonly transId: string
}): Task<
  ComgatePayment,
  ComgateClientError,
  ComgateTerminalApiDep & FetchDep
> =>
  request({
    credentials,
    method: "GET",
    path: transIdPath(transId),
    schema: ComgatePaymentSchema,
  })

const createComgateNotCancellableError = defineError(
  "ComgateNotCancellableError"
)<{ readonly message: string }>()
/**
 * 1400 (HTTP 403 "Invalid payment status for storno.", 404 "Transaction not
 * found"): unknown, not `PAID`, or the batch is already closed.
 */
export type ComgateNotCancellableError = ReturnType<
  typeof createComgateNotCancellableError
>

const createComgateUnknownResultError = defineError(
  "ComgateUnknownResultError"
)<{ readonly message: string }>()
/** 1500 "Unknown result, try again": read the payment's `reversed` to learn it. */
export type ComgateUnknownResultError = ReturnType<
  typeof createComgateUnknownResultError
>

/**
 * Reverses a whole `PAID` payment, before the terminal's closing only. A
 * terminal Comgate could not reach ({@link comgateTerminalRefusal}) comes
 * back as the {@link ComgateResultError} it is: nothing was reversed.
 */
export const cancelComgateTerminalPayment =
  ({
    credentials,
    transId,
  }: {
    readonly credentials: ComgateCredentials
    readonly transId: string
  }): Task<
    void,
    ComgateClientError | ComgateNotCancellableError | ComgateUnknownResultError,
    ComgateTerminalApiDep & FetchDep
  > =>
  async (run) => {
    const response = await run(
      request({
        credentials,
        method: "DELETE",
        path: transIdPath(transId),
        schema: z.object({}),
      })
    )
    if (response.ok) return ok()
    const error = response.error
    if (error.type === "ComgateResultError" && error.code === 1400) {
      return err(createComgateNotCancellableError({ message: error.message }))
    }
    if (
      error.type === "ComgateResultError" &&
      error.code === 1500 &&
      comgateTerminalRefusal(error) === null
    ) {
      return err(createComgateUnknownResultError({ message: error.message }))
    }
    return response
  }

// Terminal

export const ComgateTerminalStatusSchema = z.enum([
  "ONLINE",
  "OFFLINE",
  "BUSY",
  "UNKNOWN",
])
export type ComgateTerminalStatus = z.output<typeof ComgateTerminalStatusSchema>

export const getComgateTerminalStatus =
  (
    credentials: ComgateCredentials
  ): Task<
    ComgateTerminalStatus,
    ComgateClientError,
    ComgateTerminalApiDep & FetchDep
  > =>
  async (run) => {
    const response = await run(
      request({
        credentials,
        method: "GET",
        path: "terminal.json",
        schema: z.object({
          status: ComgateTerminalStatusSchema.catch("UNKNOWN"),
        }),
      })
    )
    return response.ok ? ok(response.value.status) : response
  }

// Closing

const ComgateClosingSchema = z.object({
  batchNumber: LenientIntegerSchema,
  batchData: z.array(
    z.object({
      /** Any currency the terminal took, not only the account's. */
      curr: z.string(),
      debitsCount: LenientIntegerSchema,
      debitsAmount: LenientIntegerSchema,
      creditsCount: LenientIntegerSchema,
      creditsAmount: LenientIntegerSchema,
    })
  ),
})
export type ComgateClosing = z.output<typeof ComgateClosingSchema>

export type ComgateClosingFailureReason =
  | "busy"
  | "notConnected"
  | "unfinished"
  | "providerUnavailable"
  | "other"

const closingFailureReasons: Readonly<
  Record<string, ComgateClosingFailureReason>
> = {
  ...comgateTerminalRefusals,
  "Closing unfinished": "unfinished",
  "Provider unavailable": "providerUnavailable",
}

const createComgateClosingFailedError = defineError(
  "ComgateClosingFailedError"
)<{
  readonly reason: ComgateClosingFailureReason
  readonly message: string
}>()
/** The closing did not complete (HTTP 503, code 1500); nothing is retried. */
export type ComgateClosingFailedError = ReturnType<
  typeof createComgateClosingFailedError
>

/** Closes the terminal's batch: its totals per currency since the last closing. */
export const closeComgateTerminal =
  (
    credentials: ComgateCredentials
  ): Task<
    ComgateClosing,
    ComgateClientError | ComgateClosingFailedError,
    ComgateTerminalApiDep & FetchDep
  > =>
  async (run) => {
    const response: Result<ComgateClosing, ComgateClientError> = await run(
      request({
        credentials,
        method: "POST",
        path: "terminalClosing.json",
        body: {},
        schema: ComgateClosingSchema,
      })
    )
    if (response.ok) return response
    const error = response.error
    if (error.type === "ComgateResultError" && error.code === 1500) {
      return err(
        createComgateClosingFailedError({
          reason: closingFailureReasons[error.message] ?? "other",
          message: error.message,
        })
      )
    }
    return response
  }
