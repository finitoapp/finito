import {
  type ConsoleDep,
  type LockManagerDep,
  testCreateConsole,
  testCreateRun,
} from "@evolu/common"
import type { DateDep, EvoluOwnerDep, FetchDep } from "../../deps.ts"
import type { EetCertificateFile } from "../../integrations/eet/eet-certificate.ts"
import {
  createEetApiDep,
  type EetApiDep,
} from "../../integrations/eet/eet-client.ts"
import { createInProcessLockManager } from "../../runtime/in-process-lock-manager.ts"
import { createTestDateDep, type TestDateDep } from "../../testing/date-dep.ts"
import {
  issueDocuments,
  setPolicyFromTheStart,
} from "../../testing/documents.ts"
import {
  createFakeEetResponder,
  type FakeEetResponder,
} from "../../testing/eet-fake-responder.ts"
import {
  createTestCertificate,
  type TestCertificate,
} from "../../testing/eet-test-certificates.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import {
  createAccount,
  saveCardSwitchioAccount,
  saveCashRegisterAccount,
  saveFiatBankAccount,
  setCardSwitchioManualConfirm,
} from "../account/account-actions.ts"
import type { AccountId } from "../account/account-types.ts"
import { createCardSwitchioAccountId } from "../account/account-utils.ts"
import { createAccountTransaction } from "../account-transaction/account-transaction-actions.ts"
import type { AccountTransactionId } from "../account-transaction/account-transaction-types.ts"
import type { BillId } from "../bill/bill-types.ts"
import type { DeviceId } from "../device/device-types.ts"
import type { MethodPolicy } from "../method-policy/method-policy-types.ts"
import {
  correctPaymentToCash,
  createPayment,
  markPaymentPaidCard,
  markPaymentPaidCash,
  markPaymentPaidIban,
  upsertPaymentSparkDetails,
} from "../payment/payment-actions.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import { claimManualReconciliation } from "../reconciliation-claim/reconciliation-claim-actions.ts"
import type { DeviceAccountDep, EvoluDep } from "../shared/evolu-deps.ts"
import {
  createRowId,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import { SparkSecret } from "../shared/key-derivation.ts"
import {
  type DateString,
  DateStringSchema,
  type FiatCurrency,
  IbanSchema,
  Integer,
  NonEmptyString255,
  NonEmptyStringSchema,
  NonNegativeInteger,
  PositiveInteger,
  PositiveNumber,
  TimestampMs,
} from "../shared/schema.ts"
import { answerDocumentQuestion } from "../tax-document/tax-document-actions.ts"
import type {
  ChosenGeneralItem,
  KeypadLine,
} from "../tax-document/tax-document-line-utils.ts"
import {
  enableEet,
  saveEetEstablishmentId,
  saveEetProductionFrom,
  selectEetEnvironment,
  storeEetCertificate,
} from "./eet-actions.ts"
import {
  type EetEic,
  type EetEnvironment,
  EetEstablishmentIdSchema,
} from "./eet-types.ts"

export const eetTestEic = "CZ1234567890" as EetEic

const eetTestNow = new Date("2026-06-05T12:00:00.000Z")

const testCertificateDescription = "generated test taxpayer"

const testCertificateValidity = {
  validFrom: new Date("2026-01-01T00:00:00.000Z"),
  validTo: new Date("2027-12-31T00:00:00.000Z"),
}

let cashRegisterCertificate: Promise<TestCertificate> | undefined

export const getEetTestCertificateFile = async (
  eic: EetEic = eetTestEic
): Promise<EetCertificateFile> => {
  cashRegisterCertificate ??= createTestCertificate({
    subject: {
      commonName: eetTestEic,
      description: testCertificateDescription,
    },
    ...testCertificateValidity,
  })
  const { certificateDer, privateKeyPkcs8 } = await cashRegisterCertificate

  return {
    eic,
    description: testCertificateDescription,
    ...testCertificateValidity,
    certificateDer,
    privateKeyPkcs8,
  }
}

export type EetTestDeps = EvoluDep &
  DeviceAccountDep &
  EvoluOwnerDep &
  DateDep &
  FetchDep &
  LockManagerDep &
  ConsoleDep &
  EetApiDep

export interface EetTestContext extends AsyncDisposable {
  readonly deps: EetTestDeps
  readonly clock: TestDateDep
  readonly responder: FakeEetResponder
  readonly deviceId: DeviceId
  readonly cashRegisterAccountId: AccountId
  readonly withEetApi: (options: {
    readonly productionUrl?: string
  }) => EetTestDeps
}

export const createEetTestContext = async ({
  now = eetTestNow,
  productionUrl,
  documents,
}: {
  readonly now?: Date
  readonly productionUrl?: string
  /**
   * Issues documents from the start, every group by `policy` ("always" by
   * default): EET reports only payments that get one (eet/0019). Left out,
   * the account issues none.
   */
  readonly documents?: {
    readonly policy?: MethodPolicy | null
    readonly vatPayer?: boolean
  }
} = {}): Promise<EetTestContext> => {
  const testEvolu = await createEvoluTest()
  const { evolu } = testEvolu
  const clock = createTestDateDep(now)
  const responder = await createFakeEetResponder({ now: clock.date.now })
  const baseDeps = {
    ...evoluTestDeps(evolu),
    ...testEvolu.deviceAccount,
    date: clock.date,
    fetch: responder.fetch,
    lockManager: createInProcessLockManager(),
    console: testCreateConsole(),
  }
  const withEetApi = (options: { readonly productionUrl?: string }) => ({
    ...baseDeps,
    ...createEetApiDep(baseDeps, {
      productionUrl: options.productionUrl,
      timeoutMs: 200,
    }),
  })
  const deps = withEetApi({ productionUrl })

  await using run = testCreateRun(deps)
  const cashRegisterAccountId = await run.ok(
    createAccount({
      deviceId: null,
      name: NonEmptyString255("Cash register"),
      cashRegister: { currency: "CZK" },
    })
  )
  if (documents !== undefined) {
    await issueDocuments(run, {
      vatPayer: documents.vatPayer ?? false,
      documentPolicy: documents.policy,
    })
  }

  return {
    deps,
    clock,
    responder,
    deviceId: createRowId<"Device">(),
    cashRegisterAccountId,
    withEetApi,
    [Symbol.asyncDispose]: () => testEvolu[Symbol.asyncDispose](),
  }
}

export const configureEet = async (
  context: EetTestContext,
  {
    enabled = true,
    environment = "playground",
    isTestCertificate = false,
    establishmentId = "24",
    eic = eetTestEic,
    // Production stands open in these tests unless one says otherwise.
    productionFrom = DateStringSchema.decode("2020-01-01"),
    eetPolicy = "always",
  }: {
    readonly productionFrom?: DateString | null
    /** Every group's EET policy from the start; `null` leaves it unset, which reports (eet/0032). */
    readonly eetPolicy?: MethodPolicy | null
    readonly enabled?: boolean
    readonly environment?: EetEnvironment
    readonly isTestCertificate?: boolean
    readonly establishmentId?: string
    readonly eic?: EetEic
  } = {}
): Promise<void> => {
  await using run = testCreateRun(context.deps)
  await run.ok(
    storeEetCertificate({
      certificate: await getEetTestCertificateFile(eic),
      isTestCertificate,
    })
  )
  await run.ok(
    saveEetEstablishmentId(EetEstablishmentIdSchema.decode(establishmentId))
  )
  await run.orThrow(selectEetEnvironment(environment))
  await run.ok(saveEetProductionFrom(productionFrom))
  if (eetPolicy !== null) {
    await setPolicyFromTheStart(run, "eet", eetPolicy)
  }
  if (enabled) await run.orThrow(enableEet())
}

export const createTestPayment = async (
  context: EetTestContext,
  {
    deviceId = context.deviceId,
    amount = 25_000,
    tipAmount = 0,
    currency = "CZK",
    billId = null,
    generalItem = null,
    keypadLines = generalItem === null
      ? []
      : [
          {
            kind: "builtIn",
            ...generalItem,
            amount: PositiveInteger(amount - tipAmount),
          },
        ],
  }: {
    readonly deviceId?: DeviceId | null
    readonly amount?: number
    readonly tipAmount?: number
    readonly currency?: FiatCurrency
    readonly billId?: BillId | null
    /** One general item that sold all the goods. */
    readonly generalItem?: ChosenGeneralItem | null
    readonly keypadLines?: ReadonlyArray<KeypadLine>
  } = {}
): Promise<PaymentId> => {
  await using run = testCreateRun(context.deps)
  return await run.orThrow(
    createPayment({
      deviceId,
      billId,
      tableId: null,
      amount: NonNegativeInteger(amount),
      currency,
      tipAmount: NonNegativeInteger(tipAmount),
      canceledAt: null,
      expiresAt: null,
      keypadLines,
    })
  )
}

export const settleInCash = async (
  context: EetTestContext,
  paymentId: PaymentId,
  {
    accountId = context.cashRegisterAccountId,
    deviceId = context.deviceId,
    receivedAmount,
  }: {
    readonly accountId?: AccountId
    readonly deviceId?: DeviceId | null
    readonly receivedAmount?: number
  } = {}
): Promise<void> => {
  await using run = testCreateRun(context.deps)
  await run.orThrow(
    markPaymentPaidCash({
      paymentId,
      accountId,
      deviceId,
      receivedAmount:
        receivedAmount === undefined
          ? undefined
          : NonNegativeInteger(receivedAmount),
    })
  )
}

/** Confirms a payment by hand as paid by card (payment/0035). */
export const settleByCard = async (
  context: EetTestContext,
  paymentId: PaymentId
): Promise<void> => {
  await using run = testCreateRun(context.deps)
  await run.ok(saveCardSwitchioAccount({ enabled: true, currency: "CZK" }))
  const accountId = createCardSwitchioAccountId("CZK")
  await run.ok(setCardSwitchioManualConfirm({ accountId, enabled: true }))
  await run.orThrow(
    markPaymentPaidCard({ paymentId, accountId, deviceId: context.deviceId })
  )
}

/** Confirms a payment by hand as paid by a bank transfer. */
export const confirmTransferByHand = async (
  context: EetTestContext,
  paymentId: PaymentId,
  receivedAmount?: number
): Promise<void> => {
  await using run = testCreateRun(context.deps)
  const accountId = await run.ok(
    saveFiatBankAccount({
      enabled: true,
      currency: "CZK",
      iban: IbanSchema.decode("CZ6508000000192000145399"),
    })
  )
  if (accountId === null) throw new Error("No fiat bank account was saved.")
  await run.orThrow(
    markPaymentPaidIban({
      paymentId,
      accountId,
      deviceId: context.deviceId,
      receivedAmount:
        receivedAmount === undefined
          ? undefined
          : NonNegativeInteger(receivedAmount),
    })
  )
}

/** Corrects money confirmed by hand to cash (payment/0044). */
export const correctToCash = async (
  context: EetTestContext,
  paymentId: PaymentId
): Promise<void> => {
  await using run = testCreateRun(context.deps)
  await run.ok(saveCashRegisterAccount({ enabled: true, currency: "CZK" }))
  await run.orThrow(
    correctPaymentToCash({ paymentId, deviceId: context.deviceId })
  )
}

export const settleWithLightning = async (
  context: EetTestContext,
  paymentId: PaymentId
): Promise<void> => {
  await using run = testCreateRun(context.deps)
  const sparkAccountId = await run.ok(
    createAccount({
      deviceId: null,
      name: NonEmptyString255("Spark wallet"),
      spark: { secret: SparkSecret("42373a7543db65ae0228ead6c9cbffcc") },
    })
  )
  const accountTransactionId = await run.ok(
    createAccountTransaction({
      accountId: sparkAccountId,
      amount: Integer(1_234),
      currency: "BTC",
      occurredAt: TimestampMs(context.clock.date.now().getTime()),
      note: null,
      internalTransferGroupId: null,
      source: { deviceId: null, source: "auto" },
      spark: {
        sparkTransferId: NonEmptyStringSchema.decode(`transfer-${paymentId}`),
        lightning: {
          lnInvoice: NonEmptyStringSchema.decode(`lnbc1${paymentId}`),
          preImage: null,
          paymentHash: null,
        },
      },
    })
  )
  // The payment quoted in the sats the transfer brought, so it is paid in
  // full.
  await runMutationWithCompletion((options) =>
    upsertPaymentSparkDetails(
      context.deps.evolu,
      paymentId,
      {
        accountId: sparkAccountId,
        amountSats: NonNegativeInteger(1_234),
        exchangeRate: PositiveNumber(1),
        exchangeRateSource: "yadio",
        exchangeRateFetchedAt: TimestampMs(context.clock.date.now().getTime()),
      },
      { ...options, owner: context.deps.evoluOwner }
    )
  )
  await run.ok(
    claimManualReconciliation({
      paymentId,
      accountTransactionId,
      deviceId: null,
    })
  )
}

export const settleByTransfer = async (
  context: EetTestContext,
  paymentId: PaymentId,
  {
    amount = 25_000,
    deviceId = null,
  }: {
    readonly amount?: number
    readonly deviceId?: DeviceId | null
  } = {}
): Promise<AccountTransactionId> => {
  await using run = testCreateRun(context.deps)
  const bankAccountId = await run.ok(
    createAccount({
      deviceId: null,
      name: NonEmptyString255("Bank account"),
      iban: {
        iban: IbanSchema.decode("CZ6508000000192000145399"),
        currency: "CZK",
      },
    })
  )
  const accountTransactionId = await run.ok(
    createAccountTransaction({
      accountId: bankAccountId,
      kind: "iban",
      amount: Integer(amount),
      currency: "CZK",
      occurredAt: TimestampMs(context.clock.date.now().getTime()),
      note: null,
      internalTransferGroupId: null,
      source: { deviceId: null, source: "auto" },
    })
  )
  await run.ok(
    claimManualReconciliation({ paymentId, accountTransactionId, deviceId })
  )
  return accountTransactionId
}

/** Staff's answer for the payment's document and EET (tax-document/0028). */
export const answerDocument = async (
  context: EetTestContext,
  paymentId: PaymentId,
  answer: { readonly issue: "yes" | "no"; readonly eet?: "yes" | "no" },
  deviceId: DeviceId = context.deviceId
): Promise<void> => {
  await using run = testCreateRun({ ...context.deps, deviceId })
  await run.orThrow(answerDocumentQuestion({ paymentId, ...answer }))
}
