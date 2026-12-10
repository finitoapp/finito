import { ok, type Task } from "@evolu/common"
import { z } from "zod"
import {
  type FetchDep,
  type FetchError,
  fetchAndValidateJson,
} from "../../deps.ts"
import { defineError } from "../../error.ts"
import {
  type Ico,
  VatNumberSchema,
} from "../../modules/legal-entity/legal-entity-types.ts"
import {
  type RegisteredIdentity,
  soleTraderRegisterEntry,
} from "../../modules/legal-entity/legal-entity-utils.ts"
import { NonEmptyString255Schema } from "../../modules/shared/schema.ts"
import { jsonCodec } from "../../zod-utils.ts"

export const ARES_BASE_URL = "https://ares.gov.cz/ekonomicke-subjekty-v-be/rest"

const ARES_FETCH_TIMEOUT_MS = 5_000

export interface AresApiDep {
  readonly aresApi: {
    readonly baseUrl: string
  }
}

export const createAresApiDep = ({
  baseUrl = ARES_BASE_URL,
}: {
  readonly baseUrl?: string | undefined
} = {}): AresApiDep => ({
  aresApi: {
    baseUrl,
  },
})

const readable = <T extends z.ZodType>(schema: T) =>
  schema.optional().catch(undefined)

const AresAddressSchema = z.object({
  nazevUlice: readable(z.string()),
  cisloDomovni: readable(z.number()),
  typCisloDomovni: readable(z.number()),
  cisloOrientacni: readable(z.number()),
  cisloOrientacniPismeno: readable(z.string()),
  nazevCastiObce: readable(z.string()),
  nazevObce: readable(z.string()),
  nazevMestskehoObvodu: readable(z.string()),
  psc: readable(z.number()),
  standardizaceAdresy: readable(z.boolean()),
})
type AresAddress = z.output<typeof AresAddressSchema>

const AresBusinessSchema = z.object({
  obchodniJmeno: readable(z.string()),
  sidlo: readable(AresAddressSchema),
  dic: readable(z.string()),
  pravniForma: readable(z.string()),
  seznamRegistraci: readable(z.object({ stavZdrojeRzp: readable(z.string()) })),
  dalsiUdaje: readable(
    z.array(
      z.object({
        datovyZdroj: readable(z.string()),
        spisovaZnacka: readable(z.string()),
      })
    )
  ),
})
type AresBusiness = z.output<typeof AresBusinessSchema>
export type AresBusinessAnswer = z.input<typeof AresBusinessSchema>

const registerCourts: Readonly<Record<string, string>> = {
  MSPH: "Městského soudu v Praze",
  KSCB: "Krajského soudu v Českých Budějovicích",
  KSPL: "Krajského soudu v Plzni",
  KSUL: "Krajského soudu v Ústí nad Labem",
  KSHK: "Krajského soudu v Hradci Králové",
  KSBR: "Krajského soudu v Brně",
  KSOS: "Krajského soudu v Ostravě",
}

const naturalPersonLegalForms: ReadonlyArray<string> = ["101", "105", "107"]

const descriptiveNumberType = 1
const evidenceNumberType = 2

const text = (value: string | undefined) => {
  const parsed = NonEmptyString255Schema.safeParse(value)
  return parsed.success ? parsed.data : null
}

const registerEntryOf = (business: AresBusiness) => {
  const file = business.dalsiUdaje?.find(
    (entry) => entry.datovyZdroj === "vr"
  )?.spisovaZnacka
  if (file !== undefined) {
    const [, section, courtCode] = file.match(/^(.+)\/(\w+)$/u) ?? []
    const court =
      courtCode === undefined ? undefined : registerCourts[courtCode]
    return section === undefined || court === undefined
      ? null
      : text(`${section} vedená u ${court}`)
  }
  const tradesAsNaturalPerson =
    naturalPersonLegalForms.includes(business.pravniForma ?? "") &&
    business.seznamRegistraci?.stavZdrojeRzp === "AKTIVNI"
  return tradesAsNaturalPerson ? soleTraderRegisterEntry : null
}

const streetOf = (address: AresAddress) => {
  if (address.cisloDomovni === undefined) return null
  const number =
    address.cisloOrientacni === undefined
      ? `${address.cisloDomovni}`
      : `${address.cisloDomovni}/${address.cisloOrientacni}${address.cisloOrientacniPismeno ?? ""}`
  const isEvidenceNumber = address.typCisloDomovni === evidenceNumberType
  const place =
    address.nazevUlice ??
    (address.nazevCastiObce === address.nazevObce
      ? undefined
      : address.nazevCastiObce)
  if (place === undefined) {
    return text(`${isEvidenceNumber ? "č.ev." : "č.p."} ${number}`)
  }
  return text(
    isEvidenceNumber ? `${place} č.ev. ${number}` : `${place} ${number}`
  )
}

const postalCodeOf = (psc: number) => {
  const digits = String(psc)
  return /^\d{5}$/u.test(digits)
    ? text(`${digits.slice(0, 3)} ${digits.slice(3)}`)
    : null
}

const seatToFill = (seat: AresAddress | undefined) => {
  const numberTypeIsKnown =
    seat?.typCisloDomovni === descriptiveNumberType ||
    seat?.typCisloDomovni === evidenceNumberType
  return seat?.standardizaceAdresy === false || !numberTypeIsKnown
    ? undefined
    : seat
}

const identityOf = (business: AresBusiness): RegisteredIdentity => {
  const seat = seatToFill(business.sidlo)
  const vatNumber = VatNumberSchema.safeParse(business.dic)
  return {
    legalName: text(business.obchodniJmeno),
    addressLine: seat === undefined ? null : streetOf(seat),
    city: text(seat?.nazevMestskehoObvodu ?? seat?.nazevObce),
    postalCode: seat?.psc === undefined ? null : postalCodeOf(seat.psc),
    vatNumber: vatNumber.success ? vatNumber.data : null,
    registerEntry: registerEntryOf(business),
  }
}

const createAresBusinessNotFoundError = defineError("AresBusinessNotFound")<{
  readonly status: number
  readonly responseBody: string
}>()
export type AresBusinessNotFoundError = ReturnType<
  typeof createAresBusinessNotFoundError
>

const createAresHttpError = defineError("AresHttpError")<{
  readonly message: string
  readonly status: number
  readonly responseBody: string
}>()
export type AresHttpError = ReturnType<typeof createAresHttpError>

const createAresApiError = defineError("AresApiError")<{
  readonly message: string
  readonly status: number
  readonly responseBody: string
  readonly cause?: unknown
}>()
export type AresApiError = ReturnType<typeof createAresApiError>

export type AresLookupError =
  | AresBusinessNotFoundError
  | AresHttpError
  | AresApiError
  | FetchError

const AresNotFoundAnswer = jsonCodec(z.object({ kod: z.literal("NENALEZENO") }))

export const lookUpAresIdentity =
  (
    ico: Ico
  ): Task<RegisteredIdentity, AresLookupError, AresApiDep & FetchDep> =>
  async (run) => {
    const business = await run(
      fetchAndValidateJson({
        url: `${run.deps.aresApi.baseUrl}/ekonomicke-subjekty/${ico}`,
        timeoutMs: ARES_FETCH_TIMEOUT_MS,
        schema: AresBusinessSchema,
        onHttpError: ({ status, responseBody }) =>
          status === 404 &&
          z.safeDecode(AresNotFoundAnswer, responseBody).success
            ? createAresBusinessNotFoundError({ status, responseBody })
            : createAresHttpError({
                message: `ARES lookup failed: ${status}`,
                status,
                responseBody,
              }),
        onResponseError: ({ status, responseBody, cause }) =>
          createAresApiError({
            message: "Invalid ARES answer.",
            status,
            responseBody,
            cause,
          }),
      })
    )
    if (!business.ok) return business

    return ok(identityOf(business.value))
  }
