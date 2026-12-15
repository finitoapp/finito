import { taxDocumentNumberSeries } from "@payky/core/modules/tax-document/tax-document"
import { expect, test } from "vitest"
import { z } from "zod"
import {
  documentNumberDigitsCodec,
  resetOptions,
  yearFormatOptions,
} from "./document-number-format-options.ts"

test("each toggle offers exactly the values the series row accepts", () => {
  const values = (options: ReadonlyArray<{ readonly value: string }>) =>
    options.map((option) => option.value).sort()
  expect(values(yearFormatOptions)).toEqual(
    [...taxDocumentNumberSeries.yearFormat.unwrap().options].sort()
  )
  expect(values(resetOptions)).toEqual(
    [...taxDocumentNumberSeries.reset.unwrap().options].sort()
  )
})

test("the digits field takes 1 to 12 digits and nothing else", () => {
  const decode = (text: string) =>
    z.safeDecode(documentNumberDigitsCodec, text).success
  expect(decode("1")).toBe(true)
  expect(decode(" 12 ")).toBe(true)
  expect(decode("0")).toBe(false)
  expect(decode("13")).toBe(false)
  expect(decode("1e1")).toBe(false)
  expect(decode("")).toBe(false)
})
