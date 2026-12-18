import { createIdFromString, err, ok, type Result } from "@evolu/common"
import type { IssuedDocument } from "@payky/core/modules/tax-document/tax-document-utils"
import { testDocumentContent } from "@payky/core/testing/tax-documents"
import { beforeEach, expect, test, vi } from "vitest"

const fake = vi.hoisted(() => ({
  slots: [] as Array<unknown>,
  index: 0,
  publish: (): Promise<Result<string, { readonly type: string }>> =>
    Promise.resolve({ ok: true, value: "" }),
  published: [] as Array<string>,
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
  }
})
vi.mock("../../core/native-runtime.ts", () => ({
  nativeConsole: { error: () => {} },
  nativeRun: { deps: { syncState: {} } },
}))
vi.mock("@payky/core/modules/document-link/document-link-actions", () => ({
  publishDocumentLink: ({
    document,
  }: {
    readonly document: Pick<IssuedDocument, "content">
  }) => document.content.number,
}))
vi.mock("../../hooks/use-app-run.ts", () => {
  const run = Object.assign(
    (number: string) => {
      fake.published.push(number)
      return fake.publish()
    },
    {
      deps: {},
      create: () => run,
      [Symbol.asyncDispose]: async () => {},
    }
  )
  return { useAppRun: () => () => run }
})

const { useDocumentLink } = await import("./use-document-link.ts")

const render = () => {
  fake.index = 0
  return useDocumentLink()
}

const issued: IssuedDocument = {
  id: createIdFromString<"TaxDocument">("document"),
  deviceId: createIdFromString<"Device">("till"),
  content: testDocumentContent(),
  eet: { type: "none" },
}

beforeEach(() => {
  fake.slots = []
  fake.published = []
})

test("publishes one receipt of a document pressed twice while it is being published, and shows its link", async () => {
  const { promise: confirmed, resolve: confirm } =
    Promise.withResolvers<Result<string, { readonly type: string }>>()
  fake.publish = () => confirmed

  const first = render().publish(issued)
  const second = render().publish(issued)
  expect(render().state).toEqual({ type: "publishing" })
  confirm(ok("https://uctenka.finito.fit/#1link"))
  await Promise.all([first, second])

  expect(fake.published).toEqual(["K7QM-2027-000042"])
  expect(render().state).toEqual({
    type: "published",
    url: "https://uctenka.finito.fit/#1link",
  })
})

test("publishes one receipt of a document pressed on two screens at once, and both show its link", async () => {
  const { promise: confirmed, resolve: confirm } =
    Promise.withResolvers<Result<string, { readonly type: string }>>()
  fake.publish = () => confirmed
  const paidScreen: Array<unknown> = []
  const detail: Array<unknown> = []

  fake.slots = paidScreen
  const first = render().publish(issued)
  fake.slots = detail
  const second = render().publish(issued)
  confirm(ok("https://uctenka.finito.fit/#1link"))
  await Promise.all([first, second])

  expect(fake.published).toEqual(["K7QM-2027-000042"])
  const published = {
    type: "published",
    url: "https://uctenka.finito.fit/#1link",
  }
  expect(render().state).toEqual(published)
  fake.slots = paidScreen
  expect(render().state).toEqual(published)
})

test("says the receipt was not sent when no relay confirmed it, and publishes again on the next press", async () => {
  fake.publish = () =>
    Promise.resolve(err({ type: "DocumentLinkNotPublished" }))

  await render().publish(issued)

  expect(render().state).toEqual({
    type: "failed",
    messageKey: "paymentDetail.taxDocument.digitalReceipt.notPublished",
  })

  fake.publish = () => Promise.resolve(ok("https://uctenka.finito.fit/#1link"))
  await render().publish(issued)

  expect(fake.published).toEqual(["K7QM-2027-000042", "K7QM-2027-000042"])
  expect(render().state?.type).toBe("published")
})
