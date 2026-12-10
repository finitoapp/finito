/**
 * Getting started (landing/0021): its four sections in order, each an
 * anchor of the page. `podnik` and `platba` are where the guides it replaced
 * redirect to. Here rather than with the page's copy, which the client
 * components showing the sections must not import.
 */
export const startSections = [
  "instalace",
  "podnik",
  "platba",
  "zaloha",
] as const

export type StartSection = (typeof startSections)[number]

/** A place on the app's screen, in percent of the screen's width and height. */
export interface ScreenBox {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

/** The demo's phone, in percent of the screen. */
export const paymentConfirmBox: ScreenBox = {
  left: 9.5,
  top: 75,
  width: 81,
  height: 7.1,
}
export const paymentBackBox: ScreenBox = {
  left: 2,
  top: 4,
  width: 14,
  height: 5.5,
}
export const paidBackBox: ScreenBox = {
  left: 9.5,
  top: 55.5,
  width: 81,
  height: 8.8,
}

/**
 * The first payment on getting started (landing/0021), tried on a phone that
 * plays the app: the keypad, then the documentation's own screens of the
 * payment and of the money received.
 */
export interface PaymentDemo {
  readonly screen: "keypad" | "payment" | "paid"
  /** As typed on the keypad, its decimal separator included. */
  readonly amount: string
  /** Whether Pay was tapped on another amount than the demo's. */
  readonly nudged: boolean
}

export type PaymentDemoAction =
  | { readonly type: "key"; readonly key: string }
  | { readonly type: "delete" }
  | { readonly type: "pay"; readonly amount: string }
  | { readonly type: "back" }
  | { readonly type: "confirm" }
  | { readonly type: "reset" }

export const initialPaymentDemo: PaymentDemo = {
  screen: "keypad",
  amount: "",
  nudged: false,
}

/** A digit or the decimal separator, as the app's keypad takes them. */
const typed = (amount: string, key: string): string => {
  const isDigit = /^\d$/u.test(key)
  const [, decimals] = amount.split(/[.,]/u)
  if (amount.length >= 7) return amount
  if (!isDigit)
    return amount === "" || decimals !== undefined ? amount : amount + key
  if (amount === "" && key === "0") return amount
  return decimals !== undefined && decimals.length >= 2 ? amount : amount + key
}

export function paymentDemoReducer(
  demo: PaymentDemo,
  action: PaymentDemoAction
): PaymentDemo {
  switch (action.type) {
    case "key":
      return { ...demo, amount: typed(demo.amount, action.key), nudged: false }
    case "delete":
      return { ...demo, amount: demo.amount.slice(0, -1) }
    case "pay":
      // The next screen is the documentation's, which charges its amount.
      return demo.amount === action.amount
        ? { ...demo, screen: "payment", nudged: false }
        : { ...demo, nudged: true }
    case "back":
      return { ...demo, screen: "keypad" }
    case "confirm":
      return { ...demo, screen: "paid" }
    case "reset":
      return initialPaymentDemo
  }
}

/** Which of the demo's three tasks is at hand: 3 once paid. */
export const paymentDemoStage = (
  demo: PaymentDemo,
  amount: string
): 0 | 1 | 2 | 3 =>
  demo.screen === "paid"
    ? 3
    : demo.screen === "payment"
      ? 2
      : demo.amount === amount
        ? 1
        : 0
