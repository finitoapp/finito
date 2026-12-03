import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { LegalEntitySettingsPage } from "./legal-entity-settings-page.tsx"

const identity = {
  legalName: "Lípa Gastro s.r.o.",
  legalNameAddition: null,
  seatStreet: "Lipová 12",
  seatTown: "Brno",
  seatPostalCode: "602 00",
  ico: "25596641",
  dic: null,
  registerEntry: "C 123456 vedená u Městského soudu v Praze",
  establishmentAddress: null,
}

const state = vi.hoisted(() => ({
  legalEntity: {} as Record<string, unknown>,
  settings: {} as Record<string, unknown>,
  stillWaiting: 0,
}))

vi.mock("@/components/fade-header.tsx", () => ({
  FadeHeader: ({ title }: { readonly title: string }) => <h2>{title}</h2>,
}))
vi.mock("@/hooks/use-translation.ts", () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, string>) =>
      params === undefined ? key : `${key} ${Object.values(params).join(" ")}`,
  }),
}))
vi.mock("@/hooks/use-locale.ts", () => ({ useLocale: () => "cs-CZ" }))
vi.mock("@/hooks/use-app-run.ts", () => ({ useAppRun: () => vi.fn() }))
vi.mock("@/hooks/use-run-toast.ts", () => ({ useRunToast: () => vi.fn() }))
vi.mock("@/hooks/use-evolu-query.ts", () => ({
  useEvoluQuery: (query: unknown) => ({
    data: [query === legalEntityQuery ? state.legalEntity : state.settings],
  }),
}))
vi.mock("@/features/shared/use-documents-overview.ts", () => ({
  useDocumentsOverview: () => ({
    marks: new Map(),
    stillWaiting: state.stillWaiting,
  }),
}))

const renderPage = () => renderToStaticMarkup(<LegalEntitySettingsPage />)

const documentsSwitch = (page: string) =>
  page.match(/<[^>]*aria-label="settings\.documents\.switch"[^>]*>/u)?.[0]

describe("LegalEntitySettingsPage", () => {
  beforeEach(() => {
    state.legalEntity = {
      ...identity,
      country: "CZ",
      vatPayer: 0,
      documentsIssuedFrom: null,
    }
    state.settings = { fiatCurrency: "CZK", taxDocumentsEnabled: 1 }
    state.stillWaiting = 0
  })

  it("shows the documents section on a Czech account in CZK with the feature on", () => {
    const page = renderPage()

    expect(page).toContain("settings.documents.title")
    expect(page).toContain("settings.documents.notIssued")
    expect(page).not.toContain("settings.documents.missing")
  })

  it("shows no documents section while the feature is off", () => {
    state.settings = { fiatCurrency: "CZK", taxDocumentsEnabled: null }

    expect(renderPage()).not.toContain("settings.documents")
  })

  it("shows no documents section on a Slovak account", () => {
    state.legalEntity = { ...state.legalEntity, country: "SK" }

    expect(renderPage()).not.toContain("settings.documents")
  })

  it("shows no documents section on an account in another currency", () => {
    state.settings = { fiatCurrency: "EUR", taxDocumentsEnabled: 1 }

    expect(renderPage()).not.toContain("settings.documents")
  })

  it("lists the DIČ a VAT payer has not filled and keeps the switch off", () => {
    state.legalEntity = { ...state.legalEntity, vatPayer: 1 }

    const page = renderPage()

    expect(page).toContain("settings.documents.missing settings.documents.dic")
    expect(documentsSwitch(page)).toContain('aria-disabled="true"')
  })

  it("lets a complete identity switch documents on", () => {
    expect(documentsSwitch(renderPage())).not.toContain("aria-disabled")
  })

  it("says documents wait while a synced edit left the identity incomplete", () => {
    state.legalEntity = {
      ...state.legalEntity,
      seatTown: null,
      documentsIssuedFrom: new Date(2027, 2, 15, 9, 5).getTime(),
    }

    const page = renderPage()

    expect(page).toContain("settings.documents.waitsForIdentity")
    expect(page).not.toContain("settings.documents.issuedFrom")
  })

  it("says how many payments still wait for their document while the switch is on, and nothing while it is off", () => {
    state.stillWaiting = 2
    expect(renderPage()).not.toContain("settings.documents.stillWaiting")

    state.legalEntity = { ...state.legalEntity, documentsIssuedFrom: 1_000 }

    expect(renderPage()).toContain("settings.documents.stillWaiting 2")
  })

  it("says from when documents are issued once the switch is on", () => {
    state.legalEntity = {
      ...state.legalEntity,
      documentsIssuedFrom: new Date(2027, 2, 15, 9, 5).getTime(),
    }

    expect(renderPage()).toContain(
      "settings.documents.issuedFrom 15. 3. 2027 9:05"
    )
  })
})
