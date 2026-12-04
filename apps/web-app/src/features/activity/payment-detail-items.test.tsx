// @vitest-environment jsdom
import { testCreateRun } from "@evolu/common"
import {
  createEetTestContext,
  createTestPayment,
  type EetTestContext,
} from "@payky/core/modules/eet/eet-test-fixtures"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { NonEmptyString255 } from "@payky/core/modules/shared/schema"
import {
  loadAccountDocumentFacts,
  nameItems,
} from "@payky/core/modules/tax-document/tax-document-actions"
import {
  paymentDocumentFactsQuery,
  taxDocumentsByPaymentIdQuery,
} from "@payky/core/modules/tax-document/tax-document-queries"
import type { ItemChoice } from "@payky/core/modules/tax-document/tax-document-types"
import {
  derivePaymentDocumentState,
  itemsToName,
  readDocumentContent,
  toPaymentDocumentFacts,
} from "@payky/core/modules/tax-document/tax-document-utils"
import { createTaxRate } from "@payky/core/modules/tax-rate/tax-rate-actions"
import { TaxRatePercentage } from "@payky/core/modules/tax-rate/tax-rate-types"
import { createInProcessLockManager } from "@payky/core/runtime/in-process-lock-manager"
import {
  createTestDeviceAccountDep,
  testDeviceAccountId,
} from "@payky/core/testing/background-jobs"
import {
  billOfCatalogItems,
  claimTransferByHand,
  issueDocuments,
} from "@payky/core/testing/documents"
import { testPhone, testTill } from "@payky/core/testing/tax-documents"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { PaymentDetailItems } from "./payment-detail-items.tsx"

Object.defineProperty(navigator, "locks", {
  value: createInProcessLockManager(),
  configurable: true,
})

const state = vi.hoisted(() => ({
  runToast: async (_action: (run: never) => Promise<unknown>) => true,
  permitted: true,
  asked: [] as string[],
  questions: [] as string[],
  refusals: [] as unknown[],
}))

vi.mock("jotai", () => ({
  useAtomValue: () => ({ id: testDeviceAccountId, device: { id: testPhone } }),
}))
vi.mock("@/atoms/account.ts", () => ({ accountAtom: {} }))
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
vi.mock("@/hooks/use-confirm-dialog.ts", () => ({
  useConfirmDialog: () => async (options: { readonly description: string }) => {
    state.questions.push(options.description.replace(/\s/gu, " "))
    return true
  },
}))
vi.mock("@/hooks/use-locale.ts", () => ({ useLocale: () => "cs-CZ" }))
vi.mock("@/hooks/use-translation.ts", () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, string | number>) =>
      params === undefined ? key : `${key} ${Object.values(params).join(" ")}`,
  }),
}))

const shortTransferOfTheBill = async (context: EetTestContext) => {
  await using run = testCreateRun(context.deps)
  await issueDocuments(run, { vatPayer: true })
  const standard = await run.ok(
    createTaxRate({
      name: NonEmptyString255("Základní"),
      rate: TaxRatePercentage(2100),
      isDefault: true,
    })
  )
  const reduced = await run.ok(
    createTaxRate({
      name: NonEmptyString255("Snížená"),
      rate: TaxRatePercentage(1200),
      isDefault: false,
    })
  )
  const billId = await billOfCatalogItems(run, [
    { name: "Pizza", unitAmount: 25_000, quantity: 2, taxRateId: standard },
    { name: "Pivo", unitAmount: 6_000, quantity: 5, taxRateId: standard },
    { name: "Tiramisu", unitAmount: 20_000, quantity: 2, taxRateId: reduced },
  ])
  const transferOf = async (asked: number, brought: number) => {
    const paymentId = await createTestPayment(context, {
      billId,
      amount: asked,
    })
    await using claiming = testCreateRun(context.deps)
    await claimTransferByHand(claiming, {
      paymentId,
      amount: brought,
      deviceId: testTill,
    })
    return paymentId
  }
  return { transferOf, paymentId: await transferOf(120_000, 30_000) }
}

const namingOf = async (context: EetTestContext, paymentId: PaymentId) => {
  await using run = testCreateRun(context.deps)
  const [payment] = await context.deps.evolu.loadQuery(
    paymentDocumentFactsQuery(paymentId)
  )
  const naming =
    payment === undefined
      ? null
      : itemsToName(
          derivePaymentDocumentState(
            toPaymentDocumentFacts(
              payment,
              await run.ok(loadAccountDocumentFacts())
            )
          )
        )
  if (naming === null) throw new Error("Nothing to name.")
  return naming
}

describe("PaymentDetailItems", () => {
  let root: Root | null = null
  const container = document.body.appendChild(document.createElement("div"))

  beforeEach(() => {
    ;(
      globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true
    state.permitted = true
    state.asked = []
    state.questions = []
    state.refusals = []
  })

  afterEach(async () => {
    await act(async () => {
      root?.unmount()
    })
    root = null
  })

  const openChooser = async ({
    afterTheFirstIsNamed = false,
  }: {
    readonly afterTheFirstIsNamed?: boolean
  } = {}) => {
    const context = await createEetTestContext()
    const device = await createTestDeviceAccountDep()
    const { transferOf, paymentId: first } =
      await shortTransferOfTheBill(context)
    const nameOnAnotherDevice = async (
      otherPayment: PaymentId,
      choices: ReadonlyArray<ItemChoice>
    ) => {
      await using run = testCreateRun({
        ...context.deps,
        ...device.deviceAccount,
        deviceId: testTill,
      })
      await run.orThrow(nameItems({ paymentId: otherPayment, choices }))
    }
    const lineOf = (name: string) => {
      const line = firstNaming.left.find((left) => left.name === name)
      if (line === undefined) throw new Error(name)
      return line.itemId
    }
    const firstNaming = await namingOf(context, first)
    if (afterTheFirstIsNamed) {
      await nameOnAnotherDevice(first, [
        { by: "pieces", itemId: lineOf("Pizza"), quantity: 1 },
        { by: "amount", itemId: lineOf("Tiramisu"), amount: 5_000 },
      ])
    }
    const paymentId = afterTheFirstIsNamed
      ? await transferOf(90_000, 50_000)
      : first
    const naming = await namingOf(context, paymentId)
    const saves: Promise<unknown>[] = []
    state.runToast = async (action) => {
      const saving = (async () => {
        await using run = testCreateRun({
          ...context.deps,
          ...device.deviceAccount,
        })
        const refusal = await action(run as never)
        state.refusals.push(refusal)
        return refusal === undefined
      })()
      saves.push(saving)
      return await saving
    }
    root = createRoot(container)
    await act(async () => {
      root?.render(<PaymentDetailItems paymentId={paymentId} naming={naming} />)
    })
    return {
      paymentId,
      transferOf,
      lineOf,
      nameOnAnotherDevice,
      everySaveDone: () => Promise.all(saves),
      documentsOf: async (ofPayment = paymentId) =>
        (
          await context.deps.evolu.loadQuery(
            taxDocumentsByPaymentIdQuery(ofPayment)
          )
        ).map((row) => ({
          deviceId: row.deviceId,
          content: readDocumentContent(row.contentJson),
        })),
      [Symbol.asyncDispose]: async () => {
        await device[Symbol.asyncDispose]()
        await context[Symbol.asyncDispose]()
      },
    }
  }

  const shown = () => (container.textContent ?? "").replace(/\s/gu, " ")

  const field = (label: string) => {
    const labelElement = [...container.querySelectorAll("label")].find(
      (element) => element.textContent === label
    )
    const input = document.getElementById(labelElement?.htmlFor ?? "")
    if (!(input instanceof HTMLInputElement)) throw new Error(label)
    return input
  }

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

  const saveButton = () => {
    const button = [...container.querySelectorAll("button")].find(
      (element) =>
        element.textContent === "paymentDetail.taxDocument.items.save"
    )
    if (button === undefined) throw new Error("No save button.")
    return button
  }

  const save = async () => {
    await act(async () => {
      saveButton().click()
    })
  }

  const nameOnePizzaAndFiftyOfTheTiramisu = async () => {
    await type("paymentDetail.taxDocument.items.pieces Pizza", "1")
    await type("paymentDetail.taxDocument.items.amount Tiramisu", "50")
  }

  test("offers the lines left, names whole pieces and an amount of a line, and saving after its question issues the document with exactly those items", async () => {
    await using chooser = await openChooser()

    expect(shown()).toContain("paymentDetail.taxDocument.items.title 300,00 Kč")
    expect(shown()).toContain(
      "paymentDetail.taxDocument.items.leftPieces Pizza 2 500,00 Kč"
    )
    expect(shown()).toContain(
      "paymentDetail.taxDocument.items.stillToName 300,00 Kč"
    )
    expect(saveButton().disabled).toBe(true)

    await type("paymentDetail.taxDocument.items.pieces Pizza", "1")
    expect(shown()).toContain(
      "paymentDetail.taxDocument.items.stillToName 50,00 Kč"
    )
    await type("paymentDetail.taxDocument.items.amount Tiramisu", "50")
    expect(shown()).toContain(
      "paymentDetail.taxDocument.items.stillToName 0,00 Kč"
    )
    await save()

    await vi.waitFor(async () =>
      expect(await chooser.documentsOf()).toMatchObject([
        {
          deviceId: testPhone,
          content: {
            lines: expect.arrayContaining([
              expect.objectContaining({
                name: "Pizza",
                quantity: 1,
                amount: 25_000,
              }),
              expect.objectContaining({
                name: "Tiramisu",
                amount: 5_000,
                partOf: 40_000,
              }),
            ]),
            goodsTotal: 30_000,
          },
        },
      ])
    )
    expect(state.asked).toEqual(["confirm access.action.nameDocumentItems"])
    expect(state.questions).toEqual([
      "paymentDetail.taxDocument.items.confirm.description 300,00 Kč",
    ])
    expect(state.refusals).toEqual([undefined])
  })

  test("a choice that does not add up keeps Save off and says how much is still to be named, or named too much", async () => {
    await using chooser = await openChooser()

    await type("paymentDetail.taxDocument.items.pieces Pizza", "1")
    expect(shown()).toContain(
      "paymentDetail.taxDocument.items.stillToName 50,00 Kč"
    )
    expect(saveButton().disabled).toBe(true)

    await type("paymentDetail.taxDocument.items.pieces Pivo", "2")
    expect(shown()).toContain(
      "paymentDetail.taxDocument.items.namedTooMuch 70,00 Kč"
    )
    expect(saveButton().disabled).toBe(true)
    await save()

    expect(state.asked).toEqual([])
    expect(await chooser.documentsOf()).toEqual([])
  })

  test("pieces above the pieces left of a line say so, count for nothing still to be named and keep Save off", async () => {
    await using _chooser = await openChooser()

    await type("paymentDetail.taxDocument.items.pieces Pivo", "6")

    expect(shown()).toContain(
      "paymentDetail.taxDocument.items.moreThanLeft Pivo"
    )
    expect(shown()).toContain(
      "paymentDetail.taxDocument.items.stillToName 300,00 Kč"
    )
    expect(saveButton().disabled).toBe(true)

    await type("paymentDetail.taxDocument.items.pieces Pivo", "5")

    expect(shown()).not.toContain(
      "paymentDetail.taxDocument.items.moreThanLeft"
    )
    expect(shown()).toContain(
      "paymentDetail.taxDocument.items.stillToName 0,00 Kč"
    )
    expect(saveButton().disabled).toBe(false)
  })

  test("an amount above what is left of a line says so and keeps Save off, though the sum would add up", async () => {
    await using chooser = await openChooser({ afterTheFirstIsNamed: true })

    expect(shown()).toContain(
      "paymentDetail.taxDocument.items.leftAmount Tiramisu 350,00 Kč 400,00 Kč"
    )
    await type("paymentDetail.taxDocument.items.amount Tiramisu", "400")
    await type("paymentDetail.taxDocument.items.amount Pivo", "100")

    expect(shown()).toContain(
      "paymentDetail.taxDocument.items.moreThanLeft Tiramisu"
    )
    expect(saveButton().disabled).toBe(true)
    await save()

    expect(state.asked).toEqual([])
    expect(await chooser.documentsOf()).toEqual([])
  })

  test("an entry that names nothing says so on its line and keeps Save off, though the other lines add up", async () => {
    await using chooser = await openChooser()

    await type("paymentDetail.taxDocument.items.amount Tiramisu", "300")
    await type("paymentDetail.taxDocument.items.pieces Pizza", "0,5")
    await type("paymentDetail.taxDocument.items.amount Pivo", "abc")

    expect(shown()).toContain(
      "paymentDetail.taxDocument.items.notAChoice Pizza"
    )
    expect(shown()).toContain("paymentDetail.taxDocument.items.notAChoice Pivo")
    expect(shown()).toContain(
      "paymentDetail.taxDocument.items.stillToName 0,00 Kč"
    )
    expect(saveButton().disabled).toBe(true)
    await save()
    expect(state.asked).toEqual([])

    await type("paymentDetail.taxDocument.items.pieces Pizza", "")
    await type("paymentDetail.taxDocument.items.amount Pivo", "")

    expect(shown()).not.toContain("paymentDetail.taxDocument.items.notAChoice")
    expect(saveButton().disabled).toBe(false)
    expect(await chooser.documentsOf()).toEqual([])
  })

  test("two presses name the items once, and Save stays off after the save", async () => {
    await using chooser = await openChooser()
    await nameOnePizzaAndFiftyOfTheTiramisu()

    await act(async () => {
      saveButton().click()
      saveButton().click()
    })
    await chooser.everySaveDone()

    expect(state.asked).toEqual(["confirm access.action.nameDocumentItems"])
    expect(state.questions).toHaveLength(1)
    expect(state.refusals).toEqual([undefined])
    expect(await chooser.documentsOf()).toHaveLength(1)
    expect(saveButton().disabled).toBe(true)
  })

  test("items another payment of the bill named meanwhile are refused, and nothing is issued", async () => {
    await using chooser = await openChooser()
    await nameOnePizzaAndFiftyOfTheTiramisu()
    const other = await chooser.transferOf(120_000, 50_000)
    await chooser.nameOnAnotherDevice(other, [
      { by: "pieces", itemId: chooser.lineOf("Pizza"), quantity: 2 },
    ])

    await save()
    await chooser.everySaveDone()

    expect(state.refusals).toEqual([
      "paymentDetail.taxDocument.items.paidByAnotherPayment",
    ])
    expect(await chooser.documentsOf()).toEqual([])
  })

  test("items of a payment whose document another device already issued are refused, and its document stays the only one", async () => {
    await using chooser = await openChooser()
    await nameOnePizzaAndFiftyOfTheTiramisu()
    await chooser.nameOnAnotherDevice(chooser.paymentId, [
      { by: "pieces", itemId: chooser.lineOf("Pivo"), quantity: 5 },
    ])

    await save()
    await chooser.everySaveDone()

    expect(state.refusals).toEqual([
      "paymentDetail.taxDocument.items.noneToName",
    ])
    expect(await chooser.documentsOf()).toMatchObject([
      { deviceId: testTill, content: { lines: [{ name: "Pivo" }] } },
    ])
  })

  test("a device without the permission asks no question and issues nothing", async () => {
    await using chooser = await openChooser()
    state.permitted = false
    await nameOnePizzaAndFiftyOfTheTiramisu()

    await save()
    await vi.waitFor(() =>
      expect(state.asked).toEqual(["confirm access.action.nameDocumentItems"])
    )
    await chooser.everySaveDone()

    expect(state.questions).toEqual([])
    expect(state.refusals).toEqual([])
    expect(await chooser.documentsOf()).toEqual([])
  })
})
