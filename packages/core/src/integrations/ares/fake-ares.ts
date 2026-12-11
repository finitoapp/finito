import { z } from "zod"

import type { FetchDep } from "../../deps.ts"
import { jsonCodec } from "../../zod-utils.ts"
import {
  ARES_BASE_URL,
  type AresApiDep,
  type AresBusinessAnswer,
  type AresTradeRegisterAnswer,
} from "./ares-client.ts"

export interface FakeAres {
  readonly fetch: (
    input: RequestInfo | URL,
    init?: RequestInit
  ) => Promise<Response | null>
  /** The IČOs whose business was looked up, in order. */
  readonly lookups: ReadonlyArray<string>
  readonly businesses: Map<string, AresBusinessAnswer>
  readonly tradeRegister: Map<string, AresTradeRegisterAnswer>
}

export const fakeAresBusinesses: ReadonlyMap<string, AresBusinessAnswer> =
  new Map([
    [
      "25596641",
      {
        obchodniJmeno: "Lípa Gastro s.r.o.",
        pravniForma: "112",
        dic: "CZ25596641",
        sidlo: {
          nazevObce: "Praha",
          nazevMestskehoObvodu: "Praha 1",
          nazevCastiObce: "Staré Město",
          nazevUlice: "Dlouhá",
          cisloDomovni: 12,
          typCisloDomovni: 1,
          psc: 11000,
          standardizaceAdresy: true,
        },
        seznamRegistraci: {
          stavZdrojeRzp: "AKTIVNI",
          stavZdrojeDph: "AKTIVNI",
        },
        dalsiUdaje: [{ datovyZdroj: "vr", spisovaZnacka: "C 123456/MSPH" }],
      },
    ],
    [
      "73109525",
      {
        obchodniJmeno: "Tomáš Javorek",
        pravniForma: "101",
        sidlo: {
          nazevObce: "Dubová Lhota",
          nazevCastiObce: "Dubová Lhota",
          cisloDomovni: 10,
          typCisloDomovni: 1,
          psc: 39501,
          standardizaceAdresy: true,
        },
        seznamRegistraci: {
          stavZdrojeRzp: "AKTIVNI",
          stavZdrojeDph: "NEEXISTUJICI",
        },
      },
    ],
    [
      "88403173",
      {
        obchodniJmeno: "Firma a.s.",
        pravniForma: "121",
        dic: "CZ88403173",
        sidlo: {
          nazevObce: "Praha",
          nazevMestskehoObvodu: "Praha 1",
          nazevCastiObce: "Staré Město",
          nazevUlice: "Dlouhá",
          cisloDomovni: 1,
          typCisloDomovni: 1,
          psc: 11000,
          standardizaceAdresy: true,
        },
        dalsiUdaje: [{ datovyZdroj: "vr", spisovaZnacka: "B 7654/MSPH" }],
      },
    ],
    [
      "59952890",
      {
        obchodniJmeno: "Javor Catering s.r.o.",
        pravniForma: "112",
        dic: "CZ59952890",
        sidlo: {
          nazevObce: "Brno",
          nazevCastiObce: "Veveří",
          nazevUlice: "Javorová",
          cisloDomovni: 7,
          typCisloDomovni: 1,
          psc: 60200,
          standardizaceAdresy: true,
        },
        seznamRegistraci: { stavZdrojeDph: "ZANIKLY" },
        dalsiUdaje: [{ datovyZdroj: "vr", spisovaZnacka: "C 98765/KSBR" }],
      },
    ],
  ])

const praha2 = {
  nazevObce: "Praha",
  nazevMestskehoObvodu: "Praha 2",
  nazevCastiObce: "Vinohrady",
  typCisloDomovni: 1,
  psc: 12000,
  standardizaceAdresy: true,
}

const vinohradska = { ...praha2, nazevUlice: "Vinohradská", cisloDomovni: 34 }
const belehradska = { ...praha2, nazevUlice: "Bělehradská", cisloDomovni: 7 }

/** Lípa Gastro's two cafés, each listed under every trade run there. */
export const fakeAresTradeRegister: ReadonlyMap<
  string,
  AresTradeRegisterAnswer
> = new Map([
  [
    "25596641",
    {
      zaznamy: [
        {
          zivnosti: [
            {
              provozovny: [
                { sidloProvozovny: vinohradska },
                { sidloProvozovny: belehradska },
              ],
            },
            { provozovny: [{ sidloProvozovny: vinohradska }] },
          ],
        },
      ],
    },
  ],
])

const SearchRequestJson = jsonCodec(
  z.object({
    obchodniJmeno: z.string(),
    pocet: z.int().min(1),
    start: z.int().min(0),
  })
)

/** As ARES matches a name: any case, any diacritics. */
const searchable = (name: string) =>
  name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  })

export const createFakeAres = ({
  baseUrl = ARES_BASE_URL,
  businesses = fakeAresBusinesses,
  tradeRegister = fakeAresTradeRegister,
}: {
  readonly baseUrl?: string
  readonly businesses?: ReadonlyMap<string, AresBusinessAnswer>
  readonly tradeRegister?: ReadonlyMap<string, AresTradeRegisterAnswer>
} = {}): FakeAres => {
  const register = new Map(businesses)
  const trades = new Map(tradeRegister)
  const lookups: string[] = []
  const searchPath = `${baseUrl}/ekonomicke-subjekty/vyhledat`
  const businessPath = `${baseUrl}/ekonomicke-subjekty/`
  const tradesPath = `${baseUrl}/ekonomicke-subjekty-rzp/`
  const notFound = () => jsonResponse({ kod: "NENALEZENO" }, 404)

  return {
    businesses: register,
    tradeRegister: trades,
    lookups,
    fetch: async (input, init) => {
      const url = input instanceof Request ? input.url : String(input)

      if (url === searchPath) {
        const search = z.safeDecode(
          SearchRequestJson,
          await new Request(input, init).text()
        )
        if (!search.success) return jsonResponse({ kod: "CHYBA_VSTUPU" }, 400)
        const { obchodniJmeno, pocet, start } = search.data
        const found = [...register].filter(([, business]) =>
          searchable(business.obchodniJmeno ?? "").includes(
            searchable(obchodniJmeno)
          )
        )
        return jsonResponse({
          pocetCelkem: found.length,
          ekonomickeSubjekty: found
            .slice(start, start + pocet)
            .map(([ico, business]) => ({ ico, ...business })),
        })
      }

      if (url.startsWith(tradesPath)) {
        const ico = url.slice(tradesPath.length)
        const answer = trades.get(ico)
        return answer === undefined
          ? notFound()
          : jsonResponse({ icoId: ico, ...answer })
      }

      if (url.startsWith(businessPath)) {
        const ico = url.slice(businessPath.length)
        lookups.push(ico)
        const business = register.get(ico)
        return business === undefined
          ? notFound()
          : jsonResponse({ ico, ...business })
      }

      return null
    },
  }
}

export const withFakeAres = (
  fetchDep: FetchDep,
  aresApiDep: AresApiDep
): FetchDep => {
  const ares = createFakeAres({ baseUrl: aresApiDep.aresApi.baseUrl })
  return {
    fetch: async (input, init) =>
      (await ares.fetch(input, init)) ?? fetchDep.fetch(input, init),
  }
}
