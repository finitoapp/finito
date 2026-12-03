import { type LockManagerDep, ok, type Task } from "@evolu/common"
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
import type { TaxDocumentId } from "./tax-document-types.ts"
import {
  type AccountDocumentFacts,
  countDocumentsStillWaiting,
  type DocumentMark,
  derivePaymentDocumentMarks,
  derivePaymentDocumentState,
  TaxDocumentContentJson,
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

export const issueTaxDocument =
  (
    paymentId: PaymentId
  ): Task<TaxDocumentId | null, never, TaxDocumentIssuingDeps> =>
  async (run) => {
    const { lockManager, deviceAccountId } = run.deps
    return await lockManager.request(
      `payky-tax-document-${deviceAccountId}`,
      async () => {
        const { evolu, evoluOwner, deviceEvolu, deviceId, date } = run.deps
        const [documents, undocumented, account] = await Promise.all([
          evolu.loadQuery(documentIdsOfPaymentQuery(paymentId)),
          evolu.loadQuery(undocumentedPaymentsFactsQuery),
          run.ok(loadAccountDocumentFacts()),
        ])
        const payment = undocumented.find(
          (candidate) => candidate.id === paymentId
        )
        if (documents.length > 0 || payment === undefined) return ok(null)
        const state = derivePaymentDocumentState(
          toPaymentDocumentFacts(payment, account)
        )
        if (state.type !== "due" || state.owner !== deviceId) return ok(null)

        const issuedAt = date.now()
        const year = pragueYear(issuedAt)
        const [codesDevicesHold, [synced], [kept]] = await Promise.all([
          evolu.loadQuery(deviceSeriesCodesQuery),
          evolu.loadQuery(largestSerialQuery(deviceId, year)),
          deviceEvolu.loadQuery(
            lastTaxDocumentSerialQuery(deviceAccountId, year)
          ),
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

        const id = createTaxDocumentId({ deviceId, year, serial })
        const content = issueDraft(state.draft, {
          number: formatDocumentNumber({
            seriesCode: seriesCode.code,
            year,
            serial,
          }),
          issuedAt,
          paymentCreatedAt: new Date(payment.createdAt),
        })
        await runMutationWithCompletion((options) => {
          if (seriesCode.isNew) {
            setDeviceDocumentSeriesCode(
              evolu,
              { id: deviceId, documentSeriesCode: seriesCode.code },
              { ...options, owner: evoluOwner }
            )
          }
          evolu.upsert(
            "taxDocument",
            {
              id,
              paymentId,
              deviceId,
              year,
              serial,
              contentJson: z.encode(TaxDocumentContentJson, content),
            },
            { ...options, owner: evoluOwner }
          )
        })
        return ok(id)
      }
    )
  }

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
