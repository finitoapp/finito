import { describe, expect, test } from "vitest"
import { nextSceneRun } from "@/features/landing/landing-effects.tsx"

describe("nextSceneRun", () => {
  test("a scene plays from when it is well in view until it has left, and then from the start", () => {
    const views = [0.1, 0.4, 0.2, 1, 0, 0.1, 0.5]
    let run = { key: 0, playing: false }
    const runs = views.map((intersectionRatio) => {
      run = nextSceneRun(run, {
        intersectionRatio,
        isIntersecting: intersectionRatio > 0,
      })
      return run
    })

    expect(runs).toEqual([
      { key: 0, playing: false },
      { key: 0, playing: true },
      { key: 0, playing: true },
      { key: 0, playing: true },
      { key: 1, playing: false },
      { key: 1, playing: false },
      { key: 1, playing: true },
    ])
  })
})
