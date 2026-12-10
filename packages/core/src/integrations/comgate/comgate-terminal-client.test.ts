import { testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"

import type { FetchDep } from "../../deps.ts"
import {
  type ComgateTerminalApiDep,
  cancelComgateTerminalPayment,
  closeComgateTerminal,
  createComgateTerminalApiDep,
  createComgateTerminalPayment,
  getComgateTerminalPayment,
  getComgateTerminalStatus,
  isComgateUnknownOutcome,
} from "./comgate-terminal-client.ts"
import {
  createFakeComgateTerminal,
  fakeComgateAmounts,
} from "./fake-comgate-terminal.ts"

const credentials = { login: "T-1", secret: "s3cret" } as const
// base64("T-1:s3cret")
const authorization = "Basic VC0xOnMzY3JldA=="

interface Recorded {
  readonly url: string
  readonly method: string
  readonly headers: Record<string, string>
  readonly body: unknown
}

const setup = (reply: unknown, status = 200) => {
  const requests: Recorded[] = []
  const deps = {
    ...createComgateTerminalApiDep(),
    fetch: async (input, init) => {
      requests.push({
        url: String(input),
        method: String(init?.method),
        headers: init?.headers as Record<string, string>,
        body:
          init?.body === undefined ? undefined : JSON.parse(String(init.body)),
      })
      return typeof reply === "string"
        ? new Response(reply, { status })
        : Response.json(reply, { status })
    },
  } satisfies ComgateTerminalApiDep & FetchDep
  return { requests, deps }
}

const paidPayment = {
  code: 0,
  message: "OK",
  transId: "AB12-CD34-EF56",
  status: "PAID",
  price: 11_000,
  tip: 1_000,
  curr: "CZK",
  refId: "2026001",
  fee: "unknown",
  cardValid: "12/30",
  cardNumber: "411111******1111",
  reversed: false,
  amountRefunded: "0",
}

describe("comgate terminal client", () => {
  test("creates a payment with Basic auth and the tip inside the price", async () => {
    const { requests, deps } = setup({
      code: 0,
      message: "OK",
      transId: "AB12-CD34-EF56",
    })
    await using run = testCreateRun(deps)

    const result = await run(
      createComgateTerminalPayment({
        credentials,
        price: 11_000,
        tip: 1_000,
        currency: "CZK",
        refId: "2026001",
      })
    )

    expect(result).toEqual({ ok: true, value: { transId: "AB12-CD34-EF56" } })
    expect(requests).toEqual([
      {
        url: "https://payments.comgate.cz/v2.0/terminalPayment.json",
        method: "POST",
        headers: { authorization, "content-type": "application/json" },
        body: { price: 11_000, tip: 1_000, curr: "CZK", refId: "2026001" },
      },
    ])
  })

  test("leaves out a zero tip and a missing refId", async () => {
    const { requests, deps } = setup({ code: 0, message: "OK", transId: "X" })
    await using run = testCreateRun(deps)

    await run(
      createComgateTerminalPayment({
        credentials,
        price: 500,
        tip: 0,
        currency: "EUR",
      })
    )

    expect(requests[0]?.body).toEqual({ price: 500, curr: "EUR" })
  })

  test("reads a payment and drops what Payky does not keep", async () => {
    const { requests, deps } = setup(paidPayment)
    await using run = testCreateRun(deps)

    const result = await run(
      getComgateTerminalPayment({ credentials, transId: "AB12/CD34" })
    )

    expect(result).toEqual({
      ok: true,
      value: {
        transId: "AB12-CD34-EF56",
        status: "PAID",
        price: 11_000,
        tip: 1_000,
        curr: "CZK",
        refId: "2026001",
        cardNumber: "411111******1111",
        paymentErrorReason: null,
        reversed: false,
      },
    })
    expect(requests).toEqual([
      {
        url: "https://payments.comgate.cz/v2.0/terminalPayment/transId/AB12%2FCD34.json",
        method: "GET",
        headers: { authorization },
        body: undefined,
      },
    ])
  })

  test("a non-zero code is a result error, whatever the HTTP status", async () => {
    for (const status of [200, 400]) {
      const { deps } = setup({ code: 1309, message: "Wrong amount" }, status)
      await using run = testCreateRun(deps)

      const result = await run(
        createComgateTerminalPayment({ credentials, price: 1, currency: "CZK" })
      )

      expect(result).toEqual({
        ok: false,
        error: {
          type: "ComgateResultError",
          code: 1309,
          message: "Wrong amount",
          status,
        },
      })
    }
  })

  test("401 and 403 are bad credentials, carrying no secret", async () => {
    for (const [reply, status] of [
      ["Unauthorized", 401],
      ["Forbidden", 403],
      // Comgate's own answer to a wrong password, as tried live.
      [{ code: 1400, message: "Unauthorized access!" }, 403],
    ] as const) {
      const { deps } = setup(reply, status)
      await using run = testCreateRun(deps)

      const result = await run(getComgateTerminalStatus(credentials))

      expect(result).toEqual({
        ok: false,
        error: { type: "ComgateUnauthorizedError", status },
      })
      expect(JSON.stringify(result)).not.toContain("s3cret")
      expect(JSON.stringify(result)).not.toContain(authorization)
    }
  })

  test("a 403 refusing something else than the login is a result error", async () => {
    const { deps } = setup(
      { code: 1400, message: "Invalid payment status for storno." },
      403
    )
    await using run = testCreateRun(deps)

    expect(
      await run(cancelComgateTerminalPayment({ credentials, transId: "T1" }))
    ).toEqual({
      ok: false,
      error: {
        type: "ComgateNotCancellableError",
        message: "Invalid payment status for storno.",
      },
    })
  })

  test("a terminal Comgate could not reach is a definite no", async () => {
    for (const message of ["Terminal busy", "Terminal not connected"]) {
      const reply = { transId: "IT27-RO0N-IOAB", code: 1500, message }
      const created = await (async () => {
        const { deps } = setup(reply, 503)
        await using run = testCreateRun(deps)
        return run(
          createComgateTerminalPayment({
            credentials,
            price: 500,
            currency: "CZK",
          })
        )
      })()
      const reversed = await (async () => {
        const { deps } = setup(reply, 503)
        await using run = testCreateRun(deps)
        return run(cancelComgateTerminalPayment({ credentials, transId: "T1" }))
      })()

      for (const result of [created, reversed]) {
        expect(result).toEqual({
          ok: false,
          error: {
            type: "ComgateResultError",
            code: 1500,
            message,
            status: 503,
          },
        })
        expect(
          !result.ok &&
            result.error.type === "ComgateResultError" &&
            isComgateUnknownOutcome(result.error)
        ).toBe(false)
      }
    }
    // Any other 1500 still may have reached the terminal.
    expect(
      isComgateUnknownOutcome({
        type: "ComgateResultError",
        code: 1500,
        message: "Unknown result, try again",
        status: 503,
      })
    ).toBe(true)
  })

  test("a non-2xx answer without a code is an HTTP error", async () => {
    const { deps } = setup("<html>Bad gateway</html>", 502)
    await using run = testCreateRun(deps)

    const result = await run(getComgateTerminalStatus(credentials))

    expect(result).toMatchObject({
      ok: false,
      error: { type: "ComgateHttpError", status: 502 },
    })
  })

  test("a success answer of the wrong shape is an API error", async () => {
    const { deps } = setup({ code: 0, message: "OK" })
    await using run = testCreateRun(deps)

    const result = await run(
      createComgateTerminalPayment({ credentials, price: 500, currency: "CZK" })
    )

    expect(result).toMatchObject({
      ok: false,
      error: { type: "ComgateApiError", status: 200 },
    })
  })

  test("no answer is a no-response error", async () => {
    const deps = {
      ...createComgateTerminalApiDep(),
      fetch: async () => {
        throw new TypeError("Network request failed")
      },
    } satisfies ComgateTerminalApiDep & FetchDep
    await using run = testCreateRun(deps)

    const result = await run(
      createComgateTerminalPayment({ credentials, price: 500, currency: "CZK" })
    )

    expect(result).toMatchObject({
      ok: false,
      error: { type: "ComgateNoResponseError" },
    })
  })

  test("cancel tells 1400 and 1500 apart", async () => {
    const cases = [
      [
        { code: 0, message: "OK" },
        { ok: true, value: undefined },
      ],
      [
        { code: 1400, message: "Bad request" },
        {
          ok: false,
          error: {
            type: "ComgateNotCancellableError",
            message: "Bad request",
          },
        },
      ],
      [
        { code: 1500, message: "Unknown result, try again" },
        {
          ok: false,
          error: {
            type: "ComgateUnknownResultError",
            message: "Unknown result, try again",
          },
        },
      ],
      [
        { code: 1200, message: "Database error" },
        {
          ok: false,
          error: {
            type: "ComgateResultError",
            code: 1200,
            message: "Database error",
            status: 200,
          },
        },
      ],
    ] as const
    for (const [reply, expected] of cases) {
      const { requests, deps } = setup(reply)
      await using run = testCreateRun(deps)

      const result = await run(
        cancelComgateTerminalPayment({ credentials, transId: "T1" })
      )

      expect(result).toEqual(expected)
      expect(requests[0]).toMatchObject({
        url: "https://payments.comgate.cz/v2.0/terminalPayment/transId/T1.json",
        method: "DELETE",
      })
    }
  })

  test("reads the terminal status, an unknown one as UNKNOWN", async () => {
    for (const [status, expected] of [
      ["BUSY", "BUSY"],
      ["REBOOTING", "UNKNOWN"],
    ]) {
      const { requests, deps } = setup({ status })
      await using run = testCreateRun(deps)

      expect(await run(getComgateTerminalStatus(credentials))).toEqual({
        ok: true,
        value: expected,
      })
      expect(requests[0]?.url).toBe(
        "https://payments.comgate.cz/v2.0/terminal.json"
      )
    }
  })

  test("closes the batch", async () => {
    const { requests, deps } = setup({
      code: 0,
      message: "OK",
      batchNumber: 7,
      batchData: [
        {
          curr: "CZK",
          creditsAmount: 0,
          creditsCount: 0,
          debitsAmount: "12900",
          debitsCount: 2,
        },
      ],
    })
    await using run = testCreateRun(deps)

    expect(await run(closeComgateTerminal(credentials))).toEqual({
      ok: true,
      value: {
        batchNumber: 7,
        batchData: [
          {
            curr: "CZK",
            creditsAmount: 0,
            creditsCount: 0,
            debitsAmount: 12_900,
            debitsCount: 2,
          },
        ],
      },
    })
    expect(requests).toEqual([
      {
        url: "https://payments.comgate.cz/v2.0/terminalClosing.json",
        method: "POST",
        headers: { authorization, "content-type": "application/json" },
        body: {},
      },
    ])
  })

  test("an unfinished closing names its reason", async () => {
    for (const [message, reason] of [
      ["Terminal busy", "busy"],
      ["Terminal not connected", "notConnected"],
      ["Closing unfinished", "unfinished"],
      ["Provider unavailable", "providerUnavailable"],
      ["Something else", "other"],
    ]) {
      const { deps } = setup({ code: 1500, message }, 503)
      await using run = testCreateRun(deps)

      expect(await run(closeComgateTerminal(credentials))).toEqual({
        ok: false,
        error: { type: "ComgateClosingFailedError", reason, message },
      })
    }
  })

  test("takes an e2e base URL", async () => {
    const { requests, deps } = setup({ status: "ONLINE" })
    await using run = testCreateRun({
      ...deps,
      ...createComgateTerminalApiDep({
        baseUrl: "http://10.0.2.2:4000/comgate/",
      }),
    })

    await run(getComgateTerminalStatus(credentials))

    expect(requests[0]?.url).toBe("http://10.0.2.2:4000/comgate/terminal.json")
  })
})

describe("fake comgate terminal", () => {
  const setupFake = () => {
    const terminal = createFakeComgateTerminal()
    const deps = {
      ...createComgateTerminalApiDep(),
      fetch: terminal.fetch,
    } satisfies ComgateTerminalApiDep & FetchDep
    return { terminal, deps }
  }

  const pay = async (
    deps: ReturnType<typeof setupFake>["deps"],
    price: number
  ) => {
    await using run = testCreateRun(deps)
    return run(
      createComgateTerminalPayment({ credentials, price, currency: "CZK" })
    )
  }

  const status = async (
    deps: ReturnType<typeof setupFake>["deps"],
    transId: string
  ) => {
    await using run = testCreateRun(deps)
    const result = await run(
      getComgateTerminalPayment({ credentials, transId })
    )
    return result.ok ? result.value : result.error
  }

  test("a payment is paid once read, reversed, and closed out of the batch", async () => {
    const { deps } = setupFake()
    const kept = await pay(deps, 250_00)
    const reversed = await pay(deps, 100_00)
    if (!kept.ok || !reversed.ok) throw new Error("payment not created")

    expect(await status(deps, kept.value.transId)).toMatchObject({
      status: "PAID",
      cardNumber: "411111******1111",
    })
    await status(deps, reversed.value.transId)

    await using run = testCreateRun(deps)
    expect(
      await run(
        cancelComgateTerminalPayment({
          credentials,
          transId: reversed.value.transId,
        })
      )
    ).toEqual({ ok: true, value: undefined })
    expect(await status(deps, reversed.value.transId)).toMatchObject({
      reversed: true,
    })

    expect(await run(closeComgateTerminal(credentials))).toEqual({
      ok: true,
      value: {
        batchNumber: 1,
        batchData: [
          {
            curr: "CZK",
            debitsCount: 1,
            debitsAmount: 250_00,
            creditsCount: 0,
            creditsAmount: 0,
          },
        ],
      },
    })
    // After the closing, the batch is empty and nothing can be reversed.
    expect(
      await run(
        cancelComgateTerminalPayment({
          credentials,
          transId: kept.value.transId,
        })
      )
    ).toMatchObject({
      ok: false,
      error: { type: "ComgateNotCancellableError" },
    })
    expect(await run(closeComgateTerminal(credentials))).toEqual({
      ok: true,
      value: { batchNumber: 2, batchData: [] },
    })
  })

  test("the magic amounts", async () => {
    const { terminal, deps } = setupFake()

    const declined = await pay(deps, fakeComgateAmounts.declined)
    const pending = await pay(deps, fakeComgateAmounts.pending)
    if (!declined.ok || !pending.ok) throw new Error("payment not created")
    expect(await status(deps, declined.value.transId)).toMatchObject({
      status: "CANCELLED",
      paymentErrorReason: "Declined",
    })
    expect(await status(deps, pending.value.transId)).toMatchObject({
      status: "PENDING",
    })

    expect(await pay(deps, fakeComgateAmounts.lostResponse)).toMatchObject({
      ok: false,
      error: { type: "ComgateNoResponseError" },
    })
    expect(terminal.payment("FAKE-0003")?.price).toBe(
      fakeComgateAmounts.lostResponse
    )

    const unknown = await pay(deps, fakeComgateAmounts.reversalUnknown)
    if (!unknown.ok) throw new Error("payment not created")
    await status(deps, unknown.value.transId)
    await using run = testCreateRun(deps)
    expect(
      await run(
        cancelComgateTerminalPayment({
          credentials,
          transId: unknown.value.transId,
        })
      )
    ).toMatchObject({ ok: false, error: { type: "ComgateUnknownResultError" } })
    expect(await status(deps, unknown.value.transId)).toMatchObject({
      reversed: true,
    })

    expect(await pay(deps, 50)).toMatchObject({
      ok: false,
      error: { type: "ComgateResultError", code: 1309 },
    })
  })

  test("terminal status and an unfinished closing", async () => {
    const { terminal, deps } = setupFake()
    await using run = testCreateRun(deps)

    terminal.setTerminalStatus("BUSY")
    expect(await run(getComgateTerminalStatus(credentials))).toEqual({
      ok: true,
      value: "BUSY",
    })
    expect(await run(closeComgateTerminal(credentials))).toMatchObject({
      ok: false,
      error: { type: "ComgateClosingFailedError", reason: "busy" },
    })
  })
})
