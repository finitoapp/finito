import { type Task, testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { createTestDeviceAccountDep } from "../../testing/background-jobs.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import {
  createRowId,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import { NumberingCodeIndex } from "../shared/numbering.ts"
import { DateStringSchema, NonNegativeInteger } from "../shared/schema.ts"
import type { PaymentNumberRow } from "./payment-number.ts"
import {
  type PaymentNumberDeps,
  upsertPaymentNumberRows,
  withNextPaymentNumber,
} from "./payment-number-actions.ts"
import { paymentNumberByPaymentIdQuery } from "./payment-number-queries.ts"
import { formatPaymentNumber } from "./payment-number-utils.ts"

const createNextPaymentNumber =
  (
    input: Parameters<typeof withNextPaymentNumber>[0]
  ): Task<PaymentNumberRow, never, PaymentNumberDeps> =>
  (run) =>
    run(
      withNextPaymentNumber(input, async (paymentNumber) => {
        const { evoluOwner } = run.deps
        await runMutationWithCompletion((options) =>
          upsertPaymentNumberRows(run.deps.evolu, paymentNumber, {
            ...options,
            owner: evoluOwner,
          })
        )
        return paymentNumber
      })
    )

const dateString = DateStringSchema.decode
const till = createRowId<"Device">()
const tablet = createRowId<"Device">()

const setUp = async () => {
  const testEvolu = await createEvoluTest()
  const deps = {
    ...evoluTestDeps(testEvolu.evolu),
    ...testEvolu.deviceAccount,
  }
  const run = testCreateRun(deps)
  const numberOn = async (
    deviceId: typeof till | null,
    date: string
  ): Promise<string> => {
    const row = await run.ok(
      createNextPaymentNumber({
        id: createRowId<"Payment">(),
        date: dateString(date),
        deviceId,
      })
    )
    return formatPaymentNumber(row)
  }
  return {
    ...testEvolu,
    deps,
    run,
    numberOn,
    [Symbol.asyncDispose]: async () => {
      await run[Symbol.asyncDispose]()
      await testEvolu[Symbol.asyncDispose]()
    },
  }
}

describe("payment numbers", () => {
  test("a legacy payment without a date keeps its serial in detail", async () => {
    await using context = await setUp()
    const id = createRowId<"Payment">()
    await runMutationWithCompletion((options) =>
      upsertPaymentNumberRows(
        context.evolu,
        {
          id,
          serialNumber: NonNegativeInteger(42),
          date: null,
          codeIndex: null,
        },
        { ...options, owner: context.deps.evoluOwner }
      )
    )
    const [row] = await context.evolu.loadQuery(
      paymentNumberByPaymentIdQuery(id)
    )
    expect(row && formatPaymentNumber(row)).toBe("42")
  })

  test("a serial runs from 1 each day under the device's code", async () => {
    await using context = await setUp()
    const { numberOn } = context

    expect(await numberOn(till, "2026-06-05")).toBe("260605-A-1")
    expect(await numberOn(till, "2026-06-05")).toBe("260605-A-2")
    expect(await numberOn(tablet, "2026-06-05")).toBe("260605-B-1")
    expect(await numberOn(till, "2026-06-06")).toBe("260606-A-1")
    expect(await numberOn(tablet, "2026-06-05")).toBe("260605-B-2")
  })

  test("a payment without a device numbers in a series of its own", async () => {
    await using context = await setUp()
    const { numberOn } = context

    expect(await numberOn(till, "2026-06-05")).toBe("260605-A-1")
    expect(await numberOn(null, "2026-06-05")).toBe("260605-1")
    expect(await numberOn(null, "2026-06-05")).toBe("260605-2")
  })

  test("a device whose app database was emptied continues its daily serial", async () => {
    await using tabletDevice = await createTestDeviceAccountDep()
    const numberOnTablet = async (
      context: Awaited<ReturnType<typeof setUp>>
    ) => {
      await using onTablet = testCreateRun({
        ...context.deps,
        ...tabletDevice.deviceAccount,
      })
      const row = await onTablet.ok(
        createNextPaymentNumber({
          id: createRowId<"Payment">(),
          date: dateString("2026-06-05"),
          deviceId: tablet,
        })
      )
      return formatPaymentNumber(row)
    }
    {
      await using before = await setUp()
      expect(await before.numberOn(till, "2026-06-05")).toBe("260605-A-1")
      expect(await numberOnTablet(before)).toBe("260605-B-1")
    }

    // The tablet's account is removed and added again: its app database
    // starts empty, but the code and daily serial survive on the device.
    await using emptied = await setUp()
    expect(await numberOnTablet(emptied)).toBe("260605-B-2")
  })

  test("a higher synced serial advances the device's daily counter", async () => {
    await using context = await setUp()
    expect(await context.numberOn(till, "2026-06-05")).toBe("260605-A-1")
    await runMutationWithCompletion((options) =>
      upsertPaymentNumberRows(
        context.evolu,
        {
          id: createRowId<"Payment">(),
          serialNumber: NonNegativeInteger(42),
          date: dateString("2026-06-05"),
          codeIndex: NumberingCodeIndex(1),
        },
        { ...options, owner: context.deps.evoluOwner }
      )
    )
    expect(await context.numberOn(till, "2026-06-05")).toBe("260605-A-43")
  })

  test("two takers at once on one device take two serials", async () => {
    await using context = await setUp()
    await using firstTab = testCreateRun(context.deps)
    await using secondTab = testCreateRun(context.deps)
    const take = (run: typeof secondTab) =>
      run.ok(
        createNextPaymentNumber({
          id: createRowId<"Payment">(),
          date: dateString("2026-06-05"),
          deviceId: till,
        })
      )

    const rows = await Promise.all([take(firstTab), take(secondTab)])

    expect(rows.map((row) => row.serialNumber).sort()).toEqual([1, 2])
  })
})

describe("formatPaymentNumber", () => {
  test("reads as the day, the code and the serial, each part only when there is one", () => {
    const date = dateString("2026-12-15")
    expect(
      formatPaymentNumber({ date, codeIndex: null, serialNumber: null })
    ).toBeNull()
    expect(
      formatPaymentNumber({
        date,
        codeIndex: NumberingCodeIndex(1),
        serialNumber: 17,
      })
    ).toBe("261215-A-17")
    expect(
      formatPaymentNumber({
        date,
        codeIndex: NumberingCodeIndex(28),
        serialNumber: 3,
      })
    ).toBe("261215-AB-3")
    expect(
      formatPaymentNumber({ date, codeIndex: null, serialNumber: 17 })
    ).toBe("261215-17")
    expect(
      formatPaymentNumber({ date: null, codeIndex: null, serialNumber: 17 })
    ).toBe("17")
  })
})
