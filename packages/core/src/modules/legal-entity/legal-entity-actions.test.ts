import { testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { z } from "zod"

import { createAresApiDep } from "../../integrations/ares/ares-client.ts"
import {
  createFakeAres,
  type FakeAres,
} from "../../integrations/ares/fake-ares.ts"
import { createTestDateDep } from "../../testing/date-dep.ts"
import {
  testBusinessIdentity as identity,
  issueDocuments,
  offerDocuments,
  testDic,
} from "../../testing/documents.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import { setFeatureEnabled } from "../app-settings/app-settings-actions.ts"
import { configureEet, createEetTestContext } from "../eet/eet-test-fixtures.ts"
import type { EetEic, EetEnvironment } from "../eet/eet-types.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import { runMutationWithCompletion } from "../shared/evolu-utils.ts"
import { type PrintRaster, rasterRowBytes } from "../shared/print-raster.ts"
import { NonEmptyString255 } from "../shared/schema.ts"
import {
  adoptPublishedPublicName,
  enterIco,
  enterIcoFromEetCertificate,
  fillIdentityFromAres,
  removeDocumentImage,
  saveBusinessIdentity,
  saveDocumentImage,
  setGuardedLegalEntity,
  setLegalEntity,
  setLegalEntityPublicName,
  switchDocumentsOff,
  switchDocumentsOn,
} from "./legal-entity-actions.ts"
import { documentImageQuery, legalEntityQuery } from "./legal-entity-queries.ts"
import { Ico } from "./legal-entity-types.ts"
import {
  documentImageId,
  documentImageOf,
  hasHeldIco,
  legalEntityId,
  soleTraderRegisterEntry,
} from "./legal-entity-utils.ts"

describe("legal entity actions", () => {
  test("persists country and VAT-payer status", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))

    await run.ok(setLegalEntity({ country: "CZ", vatPayer: true }))

    await expect
      .poll(() => evolu.loadQuery(legalEntityQuery))
      .toMatchObject([{ country: "CZ", vatPayer: 1 }])

    await run.ok(setLegalEntity({ country: "CZ", vatPayer: false }))

    await expect
      .poll(() => evolu.loadQuery(legalEntityQuery))
      .toMatchObject([{ country: "CZ", vatPayer: 0 }])
  }, 15_000)

  test("supports a never-configured null VAT-payer status", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))

    await run.ok(setLegalEntity({ country: null, vatPayer: null }))

    await expect
      .poll(() => evolu.loadQuery(legalEntityQuery))
      .toMatchObject([{ country: null, vatPayer: null }])
  }, 15_000)

  test("keeps the public name when the country or VAT status changes", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))

    await run.ok(
      setLegalEntityPublicName({ publicName: NonEmptyString255("Linden Café") })
    )
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: true }))

    await expect
      .poll(() => evolu.loadQuery(legalEntityQuery))
      .toMatchObject([
        { country: "CZ", vatPayer: 1, publicName: "Linden Café" },
      ])
  }, 15_000)

  test("adopts the published name only while none is stored", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))

    await run.ok(
      adoptPublishedPublicName({ name: NonEmptyString255("Old Café") })
    )
    await expect
      .poll(() => evolu.loadQuery(legalEntityQuery))
      .toMatchObject([{ publicName: "Old Café" }])

    await run.ok(
      setLegalEntityPublicName({ publicName: NonEmptyString255("Linden Café") })
    )
    await run.ok(
      adoptPublishedPublicName({ name: NonEmptyString255("Old Café") })
    )
    await expect
      .poll(() => evolu.loadQuery(legalEntityQuery))
      .toMatchObject([{ publicName: "Linden Café" }])
  }, 15_000)
})

const switchedOnAt = new Date("2027-03-15T09:05:00Z")
const oneDayMs = 24 * 60 * 60 * 1000

const createDocumentsTest = async () => {
  const testEvolu = await createEvoluTest()
  const clock = createTestDateDep(switchedOnAt)
  const run = testCreateRun({ ...evoluTestDeps(testEvolu.evolu), ...clock })
  return {
    evolu: testEvolu.evolu,
    clock,
    run,
    [Symbol.asyncDispose]: async () => {
      await run[Symbol.asyncDispose]()
      await testEvolu[Symbol.asyncDispose]()
    },
  }
}

describe("business identity", () => {
  test("saves only the values given and keeps the others", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))

    await run.ok(setLegalEntity({ country: "CZ", vatPayer: false }))
    await run.orThrow(saveBusinessIdentity(identity))
    await run.orThrow(
      saveBusinessIdentity({
        legalNameAddition: NonEmptyString255("Hospoda U Lípy"),
        seatTown: NonEmptyString255("Praha"),
      })
    )

    await expect
      .poll(() => evolu.loadQuery(legalEntityQuery))
      .toMatchObject([
        {
          ...identity,
          country: "CZ",
          vatPayer: 0,
          legalNameAddition: "Hospoda U Lípy",
          seatTown: "Praha",
          dic: null,
          documentsIssuedFrom: null,
        },
      ])
  }, 15_000)

  test("keeps the IČO it holds when a save brings another or none, so only entering an IČO replaces the business", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    await run.orThrow(saveBusinessIdentity(identity))

    await expect(
      run(saveBusinessIdentity({ ico: Ico("73109525") }))
    ).resolves.toMatchObject({ ok: false, error: { type: "HeldIcoKept" } })
    await expect(
      run(saveBusinessIdentity({ ico: null }))
    ).resolves.toMatchObject({ ok: false, error: { type: "HeldIcoKept" } })

    await expect(evolu.loadQuery(legalEntityQuery)).resolves.toMatchObject([
      { ...identity },
    ])
  }, 15_000)

  test("saves a sole trader's register entry as the offered sentence", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))

    await run.orThrow(
      saveBusinessIdentity({ registerEntry: soleTraderRegisterEntry })
    )

    await expect
      .poll(() => evolu.loadQuery(legalEntityQuery))
      .toMatchObject([
        { registerEntry: "Fyzická osoba zapsaná v živnostenském rejstříku" },
      ])
  }, 15_000)
})

describe("an identity that has held an IČO", () => {
  test("has held one from its first IČO and still has once the IČO is cleared", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const heldIco = async () =>
      hasHeldIco((await evolu.loadQuery(legalEntityQuery))[0])

    await run.orThrow(saveBusinessIdentity({ legalName: identity.legalName }))
    expect(await heldIco()).toBe(false)

    await run.orThrow(saveBusinessIdentity({ ico: identity.ico }))
    await expect.poll(heldIco).toBe(true)

    await run.orThrow(enterIco(null))
    await expect
      .poll(() => evolu.loadQuery(legalEntityQuery))
      .toMatchObject([{ ico: null }])
    expect(await heldIco()).toBe(true)
  }, 15_000)

  test("counts an identity typed before it was remembered as having held its IČO, also once the IČO is cleared", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const heldIco = async () =>
      hasHeldIco((await evolu.loadQuery(legalEntityQuery))[0])
    evolu.upsert(
      "legalEntity",
      { id: legalEntityId, ico: identity.ico },
      { owner: evolu.appOwner }
    )
    await expect
      .poll(() => evolu.loadQuery(legalEntityQuery))
      .toMatchObject([{ ico: identity.ico }])

    expect(await heldIco()).toBe(true)

    await run.orThrow(enterIco(null))
    await expect
      .poll(() => evolu.loadQuery(legalEntityQuery))
      .toMatchObject([{ ico: null }])
    expect(await heldIco()).toBe(true)
  }, 15_000)
})

type Evolu = EvoluDep["evolu"]

const lipaGastro = Ico("25596641")
const addition = NonEmptyString255("Hospoda U Lípy")
const placeName = NonEmptyString255("U Lípy")
const soleTrader = Ico("73109525")

const createAresTest = async ({
  ares = createFakeAres(),
}: {
  readonly ares?: FakeAres
} = {}) => {
  const testEvolu = await createEvoluTest()
  const run = testCreateRun({
    ...evoluTestDeps(testEvolu.evolu),
    ...createTestDateDep(switchedOnAt),
    ...createAresApiDep(),
    fetch: async (input: RequestInfo | URL) =>
      (await ares.fetch(input)) ?? new Response("offline", { status: 503 }),
  })
  return {
    evolu: testEvolu.evolu,
    run,
    [Symbol.asyncDispose]: async () => {
      await run[Symbol.asyncDispose]()
      await testEvolu[Symbol.asyncDispose]()
    },
  }
}

const businessValuesOf = async (evolu: Evolu) => {
  const [entity] = await evolu.loadQuery(legalEntityQuery)
  return {
    ico: entity?.ico,
    legalName: entity?.legalName,
    legalNameAddition: entity?.legalNameAddition,
    seatStreet: entity?.seatStreet,
    seatTown: entity?.seatTown,
    seatPostalCode: entity?.seatPostalCode,
    dic: entity?.dic,
    registerEntry: entity?.registerEntry,
  }
}

const lipaGastroIdentity = {
  ico: lipaGastro,
  legalName: "Lípa Gastro s.r.o.",
  legalNameAddition: null,
  seatStreet: "Dlouhá 12",
  seatTown: "Praha 1",
  seatPostalCode: "110 00",
  dic: "CZ25596641",
  registerEntry: "C 123456 vedená u Městského soudu v Praze",
}

const noBusinessValues = {
  legalName: null,
  legalNameAddition: null,
  seatStreet: null,
  seatTown: null,
  seatPostalCode: null,
  dic: null,
  registerEntry: null,
}

describe("filling the identity from ARES", () => {
  test("fills only empty values, in one answer naming them, and offers a value that differs", async () => {
    await using test = await createAresTest()
    const { evolu, run } = test
    await run.orThrow(
      saveBusinessIdentity({ seatStreet: NonEmptyString255("Dlouha 12") })
    )
    await run.orThrow(enterIco(lipaGastro))

    const answer = await run.orThrow(fillIdentityFromAres(lipaGastro))

    expect(answer).toEqual({
      filled: [
        "legalName",
        "seatTown",
        "seatPostalCode",
        "dic",
        "registerEntry",
      ],
      offered: { seatStreet: "Dlouhá 12" },
    })
    await expect
      .poll(() => businessValuesOf(evolu))
      .toEqual({
        ...lipaGastroIdentity,
        seatStreet: "Dlouha 12",
      })
  }, 15_000)

  test("replaces the values when the merchant takes every offer", async () => {
    await using test = await createAresTest()
    const { evolu, run } = test
    await run.orThrow(
      saveBusinessIdentity({
        legalName: NonEmptyString255("Lipa Gastro"),
        seatStreet: NonEmptyString255("Dlouha 12"),
      })
    )
    await run.orThrow(enterIco(lipaGastro))
    const { offered } = await run.orThrow(fillIdentityFromAres(lipaGastro))

    await run.orThrow(saveBusinessIdentity(offered))

    await expect.poll(() => businessValuesOf(evolu)).toEqual(lipaGastroIdentity)
  }, 15_000)

  test("leaves nothing of the first business once another IČO is entered and looked up", async () => {
    await using test = await createAresTest()
    const { evolu, run } = test
    await run.orThrow(enterIco(lipaGastro))
    await run.orThrow(fillIdentityFromAres(lipaGastro))
    await run.orThrow(saveBusinessIdentity({ legalNameAddition: addition }))
    await run.ok(setLegalEntityPublicName({ publicName: placeName }))

    await run.orThrow(enterIco(soleTrader))
    await run.orThrow(fillIdentityFromAres(soleTrader))

    await expect
      .poll(() => businessValuesOf(evolu))
      .toEqual({
        ico: soleTrader,
        legalName: "Tomáš Javorek",
        seatStreet: "č.p. 10",
        seatTown: "Dubová Lhota",
        seatPostalCode: "395 01",
        dic: null,
        registerEntry: soleTraderRegisterEntry,
        legalNameAddition: null,
      })
    await expect(evolu.loadQuery(legalEntityQuery)).resolves.toMatchObject([
      { publicName: placeName },
    ])
  }, 15_000)

  test("clears the first business's values before another IČO is looked up, so a register that does not answer leaves them empty", async () => {
    const ares = createFakeAres()
    await using test = await createAresTest({ ares })
    const { evolu, run } = test
    await run.orThrow(enterIco(lipaGastro))
    await run.orThrow(fillIdentityFromAres(lipaGastro))
    ares.businesses.clear()

    await run.orThrow(enterIco(soleTrader))
    await expect(run(fillIdentityFromAres(soleTrader))).resolves.toMatchObject({
      ok: false,
      error: { type: "AresBusinessNotFound" },
    })

    await expect
      .poll(() => businessValuesOf(evolu))
      .toEqual({ ico: soleTrader, ...noBusinessValues })
  }, 15_000)

  test("clears the business's values with the IČO", async () => {
    await using test = await createAresTest()
    const { evolu, run } = test
    await run.orThrow(enterIco(lipaGastro))
    await run.orThrow(fillIdentityFromAres(lipaGastro))
    await run.orThrow(saveBusinessIdentity({ legalNameAddition: addition }))
    await run.ok(setLegalEntityPublicName({ publicName: placeName }))

    await run.orThrow(enterIco(null))

    await expect
      .poll(() => businessValuesOf(evolu))
      .toEqual({ ico: null, ...noBusinessValues })
    await expect(evolu.loadQuery(legalEntityQuery)).resolves.toMatchObject([
      { publicName: placeName },
    ])
  }, 15_000)

  test("writes nothing of an answer for an IČO that another one replaced while ARES was asked", async () => {
    const ares = createFakeAres()
    const released = Promise.withResolvers<void>()
    await using test = await createAresTest({
      ares: {
        ...ares,
        fetch: async (input) => {
          await released.promise
          return await ares.fetch(input)
        },
      },
    })
    const { evolu, run } = test
    await run.orThrow(enterIco(lipaGastro))
    const answerForLipaGastro = run(fillIdentityFromAres(lipaGastro))

    await run.orThrow(enterIco(soleTrader))
    released.resolve()

    await expect(answerForLipaGastro).resolves.toEqual({
      ok: true,
      value: { filled: [], offered: {} },
    })
    await expect
      .poll(() => businessValuesOf(evolu))
      .toEqual({ ico: soleTrader, ...noBusinessValues })
  }, 15_000)

  test("refuses another IČO and a cleared one while documents are on", async () => {
    await using test = await createAresTest()
    const { evolu, run } = test
    await issueDocuments(run, { vatPayer: false })

    await expect(run(enterIco(soleTrader))).resolves.toMatchObject({
      ok: false,
      error: { type: "IcoLockedWhileDocumentsOn" },
    })
    await expect(run(enterIco(null))).resolves.toMatchObject({
      ok: false,
      error: { type: "IcoLockedWhileDocumentsOn" },
    })
    await expect(businessValuesOf(evolu)).resolves.toMatchObject({
      ico: identity.ico,
      legalName: identity.legalName,
    })
  }, 15_000)
})

const productionEetUrl = "https://eet-production.invalid/eet/services"

const icoTakenFromEet = async ({
  eic,
  environment = "production",
}: {
  readonly eic: string
  readonly environment?: EetEnvironment
}) => {
  await using context = await createEetTestContext({
    productionUrl: productionEetUrl,
  })
  await configureEet(context, { eic: eic as EetEic, environment })
  await using run = testCreateRun(context.deps)
  const entered = await run.ok(enterIcoFromEetCertificate())
  const [entity] = await context.deps.evolu.loadQuery(legalEntityQuery)
  return { entered, ico: entity?.ico ?? null }
}

const deliverIdentity = async (from: Evolu, to: Evolu) => {
  const [row] = await from.loadQuery(legalEntityQuery)
  if (row === undefined) throw new Error("No identity to deliver.")
  const {
    createdAt: _createdAt,
    updatedAt: _updatedAt,
    isDeleted: _isDeleted,
    ownerId: _ownerId,
    ...columns
  } = row
  to.upsert("legalEntity", columns, { owner: to.appOwner })
  await expect.poll(() => to.loadQuery(legalEntityQuery)).toHaveLength(1)
}

describe("the IČO from the EET certificate", () => {
  test("enters the IČO of a company's EIČ while it reports to EET in production", async () => {
    await expect(icoTakenFromEet({ eic: "CZ25596641" })).resolves.toEqual({
      entered: "25596641",
      ico: "25596641",
    })
  }, 30_000)

  test("takes nothing from an EIČ of CZ and 10 digits", async () => {
    await expect(icoTakenFromEet({ eic: "CZ9999999999" })).resolves.toEqual({
      entered: null,
      ico: null,
    })
  }, 30_000)

  test("takes nothing from 8 digits that fail the IČO check", async () => {
    await expect(icoTakenFromEet({ eic: "CZ25596642" })).resolves.toEqual({
      entered: null,
      ico: null,
    })
  }, 30_000)

  test("takes nothing in the playground", async () => {
    await expect(
      icoTakenFromEet({ eic: "CZ25596641", environment: "playground" })
    ).resolves.toEqual({ entered: null, ico: null })
  }, 30_000)

  test("takes nothing again once the merchant cleared it, on this device or another", async () => {
    await using thisDevice = await createEetTestContext({
      productionUrl: productionEetUrl,
    })
    await using anotherDevice = await createEetTestContext({
      productionUrl: productionEetUrl,
    })
    await configureEet(thisDevice, {
      eic: "CZ25596641" as EetEic,
      environment: "production",
    })
    await configureEet(anotherDevice, {
      eic: "CZ25596641" as EetEic,
      environment: "production",
    })
    await using run = testCreateRun(thisDevice.deps)
    await run.ok(enterIcoFromEetCertificate())
    await run.orThrow(enterIco(null))

    await expect(run.ok(enterIcoFromEetCertificate())).resolves.toBeNull()

    await deliverIdentity(thisDevice.deps.evolu, anotherDevice.deps.evolu)
    await using anotherRun = testCreateRun(anotherDevice.deps)
    await expect(
      anotherRun.ok(enterIcoFromEetCertificate())
    ).resolves.toBeNull()
    await expect(
      anotherDevice.deps.evolu.loadQuery(legalEntityQuery)
    ).resolves.toMatchObject([{ ico: null }])
  }, 30_000)
})

describe("documents switch", () => {
  test("records the moment it is switched on, clears it when off and records a new one when on again", async () => {
    await using documents = await createDocumentsTest()
    const { evolu, clock, run } = documents

    await offerDocuments(run, { vatPayer: false })
    await run.orThrow(saveBusinessIdentity(identity))

    await run.orThrow(switchDocumentsOn())
    await expect
      .poll(() => evolu.loadQuery(legalEntityQuery))
      .toMatchObject([{ documentsIssuedFrom: switchedOnAt.getTime() }])

    await run.ok(switchDocumentsOff())
    await expect
      .poll(() => evolu.loadQuery(legalEntityQuery))
      .toMatchObject([{ documentsIssuedFrom: null }])

    clock.advance(oneDayMs)
    await run.orThrow(switchDocumentsOn())
    await expect
      .poll(() => evolu.loadQuery(legalEntityQuery))
      .toMatchObject([
        { documentsIssuedFrom: switchedOnAt.getTime() + oneDayMs },
      ])
  }, 15_000)

  test("keeps the earlier moment when switched on while already on", async () => {
    await using documents = await createDocumentsTest()
    const { evolu, clock, run } = documents

    await offerDocuments(run, { vatPayer: false })
    await run.orThrow(saveBusinessIdentity(identity))
    await run.orThrow(switchDocumentsOn())

    clock.advance(oneDayMs)
    await run.orThrow(switchDocumentsOn())

    await expect(evolu.loadQuery(legalEntityQuery)).resolves.toMatchObject([
      { documentsIssuedFrom: switchedOnAt.getTime() },
    ])
  }, 15_000)

  test("refuses to switch on while the identity is incomplete", async () => {
    await using documents = await createDocumentsTest()
    const { evolu, run } = documents

    await offerDocuments(run, { vatPayer: true })
    await run.orThrow(saveBusinessIdentity({ ...identity, ico: null }))

    await expect(run(switchDocumentsOn())).resolves.toMatchObject({
      ok: false,
      error: { type: "IdentityIncomplete", missing: ["ico", "dic"] },
    })
    await expect
      .poll(() => evolu.loadQuery(legalEntityQuery))
      .toMatchObject([{ documentsIssuedFrom: null }])
  }, 15_000)

  test("refuses a save that empties a required value while documents are on", async () => {
    await using documents = await createDocumentsTest()
    const { evolu, run } = documents

    await offerDocuments(run, { vatPayer: true })
    await run.orThrow(saveBusinessIdentity({ ...identity, dic: testDic }))
    await run.orThrow(switchDocumentsOn())

    await expect(
      run(saveBusinessIdentity({ dic: null }))
    ).resolves.toMatchObject({
      ok: false,
      error: { type: "IdentityValueEmptied", emptied: ["dic"] },
    })
    await run.orThrow(
      saveBusinessIdentity({ seatStreet: NonEmptyString255("Lipová 14") })
    )

    await expect
      .poll(() => evolu.loadQuery(legalEntityQuery))
      .toMatchObject([{ dic: "CZ25596641", seatStreet: "Lipová 14" }])
  }, 15_000)

  test("takes a save that fills one of two values another device emptied", async () => {
    await using documents = await createDocumentsTest()
    const { evolu, run } = documents

    await offerDocuments(run, { vatPayer: false })
    await run.orThrow(saveBusinessIdentity(identity))
    await run.orThrow(switchDocumentsOn())
    evolu.upsert(
      "legalEntity",
      { id: legalEntityId, seatStreet: null, seatTown: null },
      { owner: evolu.appOwner }
    )
    await expect
      .poll(() => evolu.loadQuery(legalEntityQuery))
      .toMatchObject([{ seatStreet: null, seatTown: null }])

    await run.orThrow(
      saveBusinessIdentity({ seatStreet: NonEmptyString255("Lipová 14") })
    )

    await expect
      .poll(() => evolu.loadQuery(legalEntityQuery))
      .toMatchObject([{ seatStreet: "Lipová 14", seatTown: null }])
  }, 15_000)

  test("refuses becoming a VAT payer without a DIČ while documents are on", async () => {
    await using documents = await createDocumentsTest()
    const { evolu, run } = documents

    await offerDocuments(run, { vatPayer: false })
    await run.orThrow(saveBusinessIdentity(identity))
    await run.orThrow(switchDocumentsOn())

    await expect(
      run(setGuardedLegalEntity({ country: "CZ", vatPayer: true }))
    ).resolves.toMatchObject({
      ok: false,
      error: { type: "VatPayerWithoutDic" },
    })
    await expect
      .poll(() => evolu.loadQuery(legalEntityQuery))
      .toMatchObject([{ vatPayer: 0 }])
  }, 15_000)

  test("refuses a change of the country while documents are on", async () => {
    await using documents = await createDocumentsTest()
    const { evolu, run } = documents

    await offerDocuments(run, { vatPayer: false })
    await run.orThrow(saveBusinessIdentity(identity))
    await run.orThrow(switchDocumentsOn())

    await expect(
      run(setGuardedLegalEntity({ country: "SK", vatPayer: false }))
    ).resolves.toMatchObject({ ok: false, error: { type: "DocumentsAreOn" } })
    await expect
      .poll(() => evolu.loadQuery(legalEntityQuery))
      .toMatchObject([{ country: "CZ" }])

    await run.ok(switchDocumentsOff())
    await run.orThrow(setGuardedLegalEntity({ country: "SK", vatPayer: false }))
    await expect
      .poll(() => evolu.loadQuery(legalEntityQuery))
      .toMatchObject([{ country: "SK" }])
  }, 15_000)

  test("refuses nothing where the documents section does not show", async () => {
    await using documents = await createDocumentsTest()
    const { evolu, run } = documents

    await offerDocuments(run, { vatPayer: false })
    await run.orThrow(saveBusinessIdentity(identity))
    await run.orThrow(switchDocumentsOn())
    await run.ok(setFeatureEnabled("taxDocumentsEnabled", false))

    await run.orThrow(setGuardedLegalEntity({ country: "SK", vatPayer: true }))
    await run.orThrow(setGuardedLegalEntity({ country: "CZ", vatPayer: true }))

    await expect
      .poll(() => evolu.loadQuery(legalEntityQuery))
      .toMatchObject([
        {
          country: "CZ",
          vatPayer: 1,
          dic: null,
          documentsIssuedFrom: switchedOnAt.getTime(),
        },
      ])
  }, 15_000)
})

const stripedRaster = (width: number, height: number): PrintRaster => ({
  width,
  height,
  dots: new Uint8Array(rasterRowBytes(width) * height).fill(0b11001100),
})

const storedRaster = (width: number, height: number, bytes: number) => ({
  width,
  height,
  dots: z.util.uint8ArrayToBase64(new Uint8Array(bytes)),
})

const imageTheAccountReads = async (evolu: EvoluDep["evolu"]) =>
  documentImageOf((await evolu.loadQuery(documentImageQuery))[0])

describe("the documents' image", () => {
  test("reads back whole, and a later choice replaces it whole", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))

    await run.orThrow(saveDocumentImage(stripedRaster(384, 240)))
    await expect
      .poll(() => imageTheAccountReads(evolu))
      .toEqual(stripedRaster(384, 240))

    await run.orThrow(saveDocumentImage(stripedRaster(200, 100)))
    await expect
      .poll(() => imageTheAccountReads(evolu))
      .toEqual(stripedRaster(200, 100))
  }, 15_000)

  test.each([
    { above: "the paper's 384 dots", width: 385, height: 10 },
    { above: "240 dots of height", width: 10, height: 241 },
  ])(
    "refuses a raster above $above and keeps the image it had",
    async ({ width, height }) => {
      await using testEvolu = await createEvoluTest()
      const { evolu } = testEvolu
      await using run = testCreateRun(evoluTestDeps(evolu))
      await run.orThrow(saveDocumentImage(stripedRaster(200, 100)))

      const saved = await run(saveDocumentImage(stripedRaster(width, height)))

      expect(saved).toEqual({
        ok: false,
        error: { type: "DocumentImageTooLarge" },
      })
      await expect
        .poll(() => imageTheAccountReads(evolu))
        .toEqual(stripedRaster(200, 100))
    },
    15_000
  )

  test.each([
    { stored: "385 dots wide", raster: storedRaster(385, 1, 49) },
    { stored: "241 dots high", raster: storedRaster(8, 241, 241) },
    {
      stored: "more dots than its 384 by 240 hold",
      raster: storedRaster(384, 240, 48 * 240 + 3),
    },
  ])(
    "reads an image another device stored $stored as no image",
    async ({ raster }) => {
      await using testEvolu = await createEvoluTest()
      const { evolu } = testEvolu
      await using run = testCreateRun(evoluTestDeps(evolu))

      await runMutationWithCompletion((options) =>
        run.deps.evolu.upsert(
          "documentImage",
          { id: documentImageId, rasterJson: JSON.stringify(raster) },
          { ...options, owner: run.deps.evoluOwner }
        )
      )

      await expect
        .poll(() => evolu.loadQuery(documentImageQuery))
        .toMatchObject([{ rasterJson: JSON.stringify(raster) }])
      expect(await imageTheAccountReads(evolu)).toBeNull()
    },
    15_000
  )

  test("reads an image another device stored within the cap", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))

    await runMutationWithCompletion((options) =>
      run.deps.evolu.upsert(
        "documentImage",
        {
          id: documentImageId,
          rasterJson: JSON.stringify(storedRaster(384, 240, 48 * 240)),
        },
        { ...options, owner: run.deps.evoluOwner }
      )
    )

    await expect
      .poll(() => imageTheAccountReads(evolu))
      .toEqual({
        width: 384,
        height: 240,
        dots: new Uint8Array(48 * 240),
      })
  }, 15_000)

  test("is gone once removed", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    await run.orThrow(saveDocumentImage(stripedRaster(200, 100)))

    await run.ok(removeDocumentImage())

    await expect.poll(() => imageTheAccountReads(evolu)).toBeNull()
  }, 15_000)
})
