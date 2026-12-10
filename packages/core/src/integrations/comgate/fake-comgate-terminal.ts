import {
  type ComgateCurrency,
  ComgateCurrencySchema,
  type ComgatePaymentStatus,
  type ComgateTerminalStatus,
  comgateAmountLimits,
  comgateBaseUrl,
} from "./comgate-terminal-client.ts"

/**
 * An in-memory Comgate CloudPOS terminal behind a `fetch`, for unit tests,
 * the demo and e2e. Like Comgate's simulator, the amount decides the outcome
 * ({@link fakeComgateAmounts}); any other payment is `PENDING` until its
 * first status read, which finds it `PAID`. Any Basic login is accepted;
 * a call without one gets HTTP 403, as a wrong one does at Comgate. Its
 * refusals answer as Comgate's did when tried live (`docs/comgate.md`).
 */

/** `price` values (minor units, tip included) with a scripted outcome. */
export const fakeComgateAmounts = {
  /** The first status read finds it `CANCELLED`, "Declined". */
  declined: 13_00,
  /** Stays `PENDING`: nobody presents a card. */
  pending: 14_00,
  /** Created, but the answer to `POST terminalPayment` is lost. */
  lostResponse: 15_00,
  /** Paid; its reversal goes through but answers 1500 "Unknown result". */
  reversalUnknown: 16_00,
} as const

interface FakePayment {
  readonly transId: string
  readonly price: number
  readonly tip: number
  readonly curr: ComgateCurrency
  readonly refId: string | null
  status: ComgatePaymentStatus
  reversed: boolean
  closed: boolean
}

export const createFakeComgateTerminal = ({
  baseUrl = comgateBaseUrl,
}: {
  readonly baseUrl?: string
} = {}) => {
  const payments = new Map<string, FakePayment>()
  let terminalStatus: ComgateTerminalStatus = "ONLINE"
  let batchNumber = 0

  const respond = (body: unknown, status = 200) =>
    Response.json(body, { status })
  const result = (code: number, message: string, status = 200) =>
    respond({ code, message }, status)
  /** A terminal that is not `ONLINE` refuses a payment and a reversal. */
  const terminalRefusal = (extra: Record<string, unknown> = {}) =>
    respond(
      {
        ...extra,
        code: 1500,
        message:
          terminalStatus === "BUSY"
            ? "Terminal busy"
            : "Terminal not connected",
      },
      503
    )

  const view = (payment: FakePayment) => ({
    code: 0,
    message: "OK",
    transId: payment.transId,
    status: payment.status,
    price: payment.price,
    tip: payment.tip,
    curr: payment.curr,
    refId: payment.refId,
    fee: "unknown",
    ...(payment.status === "PAID"
      ? { cardNumber: "411111******1111", cardValid: "12/30" }
      : {}),
    ...(payment.status === "CANCELLED"
      ? { paymentErrorReason: "Declined" }
      : {}),
    reversed: payment.reversed,
    amountRefunded: payment.reversed ? String(payment.price) : "0",
  })

  const create = (body: Record<string, unknown>): Response => {
    const curr = ComgateCurrencySchema.safeParse(body.curr)
    if (!curr.success) return result(1310, "Unknown currency")
    const price = body.price
    const tip = body.tip ?? 0
    const limits = comgateAmountLimits[curr.data]
    if (
      typeof price !== "number" ||
      typeof tip !== "number" ||
      !Number.isInteger(price) ||
      price < limits.min ||
      price > limits.max ||
      tip >= price
    )
      return result(1309, "Wrong amount")
    const transId = `FAKE-${String(payments.size + 1).padStart(4, "0")}`
    const online = terminalStatus === "ONLINE"
    payments.set(transId, {
      transId,
      price,
      tip,
      curr: curr.data,
      refId: typeof body.refId === "string" ? body.refId : null,
      // Comgate names the payment it refused, cancelled at once.
      status: online ? "PENDING" : "CANCELLED",
      reversed: false,
      closed: false,
    })
    if (!online) return terminalRefusal({ transId })
    if (price === fakeComgateAmounts.lostResponse)
      throw new TypeError("Failed to fetch (response lost)")
    return respond({ code: 0, message: "OK", transId })
  }

  const read = (payment: FakePayment): Response => {
    if (
      payment.status === "PENDING" &&
      payment.price !== fakeComgateAmounts.pending
    )
      payment.status =
        payment.price === fakeComgateAmounts.declined ? "CANCELLED" : "PAID"
    return respond(view(payment))
  }

  const reverse = (payment: FakePayment): Response => {
    if (terminalStatus !== "ONLINE") return terminalRefusal()
    if (payment.status !== "PAID" || payment.reversed || payment.closed)
      return result(1400, "Invalid payment status for storno.", 403)
    payment.reversed = true
    return payment.price === fakeComgateAmounts.reversalUnknown
      ? result(1500, "Unknown result, try again")
      : result(0, "OK")
  }

  const close = (): Response => {
    if (terminalStatus !== "ONLINE") return terminalRefusal()
    const batch = [...payments.values()].filter(
      (payment) =>
        !payment.closed && payment.status === "PAID" && !payment.reversed
    )
    for (const payment of payments.values())
      if (payment.status === "PAID") payment.closed = true
    batchNumber += 1
    const currencies = [...new Set(batch.map((payment) => payment.curr))]
    return respond({
      code: 0,
      message: "OK",
      batchNumber,
      batchData: currencies.map((curr) => {
        const paid = batch.filter((payment) => payment.curr === curr)
        return {
          curr,
          debitsCount: paid.length,
          debitsAmount: paid.reduce((sum, payment) => sum + payment.price, 0),
          creditsCount: 0,
          creditsAmount: 0,
        }
      }),
    })
  }

  const fetchFake: typeof globalThis.fetch = async (input, init) => {
    const request = new Request(input, init)
    if (!request.headers.get("authorization")?.startsWith("Basic "))
      return result(1400, "Unauthorized access!", 403)
    const path = request.url.slice(baseUrl.replace(/\/+$/u, "").length)
    const route = `${request.method} ${path}`

    const transId = /^\/terminalPayment\/transId\/(.+)\.json$/u.exec(path)?.[1]
    if (transId !== undefined) {
      const payment = payments.get(decodeURIComponent(transId))
      if (payment === undefined)
        return result(1400, "Transaction not found", 404)
      if (request.method === "GET") return read(payment)
      if (request.method === "DELETE") return reverse(payment)
    }
    if (route === "POST /terminalPayment.json")
      return create((await request.json()) as Record<string, unknown>)
    if (route === "GET /terminal.json")
      return respond({ code: 0, message: "OK", status: terminalStatus })
    if (route === "POST /terminalClosing.json") return close()
    return result(1400, "Bad request", 404)
  }

  return {
    fetch: fetchFake,
    setTerminalStatus: (status: ComgateTerminalStatus) => {
      terminalStatus = status
    },
    /** The terminal's side of a payment, for asserting what it charged. */
    payment: (transId: string) => payments.get(transId),
  }
}

export type FakeComgateTerminal = ReturnType<typeof createFakeComgateTerminal>
