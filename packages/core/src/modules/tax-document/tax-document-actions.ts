import {
  err,
  type LockManagerDep,
  type MutationOptions,
  ok,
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
import { setDeviceDocumentSeriesCode } from "../device/device-actions.ts"
import { legalEntityQuery } from "../legal-entity/legal-entity-queries.ts"
import { issuesDocuments } from "../legal-entity/legal-entity-utils.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import type { DeviceAccountDep, EvoluDep } from "../shared/evolu-deps.ts"
import { runMutationWithCompletion } from "../shared/evolu-utils.ts"
import type { PositiveInteger, TimestampMs } from "../shared/schema.ts"
import { taxRatesQuery } from "../tax-rate/tax-rate-queries.ts"
import { issueDraft, pragueYear } from "./tax-document-content-utils.ts"
import {
  createTaxDocumentId,
  formatDocumentNumber,
  nextSerial,
  seriesCodeToIssueWith,
} from "./tax-document-number-utils.ts"
import {
  deviceSeriesCodesQuery,
  documentIdsOfPaymentQuery,
  largestSerialQuery,
  twiceDocumentedPaymentsQuery,
  undocumentedPaymentsFactsQuery,
} from "./tax-document-queries.ts"
import type { SeenDueDocumentsDep } from "./tax-document-seen-due.ts"
import type {
  DocumentBuyer,
  GivenLineRate,
  SeriesCode,
  TaxDocumentContent,
  TaxDocumentDraft,
  TaxDocumentId,
  TaxDocumentInput,
} from "./tax-document-types.ts"
import {
  type AccountDocumentFacts,
  countDocumentsStillWaiting,
  createTaxDocumentInputId,
  type DocumentMark,
  deriveIssueHereFromByPayment,
  derivePaymentDocumentMarks,
  derivePaymentDocumentState,
  issueHereFrom,
  offersIssueHere,
  type PaymentDocumentFacts,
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
    const [[legalEntity], [settings], taxRates] = await Promise.all([
      evolu.loadQuery(legalEntityQuery),
      evolu.loadQuery(settingsQuery),
      evolu.loadQuery(taxRatesQuery),
    ])
    return ok({ legalEntity, settings, taxRates })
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
    const [documents, undocumented, account] = await Promise.all([
      evolu.loadQuery(documentIdsOfPaymentQuery(paymentId)),
      evolu.loadQuery(undocumentedPaymentsFactsQuery),
      run.ok(loadAccountDocumentFacts()),
    ])
    const payment = undocumented.find((candidate) => candidate.id === paymentId)
    if (documents.length > 0 || payment === undefined) return ok(null)
    return ok(toPaymentDocumentFacts(payment, account))
  }

interface NumberedDocument {
  readonly id: TaxDocumentId
  readonly year: PositiveInteger
  readonly serial: PositiveInteger
  readonly seriesCode: { readonly code: SeriesCode; readonly isNew: boolean }
  readonly content: TaxDocumentContent
}

const takeDocumentNumber =
  (
    draft: TaxDocumentDraft,
    paymentCreatedAt: Date
  ): Task<NumberedDocument, never, TaxDocumentIssuingDeps> =>
  async (run) => {
    const { evolu, deviceEvolu, deviceId, deviceAccountId, date } = run.deps
    const issuedAt = date.now()
    const year = pragueYear(issuedAt)
    const [codesDevicesHold, [synced], [kept]] = await Promise.all([
      evolu.loadQuery(deviceSeriesCodesQuery),
      evolu.loadQuery(largestSerialQuery(deviceId, year)),
      deviceEvolu.loadQuery(lastTaxDocumentSerialQuery(deviceAccountId, year)),
    ])
    const seriesCode = seriesCodeToIssueWith(deviceId, codesDevicesHold)
    const serial = nextSerial(
      synced?.largestSerial ?? null,
      kept?.lastSerial ?? null
    )
    keepLastTaxDocumentSerial(deviceEvolu, {
      accountId: deviceAccountId,
      year,
      lastSerial: serial,
    })
    return ok({
      id: createTaxDocumentId({ deviceId, year, serial }),
      year,
      serial,
      seriesCode,
      content: issueDraft(draft, {
        number: formatDocumentNumber({
          seriesCode: seriesCode.code,
          year,
          serial,
        }),
        issuedAt,
        paymentCreatedAt,
      }),
    })
  }

const upsertDocument = (
  { evolu, evoluOwner, deviceId }: TaxDocumentIssuingDeps,
  paymentId: PaymentId,
  document: NumberedDocument,
  options: MutationOptions
): void => {
  if (document.seriesCode.isNew) {
    setDeviceDocumentSeriesCode(
      evolu,
      { id: deviceId, documentSeriesCode: document.seriesCode.code },
      { ...options, owner: evoluOwner }
    )
  }
  evolu.upsert(
    "taxDocument",
    {
      id: document.id,
      paymentId,
      deviceId,
      year: document.year,
      serial: document.serial,
      contentJson: z.encode(TaxDocumentContentJson, document.content),
    },
    { ...options, owner: evoluOwner }
  )
}

export const issueTaxDocument =
  (
    paymentId: PaymentId
  ): Task<TaxDocumentId | null, never, TaxDocumentIssuingDeps> =>
  async (run) =>
    await underIssuingLock(run, async () => {
      const { deviceId } = run.deps
      const facts = await run.ok(loadUndocumentedPayment(paymentId))
      if (facts === null) return ok(null)
      const state = derivePaymentDocumentState(facts)
      if (state.type !== "due" || state.owner !== deviceId) return ok(null)

      const document = await run.ok(
        takeDocumentNumber(state.draft, new Date(facts.payment.createdAt))
      )
      await runMutationWithCompletion((options) => {
        upsertDocument(run.deps, paymentId, document, options)
      })
      return ok(document.id)
    })

export const issueTaxDocumentHere =
  (
    paymentId: PaymentId
  ): Task<
    TaxDocumentId | null,
    never,
    TaxDocumentIssuingDeps & SeenDueDocumentsDep
  > =>
  async (run) =>
    await underIssuingLock(run, async () => {
      const { date, seenDueDocuments } = run.deps
      const facts = await run.ok(loadUndocumentedPayment(paymentId))
      if (facts === null) return ok(null)
      const state = derivePaymentDocumentState(facts)
      const seenDueAt = seenDueDocuments.getSnapshot().get(paymentId)
      if (
        state.type !== "due" ||
        !offersIssueHere(
          issueHereFrom(state.ownerCouldIssueAt, seenDueAt),
          date.now()
        )
      ) {
        return ok(null)
      }

      const document = await run.ok(
        takeDocumentNumber(state.draft, new Date(facts.payment.createdAt))
      )
      await runMutationWithCompletion((options) => {
        upsertDocument(run.deps, paymentId, document, options)
      })
      return ok(document.id)
    })

const createUnreadableDocumentInputError = defineError(
  "UnreadableDocumentInput"
)<{ readonly paymentId: PaymentId }>()
export type UnreadableDocumentInputError = ReturnType<
  typeof createUnreadableDocumentInputError
>

const giveDocumentInput =
  (
    paymentId: PaymentId,
    given: Partial<Pick<TaxDocumentInput, "lineRates" | "buyer">>
  ): Task<
    TaxDocumentId | null,
    UnreadableDocumentInputError,
    TaxDocumentIssuingDeps
  > =>
  async (run) =>
    await underIssuingLock(run, async () => {
      const { evolu, evoluOwner, deviceId, date } = run.deps
      const facts = await run.ok(loadUndocumentedPayment(paymentId))
      if (facts === null) return ok(null)
      if (facts.unreadableInput) {
        return err(createUnreadableDocumentInputError({ paymentId }))
      }
      const input: TaxDocumentInput = {
        lineRates: [],
        ...facts.input,
        ...given,
        deviceId,
        givenAt: date.now().getTime(),
      }
      const state = derivePaymentDocumentState({ ...facts, input })
      const document =
        state.type === "due" && state.owner === deviceId
          ? await run.ok(
              takeDocumentNumber(state.draft, new Date(facts.payment.createdAt))
            )
          : null

      await runMutationWithCompletion((options) => {
        evolu.upsert(
          "taxDocumentInput",
          {
            id: createTaxDocumentInputId(paymentId),
            paymentId,
            contentJson: z.encode(TaxDocumentInputJson, input),
          },
          { ...options, owner: evoluOwner }
        )
        if (document !== null) {
          upsertDocument(run.deps, paymentId, document, options)
        }
      })
      return ok(document?.id ?? null)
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
> => giveDocumentInput(paymentId, { lineRates: [...lineRates] })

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
  giveDocumentInput(paymentId, {
    buyer: { name: buyer.name, seat: buyer.seat, dic: buyer.dic },
  })

export const issueWithoutBuyer = (
  paymentId: PaymentId
): Task<
  TaxDocumentId | null,
  UnreadableDocumentInputError,
  TaxDocumentIssuingDeps
> => giveDocumentInput(paymentId, { buyer: "none" })

export const issueDueTaxDocuments =
  (): Task<void, never, TaxDocumentIssuingDeps & SeenDueDocumentsDep> =>
  async (run) => {
    const { evolu, deviceId, date, seenDueDocuments } = run.deps
    const account = await run.ok(loadAccountDocumentFacts())
    const { legalEntity, settings } = account
    const undocumented = issuesDocuments(legalEntity, settings)
      ? await evolu.loadQuery(undocumentedPaymentsFactsQuery)
      : []

    const due = undocumented.flatMap((payment) => {
      const state = derivePaymentDocumentState(
        toPaymentDocumentFacts(payment, account)
      )
      return state.type === "due"
        ? [{ paymentId: payment.id, owner: state.owner }]
        : []
    })
    seenDueDocuments.see(
      due.map(({ paymentId }) => paymentId),
      date.now().getTime()
    )
    for (const { paymentId, owner } of due) {
      if (owner === deviceId) await run.ok(issueTaxDocument(paymentId))
    }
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
    seenDue: ReadonlyMap<PaymentId, TimestampMs>
  ): Task<LoadedDocumentsOverview, never, EvoluDep> =>
  async (run) => {
    const { evolu } = run.deps
    const [undocumented, twiceDocumented, account] = await Promise.all([
      evolu.loadQuery(undocumentedPaymentsFactsQuery),
      evolu.loadQuery(twiceDocumentedPaymentsQuery),
      run.ok(loadAccountDocumentFacts()),
    ])
    return ok({
      standingMarks: derivePaymentDocumentMarks({
        undocumented,
        twiceDocumented,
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
