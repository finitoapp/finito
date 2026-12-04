import { evoluJsonObjectFrom, ok, type Task } from "@evolu/common"
import type { DateDep, EvoluOwnerDep } from "@payky/core/deps"
import { createQuery } from "@payky/core/evolu/schema"
import {
  AccountId,
  AccountKindSchema,
} from "@payky/core/modules/account/account-types"
import {
  createAccountTransaction,
  deleteAccountTransaction,
  updateAccountTransaction,
} from "@payky/core/modules/account-transaction/account-transaction-actions"
import { AccountTransactionId } from "@payky/core/modules/account-transaction/account-transaction-types"
import { DeviceId } from "@payky/core/modules/device/device-types"
import type { EvoluDep } from "@payky/core/modules/shared/evolu-deps"
import { cacheQuery } from "@payky/core/modules/shared/evolu-utils"
import {
  ConstantSymbolSchema,
  CurrencySchema,
  IntegerFromStringSchema,
  NonEmptyString255Schema,
  NonEmptyStringSchema,
  SpecificSymbolSchema,
  TimestampMsSchema,
  VariableSymbolSchema,
} from "@payky/core/modules/shared/schema"
import { type Command, createCommand } from "commander"
import { z } from "zod"
import { zodCommand } from "zod-commander/zod4"
import { printCliError } from "./cli-errors.ts"

const TimestampMsFromStringSchema = z.string().transform((value, ctx) => {
  const trimmed = value.trim()
  const timestamp = /^\d+$/u.test(trimmed)
    ? Number(trimmed)
    : Date.parse(trimmed)
  const parsed = TimestampMsSchema.safeParse(timestamp)

  if (!parsed.success) {
    ctx.addIssue({
      code: "custom",
      message: "Expected a timestamp in milliseconds or a valid date string.",
    })
    return z.NEVER
  }

  return parsed.data
})

const accountTransfersWithDetailsQuery = createQuery((db) =>
  db
    .selectFrom("accountTransaction")
    .select((eb) => [
      "accountTransaction.id",
      "accountTransaction.accountId",
      "accountTransaction.kind",
      "accountTransaction.amount",
      "accountTransaction.currency",
      "accountTransaction.occurredAt",
      "accountTransaction.note",
      "accountTransaction.internalTransferGroupId",
      evoluJsonObjectFrom(
        eb
          .selectFrom("accountTransactionIban")
          .select([
            "accountTransactionIban.variableSymbol",
            "accountTransactionIban.constantSymbol",
            "accountTransactionIban.specificSymbol",
            "accountTransactionIban.bankReference",
          ])
          .whereRef("accountTransactionIban.id", "=", "accountTransaction.id")
      ).as("iban"),
      evoluJsonObjectFrom(
        eb
          .selectFrom("accountTransactionSpark")
          .leftJoin(
            "accountTransactionLightning",
            "accountTransactionLightning.id",
            "accountTransactionSpark.id"
          )
          .leftJoin(
            "accountTransactionSparkInvoice",
            "accountTransactionSparkInvoice.id",
            "accountTransactionSpark.id"
          )
          .select([
            "accountTransactionSpark.sparkTransferId",
            "accountTransactionLightning.lnInvoice",
            "accountTransactionLightning.preImage",
            "accountTransactionLightning.paymentHash",
            "accountTransactionSparkInvoice.sparkInvoice",
          ])
          .whereRef("accountTransactionSpark.id", "=", "accountTransaction.id")
      ).as("spark"),
    ])
    .where("accountTransaction.accountId", "is not", null)
    .where("accountTransaction.kind", "is not", null)
    .where("accountTransaction.amount", "is not", null)
    .where("accountTransaction.currency", "is not", null)
    .where("accountTransaction.occurredAt", "is not", null)
    .where("accountTransaction.isDeleted", "is", null)
    .orderBy("accountTransaction.occurredAt", "desc")
)

const accountTransferWithDetailsByIdQuery = cacheQuery(
  (id: AccountTransactionId) =>
    createQuery((db) =>
      db
        .selectFrom("accountTransaction")
        .select((eb) => [
          "accountTransaction.id",
          "accountTransaction.accountId",
          "accountTransaction.kind",
          "accountTransaction.amount",
          "accountTransaction.currency",
          "accountTransaction.occurredAt",
          "accountTransaction.note",
          "accountTransaction.internalTransferGroupId",
          "accountTransaction.isDeleted",
          evoluJsonObjectFrom(
            eb
              .selectFrom("accountTransactionIban")
              .select([
                "accountTransactionIban.variableSymbol",
                "accountTransactionIban.constantSymbol",
                "accountTransactionIban.specificSymbol",
                "accountTransactionIban.bankReference",
              ])
              .whereRef(
                "accountTransactionIban.id",
                "=",
                "accountTransaction.id"
              )
          ).as("iban"),
          evoluJsonObjectFrom(
            eb
              .selectFrom("accountTransactionSpark")
              .leftJoin(
                "accountTransactionLightning",
                "accountTransactionLightning.id",
                "accountTransactionSpark.id"
              )
              .leftJoin(
                "accountTransactionSparkInvoice",
                "accountTransactionSparkInvoice.id",
                "accountTransactionSpark.id"
              )
              .select([
                "accountTransactionSpark.sparkTransferId",
                "accountTransactionLightning.lnInvoice",
                "accountTransactionLightning.preImage",
                "accountTransactionLightning.paymentHash",
                "accountTransactionSparkInvoice.sparkInvoice",
              ])
              .whereRef(
                "accountTransactionSpark.id",
                "=",
                "accountTransaction.id"
              )
          ).as("spark"),
        ])
        .where("accountTransaction.id", "=", id)
    )
)

const formatAccountTransferListCell = (
  value: unknown
): string | number | boolean | null => {
  if (value === null || value === undefined) return null

  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value
  }

  return JSON.stringify(value, null, 2)
}

const formatAccountTransferListRows = <Row extends object>(
  rows: ReadonlyArray<Row>
): Array<Record<string, string | number | boolean | null>> =>
  rows.map((row) => {
    const formattedRow: Record<string, string | number | boolean | null> = {}

    for (const [key, value] of Object.entries(row)) {
      formattedRow[key] = formatAccountTransferListCell(value)
    }

    return formattedRow
  })

export const registerAccountTransfersCommand =
  (program: Command): Task<void, never, EvoluDep & EvoluOwnerDep & DateDep> =>
  (run) => {
    const { evolu } = run.deps

    const accountTransfersCommand = createCommand(
      "account-transfers"
    ).description("Manage account transfer records.")

    accountTransfersCommand

      .addCommand(
        zodCommand({
          name: "list",
          description:
            "List active account transfers with payment rail details.",
          args: {},
          opts: {},
          async action() {
            const accountTransfers = await evolu.loadQuery(
              accountTransfersWithDetailsQuery
            )
            console.table(formatAccountTransferListRows(accountTransfers))
          },
        })
      )

      .addCommand(
        zodCommand({
          name: "get",
          description: "Show one account transfer by id.",
          args: {},
          opts: {
            id: AccountTransactionId.describe("Account transfer id"),
          },
          async action(_, options) {
            console.table(
              await evolu.loadQuery(
                accountTransferWithDetailsByIdQuery(options.id)
              )
            )
          },
        })
      )

      .addCommand(
        zodCommand({
          name: "create",
          description: "Create an account transfer.",
          args: {},
          opts: {
            accountId: AccountId.describe("Account id"),
            kind: AccountKindSchema.describe("k;Transfer kind"),
            amount: IntegerFromStringSchema.describe(
              "a;Signed transfer amount"
            ),
            currency: CurrencySchema.describe("c;Transfer currency"),
            occurredAt: TimestampMsFromStringSchema.describe(
              "o;When the transfer occurred, as milliseconds or a date string"
            ),
            deviceId: DeviceId.optional().describe(
              "Device id that created the transfer"
            ),
            note: NonEmptyStringSchema.optional().describe("n;Transfer note"),
            internalTransferGroupId:
              NonEmptyString255Schema.optional().describe(
                "Internal transfer group id"
              ),
            variableSymbol: VariableSymbolSchema.optional().describe(
              "IBAN variable symbol"
            ),
            constantSymbol: ConstantSymbolSchema.optional().describe(
              "IBAN constant symbol"
            ),
            specificSymbol: SpecificSymbolSchema.optional().describe(
              "IBAN specific symbol"
            ),
            bankReference: NonEmptyString255Schema.optional().describe(
              "Bank transaction reference"
            ),
            sparkTransferId:
              NonEmptyStringSchema.optional().describe("Spark transfer id"),
            lnInvoice:
              NonEmptyStringSchema.optional().describe("Lightning invoice"),
            sparkInvoice:
              NonEmptyStringSchema.optional().describe("Spark invoice"),
            preImage:
              NonEmptyStringSchema.optional().describe("Lightning preimage"),
            paymentHash: NonEmptyStringSchema.optional().describe(
              "Lightning payment hash"
            ),
          },
          async action(_, options) {
            const root = {
              accountId: options.accountId,
              amount: options.amount,
              currency: options.currency,
              occurredAt: options.occurredAt,
              note: options.note ?? null,
              internalTransferGroupId: options.internalTransferGroupId ?? null,
              source: {
                deviceId: options.deviceId ?? null,
                source: "manual" as const,
              },
            }

            if (options.kind === "iban") {
              if (options.bankReference === undefined) {
                printCliError(
                  run.deps.console,
                  "IBAN account transfer requires --bankReference."
                )
                return
              }

              const id = await run.ok(
                createAccountTransaction({
                  ...root,
                  iban: {
                    variableSymbol: options.variableSymbol ?? null,
                    constantSymbol: options.constantSymbol ?? null,
                    specificSymbol: options.specificSymbol ?? null,
                    bankReference: options.bankReference,
                  },
                })
              )
              run.deps.console.log(`Inserted accountTransfer ${id}`)
              return
            }

            if (options.kind === "spark") {
              if (
                options.sparkTransferId === undefined ||
                (options.lnInvoice === undefined &&
                  options.sparkInvoice === undefined)
              ) {
                printCliError(
                  run.deps.console,
                  "Spark account transfer requires --sparkTransferId and --lnInvoice or --sparkInvoice."
                )
                return
              }

              const id = await run.ok(
                createAccountTransaction({
                  ...root,
                  spark: {
                    sparkTransferId: options.sparkTransferId,
                    lightning:
                      options.lnInvoice === undefined
                        ? undefined
                        : {
                            lnInvoice: options.lnInvoice,
                            preImage: options.preImage ?? null,
                            paymentHash: options.paymentHash ?? null,
                          },
                    sparkInvoice:
                      options.sparkInvoice === undefined
                        ? undefined
                        : {
                            sparkInvoice: options.sparkInvoice,
                          },
                  },
                })
              )
              run.deps.console.log(`Inserted accountTransfer ${id}`)
              return
            }

            const id = await run.ok(createAccountTransaction(root))
            run.deps.console.log(`Inserted accountTransfer ${id}`)
          },
        })
      )

      .addCommand(
        zodCommand({
          name: "update",
          description:
            "Update an account transfer and its current kind details.",
          args: {},
          opts: {
            id: AccountTransactionId.describe("Account transfer id"),
            accountId: AccountId.optional().describe("Account id"),
            amount: IntegerFromStringSchema.optional().describe(
              "a;Signed transfer amount"
            ),
            currency: CurrencySchema.optional().describe("c;Transfer currency"),
            occurredAt: TimestampMsFromStringSchema.optional().describe(
              "o;When the transfer occurred, as milliseconds or a date string"
            ),
            note: NonEmptyStringSchema.optional().describe("n;Transfer note"),
            internalTransferGroupId:
              NonEmptyString255Schema.optional().describe(
                "Internal transfer group id"
              ),
            variableSymbol: VariableSymbolSchema.optional().describe(
              "IBAN variable symbol"
            ),
            constantSymbol: ConstantSymbolSchema.optional().describe(
              "IBAN constant symbol"
            ),
            specificSymbol: SpecificSymbolSchema.optional().describe(
              "IBAN specific symbol"
            ),
            bankReference: NonEmptyString255Schema.optional().describe(
              "Bank transaction reference"
            ),
            sparkTransferId:
              NonEmptyStringSchema.optional().describe("Spark transfer id"),
            lnInvoice:
              NonEmptyStringSchema.optional().describe("Lightning invoice"),
            sparkInvoice:
              NonEmptyStringSchema.optional().describe("Spark invoice"),
            preImage:
              NonEmptyStringSchema.optional().describe("Lightning preimage"),
            paymentHash: NonEmptyStringSchema.optional().describe(
              "Lightning payment hash"
            ),
          },
          async action(_, options) {
            const [accountTransfer] = await evolu.loadQuery(
              accountTransferWithDetailsByIdQuery(options.id)
            )
            if (
              accountTransfer === undefined ||
              accountTransfer.kind === null
            ) {
              printCliError(
                run.deps.console,
                `accountTransfer not found: ${options.id}`
              )
              return
            }

            const root = {
              id: options.id,
              accountId: options.accountId,
              amount: options.amount,
              currency: options.currency,
              occurredAt: options.occurredAt,
              note: options.note,
              internalTransferGroupId: options.internalTransferGroupId,
            }

            if (accountTransfer.kind === "iban") {
              await run.ok(
                updateAccountTransaction({
                  ...root,
                  iban: {
                    variableSymbol: options.variableSymbol,
                    constantSymbol: options.constantSymbol,
                    specificSymbol: options.specificSymbol,
                    bankReference: options.bankReference,
                  },
                })
              )
              run.deps.console.log(`Updated accountTransfer ${options.id}`)
              return
            }

            if (accountTransfer.kind === "spark") {
              const sparkTransferId =
                options.sparkTransferId ??
                accountTransfer.spark?.sparkTransferId ??
                undefined
              if (
                sparkTransferId === undefined ||
                (options.lnInvoice === undefined &&
                  options.sparkInvoice === undefined)
              ) {
                printCliError(
                  run.deps.console,
                  "Spark account transfer update requires --sparkTransferId or an existing Spark transfer id, and --lnInvoice or --sparkInvoice."
                )
                return
              }

              await run.ok(
                updateAccountTransaction({
                  ...root,
                  spark: {
                    sparkTransferId,
                    lightning:
                      options.lnInvoice === undefined
                        ? undefined
                        : {
                            lnInvoice: options.lnInvoice,
                            preImage: options.preImage,
                            paymentHash: options.paymentHash,
                          },
                    sparkInvoice:
                      options.sparkInvoice === undefined
                        ? undefined
                        : {
                            sparkInvoice: options.sparkInvoice,
                          },
                  },
                })
              )
              run.deps.console.log(`Updated accountTransfer ${options.id}`)
              return
            }

            await run.ok(updateAccountTransaction(root))
            run.deps.console.log(`Updated accountTransfer ${options.id}`)
          },
        })
      )

      .addCommand(
        zodCommand({
          name: "delete",
          description: "Soft delete an account transfer.",
          args: {},
          opts: {
            id: AccountTransactionId.describe("Account transfer id"),
          },
          async action(_, options) {
            await run.ok(deleteAccountTransaction(options.id))
            run.deps.console.log(`Deleted accountTransfer ${options.id}`)
          },
        })
      )

    program.addCommand(accountTransfersCommand)
    return ok(undefined)
  }
