import type { Run } from "@evolu/common"

import type { DateDep, EvoluOwnerDep } from "../deps.ts"
import {
  completeOnboarding,
  setFeatureEnabled,
} from "../modules/app-settings/app-settings-actions.ts"
import {
  defaultPaymentMethod,
  defaultPaymentMethodOrder,
} from "../modules/app-settings/app-settings-utils.ts"
import {
  saveBusinessIdentity,
  setLegalEntity,
  switchDocumentsOn,
} from "../modules/legal-entity/legal-entity-actions.ts"
import { Dic, Ico } from "../modules/legal-entity/legal-entity-types.ts"
import type { EvoluDep } from "../modules/shared/evolu-deps.ts"
import { NonEmptyString255 } from "../modules/shared/schema.ts"

export const testBusinessIdentity = {
  legalName: NonEmptyString255("Lípa Gastro s.r.o."),
  seatStreet: NonEmptyString255("Lipová 12"),
  seatTown: NonEmptyString255("Brno"),
  seatPostalCode: NonEmptyString255("602 00"),
  ico: Ico("25596641"),
  registerEntry: NonEmptyString255("C 123456 vedená u Městského soudu v Praze"),
}

export const testDic = Dic("CZ25596641")

interface TestAccount {
  readonly vatPayer: boolean
}

export const offerDocuments = async (
  run: Run<EvoluDep & EvoluOwnerDep>,
  account: TestAccount
): Promise<void> => {
  await run.orThrow(
    completeOnboarding({
      fiatCurrency: "CZK",
      defaultPaymentMethod,
      paymentMethodOrderJson: JSON.stringify(defaultPaymentMethodOrder),
    })
  )
  await run.ok(setFeatureEnabled("taxDocumentsEnabled", true))
  await run.ok(setLegalEntity({ country: "CZ", vatPayer: account.vatPayer }))
}

export const completeIdentityAndSwitchDocumentsOn = async (
  run: Run<EvoluDep & EvoluOwnerDep & DateDep>,
  account: TestAccount
): Promise<void> => {
  await run.orThrow(
    saveBusinessIdentity({
      ...testBusinessIdentity,
      dic: account.vatPayer ? testDic : null,
    })
  )
  await run.orThrow(switchDocumentsOn())
}

export const issueDocuments = async (
  run: Run<EvoluDep & EvoluOwnerDep & DateDep>,
  account: TestAccount
): Promise<void> => {
  await offerDocuments(run, account)
  await completeIdentityAndSwitchDocumentsOn(run, account)
}
