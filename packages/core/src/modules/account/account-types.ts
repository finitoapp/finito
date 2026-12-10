import { id } from "@evolu/common"
import { z } from "zod"

import { standardSchemaToZod } from "../../zod-utils.ts"

export const AccountIdRaw = id("Account")
export const AccountId = standardSchemaToZod(AccountIdRaw)
export type AccountId = typeof AccountIdRaw.Output

export const AccountKindSchema = z.enum([
  "iban",
  "spark",
  "cashRegister",
  "cardSwitchio",
  "qerkoTerminal",
  "qerkoPayment",
  "cashu",
  "lightningAddress",
])

export type AccountKind = z.output<typeof AccountKindSchema>

export const BankQrFormatSchema = z.enum([
  "spayd",
  "payBySquare1_0_0",
  "payBySquare1_2_0",
])

export type BankQrFormat = z.output<typeof BankQrFormatSchema>

/**
 * When the card tab of the payment screen opens SwitchioPay by itself
 * (payment/0033): as soon as the screen opens on it, once staff switch to
 * it, or only from its button.
 */
export const CardSwitchioAutoLaunchSchema = z.enum(["open", "select", "button"])

export type CardSwitchioAutoLaunch = z.output<
  typeof CardSwitchioAutoLaunchSchema
>

/** What an account that has not chosen gets (payment/0033). */
export const defaultCardSwitchioAutoLaunch: CardSwitchioAutoLaunch = "select"

/**
 * How the card terminal is driven (comgate/0001): `ecr` through the
 * SwitchioPay app's Android intents on the same device, `comgate` through
 * Comgate's REST API from any device of the account.
 */
export const CardSwitchioProtocolSchema = z.enum(["ecr", "comgate"])

export type CardSwitchioProtocol = z.output<typeof CardSwitchioProtocolSchema>
