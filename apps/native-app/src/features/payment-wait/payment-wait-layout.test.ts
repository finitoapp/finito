import { readFileSync } from "node:fs"
import path from "node:path"
import { expect, test } from "vitest"

/** design/0022: the payment screen fits a small display. */

const source = (file: string) =>
  readFileSync(path.join(import.meta.dirname, file), "utf8")

test("the amount stands at one height on the tip screens and the payment screen", () => {
  const wait = source("payment-wait-page.tsx")
  expect(wait).toContain('<FadeHeader title={t("paymentWait.pay")} />')
  expect(wait).toContain("mt={underBarTitle}")
  const tip = source("../payment-tip/payment-tip-page.tsx")
  expect(tip).toMatch(
    /<FadeHeader title=\{t\("paymentTip\.orderTotal"\)\} \/>\s*<TipChoices\s*titleInBar/u
  )
  expect(source("../shared/tip-choices.tsx")).toContain(
    "mt={titleInBar ? underBarTitle : 0}"
  )
  // The keypads typing a tip: under the bar too, and no larger.
  const keypad = source("../shared/amount-keypad.tsx")
  expect(keypad).toContain("mt={titleInBar ? underBarTitle : 0}")
  expect(keypad).toContain('size={titleInBar ? "lg" : "xl"}')
  for (const file of ["payment-staff-tip.tsx", "payment-custom-tip-page.tsx"])
    expect(source(`../payment-tip/${file}`)).toMatch(/^\s*titleInBar$/mu)
  for (const file of [
    "payment-tip-page.tsx",
    "payment-custom-tip-page.tsx",
    "payment-change-tip-page.tsx",
  ])
    expect(source(`../payment-tip/${file}`)).not.toContain("<FadeHeader />")
})

test("the bank QR takes the height left on the screen", () => {
  // Every box from the screen's scroll down to the QR grows.
  expect(source("payment-wait-page.tsx")).toMatch(
    /<YStack grow=\{1\}[^>]*mt=\{underBarTitle\}/u
  )
  const iban = source("payment-wait-iban-tab.tsx")
  expect(iban).toMatch(
    /<YStack w="100%" grow=\{1\}[^>]*>\s*\{qrPayload !== null \? \(\s*<FittedQrCode/u
  )
  expect(iban).toMatch(/grow=\{1\}\s*flexBasis=\{minQrSide\}\s*maxH=\{width\}/u)
})

test("the page itself speaks of the bank's check only to warn", () => {
  const [page = "", dialog = ""] = source("payment-wait-iban-tab.tsx").split(
    "<Dialog open"
  )
  expect(page).toContain("<BankWatchWarning")
  expect(page).not.toContain("bankWatch.waiting ?")
  expect(dialog).toContain("bankWatch.waiting ?")
})
