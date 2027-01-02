import type { Query } from "@evolu/common"
import {
  err,
  type InsertValues,
  type MutationOptions,
  ok,
  type Result,
  sqliteTrue,
  type Task,
  type UpdateValues,
} from "@evolu/common"
import type { DateDep, EvoluOwnerDep, FetchDep } from "../../deps.ts"
import type { EvoluSchema } from "../../evolu/schema.ts"
import { redeemLnurlWithdraw } from "../../integrations/lnurl/lnurl-withdraw-client.ts"
import {
  interpretSwitchioPaymentResult,
  type SwitchioCardPaymentResult,
  type SwitchioNativePayResult,
  type SwitchioPaymentError,
  type SwitchioPaymentLookupDep,
  type SwitchioTerminalDep,
} from "../../switchio.ts"
import {
  cardSwitchioAccountByIdQuery,
  cashRegisterAccountByIdQuery,
  enabledPaymentMethodAccountsQuery,
  ibanAccountByIdQuery,
} from "../account/account-queries.ts"
import type { AccountId, AccountKind } from "../account/account-types.ts"
import {
  createCashRegisterAccountId,
  derivePaymentMethodsOffered,
} from "../account/account-utils.ts"
import {
  computeAccountTransactionRows,
  moveAccountTransactionToCashRegister,
  upsertAccountTransactionRows,
} from "../account-transaction/account-transaction-actions.ts"
import { accountTransactionAmountByIdQuery } from "../account-transaction/account-transaction-queries.ts"
import { deriveManualPaymentAccountTransactionId } from "../account-transaction/account-transaction-utils.ts"
import { settingsQuery } from "../app-settings/app-settings-queries.ts"
import { requireBillAcceptingPayment } from "../bill/bill-guards.ts"
import { isPayableThroughAnyMethod } from "../bill/bill-utils.ts"
import type { BillLineSummary } from "../bill-line/bill-line-summary.ts"
import { deriveBillGoodsTotal } from "../bill-line/bill-line-utils.ts"
import type { CashuOperationId } from "../cashu/cashu-types.ts"
import { catalogItemByIdQuery } from "../catalog-item/catalog-item-queries.ts"
import {
  isKeypadTileEligible,
  keypadTileKey,
} from "../catalog-item/keypad-tile-utils.ts"
import type { DeviceId } from "../device/device-types.ts"
import type { ItemRow } from "../item/item.ts"
import { upsertItemSnapshot } from "../item/item-actions.ts"
import {
  createCatalogItemSnapshot,
  createStandaloneItemSnapshot,
} from "../item/item-utils.ts"
import { legalEntityQuery } from "../legal-entity/legal-entity-queries.ts"
import {
  asksForVatRates,
  isVatPayer,
} from "../legal-entity/legal-entity-utils.ts"
import type { PaymentLineRow } from "../payment-line/payment-line.ts"
import {
  insertPaymentLineRows,
  snapshotBillLinesForPayment,
} from "../payment-line/payment-line-actions.ts"
import { paymentLinesToCopyQuery } from "../payment-line/payment-line-queries.ts"
import {
  type PaymentNumberDeps,
  upsertPaymentNumberRows,
  withNextPaymentNumber,
} from "../payment-number/payment-number-actions.ts"
import { paymentNumberByPaymentIdQuery } from "../payment-number/payment-number-queries.ts"
import { qerkoPluginQuery } from "../qerko-plugin/qerko-plugin-queries.ts"
import {
  loadBillClosedAtForPayment,
  markClaimCorrectedToCash,
  upsertReconciliationClaimRows,
} from "../reconciliation-claim/reconciliation-claim-actions.ts"
import { activeClaimedTransactionsByPaymentIdQuery } from "../reconciliation-claim/reconciliation-claim-queries.ts"
import { deriveManualReconciliationClaimId } from "../reconciliation-claim/reconciliation-claim-utils.ts"
import { refundsByPaymentIdQuery } from "../refund/refund-queries.ts"
import { sumDistinctClaimedAmounts } from "../shared/claimed-amount.ts"
import { dateToDateString } from "../shared/date-string-utils.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import {
  createRowId,
  removeUndefinedValues,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import { currencyNumericCodes } from "../shared/money.ts"
import { getFirstOr } from "../shared/result.ts"
import {
  type FiatCurrency,
  Integer,
  type NonEmptyString,
  NonEmptyString255,
  NonEmptyString255Schema,
  NonNegativeInteger,
  PositiveNumber,
  type SyncSource,
  TimestampMs,
  TimestampMsSchema,
} from "../shared/schema.ts"
import {
  assertHasSparkIdentifier,
  type WithSparkDetails,
} from "../shared/spark-details.ts"
import type { KeypadLine } from "../tax-document/tax-document-line-utils.ts"
import type { TaxDocumentId } from "../tax-document/tax-document-types.ts"
import type {
  PaymentRow,
  payment,
  paymentBtc,
  paymentBtcLightning,
  paymentBtcSpark,
  paymentCashRegister,
  paymentIban,
} from "./payment.ts"
import { cashCorrectionOf } from "./payment-cash-correction-utils.ts"
import { isCashPayable, roundCashAmount } from "./payment-cash-utils.ts"
import {
  type AccountCurrencyMismatchError,
  type ChangePaymentTipError,
  type CorrectPaymentToCashError,
  type CreatePaymentError,
  createCardManualConfirmDisabledError,
  createCardSwitchioAccountNotFoundError,
  createCashAmountRoundsToZeroError,
  createCashReceivedBelowChargeError,
  createCashRegisterAccountNotFoundError,
  createIbanAccountNotFoundError,
  createKeypadTileStaleError,
  createNoPayableMethodError,
  createPaymentAlreadyPaidError,
  createPaymentAttemptOpenError,
  createPaymentAttemptUnresolvedError,
  createPaymentCanceledError,
  createPaymentLightningInvoiceNotFoundError,
  createPaymentNotCanceledError,
  createPaymentNotClaimedError,
  createPaymentNotCorrectableToCashError,
  createPaymentNotDeletableError,
  createPaymentNotFoundError,
  createPaymentNotOverpaidError,
  createSwitchioAttemptOtherDeviceError,
  createSwitchioAttemptUnresolvedError,
  createSwitchioRestoredResultUnmatchedError,
  createTransferReceivedBelowChargeError,
  type KeypadTileStaleError,
  type MarkPaymentPaidCardError,
  type MarkPaymentPaidCashError,
  type MarkPaymentPaidIbanError,
  type PaymentAlreadyPaidError,
  type PaymentAttemptOpenError,
  type PaymentAttemptUnresolvedError,
  type PaymentCanceledError,
  type PaymentNotCanceledError,
  type PaymentNotClaimedError,
  type PaymentNotDeletableError,
  type PaymentNotFoundError,
  type PaymentNotOverpaidError,
  type PayPaymentWithBoltCardError,
  type PayPaymentWithSwitchioCardError,
  type ResolveSwitchioCardPaymentError,
  type SettleRestoredSwitchioCardPaymentError,
} from "./payment-errors.ts"
import {
  loadAccountWithCurrencyCheck,
  loadPaymentHasActiveClaim,
  loadPaymentHasOpenAttempt,
  loadPaymentStatus,
  requirePayablePayment,
} from "./payment-guards.ts"
import {
  paymentByIdQuery,
  paymentCardSwitchioByIdQuery,
  paymentCardSwitchioByTransactionIdQuery,
  paymentLightningAddressByIdQuery,
  paymentQerkoTerminalByIdQuery,
  paymentReconciliationsQuery,
  paymentSparkDetailsByIdQuery,
} from "./payment-queries.ts"
import { createVariableSymbolFromSerialNumber } from "./payment-symbol-utils.ts"
import {
  calculatePaymentAmounts,
  calculatePaymentBaseAmount,
  calculateTransferTipAmount,
} from "./payment-tip-utils.ts"
import type { PaymentAccountKind, PaymentId } from "./payment-types.ts"

/**
 * Reads an optional 255-char column, dropping an over-long value rather than
 * throwing on it: the terminal result fields it reads are only there for
 * tracing a transaction, and losing one of them must never fail a payment
 * whose card was already charged.
 */
export const optionalNonEmptyString255 = (
  value: string | null | undefined
): NonEmptyString255 | null => {
  if (value === null || value === undefined || value === "") return null

  const parsed = NonEmptyString255Schema.safeParse(value)
  return parsed.success ? parsed.data : null
}

export type PaymentBtcInput = WithSparkDetails<
  Omit<InsertValues<typeof paymentBtc>, "id">,
  Omit<InsertValues<typeof paymentBtcLightning>, "id">,
  Omit<InsertValues<typeof paymentBtcSpark>, "id">
>

type PaymentBtcUpdateInput = WithSparkDetails<
  Omit<UpdateValues<typeof paymentBtc>, "id">,
  Omit<UpdateValues<typeof paymentBtcLightning>, "id">,
  Omit<UpdateValues<typeof paymentBtcSpark>, "id">
>

/**
 * Writes a payment's Spark detail rows: the `paymentBtc` base row plus
 * whichever of `paymentBtcLightning`/`paymentBtcSpark` the quote produced.
 * Shared by `createPayment` and `preparePaymentMethod`, which must agree on
 * exactly this field set — a payment prepared through one path would
 * otherwise carry different Spark details than through the other.
 *
 * Upsert only. `updatePayment` writes the same three tables with `update`,
 * whose values are all-optional where `UpsertValues` requires every
 * non-nullable column, so folding both modes in here would mean widening this
 * to accept a partial `paymentBtc` — losing the guarantee that a created
 * payment has a complete Spark row.
 */
export const upsertPaymentSparkDetails = (
  evolu: EvoluDep["evolu"],
  id: PaymentId,
  spark: PaymentBtcInput,
  options: MutationOptions
): void => {
  evolu.upsert(
    "paymentBtc",
    removeUndefinedValues({
      accountId: spark.accountId,
      amountSats: spark.amountSats,
      exchangeRate: spark.exchangeRate,
      exchangeRateSource: spark.exchangeRateSource,
      exchangeRateFetchedAt: spark.exchangeRateFetchedAt,
      id,
    }),
    options
  )
  if (spark.lightning) {
    evolu.upsert(
      "paymentBtcLightning",
      removeUndefinedValues({ ...spark.lightning, id }),
      options
    )
  }
  if (spark.sparkInvoice) {
    evolu.upsert(
      "paymentBtcSpark",
      removeUndefinedValues({ ...spark.sparkInvoice, id }),
      options
    )
  }
}

export const loadPayment =
  (idValue: PaymentId): Task<PaymentRow, PaymentNotFoundError, EvoluDep> =>
  async (run) =>
    getFirstOr(
      await run.deps.evolu.loadQuery(paymentByIdQuery(idValue)),
      createPaymentNotFoundError({ id: idValue })
    )

/**
 * The payment methods a new payment will offer, for
 * `isPayableThroughAnyMethod` (payment/0012). One created with a method's
 * details (the CLI's `--cashRegisterAccountId`, a Lightning invoice) offers
 * that one. One created without — how both apps create every payment, with
 * its methods prepared on the next screen (`preparePaymentMethod`), several
 * at once — offers every payment method turned on in its currency that the
 * screen will show a tab for (`derivePaymentMethodsOffered`, payment/0017):
 * the card terminal only where the creating device can drive it, Qerko
 * payments only with a paired restaurant.
 */
const loadPaymentMethodsOffered =
  ({
    cashRegister,
    spark,
    iban,
    currency,
    cardTerminalLinked,
  }: {
    readonly cashRegister: object | undefined
    readonly spark: object | undefined
    readonly iban: object | undefined
    readonly currency: FiatCurrency
    readonly cardTerminalLinked: boolean
  }): Task<ReadonlyArray<AccountKind>, never, EvoluDep> =>
  async (run) => {
    if (cashRegister !== undefined) return ok(["cashRegister"])
    if (spark !== undefined) return ok(["spark"])
    if (iban !== undefined) return ok(["iban"])
    const [accounts, [qerkoPlugin]] = await Promise.all([
      run.deps.evolu.loadQuery(enabledPaymentMethodAccountsQuery),
      run.deps.evolu.loadQuery(qerkoPluginQuery("standard")),
    ])
    return ok(
      derivePaymentMethodsOffered({
        accounts,
        currency,
        cardTerminalLinked,
        qerkoRestaurantPaired: (qerkoPlugin?.restaurantId ?? null) !== null,
      })
    )
  }

interface KeypadSaleLine {
  readonly item: ItemRow
  readonly type: "catalogItem" | "manualAmount"
}

/**
 * What a keypad sale's lines sell (payment/0041). A built-in line is a
 * general item of a VAT payer; a non-payer's built-in sale keeps no line. A
 * catalog item's line sells it at the amount typed, so it freezes the
 * item's rate and business activity, and is refused when the item is gone
 * or can no longer be a tile.
 */
const loadItemsOfKeypadSale =
  ({
    currency,
    keypadLines,
  }: {
    readonly currency: FiatCurrency
    readonly keypadLines: ReadonlyArray<KeypadLine>
  }): Task<ReadonlyArray<KeypadSaleLine>, KeypadTileStaleError, EvoluDep> =>
  async (run) => {
    if (keypadLines.length === 0) return ok([])
    const [[legalEntity], [settings], catalogItemRows] = await Promise.all([
      run.deps.evolu.loadQuery(legalEntityQuery),
      run.deps.evolu.loadQuery(settingsQuery),
      Promise.all(
        keypadLines.flatMap((line) =>
          line.kind === "catalogItem"
            ? [
                run.deps.evolu.loadQuery(
                  catalogItemByIdQuery(line.catalogItemId)
                ),
              ]
            : []
        )
      ),
    ])
    const catalogItems = catalogItemRows.flat()
    if (
      !isVatPayer(legalEntity) &&
      keypadLines.some((line) => line.kind === "builtIn")
    ) {
      return ok([])
    }
    const asksForRates = asksForVatRates(legalEntity, settings)
    const lines: KeypadSaleLine[] = []
    for (const line of keypadLines) {
      if (line.kind === "builtIn") {
        lines.push({
          type: "manualAmount",
          item: createStandaloneItemSnapshot({
            catalogItemId: null,
            name: NonEmptyString255(line.name),
            description: null,
            currency,
            unitAmount: line.amount,
            taxRateId: line.taxRateId,
          }),
        })
        continue
      }
      const catalogItem = catalogItems.find(
        (item) => item.id === line.catalogItemId
      )
      if (
        catalogItem === undefined ||
        !isKeypadTileEligible(catalogItem, {
          asksForVatRates: asksForRates,
          currency,
        })
      ) {
        return err(
          createKeypadTileStaleError({ catalogItemId: line.catalogItemId })
        )
      }
      lines.push({
        type: "catalogItem",
        item: createCatalogItemSnapshot({
          ...catalogItem,
          unitAmount: line.amount,
        }),
      })
    }
    return ok(lines)
  }

export const createPayment =
  ({
    cashRegister,
    spark,
    iban,
    cardTerminalLinked = false,
    keypadLines = [],
    replaces,
    ...input
  }: InsertValues<typeof payment> & {
    readonly cashRegister?: Omit<InsertValues<typeof paymentCashRegister>, "id">
    readonly spark?: PaymentBtcInput
    readonly iban?: Omit<InsertValues<typeof paymentIban>, "id">
    /**
     * Whether the creating device can drive the card terminal, which is what
     * the payment screen it opens next shows the card tab by (payment/0017):
     * true in the native app where the terminal is linked, false in a
     * browser, the PWA and the CLI.
     */
    readonly cardTerminalLinked?: boolean
    /**
     * What a keypad sale sold, one line per tile (payment/0041). The lines
     * add up to the payment's goods; a payment of a bill takes none.
     */
    readonly keypadLines?: ReadonlyArray<KeypadLine>
    /**
     * The payment this one is charged instead of, canceled in the same batch,
     * and its frozen lines, which this one takes over, so both sold the same.
     * Only `changePaymentTip` passes it, which checks it may be called off.
     */
    readonly replaces?: {
      readonly paymentId: PaymentId
      readonly lines: ReadonlyArray<Omit<PaymentLineRow, "id" | "paymentId">>
    }
  }): Task<PaymentId, CreatePaymentError, PaymentNumberDeps & DateDep> =>
  async (run) => {
    assertHasSparkIdentifier(
      spark,
      "Spark payment requires lnInvoice or sparkInvoice."
    )

    // A new payment attempt requires the bill to still be `open` with goods
    // worth more than zero — judged from the bill's own lines, not from the
    // `amount` the caller chose — but does not check for an already-pending
    // payment on it: split payments mean more than one payment can
    // legitimately be in flight for the same bill at once.
    // Frozen for `snapshotBillLinesForPayment` below — captured from this
    // device's own local view, before the mutation batch, since it can't be
    // reliably reconstructed later from `billLine.createdAt` (see that
    // function's doc comment). Taken off the guard's own result rather than
    // reloaded after it: the guard derives the bill's status from exactly
    // this projection, so this both saves a second sequential round trip and
    // freezes the same read the guard just accepted.
    const billId = input.billId ?? null
    const paymentGoodsTotal = Integer(calculatePaymentBaseAmount(input))
    // A caller's bug, not a domain failure. One line per tile: two of the
    // same one and amount would share an item and a payment line, losing an
    // amount.
    if (
      keypadLines.length > 0 &&
      (keypadLines.reduce((sum, line) => sum + line.amount, 0) !==
        paymentGoodsTotal ||
        new Set(keypadLines.map(keypadTileKey)).size !== keypadLines.length)
    ) {
      throw new Error(
        "Keypad lines must be distinct tiles adding up to the payment's goods."
      )
    }
    const [openResult, methodsResult, keypadSaleResult] = await Promise.all([
      billId === null ? null : run(requireBillAcceptingPayment(billId)),
      run(
        loadPaymentMethodsOffered({
          cashRegister,
          spark,
          iban,
          currency: input.currency,
          cardTerminalLinked,
        })
      ),
      billId === null
        ? run(loadItemsOfKeypadSale({ currency: input.currency, keypadLines }))
        : ok([]),
    ])
    if (openResult !== null && !openResult.ok) return openResult
    if (!methodsResult.ok) return methodsResult
    if (!keypadSaleResult.ok) return keypadSaleResult
    const keypadSaleLines = keypadSaleResult.value
    const billLineSnapshot: ReadonlyArray<BillLineSummary> | null =
      openResult === null ? null : openResult.value.items

    // Then at least one of the methods the payment offers must collect its
    // goods once it rounds them (payment/0012): the payment's own amount
    // without its tip, which is what settling it in cash judges
    // (`isCashPayable`, payment/0017), and for a bill also the bill's lines
    // without its tip lines, so a tip line cannot lift goods that come to
    // nothing. This is the one place a payment row is written, so the rule
    // holds for every method and for the CLI; nothing after it judges the
    // bill again. See docs/bill-payment-states.md.
    const methods = methodsResult.value
    const goodsTotals =
      billLineSnapshot === null
        ? [paymentGoodsTotal]
        : [paymentGoodsTotal, deriveBillGoodsTotal(billLineSnapshot)]
    const unpayableGoodsTotal = goodsTotals.find(
      (goodsTotal) =>
        !isPayableThroughAnyMethod({
          goodsTotal,
          currency: input.currency,
          methods,
        })
    )
    if (unpayableGoodsTotal !== undefined) {
      return err(
        createNoPayableMethodError({
          goodsTotal: unpayableGoodsTotal,
          currency: input.currency,
          methods,
        })
      )
    }

    const id = createRowId<"Payment">()
    const { evoluOwner } = run.deps

    // The number is taken and the payment written under one lock
    // (payment/0039).
    await run.ok(
      withNextPaymentNumber(
        {
          id,
          date: dateToDateString(run.deps.date.now()),
          deviceId: input.deviceId ?? null,
        },
        (paymentNumber) =>
          runMutationWithCompletion((options) => {
            upsertPaymentNumberRows(run.deps.evolu, paymentNumber, {
              ...options,
              owner: evoluOwner,
            })

            if (cashRegister) {
              run.deps.evolu.upsert(
                "paymentCashRegister",
                removeUndefinedValues({
                  ...cashRegister,
                  id,
                }),
                { ...options, owner: evoluOwner }
              )
            }

            if (spark) {
              upsertPaymentSparkDetails(run.deps.evolu, id, spark, {
                ...options,
                owner: evoluOwner,
              })
            }

            if (iban) {
              run.deps.evolu.upsert(
                "paymentIban",
                removeUndefinedValues({
                  ...iban,
                  id,
                }),
                { ...options, owner: evoluOwner }
              )
            }

            if (replaces !== undefined) {
              insertPaymentLineRows(
                run.deps.evolu,
                replaces.lines.map((line) => ({ ...line, paymentId: id })),
                { ...options, owner: evoluOwner }
              )
              run.deps.evolu.update(
                "payment",
                {
                  id: replaces.paymentId,
                  canceledAt: TimestampMsSchema.decode(
                    run.deps.date.now().getTime()
                  ),
                  replacedByPaymentId: id,
                },
                { ...options, owner: evoluOwner }
              )
            } else if (billLineSnapshot !== null) {
              snapshotBillLinesForPayment(
                run.deps.evolu,
                id,
                billLineSnapshot,
                {
                  ...options,
                  owner: evoluOwner,
                }
              )
            }

            if (keypadSaleLines.length > 0) {
              for (const { item } of keypadSaleLines) {
                upsertItemSnapshot(run.deps.evolu, item, {
                  ...options,
                  owner: evoluOwner,
                })
              }
              insertPaymentLineRows(
                run.deps.evolu,
                keypadSaleLines.map(({ item, type }) => ({
                  paymentId: id,
                  billId: null,
                  catalogItemId: item.catalogItemId,
                  itemId: item.id,
                  type,
                  quantity: PositiveNumber(1),
                  totalAmount: item.unitAmount,
                  discountShare: null,
                })),
                { ...options, owner: evoluOwner }
              )
            }

            return run.deps.evolu.upsert(
              "payment",
              removeUndefinedValues({ ...input, id }),
              { ...options, owner: evoluOwner }
            )
          })
      )
    )

    return ok(id)
  }

/**
 * Changes a payment after it was created. Its bill is not among what it
 * changes: a payment joins a bill only through `createPayment`, which judges
 * the bill (`requireBillAcceptingPayment`, payment/0012) and freezes its
 * lines, and attaching one afterwards would skip both.
 */
export const updatePayment =
  ({
    cashRegister,
    spark,
    iban,
    ...input
  }: Pick<
    UpdateValues<typeof payment>,
    | "id"
    | "deviceId"
    | "tableId"
    | "amount"
    | "currency"
    | "tipAmount"
    | "canceledAt"
  > & {
    readonly cashRegister?: Omit<UpdateValues<typeof paymentCashRegister>, "id">
    readonly spark?: PaymentBtcUpdateInput
    readonly iban?: Omit<UpdateValues<typeof paymentIban>, "id">
  }): Task<PaymentId, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evoluOwner } = run.deps

    await runMutationWithCompletion((options) => {
      if (cashRegister) {
        run.deps.evolu.update(
          "paymentCashRegister",
          removeUndefinedValues({
            ...cashRegister,
            id: input.id,
          }),
          { ...options, owner: evoluOwner }
        )
      }

      if (spark) {
        run.deps.evolu.update(
          "paymentBtc",
          removeUndefinedValues({
            accountId: spark.accountId,
            amountSats: spark.amountSats,
            exchangeRate: spark.exchangeRate,
            exchangeRateSource: spark.exchangeRateSource,
            exchangeRateFetchedAt: spark.exchangeRateFetchedAt,
            id: input.id,
          }),
          { ...options, owner: evoluOwner }
        )
        if (spark.lightning) {
          run.deps.evolu.update(
            "paymentBtcLightning",
            removeUndefinedValues({
              ...spark.lightning,
              id: input.id,
            }),
            { ...options, owner: evoluOwner }
          )
        }
        if (spark.sparkInvoice) {
          run.deps.evolu.update(
            "paymentBtcSpark",
            removeUndefinedValues({
              ...spark.sparkInvoice,
              id: input.id,
            }),
            { ...options, owner: evoluOwner }
          )
        }
      }

      if (iban) {
        run.deps.evolu.update(
          "paymentIban",
          removeUndefinedValues({
            ...iban,
            id: input.id,
          }),
          { ...options, owner: evoluOwner }
        )
      }

      return run.deps.evolu.update("payment", removeUndefinedValues(input), {
        ...options,
        owner: evoluOwner,
      })
    })

    return ok(input.id)
  }

export const deletePayment =
  (paymentId: PaymentId): Task<PaymentId, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evoluOwner } = run.deps

    await runMutationWithCompletion((options) =>
      run.deps.evolu.update(
        "payment",
        {
          id: paymentId,
          isDeleted: sqliteTrue,
        },
        { ...options, owner: evoluOwner }
      )
    )

    return ok(paymentId)
  }

interface MarkPaymentPaidInput {
  readonly paymentId: PaymentId
  readonly accountId: AccountId
  readonly deviceId?: DeviceId | null
  readonly occurredAt?: TimestampMs
  readonly note?: NonEmptyString | null
}

/** What {@link markPaymentPaid} and {@link markPaymentCharged} record. */
interface RecordPaymentPaidInput extends MarkPaymentPaidInput {
  readonly accountKind: PaymentAccountKind
  readonly source: SyncSource
  readonly receivedCashAmount?: NonNegativeInteger
  /**
   * What the account actually received, when it is not the payment's own
   * `amount`: a card terminal reports what it charged, tip added on the
   * terminal included (qerko/0002). The excess then reads as an overpayment
   * through the ordinary coverage rule.
   */
  readonly chargedAmount?: NonNegativeInteger
  /**
   * The tip charged on top of the payment's goods, when it takes the place of
   * the payment's own `tipAmount` (payment/0018): a Qerko payment whose
   * customer tipped in Qerko (qerko/0015), or a transfer staff confirm by hand
   * (payment/0050). Different from `tipAmount`, it
   * rewrites the payment to that tip and its amount to the goods plus that
   * tip, in the batch that records the money, and the bill's closing is
   * judged on the payment as rewritten. The goods never change. Staff's is
   * written even when equal: another device may have confirmed another
   * amount this one has not seen.
   */
  readonly chargedTipAmount?: NonNegativeInteger
}

/**
 * Records that money for a payment arrived on one of the business's own
 * accounts, as an `accountTransaction` claimed against that payment, once
 * the account has been checked: it must still be turned on, in the
 * payment's currency. Money an outside system has already taken is recorded
 * by {@link markPaymentCharged} instead, whatever became of its account.
 *
 * `source` says who confirmed it (payment/0010): `manual` when staff did —
 * cash taken, a transfer checked by hand — and `auto` when the app's own
 * logic did on an outside system's answer — a card terminal that approved,
 * Qerko saying paid. The ids stay content-derived either way, so the same
 * confirmation recorded twice is one transaction and one claim.
 *
 * The account kind is the only thing that varies: which query finds it, which
 * not-found error it reports, and the prefix of the transaction's id. That id
 * is content-derived so a retried confirmation re-uses the row instead of
 * recording the money twice; `deriveManualPaymentAccountTransactionId` owns
 * the prefixes.
 */
export const markPaymentPaid =
  <TRow extends { readonly currency: FiatCurrency }, TNotFoundError>({
    accountQuery,
    notFoundError,
    ...input
  }: RecordPaymentPaidInput & {
    readonly accountQuery: (accountId: AccountId) => Query<EvoluSchema, TRow>
    readonly notFoundError: TNotFoundError
  }): Task<
    PaymentId,
    PaymentNotFoundError | TNotFoundError | AccountCurrencyMismatchError,
    EvoluDep & EvoluOwnerDep & DateDep
  > =>
  async (run) => {
    const paymentResult = await run(loadPayment(input.paymentId))
    if (!paymentResult.ok) return paymentResult

    const payment = paymentResult.value
    const accountResult = loadAccountWithCurrencyCheck({
      rows: await run.deps.evolu.loadQuery(accountQuery(input.accountId)),
      notFoundError,
      accountKind: input.accountKind,
      accountId: input.accountId,
      expectedCurrency: payment.currency,
    })
    if (!accountResult.ok) return accountResult

    return await run(writePaymentPaid({ ...input, payment }))
  }

/**
 * Records money an outside system has already taken for a payment — a card
 * terminal that approved, Qerko saying paid — on the account the attempt
 * was made with, as
 * {@link markPaymentPaid} does but without checking that account first
 * (payment/0022). The money was taken in the payment's currency whatever
 * became of the account since: turned off, or switched to another currency,
 * it must not leave money taken unrecorded, nor its attempt open.
 */
export const markPaymentCharged =
  (
    input: RecordPaymentPaidInput
  ): Task<
    PaymentId,
    PaymentNotFoundError,
    EvoluDep & EvoluOwnerDep & DateDep
  > =>
  async (run) => {
    const paymentResult = await run(loadPayment(input.paymentId))
    if (!paymentResult.ok) return paymentResult
    return await run(
      writePaymentPaid({ ...input, payment: paymentResult.value })
    )
  }

/** The writes of {@link markPaymentPaid} and {@link markPaymentCharged}, in one batch. */
const writePaymentPaid =
  ({
    payment,
    accountKind,
    receivedCashAmount,
    chargedAmount,
    chargedTipAmount,
    paymentId,
    accountId,
    deviceId,
    occurredAt,
    note,
    source,
  }: RecordPaymentPaidInput & {
    readonly payment: PaymentRow
  }): Task<PaymentId, never, EvoluDep & EvoluOwnerDep & DateDep> =>
  async (run) => {
    const rewritesPayment =
      chargedTipAmount !== undefined &&
      (source === "manual" || chargedTipAmount !== payment.tipAmount)
    // The payment as this batch leaves it: its own tip replaced by the one
    // charged, the goods kept (payment/0018).
    const revision = rewritesPayment
      ? {
          amount: NonNegativeInteger(
            calculatePaymentBaseAmount(payment) + chargedTipAmount
          ),
          tipAmount: chargedTipAmount,
        }
      : null

    const transactionKey = { accountKind, paymentId, accountId }
    const ownTransactionId =
      deriveManualPaymentAccountTransactionId(transactionKey)
    // A card that turns out charged after its payment was corrected to cash
    // is more money, not the cash's row again (payment/0044). A transfer is
    // only confirmed by hand here: the bank's is recorded under its own id.
    const [ownTransaction] = await run.deps.evolu.loadQuery(
      accountTransactionAmountByIdQuery(ownTransactionId)
    )
    const correctedToCash =
      ownTransaction !== undefined && ownTransaction.kind !== accountKind
    // Staff confirming the same money again, on a screen the correction has
    // not reached, bring none: only the terminal or the bank vouches for it.
    if (correctedToCash && source === "manual") return ok(paymentId)
    const accountTransactionId = correctedToCash
      ? deriveManualPaymentAccountTransactionId({
          ...transactionKey,
          afterCashCorrection: true,
        })
      : ownTransactionId

    // Computed up front rather than written through `createAccountTransaction`
    // and `claimManualReconciliation` as two separate mutation batches: the
    // account transaction's id is content-derived (no write needed to learn
    // it), and `loadBillClosedAtForPayment` reads only already-committed data
    // plus this not-yet-written claim's own values — so both writes can join
    // one batch below instead of leaving a window where the money moved but
    // nothing claims it (a crash or failed second batch used to strand it
    // there permanently).
    const accountTransaction = computeAccountTransactionRows(
      {
        id: accountTransactionId,
        accountId,
        // The money landed on an account of this kind, and nothing else
        // records the movement: there is no bank statement row behind a
        // hand-confirmed transfer, so no `iban` detail implies the kind.
        kind: accountKind,
        amount: chargedAmount ?? revision?.amount ?? payment.amount,
        currency: payment.currency,
        occurredAt:
          occurredAt ?? TimestampMsSchema.decode(run.deps.date.now().getTime()),
        note: note ?? null,
        internalTransferGroupId: null,
        source: { deviceId: deviceId ?? null, source },
      },
      run.deps.date.now()
    )
    const claim = {
      id: deriveManualReconciliationClaimId(paymentId, accountTransaction.id),
      deviceId: deviceId ?? null,
      paymentId,
      accountTransactionId: accountTransaction.id,
      source,
      claimedAt: TimestampMsSchema.decode(run.deps.date.now().getTime()),
    }
    const billClosing = await run.ok(
      loadBillClosedAtForPayment(
        paymentId,
        {
          id: accountTransaction.id,
          kind: accountTransaction.kind,
          amount: accountTransaction.input.amount,
          currency: accountTransaction.input.currency,
        },
        revision ?? undefined
      )
    )

    const { evoluOwner } = run.deps
    await runMutationWithCompletion((options) => {
      if (revision !== null) {
        run.deps.evolu.update(
          "payment",
          { id: paymentId, ...revision },
          { ...options, owner: evoluOwner }
        )
      }
      upsertAccountTransactionRows(run.deps.evolu, accountTransaction, {
        ...options,
        owner: evoluOwner,
      })
      upsertReconciliationClaimRows(run.deps.evolu, claim, billClosing, {
        ...options,
        owner: evoluOwner,
      })
      if (receivedCashAmount !== undefined) {
        run.deps.evolu.upsert(
          "paymentCashRegister",
          { id: paymentId, accountId, receivedAmount: receivedCashAmount },
          { ...options, owner: evoluOwner }
        )
      }
    })

    return ok(paymentId)
  }

/**
 * The guard in front of staff confirming money by hand (payment/0004): a
 * payment they canceled is not one they can then mark paid. Only the manual
 * cash, IBAN and card confirmations use it — the automatic matcher and a
 * card terminal's result record money that really arrived, canceled or not.
 */
const loadUncanceledPayment =
  (
    paymentId: PaymentId
  ): Task<PaymentRow, PaymentNotFoundError | PaymentCanceledError, EvoluDep> =>
  async (run) => {
    const paymentResult = await run(loadPayment(paymentId))
    if (!paymentResult.ok) return paymentResult
    if (paymentResult.value.canceledAt !== null) {
      return err(createPaymentCanceledError({ id: paymentId }))
    }
    return paymentResult
  }

/**
 * Staff confirming by hand that the payment was paid in cash; a canceled
 * payment is refused (`loadUncanceledPayment`). So is a payment cash cannot
 * take — goods, its amount without the tip, that round to nothing in cash
 * (`isCashPayable`, payment/0012), a CZK payment of 0.01–0.49 — with
 * `CashAmountRoundsToZero`: such a payment was created because another
 * method could take it, and the payment screen offers no cash for it; this
 * holds the rule for the CLI, an older app and the test bridges too.
 * `receivedAmount`, when given, must cover the charge rounded to what cash
 * can hand over (payment/0002).
 */
export const markPaymentPaidCash =
  ({
    receivedAmount,
    ...input
  }: MarkPaymentPaidInput & {
    readonly receivedAmount?: NonNegativeInteger
  }): Task<
    PaymentId,
    MarkPaymentPaidCashError,
    EvoluDep & EvoluOwnerDep & DateDep
  > =>
  async (run) => {
    const paymentResult = await run(loadUncanceledPayment(input.paymentId))
    if (!paymentResult.ok) return paymentResult
    // Goods cash rounds to nothing cannot be paid in cash (payment/0012):
    // the payment screen offers no cash for them, and this refuses every
    // other caller — the CLI, an older app, a test bridge — the same.
    const { amount, tipAmount, currency } = paymentResult.value
    if (!isCashPayable({ amount, tipAmount, currency })) {
      return err(
        createCashAmountRoundsToZeroError({
          id: input.paymentId,
          amount,
          tipAmount,
          currency,
        })
      )
    }

    if (receivedAmount !== undefined) {
      const leastReceivedAmount = roundCashAmount(paymentResult.value)
      if (receivedAmount < leastReceivedAmount) {
        return err(
          createCashReceivedBelowChargeError({
            receivedAmount,
            leastReceivedAmount,
          })
        )
      }
    }

    return await run(
      markPaymentPaid({
        ...input,
        accountKind: "cashRegister",
        source: "manual",
        accountQuery: cashRegisterAccountByIdQuery,
        notFoundError: createCashRegisterAccountNotFoundError({
          id: input.accountId,
        }),
        receivedCashAmount: receivedAmount,
      })
    )
  }

/**
 * Manual counterpart to the Fio-plugin auto-settlement: staff confirming
 * they've checked their bank and the transfer for this payment arrived,
 * since the auto-detection sync job only runs in the native app.
 * `receivedAmount`, when given, must cover the charge; what it brings above
 * the goods becomes the payment's tip (payment/0050).
 */
export const markPaymentPaidIban =
  ({
    receivedAmount,
    ...input
  }: MarkPaymentPaidInput & {
    readonly receivedAmount?: NonNegativeInteger
  }): Task<
    PaymentId,
    MarkPaymentPaidIbanError,
    EvoluDep & EvoluOwnerDep & DateDep
  > =>
  async (run) => {
    const paymentResult = await run(loadUncanceledPayment(input.paymentId))
    if (!paymentResult.ok) return paymentResult

    const { amount } = paymentResult.value
    if (receivedAmount !== undefined && receivedAmount < amount) {
      return err(
        createTransferReceivedBelowChargeError({
          receivedAmount,
          leastReceivedAmount: amount,
        })
      )
    }

    // The sync may claim the payment while staff are confirming it, or a
    // larger transfer be paired by hand: that is the transfer they mean, and
    // it is counted already (payment/0047).
    const claims = await run.deps.evolu.loadQuery(
      paymentReconciliationsQuery(input.paymentId)
    )
    if (
      claims.some(
        (claim) =>
          claim.bankReference !== null &&
          claim.accountId === input.accountId &&
          (claim.transactionAmount === amount ||
            claim.transactionAmount === receivedAmount)
      )
    )
      return ok(input.paymentId)

    return await run(
      markPaymentPaid({
        ...input,
        accountKind: "iban",
        source: "manual",
        accountQuery: ibanAccountByIdQuery,
        notFoundError: createIbanAccountNotFoundError({ id: input.accountId }),
        chargedTipAmount: calculateTransferTipAmount({
          ...paymentResult.value,
          receivedAmount: receivedAmount ?? amount,
        }),
      })
    )
  }

/**
 * Staff confirming by hand that the card was charged, when SwitchioPay
 * failed, is missing or the card went through another terminal
 * (payment/0035). Only a card account that allows it
 * (`accountCardSwitchio.manualConfirm`) takes it, which holds the rule for
 * the CLI, an older app and the test bridges too; a canceled payment is
 * refused (`loadUncanceledPayment`).
 *
 * The account transaction's id is the one a terminal approval of the same
 * payment derives, so an approval that arrives after it records the money
 * once. The attempt's `unresolvedTransactionId` is left as it is: a paid
 * payment needs no retry confirmation, and a late result clears it itself.
 */
export const markPaymentPaidCard =
  (
    input: MarkPaymentPaidInput
  ): Task<
    PaymentId,
    MarkPaymentPaidCardError,
    EvoluDep & EvoluOwnerDep & DateDep
  > =>
  async (run) => {
    const paymentResult = await run(loadUncanceledPayment(input.paymentId))
    if (!paymentResult.ok) return paymentResult

    // A missing account falls through to `markPaymentPaid`'s not-found.
    const [account] = await run.deps.evolu.loadQuery(
      cardSwitchioAccountByIdQuery(input.accountId)
    )
    if (account !== undefined && account.manualConfirm !== sqliteTrue) {
      return err(createCardManualConfirmDisabledError({ id: input.accountId }))
    }

    return await run(
      markPaymentPaid({
        ...input,
        accountKind: "cardSwitchio",
        source: "manual",
        accountQuery: cardSwitchioAccountByIdQuery,
        notFoundError: createCardSwitchioAccountNotFoundError({
          id: input.accountId,
        }),
      })
    )
  }

/**
 * Staff correcting a card or a bank transfer they confirmed by hand to cash,
 * because the customer paid in cash (payment/0044, payment/0046). It moves no
 * money: the claimed transaction is moved to the cash register under its own
 * id, so the payment's document and its EET sale keep naming it, and the
 * claim keeps its moment and its device. There is no way back.
 */
export const correctPaymentToCash =
  ({
    paymentId,
    deviceId,
  }: {
    readonly paymentId: PaymentId
    readonly deviceId: DeviceId | null
  }): Task<
    PaymentId,
    CorrectPaymentToCashError,
    EvoluDep & EvoluOwnerDep & DateDep
  > =>
  async (run) => {
    const { evolu, evoluOwner } = run.deps
    const paymentResult = await run(loadPayment(paymentId))
    if (!paymentResult.ok) return paymentResult
    const payment = paymentResult.value

    const accountId = createCashRegisterAccountId(payment.currency)
    const [reconciliations, [card], refunds, cashAccounts] = await Promise.all([
      evolu.loadQuery(paymentReconciliationsQuery(paymentId)),
      evolu.loadQuery(paymentCardSwitchioByIdQuery(paymentId)),
      evolu.loadQuery(refundsByPaymentIdQuery(paymentId)),
      evolu.loadQuery(cashRegisterAccountByIdQuery(accountId)),
    ])
    const correction = cashCorrectionOf({
      payment,
      reconciliations,
      card,
      refundCount: refunds.length,
    })
    if (correction === null) {
      return err(createPaymentNotCorrectableToCashError({ id: paymentId }))
    }
    if (cashAccounts.length === 0) {
      return err(createCashRegisterAccountNotFoundError({ id: accountId }))
    }

    const correctedAt = TimestampMs(run.deps.date.now().getTime())
    await runMutationWithCompletion((completion) => {
      const options = { ...completion, owner: evoluOwner }
      moveAccountTransactionToCashRegister(
        evolu,
        { id: correction.accountTransactionId, accountId },
        options
      )
      markClaimCorrectedToCash(
        evolu,
        {
          id: correction.claimId,
          fromKind: correction.fromKind,
          correctedAt,
          deviceId,
        },
        options
      )
    })

    return ok(paymentId)
  }

type RecordSwitchioApprovalError = PaymentNotFoundError

/**
 * Records what the SwitchioPay terminal answered for one attempt — shared by
 * `payPaymentWithSwitchioCard` and `settleRestoredSwitchioCardPayment`, since
 * a result that only arrives after Android restarted the app means exactly
 * the same thing.
 *
 * A definite failure clears the attempt's `unresolvedTransactionId`; an
 * unreadable result leaves it set, because the card may have been charged.
 * An approval is recorded by {@link recordSwitchioApproval}. See
 * docs/bill-payment-states.md.
 */
const recordSwitchioTerminalOutcome =
  ({
    paymentId,
    accountId,
    deviceId,
    transactionId,
    terminalResult,
  }: {
    readonly paymentId: PaymentId
    readonly accountId: AccountId
    readonly deviceId?: DeviceId | null
    readonly transactionId: NonEmptyString255
    readonly terminalResult: Result<
      SwitchioCardPaymentResult,
      SwitchioPaymentError
    >
  }): Task<
    PaymentId,
    RecordSwitchioApprovalError | SwitchioPaymentError,
    EvoluDep & EvoluOwnerDep & DateDep
  > =>
  async (run) => {
    const { evoluOwner } = run.deps

    if (!terminalResult.ok) {
      run.deps.console.warn("[payment] Switchio card payment failed", {
        paymentId,
        transactionId,
        error: terminalResult.error,
      })

      if (terminalResult.error.type !== "SwitchioResultUnreadable") {
        // Only this attempt's own marker is cleared: a late result for an
        // older attempt must not resolve a newer one that is still unknown.
        const [cardRow] = await run.deps.evolu.loadQuery(
          paymentCardSwitchioByIdQuery(paymentId)
        )
        if (cardRow?.unresolvedTransactionId === transactionId) {
          await runMutationWithCompletion((options) =>
            run.deps.evolu.update(
              "paymentCardSwitchio",
              { id: paymentId, unresolvedTransactionId: null },
              { ...options, owner: evoluOwner }
            )
          )
        }
      }

      return terminalResult
    }

    return await run(
      recordSwitchioApproval({
        paymentId,
        accountId,
        deviceId,
        transactionId,
        result: terminalResult.value,
      })
    )
  }

/**
 * Records a payment the SwitchioPay terminal approved, however the approval
 * reached this device: the launch's promise, a result restored after Android
 * restarted the app, or the terminal's answer when asked about the attempt
 * (payment/0019). All mean the same, so all are recorded alike.
 *
 * This mirrors `markPaymentPaidCash`: one account transaction keyed on
 * payment + account (so a repeated result settles once, not twice) and one
 * reconciliation claim, which is what makes `derivePaymentStatus` report the
 * payment as paid.
 */
const recordSwitchioApproval =
  ({
    paymentId,
    accountId,
    deviceId,
    transactionId,
    result,
  }: {
    readonly paymentId: PaymentId
    readonly accountId: AccountId
    readonly deviceId?: DeviceId | null
    readonly transactionId: NonEmptyString255
    readonly result: SwitchioCardPaymentResult
  }): Task<
    PaymentId,
    RecordSwitchioApprovalError,
    EvoluDep & EvoluOwnerDep & DateDep
  > =>
  async (run) => {
    const { evoluOwner } = run.deps

    // Transaction and claim land in one batch through `markPaymentPaid`, and
    // before the terminal's trace fields on purpose: the claim is what makes
    // the payment read as paid, so if the app dies mid-way the worst outcome
    // is a paid payment with a thinner audit trail rather than a charged card
    // that still shows as unpaid. `occurredAt` defaults to now — the card was
    // approved just now, not when the intent was launched. No payment-status
    // guard here: the card has been charged, so the money is recorded even
    // on a payment that got canceled meanwhile.
    // Charged on the account the attempt was made with, whatever became of
    // it since (payment/0022).
    const settleResult = await run(
      markPaymentCharged({
        paymentId,
        accountId,
        deviceId,
        accountKind: "cardSwitchio",
        // The terminal approved the card, not staff (payment/0010).
        source: "auto",
      })
    )
    if (!settleResult.ok) return settleResult

    const [cardRow] = await run.deps.evolu.loadQuery(
      paymentCardSwitchioByIdQuery(paymentId)
    )
    // The same result recorded again — through its promise, then restored —
    // keeps the moment it was first recorded.
    const approvedAt =
      cardRow?.transactionId === transactionId && cardRow.approvedAt !== null
        ? cardRow.approvedAt
        : TimestampMs(run.deps.date.now().getTime())
    await runMutationWithCompletion((options) =>
      run.deps.evolu.update(
        "paymentCardSwitchio",
        {
          id: paymentId,
          transactionId,
          unresolvedTransactionId: null,
          responseCode: optionalNonEmptyString255(result.responseCode),
          authCode: optionalNonEmptyString255(result.authCode),
          sequenceNumber: optionalNonEmptyString255(result.sequenceNumber),
          maskedPan: optionalNonEmptyString255(result.maskedPan),
          cardLabel: optionalNonEmptyString255(result.cardLabel),
          terminalId: optionalNonEmptyString255(result.terminalId),
          terminalDateTime: optionalNonEmptyString255(result.terminalDateTime),
          refundId: optionalNonEmptyString255(result.refundId),
          deviceId: deviceId ?? null,
          approvedAt,
        },
        { ...options, owner: evoluOwner }
      )
    )

    return settleResult
  }

/**
 * Takes a card payment on the SwitchioPay terminal and settles it.
 *
 * Refuses before the terminal is asked when the payment can no longer take
 * money: another method on the same payment may already have settled it, and
 * the payment-wait screen's own `isPaid` check trails behind the database.
 *
 * The ECR request id is persisted *before* control leaves for SwitchioPay,
 * both as `transactionId` and as `unresolvedTransactionId`: Android may kill
 * this WebView while the terminal app is in the foreground, and with the id
 * stored the result can still be matched (`settleRestoredSwitchioCardPayment`)
 * or, failing that, asked of the terminal (`resolveSwitchioCardPayment`,
 * payment/0019) by the device written with it, the one whose SwitchioPay the
 * attempt went to. While the previous attempt is unresolved, another one
 * needs `retryUnresolved` — the caller's confirmation that staff has checked
 * SwitchioPay.
 *
 * A launch SwitchioPay refused (`SwitchioLaunchRefused`, payment/0020:
 * another launch is waiting on it, or a result nobody settled yet is stored)
 * never reached the terminal, and neither did one it was unavailable for
 * (`SwitchioUnavailable`: not installed, or a launch that threw before it
 * started, payment/0021). Neither is an unknown outcome: the row is put back
 * as it was before this attempt, the previous attempt's marker and request
 * id included, which a stored result of that attempt is matched by.
 */
export const payPaymentWithSwitchioCard =
  ({
    paymentId,
    accountId,
    deviceId,
    retryUnresolved = false,
  }: {
    readonly paymentId: PaymentId
    readonly accountId: AccountId
    readonly deviceId?: DeviceId | null
    readonly retryUnresolved?: boolean
  }): Task<
    PaymentId,
    PayPaymentWithSwitchioCardError,
    EvoluDep & EvoluOwnerDep & DateDep & SwitchioTerminalDep
  > =>
  async (run) => {
    const { evoluOwner } = run.deps
    const paymentResult = await run(loadPayment(paymentId))
    if (!paymentResult.ok) return paymentResult

    const payment = paymentResult.value
    const accountResult = loadAccountWithCurrencyCheck({
      rows: await run.deps.evolu.loadQuery(
        cardSwitchioAccountByIdQuery(accountId)
      ),
      notFoundError: createCardSwitchioAccountNotFoundError({
        id: accountId,
      }),
      accountKind: "cardSwitchio",
      accountId,
      expectedCurrency: payment.currency,
    })
    if (!accountResult.ok) return accountResult

    const payable = await run(requirePayablePayment(payment))
    if (!payable.ok) return payable

    const [cardRows, paymentNumbers] = await Promise.all([
      run.deps.evolu.loadQuery(paymentCardSwitchioByIdQuery(paymentId)),
      run.deps.evolu.loadQuery(paymentNumberByPaymentIdQuery(paymentId)),
    ])

    const previous = cardRows[0]
    const unresolvedTransactionId = previous?.unresolvedTransactionId
    if (
      unresolvedTransactionId !== null &&
      unresolvedTransactionId !== undefined &&
      !retryUnresolved
    ) {
      return err(
        createSwitchioAttemptUnresolvedError({
          id: paymentId,
          transactionId: unresolvedTransactionId,
        })
      )
    }

    const paymentNumber = paymentNumbers[0]
    const transactionId = NonEmptyString255(
      `${paymentId}-${run.deps.date.now().getTime()}`
    )

    await runMutationWithCompletion((options) =>
      run.deps.evolu.upsert(
        "paymentCardSwitchio",
        {
          id: paymentId,
          accountId,
          transactionId,
          unresolvedTransactionId: transactionId,
          deviceId: deviceId ?? null,
        },
        { ...options, owner: evoluOwner }
      )
    )

    const terminalResult = await run.deps.switchioTerminal.pay(
      removeUndefinedValues({
        transactionId,
        // ECR takes the amount *without* the tip and adds `tipAmount` to it
        // itself — its result documents `amount` as the total including the
        // tip, while the request's does not. Passing the stored
        // tip-inclusive total here charged the tip twice.
        amount: calculatePaymentBaseAmount(payment),
        tipAmount: payment.tipAmount,
        currencyCode: currencyNumericCodes[payment.currency],
        invoiceNumber:
          paymentNumber === undefined
            ? undefined
            : createVariableSymbolFromSerialNumber(paymentNumber.serialNumber),
      })
    )

    if (
      !terminalResult.ok &&
      (terminalResult.error.type === "SwitchioLaunchRefused" ||
        terminalResult.error.type === "SwitchioUnavailable")
    ) {
      run.deps.console.warn("[payment] SwitchioPay was not reached", {
        paymentId,
        transactionId,
        error: terminalResult.error,
      })
      // Only while the row still holds this attempt: a result of the
      // previous one settled meanwhile has written the row itself.
      const [cardRow] = await run.deps.evolu.loadQuery(
        paymentCardSwitchioByIdQuery(paymentId)
      )
      if (cardRow?.unresolvedTransactionId === transactionId) {
        await runMutationWithCompletion((options) =>
          run.deps.evolu.update(
            "paymentCardSwitchio",
            {
              id: paymentId,
              transactionId: previous?.transactionId ?? null,
              unresolvedTransactionId:
                previous?.unresolvedTransactionId ?? null,
              deviceId: previous?.deviceId ?? null,
            },
            { ...options, owner: evoluOwner }
          )
        )
      }
      return terminalResult
    }

    return run(
      recordSwitchioTerminalOutcome({
        paymentId,
        accountId,
        deviceId,
        transactionId,
        terminalResult,
      })
    )
  }

/**
 * Pays a payment's Lightning invoice from the Bolt Card whose `lnurlw://`
 * link was read over NFC. Writes nothing: `ok` only means the card's service
 * accepted the invoice, and the payment reads as paid once the Spark sync
 * sees the invoice settle — exactly as when a wallet scans the QR. Retrying
 * cannot charge twice, since a Lightning invoice can only be paid once.
 */
export const payPaymentWithBoltCard =
  ({
    paymentId,
    uri,
    method = "spark",
  }: {
    readonly paymentId: PaymentId
    readonly uri: string
    /**
     * Whose invoice the card pays: the tab it was tapped on. The other
     * method's invoice stands in when this one has none.
     */
    readonly method?: "spark" | "lightningAddress"
  }): Task<void, PayPaymentWithBoltCardError, EvoluDep & DateDep & FetchDep> =>
  async (run) => {
    const paymentResult = await run(loadPayment(paymentId))
    if (!paymentResult.ok) return paymentResult

    const payment = paymentResult.value
    const payable = await run(requirePayablePayment(payment))
    if (!payable.ok) return payable

    const [[spark], [lightningAddress]] = await Promise.all([
      run.deps.evolu.loadQuery(paymentSparkDetailsByIdQuery(paymentId)),
      run.deps.evolu.loadQuery(paymentLightningAddressByIdQuery(paymentId)),
    ])
    const sparkInvoice =
      spark?.lnInvoice === null || spark?.lnInvoice === undefined
        ? null
        : { invoice: spark.lnInvoice, amountSats: spark.amountSats }
    const lightningAddressInvoice =
      lightningAddress === undefined
        ? null
        : {
            invoice: lightningAddress.lnInvoice,
            amountSats: lightningAddress.amountSats,
          }
    const invoice =
      method === "lightningAddress"
        ? (lightningAddressInvoice ?? sparkInvoice)
        : (sparkInvoice ?? lightningAddressInvoice)
    if (invoice === null) {
      return err(createPaymentLightningInvoiceNotFoundError({ id: paymentId }))
    }

    return run(redeemLnurlWithdraw({ uri, ...invoice }))
  }

/**
 * Settles a SwitchioPay result that Capacitor delivered as an
 * `appRestoredResult` event: Android killed the app while the terminal was
 * in the foreground, so the promise `payPaymentWithSwitchioCard` awaited is
 * gone. The echoed request id finds the payment the attempt was made for.
 */
export const settleRestoredSwitchioCardPayment =
  ({
    restored,
    deviceId,
  }: {
    readonly restored: SwitchioNativePayResult
    readonly deviceId?: DeviceId | null
  }): Task<
    PaymentId,
    SettleRestoredSwitchioCardPaymentError,
    EvoluDep & EvoluOwnerDep & DateDep
  > =>
  async (run) => {
    const transactionId = optionalNonEmptyString255(restored.transactionId)
    const [cardRow] =
      transactionId === null
        ? []
        : await run.deps.evolu.loadQuery(
            paymentCardSwitchioByTransactionIdQuery(transactionId)
          )
    if (transactionId === null || cardRow === undefined) {
      return err(
        createSwitchioRestoredResultUnmatchedError({
          transactionId: restored.transactionId,
        })
      )
    }

    return run(
      recordSwitchioTerminalOutcome({
        paymentId: cardRow.id,
        accountId: cardRow.accountId,
        deviceId,
        transactionId,
        terminalResult: interpretSwitchioPaymentResult(restored),
      })
    )
  }

/** Where a card payment stands after its terminal was asked about it. */
export type SwitchioCardPaymentResolution =
  /** The terminal approved the attempt, and the payment is recorded as paid. */
  | { readonly status: "paid" }
  /** The terminal said nothing that settles it: the outcome stays unknown. */
  | { readonly status: "unresolved" }
  /** The payment has no attempt whose outcome is unknown. */
  | { readonly status: "idle" }

/**
 * Asks the SwitchioPay terminal of this device what became of a card
 * payment's attempt whose result was lost or unreadable (`get_transaction`,
 * payment/0019), and records it as paid when the terminal says it was
 * approved — exactly as the approval itself would have been, so asking
 * again, or a restored result arriving too, records it once.
 *
 * Nothing else the terminal says is read as "not charged": the attempt stays
 * unknown and another one still needs staff's confirmation. Only the device
 * the attempt went to is asked, since no other terminal saw it; an attempt
 * written before the device was kept with it is asked anywhere, which at
 * worst learns nothing.
 */
export const resolveSwitchioCardPayment =
  ({
    paymentId,
    deviceId,
  }: {
    readonly paymentId: PaymentId
    /** This device: the one whose SwitchioPay will answer. */
    readonly deviceId: DeviceId
  }): Task<
    SwitchioCardPaymentResolution,
    ResolveSwitchioCardPaymentError,
    EvoluDep & EvoluOwnerDep & DateDep & SwitchioPaymentLookupDep
  > =>
  async (run) => {
    const [cardRow] = await run.deps.evolu.loadQuery(
      paymentCardSwitchioByIdQuery(paymentId)
    )
    const transactionId = cardRow?.unresolvedTransactionId ?? null
    if (cardRow === undefined || transactionId === null) {
      return ok({ status: "idle" })
    }
    if (cardRow.deviceId !== null && cardRow.deviceId !== deviceId) {
      return err(
        createSwitchioAttemptOtherDeviceError({ id: paymentId, transactionId })
      )
    }

    const answer = await run.deps.switchioPaymentLookup.lookup(transactionId)
    if (answer.type !== "approved") {
      run.deps.console.info("[payment] SwitchioPay did not settle an attempt", {
        paymentId,
        transactionId,
      })
      return ok({ status: "unresolved" })
    }

    const recorded = await run(
      recordSwitchioApproval({
        paymentId,
        accountId: cardRow.accountId,
        deviceId,
        transactionId,
        result: answer.result,
      })
    )
    if (!recorded.ok) return recorded
    return ok({ status: "paid" })
  }

/**
 * Cancels a payment that has taken no money.
 *
 * A payment whose card attempt — SwitchioPay's or Qerko's terminal — has an
 * unknown outcome may have charged the card (payment/0006). Canceling it
 * and charging a new payment would skip the confirmation a retry on the
 * same payment asks for, so it is refused with `PaymentAttemptUnresolved`
 * unless the caller passes `confirmUnresolved`: staff's confirmation that
 * they checked the terminal (payment/0025). A result that arrives after
 * the cancel still records the money (payment/0004).
 */
export const cancelPayment =
  (
    paymentId: PaymentId,
    { confirmUnresolved = false }: { readonly confirmUnresolved?: boolean } = {}
  ): Task<
    PaymentId,
    PaymentAlreadyPaidError | PaymentAttemptUnresolvedError,
    EvoluDep & EvoluOwnerDep & DateDep
  > =>
  async (run) => {
    // A payment that already has an active claim (money arrived) cannot be
    // canceled — mirrors the bill-side guard that a paid bill cannot be
    // canceled. A concurrent multi-device merge can still race past this on
    // a single device's check; that residual case is resolved by
    // `derivePaymentStatus`'s precedence, not by this guard. See
    // docs/bill-payment-states.md.
    if (await run.ok(loadPaymentHasActiveClaim(paymentId))) {
      return err(createPaymentAlreadyPaidError({ id: paymentId }))
    }

    if (!confirmUnresolved) {
      const [[card], [qerko]] = await Promise.all([
        run.deps.evolu.loadQuery(paymentCardSwitchioByIdQuery(paymentId)),
        run.deps.evolu.loadQuery(paymentQerkoTerminalByIdQuery(paymentId)),
      ])
      const transactionId =
        card?.unresolvedTransactionId ?? qerko?.unresolvedTransactionId ?? null
      if (transactionId !== null) {
        return err(
          createPaymentAttemptUnresolvedError({ id: paymentId, transactionId })
        )
      }
    }

    const { evoluOwner } = run.deps

    await runMutationWithCompletion((options) =>
      run.deps.evolu.update(
        "payment",
        {
          id: paymentId,
          canceledAt: TimestampMsSchema.decode(run.deps.date.now().getTime()),
        },
        { ...options, owner: evoluOwner }
      )
    )

    return ok(paymentId)
  }

/**
 * Changes the tip of a payment that waits for money (payment/0049): the
 * payment is canceled and another one charged for the same goods with
 * `tipAmount`, in one batch, whose id is returned. The amount is never
 * rewritten in place, since the customer may already have scanned a QR code
 * for it; money still sent to the old payment is claimed to it
 * (payment/0004). Refused while money may be on its way. An unchanged tip
 * keeps the payment.
 */
export const changePaymentTip =
  ({
    paymentId,
    tipAmount,
    deviceId,
    cardTerminalLinked,
  }: {
    readonly paymentId: PaymentId
    readonly tipAmount: NonNegativeInteger
    readonly deviceId: DeviceId | null
    /** As `createPayment`'s (payment/0017). */
    readonly cardTerminalLinked: boolean
  }): Task<PaymentId, ChangePaymentTipError, PaymentNumberDeps & DateDep> =>
  async (run) => {
    const paymentResult = await run(loadPayment(paymentId))
    if (!paymentResult.ok) return paymentResult
    const current = paymentResult.value

    const status = await run.ok(loadPaymentStatus(current))
    if (status === "paid") {
      return err(createPaymentAlreadyPaidError({ id: paymentId }))
    }
    if (status === "canceled") {
      return err(createPaymentCanceledError({ id: paymentId }))
    }
    if (tipAmount === current.tipAmount) return ok(paymentId)
    if (await run.ok(loadPaymentHasOpenAttempt(paymentId))) {
      return err(createPaymentAttemptOpenError({ id: paymentId }))
    }

    const lines = await run.deps.evolu.loadQuery(
      paymentLinesToCopyQuery(paymentId)
    )
    return run(
      createPayment({
        deviceId,
        billId: current.billId,
        tableId: current.tableId,
        currency: current.currency,
        ...calculatePaymentAmounts({
          amount: calculatePaymentBaseAmount(current),
          tipAmount,
        }),
        canceledAt: null,
        expiresAt: null,
        cardTerminalLinked,
        replaces: { paymentId, lines },
      })
    )
  }

export type DeleteUnpaidPaymentError =
  | PaymentNotFoundError
  | PaymentAlreadyPaidError
  | PaymentNotDeletableError
  | PaymentAttemptOpenError

/**
 * Deletes a pending, expired or canceled payment that has taken no money
 * (payment/0029), for staff; `deletePayment` is the unguarded write behind
 * the CLI. Its number is not given out again.
 *
 * A payment whose money may be on its way is refused: what arrives later is
 * recorded only on a payment that is still there. A pending payment is
 * canceled in the same write, so the statistics count it as canceled, which
 * they do for a deleted payment too. An expired one is not: nobody called it
 * off.
 */
export const deleteUnpaidPayment =
  (
    paymentId: PaymentId
  ): Task<
    PaymentId,
    DeleteUnpaidPaymentError,
    EvoluDep & EvoluOwnerDep & DateDep
  > =>
  async (run) => {
    const paymentResult = await run(loadPayment(paymentId))
    if (!paymentResult.ok) return paymentResult
    const payment = paymentResult.value

    // A canceled payment money arrived for reads Canceled, so the status
    // alone does not say it took none.
    if (await run.ok(loadPaymentHasActiveClaim(paymentId))) {
      return err(createPaymentAlreadyPaidError({ id: paymentId }))
    }
    const status = await run.ok(loadPaymentStatus(payment))
    if (status === "paid") {
      return err(createPaymentNotDeletableError({ id: paymentId }))
    }
    if (await run.ok(loadPaymentHasOpenAttempt(paymentId))) {
      return err(createPaymentAttemptOpenError({ id: paymentId }))
    }

    const { evoluOwner } = run.deps

    await runMutationWithCompletion((options) =>
      run.deps.evolu.update(
        "payment",
        {
          id: paymentId,
          ...(status === "pending"
            ? {
                canceledAt: TimestampMsSchema.decode(
                  run.deps.date.now().getTime()
                ),
              }
            : {}),
          isDeleted: sqliteTrue,
        },
        { ...options, owner: evoluOwner }
      )
    )

    return ok(paymentId)
  }

export type ConfirmPaymentPaidDespiteCancellationError =
  | PaymentNotFoundError
  | PaymentNotCanceledError
  | PaymentNotClaimedError

/**
 * Resolves the canceled+claimed collision described in
 * docs/bill-payment-states.md: a multi-device merge can leave a payment with
 * both `canceledAt` set and an active `reconciliationClaim` — money that
 * genuinely arrived — which `derivePaymentStatus` displays as Canceled by
 * default. This lets staff explicitly acknowledge that and flip the
 * *display* back to Paid via `confirmedPaidAt`, set once and never cleared,
 * mirroring `canceledAt`'s own style.
 *
 * Requires both `canceledAt` and an active claim to already be set — this
 * resolves an existing collision, it does not create a way to mark an
 * arbitrary payment paid without a claim behind it. Coverage math keeps
 * reading claims only; this field never feeds into it.
 */
export const confirmPaymentPaidDespiteCancellation =
  (
    paymentId: PaymentId
  ): Task<
    PaymentId,
    ConfirmPaymentPaidDespiteCancellationError,
    EvoluDep & EvoluOwnerDep & DateDep
  > =>
  async (run) => {
    const paymentResult = await run(loadPayment(paymentId))
    if (!paymentResult.ok) return paymentResult
    if (paymentResult.value.canceledAt === null) {
      return err(createPaymentNotCanceledError({ id: paymentId }))
    }

    if (!(await run.ok(loadPaymentHasActiveClaim(paymentId)))) {
      return err(createPaymentNotClaimedError({ id: paymentId }))
    }

    const { evoluOwner } = run.deps

    await runMutationWithCompletion((options) =>
      run.deps.evolu.update(
        "payment",
        {
          id: paymentId,
          confirmedPaidAt: TimestampMsSchema.decode(
            run.deps.date.now().getTime()
          ),
        },
        { ...options, owner: evoluOwner }
      )
    )

    return ok(paymentId)
  }

export type AcknowledgePaymentExcessSettlementError =
  | PaymentNotFoundError
  | PaymentNotOverpaidError

/**
 * Resolves the duplicate-settlement collision described in
 * docs/bill-payment-states.md and `payment.ts`'s `excessAcknowledgedAt` doc
 * comment: two offline devices can each independently claim the same
 * payment through a different method (e.g. one settles it in cash while
 * another reconciles a matching incoming bank transfer), and since each
 * claim is real money, neither is discarded on merge — the payment simply
 * ends up claimed for more than its own `amount`.
 *
 * This lets staff explicitly acknowledge that (e.g. once they've refunded
 * the excess, or decided to keep it) via `excessAcknowledgedAt`, set once
 * and never cleared. Requires the payment to actually be claimed for more
 * than its `amount` — this resolves an existing collision, it does not
 * silence a warning that isn't there.
 */
export const acknowledgePaymentExcessSettlement =
  (
    paymentId: PaymentId
  ): Task<
    PaymentId,
    AcknowledgePaymentExcessSettlementError,
    EvoluDep & EvoluOwnerDep & DateDep
  > =>
  async (run) => {
    const paymentResult = await run(loadPayment(paymentId))
    if (!paymentResult.ok) return paymentResult

    const claimedTransactions = await run.deps.evolu.loadQuery(
      activeClaimedTransactionsByPaymentIdQuery(paymentId)
    )
    const claimedSum = sumDistinctClaimedAmounts(claimedTransactions)
    if (claimedSum <= paymentResult.value.amount) {
      return err(createPaymentNotOverpaidError({ id: paymentId }))
    }

    const { evoluOwner } = run.deps

    await runMutationWithCompletion((options) =>
      run.deps.evolu.update(
        "payment",
        {
          id: paymentId,
          excessAcknowledgedAt: TimestampMsSchema.decode(
            run.deps.date.now().getTime()
          ),
        },
        { ...options, owner: evoluOwner }
      )
    )

    return ok(paymentId)
  }

/**
 * Makes the payment hold the receive of a token sent for it, before anyone
 * receives it (cashu.md §5): the id comes from the token text alone, so it is
 * right whether Payky, a running Linky or another device swaps the token.
 */
export const holdCashuReceive =
  ({
    paymentId,
    receiveOperationId,
  }: {
    readonly paymentId: PaymentId
    readonly receiveOperationId: CashuOperationId
  }): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    await runMutationWithCompletion((options) =>
      run.deps.evolu.update(
        "paymentCashu",
        { id: paymentId, receiveOperationId },
        { ...options, owner: run.deps.evoluOwner }
      )
    )
    return ok(undefined)
  }

/**
 * Names a standing document of the payment (tax-document/0024), in the
 * batch that issues it or finds it: a hint that keeps what still waits for a
 * document an index seek. Only the issuing calls it.
 */
export const markPaymentDocumented = (
  evolu: EvoluDep["evolu"],
  taxDocumentId: TaxDocumentId,
  paymentId: PaymentId,
  options: MutationOptions
): void => {
  evolu.update("payment", { id: paymentId, taxDocumentId }, options)
}
