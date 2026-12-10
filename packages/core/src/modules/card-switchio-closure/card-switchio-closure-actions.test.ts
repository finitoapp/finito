import {
  createIdFromString,
  err,
  type Result,
  testCreateRun,
} from "@evolu/common"
import { describe, expect, test } from "vitest"
import {
  type ComgateCredentials,
  type ComgateCurrency,
  createComgateTerminalApiDep,
  createComgateTerminalPayment,
  getComgateTerminalPayment,
} from "../../integrations/comgate/comgate-terminal-client.ts"
import { createFakeComgateTerminal } from "../../integrations/comgate/fake-comgate-terminal.ts"
import {
  createSwitchioLaunchRefusedError,
  createSwitchioResultUnreadableError,
  interpretSwitchioClosureResult,
  type SwitchioClosure,
  type SwitchioClosureDep,
  type SwitchioClosureError,
} from "../../switchio.ts"
import { createTestDateDep } from "../../testing/date-dep.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import {
  saveCardSwitchioAccount,
  setCardSwitchioComgateCredentials,
  setCardSwitchioProtocol,
} from "../account/account-actions.ts"
import { createCardSwitchioAccountId } from "../account/account-utils.ts"
import { registerDevice, removeDevice } from "../device/device-actions.ts"
import { NonEmptyString255, TimestampMs } from "../shared/schema.ts"
import {
  closeCardSwitchioBatch,
  closeComgateCardTerminal,
  recordRestoredCardSwitchioClosure,
} from "./card-switchio-closure-actions.ts"
import {
  cardSwitchioClosuresOfDeviceSinceQuery,
  cardSwitchioClosuresQuery,
  comgateTerminalClosuresQuery,
  lastCardSwitchioClosurePerDeviceQuery,
} from "./card-switchio-closure-queries.ts"
import {
  createCardSwitchioClosureId,
  isComgateClosureOutcomeUnknown,
} from "./card-switchio-closure-utils.ts"

const thisDevice = createIdFromString<"Device">("closure-this-device")
const otherDevice = createIdFromString<"Device">("closure-other-device")

const batchTotals = {
  shiftNumber: 3,
  batchNumber: 42,
  debitsCount: 5,
  debitsAmount: 128_900,
  creditsCount: 1,
  creditsAmount: 9_900,
  adjsCount: 0,
  adjsAmount: 0,
}

const closedBatch = {
  resultCode: -1,
  transactionResult: JSON.stringify({
    transactionType: "CLOSE_BATCH",
    dateTimeTerminal: "Nov 8, 2026 22:14:03",
    responseCode: "OK",
    batchTotals,
  }),
}

const setUp = async (
  results: ReadonlyArray<Result<SwitchioClosure, SwitchioClosureError>> = [
    interpretSwitchioClosureResult(closedBatch),
  ],
  /** Runs while the terminal is closing the batch, as another device would. */
  duringClose: () => Promise<void> = async () => {},
  /** Wraps the fake Comgate terminal's `fetch`, to answer otherwise. */
  wrapComgateFetch: (
    fake: typeof globalThis.fetch
  ) => typeof globalThis.fetch = (fake) => fake
) => {
  const testEvolu = await createEvoluTest()
  const comgate = createFakeComgateTerminal()
  const queue = [...results]
  let calls = 0
  const closureIds: string[] = []
  const dateDep = createTestDateDep()
  const switchioClosure: SwitchioClosureDep = {
    switchioClosure: {
      close: async ({ closureId }) => {
        calls += 1
        closureIds.push(closureId)
        await duringClose()
        const next = queue.shift()
        return (
          next ??
          err(
            createSwitchioResultUnreadableError({
              resultCode: null,
              rawResult: null,
            })
          )
        )
      },
    },
  }
  const run = testCreateRun({
    ...evoluTestDeps(testEvolu.evolu),
    ...dateDep,
    ...switchioClosure,
    ...createComgateTerminalApiDep(),
    fetch: wrapComgateFetch(comgate.fetch),
  })
  return {
    evolu: testEvolu.evolu,
    run,
    comgate,
    dateDep,
    calls: () => calls,
    closureIds: (): ReadonlyArray<string> => closureIds,
    async [Symbol.asyncDispose]() {
      await run[Symbol.asyncDispose]()
      await testEvolu[Symbol.asyncDispose]()
    },
  }
}

describe("closeCardSwitchioBatch", () => {
  test("records a closed batch under the device with the card account's currency", async () => {
    await using t = await setUp()
    await t.run.ok(saveCardSwitchioAccount({ enabled: true, currency: "CZK" }))

    const recorded = await t.run.orThrow(
      closeCardSwitchioBatch({ deviceId: thisDevice })
    )

    expect(recorded).toMatchObject({
      ...batchTotals,
      accountId: createCardSwitchioAccountId("CZK"),
      deviceId: thisDevice,
      currency: "CZK",
      terminalDateTime: "Nov 8, 2026 22:14:03",
    })
    await expect
      .poll(() => t.evolu.loadQuery(cardSwitchioClosuresQuery(30)))
      .toMatchObject([
        {
          id: recorded.id,
          deviceId: thisDevice,
          currency: "CZK",
          batchNumber: 42,
          debitsAmount: 128_900,
          closedAt: recorded.closedAt,
        },
      ])
  })

  test("writes nothing when the terminal does not close the batch", async () => {
    await using t = await setUp([
      interpretSwitchioClosureResult({
        resultCode: 2,
        transactionResult: JSON.stringify({ responseMessage: "Terminal busy" }),
      }),
      interpretSwitchioClosureResult({
        resultCode: 0,
        transactionResult: null,
      }),
    ])
    await t.run.ok(saveCardSwitchioAccount({ enabled: true, currency: "CZK" }))

    const busy = await t.run(closeCardSwitchioBatch({ deviceId: thisDevice }))
    const unknown = await t.run(
      closeCardSwitchioBatch({ deviceId: thisDevice })
    )

    expect(!busy.ok && busy.error.type).toBe("SwitchioClosureFailed")
    expect(!unknown.ok && unknown.error.type).toBe("SwitchioResultUnreadable")
    expect(await t.evolu.loadQuery(cardSwitchioClosuresQuery(30))).toEqual([])
  })

  test("reports a launch SwitchioPay refused as refused, not unknown, and writes nothing", async () => {
    await using t = await setUp([err(createSwitchioLaunchRefusedError())])
    await t.run.ok(saveCardSwitchioAccount({ enabled: true, currency: "CZK" }))

    const refused = await t.run(
      closeCardSwitchioBatch({ deviceId: thisDevice })
    )

    expect(!refused.ok && refused.error.type).toBe("SwitchioLaunchRefused")
    expect(await t.evolu.loadQuery(cardSwitchioClosuresQuery(30))).toEqual([])
  })

  test("records a batch the terminal closed even when card payments were switched off meanwhile", async () => {
    let switchOff = async () => {}
    await using t = await setUp(undefined, () => switchOff())
    await t.run.ok(saveCardSwitchioAccount({ enabled: true, currency: "CZK" }))
    switchOff = async () => {
      await t.run.ok(
        saveCardSwitchioAccount({ enabled: false, currency: "CZK" })
      )
    }

    const recorded = await t.run.orThrow(
      closeCardSwitchioBatch({ deviceId: thisDevice })
    )

    expect(recorded).toMatchObject({
      accountId: createCardSwitchioAccountId("CZK"),
      currency: "CZK",
    })
    await expect
      .poll(() => t.evolu.loadQuery(cardSwitchioClosuresQuery(30)))
      .toMatchObject([{ id: recorded.id, currency: "CZK" }])
  })

  test("does not launch the terminal without a card account", async () => {
    await using t = await setUp()

    const result = await t.run(closeCardSwitchioBatch({ deviceId: thisDevice }))

    expect(result).toEqual(err({ type: "CardSwitchioClosureAccountNotFound" }))
    expect(t.calls()).toBe(0)
  })
})

describe("recordRestoredCardSwitchioClosure", () => {
  test("records the same result once, whether it came back through the promise or after a restart", async () => {
    await using t = await setUp()
    await t.run.ok(saveCardSwitchioAccount({ enabled: true, currency: "CZK" }))

    const first = await t.run.orThrow(
      closeCardSwitchioBatch({ deviceId: thisDevice })
    )
    await expect
      .poll(() => t.evolu.loadQuery(cardSwitchioClosuresQuery(30)))
      .toHaveLength(1)

    t.dateDep.advance(60_000)
    const restored = await t.run.orThrow(
      recordRestoredCardSwitchioClosure({
        restored: { ...closedBatch, closureId: t.closureIds()[0] ?? null },
        deviceId: thisDevice,
      })
    )

    expect(t.closureIds()).toEqual([first.id])
    expect(restored.id).toBe(first.id)
    expect(restored.closedAt).toBe(first.closedAt)
    expect(
      await t.evolu.loadQuery(cardSwitchioClosuresQuery(30))
    ).toMatchObject([{ id: first.id, closedAt: first.closedAt }])
  })

  test("writes nothing for a restored result that cannot be read", async () => {
    await using t = await setUp()
    await t.run.ok(saveCardSwitchioAccount({ enabled: true, currency: "CZK" }))

    const result = await t.run(
      recordRestoredCardSwitchioClosure({
        restored: {
          resultCode: -1,
          transactionResult: "not json",
          closureId: null,
        },
        deviceId: thisDevice,
      })
    )

    expect(!result.ok && result.error.type).toBe("SwitchioResultUnreadable")
    expect(await t.evolu.loadQuery(cardSwitchioClosuresQuery(30))).toEqual([])
  })
})

describe("a closure's id", () => {
  const withoutTerminalTime = {
    resultCode: -1,
    transactionResult: JSON.stringify({ responseCode: "OK", batchTotals }),
  }

  test("keeps two closures apart when the terminal repeats the batch number and sends no time", async () => {
    await using t = await setUp([
      interpretSwitchioClosureResult(withoutTerminalTime),
      interpretSwitchioClosureResult(withoutTerminalTime),
    ])
    await t.run.ok(saveCardSwitchioAccount({ enabled: true, currency: "CZK" }))

    const first = await t.run.orThrow(
      closeCardSwitchioBatch({ deviceId: thisDevice })
    )
    t.dateDep.advance(60_000)
    const second = await t.run.orThrow(
      closeCardSwitchioBatch({ deviceId: thisDevice })
    )

    expect(second.id).not.toBe(first.id)
    expect(second.closedAt).toBeGreaterThan(first.closedAt)
    await expect
      .poll(() => t.evolu.loadQuery(cardSwitchioClosuresQuery(30)))
      .toHaveLength(2)
  })

  test("is derived from the result for a closure stored by a build that minted none", async () => {
    await using t = await setUp()
    await t.run.ok(saveCardSwitchioAccount({ enabled: true, currency: "CZK" }))

    const restored = await t.run.orThrow(
      recordRestoredCardSwitchioClosure({
        restored: { ...closedBatch, closureId: null },
        deviceId: thisDevice,
      })
    )

    expect(restored.id).toBe(
      createCardSwitchioClosureId({
        deviceId: thisDevice,
        closure: {
          batchNumber: batchTotals.batchNumber,
          terminalDateTime: "Nov 8, 2026 22:14:03",
        },
      })
    )
  })
})

describe("lastCardSwitchioClosurePerDeviceQuery", () => {
  test("lists each device's latest closure with the device's name", async () => {
    const nextBatch = (batchNumber: number) =>
      interpretSwitchioClosureResult({
        resultCode: -1,
        transactionResult: JSON.stringify({
          responseCode: "OK",
          batchTotals: { ...batchTotals, batchNumber },
        }),
      })
    await using t = await setUp([nextBatch(1), nextBatch(2), nextBatch(7)])
    await t.run.ok(saveCardSwitchioAccount({ enabled: true, currency: "CZK" }))
    for (const [id, name] of [
      [thisDevice, "Bar"],
      [otherDevice, "Terrace"],
    ] as const) {
      await t.run.ok(
        registerDevice({
          id,
          name: NonEmptyString255(name),
          deviceType: null,
          browserName: null,
          osName: null,
          joining: true,
        })
      )
    }

    await t.run.orThrow(closeCardSwitchioBatch({ deviceId: thisDevice }))
    t.dateDep.advance(60_000)
    await t.run.orThrow(closeCardSwitchioBatch({ deviceId: thisDevice }))
    t.dateDep.advance(60_000)
    await t.run.orThrow(closeCardSwitchioBatch({ deviceId: otherDevice }))

    await expect
      .poll(() => t.evolu.loadQuery(lastCardSwitchioClosurePerDeviceQuery))
      .toMatchObject([
        { deviceId: thisDevice, deviceName: "Bar", batchNumber: 2 },
        { deviceId: otherDevice, deviceName: "Terrace", batchNumber: 7 },
      ])
  })

  test("leaves out a removed device until it registers again", async () => {
    await using t = await setUp([
      interpretSwitchioClosureResult(closedBatch),
      interpretSwitchioClosureResult({
        ...closedBatch,
        transactionResult: JSON.stringify({
          responseCode: "OK",
          batchTotals: { ...batchTotals, batchNumber: 43 },
        }),
      }),
    ])
    await t.run.ok(saveCardSwitchioAccount({ enabled: true, currency: "CZK" }))
    const register = (id: typeof thisDevice, name: string) =>
      t.run.ok(
        registerDevice({
          id,
          name: NonEmptyString255(name),
          deviceType: null,
          browserName: null,
          osName: null,
          joining: true,
        })
      )
    await register(thisDevice, "Bar")
    await register(otherDevice, "Old phone")
    await t.run.orThrow(closeCardSwitchioBatch({ deviceId: thisDevice }))
    await t.run.orThrow(closeCardSwitchioBatch({ deviceId: otherDevice }))

    await t.run.ok(removeDevice(otherDevice))

    await expect
      .poll(() => t.evolu.loadQuery(lastCardSwitchioClosurePerDeviceQuery))
      .toMatchObject([{ deviceId: thisDevice }])

    await register(otherDevice, "Old phone")

    await expect
      .poll(() => t.evolu.loadQuery(lastCardSwitchioClosurePerDeviceQuery))
      .toHaveLength(2)
  })
})

describe("closeComgateCardTerminal (comgate/0007)", () => {
  const accountId = createCardSwitchioAccountId("CZK")
  const credentials: ComgateCredentials = {
    login: NonEmptyString255("T-0001"),
    secret: NonEmptyString255("s3cret"),
  }
  const terminalId = NonEmptyString255(credentials.login)

  type T = Awaited<ReturnType<typeof setUp>>

  const useComgate = async (t: T) => {
    await t.run.ok(saveCardSwitchioAccount({ enabled: true, currency: "CZK" }))
    await t.run.orThrow(
      setCardSwitchioProtocol({ accountId, protocol: "comgate" })
    )
    await t.run.ok(
      setCardSwitchioComgateCredentials({
        accountId,
        login: terminalId,
        secret: NonEmptyString255(credentials.secret),
      })
    )
  }

  /** A payment the terminal took, straight on the fake. */
  const pay = async (t: T, price: number, currency: ComgateCurrency) => {
    const { transId } = await t.run.orThrow(
      createComgateTerminalPayment({ credentials, price, currency })
    )
    await t.run.orThrow(getComgateTerminalPayment({ credentials, transId }))
  }

  const comgateClosures = (t: T) =>
    t.evolu.loadQuery(
      comgateTerminalClosuresQuery({ accountId, terminalId })(30)
    )

  test("records the terminal's closure under its login, with the totals in the account's currency only", async () => {
    await using t = await setUp()
    await useComgate(t)
    await pay(t, 250_00, "CZK")
    await pay(t, 120_00, "CZK")
    await pay(t, 9_50, "EUR")

    const id = await t.run.orThrow(
      closeComgateCardTerminal({ accountId, deviceId: otherDevice })
    )

    await expect
      .poll(() => comgateClosures(t))
      .toMatchObject([
        {
          id,
          accountId,
          deviceId: otherDevice,
          terminalId: "T-0001",
          currency: "CZK",
          batchNumber: 1,
          shiftNumber: null,
          debitsCount: 2,
          debitsAmount: 370_00,
          creditsCount: 0,
          creditsAmount: 0,
          adjsCount: null,
          adjsAmount: null,
          terminalDateTime: null,
        },
      ])
  })

  test("records a batch with nothing in the account's currency as zero", async () => {
    await using t = await setUp()
    await useComgate(t)
    await pay(t, 9_50, "EUR")

    await t.run.orThrow(
      closeComgateCardTerminal({ accountId, deviceId: thisDevice })
    )

    await expect
      .poll(() => comgateClosures(t))
      .toMatchObject([{ debitsCount: 0, debitsAmount: 0, currency: "CZK" }])
  })

  test("writes the same answer once, however often it is recorded", async () => {
    let firstAnswer: Response | undefined
    await using t = await setUp(
      undefined,
      undefined,
      (fake) => async (input, init) => {
        const url = new Request(input, init).url
        if (!url.endsWith("/terminalClosing.json")) return fake(input, init)
        firstAnswer ??= await fake(input, init)
        return firstAnswer.clone()
      }
    )
    await useComgate(t)
    await pay(t, 250_00, "CZK")

    const first = await t.run.orThrow(
      closeComgateCardTerminal({ accountId, deviceId: thisDevice })
    )
    await expect.poll(() => comgateClosures(t)).toHaveLength(1)
    const [recorded] = await comgateClosures(t)
    t.dateDep.advance(60_000)
    const second = await t.run.orThrow(
      closeComgateCardTerminal({ accountId, deviceId: otherDevice })
    )

    expect(second).toBe(first)
    expect(await comgateClosures(t)).toEqual([recorded])
  })

  test("writes nothing when the terminal is busy or not connected", async () => {
    await using t = await setUp()
    await useComgate(t)
    await pay(t, 250_00, "CZK")

    t.comgate.setTerminalStatus("BUSY")
    const busy = await t.run(
      closeComgateCardTerminal({ accountId, deviceId: thisDevice })
    )
    t.comgate.setTerminalStatus("OFFLINE")
    const offline = await t.run(
      closeComgateCardTerminal({ accountId, deviceId: thisDevice })
    )

    expect(busy).toMatchObject({
      ok: false,
      error: { type: "ComgateClosingFailedError", reason: "busy" },
    })
    expect(offline).toMatchObject({
      ok: false,
      error: { type: "ComgateClosingFailedError", reason: "notConnected" },
    })
    expect(await comgateClosures(t)).toEqual([])
  })

  test("writes nothing when Comgate refuses the login", async () => {
    await using t = await setUp(
      undefined,
      undefined,
      () => async () => new Response("Unauthorized", { status: 401 })
    )
    await useComgate(t)

    const result = await t.run(
      closeComgateCardTerminal({ accountId, deviceId: thisDevice })
    )

    expect(result).toMatchObject({
      ok: false,
      error: { type: "ComgateUnauthorizedError" },
    })
    expect(await comgateClosures(t)).toEqual([])
  })

  test("a server error without Comgate's answer is an unknown outcome, a busy terminal is not", async () => {
    await using t = await setUp(
      undefined,
      undefined,
      () => async () => new Response("Bad gateway", { status: 502 })
    )
    await useComgate(t)

    const result = await t.run(
      closeComgateCardTerminal({ accountId, deviceId: thisDevice })
    )

    expect(result).toMatchObject({
      ok: false,
      error: { type: "ComgateHttpError", status: 502 },
    })
    expect(!result.ok && isComgateClosureOutcomeUnknown(result.error)).toBe(
      true
    )
    expect(
      isComgateClosureOutcomeUnknown({
        type: "ComgateClosingFailedError",
        reason: "busy",
        message: "Terminal busy",
      })
    ).toBe(false)
    expect(await comgateClosures(t)).toEqual([])
  })

  test("closes through Comgate only on the comgate protocol, with a login", async () => {
    await using t = await setUp()
    await t.run.ok(saveCardSwitchioAccount({ enabled: true, currency: "CZK" }))

    const ecr = await t.run(
      closeComgateCardTerminal({ accountId, deviceId: thisDevice })
    )
    await t.run.orThrow(
      setCardSwitchioProtocol({ accountId, protocol: "comgate" })
    )
    const noLogin = await t.run(
      closeComgateCardTerminal({ accountId, deviceId: thisDevice })
    )

    expect(!ecr.ok && ecr.error.type).toBe("CardSwitchioNotComgate")
    expect(!noLogin.ok && noLogin.error.type).toBe("ComgateLoginMissing")
  })

  test("keeps the SwitchioPay closures of each phone apart from the terminal's", async () => {
    await using t = await setUp()
    await t.run.ok(saveCardSwitchioAccount({ enabled: true, currency: "CZK" }))
    const ecr = await t.run.orThrow(
      closeCardSwitchioBatch({ deviceId: thisDevice })
    )
    await useComgate(t)
    t.dateDep.advance(60_000)
    const comgate = await t.run.orThrow(
      closeComgateCardTerminal({ accountId, deviceId: thisDevice })
    )

    await expect.poll(() => comgateClosures(t)).toMatchObject([{ id: comgate }])
    expect(
      await t.evolu.loadQuery(cardSwitchioClosuresQuery(30))
    ).toMatchObject([{ id: ecr.id, terminalId: null, shiftNumber: 3 }])
    expect(
      await t.evolu.loadQuery(lastCardSwitchioClosurePerDeviceQuery)
    ).toMatchObject([{ id: ecr.id }])
    expect(
      await t.evolu.loadQuery(
        cardSwitchioClosuresOfDeviceSinceQuery({
          deviceId: thisDevice,
          since: TimestampMs(ecr.closedAt),
        })
      )
    ).toEqual([])
  })
})
