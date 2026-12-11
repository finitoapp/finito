import { sqliteFalse, sqliteTrue, testCreateRun } from "@evolu/common"
import { afterEach, describe, expect, test, vi } from "vitest"

import type { FetchDep } from "../../deps.ts"
import { Ico } from "../../modules/legal-entity/legal-entity-types.ts"
import { soleTraderRegisterEntry } from "../../modules/legal-entity/legal-entity-utils.ts"
import {
  ARES_BASE_URL,
  type AresApiDep,
  type AresBusinessAnswer,
  type AresTradeRegisterAnswer,
  createAresApiDep,
  lookUpAresIdentity,
  lookUpAresPremises,
  searchAresBusinesses,
} from "./ares-client.ts"
import { createFakeAres, type FakeAres } from "./fake-ares.ts"

const ico = Ico("25596641")

const company = {
  obchodniJmeno: "Lípa Gastro s.r.o.",
  pravniForma: "112",
  dic: "CZ25596641",
  sidlo: {
    nazevObce: "Praha",
    nazevMestskehoObvodu: "Praha 4",
    nazevCastiObce: "Krč",
    nazevUlice: "Habrová",
    cisloDomovni: 2318,
    cisloOrientacni: 9,
    typCisloDomovni: 1,
    psc: 14000,
    standardizaceAdresy: true,
  },
  seznamRegistraci: { stavZdrojeRzp: "AKTIVNI" },
  dalsiUdaje: [{ datovyZdroj: "vr", spisovaZnacka: "C 123456/MSPH" }],
} satisfies AresBusinessAnswer

const naturalPerson = {
  obchodniJmeno: "Tomáš Javorek",
  pravniForma: "101",
  sidlo: {
    nazevObce: "Brno",
    nazevCastiObce: "Veveří",
    nazevUlice: "Lipová",
    cisloDomovni: 1442,
    typCisloDomovni: 1,
    psc: 60200,
    standardizaceAdresy: true,
  },
} satisfies AresBusinessAnswer

const answeredBy = (ares: FakeAres) =>
  ({
    ...createAresApiDep(),
    fetch: async (input: RequestInfo | URL, init?: RequestInit) =>
      (await ares.fetch(input, init)) ??
      new Response("offline", { status: 503 }),
  }) satisfies AresApiDep & FetchDep

const identityOf = async (business: AresBusinessAnswer) => {
  const ares = createFakeAres({ businesses: new Map([[ico, business]]) })
  await using run = testCreateRun(answeredBy(ares))
  return await run.orThrow(lookUpAresIdentity(ico))
}

const seatOf = async (seat: AresBusinessAnswer["sidlo"]) => {
  const identity = await identityOf({ ...naturalPerson, sidlo: seat })
  return {
    street: identity.addressLine,
    town: identity.city,
    postalCode: identity.postalCode,
  }
}

describe("lookUpAresIdentity", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  test("fills a company's name, sídlo, DIČ and register entry", async () => {
    await expect(identityOf(company)).resolves.toEqual({
      legalName: "Lípa Gastro s.r.o.",
      addressLine: "Habrová 2318/9",
      city: "Praha 4",
      postalCode: "140 00",
      vatNumber: "CZ25596641",
      vatPayer: null,
      registerEntry: "C 123456 vedená u Městského soudu v Praze",
    })
  })

  test.each([
    { code: "MSPH", court: "Městského soudu v Praze" },
    { code: "KSCB", court: "Krajského soudu v Českých Budějovicích" },
    { code: "KSPL", court: "Krajského soudu v Plzni" },
    { code: "KSUL", court: "Krajského soudu v Ústí nad Labem" },
    { code: "KSHK", court: "Krajského soudu v Hradci Králové" },
    { code: "KSBR", court: "Krajského soudu v Brně" },
    { code: "KSOS", court: "Krajského soudu v Ostravě" },
  ])("names a file at $code as kept at the $court", async ({ code, court }) => {
    const identity = await identityOf({
      ...company,
      dalsiUdaje: [{ datovyZdroj: "vr", spisovaZnacka: `B 4711/${code}` }],
    })

    expect(identity.registerEntry).toBe(`B 4711 vedená u ${court}`)
  })

  test("fills no register entry for a court outside the register courts", async () => {
    const identity = await identityOf({
      ...company,
      dalsiUdaje: [{ datovyZdroj: "vr", spisovaZnacka: "C 123456/XYZ" }],
    })

    expect(identity.registerEntry).toBeNull()
    expect(identity.legalName).toBe("Lípa Gastro s.r.o.")
  })

  test("writes the sole trader's sentence for a natural person in the trade register", async () => {
    const identity = await identityOf({
      ...naturalPerson,
      seznamRegistraci: { stavZdrojeRzp: "AKTIVNI" },
    })

    expect(identity.registerEntry).toBe(soleTraderRegisterEntry)
  })

  test("takes the file of a natural person in both registers", async () => {
    const identity = await identityOf({
      ...naturalPerson,
      seznamRegistraci: { stavZdrojeRzp: "AKTIVNI" },
      dalsiUdaje: [{ datovyZdroj: "vr", spisovaZnacka: "A 12345/KSBR" }],
    })

    expect(identity.registerEntry).toBe(
      "A 12345 vedená u Krajského soudu v Brně"
    )
  })

  test("fills the name and the sídlo of a natural person outside the trade register, and no register entry", async () => {
    await expect(identityOf(naturalPerson)).resolves.toEqual({
      legalName: "Tomáš Javorek",
      addressLine: "Lipová 1442",
      city: "Brno",
      postalCode: "602 00",
      vatNumber: null,
      vatPayer: null,
      registerEntry: null,
    })
  })

  test("leaves the DIČ empty where ARES holds none and fills the rest", async () => {
    const { dic: _dic, ...withoutDic } = company

    await expect(identityOf(withoutDic)).resolves.toMatchObject({
      legalName: "Lípa Gastro s.r.o.",
      addressLine: "Habrová 2318/9",
      vatNumber: null,
      registerEntry: "C 123456 vedená u Městského soudu v Praze",
    })
  })

  test("takes the town of a statutory city, not the city part", async () => {
    const brno = {
      ...naturalPerson.sidlo,
      nazevMestskeCastiObvodu: "Brno-střed",
    }

    await expect(seatOf(brno)).resolves.toEqual({
      street: "Lipová 1442",
      town: "Brno",
      postalCode: "602 00",
    })
  })

  test("writes a village's street with the number", async () => {
    await expect(
      seatOf({
        nazevObce: "Habrová",
        nazevCastiObce: "Habrová",
        nazevUlice: "Zahradní",
        cisloDomovni: 101,
        typCisloDomovni: 1,
        psc: 68301,
        standardizaceAdresy: true,
      })
    ).resolves.toEqual({
      street: "Zahradní 101",
      town: "Habrová",
      postalCode: "683 01",
    })
  })

  test("writes the part of a village without streets with the number, and č.p. where the part is named as the village", async () => {
    const village = {
      nazevObce: "Dubová Lhota",
      cisloDomovni: 10,
      typCisloDomovni: 1,
      psc: 39501,
      standardizaceAdresy: true,
    }

    await expect(
      seatOf({ ...village, nazevCastiObce: "Javoří" })
    ).resolves.toMatchObject({ street: "Javoří 10", town: "Dubová Lhota" })
    await expect(
      seatOf({ ...village, nazevCastiObce: "Dubová Lhota" })
    ).resolves.toMatchObject({ street: "č.p. 10", town: "Dubová Lhota" })
  })

  test("writes an orientation number with its letter", async () => {
    await expect(
      seatOf({
        ...naturalPerson.sidlo,
        cisloOrientacni: 7,
        cisloOrientacniPismeno: "a",
      })
    ).resolves.toMatchObject({ street: "Lipová 1442/7a" })
  })

  test("marks an evidence number with č.ev.", async () => {
    await expect(
      seatOf({
        nazevObce: "Dubová Lhota",
        nazevCastiObce: "Dubová Lhota",
        cisloDomovni: 12,
        typCisloDomovni: 2,
        psc: 39501,
        standardizaceAdresy: true,
      })
    ).resolves.toMatchObject({ street: "č.ev. 12" })
    await expect(
      seatOf({ ...naturalPerson.sidlo, typCisloDomovni: 2 })
    ).resolves.toMatchObject({ street: "Lipová č.ev. 1442" })
  })

  test("fills no address whose house number is neither a číslo popisné nor a číslo evidenční", async () => {
    const noAddress = { street: null, town: null, postalCode: null }

    await expect(
      seatOf({ ...naturalPerson.sidlo, typCisloDomovni: 3 })
    ).resolves.toEqual(noAddress)
    await expect(
      seatOf({ ...naturalPerson.sidlo, typCisloDomovni: 9 })
    ).resolves.toEqual(noAddress)
  })

  test("takes the sídlo, never a delivery address that differs from it", async () => {
    const withDeliveryAddress = {
      ...company,
      adresaDorucovaci: {
        radekAdresy1: "Poštovní přihrádka 7",
        radekAdresy2: "602 00 Brno",
      },
    }

    await expect(identityOf(withDeliveryAddress)).resolves.toMatchObject({
      addressLine: "Habrová 2318/9",
      city: "Praha 4",
      postalCode: "140 00",
    })
  })

  test("fills no address ARES holds only as text", async () => {
    const textOnly = {
      textovaAdresa: "Habrová 2318/9, Krč, 14000 Praha 4",
      standardizaceAdresy: false,
    }

    const identity = await identityOf({ ...company, sidlo: textOnly })

    expect(identity).toMatchObject({
      legalName: "Lípa Gastro s.r.o.",
      addressLine: null,
      city: null,
      postalCode: null,
    })
  })

  test("fills what it can read when ARES adds a field or answers one in another shape", async () => {
    const answerInAnotherShape = {
      ...company,
      pravniForma: 112,
      novyUdaj: { kod: "X" },
    } as unknown as AresBusinessAnswer

    await expect(identityOf(answerInAnotherShape)).resolves.toMatchObject({
      legalName: "Lípa Gastro s.r.o.",
      addressLine: "Habrová 2318/9",
      registerEntry: "C 123456 vedená u Městského soudu v Praze",
    })
  })

  test.each([
    { status: "AKTIVNI", vatPayer: sqliteTrue },
    { status: "ZANIKLY", vatPayer: sqliteFalse },
    { status: "NEEXISTUJICI", vatPayer: sqliteFalse },
  ])(
    "reads the VAT source $status as vatPayer $vatPayer",
    async ({ status, vatPayer }) => {
      const identity = await identityOf({
        ...company,
        seznamRegistraci: { stavZdrojeDph: status },
      })

      expect(identity).toMatchObject({ vatNumber: "CZ25596641", vatPayer })
    }
  )

  test("reads no VAT status where ARES gives none, or an active one without a DIČ", async () => {
    const { dic: _dic, ...withoutDic } = company

    await expect(identityOf(company)).resolves.toMatchObject({
      vatPayer: null,
    })
    await expect(
      identityOf({
        ...withoutDic,
        seznamRegistraci: { stavZdrojeDph: "AKTIVNI" },
      })
    ).resolves.toMatchObject({ vatNumber: null, vatPayer: null })
  })

  test("sends ARES the IČO alone, in a GET straight to the register", async () => {
    const requests: Array<{
      readonly url: string
      readonly init: RequestInit | undefined
    }> = []
    const ares = createFakeAres()
    await using run = testCreateRun({
      ...createAresApiDep(),
      fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
        requests.push({ url: String(input), init })
        return (await ares.fetch(input)) ?? new Response(null, { status: 503 })
      },
    })

    await run.orThrow(lookUpAresIdentity(ico))

    expect(requests).toEqual([
      {
        url: `${ARES_BASE_URL}/ekonomicke-subjekty/25596641`,
        init: { signal: expect.any(AbortSignal) },
      },
    ])
  })

  test("says ARES holds no business when it answers that it found none", async () => {
    await using run = testCreateRun(
      answeredBy(createFakeAres({ businesses: new Map() }))
    )

    await expect(run(lookUpAresIdentity(ico))).resolves.toMatchObject({
      ok: false,
      error: { type: "AresBusinessNotFound", status: 404 },
    })
  })

  test("fails without an answer after 5 seconds", async () => {
    vi.useFakeTimers()
    await using run = testCreateRun({
      ...createAresApiDep(),
      fetch: (_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new Error("aborted"))
          )
        }),
    })

    const lookup = run(lookUpAresIdentity(ico))
    await vi.advanceTimersByTimeAsync(5_000)

    await expect(lookup).resolves.toMatchObject({
      ok: false,
      error: { type: "FetchError" },
    })
  })
})

const ended = "2024-06-30"

const premisesAt = (
  street: string,
  extra: Partial<NonNullable<AresBusinessAnswer["sidlo"]>> = {}
) => ({
  sidloProvozovny: {
    nazevObce: "Praha",
    nazevMestskehoObvodu: "Praha 2",
    nazevCastiObce: "Vinohrady",
    nazevUlice: street,
    cisloDomovni: 1200,
    cisloOrientacni: 34,
    typCisloDomovni: 1,
    psc: 12000,
    standardizaceAdresy: true,
    ...extra,
  },
})

const premisesOf = async (tradeRegister: AresTradeRegisterAnswer) => {
  const ares = createFakeAres({
    tradeRegister: new Map([[ico, tradeRegister]]),
  })
  await using run = testCreateRun(answeredBy(ares))
  return await run.orThrow(lookUpAresPremises(ico))
}

describe("lookUpAresPremises", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  test("lists each address of the active premises of the active trades once", async () => {
    await expect(
      premisesOf({
        zaznamy: [
          {
            zivnosti: [
              {
                provozovny: [
                  premisesAt("Vinohradská"),
                  premisesAt("Bělehradská"),
                  { ...premisesAt("Korunní"), platnostDo: ended },
                ],
              },
              { provozovny: [premisesAt("Vinohradská")] },
              { datumZaniku: ended, provozovny: [premisesAt("Slezská")] },
            ],
          },
        ],
      })
    ).resolves.toEqual([
      {
        addressLine: "Vinohradská 1200/34",
        city: "Praha 2",
        postalCode: "120 00",
      },
      {
        addressLine: "Bělehradská 1200/34",
        city: "Praha 2",
        postalCode: "120 00",
      },
    ])
  })

  test("reads a premises' address by the sídlo's rules and leaves out one it cannot read", async () => {
    await expect(
      premisesOf({
        zaznamy: [
          {
            zivnosti: [
              {
                provozovny: [
                  premisesAt("Vinohradská", { typCisloDomovni: 2 }),
                  premisesAt("Korunní", { typCisloDomovni: 3 }),
                  premisesAt("Slezská", { standardizaceAdresy: false }),
                  premisesAt("Mánesova", { psc: undefined }),
                ],
              },
            ],
          },
        ],
      })
    ).resolves.toEqual([
      {
        addressLine: "Vinohradská č.ev. 1200/34",
        city: "Praha 2",
        postalCode: "120 00",
      },
    ])
  })

  test("lists no premises for a business the trade register does not hold or one without premises", async () => {
    await using run = testCreateRun(
      answeredBy(createFakeAres({ tradeRegister: new Map() }))
    )

    await expect(run.orThrow(lookUpAresPremises(ico))).resolves.toEqual([])
    await expect(
      premisesOf({ zaznamy: [{ zivnosti: [{}] }] })
    ).resolves.toEqual([])
  })

  test("sends ARES the IČO alone, in a GET straight to the trade register", async () => {
    const requests: Array<{
      readonly url: string
      readonly init: RequestInit | undefined
    }> = []
    const ares = createFakeAres()
    await using run = testCreateRun({
      ...createAresApiDep(),
      fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
        requests.push({ url: String(input), init })
        return (
          (await ares.fetch(input, init)) ?? new Response(null, { status: 503 })
        )
      },
    })

    await run.orThrow(lookUpAresPremises(ico))

    expect(requests).toEqual([
      {
        url: `${ARES_BASE_URL}/ekonomicke-subjekty-rzp/25596641`,
        init: { signal: expect.any(AbortSignal) },
      },
    ])
  })

  test("fails without an answer after 5 seconds, as the search does", async () => {
    vi.useFakeTimers()
    await using run = testCreateRun({
      ...createAresApiDep(),
      fetch: (_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new Error("aborted"))
          )
        }),
    })

    const premises = run(lookUpAresPremises(ico))
    const search = run(searchAresBusinesses("Lípa"))
    await vi.advanceTimersByTimeAsync(5_000)

    await expect(premises).resolves.toMatchObject({
      ok: false,
      error: { type: "FetchError" },
    })
    await expect(search).resolves.toMatchObject({
      ok: false,
      error: { type: "FetchError" },
    })
  })
})

describe("searchAresBusinesses", () => {
  interface SearchRequest {
    readonly url: string
    readonly method: string
    readonly contentType: string | null
    readonly body: string
  }

  const searchDeps = (answer: () => Response, requests: SearchRequest[] = []) =>
    ({
      ...createAresApiDep(),
      fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
        const request = new Request(input, init)
        requests.push({
          url: request.url,
          method: request.method,
          contentType: request.headers.get("content-type"),
          body: await request.text(),
        })
        return answer()
      },
    }) satisfies AresApiDep & FetchDep

  const answer =
    (body: unknown, status = 200) =>
    () =>
      new Response(JSON.stringify(body), { status })

  test("finds up to 10 businesses by name, sending ARES the name alone, with each one's IČO, name and town", async () => {
    const requests: SearchRequest[] = []
    await using run = testCreateRun(
      searchDeps(
        answer({
          pocetCelkem: 2,
          ekonomickeSubjekty: [
            { ico: "25596641", ...company },
            { ico: "73109525", ...naturalPerson },
          ],
        }),
        requests
      )
    )

    await expect(
      run.orThrow(searchAresBusinesses("  Lípa  "))
    ).resolves.toEqual([
      {
        registrationNumber: "25596641",
        legalName: "Lípa Gastro s.r.o.",
        city: "Praha 4",
      },
      {
        registrationNumber: "73109525",
        legalName: "Tomáš Javorek",
        city: "Brno",
      },
    ])
    expect(requests).toEqual([
      {
        url: `${ARES_BASE_URL}/ekonomicke-subjekty/vyhledat`,
        method: "POST",
        contentType: "application/json",
        body: JSON.stringify({ obchodniJmeno: "Lípa", pocet: 10, start: 0 }),
      },
    ])
  })

  test("leaves out a hit without a valid IČO or a name, and keeps one without a town", async () => {
    await using run = testCreateRun(
      searchDeps(
        answer({
          ekonomickeSubjekty: [
            { ...company, icoId: "ARES_00409757" },
            { ...company, ico: "25596642" },
            { ico: "25596641" },
            { ico: "73109525", obchodniJmeno: "Tomáš Javorek" },
          ],
        })
      )
    )

    await expect(run.orThrow(searchAresBusinesses("Javorek"))).resolves.toEqual(
      [
        {
          registrationNumber: "73109525",
          legalName: "Tomáš Javorek",
          city: null,
        },
      ]
    )
  })

  test("refuses a name shorter than 3 characters without asking ARES", async () => {
    const requests: SearchRequest[] = []
    await using run = testCreateRun(
      searchDeps(answer({ ekonomickeSubjekty: [] }), requests)
    )

    await expect(run(searchAresBusinesses(" Lí "))).resolves.toMatchObject({
      ok: false,
      error: { type: "AresSearchNameTooShort" },
    })
    expect(requests).toEqual([])
  })

  test("says the name matches too many businesses when ARES refuses it as too broad", async () => {
    await using run = testCreateRun(
      searchDeps(
        answer(
          {
            kod: "CHYBA_VSTUPU",
            popis: "Zadaný dotaz vrací příliš mnoho výsledků.",
            subKod: "VYSTUP_PRILIS_MNOHO_VYSLEDKU",
          },
          400
        )
      )
    )

    await expect(run(searchAresBusinesses("s.r.o."))).resolves.toMatchObject({
      ok: false,
      error: { type: "AresSearchTooBroad" },
    })
  })

  test("finds nothing for a name ARES does not know", async () => {
    await using run = testCreateRun(
      searchDeps(answer({ pocetCelkem: 0, ekonomickeSubjekty: [] }))
    )

    await expect(
      run.orThrow(searchAresBusinesses("Neznámý podnik"))
    ).resolves.toEqual([])
  })
})
