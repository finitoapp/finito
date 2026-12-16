import {
  err,
  type LockManagerDep,
  type MutationOptions,
  ok,
  type Result,
  type Run,
  type Task,
} from "@evolu/common"
import { z } from "zod"
import type { DateDep, DeviceIdDep, EvoluOwnerDep } from "../../deps.ts"
import { defineError } from "../../error.ts"
import {
  keepLastTaxDocumentSerial,
  lastTaxDocumentSerialQuery,
} from "../../evolu/device-tax-document.ts"
import { settingsQuery } from "../app-settings/app-settings-queries.ts"
import { establishmentQuery } from "../establishment/establishment-queries.ts"
import { legalEntityQuery } from "../legal-entity/legal-entity-queries.ts"
import { issuesDocuments } from "../legal-entity/legal-entity-utils.ts"
import { methodPolicyChangesQuery } from "../method-policy/method-policy-queries.ts"
import { loadOrTakeNumberingCode } from "../numbering-code/numbering-code-actions.ts"
import { markPaymentDocumented } from "../payment/payment-actions.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import { markClaimsDocumented } from "../reconciliation-claim/reconciliation-claim-actions.ts"
import { activeReconciliationClaimsByPaymentIdQuery } from "../reconciliation-claim/reconciliation-claim-queries.ts"
import type { RefundId } from "../refund/refund-types.ts"
import type { DeviceAccountDep, EvoluDep } from "../shared/evolu-deps.ts"
import {
  removeUndefinedValues,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import type {
  NumberingCodeIndex,
  NumberingPeriod,
} from "../shared/numbering.ts"
import { nextSerial } from "../shared/numbering.ts"
import type { PositiveInteger, TimestampMs } from "../shared/schema.ts"
import { taxRatesQuery } from "../tax-rate/tax-rate-queries.ts"
import {
  type DocumentIssue,
  issueDraft,
  pragueYear,
} from "./tax-document-content-utils.ts"
import {
  deriveRefundCorrectionState,
  draftDuplicateCancel,
  type IssuableCorrection,
  issueCorrection,
  type RefundCorrectionFacts,
  toRefundCorrectionFacts,
} from "./tax-document-correction-utils.ts"
import {
  choicesAreWellFormed,
  nameChoice,
  netOfNamedItems,
} from "./tax-document-line-utils.ts"
import {
  createTaxDocumentId,
  defaultTaxDocumentNumberFormat,
  documentPeriod,
  formatDocumentNumber,
  type TaxDocumentNumberFormat,
  taxDocumentNumberSeriesId,
} from "./tax-document-number-utils.ts"
import {
  documentHintsToWriteQuery,
  documentIdsOfRefundQuery,
  documentsBesideDocumentQuery,
  largestSerialQuery,
  paymentDocumentFactsQuery,
  paymentOfDocumentFactsQuery,
  refundsToCorrectAmongQuery,
  refundsToCorrectQuery,
  standingDocumentIdsOfPaymentQuery,
  taxDocumentNumberSeriesQuery,
  twiceCorrectedDocumentsQuery,
  twiceDocumentedPaymentsQuery,
  undocumentedPaymentFactsQuery,
  undocumentedPaymentsFactsQuery,
} from "./tax-document-queries.ts"
import type {
  DueDocumentKey,
  SeenDueDocumentsDep,
} from "./tax-document-seen-due.ts"
import type {
  DocumentBuyer,
  GivenLineRate,
  ItemChoice,
  SaleDocumentDraft,
  TaxDocumentContent,
  TaxDocumentId,
  TaxDocumentInput,
} from "./tax-document-types.ts"
import {
  type AccountDocumentFacts,
  cancellableDocumentIds,
  countDocumentsStillWaiting,
  createTaxDocumentInputId,
  type DocumentMark,
  deriveIssueHereFromByPayment,
  derivePaymentDocumentMarks,
  derivePaymentDocumentState,
  draftTaxDocumentReplacing,
  issueHereFrom,
  itemsToName,
  offersIssueHere,
  type PaymentDocumentFacts,
  paymentDocumentDecision,
  readDocumentInput,
  readSaleDocumentContent,
  soleStandingReceiptWithoutBuyer,
  TaxDocumentContentJson,
  TaxDocumentInputJson,
  toPaymentDocumentFacts,
} from "./tax-document-utils.ts"

export type TaxDocumentIssuingDeps = EvoluDep &
  EvoluOwnerDep &
  DateDep &
  LockManagerDep &
  DeviceIdDep &
  DeviceAccountDep

export const loadAccountDocumentFacts =
  (): Task<AccountDocumentFacts, never, EvoluDep> => async (run) => {
    const { evolu } = run.deps
    const [
      [legalEntity],
      documentPolicies,
      [establishment],
      [settings],
      taxRates,
    ] = await Promise.all([
      evolu.loadQuery(legalEntityQuery),
      evolu.loadQuery(methodPolicyChangesQuery("document")),
      evolu.loadQuery(establishmentQuery),
      evolu.loadQuery(settingsQuery),
      evolu.loadQuery(taxRatesQuery),
    ])
    return ok({
      legalEntity,
      documentPolicies,
      establishment,
      settings,
      taxRates,
    })
  }

const underIssuingLock = <T>(
  run: Run<TaxDocumentIssuingDeps>,
  issue: () => Promise<T>
): Promise<T> =>
  run.deps.lockManager.request(
    `payky-tax-document-${run.deps.deviceAccountId}`,
    issue
  )

const loadUndocumentedPayment =
  (paymentId: PaymentId): Task<PaymentDocumentFacts | null, never, EvoluDep> =>
  async (run) => {
    const { evolu } = run.deps
    const [documents, [payment], account] = await Promise.all([
      evolu.loadQuery(standingDocumentIdsOfPaymentQuery(paymentId)),
      evolu.loadQuery(undocumentedPaymentFactsQuery(paymentId)),
      run.ok(loadAccountDocumentFacts()),
    ])
    if (documents.length > 0 || payment === undefined) return ok(null)
    return ok(toPaymentDocumentFacts(payment, account))
  }

interface Issuable {
  readonly paymentId: PaymentId
  readonly refundId: RefundId | null
  readonly originalDocumentId: TaxDocumentId | null
  readonly replacedDocumentId: TaxDocumentId | null
  readonly contentAt: (issue: DocumentIssue) => TaxDocumentContent
}

interface NumberedDocument {
  readonly id: TaxDocumentId
  readonly year: PositiveInteger
  readonly codeIndex: NumberingCodeIndex
  readonly period: NumberingPeriod
  readonly serial: PositiveInteger
  readonly content: TaxDocumentContent
}

/**
 * Sets the document number format. It applies to the next document: its
 * number holds every part of its series' period, so no number repeats.
 */
export const updateTaxDocumentNumberSeries =
  (
    format: Partial<TaxDocumentNumberFormat>
  ): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evolu, evoluOwner } = run.deps
    await runMutationWithCompletion((options) =>
      evolu.upsert(
        "taxDocumentNumberSeries",
        removeUndefinedValues({ id: taxDocumentNumberSeriesId, ...format }),
        { ...options, owner: evoluOwner }
      )
    )
    return ok()
  }

/**
 * The next number of this device's series (tax-document/0026): its code,
 * taken at its first number, and the period the format restarts in; the
 * serial one above the larger of the series' largest synced serial and the
 * one this device kept, which is kept before the row is written.
 */
const takeDocumentNumber =
  (
    contentAt: Issuable["contentAt"]
  ): Task<NumberedDocument, never, TaxDocumentIssuingDeps> =>
  async (run) => {
    const { evolu, deviceEvolu, deviceId, deviceAccountId, date } = run.deps
    const issuedAt = date.now()
    const [[storedFormat], codeIndex, [settings]] = await Promise.all([
      evolu.loadQuery(taxDocumentNumberSeriesQuery),
      run.ok(loadOrTakeNumberingCode({ deviceId })),
      evolu.loadQuery(settingsQuery),
    ])
    const format = storedFormat ?? defaultTaxDocumentNumberFormat
    const period = documentPeriod(issuedAt, format)
    const [[synced], [kept]] = await Promise.all([
      evolu.loadQuery(largestSerialQuery(codeIndex, period)),
      deviceEvolu.loadQuery(
        lastTaxDocumentSerialQuery(deviceAccountId, codeIndex, period)
      ),
    ])
    const serial = nextSerial(
      synced?.largestSerial ?? null,
      kept?.lastSerial ?? null
    )
    keepLastTaxDocumentSerial(deviceEvolu, {
      accountId: deviceAccountId,
      codeIndex,
      period,
      lastSerial: serial,
    })
    return ok({
      id: createTaxDocumentId({ deviceId, codeIndex, period, serial }),
      year: pragueYear(issuedAt),
      codeIndex,
      period,
      serial,
      content: contentAt({
        number: formatDocumentNumber({ period, codeIndex, serial }, format),
        issuedAt,
        footer: settings?.documentFooter ?? null,
      }),
    })
  }

const upsertDocument = (
  { evolu, evoluOwner, deviceId }: TaxDocumentIssuingDeps,
  {
    paymentId,
    refundId,
    originalDocumentId,
    replacedDocumentId,
  }: Omit<Issuable, "contentAt">,
  document: NumberedDocument,
  options: MutationOptions
): void => {
  evolu.upsert(
    "taxDocument",
    removeUndefinedValues({
      id: document.id,
      paymentId,
      deviceId,
      year: document.year,
      serial: document.serial,
      codeIndex: document.codeIndex,
      period: document.period,
      contentJson: z.encode(TaxDocumentContentJson, document.content),
      refundId: refundId ?? undefined,
      originalDocumentId: originalDocumentId ?? undefined,
      replacedDocumentId: replacedDocumentId ?? undefined,
    }),
    { ...options, owner: evoluOwner }
  )
}

/**
 * Writes the document in one batch with what `alongside` writes. A standing
 * document is named on its payment and the payment's claims
 * (tax-document/0024), so the payment stops being read as one that waits.
 */
const writeDocument = async (
  run: Run<TaxDocumentIssuingDeps>,
  issuable: Issuable,
  document: NumberedDocument,
  alongside: (options: MutationOptions) => void = () => undefined
): Promise<void> => {
  const { evolu, evoluOwner } = run.deps
  const isStanding =
    issuable.refundId === null && issuable.originalDocumentId === null
  const claims = isStanding
    ? await evolu.loadQuery(
        activeReconciliationClaimsByPaymentIdQuery(issuable.paymentId)
      )
    : []
  await runMutationWithCompletion((options) => {
    alongside(options)
    upsertDocument(run.deps, issuable, document, options)
    if (!isStanding) return
    const owned = { ...options, owner: evoluOwner }
    markPaymentDocumented(evolu, document.id, issuable.paymentId, owned)
    markClaimsDocumented(
      evolu,
      document.id,
      claims.map((claim) => claim.id),
      owned
    )
  })
}

const issueWhen = async (
  run: Run<TaxDocumentIssuingDeps>,
  findIssuable: () => Promise<Issuable | null>
): Promise<TaxDocumentId | null> =>
  await underIssuingLock(run, async () => {
    const issuable = await findIssuable()
    if (issuable === null) return null
    const document = await run.ok(takeDocumentNumber(issuable.contentAt))
    await writeDocument(run, issuable, document)
    return document.id
  })

const paymentDocument = (
  paymentId: PaymentId,
  facts: PaymentDocumentFacts,
  draft: SaleDocumentDraft
): Issuable => ({
  paymentId,
  refundId: null,
  originalDocumentId: null,
  replacedDocumentId: null,
  contentAt: (issue) =>
    issueDraft(draft, {
      ...issue,
      paymentCreatedAt: new Date(facts.payment.createdAt),
    }),
})

export const issueTaxDocument =
  (
    paymentId: PaymentId
  ): Task<TaxDocumentId | null, never, TaxDocumentIssuingDeps> =>
  async (run) =>
    ok(
      await issueWhen(run, async () => {
        const facts = await run.ok(loadUndocumentedPayment(paymentId))
        if (facts === null) return null
        const state = derivePaymentDocumentState(facts)
        return state.type === "due" && state.owner === run.deps.deviceId
          ? paymentDocument(paymentId, facts, state.draft)
          : null
      })
    )

export const issueTaxDocumentHere =
  (
    paymentId: PaymentId
  ): Task<
    TaxDocumentId | null,
    never,
    TaxDocumentIssuingDeps & SeenDueDocumentsDep
  > =>
  async (run) =>
    ok(
      await issueWhen(run, async () => {
        const { date, seenDueDocuments } = run.deps
        const facts = await run.ok(loadUndocumentedPayment(paymentId))
        if (facts === null) return null
        const state = derivePaymentDocumentState(facts)
        return state.type === "due" &&
          offersIssueHere(
            issueHereFrom(
              state.ownerCouldIssueAt,
              seenDueDocuments.getSnapshot().get(paymentId)
            ),
            date.now()
          )
          ? paymentDocument(paymentId, facts, state.draft)
          : null
      })
    )

const loadUncorrectedRefund =
  (refundId: RefundId): Task<RefundCorrectionFacts | null, never, EvoluDep> =>
  async (run) => {
    const { evolu } = run.deps
    const [corrections, [refund]] = await Promise.all([
      evolu.loadQuery(documentIdsOfRefundQuery(refundId)),
      evolu.loadQuery(refundsToCorrectAmongQuery([refundId])),
    ])
    if (corrections.length > 0 || refund === undefined) return ok(null)
    return ok(toRefundCorrectionFacts(refund))
  }

const correctiveDocument = ({
  draft,
  ...row
}: IssuableCorrection): Issuable => ({
  ...row,
  replacedDocumentId: null,
  contentAt: (issue) => issueCorrection(draft, issue),
})

export const issueCorrectiveDocument =
  (
    refundId: RefundId
  ): Task<TaxDocumentId | null, never, TaxDocumentIssuingDeps> =>
  async (run) =>
    ok(
      await issueWhen(run, async () => {
        const facts = await run.ok(loadUncorrectedRefund(refundId))
        if (facts === null) return null
        const state = deriveRefundCorrectionState(facts)
        return state.type === "due" && state.owner === run.deps.deviceId
          ? correctiveDocument(state.correction)
          : null
      })
    )

export const issueCorrectiveDocumentHere =
  (
    refundId: RefundId
  ): Task<
    TaxDocumentId | null,
    never,
    TaxDocumentIssuingDeps & SeenDueDocumentsDep
  > =>
  async (run) =>
    ok(
      await issueWhen(run, async () => {
        const { date, seenDueDocuments } = run.deps
        const facts = await run.ok(loadUncorrectedRefund(refundId))
        if (facts === null) return null
        const state = deriveRefundCorrectionState(facts)
        if (state.type === "offered")
          return correctiveDocument(state.correction)
        return state.type === "due" &&
          offersIssueHere(
            issueHereFrom(
              state.ownerCouldIssueAt,
              seenDueDocuments.getSnapshot().get(refundId)
            ),
            date.now()
          )
          ? correctiveDocument(state.correction)
          : null
      })
    )

const createDocumentNotCancellableError = defineError(
  "DocumentNotCancellable"
)<{ readonly documentId: TaxDocumentId }>()
export type DocumentNotCancellableError = ReturnType<
  typeof createDocumentNotCancellableError
>

export const cancelSurplusDocument =
  (
    documentId: TaxDocumentId
  ): Task<TaxDocumentId, DocumentNotCancellableError, TaxDocumentIssuingDeps> =>
  async (run) => {
    const cancelId = await issueWhen(run, async () => {
      const documents = await run.deps.evolu.loadQuery(
        documentsBesideDocumentQuery(documentId)
      )
      const chosen = documents.find((document) => document.id === documentId)
      const original =
        chosen === undefined
          ? null
          : readSaleDocumentContent(chosen.contentJson)
      return chosen === undefined ||
        original === null ||
        !cancellableDocumentIds(documents).has(documentId)
        ? null
        : {
            paymentId: chosen.paymentId,
            refundId: null,
            originalDocumentId: documentId,
            replacedDocumentId: null,
            contentAt: (issue) =>
              issueCorrection(
                draftDuplicateCancel({ original, cancelledAt: issue.issuedAt }),
                issue
              ),
          }
    })
    return cancelId === null
      ? err(createDocumentNotCancellableError({ documentId }))
      : ok(cancelId)
  }

const createUnreadableDocumentInputError = defineError(
  "UnreadableDocumentInput"
)<{ readonly paymentId: PaymentId }>()
export type UnreadableDocumentInputError = ReturnType<
  typeof createUnreadableDocumentInputError
>

const upsertDocumentInput = (
  { evolu, evoluOwner }: TaxDocumentIssuingDeps,
  paymentId: PaymentId,
  input: TaxDocumentInput,
  options: MutationOptions
): void => {
  evolu.upsert(
    "taxDocumentInput",
    {
      id: createTaxDocumentInputId(paymentId),
      paymentId,
      contentJson: z.encode(TaxDocumentInputJson, input),
    },
    { ...options, owner: evoluOwner }
  )
}

type GivenInput = Partial<
  Pick<TaxDocumentInput, "lineRates" | "buyer" | "namedItems" | "issue" | "eet">
>

const giveDocumentInput =
  <E = never>(
    paymentId: PaymentId,
    give: (facts: PaymentDocumentFacts) => Result<GivenInput, E>,
    whenNoDocumentIsOwed: (
      run: Run<TaxDocumentIssuingDeps>
    ) => Promise<Result<null, UnreadableDocumentInputError | E>> = async () =>
      ok(null)
  ): Task<
    TaxDocumentId | null,
    UnreadableDocumentInputError | E,
    TaxDocumentIssuingDeps
  > =>
  async (run) =>
    await underIssuingLock(run, async () => {
      const { deviceId, date } = run.deps
      const facts = await run.ok(loadUndocumentedPayment(paymentId))
      if (facts === null) return await whenNoDocumentIsOwed(run)
      if (facts.unreadableInput) {
        return err(createUnreadableDocumentInputError({ paymentId }))
      }
      const given = give(facts)
      if (!given.ok) return given
      const now = date.now().getTime()
      const decided = paymentDocumentDecision(facts)
      if (given.value.issue === "yes" && decided?.decision === "issue") {
        // A yes to a document already decided on moves no ownership and
        // issues nothing (tax-document/0028): only its EET answer is kept.
        const { eet } = given.value
        if (eet === undefined) return ok(null)
        const answered: TaxDocumentInput = {
          lineRates: [],
          deviceId: decided.owner ?? deviceId,
          ...facts.input,
          eet,
          eetGivenAt: now,
        }
        await runMutationWithCompletion((options) => {
          upsertDocumentInput(run.deps, paymentId, answered, options)
        })
        return ok(null)
      }
      const input: TaxDocumentInput = {
        lineRates: [],
        ...facts.input,
        ...given.value,
        deviceId,
        givenAt: now,
      }
      const state = derivePaymentDocumentState({ ...facts, input })
      const issuable =
        state.type === "due" && state.owner === deviceId
          ? paymentDocument(paymentId, facts, state.draft)
          : null
      const writeInput = (options: MutationOptions) => {
        upsertDocumentInput(run.deps, paymentId, input, options)
      }
      if (issuable === null) {
        await runMutationWithCompletion(writeInput)
        return ok(null)
      }
      const document = await run.ok(takeDocumentNumber(issuable.contentAt))
      await writeDocument(run, issuable, document, writeInput)
      return ok(document.id)
    })

export const giveLineRates = ({
  paymentId,
  lineRates,
}: {
  readonly paymentId: PaymentId
  readonly lineRates: ReadonlyArray<GivenLineRate>
}): Task<
  TaxDocumentId | null,
  UnreadableDocumentInputError,
  TaxDocumentIssuingDeps
> => giveDocumentInput(paymentId, () => ok({ lineRates: [...lineRates] }))

export const giveBuyer = ({
  paymentId,
  buyer,
}: {
  readonly paymentId: PaymentId
  readonly buyer: DocumentBuyer
}): Task<
  TaxDocumentId | null,
  UnreadableDocumentInputError,
  TaxDocumentIssuingDeps
> =>
  giveDocumentInput(paymentId, () =>
    ok({
      buyer: {
        name: buyer.name,
        address: buyer.address,
        vatNumber: buyer.vatNumber,
      },
    })
  )

/**
 * The EET answer for a payment that holds a document already
 * (tax-document/0028): the `eet` key with its own `eetGivenAt`, so the EET
 * job counts its takeover from the answer (eet/0019), and `issue: "yes"`
 * where no issue answer was given. The document, `deviceId` and `givenAt`
 * stay as they are.
 */
const answerEetOfDocumentedPayment = async (
  run: Run<TaxDocumentIssuingDeps>,
  paymentId: PaymentId,
  eet: "yes" | "no"
): Promise<Result<null, UnreadableDocumentInputError>> => {
  const { evolu, deviceId, date } = run.deps
  const [documents, [payment]] = await Promise.all([
    evolu.loadQuery(standingDocumentIdsOfPaymentQuery(paymentId)),
    evolu.loadQuery(paymentDocumentFactsQuery(paymentId)),
  ])
  if (documents.length === 0 || payment === undefined) return ok(null)
  const given = readDocumentInput(payment.inputJson)
  if (payment.inputJson !== null && given === null) {
    return err(createUnreadableDocumentInputError({ paymentId }))
  }
  const input: TaxDocumentInput = {
    lineRates: [],
    deviceId,
    ...given,
    issue: given?.issue ?? "yes",
    eet,
    eetGivenAt: date.now().getTime(),
  }
  await runMutationWithCompletion((options) => {
    upsertDocumentInput(run.deps, paymentId, input, options)
  })
  return ok(null)
}

/**
 * Staff's answer whether the payment gets a document and, when EET asks,
 * whether it is reported (tax-document/0028). The answering device owns
 * the document, written in the same batch when nothing else holds it. A
 * payment that holds a document already, or that gets one anyway, takes
 * only the EET answer and keeps its owner.
 */
export const answerDocumentQuestion = ({
  paymentId,
  issue,
  eet,
}: {
  readonly paymentId: PaymentId
  readonly issue: "yes" | "no"
  readonly eet?: "yes" | "no"
}): Task<
  TaxDocumentId | null,
  UnreadableDocumentInputError,
  TaxDocumentIssuingDeps
> =>
  giveDocumentInput(
    paymentId,
    () => ok(eet === undefined ? { issue } : { issue, eet }),
    eet === undefined
      ? undefined
      : (run) => answerEetOfDocumentedPayment(run, paymentId, eet)
  )

export const issueWithoutBuyer = (
  paymentId: PaymentId
): Task<
  TaxDocumentId | null,
  UnreadableDocumentInputError,
  TaxDocumentIssuingDeps
> => giveDocumentInput(paymentId, () => ok({ buyer: "none" }))

const createReceiptNotReplaceableError = defineError("ReceiptNotReplaceable")<{
  readonly receiptId: TaxDocumentId
}>()
export type ReceiptNotReplaceableError = ReturnType<
  typeof createReceiptNotReplaceableError
>

export type ReplaceReceiptError =
  | ReceiptNotReplaceableError
  | UnreadableDocumentInputError

export const replaceReceiptWithTaxDocument =
  ({
    receiptId,
    buyer,
  }: {
    readonly receiptId: TaxDocumentId
    readonly buyer: DocumentBuyer
  }): Task<TaxDocumentId, ReplaceReceiptError, TaxDocumentIssuingDeps> =>
  async (run) =>
    await underIssuingLock(run, async () => {
      const { evolu, deviceId, date } = run.deps
      const notReplaceable = err(
        createReceiptNotReplaceableError({ receiptId })
      )
      const [documents, [payment], account] = await Promise.all([
        evolu.loadQuery(documentsBesideDocumentQuery(receiptId)),
        evolu.loadQuery(paymentOfDocumentFactsQuery(receiptId)),
        run.ok(loadAccountDocumentFacts()),
      ])
      const receipt = soleStandingReceiptWithoutBuyer(documents)
      if (
        payment === undefined ||
        receipt?.id !== receiptId ||
        !receipt.isReplaceable
      ) {
        return notReplaceable
      }
      const facts = toPaymentDocumentFacts(payment, account)
      if (facts.unreadableInput) {
        return err(
          createUnreadableDocumentInputError({ paymentId: payment.id })
        )
      }
      const replacement = draftTaxDocumentReplacing(receipt.content, facts, {
        name: buyer.name,
        address: buyer.address,
        vatNumber: buyer.vatNumber,
      })
      if (replacement === null) return notReplaceable

      const input: TaxDocumentInput = {
        ...replacement.input,
        deviceId,
        givenAt: date.now().getTime(),
      }
      const issuable = {
        ...paymentDocument(payment.id, facts, replacement.draft),
        replacedDocumentId: receiptId,
      }
      const document = await run.ok(takeDocumentNumber(issuable.contentAt))
      await writeDocument(run, issuable, document, (options) => {
        upsertDocumentInput(run.deps, payment.id, input, options)
      })
      return ok(document.id)
    })

const createMalformedItemChoiceError = defineError("MalformedItemChoice")<{
  readonly paymentId: PaymentId
}>()
export type MalformedItemChoiceError = ReturnType<
  typeof createMalformedItemChoiceError
>

const createNoItemsToNameError = defineError("NoItemsToName")<{
  readonly paymentId: PaymentId
}>()
export type NoItemsToNameError = ReturnType<typeof createNoItemsToNameError>

const createItemPaidByAnotherPaymentError = defineError(
  "ItemPaidByAnotherPayment"
)<{ readonly paymentId: PaymentId }>()
export type ItemPaidByAnotherPaymentError = ReturnType<
  typeof createItemPaidByAnotherPaymentError
>

const createNamedItemsDoNotAddUpError = defineError("NamedItemsDoNotAddUp")<{
  readonly paymentId: PaymentId
  readonly stillToName: number
}>()
export type NamedItemsDoNotAddUpError = ReturnType<
  typeof createNamedItemsDoNotAddUpError
>

type NamingRefusal =
  | MalformedItemChoiceError
  | NoItemsToNameError
  | ItemPaidByAnotherPaymentError
  | NamedItemsDoNotAddUpError

export type NameItemsError = UnreadableDocumentInputError | NamingRefusal

export const nameItems = ({
  paymentId,
  choices,
}: {
  readonly paymentId: PaymentId
  readonly choices: ReadonlyArray<ItemChoice>
}): Task<TaxDocumentId | null, NameItemsError, TaxDocumentIssuingDeps> =>
  giveDocumentInput<NamingRefusal>(
    paymentId,
    (facts) => {
      if (!choicesAreWellFormed(choices)) {
        return err(createMalformedItemChoiceError({ paymentId }))
      }
      const naming = itemsToName(derivePaymentDocumentState(facts))
      if (naming === null) return err(createNoItemsToNameError({ paymentId }))
      const namedItems = choices.flatMap((choice) => {
        const named = nameChoice(naming, choice)
        return named === null ? [] : [named]
      })
      if (namedItems.length < choices.length) {
        return err(createItemPaidByAnotherPaymentError({ paymentId }))
      }
      const stillToName = naming.goods - netOfNamedItems(namedItems)
      return stillToName === 0
        ? ok({ namedItems })
        : err(createNamedItemsDoNotAddUpError({ paymentId, stillToName }))
    },
    async () => err(createNoItemsToNameError({ paymentId }))
  )

/**
 * Issues what is due and this device's to issue, and answers how many
 * payments wait on staff's decision whether they get a document
 * (tax-document/0027), which the job raises as a notification.
 */
export const issueDueTaxDocuments =
  (): Task<
    { readonly undecided: number },
    never,
    TaxDocumentIssuingDeps & SeenDueDocumentsDep
  > =>
  async (run) => {
    const { evolu, deviceId, date, seenDueDocuments } = run.deps
    const account = await run.ok(loadAccountDocumentFacts())
    const { legalEntity, settings } = account
    const [undocumented, uncorrected] = await Promise.all([
      issuesDocuments(legalEntity, settings)
        ? evolu.loadQuery(undocumentedPaymentsFactsQuery)
        : [],
      evolu.loadQuery(refundsToCorrectQuery),
    ])

    const states = undocumented.map((payment) => ({
      paymentId: payment.id,
      state: derivePaymentDocumentState(
        toPaymentDocumentFacts(payment, account)
      ),
    }))
    const duePayments = states.flatMap(({ paymentId, state }) =>
      state.type === "due" ? [{ paymentId, owner: state.owner }] : []
    )
    const dueCorrections = uncorrected.flatMap((refund) => {
      const state = deriveRefundCorrectionState(toRefundCorrectionFacts(refund))
      return state.type === "due"
        ? [{ refundId: refund.id, owner: state.owner }]
        : []
    })
    seenDueDocuments.see(
      [
        ...duePayments.map(({ paymentId }) => paymentId),
        ...dueCorrections.map(({ refundId }) => refundId),
      ],
      date.now().getTime()
    )
    for (const { paymentId, owner } of duePayments) {
      if (owner === deviceId) await run.ok(issueTaxDocument(paymentId))
    }
    for (const { refundId, owner } of dueCorrections) {
      if (owner === deviceId) await run.ok(issueCorrectiveDocument(refundId))
    }
    await run.ok(writeLateDocumentHints())
    return ok({
      undecided: states.filter(({ state }) => state.type === "undecided")
        .length,
    })
  }

/**
 * Names this device's standing documents on the candidates that hold one
 * after all (`documentHintsToWriteQuery`, tax-document/0024), so they stop
 * being read as payments that wait. The device that issued the document
 * writes it, so devices do not all write the same hint.
 */
const writeLateDocumentHints =
  (): Task<void, never, TaxDocumentIssuingDeps> => async (run) => {
    const { evolu, evoluOwner, deviceId } = run.deps
    const hints = (await evolu.loadQuery(documentHintsToWriteQuery)).flatMap(
      ({ id, taxDocumentId, documentId, documentDeviceId, claims }) =>
        documentId === null || documentDeviceId !== deviceId
          ? []
          : [
              {
                paymentId: id,
                documentId,
                paymentIsHinted: taxDocumentId === documentId,
                claimIds: claims
                  .filter((claim) => claim.taxDocumentId !== documentId)
                  .map((claim) => claim.id),
              },
            ]
    )
    if (hints.length === 0) return ok()
    // ponytail: one batch, so a device's first pass names all its documents
    // from before the hints at once (7.5 s at 50,000 on a desktop,
    // tax-document/0024); chunk it if an account ever holds years of them.
    await runMutationWithCompletion((options) => {
      const owned = { ...options, owner: evoluOwner }
      for (const hint of hints) {
        if (!hint.paymentIsHinted) {
          markPaymentDocumented(evolu, hint.documentId, hint.paymentId, owned)
        }
        markClaimsDocumented(evolu, hint.documentId, hint.claimIds, owned)
      }
    })
    return ok()
  }

export interface DocumentsOverview {
  readonly marks: ReadonlyMap<PaymentId, DocumentMark>
  readonly stillWaiting: number
}

export interface LoadedDocumentsOverview {
  readonly standingMarks: ReadonlyMap<PaymentId, DocumentMark>
  readonly stillWaiting: number
  readonly issueHereFromByPayment: ReadonlyMap<PaymentId, TimestampMs>
}

export const noLoadedDocumentsOverview: LoadedDocumentsOverview = {
  standingMarks: new Map(),
  stillWaiting: 0,
  issueHereFromByPayment: new Map(),
}

export const loadDocumentsOverview =
  (
    seenDue: ReadonlyMap<DueDocumentKey, TimestampMs>
  ): Task<LoadedDocumentsOverview, never, EvoluDep> =>
  async (run) => {
    const { evolu } = run.deps
    const [undocumented, twiceDocumented, twiceCorrected, account] =
      await Promise.all([
        evolu.loadQuery(undocumentedPaymentsFactsQuery),
        evolu.loadQuery(twiceDocumentedPaymentsQuery),
        evolu.loadQuery(twiceCorrectedDocumentsQuery),
        run.ok(loadAccountDocumentFacts()),
      ])
    return ok({
      standingMarks: derivePaymentDocumentMarks({
        undocumented,
        twiceDocumented,
        twiceCorrected,
        account,
      }),
      stillWaiting: countDocumentsStillWaiting({ undocumented, account }),
      issueHereFromByPayment: deriveIssueHereFromByPayment({
        undocumented,
        account,
        seenDue,
      }),
    })
  }
