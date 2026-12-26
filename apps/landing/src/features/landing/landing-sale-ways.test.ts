import { describe, expect, test } from "vitest"
import { nextShown, timeFrames } from "@/features/landing/landing-sale-ways.tsx"

describe("nextShown", () => {
  const stepCounts = [2, 3]
  const play = (chosen: boolean, count: number) => {
    let shown = { flow: 0, step: 0, chosen }
    return Array.from({ length: count }, () => {
      shown = nextShown(shown, stepCounts)
      return [shown.flow, shown.step]
    })
  }

  test("goes through every way of selling, step by step, and starts over", () => {
    expect(play(false, 5)).toEqual([
      [0, 1],
      [1, 0],
      [1, 1],
      [1, 2],
      [0, 0],
    ])
  })

  test("stays with the way of selling the visitor picked", () => {
    expect(play(true, 3)).toEqual([
      [0, 1],
      [0, 0],
      [0, 1],
    ])
  })
})

describe("timeFrames", () => {
  const tap = { left: 50, top: 50 }

  test("shows a frame until the tap on it, and a short step's last one longer", () => {
    const { starts, duration } = timeFrames([
      { src: "0", tap },
      { src: "2", tap },
      { src: "24", tap },
    ])
    expect(starts.map((at) => Math.round(at * 10) / 10)).toEqual([0, 1.6, 2.6])
    expect(duration).toBe(6)
  })

  test("takes longer than the shortest step when its frames do", () => {
    const frames = Array.from({ length: 8 }, () => ({ src: "", tap }))
    expect(timeFrames(frames).duration).toBeCloseTo(8.6)
  })
})
