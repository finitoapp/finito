import { testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { disableEet } from "../../modules/eet/eet-actions.ts"
import {
  configureEet,
  createEetTestContext,
} from "../../modules/eet/eet-test-fixtures.ts"
import { createAwaitedPayments } from "../awaited-payments.ts"
import { createNotificationStore } from "../notifications.ts"
import { startEetCertificateExpiryJob } from "./eet-certificate-expiry-job.ts"

const day = 24 * 60 * 60 * 1000
/** The generated test certificate's `validTo` (`eet-test-fixtures.ts`). */
const validTo = new Date("2027-12-31T00:00:00.000Z").getTime()
const expiring = { type: "eetCertificateExpiring" } as const

const setup = async (now: number) => {
  const context = await createEetTestContext({ now: new Date(now) })
  const store = createNotificationStore()
  const errors: unknown[] = []
  const deps = {
    ...context.deps,
    notifications: store.notifications,
    awaitedPayments: createAwaitedPayments(),
    onError: (error: unknown) => {
      errors.push(error)
    },
  }
  const jobRun = testCreateRun(deps)
  const startJob = async () => {
    const job = await jobRun.ok(startEetCertificateExpiryJob)
    return {
      [Symbol.asyncDispose]: () => job[Symbol.asyncDispose](),
    }
  }

  return {
    context,
    store,
    errors,
    startJob,
    [Symbol.asyncDispose]: async () => {
      await jobRun[Symbol.asyncDispose]()
      await context[Symbol.asyncDispose]()
    },
  }
}

/** Long enough for the job to have reacted to a write, were it going to. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 200))

describe("eet certificate expiry job", () => {
  test("raises nothing while the certificate has more than three weeks left", async () => {
    await using test = await setup(validTo - 30 * day)
    await configureEet(test.context)
    await using _job = await test.startJob()

    await settle()
    expect(test.store.getSnapshot()).toEqual([])
    expect(test.errors).toEqual([])
  }, 15_000)

  test("raises the notification within three weeks of the expiry", async () => {
    await using test = await setup(validTo - 10 * day)
    await configureEet(test.context)
    await using _job = await test.startJob()

    await expect.poll(() => test.store.getSnapshot()).toEqual([expiring])
    expect(test.errors).toEqual([])
  }, 15_000)

  test("raises it when the warning starts, with nothing else changing", async () => {
    // A short real delay to the warning, so the job's timer fires within the test.
    await using test = await setup(validTo - 21 * day - 50)
    await configureEet(test.context)
    await using _job = await test.startJob()
    await settle()
    expect(test.store.getSnapshot()).toEqual([])

    test.context.clock.advance(day)

    await expect.poll(() => test.store.getSnapshot()).toEqual([expiring])
    expect(test.errors).toEqual([])
  }, 15_000)

  test("raises nothing for a test certificate or while reporting is off", async () => {
    await using test = await setup(validTo - 10 * day)
    await configureEet(test.context, { isTestCertificate: true })
    await using _job = await test.startJob()
    await settle()
    expect(test.store.getSnapshot()).toEqual([])

    await configureEet(test.context)
    await expect.poll(() => test.store.getSnapshot()).toEqual([expiring])

    await using run = testCreateRun(test.context.deps)
    await run.ok(disableEet())
    await expect.poll(() => test.store.getSnapshot()).toEqual([])
    expect(test.errors).toEqual([])
  }, 15_000)
})
