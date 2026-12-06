import { describe, expect, test } from "vitest"
import { fitCell, PLAN_MARGIN, zoomedOffset } from "./plan-viewport.ts"

describe("home's plan box (navigation/0018)", () => {
  test("fits the room and its margin for chairs into the box, by the tighter side", () => {
    const room = { planWidth: 20, planHeight: 14 }
    // A phone's box: the width decides.
    expect(fitCell({ w: 352, h: 480 }, room)).toBe(
      352 / (room.planWidth + 2 * PLAN_MARGIN)
    )
    // A wide, low box: the height does.
    expect(fitCell({ w: 900, h: 320 }, room)).toBe(
      320 / (room.planHeight + 2 * PLAN_MARGIN)
    )
    expect(fitCell({ w: 0, h: 480 }, room)).toBe(0)
  })

  test("a zoom keeps the middle of the box where it was", () => {
    // From fit (the content as long as the box) to twice: the middle stays.
    expect(zoomedOffset({ offset: 0, view: 100, from: 100, to: 200 })).toBe(50)
    // Scrolled to the end at twice, out to one and a half: still the end.
    expect(zoomedOffset({ offset: 100, view: 100, from: 200, to: 150 })).toBe(
      50
    )
    // Content shorter than the box stands centred, and stays so as it grows.
    expect(zoomedOffset({ offset: 0, view: 100, from: 60, to: 120 })).toBe(10)
    // Back to fit: nothing left to scroll.
    expect(zoomedOffset({ offset: 70, view: 100, from: 300, to: 100 })).toBe(0)
  })
})
