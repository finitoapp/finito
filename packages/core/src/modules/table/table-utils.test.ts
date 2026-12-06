import { createIdFromString } from "@evolu/common"
import { describe, expect, test } from "vitest"

import { NonNegativeInteger, PositiveInteger } from "../shared/schema.ts"
import { completeTableUpdate, generateTableCode } from "./table-utils.ts"

describe("generateTableCode", () => {
  test("generates an 8-character code from the unambiguous alphabet", () => {
    const code = generateTableCode()

    expect(code).toMatch(/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{8}$/)
  })

  test("generates different codes across calls", () => {
    const codes = new Set(Array.from({ length: 20 }, () => generateTableCode()))

    expect(codes.size).toBeGreaterThan(1)
  })
})

describe("completeTableUpdate", () => {
  const id = createIdFromString<"Table">("table-1")
  const areaId = createIdFromString<"Area">("area-1")

  test("a table moved to another area or out of any leaves its place, unless the change places it", () => {
    expect(completeTableUpdate({ id, areaId })).toEqual({
      id,
      areaId,
      planX: null,
      planY: null,
    })
    expect(completeTableUpdate({ id, areaId: null })).toEqual({
      id,
      areaId: null,
      planX: null,
      planY: null,
    })
    const placed = {
      id,
      areaId,
      planX: NonNegativeInteger(3),
      planY: NonNegativeInteger(4),
    }
    expect(completeTableUpdate(placed)).toEqual(placed)
    // A change that leaves the area alone leaves the place alone.
    expect(completeTableUpdate({ id, seatCount: PositiveInteger(4) })).toEqual({
      id,
      seatCount: 4,
    })
  })

  test("a table given another shape takes its default size, unless the change sizes it", () => {
    expect(completeTableUpdate({ id, shape: "round" })).toEqual({
      id,
      shape: "round",
      planW: null,
      planH: null,
    })
    const sized = {
      id,
      shape: "rect" as const,
      planW: PositiveInteger(6),
      planH: PositiveInteger(2),
    }
    expect(completeTableUpdate(sized)).toEqual(sized)
    // A move alone leaves the size alone.
    expect(completeTableUpdate({ id, planX: NonNegativeInteger(1) })).toEqual({
      id,
      planX: 1,
    })
  })
})
