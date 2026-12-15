import { sqliteQueryStringToSqliteQuery, testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"

import { createTestAppEvolu } from "../../evolu/client.ts"
import { keepNumberingCode } from "../../evolu/device-numbering-code.ts"
import { createInProcessLockManager } from "../../runtime/in-process-lock-manager.ts"
import { setupRunWithEvoluDeps } from "../../runtime/node-evolu.ts"
import { createTestDeviceAccountDep } from "../../testing/background-jobs.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import { createRowId } from "../shared/evolu-utils.ts"
import { codeLetter, NumberingCodeIndex } from "../shared/numbering.ts"
import {
  loadOrTakeNumberingCode,
  takeNewNumberingCode,
} from "./numbering-code-actions.ts"
import {
  numberingCodeHistoryQuery,
  numberingCodeOfDeviceQuery,
  numberingCodesQuery,
  numberingPeersQuery,
} from "./numbering-code-queries.ts"
import { createNumberingCodeId, sharedCodes } from "./numbering-code-utils.ts"

const till = createRowId<"Device">()
const tablet = createRowId<"Device">()
const phone = createRowId<"Device">()

const setUp = async () => {
  const testEvolu = await createEvoluTest()
  const deps = {
    ...evoluTestDeps(testEvolu.evolu),
    ...testEvolu.deviceAccount,
    lockManager: createInProcessLockManager(),
  }
  const run = testCreateRun(deps)
  const codes = async () =>
    (await testEvolu.evolu.loadQuery(numberingCodesQuery)).map(
      ({ deviceId, codeIndex }) => ({ deviceId, code: codeLetter(codeIndex) })
    )
  return {
    ...testEvolu,
    deps,
    run,
    codes,
    [Symbol.asyncDispose]: async () => {
      await run[Symbol.asyncDispose]()
      await testEvolu[Symbol.asyncDispose]()
    },
  }
}

describe("codeLetter", () => {
  test("reads 1 as A, 26 as Z and goes on with two letters", () => {
    expect(
      [1, 2, 26, 27, 28, 52, 53, 99, 100, 702, 703, 9999].map((index) =>
        codeLetter(NumberingCodeIndex(index))
      )
    ).toEqual([
      "A",
      "B",
      "Z",
      "AA",
      "AB",
      "AZ",
      "BA",
      "CU",
      "CV",
      "ZZ",
      "AAA",
      "NTO",
    ])
  })
})

describe("numbering codes", () => {
  test("home seeks the current device and its peers through both indexes", async () => {
    await using setup = await setupRunWithEvoluDeps("memory")
    await using evolu = await setup.run.ok(createTestAppEvolu())
    const query = numberingPeersQuery(till)
    await evolu.loadQuery(query)
    const parsed = sqliteQueryStringToSqliteQuery(query)
    const plan = setup.sqlite
      .exec({ ...parsed, sql: `explain query plan ${parsed.sql}` as never })
      .rows.map((row) => String(row.detail))
      .join("\n")
    expect(plan).toContain("SEARCH own USING INDEX evolu_numberingCode_id")
    expect(plan).toContain(
      "SEARCH numberingCode USING INDEX numberingCode_codeIndex"
    )
  })

  test("codes go A, B, C and a device keeps its own", async () => {
    await using context = await setUp()
    const { run } = context

    expect(await run.ok(loadOrTakeNumberingCode({ deviceId: till }))).toBe(1)
    expect(await run.ok(loadOrTakeNumberingCode({ deviceId: tablet }))).toBe(2)
    expect(await run.ok(loadOrTakeNumberingCode({ deviceId: till }))).toBe(1)
    expect(await run.ok(loadOrTakeNumberingCode({ deviceId: phone }))).toBe(3)

    expect(await context.codes()).toEqual([
      { deviceId: till, code: "A" },
      { deviceId: tablet, code: "B" },
      { deviceId: phone, code: "C" },
    ])
  })

  test("two takers on one device get one code", async () => {
    await using context = await setUp()
    const { run } = context
    await using secondTab = testCreateRun(context.deps)

    const taken = await Promise.all([
      run.ok(loadOrTakeNumberingCode({ deviceId: till })),
      secondTab.ok(loadOrTakeNumberingCode({ deviceId: till })),
    ])

    expect(taken).toEqual([1, 1])
    expect(await context.codes()).toEqual([{ deviceId: till, code: "A" }])
  })

  test("two devices taking a code at once are listed as a collision until one takes a new code", async () => {
    await using context = await setUp()
    const { evolu } = context
    // Two devices, each with its own lock, before either saw the other.
    await using onTill = testCreateRun(context.deps)
    await using onTablet = testCreateRun({
      ...context.deps,
      lockManager: createInProcessLockManager(),
    })

    const taken = await Promise.all([
      onTill.ok(loadOrTakeNumberingCode({ deviceId: till })),
      onTablet.ok(loadOrTakeNumberingCode({ deviceId: tablet })),
    ])

    expect(taken).toEqual([1, 1])
    await context.run.ok(loadOrTakeNumberingCode({ deviceId: phone }))
    const peers = await evolu.loadQuery(numberingPeersQuery(till))
    expect(sharedCodes(peers)).toEqual(new Set([1]))
    expect(
      peers.map(({ deviceId, codeIndex }) => ({ deviceId, codeIndex }))
    ).toEqual(
      [till, tablet].sort().map((deviceId) => ({ deviceId, codeIndex: 1 }))
    )
    // Numbering goes on under the shared code.
    expect(await onTill.ok(loadOrTakeNumberingCode({ deviceId: till }))).toBe(1)

    expect(
      await onTablet.ok(
        takeNewNumberingCode({
          deviceId: tablet,
          expectedCode: NumberingCodeIndex(1),
        })
      )
    ).toBe(3)
    expect(
      sharedCodes(await evolu.loadQuery(numberingPeersQuery(till))).size
    ).toBe(0)
    for (const index of [1, 3]) {
      expect(
        await evolu.loadQuery(
          numberingCodeHistoryQuery(NumberingCodeIndex(index))
        )
      ).toHaveLength(1)
    }
    const resolved = await context.codes()
    for (const deviceId of [till, tablet]) {
      expect(
        await context.run.ok(
          takeNewNumberingCode({
            deviceId,
            expectedCode: NumberingCodeIndex(1),
          })
        )
      ).toBeNull()
    }
    expect(await context.codes()).toEqual(resolved)
  })

  test("a device whose app database was emptied keeps its code", async () => {
    await using tabletDevice = await createTestDeviceAccountDep()
    {
      await using context = await setUp()
      await using onTablet = testCreateRun({
        ...context.deps,
        ...tabletDevice.deviceAccount,
      })
      await context.run.ok(loadOrTakeNumberingCode({ deviceId: till }))
      expect(
        await onTablet.ok(loadOrTakeNumberingCode({ deviceId: tablet }))
      ).toBe(2)
    }

    // The tablet's account is removed and added again: its app database
    // starts empty, its device database stays.
    await using emptied = await setUp()
    await using onTablet = testCreateRun({
      ...emptied.deps,
      ...tabletDevice.deviceAccount,
    })

    expect(
      await onTablet.ok(loadOrTakeNumberingCode({ deviceId: tablet }))
    ).toBe(2)
    // The same row as before, so it merges with the one that syncs back.
    expect(
      await emptied.evolu.loadQuery(numberingCodeOfDeviceQuery(tablet))
    ).toEqual([
      {
        id: createNumberingCodeId(tablet),
        codeIndex: 2,
      },
    ])
    // A device new to the emptied database takes a code above the kept one.
    expect(
      await emptied.run.ok(loadOrTakeNumberingCode({ deviceId: phone }))
    ).toBe(3)
  })

  test("codes go on past the ninety-ninth", async () => {
    await using context = await setUp()
    const { run, deps } = context
    // Recover CU from the device, then allocate the next code.
    keepNumberingCode(deps.deviceEvolu, {
      accountId: deps.deviceAccountId,
      deviceId: till,
      codeIndex: NumberingCodeIndex(99),
    })

    expect(await run.ok(loadOrTakeNumberingCode({ deviceId: till }))).toBe(99)
    expect(await run.ok(loadOrTakeNumberingCode({ deviceId: phone }))).toBe(100)
    expect(await context.codes()).toEqual([
      { deviceId: till, code: "CU" },
      { deviceId: phone, code: "CV" },
    ])
  })
})
