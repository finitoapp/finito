import type { FetchDep } from "../../deps.ts"
import {
  ARES_BASE_URL,
  type AresApiDep,
  type AresBusinessAnswer,
} from "./ares-client.ts"

export interface FakeAres {
  readonly fetch: (input: RequestInfo | URL) => Promise<Response | null>
  readonly lookups: ReadonlyArray<string>
  readonly businesses: Map<string, AresBusinessAnswer>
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
        seznamRegistraci: { stavZdrojeRzp: "AKTIVNI" },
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
        seznamRegistraci: { stavZdrojeRzp: "AKTIVNI" },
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
        dalsiUdaje: [{ datovyZdroj: "vr", spisovaZnacka: "C 98765/KSBR" }],
      },
    ],
  ])

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  })

export const createFakeAres = ({
  baseUrl = ARES_BASE_URL,
  businesses = fakeAresBusinesses,
}: {
  readonly baseUrl?: string
  readonly businesses?: ReadonlyMap<string, AresBusinessAnswer>
} = {}): FakeAres => {
  const register = new Map(businesses)
  const lookups: string[] = []
  const businessPath = `${baseUrl}/ekonomicke-subjekty/`

  return {
    businesses: register,
    lookups,
    fetch: async (input) => {
      const url = input instanceof Request ? input.url : String(input)
      if (!url.startsWith(businessPath)) return null

      const ico = url.slice(businessPath.length)
      lookups.push(ico)
      const business = register.get(ico)
      return business === undefined
        ? jsonResponse({ kod: "NENALEZENO" }, 404)
        : jsonResponse({ ico, ...business })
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
      (await ares.fetch(input)) ?? fetchDep.fetch(input, init),
  }
}
