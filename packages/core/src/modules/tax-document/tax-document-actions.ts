import {
  type ConsoleDep,
  type LockManagerDep,
  type MutationOptions,
  ok,
  type Run,
  type Task,
} from "@evolu/common"
import { z } from "zod"

import type { DateDep, DeviceIdDep, EvoluOwnerDep } from "../../deps.ts"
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
import type { PositiveInteger } from "../shared/schema.ts"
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
import type {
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
  derivePaymentDocumentMarks,
  derivePaymentDocumentState,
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

export const giveLineRates =
  ({
    paymentId,
    lineRates,
  }: {
    readonly paymentId: PaymentId
    readonly lineRates: ReadonlyArray<GivenLineRate>
  }): Task<TaxDocumentId | null, never, TaxDocumentIssuingDeps & ConsoleDep> =>
  async (run) =>
    await underIssuingLock(run, async () => {
      const { evolu, evoluOwner, deviceId } = run.deps
      const facts = await run.ok(loadUndocumentedPayment(paymentId))
      if (facts === null) return ok(null)
      if (facts.unreadableInput) {
        run.deps.console.warn(
          "Kept a document input this version cannot read as it is.",
          { paymentId }
        )
        return ok(null)
      }
      const input: TaxDocumentInput = {
        ...facts.input,
        deviceId,
        lineRates: [...lineRates],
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

export const issueDueTaxDocuments =
  (): Task<void, never, TaxDocumentIssuingDeps> => async (run) => {
    const { evolu, deviceId } = run.deps
    const account = await run.ok(loadAccountDocumentFacts())
    const { legalEntity, settings } = account
    if (!issuesDocuments(legalEntity, settings)) return ok()

    const undocumented = await evolu.loadQuery(undocumentedPaymentsFactsQuery)
    for (const payment of undocumented) {
      const state = derivePaymentDocumentState(
        toPaymentDocumentFacts(payment, account)
      )
      if (state.type === "due" && state.owner === deviceId) {
        await run.ok(issueTaxDocument(payment.id))
      }
    }
    return ok()
  }

export interface DocumentsOverview {
  readonly marks: ReadonlyMap<PaymentId, DocumentMark>
  readonly stillWaiting: number
}

export const noDocumentsOverview: DocumentsOverview = {
  marks: new Map(),
  stillWaiting: 0,
}

export const loadDocumentsOverview =
  (): Task<DocumentsOverview, never, EvoluDep> => async (run) => {
    const { evolu } = run.deps
    const [undocumented, twiceDocumented, account] = await Promise.all([
      evolu.loadQuery(undocumentedPaymentsFactsQuery),
      evolu.loadQuery(twiceDocumentedPaymentsQuery),
      run.ok(loadAccountDocumentFacts()),
    ])
    return ok({
      marks: derivePaymentDocumentMarks({
        undocumented,
        twiceDocumented,
        account,
      }),
      stillWaiting: countDocumentsStillWaiting({ undocumented, account }),
    })
  }
