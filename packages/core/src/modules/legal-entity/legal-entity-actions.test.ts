import { testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"

import { createTestDateDep } from "../../testing/date-dep.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import {
  completeOnboarding,
  setFeatureEnabled,
} from "../app-settings/app-settings-actions.ts"
import {
  defaultPaymentMethod,
  defaultPaymentMethodOrder,
} from "../app-settings/app-settings-utils.ts"
import { NonEmptyString255 } from "../shared/schema.ts"
import {
  adoptPublishedPublicName,
  saveBusinessIdentity,
  setGuardedLegalEntity,
  setLegalEntity,
  setLegalEntityPublicName,
  switchDocumentsOff,
  switchDocumentsOn,
} from "./legal-entity-actions.ts"
import { legalEntityQuery } from "./legal-entity-queries.ts"
import { Dic, Ico } from "./legal-entity-types.ts"
import { legalEntityId, soleTraderRegisterEntry } from "./legal-entity-utils.ts"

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

const identity = {
  legalName: NonEmptyString255("Lípa Gastro s.r.o."),
  seatStreet: NonEmptyString255("Lipová 12"),
  seatTown: NonEmptyString255("Brno"),
  seatPostalCode: NonEmptyString255("602 00"),
  ico: Ico("25596641"),
  registerEntry: NonEmptyString255("C 123456 vedená u Městského soudu v Praze"),
}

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

type DocumentsTestRun = Awaited<ReturnType<typeof createDocumentsTest>>["run"]

const offerDocuments = async (
  run: DocumentsTestRun,
  account: { readonly vatPayer: boolean }
) => {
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
    await run.orThrow(
      saveBusinessIdentity({ ...identity, dic: Dic("CZ25596641") })
    )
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
