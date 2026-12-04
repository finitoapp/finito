import { evoluJsonObjectFrom, ok, type Task } from "@evolu/common"
import type { EvoluOwnerDep } from "@payky/core/deps"
import { createQuery } from "@payky/core/evolu/schema"
import {
  createAccount,
  deleteAccount,
  loadAccount,
  updateAccount,
  updateSparkAccountSyncPointer,
} from "@payky/core/modules/account/account-actions"
import {
  AccountId,
  AccountKindSchema,
} from "@payky/core/modules/account/account-types"
import { DeviceId } from "@payky/core/modules/device/device-types"
import type { EvoluDep } from "@payky/core/modules/shared/evolu-deps"
import { cacheQuery } from "@payky/core/modules/shared/evolu-utils"
import {
  createMasterKey,
  deriveDefaultSparkWalletSecret,
  SparkSecretSchema,
  sparkSecretToMnemonic,
} from "@payky/core/modules/shared/key-derivation"
import {
  DateStringSchema,
  FiatCurrencySchema,
  IbanSchema,
  NonEmptyString255Schema,
  TimestampMsSchema,
} from "@payky/core/modules/shared/schema"
import { createDefaultSparkPaymentWallet } from "@payky/core/spark/spark-wallet"
import { type Command, createCommand } from "commander"
import { parseISO } from "date-fns"
import { z } from "zod"
import { zodCommand } from "zod-commander/zod4"
import { printCliError } from "./cli-errors.ts"

const accountsWithDetailsQuery = createQuery((db) =>
  db
    .selectFrom("account")
    .select((eb) => [
      "account.id",
      "account.deviceId",
      "account.name",
      "account.kind",
      evoluJsonObjectFrom(
        eb
          .selectFrom("accountIban")
          .select(["accountIban.iban", "accountIban.currency"])
          .whereRef("accountIban.id", "=", "account.id")
      ).as("iban"),
      evoluJsonObjectFrom(
        eb
          .selectFrom("accountSpark")
          .select(["accountSpark.secret"])
          .whereRef("accountSpark.id", "=", "account.id")
      ).as("spark"),
      evoluJsonObjectFrom(
        eb
          .selectFrom("accountCashRegister")
          .select(["accountCashRegister.currency"])
          .whereRef("accountCashRegister.id", "=", "account.id")
      ).as("cashRegister"),
      evoluJsonObjectFrom(
        eb
          .selectFrom("accountLightningAddress")
          .select(["accountLightningAddress.address"])
          .whereRef("accountLightningAddress.id", "=", "account.id")
      ).as("lightningAddress"),
    ])
    .where("account.name", "is not", null)
    .where("account.kind", "is not", null)
    .where("account.isDeleted", "is", null)
    .orderBy("account.name")
)

const accountWithDetailsByIdQuery = cacheQuery((id: AccountId) =>
  createQuery((db) =>
    db
      .selectFrom("account")
      .select((eb) => [
        "account.id",
        "account.deviceId",
        "account.name",
        "account.kind",
        "account.isDeleted",
        evoluJsonObjectFrom(
          eb
            .selectFrom("accountIban")
            .select(["accountIban.iban", "accountIban.currency"])
            .whereRef("accountIban.id", "=", "account.id")
        ).as("iban"),
        evoluJsonObjectFrom(
          eb
            .selectFrom("accountSpark")
            .select(["accountSpark.secret"])
            .whereRef("accountSpark.id", "=", "account.id")
        ).as("spark"),
        evoluJsonObjectFrom(
          eb
            .selectFrom("accountCashRegister")
            .select(["accountCashRegister.currency"])
            .whereRef("accountCashRegister.id", "=", "account.id")
        ).as("cashRegister"),
        evoluJsonObjectFrom(
          eb
            .selectFrom("accountLightningAddress")
            .select(["accountLightningAddress.address"])
            .whereRef("accountLightningAddress.id", "=", "account.id")
        ).as("lightningAddress"),
      ])
      .where("account.id", "=", id)
  )
)

const SparkNetworkSchema = z.enum([
  "MAINNET",
  "TESTNET",
  "SIGNET",
  "REGTEST",
  "LOCAL",
])

export const registerAccountsCommand =
  (program: Command): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  (run) => {
    const { evolu } = run.deps

    const accountsCommand = createCommand("accounts").description(
      "Manage payment accounts."
    )

    accountsCommand

      .addCommand(
        zodCommand({
          name: "list",
          description: "List active accounts with account-specific details.",
          args: {},
          opts: {},
          async action() {
            console.table(await evolu.loadQuery(accountsWithDetailsQuery))
          },
        })
      )

      .addCommand(
        zodCommand({
          name: "get",
          description: "Show one account by id.",
          args: {},
          opts: {
            id: AccountId.describe("Account id"),
          },
          async action(_, options) {
            console.table(
              await evolu.loadQuery(accountWithDetailsByIdQuery(options.id))
            )
          },
        })
      )

      .addCommand(
        zodCommand({
          name: "create",
          description: "Create an account of the selected kind.",
          args: {},
          opts: {
            name: NonEmptyString255Schema.describe("n;Account name"),
            kind: AccountKindSchema.describe("k;Account kind"),
            deviceId: DeviceId.optional().describe(
              "Device id that created the account"
            ),
            iban: IbanSchema.optional().describe("IBAN for bank accounts"),
            currency: FiatCurrencySchema.optional().describe(
              "c;Currency for IBAN or cash register accounts"
            ),
            secret: SparkSecretSchema.optional().describe(
              "s;Spark wallet secret as 16-byte hex"
            ),
          },
          async action(_, options) {
            const root = {
              deviceId: options.deviceId ?? null,
              name: options.name,
            }

            if (options.kind === "iban") {
              if (
                options.iban === undefined ||
                options.currency === undefined
              ) {
                printCliError(
                  run.deps.console,
                  "IBAN account requires --iban and --currency."
                )
                return
              }

              const id = await run.ok(
                createAccount({
                  ...root,
                  iban: {
                    iban: options.iban,
                    currency: options.currency,
                  },
                })
              )
              run.deps.console.log(`Inserted account ${id}`)
              return
            }

            if (options.kind === "spark") {
              if (options.secret === undefined) {
                printCliError(
                  run.deps.console,
                  "Spark account requires --secret."
                )
                return
              }

              const id = await run.ok(
                createAccount({
                  ...root,
                  spark: {
                    secret: options.secret,
                  },
                })
              )
              run.deps.console.log(`Inserted account ${id}`)
              return
            }

            if (options.kind === "cashu") {
              // The CLI has no Linky owners: the shared wallet lives there.
              printCliError(
                run.deps.console,
                "A Cashu account is enabled in the app's settings."
              )
              return
            }

            if (options.kind === "lightningAddress") {
              // Saving probes the address for LUD-21 verify first
              // (lightning-address/0003), which the settings page does.
              printCliError(
                run.deps.console,
                "A Lightning address account is saved in the app's settings."
              )
              return
            }

            if (options.currency === undefined) {
              printCliError(
                run.deps.console,
                "Cash register account requires --currency."
              )
              return
            }

            const id = await run.ok(
              createAccount({
                ...root,
                cashRegister: {
                  currency: options.currency,
                },
              })
            )
            run.deps.console.log(`Inserted account ${id}`)
          },
        })
      )

      .addCommand(
        zodCommand({
          name: "generate-spark",
          description:
            "Generate a Spark wallet and store it as a Spark account.",
          args: {},
          opts: {
            name: NonEmptyString255Schema.describe("n;Account name"),
            deviceId: DeviceId.optional().describe(
              "Device id that created the account"
            ),
            network: SparkNetworkSchema.optional().describe("w;Spark network"),
          },
          async action(_, options) {
            const network = options.network ?? "MAINNET"

            run.deps.console.log({
              options: {
                network,
              },
            })

            const secret = deriveDefaultSparkWalletSecret(createMasterKey())
            await using _wallet = await createDefaultSparkPaymentWallet(
              secret,
              network
            )

            const id = await run.ok(
              createAccount({
                deviceId: options.deviceId ?? null,
                name: options.name,
                spark: {
                  secret,
                },
              })
            )

            run.deps.console.log(
              `Inserted Spark account ${id}: ${JSON.stringify({
                id,
                name: options.name,
                network,
                secret,
                mnemonic: sparkSecretToMnemonic(secret),
              })}`
            )
          },
        })
      )

      .addCommand(
        zodCommand({
          name: "update",
          description:
            "Update an account's name or device. Its IBAN, currency or Spark secret cannot change: the account id derives from them, so a different value is a different account.",
          args: {},
          opts: {
            id: AccountId.describe("Account id"),
            name: NonEmptyString255Schema.optional().describe("n;Account name"),
            deviceId: DeviceId.optional().describe(
              "Device id that updated the account"
            ),
          },
          async action(_, options) {
            const account = await run.orThrow(loadAccount(options.id))
            if (account.kind === "iban") {
              await run.ok(
                updateAccount({
                  id: options.id,
                  deviceId: options.deviceId,
                  name: options.name,
                  iban: {},
                })
              )

              run.deps.console.log(`Updated account ${options.id}`)
              return
            }

            if (account.kind === "spark") {
              await run.ok(
                updateAccount({
                  id: options.id,
                  deviceId: options.deviceId,
                  name: options.name,
                  spark: {},
                })
              )
              run.deps.console.log(`Updated account ${options.id}`)
              return
            }

            await run.ok(
              updateAccount({
                id: options.id,
                deviceId: options.deviceId,
                name: options.name,
                cashRegister: {},
              })
            )
            run.deps.console.log(`Updated account ${options.id}`)
          },
        })
      )

      .addCommand(
        zodCommand({
          name: "set-spark-sync-pointer",
          description:
            "Set the Spark sync job's local high-water mark to local midnight of the given date. The next sync only rescans the last 72 hours from it.",
          args: {},
          opts: {
            id: AccountId.describe("Spark account id"),
            date: DateStringSchema.describe("d;Date in YYYY-MM-DD format"),
          },
          async action(_, options) {
            await run.orThrow(loadAccount(options.id))

            await run.ok(
              updateSparkAccountSyncPointer({
                id: options.id,
                lastSyncedAt: TimestampMsSchema.decode(
                  parseISO(options.date).getTime()
                ),
              })
            )

            run.deps.console.log(
              `Set Spark sync pointer for account ${options.id} to ${options.date}`
            )
          },
        })
      )

      .addCommand(
        zodCommand({
          name: "reset-spark-sync-pointer",
          description:
            "Clear the Spark sync job's local high-water mark. The next sync becomes a full, unbounded history scan.",
          args: {},
          opts: {
            id: AccountId.describe("Spark account id"),
          },
          async action(_, options) {
            await run.orThrow(loadAccount(options.id))

            await run.ok(
              updateSparkAccountSyncPointer({
                id: options.id,
                lastSyncedAt: null,
              })
            )

            run.deps.console.log(
              `Reset Spark sync pointer for account ${options.id}`
            )
          },
        })
      )

      .addCommand(
        zodCommand({
          name: "delete",
          description: "Soft delete an account.",
          args: {},
          opts: {
            id: AccountId.describe("Account id"),
          },
          async action(_, options) {
            await run.ok(deleteAccount(options.id))
            run.deps.console.log(`Deleted account ${options.id}`)
          },
        })
      )

    program.addCommand(accountsCommand)
    return ok(undefined)
  }
