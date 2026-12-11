// @vitest-environment jsdom
import { type Query, type Row, testCreateRun } from "@evolu/common"
import { useEvoluQueryFor } from "@payky/app-shared/use-evolu-query-for"
import { createDateDep } from "@payky/core/deps"
import type { EvoluSchema } from "@payky/core/evolu/schema"
import { createAresApiDep } from "@payky/core/integrations/ares/ares-client"
import {
  createFakeAres,
  type FakeAres,
} from "@payky/core/integrations/ares/fake-ares"
import {
  configureEet,
  createEetTestContext,
} from "@payky/core/modules/eet/eet-test-fixtures"
import type { EetEic } from "@payky/core/modules/eet/eet-types"
import {
  saveBusinessIdentity,
  setLegalEntity,
} from "@payky/core/modules/legal-entity/legal-entity-actions"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import {
  Ico,
  VatNumber,
} from "@payky/core/modules/legal-entity/legal-entity-types"
import { legalEntityId } from "@payky/core/modules/legal-entity/legal-entity-utils"
import type { EvoluDep } from "@payky/core/modules/shared/evolu-deps"
import { NonEmptyString255 } from "@payky/core/modules/shared/schema"
import { createInProcessLockManager } from "@payky/core/runtime/in-process-lock-manager"
import { issueDocuments } from "@payky/core/testing/documents"
import { createEvoluTest } from "@payky/core/testing/evolu"
import { evoluTestDeps } from "@payky/core/testing/evolu-deps"
import { act, Suspense } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { DocumentsSection } from "./documents-section.tsx"

type Evolu = EvoluDep["evolu"]

Object.defineProperty(navigator, "locks", {
  value: createInProcessLockManager(),
  configurable: true,
})

const state = vi.hoisted(() => ({
  appRun: (): unknown => undefined,
  evolu: undefined as unknown,
  agrees: true,
  questions: [] as Array<{ readonly description: unknown }>,
  toasts: [] as string[],
}))

vi.mock("@/hooks/use-app-run.ts", () => ({ useAppRun: () => state.appRun }))
vi.mock("@/hooks/use-evolu-query.ts", () => ({
  useEvoluQuery: <R extends Row>(query: Query<EvoluSchema, R>) =>
    useEvoluQueryFor(state.evolu as Evolu, query),
}))
vi.mock("@/hooks/use-translation.ts", () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, string>) =>
      params === undefined ? key : `${key} ${Object.values(params).join(" ")}`,
  }),
}))
vi.mock("@/hooks/use-locale.ts", () => ({ useLocale: () => "cs-CZ" }))
vi.mock("sonner", () => ({
  toast: {
    error: (message: string) => {
      state.toasts.push(message)
    },
  },
}))
vi.mock("@/hooks/use-confirm-dialog.ts", () => ({
  useConfirmDialog:
    () => async (question: { readonly description: unknown }) => {
      state.questions.push(question)
      return state.agrees
    },
}))
vi.mock("@/features/shared/use-documents-overview.ts", () => ({
  useDocumentsOverview: () => ({ marks: new Map(), stillWaiting: 0 }),
}))

const lipaGastro = Ico("25596641")
const soleTrader = Ico("73109525")

function OpenSection({ evolu }: { readonly evolu: Evolu }) {
  const [legalEntity] = useEvoluQueryFor(evolu, legalEntityQuery).data
  return legalEntity === undefined ? null : (
    <DocumentsSection legalEntity={legalEntity} issuesDocuments={false} />
  )
}

describe("DocumentsSection and ARES", () => {
  let root: Root | null = null
  const container = document.body.appendChild(document.createElement("div"))

  beforeEach(() => {
    ;(
      globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true
    state.agrees = true
    state.questions = []
    state.toasts = []
  })

  afterEach(async () => {
    await act(async () => {
      root?.unmount()
    })
    root = null
  })

  const runs = { started: 0, finished: 0 }

  const runsAgainst = (evolu: Evolu, ares: Pick<FakeAres, "fetch">) => {
    const deps = {
      ...evoluTestDeps(evolu),
      ...createDateDep(),
      ...createAresApiDep(),
      fetch: async (input: RequestInfo | URL, init?: RequestInit) =>
        (await ares.fetch(input, init)) ??
        new Response("offline", { status: 503 }),
    }
    runs.started = 0
    runs.finished = 0
    state.appRun = () => {
      runs.started += 1
      return new Proxy(testCreateRun(deps), {
        get: (run, property, receiver) =>
          property === Symbol.asyncDispose
            ? async () => {
                await run[Symbol.asyncDispose]()
                runs.finished += 1
              }
            : Reflect.get(run, property, receiver),
      })
    }
    return deps
  }

  const everyRunSettled = async () => {
    await vi.waitFor(() => expect(runs.finished).toBe(runs.started))
  }

  const openSection = async (evolu: Evolu) => {
    state.evolu = evolu
    root = createRoot(container)
    await act(async () => {
      root?.render(
        <Suspense fallback={null}>
          <OpenSection evolu={evolu} />
        </Suspense>
      )
    })
    await vi.waitFor(() =>
      expect(container.textContent).toContain("settings.documents.title")
    )
    await act(async () => {
      await evolu.loadQuery(legalEntityQuery)
    })
  }

  const field = (label: string) => {
    const labelElement = [...container.querySelectorAll("label")].find(
      (element) => element.textContent === label
    )
    const input = document.getElementById(labelElement?.htmlFor ?? "")
    if (!(input instanceof HTMLInputElement)) throw new Error(label)
    return input
  }

  const button = (text: string) => {
    const found = [...container.querySelectorAll("button")].find(
      (element) => element.textContent === text
    )
    if (found === undefined) throw new Error(text)
    return found
  }

  const enter = async (label: string, value: string) => {
    const input = field(label)
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value"
      )?.set?.call(input, value)
      input.dispatchEvent(new Event("input", { bubbles: true }))
    })
    await act(async () => {
      input.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
      )
    })
  }

  const press = async (text: string) => {
    await act(async () => {
      button(text).click()
    })
  }

  const takeOffer = async (value: string) => {
    const offer = [...container.querySelectorAll("p")].find(
      (element) =>
        element.textContent === `settings.documents.aresOffer ${value}`
    )
    const take = offer?.parentElement?.querySelector("button")
    if (take === null || take === undefined) throw new Error(value)
    await act(async () => {
      take.click()
    })
  }

  test("asks ARES nothing on opening an identity that holds an IČO, and once when the merchant reads it again", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const ares = createFakeAres()
    await using run = testCreateRun(runsAgainst(evolu, ares))
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: false }))
    await run.orThrow(saveBusinessIdentity({ registrationNumber: lipaGastro }))

    await openSection(evolu)
    expect(ares.lookups).toEqual([])

    await press("settings.documents.aresReadAgain")

    await vi.waitFor(() =>
      expect(field("settings.documents.legalName").value).toBe(
        "Lípa Gastro s.r.o."
      )
    )
    expect(ares.lookups).toEqual(["25596641"])
  })

  test("asks ARES nothing when an IČO arrives by sync while the section is open", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const ares = createFakeAres()
    await using run = testCreateRun(runsAgainst(evolu, ares))
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: false }))
    await openSection(evolu)

    await act(async () => {
      evolu.upsert(
        "legalEntityCz",
        { id: legalEntityId, registrationNumber: soleTrader },
        { owner: evolu.appOwner }
      )
    })

    await vi.waitFor(() =>
      expect(field("settings.documents.registrationNumber").value).toBe(
        "73109525"
      )
    )
    expect(ares.lookups).toEqual([])
  })

  test("asks ARES once when the merchant enters an IČO, and says what it filled", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const ares = createFakeAres()
    await using run = testCreateRun(runsAgainst(evolu, ares))
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: false }))
    await openSection(evolu)

    await enter("settings.documents.registrationNumber", "25596641")

    await vi.waitFor(() =>
      expect(container.textContent).toContain(
        "settings.documents.aresFilled settings.documents.legalName, settings.documents.addressLine, settings.documents.city, settings.documents.postalCode, settings.documents.vatNumber, settings.profile.vatPayer, settings.documents.registerEntry"
      )
    )
    await vi.waitFor(() =>
      expect(field("settings.documents.registerEntry").value).toBe(
        "C 123456 vedená u Městského soudu v Praze"
      )
    )
    expect(state.questions).toEqual([])
    expect(ares.lookups).toEqual(["25596641"])
  })

  test("asks ARES once when the EET certificate's IČO is entered on opening, and says where the IČO came from", async () => {
    await using context = await createEetTestContext({
      productionUrl: "https://eet-production.invalid/eet/services",
    })
    await configureEet(context, {
      eic: "CZ25596641" as EetEic,
      environment: "production",
    })
    const { evolu } = context.deps
    const ares = createFakeAres()
    await using run = testCreateRun(runsAgainst(evolu, ares))
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: false }))

    await openSection(evolu)

    await vi.waitFor(() =>
      expect(field("settings.documents.legalName").value).toBe(
        "Lípa Gastro s.r.o."
      )
    )
    expect(field("settings.documents.registrationNumber").value).toBe(
      "25596641"
    )
    expect(container.textContent).toContain(
      "settings.documents.registrationNumberFromEetCertificate"
    )
    expect(ares.lookups).toEqual(["25596641"])
  })

  test("asks before another IČO replaces the first, and keeps everything when the merchant does not agree", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const ares = createFakeAres()
    await using run = testCreateRun(runsAgainst(evolu, ares))
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: false }))
    await run.orThrow(
      saveBusinessIdentity({
        registrationNumber: lipaGastro,
        legalName: NonEmptyString255("Lípa Gastro s.r.o."),
      })
    )
    await openSection(evolu)
    state.agrees = false

    await enter("settings.documents.registrationNumber", "73109525")

    await vi.waitFor(() =>
      expect(state.questions).toEqual([
        {
          title: "settings.documents.replaceRegistrationNumber.title",
          description:
            "settings.documents.replaceRegistrationNumber.description 25596641",
          confirmLabel: "settings.documents.replaceRegistrationNumber.confirm",
          cancelLabel: "settings.documents.replaceRegistrationNumber.cancel",
          variant: "destructive",
        },
      ])
    )
    await vi.waitFor(() =>
      expect(field("settings.documents.registrationNumber").value).toBe(
        "25596641"
      )
    )
    expect(field("settings.documents.legalName").value).toBe(
      "Lípa Gastro s.r.o."
    )
    expect(ares.lookups).toEqual([])
  })

  test("clears the first business and asks ARES once for the new IČO once the merchant agrees", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const ares = createFakeAres()
    await using run = testCreateRun(runsAgainst(evolu, ares))
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: false }))
    await run.orThrow(saveBusinessIdentity({ registrationNumber: lipaGastro }))
    await openSection(evolu)
    await press("settings.documents.aresReadAgain")
    await vi.waitFor(() =>
      expect(field("settings.documents.vatNumber").value).toBe("CZ25596641")
    )

    await enter("settings.documents.registrationNumber", "73109525")

    await vi.waitFor(() =>
      expect(field("settings.documents.legalName").value).toBe("Tomáš Javorek")
    )
    expect(field("settings.documents.vatNumber").value).toBe("")
    expect(state.questions).toHaveLength(1)
    expect(ares.lookups).toEqual(["25596641", "73109525"])
  })

  test("asks before the IČO is cleared and clears the business with it", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const ares = createFakeAres()
    await using run = testCreateRun(runsAgainst(evolu, ares))
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: false }))
    await run.orThrow(
      saveBusinessIdentity({
        registrationNumber: lipaGastro,
        legalName: NonEmptyString255("Lípa Gastro s.r.o."),
      })
    )
    await openSection(evolu)

    await enter("settings.documents.registrationNumber", "")

    await vi.waitFor(() =>
      expect(field("settings.documents.legalName").value).toBe("")
    )
    expect(field("settings.documents.registrationNumber").value).toBe("")
    expect(state.questions).toHaveLength(1)
    expect(ares.lookups).toEqual([])
  })

  test("offers a value that differs beside its field and takes it", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const ares = createFakeAres()
    await using run = testCreateRun(runsAgainst(evolu, ares))
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: false }))
    await run.orThrow(
      saveBusinessIdentity({
        registrationNumber: lipaGastro,
        addressLine: NonEmptyString255("Dlouha 12"),
      })
    )
    await openSection(evolu)

    await press("settings.documents.aresReadAgain")
    await vi.waitFor(() =>
      expect(container.textContent).toContain(
        "settings.documents.aresOffer Dlouhá 12"
      )
    )
    expect(field("settings.documents.addressLine").value).toBe("Dlouha 12")

    await press("settings.documents.aresTakeAll")

    await vi.waitFor(() =>
      expect(field("settings.documents.addressLine").value).toBe("Dlouhá 12")
    )
    expect(container.textContent).not.toContain("settings.documents.aresOffer")
  })

  test("offers the VAT status ARES holds beside an identity with a DIČ and takes it", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const ares = createFakeAres()
    await using run = testCreateRun(runsAgainst(evolu, ares))
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: false }))
    await run.orThrow(
      saveBusinessIdentity({
        registrationNumber: lipaGastro,
        vatNumber: VatNumber("CZ25596641"),
      })
    )
    await openSection(evolu)

    await press("settings.documents.aresReadAgain")
    await vi.waitFor(() =>
      expect(container.textContent).toContain(
        "settings.documents.aresOffer settings.business.aresVatPayer"
      )
    )

    await takeOffer("settings.business.aresVatPayer")

    await expect
      .poll(() => evolu.loadQuery(legalEntityQuery))
      .toMatchObject([{ vatPayer: 1 }])
    await vi.waitFor(() =>
      expect(container.textContent).not.toContain(
        "settings.business.aresVatPayer"
      )
    )
  })

  test("refuses another IČO while documents are on and says to switch them off first, without asking", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const ares = createFakeAres()
    await using run = testCreateRun(runsAgainst(evolu, ares))
    await issueDocuments(run, { vatPayer: false })
    await openSection(evolu)

    await enter("settings.documents.registrationNumber", "73109525")

    await vi.waitFor(() =>
      expect(field("settings.documents.registrationNumber").value).toBe(
        "25596641"
      )
    )
    expect(state.toasts).toEqual([
      "settings.documents.switchOffToChangeRegistrationNumber",
    ])
    expect(state.questions).toEqual([])
    expect(ares.lookups).toEqual([])
  })

  test("does not claim the values match while it offers a moved street, and says so once the street is taken", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const ares = createFakeAres()
    await using run = testCreateRun(runsAgainst(evolu, ares))
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: false }))
    await run.orThrow(
      saveBusinessIdentity({
        registrationNumber: lipaGastro,
        legalName: NonEmptyString255("Lípa Gastro s.r.o."),
        addressLine: NonEmptyString255("Lipová 12"),
        city: NonEmptyString255("Praha 1"),
        postalCode: NonEmptyString255("110 00"),
        vatNumber: VatNumber("CZ25596641"),
        registerEntry: NonEmptyString255(
          "C 123456 vedená u Městského soudu v Praze"
        ),
      })
    )
    await openSection(evolu)

    await press("settings.documents.aresReadAgain")

    await vi.waitFor(() =>
      expect(container.textContent).toContain(
        "settings.documents.aresOffer Dlouhá 12"
      )
    )
    expect(container.textContent).not.toContain(
      "settings.documents.aresMatches"
    )
    expect(container.textContent).not.toContain("settings.documents.aresFilled")

    await press("settings.documents.aresTakeAll")

    await vi.waitFor(() =>
      expect(container.textContent).toContain("settings.documents.aresMatches")
    )
    expect(field("settings.documents.addressLine").value).toBe("Dlouhá 12")
    expect(ares.lookups).toEqual(["25596641"])
  })

  test("keeps the answer for the IČO the identity holds when an earlier IČO's answer arrives after it", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const ares = createFakeAres()
    const lipaGastroAnswered = Promise.withResolvers<void>()
    await using run = testCreateRun(
      runsAgainst(evolu, {
        fetch: async (input) => {
          if (String(input).endsWith(lipaGastro)) {
            await lipaGastroAnswered.promise
          }
          return await ares.fetch(input)
        },
      })
    )
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: false }))
    await run.orThrow(saveBusinessIdentity({ registrationNumber: lipaGastro }))
    await openSection(evolu)
    await press("settings.documents.aresReadAgain")

    await enter("settings.documents.registrationNumber", "73109525")
    await vi.waitFor(() =>
      expect(field("settings.documents.legalName").value).toBe("Tomáš Javorek")
    )
    await act(async () => {
      lipaGastroAnswered.resolve()
    })
    await everyRunSettled()

    expect(ares.lookups).toEqual(["73109525", "25596641"])
    expect(container.textContent).toContain(
      "settings.documents.aresFilled settings.documents.legalName"
    )
    expect(field("settings.documents.legalName").value).toBe("Tomáš Javorek")
  })

  test("says ARES knows no business with an IČO the register does not hold, and keeps the IČO", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const ares = createFakeAres()
    await using run = testCreateRun(runsAgainst(evolu, ares))
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: false }))
    await openSection(evolu)

    await enter("settings.documents.registrationNumber", "43483950")

    await vi.waitFor(() =>
      expect(container.textContent).toContain("settings.documents.aresUnknown")
    )
    expect(field("settings.documents.registrationNumber").value).toBe(
      "43483950"
    )
    expect(field("settings.documents.legalName").value).toBe("")
    expect(ares.lookups).toEqual(["43483950"])
  })

  test("says ARES could not be read and asks it once more when the merchant reads it again", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const ares = createFakeAres()
    const register = { answers: false, asked: 0 }
    await using run = testCreateRun(
      runsAgainst(evolu, {
        fetch: async (input) => {
          register.asked += 1
          return register.answers ? await ares.fetch(input) : null
        },
      })
    )
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: false }))
    await openSection(evolu)

    await enter("settings.documents.registrationNumber", "25596641")

    await vi.waitFor(() =>
      expect(container.textContent).toContain(
        "settings.documents.aresUnreachable"
      )
    )
    expect(field("settings.documents.legalName").value).toBe("")
    expect(register.asked).toBe(1)

    register.answers = true
    await press("settings.documents.aresReadAgain")

    await vi.waitFor(() =>
      expect(field("settings.documents.legalName").value).toBe(
        "Lípa Gastro s.r.o."
      )
    )
    expect(register.asked).toBe(2)
  })

  test("takes one offered value and keeps offering the other", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const ares = createFakeAres()
    await using run = testCreateRun(runsAgainst(evolu, ares))
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: false }))
    await run.orThrow(
      saveBusinessIdentity({
        registrationNumber: lipaGastro,
        addressLine: NonEmptyString255("Lipová 12"),
        city: NonEmptyString255("Praha"),
      })
    )
    await openSection(evolu)
    await press("settings.documents.aresReadAgain")
    await vi.waitFor(() =>
      expect(container.textContent).toContain(
        "settings.documents.aresOffer Dlouhá 12"
      )
    )

    await takeOffer("Dlouhá 12")

    await vi.waitFor(() =>
      expect(field("settings.documents.addressLine").value).toBe("Dlouhá 12")
    )
    expect(field("settings.documents.city").value).toBe("Praha")
    expect(container.textContent).toContain(
      "settings.documents.aresOffer Praha 1"
    )
    expect(container.textContent).not.toContain(
      "settings.documents.aresOffer Dlouhá 12"
    )
  })

  test("keeps the IČO and every value when the merchant declines clearing it", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const ares = createFakeAres()
    await using run = testCreateRun(runsAgainst(evolu, ares))
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: false }))
    await run.orThrow(
      saveBusinessIdentity({
        registrationNumber: lipaGastro,
        legalName: NonEmptyString255("Lípa Gastro s.r.o."),
      })
    )
    await openSection(evolu)
    state.agrees = false

    await enter("settings.documents.registrationNumber", "")

    await vi.waitFor(() =>
      expect(field("settings.documents.registrationNumber").value).toBe(
        "25596641"
      )
    )
    expect(state.questions).toHaveLength(1)
    expect(field("settings.documents.legalName").value).toBe(
      "Lípa Gastro s.r.o."
    )
    expect(ares.lookups).toEqual([])
  })
})
