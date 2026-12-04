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

type BuyerField = keyof DocumentBuyer

export type BuyerFormValues = Readonly<Record<BuyerField, string>>

type BuyerLookup =
  | { readonly type: "reading" }
  | { readonly type: "answered" }
  | { readonly type: "failed"; readonly error: AresLookupError["type"] }

interface BuyerForm {
  readonly icoText: string
  readonly values: BuyerFormValues
  readonly filled: Partial<BuyerFormValues>
  readonly lookup: BuyerLookup | null
}

const buyerFields = ["name", "seat", "dic"] as const

const emptyBuyerForm: BuyerForm = {
  icoText: "",
  values: { name: "", seat: "", dic: "" },
  filled: {},
  lookup: null,
}

const buyerAresFailureKeys = {
  AresBusinessNotFound: "paymentDetail.taxDocument.buyer.aresUnknown",
  AresHttpError: "paymentDetail.taxDocument.buyer.aresUnreachable",
  AresApiError: "paymentDetail.taxDocument.buyer.aresUnreachable",
  FetchError: "paymentDetail.taxDocument.buyer.aresUnreachable",
} satisfies Record<AresLookupError["type"], TranslationKey>

const enteredIco = (icoText: string): Ico | null => {
  const parsed = IcoSchema.safeParse(icoText.trim())
  return parsed.success ? parsed.data : null
}

const withAnotherIco = (
  form: BuyerForm,
  icoText: string,
  lookup: BuyerLookup | null
): BuyerForm => {
  const whatStaffTyped = (value: BuyerField) =>
    form.values[value] === form.filled[value] ? "" : form.values[value]
  return {
    icoText,
    values: {
      name: whatStaffTyped("name"),
      seat: whatStaffTyped("seat"),
      dic: whatStaffTyped("dic"),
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

export const buyerToSave = (values: BuyerFormValues): DocumentBuyer | null => {
  const dic = values.dic.trim()
  const buyer = DocumentBuyerSchema.safeParse({
    name: values.name.trim(),
    seat: values.seat.trim(),
    dic: dic === "" ? null : dic,
  })
  return buyer.success ? buyer.data : null
}

export const buyerLookupLine = (
  {
    lookup,
    filled,
  }: {
    readonly lookup: BuyerLookup | null
    readonly filled: Partial<BuyerFormValues>
  },
  t: Translate
): string | null => {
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
    readonly ico: Ico | null
    readonly number: number
  }>({ ico: null, number: 0 })

  const lookUp = async (ico: Ico, number: number) => {
    await using run = appRun()
    const answer = await run(lookUpAresIdentity(ico))
    if (number !== latestLookup.current.number) return
    setForm((current) => withRegisterAnswer(current, answer))
  }

  const changeIco = (icoText: string) => {
    const ico = enteredIco(icoText)
    if (ico === latestLookup.current.ico) {
      setForm((current) => ({ ...current, icoText }))
      return
    }
    const number = latestLookup.current.number + 1
    latestLookup.current = { ico, number }
    setForm((current) =>
      withAnotherIco(
        current,
        icoText,
        ico === null ? null : { type: "reading" }
      )
    )
    if (ico !== null) void lookUp(ico, number)
  }

  const changeValue = (value: BuyerField, text: string) => {
    setForm((current) => ({
      ...current,
      values: { ...current.values, [value]: text },
    }))
  }

  return { ...form, changeIco, changeValue }
}
