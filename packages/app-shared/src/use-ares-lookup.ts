import type { DisposableRun } from "@evolu/common"
import type { EvoluOwnerDep, FetchDep } from "@payky/core/deps"
import type {
  AresApiDep,
  AresLookupError,
} from "@payky/core/integrations/ares/ares-client"
import type { LegalEntityRow } from "@payky/core/modules/legal-entity/legal-entity"
import {
  enterIco,
  enterIcoFromEetCertificate,
  fillIdentityFromAres,
  type RegisterAnswer,
} from "@payky/core/modules/legal-entity/legal-entity-actions"
import type { Ico } from "@payky/core/modules/legal-entity/legal-entity-types"
import type { RegisteredIdentity } from "@payky/core/modules/legal-entity/legal-entity-utils"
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
        legalEntity[value as keyof RegisteredIdentity] !== registered
    )
  ) as Partial<RegisteredIdentity>

export function useAresLookup({
  legalEntity,
  appRun,
  confirmReplacing,
}: {
  readonly legalEntity: LegalEntityRow
  readonly appRun: () => AresLookupRun
  readonly confirmReplacing: (ico: Ico) => Promise<boolean>
}) {
  const [lookup, setLookup] = useState<{
    readonly ico: Ico
    readonly state: AresLookupState
  } | null>(null)
  const [icoFromEetCertificate, setIcoFromEetCertificate] =
    useState<Ico | null>(null)
  const certificateRead = useRef(false)
  const latestLookup = useRef(0)

  const lookUp = useCallback(
    async (ico: Ico) => {
      latestLookup.current += 1
      const lookupNumber = latestLookup.current
      setLookup({ ico, state: { type: "reading" } })
      await using run = appRun()
      const answer = await run(fillIdentityFromAres(ico))
      if (lookupNumber !== latestLookup.current) return
      setLookup({
        ico,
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
      const ico = await run.ok(enterIcoFromEetCertificate())
      if (ico === null) return
      setIcoFromEetCertificate(ico)
      await lookUp(ico)
    })()
  }, [appRun, lookUp])

  const submitIco = async (
    ico: Ico | null
  ): Promise<TranslationKey | undefined> => {
    const heldIco = legalEntity.ico
    if (heldIco !== null) {
      if (legalEntity.documentsIssuedFrom !== null) {
        return documentsRefusalKeys.IcoLockedWhileDocumentsOn
      }
      if (!(await confirmReplacing(heldIco))) {
        return "settings.documents.icoKept"
      }
    }
    await using run = appRun()
    const entered = await run(enterIco(ico))
    if (!entered.ok) return documentsRefusalKeys[entered.error.type]
    if (ico !== null) void lookUp(ico)
    return undefined
  }

  const readAgain = async () => {
    if (legalEntity.ico !== null) await lookUp(legalEntity.ico)
  }

  const state =
    lookup !== null && lookup.ico === legalEntity.ico ? lookup.state : null

  return {
    state,
    offers:
      state?.type === "answered"
        ? offersStillDiffering(state.offered, legalEntity)
        : {},
    icoFromEetCertificate:
      icoFromEetCertificate !== null &&
      icoFromEetCertificate === legalEntity.ico,
    submitIco,
    readAgain,
  }
}
