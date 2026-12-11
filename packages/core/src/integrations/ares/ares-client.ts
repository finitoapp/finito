import { err, ok, sqliteFalse, sqliteTrue, type Task } from "@evolu/common"
import { z } from "zod"
import {
  type FetchDep,
  type FetchError,
  fetchAndValidateJson,
} from "../../deps.ts"
import { defineError } from "../../error.ts"
import {
  type Ico,
  IcoSchema,
  VatNumberSchema,
} from "../../modules/legal-entity/legal-entity-types.ts"
import {
  type RegisteredIdentity,
  soleTraderRegisterEntry,
} from "../../modules/legal-entity/legal-entity-utils.ts"
import {
  formatPostalAddress,
  type PostalAddress,
} from "../../modules/shared/postal-address.ts"
import {
  type NonEmptyString255,
  NonEmptyString255Schema,
} from "../../modules/shared/schema.ts"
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
  seznamRegistraci: readable(
    z.object({
      stavZdrojeRzp: readable(z.string()),
      stavZdrojeDph: readable(z.string()),
    })
  ),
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

const activeInSource = "AKTIVNI"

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
    business.seznamRegistraci?.stavZdrojeRzp === activeInSource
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

const standardAddress = (address: AresAddress | undefined) => {
  const numberTypeIsKnown =
    address?.typCisloDomovni === descriptiveNumberType ||
    address?.typCisloDomovni === evidenceNumberType
  return address?.standardizaceAdresy === false || !numberTypeIsKnown
    ? undefined
    : address
}

const cityOf = (address: AresAddress | undefined) =>
  text(address?.nazevMestskehoObvodu ?? address?.nazevObce)

/** The sídlo's rules, read for any address ARES holds: a premises' too. */
const addressOf = (address: AresAddress | undefined) => {
  const standard = standardAddress(address)
  return {
    addressLine: standard === undefined ? null : streetOf(standard),
    city: cityOf(standard),
    postalCode: standard?.psc === undefined ? null : postalCodeOf(standard.psc),
  }
}

/**
 * ARES's VAT source lists a VAT payer and an identified person alike, both
 * active and with a DIČ (business-identity/0006), so active reads as a
 * payer. A payer is read only with a DIČ to stand on.
 */
const vatPayerOf = (business: AresBusiness, hasVatNumber: boolean) => {
  const status = business.seznamRegistraci?.stavZdrojeDph
  if (status === undefined) return null
  if (status !== activeInSource) return sqliteFalse
  return hasVatNumber ? sqliteTrue : null
}

const identityOf = (business: AresBusiness): RegisteredIdentity => {
  const vatNumber = VatNumberSchema.safeParse(business.dic)
  return {
    legalName: text(business.obchodniJmeno),
    ...addressOf(business.sidlo),
    vatNumber: vatNumber.success ? vatNumber.data : null,
    vatPayer: vatPayerOf(business, vatNumber.success),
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

const askAres =
  <TSchema extends z.ZodType>({
    path,
    init,
    schema,
  }: {
    readonly path: string
    readonly init?: RequestInit
    readonly schema: TSchema
  }): Task<z.output<TSchema>, AresLookupError, AresApiDep & FetchDep> =>
  async (run) =>
    await run(
      fetchAndValidateJson({
        url: `${run.deps.aresApi.baseUrl}/${path}`,
        init,
        timeoutMs: ARES_FETCH_TIMEOUT_MS,
        schema,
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

export const lookUpAresIdentity =
  (
    ico: Ico
  ): Task<RegisteredIdentity, AresLookupError, AresApiDep & FetchDep> =>
  async (run) => {
    const business = await run(
      askAres({
        path: `ekonomicke-subjekty/${ico}`,
        schema: AresBusinessSchema,
      })
    )
    if (!business.ok) return business

    return ok(identityOf(business.value))
  }

const AresTradeRegisterSchema = z.object({
  zaznamy: readable(
    z.array(
      z.object({
        zivnosti: readable(
          z.array(
            z.object({
              datumZaniku: readable(z.string()),
              provozovny: readable(
                z.array(
                  z.object({
                    platnostDo: readable(z.string()),
                    sidloProvozovny: readable(AresAddressSchema),
                  })
                )
              ),
            })
          )
        ),
      })
    )
  ),
})
export type AresTradeRegisterAnswer = z.input<typeof AresTradeRegisterSchema>

/** A premises' address as the trade register holds it, every part filled. */
export interface AresPremisesAddress extends PostalAddress {
  readonly addressLine: NonEmptyString255
  readonly city: NonEmptyString255
  readonly postalCode: NonEmptyString255
}

export type AresPremisesError = AresHttpError | AresApiError | FetchError

/**
 * The distinct addresses of the premises (provozovny) of the business's
 * trades in the trade register (RŽP), read by the sídlo's rules. A business
 * outside the register has none.
 * ponytail: any end date counts as ended, even one still ahead, and an
 * interrupted trade's premises still show; compare with the date once a
 * merchant meets either.
 */
export const lookUpAresPremises =
  (
    ico: Ico
  ): Task<
    ReadonlyArray<AresPremisesAddress>,
    AresPremisesError,
    AresApiDep & FetchDep
  > =>
  async (run) => {
    const register = await run(
      askAres({
        path: `ekonomicke-subjekty-rzp/${ico}`,
        schema: AresTradeRegisterSchema,
      })
    )
    if (!register.ok) {
      return register.error.type === "AresBusinessNotFound"
        ? ok([])
        : err(register.error)
    }

    const addresses = (register.value.zaznamy ?? [])
      .flatMap((record) => record.zivnosti ?? [])
      .filter((trade) => trade.datumZaniku === undefined)
      .flatMap((trade) => trade.provozovny ?? [])
      .filter((premises) => premises.platnostDo === undefined)
      .flatMap((premises): ReadonlyArray<AresPremisesAddress> => {
        const { addressLine, city, postalCode } = addressOf(
          premises.sidloProvozovny
        )
        return addressLine === null || city === null || postalCode === null
          ? []
          : [{ addressLine, city, postalCode }]
      })
    return ok([
      ...new Map(
        addresses.map((address) => [formatPostalAddress(address), address])
      ).values(),
    ])
  }

const AresSearchSchema = z.object({
  ekonomickeSubjekty: readable(
    z.array(
      z.object({
        ico: readable(z.string()),
        obchodniJmeno: readable(z.string()),
        sidlo: readable(AresAddressSchema),
      })
    )
  ),
})

export interface AresSearchHit {
  readonly registrationNumber: Ico
  readonly legalName: NonEmptyString255
  readonly city: NonEmptyString255 | null
}

const aresSearchHits = 10
export const shortestSearchedName = 3

const createAresSearchNameTooShortError = defineError(
  "AresSearchNameTooShort"
)()
export type AresSearchNameTooShortError = ReturnType<
  typeof createAresSearchNameTooShortError
>

const createAresSearchTooBroadError = defineError("AresSearchTooBroad")()
export type AresSearchTooBroadError = ReturnType<
  typeof createAresSearchTooBroadError
>

export type AresSearchError =
  | AresSearchNameTooShortError
  | AresSearchTooBroadError
  | AresHttpError
  | AresApiError
  | FetchError

const AresTooManyResultsAnswer = jsonCodec(
  z.object({ subKod: z.literal("VYSTUP_PRILIS_MNOHO_VYSLEDKU") })
)

/**
 * Up to 10 businesses whose name holds the given one, as ARES matches it
 * (any case, any diacritics). Only the name leaves the device, and only on
 * the merchant's press: ARES restricts repeated identical queries. ARES
 * refuses a name that matches more than 1,000 businesses.
 */
export const searchAresBusinesses =
  (
    name: string
  ): Task<
    ReadonlyArray<AresSearchHit>,
    AresSearchError,
    AresApiDep & FetchDep
  > =>
  async (run) => {
    const searched = name.trim()
    if (searched.length < shortestSearchedName) {
      return err(createAresSearchNameTooShortError())
    }

    const found = await run(
      askAres({
        path: "ekonomicke-subjekty/vyhledat",
        init: {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            obchodniJmeno: searched,
            pocet: aresSearchHits,
            start: 0,
          }),
        },
        schema: AresSearchSchema,
      })
    )
    if (!found.ok) {
      const { error } = found
      if (error.type === "AresBusinessNotFound") return ok([])
      if (
        error.type === "AresHttpError" &&
        z.safeDecode(AresTooManyResultsAnswer, error.responseBody).success
      ) {
        return err(createAresSearchTooBroadError())
      }
      return err(error)
    }

    return ok(
      (found.value.ekonomickeSubjekty ?? []).flatMap(
        (hit): ReadonlyArray<AresSearchHit> => {
          const registrationNumber = IcoSchema.safeParse(hit.ico)
          const legalName = text(hit.obchodniJmeno)
          return registrationNumber.success && legalName !== null
            ? [
                {
                  registrationNumber: registrationNumber.data,
                  legalName,
                  city: cityOf(hit.sidlo),
                },
              ]
            : []
        }
      )
    )
  }
