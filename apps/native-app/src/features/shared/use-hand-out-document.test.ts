import { createIdFromString } from "@evolu/common"
import type { IssuedDocument } from "@payky/core/modules/tax-document/tax-document-utils"
import { testDocumentContent } from "@payky/core/testing/tax-documents"
import { beforeEach, expect, test, vi } from "vitest"

const fake = vi.hoisted(() => ({
  slots: [] as Array<unknown>,
  index: 0,
  handOut: (): Promise<boolean> => Promise.resolve(true),
  handedOut: [] as Array<string>,
  toasts: [] as Array<string>,
}))

vi.mock("react", () => {
  const slot = <T>(create: () => T): T => {
    const index = fake.index
    fake.index += 1
    if (!(index in fake.slots)) fake.slots[index] = create()
    return fake.slots[index] as T
  }
  return {
    useState: <T>(initial: T) => {
      const state = slot(() => ({ value: initial }))
      return [
        state.value,
        (next: T) => {
          state.value = next
        },
      ]
    },
    useRef: <T>(current: T) => slot(() => ({ current })),
  }
})
vi.mock("../../hooks/use-evolu-query.ts", () => ({
  useEvoluQuery: () => ({ data: [] }),
}))
vi.mock("../../hooks/use-toast.ts", () => ({
  useToast: () => ({
    error: (message: string) => fake.toasts.push(`error ${message}`),
  }),
}))
vi.mock("../../hooks/use-translation.ts", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))
vi.mock("../../platform/hand-out-document-printout", () => ({
  handOutDocumentPrintout: (_printout: unknown, number: string) => {
    fake.handedOut.push(number)
    return fake.handOut()
  },
}))

const { useHandOutDocument } = await import("./use-hand-out-document.ts")

const render = () => {
  fake.index = 0
  return useHandOutDocument()
}

const issued: IssuedDocument = {
  id: createIdFromString<"TaxDocument">("document"),
  deviceId: createIdFromString<"Device">("till"),
  content: testDocumentContent(),
  eet: { type: "none" },
}

beforeEach(() => {
  fake.slots = []
  fake.handOut = () => Promise.resolve(true)
  fake.handedOut = []
  fake.toasts = []
})

test("says the document could not be shared when its PDF was not handed out, and hands it out again on the next press", async () => {
  fake.handOut = () => Promise.resolve(false)

  await render().handOut(issued)

  expect(fake.toasts).toEqual(["error paymentDetail.taxDocument.shareFailed"])
  expect(render().isHandingOut).toBe(false)

  fake.handOut = () => Promise.resolve(true)
  await render().handOut(issued)

  expect(fake.handedOut).toEqual(["K7QM-2027-000042", "K7QM-2027-000042"])
  expect(fake.toasts).toHaveLength(1)
  expect(render().isHandingOut).toBe(false)
})

test("hands out one PDF of a document pressed twice while its PDF is being made", async () => {
  const { promise: made, resolve: finishMaking } =
    Promise.withResolvers<boolean>()
  fake.handOut = () => made

  const first = render().handOut(issued)
  const second = render().handOut(issued)
  expect(render().isHandingOut).toBe(true)
  finishMaking(true)
  await Promise.all([first, second])

  expect(fake.handedOut).toEqual(["K7QM-2027-000042"])
  expect(fake.toasts).toEqual([])
  expect(render().isHandingOut).toBe(false)
})
