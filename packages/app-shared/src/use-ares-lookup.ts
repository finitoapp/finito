import type { DisposableRun } from "@evolu/common"
import type { EvoluOwnerDep, FetchDep } from "@payky/core/deps"
import type {
  AresApiDep,
  AresLookupError,
} from "@payky/core/integrations/ares/ares-client"
import type { LegalEntityRow } from "@payky/core/modules/legal-entity/legal-entity"
import {
  enterRegistrationNumber,
  enterRegistrationNumberFromEetCertificate,
  fillIdentityFromAres,
  type RegisterAnswer,
} from "@payky/core/modules/legal-entity/legal-entity-actions"
import type { Ico } from "@payky/core/modules/legal-entity/legal-entity-types"
import {
  type RegisteredIdentity,
  type RegisteredValue,
  registeredValueOf,
} from "@payky/core/modules/legal-entity/legal-entity-utils"
import type { EvoluDep } from "@payky/core/modules/shared/evolu-deps"
import { useCallback, useEffect, useRef, useState } from "react"
import {
  aresFailureKeys,
  documentsRefusalKeys,
  identityValueLabelKeys,
} from "./business-identity-form.ts"
import type { TranslationKey } from "./i18n/resources.ts"
import type { createTranslate } from "./i18n/translate.ts"

type Translate = ReturnType<typeof createTranslate>

export type AresLookupRun = DisposableRun<
  EvoluDep & EvoluOwnerDep & AresApiDep & FetchDep
>

export type AresLookupState =
  | { readonly type: "reading" }
  | ({ readonly type: "answered" } & RegisterAnswer)
  | { readonly type: "failed"; readonly error: AresLookupError["type"] }

export const aresLookupLine = (
  {
    state,
    offers,
  }: {
    readonly state: AresLookupState | null
    readonly offers: Partial<RegisteredIdentity>
  },
  t: Translate
): string | null => {
  if (state === null) return null
  if (state.type === "reading") return t("settings.documents.aresReading")
  if (state.type === "failed") return t(aresFailureKeys[state.error])
  if (state.filled.length > 0) {
    return t("settings.documents.aresFilled", {
      values: state.filled
        .map((value) => t(identityValueLabelKeys[value]))
        .join(", "),
    })
  }
  return Object.keys(offers).length === 0
    ? t("settings.documents.aresMatches")
    : null
}

const offersStillDiffering = (
  offered: Partial<RegisteredIdentity>,
  legalEntity: LegalEntityRow
) =>
  Object.fromEntries(
    Object.entries(offered).filter(
      ([value, registered]) =>
        registeredValueOf(legalEntity, value as RegisteredValue) !== registered
    )
  ) as Partial<RegisteredIdentity>

export function useAresLookup({
  legalEntity,
  appRun,
  confirmReplacing,
}: {
  readonly legalEntity: LegalEntityRow
  readonly appRun: () => AresLookupRun
  readonly confirmReplacing: (registrationNumber: Ico) => Promise<boolean>
}) {
  const [lookup, setLookup] = useState<{
    readonly registrationNumber: Ico
    readonly state: AresLookupState
  } | null>(null)
  const [
    registrationNumberFromEetCertificate,
    setRegistrationNumberFromEetCertificate,
  ] = useState<Ico | null>(null)
  const certificateRead = useRef(false)
  const latestLookup = useRef(0)

  const lookUp = useCallback(
    async (registrationNumber: Ico) => {
      latestLookup.current += 1
      const lookupNumber = latestLookup.current
      setLookup({ registrationNumber, state: { type: "reading" } })
      await using run = appRun()
      const answer = await run(fillIdentityFromAres(registrationNumber))
      if (lookupNumber !== latestLookup.current) return
      setLookup({
        registrationNumber,
        state: answer.ok
          ? { type: "answered", ...answer.value }
          : { type: "failed", error: answer.error.type },
      })
    },
    [appRun]
  )

  useEffect(() => {
    if (certificateRead.current) return
    certificateRead.current = true
    void (async () => {
      await using run = appRun()
      const registrationNumber = await run.ok(
        enterRegistrationNumberFromEetCertificate()
      )
      if (registrationNumber === null) return
      setRegistrationNumberFromEetCertificate(registrationNumber)
      await lookUp(registrationNumber)
    })()
  }, [appRun, lookUp])

  const submitRegistrationNumber = async (
    registrationNumber: Ico | null
  ): Promise<TranslationKey | undefined> => {
    const heldRegistrationNumber = legalEntity.registrationNumber
    if (heldRegistrationNumber !== null) {
      if (legalEntity.documentsIssuedFrom !== null) {
        return documentsRefusalKeys.RegistrationNumberLockedWhileDocumentsOn
      }
      if (!(await confirmReplacing(heldRegistrationNumber))) {
        return documentsRefusalKeys.HeldRegistrationNumberKept
      }
    }
    await using run = appRun()
    const entered = await run(enterRegistrationNumber(registrationNumber))
    if (!entered.ok) return documentsRefusalKeys[entered.error.type]
    if (registrationNumber !== null) void lookUp(registrationNumber)
    return undefined
  }

  const readAgain = async () => {
    if (legalEntity.registrationNumber !== null) {
      await lookUp(legalEntity.registrationNumber)
    }
  }

  const state =
    lookup !== null &&
    lookup.registrationNumber === legalEntity.registrationNumber
      ? lookup.state
      : null

  return {
    state,
    offers:
      state?.type === "answered"
        ? offersStillDiffering(state.offered, legalEntity)
        : {},
    registrationNumberFromEetCertificate:
      registrationNumberFromEetCertificate !== null &&
      registrationNumberFromEetCertificate === legalEntity.registrationNumber,
    submitRegistrationNumber,
    readAgain,
  }
}
