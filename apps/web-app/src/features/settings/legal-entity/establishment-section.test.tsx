// @vitest-environment jsdom
import { type Query, type Row, testCreateRun } from "@evolu/common"
import { useEvoluQueryFor } from "@payky/app-shared/use-evolu-query-for"
import type { EvoluSchema } from "@payky/core/evolu/schema"
import { establishmentQuery } from "@payky/core/modules/establishment/establishment-queries"
import type { EvoluDep } from "@payky/core/modules/shared/evolu-deps"
import { createInProcessLockManager } from "@payky/core/runtime/in-process-lock-manager"
import { createEvoluTest } from "@payky/core/testing/evolu"
import { evoluTestDeps } from "@payky/core/testing/evolu-deps"
import { act, Suspense } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { EstablishmentSection } from "./establishment-section.tsx"

type Evolu = EvoluDep["evolu"]

Object.defineProperty(navigator, "locks", {
  value: createInProcessLockManager(),
  configurable: true,
})

const state = vi.hoisted(() => ({
  appRun: (): unknown => undefined,
  evolu: undefined as unknown,
}))

vi.mock("@/hooks/use-app-run.ts", () => ({ useAppRun: () => state.appRun }))
vi.mock("@/hooks/use-evolu-query.ts", () => ({
  useEvoluQuery: <R extends Row>(query: Query<EvoluSchema, R>) =>
    useEvoluQueryFor(state.evolu as Evolu, query),
}))
vi.mock("@/hooks/use-translation.ts", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

describe("EstablishmentSection", () => {
  let root: Root | null = null
  const container = document.body.appendChild(document.createElement("div"))

  beforeEach(() => {
    ;(
      globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true
  })

  afterEach(async () => {
    await act(async () => {
      root?.unmount()
    })
    root = null
  })

  const field = (label: string) => {
    const labelElement = [...container.querySelectorAll("label")].find(
      (element) => element.textContent === label
    )
    const input = document.getElementById(labelElement?.htmlFor ?? "")
    if (!(input instanceof HTMLInputElement)) throw new Error(label)
    return input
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

  test("saves the establishment's town and leaves its other parts unstated", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = evoluTestDeps(evolu)
    state.appRun = () => testCreateRun(deps)
    state.evolu = evolu
    root = createRoot(container)
    await act(async () => {
      root?.render(
        <Suspense fallback={null}>
          <EstablishmentSection />
        </Suspense>
      )
    })
    await vi.waitFor(() =>
      expect(container.textContent).toContain("settings.establishment.title")
    )

    await enter("settings.establishment.city", "Praha 1")

    await vi.waitFor(async () =>
      expect(await evolu.loadQuery(establishmentQuery)).toMatchObject([
        { addressLine: null, city: "Praha 1", postalCode: null },
      ])
    )
    await vi.waitFor(() =>
      expect(field("settings.establishment.city").value).toBe("Praha 1")
    )
  })
})
