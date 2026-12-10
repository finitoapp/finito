import { describe, expect, test } from "vitest"
import {
  initialPaymentDemo,
  type PaymentDemoAction,
  paymentDemoReducer,
  paymentDemoStage,
} from "@/features/start/start-demo.ts"

const play = (actions: ReadonlyArray<PaymentDemoAction>) =>
  actions.reduce(paymentDemoReducer, initialPaymentDemo)

const keys = (typed: string): ReadonlyArray<PaymentDemoAction> =>
  [...typed].map((key) => ({ type: "key", key }))

describe("payment demo", () => {
  test("takes the demo's amount to the payment and on to paid", () => {
    const typed = play(keys("249"))
    expect(paymentDemoStage(typed, "249")).toBe(1)
    const paying = paymentDemoReducer(typed, { type: "pay", amount: "249" })
    expect(paying.screen).toBe("payment")
    expect(paymentDemoStage(paying, "249")).toBe(2)
    const paid = paymentDemoReducer(paying, { type: "confirm" })
    expect(paymentDemoStage(paid, "249")).toBe(3)
  })

  test("stays on the keypad and nudges on another amount", () => {
    const demo = play([...keys("25"), { type: "pay", amount: "249" }])
    expect(demo).toEqual({ screen: "keypad", amount: "25", nudged: true })
    expect(paymentDemoStage(demo, "249")).toBe(0)
  })

  test("types an amount as the app's keypad does", () => {
    expect(play(keys("0,5.9")).amount).toBe("5.9")
    expect(play(keys("5,9,12")).amount).toBe("5,91")
    expect(play([...keys("2499"), { type: "delete" }]).amount).toBe("249")
  })
})
