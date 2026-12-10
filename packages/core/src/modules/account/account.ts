import { SqliteBoolean } from "@evolu/common"
import type { IndexesConfig } from "@evolu/common/local-first"
import { CashuPaymentRequestLegsSchema } from "../../cashu/cashu-payment-request.ts"
import { standardSchemaToZod } from "../../zod-utils.ts"
import { DeviceId } from "../device/device-types.ts"
import { SparkSecretSchema } from "../shared/key-derivation.ts"
import {
  FiatCurrencySchema,
  IbanSchema,
  type InferTable,
  NonEmptyString255Schema,
  TimestampMsSchema,
} from "../shared/schema.ts"
import {
  AccountId,
  AccountKindSchema,
  BankQrFormatSchema,
  CardSwitchioAutoLaunchSchema,
  CardSwitchioProtocolSchema,
} from "./account-types.ts"

export const account = {
  id: AccountId,
  deviceId: DeviceId.nullable(),
  name: NonEmptyString255Schema,
  kind: AccountKindSchema,
} as const

export const accountIban = {
  id: AccountId,
  iban: IbanSchema,
  currency: FiatCurrencySchema,
  defaultQrFormat: BankQrFormatSchema,
} as const

export const accountSpark = {
  id: AccountId,
  secret: SparkSecretSchema,
} as const

/**
 * High-water mark for the Spark sync job's periodic full history rescan —
 * mirrors `fioPluginSyncPointer`. `lastSyncedAt` is the wall-clock time the
 * last successful rescan *started* (not the newest transfer's own
 * `createdTime`/`updatedTime`), the same way FIO's pointer is the sync
 * period's `to`, not a fact derived from the transactions found: an account
 * with no new transfers must still advance the pointer forward with the
 * clock, and a transfer's own timestamp says nothing about how safe skipping
 * it is next time.
 */
export const sparkAccountSyncPointer = {
  id: AccountId,
  lastSyncedAt: TimestampMsSchema,
} as const

export const accountCashRegister = {
  id: AccountId,
  currency: FiatCurrencySchema,
} as const

/**
 * The card terminal the SwitchioPay app is paired with. Owns a currency and
 * when the payment screen opens it: everything else about the terminal
 * (merchant id, acquirer, batches) lives in SwitchioPay itself, which this app
 * drives through intents (`src/core/native/switchio.ts`) or, on the `comgate`
 * protocol, through Comgate's REST API with the terminal's login
 * (comgate/0001).
 */
export const accountCardSwitchio = {
  id: AccountId,
  currency: FiatCurrencySchema,
  /**
   * When the payment screen opens SwitchioPay by itself (payment/0033);
   * `null` means `defaultCardSwitchioAutoLaunch`. Nullable, so rows written
   * before the column existed keep their default.
   */
  autoLaunch: CardSwitchioAutoLaunchSchema.nullable(),
  /**
   * Whether staff may confirm a card payment by hand, when SwitchioPay
   * failed, is missing or the card was charged on another terminal
   * (payment/0035); `null` means off, so rows written before the column
   * existed, and older apps, keep it off.
   */
  manualConfirm: standardSchemaToZod(SqliteBoolean).nullable(),
  /**
   * How the terminal is driven (comgate/0001); `null` means `ecr`, so rows
   * written before the column existed, and older apps, keep SwitchioPay.
   * `comgate` only for a CZK or EUR account, the currencies Comgate takes.
   */
  protocol: CardSwitchioProtocolSchema.nullable(),
  /** The terminal's "Terminal ID" in Comgate's REST API. */
  comgateLogin: NonEmptyString255Schema.nullable(),
  /**
   * The terminal's "Password" in Comgate's REST API. It syncs with the
   * account, end-to-end encrypted as Qerko's key does (qerko/0001), so every
   * device of the account reaches the one terminal; it never reaches a log.
   */
  comgateSecret: NonEmptyString255Schema.nullable(),
} as const

/**
 * The card terminal Qerko drives remotely (qerko/0001). Owns nothing but a
 * currency: the API key is the `qerkoPlugin`, the terminal a device picks is
 * in the device database, and everything about the terminal itself stays at
 * Qerko.
 */
export const accountQerkoTerminal = {
  id: AccountId,
  currency: FiatCurrencySchema,
} as const

/**
 * Qerko payments (qerko/0007, qerko/0011): the customer scans a QR code and
 * pays in the Qerko app, which Payky serves over Qerko's POS websocket. The
 * API key is the `standard` role's `qerkoPlugin`. Qerko allows one websocket
 * per restaurant, so `connectionDeviceId` names the one device of the account
 * that holds it and serves every device's payments; it syncs, so every device
 * can tell whether anyone does, and the last device chosen wins, as Qerko's
 * own last connection does.
 */
export const accountQerkoPayment = {
  id: AccountId,
  currency: FiatCurrencySchema,
  connectionDeviceId: DeviceId.nullable(),
} as const

/**
 * The Cashu payment method (cashu.md §4). It has no secret: the wallet is the
 * one Linky shows, derived from the master key, and its mint is Linky's
 * synced default mint, read when a payment is prepared.
 */
export const accountCashu = {
  id: AccountId,
  /**
   * What the payment QR carries, both legs unless narrowed (settings/0003);
   * `null` means both. Nullable, so rows written before the column existed
   * keep their default.
   */
  paymentRequestLegs: CashuPaymentRequestLegsSchema.nullable(),
} as const

/**
 * The merchant's own Lightning wallet, reached through its Lightning address
 * (lightning-address/0001). Payky holds no keys and no balance: every payment
 * asks the address for an invoice and watches its LUD-21 `verify` URL. The
 * address is lowercased and derives the id (lightning-address/0006).
 */
export const accountLightningAddress = {
  id: AccountId,
  address: NonEmptyString255Schema,
} as const

export const accountIndexes = ((create) => [
  create("account_kind").on("account").column("kind"),
]) satisfies IndexesConfig

export type AccountRow = InferTable<typeof account>
export type AccountIbanRow = InferTable<typeof accountIban>
export type AccountSparkRow = InferTable<typeof accountSpark>
export type SparkAccountSyncPointerRow = InferTable<
  typeof sparkAccountSyncPointer
>
export type AccountCashRegisterRow = InferTable<typeof accountCashRegister>
export type AccountCardSwitchioRow = InferTable<typeof accountCardSwitchio>
export type AccountQerkoTerminalRow = InferTable<typeof accountQerkoTerminal>
export type AccountQerkoPaymentRow = InferTable<typeof accountQerkoPayment>
export type AccountCashuRow = InferTable<typeof accountCashu>
export type AccountLightningAddressRow = InferTable<
  typeof accountLightningAddress
>
