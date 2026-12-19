import type { DisposableRun, Result } from "@evolu/common"
import type { FetchDep } from "@payky/core/deps"
import {
  type AresApiDep,
  type AresLookupError,
  lookUpAresIdentity,
} from "@payky/core/integrations/ares/ares-client"
import {
  type Ico,
  IcoSchema,
} from "@payky/core/modules/legal-entity/legal-entity-types"
import type { RegisteredIdentity } from "@payky/core/modules/legal-entity/legal-entity-utils"
import {
  type DocumentBuyer,
  DocumentBuyerSchema,
} from "@payky/core/modules/tax-document/tax-document-types"
import { registeredBuyer } from "@payky/core/modules/tax-document/tax-document-utils"
import { useRef, useState } from "react"
import type { TranslationKey } from "./i18n/resources.ts"
import type { createTranslate } from "./i18n/translate.ts"

type Translate = ReturnType<typeof createTranslate>

export type BuyerLookupRun = DisposableRun<AresApiDep & FetchDep>

type BuyerField = Exclude<keyof DocumentBuyer, "registrationNumber">

export type BuyerFormValues = Readonly<Record<BuyerField, string>>

type BuyerLookup =
  | { readonly type: "reading" }
  | { readonly type: "answered" }
  | { readonly type: "failed"; readonly error: AresLookupError["type"] }

interface BuyerForm {
  readonly registrationNumberText: string
  readonly values: BuyerFormValues
  readonly filled: Partial<BuyerFormValues>
  readonly lookup: BuyerLookup | null
}

const buyerFields = ["name", "address", "vatNumber"] as const

const emptyBuyerForm: BuyerForm = {
  registrationNumberText: "",
  values: { name: "", address: "", vatNumber: "" },
  filled: {},
  lookup: null,
}

const buyerAresFailureKeys = {
  AresBusinessNotFound: "paymentDetail.taxDocument.buyer.aresUnknown",
  AresHttpError: "paymentDetail.taxDocument.buyer.aresUnreachable",
  AresApiError: "paymentDetail.taxDocument.buyer.aresUnreachable",
  FetchError: "paymentDetail.taxDocument.buyer.aresUnreachable",
} satisfies Record<AresLookupError["type"], TranslationKey>

const enteredRegistrationNumber = (
  registrationNumberText: string
): Ico | null => {
  const parsed = IcoSchema.safeParse(registrationNumberText.trim())
  return parsed.success ? parsed.data : null
}

const withAnotherRegistrationNumber = (
  form: BuyerForm,
  registrationNumberText: string,
  lookup: BuyerLookup | null
): BuyerForm => {
  const whatStaffTyped = (value: BuyerField) =>
    form.values[value] === form.filled[value] ? "" : form.values[value]
  return {
    registrationNumberText,
    values: {
      name: whatStaffTyped("name"),
      address: whatStaffTyped("address"),
      vatNumber: whatStaffTyped("vatNumber"),
    },
    filled: {},
    lookup,
  }
}

const withRegisterAnswer = (
  form: BuyerForm,
  answer: Result<RegisteredIdentity, AresLookupError>
): BuyerForm => {
  if (!answer.ok) {
    return { ...form, lookup: { type: "failed", error: answer.error.type } }
  }
  const registered = registeredBuyer(answer.value)
  const filled: { -readonly [Value in BuyerField]?: string } = {}
  for (const value of buyerFields) {
    const fromRegister = registered[value]
    if (form.values[value] === "" && fromRegister !== null) {
      filled[value] = fromRegister
    }
  }
  return {
    ...form,
    values: { ...form.values, ...filled },
    filled,
    lookup: { type: "answered" },
  }
}

/**
 * An IČO staff finished typing that is no IČO: eight characters or more, or
 * not only digits. It blocks the save until staff corrects or clears it,
 * since the document prints it (tax-document/0035).
 */
export const invalidRegistrationNumber = (
  registrationNumberText: string
): boolean => {
  const text = registrationNumberText.trim()
  return (
    enteredRegistrationNumber(text) === null &&
    (text.length >= 8 || /\D/u.test(text))
  )
}

/**
 * The buyer to save: the values as typed, and the IČO when one is entered
 * (tax-document/0035); `null` while a value is missing or the IČO is not
 * one.
 */
export const buyerToSave = ({
  values,
  registrationNumberText,
}: Pick<
  BuyerForm,
  "values" | "registrationNumberText"
>): DocumentBuyer | null => {
  const vatNumber = values.vatNumber.trim()
  const registrationNumber = enteredRegistrationNumber(registrationNumberText)
  if (registrationNumberText.trim() !== "" && registrationNumber === null) {
    return null
  }
  const buyer = DocumentBuyerSchema.safeParse({
    name: values.name.trim(),
    address: values.address.trim(),
    vatNumber: vatNumber === "" ? null : vatNumber,
    ...(registrationNumber === null ? {} : { registrationNumber }),
  })
  return buyer.success ? buyer.data : null
}

export const buyerLookupLine = (
  {
    lookup,
    filled,
    registrationNumberText,
  }: Pick<BuyerForm, "lookup" | "filled" | "registrationNumberText">,
  t: Translate
): string | null => {
  if (invalidRegistrationNumber(registrationNumberText)) {
    return t("paymentDetail.taxDocument.buyer.registrationNumberInvalid")
  }
  if (lookup === null) return null
  if (lookup.type === "reading") {
    return t("paymentDetail.taxDocument.buyer.aresReading")
  }
  if (lookup.type === "failed") return t(buyerAresFailureKeys[lookup.error])
  return Object.keys(filled).length === 0
    ? null
    : t("paymentDetail.taxDocument.buyer.aresFilled")
}

export function useBuyerForm({
  appRun,
}: {
  readonly appRun: () => BuyerLookupRun
}) {
  const [form, setForm] = useState(emptyBuyerForm)
  const latestLookup = useRef<{
    readonly registrationNumber: Ico | null
    readonly number: number
  }>({ registrationNumber: null, number: 0 })

  const lookUp = async (registrationNumber: Ico, number: number) => {
    await using run = appRun()
    const answer = await run(lookUpAresIdentity(registrationNumber))
    if (number !== latestLookup.current.number) return
    setForm((current) => withRegisterAnswer(current, answer))
  }

  const changeRegistrationNumber = (registrationNumberText: string) => {
    const registrationNumber = enteredRegistrationNumber(registrationNumberText)
    if (registrationNumber === latestLookup.current.registrationNumber) {
      setForm((current) => ({ ...current, registrationNumberText }))
      return
    }
    const number = latestLookup.current.number + 1
    latestLookup.current = { registrationNumber, number }
    setForm((current) =>
      withAnotherRegistrationNumber(
        current,
        registrationNumberText,
        registrationNumber === null ? null : { type: "reading" }
      )
    )
    if (registrationNumber !== null) void lookUp(registrationNumber, number)
  }

  const changeValue = (value: BuyerField, text: string) => {
    setForm((current) => ({
      ...current,
      values: { ...current.values, [value]: text },
    }))
  }

  return { ...form, changeRegistrationNumber, changeValue }
}
