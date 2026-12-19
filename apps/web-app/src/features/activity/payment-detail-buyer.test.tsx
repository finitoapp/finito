// @vitest-environment jsdom
import { testCreateRun } from "@evolu/common"
import { createDateDep } from "@payky/core/deps"
import { createAresApiDep } from "@payky/core/integrations/ares/ares-client"
import { createFakeAres } from "@payky/core/integrations/ares/fake-ares"
import {
  createEetTestContext,
  createTestPayment,
  type EetTestContext,
  settleInCash,
} from "@payky/core/modules/eet/eet-test-fixtures"
import { NonEmptyString255 } from "@payky/core/modules/shared/schema"
import {
  issueWithoutBuyer,
  replaceReceiptWithTaxDocument,
} from "@payky/core/modules/tax-document/tax-document-actions"
import {
  paymentDocumentFactsQuery,
  taxDocumentsByPaymentIdQuery,
} from "@payky/core/modules/tax-document/tax-document-queries"
import {
  readDocumentContent,
  readDocumentInput,
} from "@payky/core/modules/tax-document/tax-document-utils"
import { createTaxRate } from "@payky/core/modules/tax-rate/tax-rate-actions"
import { TaxRatePercentage } from "@payky/core/modules/tax-rate/tax-rate-types"
import { createInProcessLockManager } from "@payky/core/runtime/in-process-lock-manager"
import {
  createTestDeviceAccountDep,
  testDeviceAccountId,
} from "@payky/core/testing/background-jobs"
import { issueDocuments } from "@payky/core/testing/documents"
import { testPhone } from "@payky/core/testing/tax-documents"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import {
  PaymentDetailBuyer,
  PaymentDetailReceiptReplacement,
} from "./payment-detail-buyer.tsx"

Object.defineProperty(navigator, "locks", {
  value: createInProcessLockManager(),
  configurable: true,
})

const state = vi.hoisted(() => ({
  appRun: (): unknown => undefined,
  runToast: async (_action: (run: never) => Promise<unknown>) => true,
  permitted: true,
  asked: [] as string[],
  inFlight: [] as Promise<unknown>[],
  refusals: [] as unknown[],
}))

vi.mock("jotai", () => ({
  useAtomValue: () => ({ id: testDeviceAccountId, device: { id: testPhone } }),
}))
vi.mock("@/atoms/account.ts", () => ({ accountAtom: {} }))
vi.mock("@/hooks/use-app-run.ts", () => ({ useAppRun: () => state.appRun }))
vi.mock("@/hooks/use-run-toast.ts", () => ({
  useRunToast: () => state.runToast,
}))
vi.mock("@/hooks/use-access.ts", () => ({
  useRequirePermission: () => ({
    require: async (permission: string, action: string) => {
      state.asked.push(`${permission} ${action}`)
      return state.permitted
    },
  }),
}))
vi.mock("@/hooks/use-translation.ts", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

const firma = {
  name: "Firma a.s.",
  address: "Dlouhá 1, 110 00 Praha 1",
  vatNumber: "CZ88403173",
}

describe("PaymentDetailBuyer", () => {
  let root: Root | null = null
  const container = document.body.appendChild(document.createElement("div"))

  beforeEach(() => {
    ;(
      globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true
    state.permitted = true
    state.asked = []
    state.inFlight = []
    state.refusals = []
  })

  afterEach(async () => {
    await act(async () => {
      root?.unmount()
    })
    root = null
  })

  const settledAboveTheLimit = async (context: EetTestContext) => {
    await using run = testCreateRun(context.deps)
    await issueDocuments(run, { vatPayer: true })
    const standard = await run.ok(
      createTaxRate({
        name: NonEmptyString255("Základní"),
        rate: TaxRatePercentage(2100),
        isDefault: true,
      })
    )
    const paymentId = await createTestPayment(context, {
      amount: 1_240_000,
      generalItem: { name: "Alkoholické nápoje", taxRateId: standard },
    })
    await settleInCash(context, paymentId)
    return paymentId
  }

  const openForm = async ({
    aresAnswers = true,
    afterAReceipt = false,
  }: {
    readonly aresAnswers?: boolean
    readonly afterAReceipt?: boolean
  } = {}) => {
    const context = await createEetTestContext()
    const device = await createTestDeviceAccountDep()
    const paymentId = await settledAboveTheLimit(context)
    const onThisDevice = () =>
      testCreateRun({
        ...context.deps,
        ...device.deviceAccount,
        deviceId: testPhone,
      })
    const issueTheReceipt = async () => {
      await using run = onThisDevice()
      return await run.orThrow(issueWithoutBuyer(paymentId))
    }
    const receiptId = afterAReceipt ? await issueTheReceipt() : null
    const ares = createFakeAres()
    const register: {
      answers: boolean
      answersOnlyAfter: Promise<void> | null
    } = { answers: aresAnswers, answersOnlyAfter: null }
    const lookups: Promise<unknown>[] = []
    state.appRun = () => {
      const run = testCreateRun({
        ...createDateDep(),
        ...createAresApiDep(),
        fetch: async (input: RequestInfo | URL) => {
          const held = register.answersOnlyAfter
          if (!register.answers) throw new TypeError("Failed to fetch")
          if (held !== null) await held
          return (await ares.fetch(input)) ?? new Response("", { status: 404 })
        },
      })
      let disposed = () => {}
      lookups.push(
        new Promise<void>((resolve) => {
          disposed = resolve
        })
      )
      return new Proxy(run, {
        get: (target, property, receiver) =>
          property === Symbol.asyncDispose
            ? async () => {
                await target[Symbol.asyncDispose]()
                disposed()
              }
            : Reflect.get(target, property, receiver),
      })
    }
    state.runToast = async (action) => {
      const giving = (async () => {
        await using run = onThisDevice()
        return await action(run as never)
      })()
      state.inFlight.push(giving)
      const refusal = await giving
      if (refusal !== undefined) state.refusals.push(refusal)
      return refusal === undefined
    }
    root = createRoot(container)
    await act(async () => {
      root?.render(
        receiptId === null ? (
          <PaymentDetailBuyer paymentId={paymentId} />
        ) : (
          <PaymentDetailReceiptReplacement receiptId={receiptId} />
        )
      )
    })
    return {
      ares,
      register,
      replaceOnAnotherTab: async () => {
        if (receiptId === null) throw new Error("No receipt.")
        await using run = onThisDevice()
        await run.orThrow(
          replaceReceiptWithTaxDocument({ receiptId, buyer: firma })
        )
      },
      everyLookupAnswered: () => Promise.all(lookups),
      documentsOf: async () =>
        (
          await context.deps.evolu.loadQuery(
            taxDocumentsByPaymentIdQuery(paymentId)
          )
        ).map((row) => readDocumentContent(row.contentJson)),
      buyerOf: async () => {
        const [payment] = await context.deps.evolu.loadQuery(
          paymentDocumentFactsQuery(paymentId)
        )
        return readDocumentInput(payment?.inputJson ?? null)?.buyer
      },
      [Symbol.asyncDispose]: async () => {
        await device[Symbol.asyncDispose]()
        await context[Symbol.asyncDispose]()
      },
    }
  }

  const field = (label: string) => {
    const labelElement = [...container.querySelectorAll("label")].find(
      (element) => element.textContent === label
    )
    const input = document.getElementById(labelElement?.htmlFor ?? "")
    if (!(input instanceof HTMLInputElement)) throw new Error(label)
    return input
  }

  const valuesOfTheForm = () => ({
    name: field("paymentDetail.taxDocument.buyer.name").value,
    address: field("paymentDetail.taxDocument.buyer.address").value,
    vatNumber: field("paymentDetail.taxDocument.buyer.vatNumber").value,
  })

  const type = async (label: string, value: string) => {
    const input = field(label)
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value"
      )?.set?.call(input, value)
      input.dispatchEvent(new Event("input", { bubbles: true }))
    })
  }

  const typeIco = async (ico: string) => {
    await type("paymentDetail.taxDocument.buyer.registrationNumber", ico)
    await act(async () => {
      await vi.waitFor(() =>
        expect(container.textContent).not.toContain(
          "paymentDetail.taxDocument.buyer.aresReading"
        )
      )
    })
  }

  const press = async (text: string) => {
    const button = [...container.querySelectorAll("button")].find(
      (element) => element.textContent === text
    )
    if (button === undefined) throw new Error(text)
    await act(async () => {
      button.click()
    })
  }

  test("asks the register nothing without an IČO, and once per entered IČO", async () => {
    await using form = await openForm()

    await type("paymentDetail.taxDocument.buyer.name", "Foreign Ltd")
    for (const typed of [
      "8",
      "88",
      "884",
      "8840",
      "88403",
      "884031",
      "8840317",
    ]) {
      await typeIco(typed)
    }
    expect(form.ares.lookups).toEqual([])

    await typeIco("88403173")
    await typeIco("88403173 ")
    expect(form.ares.lookups).toEqual(["88403173"])

    await typeIco("59952890")
    expect(form.ares.lookups).toEqual(["88403173", "59952890"])
  })

  test("fills the name, the sídlo and the DIČ the register holds for an entered IČO, and saving issues the document with them and the IČO", async () => {
    await using form = await openForm()

    await typeIco("88403173")

    expect(valuesOfTheForm()).toEqual(firma)
    expect(container.textContent).toContain(
      "paymentDetail.taxDocument.buyer.aresFilled"
    )
    await press("paymentDetail.taxDocument.buyer.save")
    await vi.waitFor(async () =>
      expect(await form.documentsOf()).toMatchObject([
        { kind: "fullTaxDocument", buyer: firma },
      ])
    )
    expect((await form.documentsOf())[0]?.buyer).toEqual({
      ...firma,
      registrationNumber: "88403173",
    })
  })

  test("an IČO that is no IČO says so and saves nothing until staff clears it", async () => {
    await using form = await openForm()
    await typeIco("12345678")
    await type("paymentDetail.taxDocument.buyer.name", firma.name)
    await type("paymentDetail.taxDocument.buyer.address", firma.address)
    await type("paymentDetail.taxDocument.buyer.vatNumber", firma.vatNumber)

    expect(container.textContent).toContain(
      "paymentDetail.taxDocument.buyer.registrationNumberInvalid"
    )
    await press("paymentDetail.taxDocument.buyer.save")
    expect(state.asked).toEqual([])

    await typeIco("")
    await press("paymentDetail.taxDocument.buyer.save")
    await vi.waitFor(async () =>
      expect((await form.documentsOf())[0]?.buyer).toEqual(firma)
    )
  })

  test("a replaced IČO refills what staff left alone and keeps what staff typed", async () => {
    await using _form = await openForm()
    await typeIco("59952890")
    expect(valuesOfTheForm()).toEqual({
      name: "Javor Catering s.r.o.",
      address: "Javorová 7, 602 00 Brno",
      vatNumber: "CZ59952890",
    })
    await typeIco("88403173")
    expect(valuesOfTheForm()).toEqual(firma)

    await type("paymentDetail.taxDocument.buyer.name", "Firma, pobočka Brno")
    await typeIco("59952890")

    expect(valuesOfTheForm()).toEqual({
      name: "Firma, pobočka Brno",
      address: "Javorová 7, 602 00 Brno",
      vatNumber: "CZ59952890",
    })
  })

  test("an answer for an IČO staff already replaced changes nothing, so clearing the IČO empties what the new one filled", async () => {
    await using form = await openForm()
    let answer = () => {}
    form.register.answersOnlyAfter = new Promise<void>((resolve) => {
      answer = resolve
    })
    await type("paymentDetail.taxDocument.buyer.registrationNumber", "59952890")

    form.register.answersOnlyAfter = null
    await typeIco("88403173")
    await act(async () => {
      answer()
      await form.everyLookupAnswered()
    })

    expect(form.ares.lookups).toEqual(["88403173", "59952890"])
    expect(valuesOfTheForm()).toEqual(firma)
    expect(container.textContent).toContain(
      "paymentDetail.taxDocument.buyer.aresFilled"
    )
    await typeIco("")
    expect(valuesOfTheForm()).toEqual({ name: "", address: "", vatNumber: "" })
  })

  test("a replaced IČO the register does not answer leaves empty what the first lookup filled, and says ARES could not be read", async () => {
    await using form = await openForm()
    await typeIco("59952890")

    form.register.answers = false
    await typeIco("88403173")

    expect(valuesOfTheForm()).toEqual({ name: "", address: "", vatNumber: "" })
    expect(container.textContent).toContain(
      "paymentDetail.taxDocument.buyer.aresUnreachable"
    )
  })

  test("staff types the buyer when the register does not answer, and the document holds what staff typed", async () => {
    await using form = await openForm({ aresAnswers: false })

    await typeIco("88403173")
    expect(container.textContent).toContain(
      "paymentDetail.taxDocument.buyer.aresUnreachable"
    )
    await type("paymentDetail.taxDocument.buyer.name", "Firma a.s.")
    await type("paymentDetail.taxDocument.buyer.address", "Dlouhá 1, Praha")
    await press("paymentDetail.taxDocument.buyer.save")

    await vi.waitFor(async () =>
      expect(await form.documentsOf()).toMatchObject([
        {
          buyer: {
            name: "Firma a.s.",
            address: "Dlouhá 1, Praha",
            vatNumber: null,
          },
        },
      ])
    )
  })

  test("a filled name staff corrected is the name the document holds", async () => {
    await using form = await openForm()
    await typeIco("88403173")

    await type(
      "paymentDetail.taxDocument.buyer.name",
      "Firma a.s., odštěpný závod"
    )
    await press("paymentDetail.taxDocument.buyer.save")

    await vi.waitFor(async () =>
      expect(await form.documentsOf()).toMatchObject([
        { buyer: { ...firma, name: "Firma a.s., odštěpný závod" } },
      ])
    )
  })

  test("issuing without a buyer issues a receipt that is not a tax document", async () => {
    await using form = await openForm()

    await press("paymentDetail.taxDocument.withoutBuyer.issue")

    await vi.waitFor(async () =>
      expect(await form.documentsOf()).toMatchObject([
        { kind: "receiptWithoutBuyer" },
      ])
    )
  })

  test("a device without the permission saves no buyer and issues nothing", async () => {
    await using form = await openForm()
    state.permitted = false
    await typeIco("88403173")

    await press("paymentDetail.taxDocument.buyer.save")
    await press("paymentDetail.taxDocument.withoutBuyer.issue")
    await vi.waitFor(() =>
      expect(state.asked).toEqual([
        "confirm access.action.giveDocumentBuyer",
        "confirm access.action.issueWithoutBuyer",
      ])
    )
    await Promise.all(state.inFlight)

    expect(await form.documentsOf()).toEqual([])
  })

  describe("after a receipt without a buyer", () => {
    const offer = "paymentDetail.taxDocument.afterReceipt.issue"
    const save = "paymentDetail.taxDocument.buyer.save"

    test("the offer opens the buyer form, and a buyer found by its IČO is saved into a Daňový doklad that names the receipt", async () => {
      await using form = await openForm({ afterAReceipt: true })
      const [receipt] = await form.documentsOf()

      await press(offer)
      await typeIco("88403173")
      expect(valuesOfTheForm()).toEqual(firma)
      await press(save)

      await vi.waitFor(async () =>
        expect(await form.documentsOf()).toHaveLength(2)
      )
      expect(await form.documentsOf()).toEqual(
        expect.arrayContaining([
          receipt,
          expect.objectContaining({
            kind: "fullTaxDocument",
            buyer: { ...firma, registrationNumber: "88403173" },
            replacedNumber: receipt?.number,
          }),
        ])
      )
      expect(state.refusals).toEqual([])
    })

    test("a save after the receipt was replaced elsewhere issues nothing and says the receipt can no longer be replaced", async () => {
      await using form = await openForm({ afterAReceipt: true })
      await press(offer)
      await typeIco("88403173")
      await form.replaceOnAnotherTab()

      await press(save)

      await vi.waitFor(() =>
        expect(state.refusals).toEqual([
          "paymentDetail.taxDocument.afterReceipt.notReplaceable",
        ])
      )
      expect(await form.documentsOf()).toHaveLength(2)
    })

    test("two presses of the save ask for the permission once and issue one tax document", async () => {
      await using form = await openForm({ afterAReceipt: true })
      await press(offer)
      await typeIco("88403173")
      const saveButton = [...container.querySelectorAll("button")].find(
        (element) => element.textContent === save
      )

      await act(async () => {
        saveButton?.click()
        saveButton?.click()
      })
      await vi.waitFor(async () =>
        expect(await form.documentsOf()).toHaveLength(2)
      )

      expect(state.asked).toEqual(["confirm access.action.giveDocumentBuyer"])
      expect(state.refusals).toEqual([])
    })

    test("a device without the permission saves no buyer and issues nothing", async () => {
      await using form = await openForm({ afterAReceipt: true })
      state.permitted = false
      await press(offer)
      await typeIco("88403173")

      await press(save)
      await vi.waitFor(() =>
        expect(state.asked).toEqual(["confirm access.action.giveDocumentBuyer"])
      )
      await Promise.all(state.inFlight)

      expect(await form.documentsOf()).toMatchObject([
        { kind: "receiptWithoutBuyer" },
      ])
      expect(await form.buyerOf()).toBe("none")
    })
  })
})
