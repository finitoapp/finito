import { createIdFromString, type InferRow, type OwnerId } from "@evolu/common"
import {
  type ComgateCredentials,
  ComgateCurrencySchema,
} from "../../integrations/comgate/comgate-terminal-client.ts"
import type { SparkSecret } from "../shared/key-derivation.ts"
import type { FiatCurrency, Iban } from "../shared/schema.ts"
import type { enabledPaymentMethodAccountsQuery } from "./account-queries.ts"
import {
  type AccountId,
  type AccountKind,
  type CardSwitchioAutoLaunch,
  type CardSwitchioProtocol,
  defaultCardSwitchioAutoLaunch,
} from "./account-types.ts"

/** What `derivePaymentMethodsOffered` reads of an account turned on. */
export type PaymentMethodAccount = Pick<
  InferRow<typeof enabledPaymentMethodAccountsQuery>,
  | "kind"
  | "sparkSecret"
  | "iban"
  | "ibanCurrency"
  | "cashRegisterCurrency"
  | "cardCurrency"
  | "cardProtocol"
  | "qerkoTerminalCurrency"
  | "qerkoPaymentCurrency"
  | "lightningAddress"
>

/**
 * An account's id is derived from the detail values that identify it, so the
 * same bank account, wallet or till always lands on the same row — two
 * devices configuring it offline write one row instead of racing on a shared
 * one. Those values are therefore immutable: changing one means a different
 * account (a new row), never an edit. Everything else on the account and its
 * detail row stays editable.
 */
export const createIbanAccountId = ({
  iban,
  currency,
}: {
  readonly iban: Iban
  readonly currency: FiatCurrency
}): AccountId =>
  createIdFromString<"Account">(`account:iban:${iban}:${currency}`)

export const createSparkAccountId = (secret: SparkSecret): AccountId =>
  createIdFromString<"Account">(`account:spark:${secret}`)

export const createCashRegisterAccountId = (
  currency: FiatCurrency
): AccountId =>
  createIdFromString<"Account">(`account:cashRegister:${currency}`)

export const createCardSwitchioAccountId = (
  currency: FiatCurrency
): AccountId =>
  createIdFromString<"Account">(`account:cardSwitchio:${currency}`)

export const createQerkoTerminalAccountId = (
  currency: FiatCurrency
): AccountId =>
  createIdFromString<"Account">(`account:qerkoTerminal:${currency}`)

export const createQerkoPaymentAccountId = (
  currency: FiatCurrency
): AccountId =>
  createIdFromString<"Account">(`account:qerkoPayment:${currency}`)

/** Derived from Linky's app owner: one Cashu account per shared wallet. */
export const createCashuAccountId = (linkyAppOwnerId: OwnerId): AccountId =>
  createIdFromString<"Account">(`account:cashu:${linkyAppOwnerId}`)

/**
 * Derived from the lowercased address, so a different address is a different
 * account and past transactions keep the one their money went to
 * (lightning-address/0006).
 */
export const createLightningAddressAccountId = (address: string): AccountId =>
  createIdFromString<"Account">(
    `account:lightningAddress:${address.toLowerCase()}`
  )

/**
 * The fixed id the fiat bank account had before ids were derived from its
 * IBAN and currency. `fioPluginFixedIdMigration` matches the legacy plugin rows
 * that still point at it, and the Fio plugin is saved against it while no
 * fiat bank account exists yet — `saveFiatBankAccount` re-points the plugin
 * once one does, and `accountDerivedIdMigration` once a legacy one is migrated.
 */
export const legacyFiatBankAccountId = createIdFromString<"Account">(
  "payky-fiat-bank-account"
)

export const normalizeMnemonic = (value: string): string =>
  value.replaceAll(/\s+/gu, " ").trim()

/**
 * The payment methods a payment in `currency` offers, from the accounts
 * turned on (`enabledPaymentMethodAccountsQuery`): an account of each kind
 * set up enough to take money, and in the payment's own currency where the
 * kind has one — the same accounts the payment screen offers a tab for.
 *
 * Two methods also need what the screen checks before it shows their tab,
 * or a payment only they could take would be created where nothing on screen
 * can settle it (payment/0017): the card terminal on the `ecr` protocol
 * needs `cardTerminalLinked`, true only where the device can drive
 * SwitchioPay (the native app), and on the `comgate` protocol
 * `comgateReachable`, true only in Finito's native app outside a demo
 * (comgate/0001); Qerko payments need `qerkoRestaurantPaired`, the
 * restaurant their QR code names.
 */
export const derivePaymentMethodsOffered = ({
  accounts,
  currency,
  cardTerminalLinked,
  comgateReachable,
  qerkoRestaurantPaired,
}: {
  readonly accounts: ReadonlyArray<PaymentMethodAccount>
  readonly currency: FiatCurrency
  readonly cardTerminalLinked: boolean
  readonly comgateReachable: boolean
  readonly qerkoRestaurantPaired: boolean
}): ReadonlyArray<AccountKind> => {
  const offered = {
    spark: (account) => account.sparkSecret !== null,
    iban: (account) =>
      account.iban !== null && account.ibanCurrency === currency,
    cashRegister: (account) => account.cashRegisterCurrency === currency,
    cardSwitchio: (account) =>
      account.cardCurrency === currency &&
      (cardSwitchioProtocol({ protocol: account.cardProtocol }) === "ecr"
        ? cardTerminalLinked
        : comgateReachable),
    qerkoTerminal: (account) => account.qerkoTerminalCurrency === currency,
    qerkoPayment: (account) =>
      qerkoRestaurantPaired && account.qerkoPaymentCurrency === currency,
    // Neither is tied to a currency: both are quoted in sats.
    cashu: () => true,
    lightningAddress: (account) => account.lightningAddress !== null,
  } satisfies Record<AccountKind, (account: PaymentMethodAccount) => boolean>

  return [
    ...new Set(
      accounts
        .filter((account) => offered[account.kind](account))
        .map((account) => account.kind)
    ),
  ]
}

/**
 * Whether the card tab opens SwitchioPay by itself (payment/0033). `open`
 * when the payment screen opened on the card tab, `select` when staff
 * switched to it. A last attempt whose outcome is unknown may have charged
 * the card, so another one waits for staff to confirm it from the button
 * (payment/0019), whatever the account chose.
 */
export const cardTerminalOpensItself = ({
  autoLaunch,
  trigger,
  unresolved,
}: {
  /** The account's choice; `null` until it makes one. */
  readonly autoLaunch: CardSwitchioAutoLaunch | null
  readonly trigger: "open" | "select"
  readonly unresolved: boolean
}): boolean => {
  if (unresolved) return false
  const choice = autoLaunch ?? defaultCardSwitchioAutoLaunch
  return choice === "open" || (choice === "select" && trigger === "select")
}

/** How the card account drives its terminal; `null` is `ecr` (comgate/0001). */
export const cardSwitchioProtocol = ({
  protocol,
}: {
  readonly protocol: CardSwitchioProtocol | null
}): CardSwitchioProtocol => protocol ?? "ecr"

/**
 * The protocol a payment's card tab follows: an open attempt's own (its
 * `paymentCardSwitchio.protocol`), whatever the account says now, else the
 * account's (comgate/0002).
 */
export const cardPaymentProtocol = ({
  attempt,
  account,
}: {
  /** The payment's card row, if it has one. */
  readonly attempt: {
    readonly unresolvedTransactionId: string | null
    readonly protocol: CardSwitchioProtocol | null
  } | null
  readonly account: { readonly protocol: CardSwitchioProtocol | null }
}): CardSwitchioProtocol =>
  cardSwitchioProtocol(
    attempt !== null && attempt.unresolvedTransactionId !== null
      ? attempt
      : account
  )

/** Whether Comgate takes the account's currency, as `comgate` needs. */
export const isComgateCurrency = (currency: FiatCurrency): boolean =>
  ComgateCurrencySchema.safeParse(currency).success

/**
 * The terminal's Comgate login, once the account is on the `comgate`
 * protocol and both halves are set; `null` otherwise (comgate/0001).
 */
export const comgateCredentialsOf = ({
  protocol,
  comgateLogin,
  comgateSecret,
}: {
  readonly protocol: CardSwitchioProtocol | null
  readonly comgateLogin: string | null
  readonly comgateSecret: string | null
}): ComgateCredentials | null =>
  cardSwitchioProtocol({ protocol }) === "comgate" &&
  comgateLogin !== null &&
  comgateSecret !== null
    ? { login: comgateLogin, secret: comgateSecret }
    : null
