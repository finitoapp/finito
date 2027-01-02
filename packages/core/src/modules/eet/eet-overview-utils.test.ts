import { describe, expect, test } from "vitest"

import { DateStringSchema, TimestampMs } from "../shared/schema.ts"
import {
  deriveEetOverviewStatus,
  deriveEetVerificationFailure,
  isCurrentEetVerification,
} from "./eet-overview-utils.ts"
import {
  type EetBase64,
  EetEicSchema,
  EetEstablishmentIdSchema,
  type EetVerification,
  type EetVerificationFailure,
} from "./eet-types.ts"
import { createEetCertificateId } from "./eet-utils.ts"

const now = new Date("2026-12-17T12:00:00Z")
const day = 24 * 60 * 60 * 1000
const at = (offsetDays: number) => TimestampMs(now.getTime() + offsetDays * day)
const establishmentId = EetEstablishmentIdSchema.decode("11")
const eetTestEic = EetEicSchema.decode("CZ1234567890")
const certificateId = createEetCertificateId("AQ==" as EetBase64)
const openedFrom = DateStringSchema.decode("2020-01-01")

const verification = (
  overrides: Partial<EetVerification> = {}
): EetVerification => ({
  outcome: "verified",
  environment: "production",
  startedAt: at(0),
  eic: eetTestEic,
  establishmentId,
  certificateId,
  errorCode: null,
  errorMessage: null,
  warningsJson: null,
  ...overrides,
})

const failureOf = (row: EetVerification, productionFrom = openedFrom) =>
  deriveEetVerificationFailure({ verification: row, productionFrom })

const warnings = (...codes: ReadonlyArray<number>) =>
  JSON.stringify(codes.map((code) => ({ code, message: `warning ${code}` })))

describe("isCurrentEetVerification", () => {
  const isCurrent = (
    stored: Partial<Parameters<typeof isCurrentEetVerification>[1]> = {},
    row = verification()
  ) =>
    isCurrentEetVerification(row, {
      eic: eetTestEic,
      establishmentId,
      certificateId,
      environment: "production",
      ...stored,
    })

  test("takes a verification of the stored settings", () => {
    expect(isCurrent()).toBe(true)
  })

  test("forgets one of a DIČ, number, certificate or environment no longer stored", () => {
    for (const stored of [
      { eic: EetEicSchema.decode("CZ87654321") },
      { eic: null },
      { establishmentId: EetEstablishmentIdSchema.decode("12") },
      { certificateId: createEetCertificateId("Ag==" as EetBase64) },
      { environment: "playground" },
    ] as const) {
      expect(isCurrent(stored)).toBe(false)
    }
  })

  test("goes by the DIČ for a log row older than its certificate column", () => {
    expect(isCurrent({}, verification({ certificateId: null }))).toBe(true)
  })
})

describe("deriveEetVerificationFailure", () => {
  test("asks nothing without a verification or after one that passed", () => {
    expect(
      deriveEetVerificationFailure({
        verification: null,
        productionFrom: openedFrom,
      })
    ).toBeNull()
    expect(failureOf(verification())).toBeNull()
    expect(failureOf(verification({ warningsJson: "[]" }))).toBeNull()
  })

  test.each([
    { code: 6, fix: "unit" },
    { code: 1, fix: "certificate" },
    { code: 4, fix: "clock" },
    { code: 5, fix: "clock" },
    { code: 9, fix: "other" },
  ] as const)("turns warning $code into the $fix fix", ({ code, fix }) => {
    expect(failureOf(verification({ warningsJson: warnings(code) }))).toEqual({
      fix,
      code,
      message: `warning ${code}`,
    })
  })

  test("offers the certificate first, then the number, then the clock", () => {
    const fixOf = (...codes: ReadonlyArray<number>) =>
      failureOf(verification({ warningsJson: warnings(...codes) }))?.fix

    expect(fixOf(9, 4, 6, 1)).toBe("certificate")
    expect(fixOf(9, 4, 6)).toBe("unit")
    expect(fixOf(9, 4)).toBe("clock")
  })

  test("shows a refusal in EET's own words", () => {
    expect(
      failureOf(
        verification({
          outcome: "rejected",
          errorCode: 4,
          errorMessage: "Neplatny podpis SOAP zpravy",
        })
      )
    ).toEqual({
      fix: "other",
      code: 4,
      message: "Neplatny podpis SOAP zpravy",
    })
  })

  test("takes a verification that got no answer for no verdict", () => {
    expect(
      failureOf(verification({ outcome: "retry", errorMessage: "Timeout" }))
    ).toBeNull()
  })

  test("does not take a refusal before production opened for a failure", () => {
    const refused = verification({ outcome: "rejected", errorMessage: "Reset" })
    const startsTomorrow = DateStringSchema.decode("2026-12-18")

    expect(failureOf(refused, startsTomorrow)).toBeNull()
    expect(
      failureOf({ ...refused, environment: "playground" }, startsTomorrow)
    ).toMatchObject({ fix: "other" })
    expect(failureOf(refused, openedFrom)).toMatchObject({ fix: "other" })
  })
})

const unitFailure: EetVerificationFailure = {
  fix: "unit",
  code: 6,
  message: null,
}

const statusOf = (
  overrides: Partial<Parameters<typeof deriveEetOverviewStatus>[0]> = {}
) =>
  deriveEetOverviewStatus({
    enabledAt: at(-30),
    environment: "production",
    certificate: { validTo: at(365) },
    unconfirmed: [],
    verificationFailure: null,
    testUnanswered: false,
    configured: true,
    documentsOn: true,
    everythingLeftOut: false,
    now,
    ...overrides,
  })

describe("deriveEetOverviewStatus", () => {
  test("shows the most urgent state alone", () => {
    const everything = {
      environment: "playground",
      certificate: { validTo: at(-1) },
      unconfirmed: [{ unsupportedReason: null }],
      verificationFailure: unitFailure,
    } as const

    expect(statusOf(everything)).toEqual({ type: "expired", validTo: at(-1) })
    expect(
      statusOf({ ...everything, certificate: { validTo: at(5) } })
    ).toEqual({ type: "unconfirmed", count: 1 })
    expect(
      statusOf({
        ...everything,
        certificate: { validTo: at(5) },
        unconfirmed: [],
      })
    ).toEqual({ type: "verificationFailed", ...unitFailure })
    expect(
      statusOf({
        ...everything,
        certificate: { validTo: at(5) },
        unconfirmed: [],
        verificationFailure: null,
      })
    ).toEqual({ type: "sandbox" })
    expect(statusOf({ certificate: { validTo: at(5) } })).toEqual({
      type: "expiresSoon",
      validTo: at(5),
    })
  })

  test("says all is ready in a calm state, and nothing before setup", () => {
    expect(statusOf()).toEqual({ type: "reporting" })
    expect(statusOf({ enabledAt: null })).toEqual({ type: "ready" })
    expect(
      statusOf({
        enabledAt: null,
        certificate: null,
        configured: false,
        environment: "playground",
      })
    ).toEqual({ type: "none" })
    expect(
      statusOf({
        enabledAt: null,
        certificate: { validTo: at(-1) },
        configured: false,
      })
    ).toEqual({ type: "expired", validTo: at(-1) })
  })

  test("says nothing is reported while documents are off, never that all is ready", () => {
    expect(statusOf({ documentsOn: false })).toEqual({ type: "documentsOff" })
    expect(
      statusOf({
        documentsOn: false,
        environment: "playground",
        certificate: { validTo: at(5) },
        verificationFailure: unitFailure,
      })
    ).toEqual({ type: "documentsOff" })
    expect(
      statusOf({
        documentsOn: false,
        unconfirmed: [{ unsupportedReason: null }],
      })
    ).toEqual({ type: "unconfirmed", count: 1 })
    expect(statusOf({ documentsOn: false, enabledAt: null })).toEqual({
      type: "ready",
    })
  })

  test("says nothing is reported while the policies leave every payment out", () => {
    expect(
      statusOf({ everythingLeftOut: true, verificationFailure: unitFailure })
    ).toEqual({ type: "nothingReported" })
    expect(statusOf({ everythingLeftOut: true, enabledAt: null })).toEqual({
      type: "ready",
    })
  })

  test("counts the sales still waiting for EET, also while reporting is off", () => {
    expect(
      statusOf({
        enabledAt: null,
        unconfirmed: [
          { unsupportedReason: null },
          { unsupportedReason: "beforeProductionStart" },
          { unsupportedReason: "currency" },
          { unsupportedReason: null },
        ],
      })
    ).toEqual({ type: "unconfirmed", count: 2 })
    expect(
      statusOf({
        unconfirmed: [{ unsupportedReason: "beforeProductionStart" }],
      })
    ).toEqual({ type: "reporting" })
  })

  test("shows a verification's failure and a test without an answer, also while reporting is off", () => {
    for (const enabled of [true, false]) {
      const enabledAt = enabled ? at(-30) : null
      expect(statusOf({ enabledAt, testUnanswered: true })).toEqual({
        type: "unanswered",
        enabled,
      })
      expect(statusOf({ enabledAt, verificationFailure: unitFailure })).toEqual(
        { type: "verificationFailed", ...unitFailure }
      )
    }
  })

  test("keeps the sales that wait over a connection test without an answer", () => {
    expect(
      statusOf({
        unconfirmed: [{ unsupportedReason: null }],
        testUnanswered: true,
      })
    ).toEqual({ type: "unconfirmed", count: 1 })
  })
})
