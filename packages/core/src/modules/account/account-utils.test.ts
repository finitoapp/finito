import { describe, expect, test } from "vitest"

import { SparkSecret } from "../shared/key-derivation.ts"
import {
  type FiatCurrency,
  IbanSchema,
  NonEmptyString255,
} from "../shared/schema.ts"
import type { AccountKind } from "./account-types.ts"
import {
  cardPaymentProtocol,
  cardSwitchioProtocol,
  cardTerminalOpensItself,
  comgateCredentialsOf,
  derivePaymentMethodsOffered,
  normalizeMnemonic,
  type PaymentMethodAccount,
} from "./account-utils.ts"

describe("normalizeMnemonic", () => {
  test("collapses internal whitespace runs to a single space", () => {
    expect(normalizeMnemonic("abandon   ability\tabout\nabove")).toBe(
      "abandon ability about above"
    )
  })

  test("trims leading and trailing whitespace", () => {
    expect(normalizeMnemonic("  abandon ability  ")).toBe("abandon ability")
  })

  test("leaves an already-normalized mnemonic unchanged", () => {
    expect(normalizeMnemonic("abandon ability able")).toBe(
      "abandon ability able"
    )
  })
})

describe("derivePaymentMethodsOffered", () => {
  /** An account of `kind` turned on, set up in `currency`. */
  const account = (
    kind: AccountKind,
    currency: FiatCurrency = "CZK"
  ): PaymentMethodAccount => ({
    kind,
    sparkSecret:
      kind === "spark" ? SparkSecret("42373a7543db65ae0228ead6c9cbffcc") : null,
    iban:
      kind === "iban" ? IbanSchema.decode("CZ6508000000192000145399") : null,
    ibanCurrency: kind === "iban" ? currency : null,
    cashRegisterCurrency: kind === "cashRegister" ? currency : null,
    cardCurrency: kind === "cardSwitchio" ? currency : null,
    cardProtocol: null,
    qerkoTerminalCurrency: kind === "qerkoTerminal" ? currency : null,
    qerkoPaymentCurrency: kind === "qerkoPayment" ? currency : null,
    lightningAddress:
      kind === "lightningAddress"
        ? NonEmptyString255("cafe@example.com")
        : null,
  })

  test("offers each kind turned on once, in the payment's currency where the kind has one", () => {
    expect(
      derivePaymentMethodsOffered({
        accounts: [
          account("cashRegister"),
          account("cashRegister", "EUR"),
          account("iban", "EUR"),
          account("cardSwitchio"),
          account("spark"),
          account("cashu"),
          account("lightningAddress"),
        ],
        currency: "CZK",
        cardTerminalLinked: true,
        comgateReachable: false,
        qerkoRestaurantPaired: true,
      })
    ).toEqual([
      "cashRegister",
      "cardSwitchio",
      "spark",
      "cashu",
      "lightningAddress",
    ])
  })

  test("leaves out an account not set up enough to take money", () => {
    expect(
      derivePaymentMethodsOffered({
        accounts: [
          { ...account("spark"), sparkSecret: null },
          { ...account("iban"), iban: null },
          { ...account("lightningAddress"), lightningAddress: null },
        ],
        currency: "CZK",
        cardTerminalLinked: true,
        comgateReachable: false,
        qerkoRestaurantPaired: true,
      })
    ).toEqual([])
  })

  test("leaves out the card terminal where the device cannot drive it, and Qerko payments without a paired restaurant", () => {
    const accounts = [
      account("cashRegister"),
      account("cardSwitchio"),
      account("qerkoPayment"),
    ]
    expect(
      derivePaymentMethodsOffered({
        accounts,
        currency: "CZK",
        cardTerminalLinked: false,
        comgateReachable: false,
        qerkoRestaurantPaired: false,
      })
    ).toEqual(["cashRegister"])
    expect(
      derivePaymentMethodsOffered({
        accounts,
        currency: "CZK",
        cardTerminalLinked: true,
        comgateReachable: false,
        qerkoRestaurantPaired: true,
      })
    ).toEqual(["cashRegister", "cardSwitchio", "qerkoPayment"])
  })

  test("never offers a card account on the comgate protocol through SwitchioPay", () => {
    expect(
      derivePaymentMethodsOffered({
        accounts: [
          { ...account("cardSwitchio"), cardProtocol: "comgate" },
          account("cashRegister"),
        ],
        currency: "CZK",
        cardTerminalLinked: true,
        comgateReachable: false,
        qerkoRestaurantPaired: true,
      })
    ).toEqual(["cashRegister"])
  })

  test("offers a card account on the comgate protocol only where the device reaches Comgate", () => {
    const accounts = [
      { ...account("cardSwitchio"), cardProtocol: "comgate" as const },
      account("cashRegister"),
    ]
    const offered = (cardTerminalLinked: boolean, comgateReachable: boolean) =>
      derivePaymentMethodsOffered({
        accounts,
        currency: "CZK",
        cardTerminalLinked,
        comgateReachable,
        qerkoRestaurantPaired: false,
      })
    expect(offered(false, true)).toEqual(["cardSwitchio", "cashRegister"])
    expect(offered(true, false)).toEqual(["cashRegister"])
    // An ECR account still needs SwitchioPay, wherever Comgate is reached.
    expect(
      derivePaymentMethodsOffered({
        accounts: [account("cardSwitchio")],
        currency: "CZK",
        cardTerminalLinked: false,
        comgateReachable: true,
        qerkoRestaurantPaired: false,
      })
    ).toEqual([])
  })
})

describe("cardSwitchioProtocol", () => {
  test("an account that never chose drives SwitchioPay", () => {
    expect(cardSwitchioProtocol({ protocol: null })).toBe("ecr")
    expect(cardSwitchioProtocol({ protocol: "comgate" })).toBe("comgate")
  })
})

describe("cardPaymentProtocol", () => {
  test("follows an open attempt's protocol, not the account's switched since (comgate/0002)", () => {
    expect(
      cardPaymentProtocol({
        attempt: { unresolvedTransactionId: "p-1", protocol: "comgate" },
        account: { protocol: "ecr" },
      })
    ).toBe("comgate")
    expect(
      cardPaymentProtocol({
        attempt: { unresolvedTransactionId: "p-1", protocol: null },
        account: { protocol: "comgate" },
      })
    ).toBe("ecr")
  })

  test("follows the account once no attempt is open", () => {
    expect(
      cardPaymentProtocol({
        attempt: { unresolvedTransactionId: null, protocol: "comgate" },
        account: { protocol: null },
      })
    ).toBe("ecr")
    expect(
      cardPaymentProtocol({ attempt: null, account: { protocol: "comgate" } })
    ).toBe("comgate")
  })
})

describe("comgateCredentialsOf", () => {
  const login = NonEmptyString255("T-1")
  const secret = NonEmptyString255("s3cret")

  test("gives the login only on the comgate protocol with both halves set", () => {
    expect(
      comgateCredentialsOf({
        protocol: "comgate",
        comgateLogin: login,
        comgateSecret: secret,
      })
    ).toEqual({ login: "T-1", secret: "s3cret" })
    expect(
      comgateCredentialsOf({
        protocol: "comgate",
        comgateLogin: login,
        comgateSecret: null,
      })
    ).toBeNull()
    expect(
      comgateCredentialsOf({
        protocol: null,
        comgateLogin: login,
        comgateSecret: secret,
      })
    ).toBeNull()
  })
})

describe("cardTerminalOpensItself", () => {
  test("by default only a switch to the card tab opens the terminal", () => {
    const opens = (trigger: "open" | "select") =>
      cardTerminalOpensItself({ autoLaunch: null, trigger, unresolved: false })
    expect(opens("open")).toBe(false)
    expect(opens("select")).toBe(true)
  })

  test("open also opens it with the screen, button never does", () => {
    const opens = (
      autoLaunch: "open" | "select" | "button",
      trigger: "open" | "select"
    ) => cardTerminalOpensItself({ autoLaunch, trigger, unresolved: false })
    expect(opens("open", "open")).toBe(true)
    expect(opens("open", "select")).toBe(true)
    expect(opens("select", "open")).toBe(false)
    expect(opens("button", "open")).toBe(false)
    expect(opens("button", "select")).toBe(false)
  })

  test("an attempt whose outcome is unknown waits for the button", () => {
    for (const trigger of ["open", "select"] as const)
      expect(
        cardTerminalOpensItself({
          autoLaunch: "open",
          trigger,
          unresolved: true,
        })
      ).toBe(false)
  })
})
